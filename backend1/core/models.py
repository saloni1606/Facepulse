"""
Models for the Face Attendance System.

Demonstrates:
- Django ORM: Model definitions, field types, relationships
- Migrations: Auto-generated from these model definitions
- ForeignKey, OneToOneField, choices, default values
"""

from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class Department(models.Model):
    """Company department for grouping employees."""
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Departments'

    def __str__(self):
        return self.name

    @property
    def employee_count(self):
        return self.employees.count()


class Employee(models.Model):
    """
    Employee profile linked to Django's built-in User model.
    Stores face encoding for recognition and employee metadata.
    """
    ROLE_CHOICES = [
        ('employee', 'Employee'),
        ('hr', 'HR / Admin'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='employee_profile')
    employee_id = models.CharField(max_length=20, unique=True, help_text='Unique employee identifier (e.g., EMP001)')
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True, related_name='employees')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='employee')
    phone = models.CharField(max_length=15, blank=True, default='')
    designation = models.CharField(max_length=100, blank=True)

    address = models.TextField(blank=True)

    GENDER_CHOICES = [
    ("Male", "Male"),
    ("Female", "Female"),
    ("Other", "Other"),
]

    gender = models.CharField(
    max_length=10,
    choices=GENDER_CHOICES,
    blank=True,
    )
    date_of_joining = models.DateField(default=timezone.now)
    face_photo = models.ImageField(upload_to='employee_faces/', blank=True, null=True)
    face_encoding = models.BinaryField(blank=True, null=True, help_text='Serialized 512-dimensional InsightFace embedding')
    is_face_registered = models.BooleanField(default=False)
    must_change_password = models.BooleanField(default=True, help_text='Force password change on first login')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['employee_id']

    def __str__(self):
        return f"{self.employee_id} - {self.user.get_full_name() or self.user.username}"

    @property
    def full_name(self):
        return self.user.get_full_name() or self.user.username

    @property
    def is_hr(self):
        return self.role == 'hr'

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        
        # If a photo exists but hasn't been encoded yet (e.g. uploaded via Admin panel)
        if self.face_photo and not self.is_face_registered:
            try:
                import os
                if os.path.exists(self.face_photo.path):
                    from core.utils.face_utils import encode_face
                    import pickle
                    encoding = encode_face(self.face_photo.path)
                    if encoding is not None:
                        self.face_encoding = pickle.dumps(encoding)
                        self.is_face_registered = True
                        super().save(update_fields=['face_encoding', 'is_face_registered'])
            except Exception as e:
                print(f"Error encoding face during save: {e}")

class AttendanceEvent(models.Model):
    """
    Individual check-in or check-out event.
    Authoritative ledger for all successful attendance events.
    """
    EVENT_CHOICES = [
        ('check_in', 'Check In'),
        ('check_out', 'Check Out'),
    ]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance_events')
    timestamp = models.DateTimeField(default=timezone.now)
    event_type = models.CharField(max_length=20, choices=EVENT_CHOICES)
    is_face_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"{self.employee.employee_id} - {self.event_type} at {self.timestamp}"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        from django.utils.timezone import localdate
        event_date = localdate(self.timestamp)
        attendance, _ = Attendance.objects.get_or_create(
            employee=self.employee,
            date=event_date
        )
        attendance.update_from_events()


class Attendance(models.Model):
    """
    Daily attendance record for an employee.
    Tracks check-in, check-out times and computed hours worked.
    """
    STATUS_CHOICES = [
        ('present', 'Present'),
        ('absent', 'Absent'),
        ('late', 'Late'),
        ('early_leave', 'Early Leave'),
        ('half_day', 'Half Day'),
        ('on_leave', 'On Leave'),
    ]

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance_records')
    date = models.DateField(default=timezone.now)
    check_in = models.DateTimeField(null=True, blank=True)
    check_out = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='absent')
    hours_worked = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    is_face_verified = models.BooleanField(default=False, help_text='Whether attendance was verified via face recognition')
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date', '-check_in']
        unique_together = ['employee', 'date']
        verbose_name_plural = 'Attendance Records'

    def __str__(self):
        return f"{self.employee.employee_id} - {self.date} - {self.status}"

    def update_from_events(self):
        """Recalculate summary fields from individual events on this date."""
        events = AttendanceEvent.objects.filter(
            employee=self.employee,
            timestamp__date=self.date
        ).order_by('timestamp')

        if not events.exists():
            self.check_in = None
            self.check_out = None
            self.hours_worked = 0.00
            self.status = 'absent'
            self.save()
            return

        check_ins = events.filter(event_type='check_in')
        check_outs = events.filter(event_type='check_out')

        self.check_in = check_ins.first().timestamp if check_ins.exists() else None
        self.check_out = check_outs.last().timestamp if check_outs.exists() else None

        # Recalculate hours worked by matching consecutive check_in and check_out events
        total_seconds = 0.0
        active_in = None

        for event in events:
            if event.event_type == 'check_in':
                active_in = event.timestamp
            elif event.event_type == 'check_out' and active_in:
                total_seconds += (event.timestamp - active_in).total_seconds()
                active_in = None

        from decimal import Decimal
        self.hours_worked = max(Decimal(str(round(total_seconds / 3600, 2))), Decimal('0.00'))

        if self.check_in:
            import pytz
            import datetime as dt
            from django.conf import settings
            local_tz = pytz.timezone(settings.TIME_ZONE)
            
            local_check_in = self.check_in.astimezone(local_tz)
            local_check_out = self.check_out.astimezone(local_tz) if self.check_out else None
            
            is_late = local_check_in.time() > dt.time(11, 0)
            is_early_leave = False
            
            if local_check_out:
                checkout_time = local_check_out.time()
                if checkout_time <= dt.time(16, 30):
                    is_early_leave = True
                elif checkout_time >= dt.time(18, 15):
                    is_early_leave = False
                else:
                    if float(self.hours_worked) < 7.5:
                        is_early_leave = True
            
            if is_early_leave:
                self.status = 'early_leave'
            elif is_late:
                self.status = 'late'
            else:
                self.status = 'present'
        else:
            self.status = 'absent'

        self.is_face_verified = events.filter(is_face_verified=True).exists()
        self.save()

    def save(self, *args, **kwargs):
        """Auto-calculate hours worked if no events exist (fallback)."""
        events_exist = AttendanceEvent.objects.filter(employee=self.employee, timestamp__date=self.date).exists()
        if not events_exist:
            if self.check_in and self.check_out:
                delta = self.check_out - self.check_in
                self.hours_worked = max(round(delta.total_seconds() / 3600, 2), 0.0)
            else:
                self.hours_worked = max(self.hours_worked, 0.0)
                
            if self.check_in:
                import pytz
                import datetime as dt
                from django.conf import settings
                local_tz = pytz.timezone(settings.TIME_ZONE)
                local_check_in = self.check_in.astimezone(local_tz)
                local_check_out = self.check_out.astimezone(local_tz) if self.check_out else None
                
                is_late = local_check_in.time() > dt.time(11, 0)
                is_early_leave = False
                
                if local_check_out:
                    checkout_time = local_check_out.time()
                    if checkout_time <= dt.time(16, 30):
                        is_early_leave = True
                    elif checkout_time >= dt.time(18, 15):
                        is_early_leave = False
                    else:
                        if float(self.hours_worked) < 7.5:
                            is_early_leave = True
                
                if is_early_leave:
                    self.status = 'early_leave'
                elif is_late:
                    self.status = 'late'
                else:
                    self.status = 'present'
            else:
                self.status = 'absent'
        super().save(*args, **kwargs)


class AttendanceLog(models.Model):
    """Immutable audit log for every face recognition attempt."""
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendance_logs')
    timestamp = models.DateTimeField(auto_now_add=True)
    action = models.CharField(max_length=20, choices=[('check_in', 'Check In'), ('check_out', 'Check Out')])
    confidence = models.FloatField(default=0.0, help_text='Face match confidence (0-1)')
    success = models.BooleanField(default=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.employee.employee_id} - {self.action} - {self.timestamp}"


class LeaveRequest(models.Model):
    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
    ]

    LEAVE_TYPE_CHOICES = [
        ('sick', 'Sick Leave'),
        ('casual', 'Casual Leave'),
        ('earned', 'Earned Leave'),
        ('unpaid', 'Unpaid Leave'),
    ]

    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name="leave_requests"
    )

    leave_type = models.CharField(
        max_length=20,
        choices=LEAVE_TYPE_CHOICES,
        default='casual'
    )

    start_date = models.DateField()

    end_date = models.DateField()

    reason = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending"
    )

    applied_at = models.DateTimeField(
        auto_now_add=True
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_leave_requests"
    )

    remarks = models.TextField(
        blank=True,
        default=""
    )

    class Meta:
        ordering = ["-applied_at"]

    def __str__(self):
        return (
            f"{self.employee.employee_id} | "
            f"{self.start_date} - {self.end_date} | "
            f"{self.status}"
        )


class RegularizationRequest(models.Model):
    """
    Employee-submitted request to correct a missing/incorrect clock-out
    time for a given day. HR reviews and, on approval, the correction is
    applied to the matching Attendance record's check_out / hours_worked.
    """
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name="regularization_requests"
    )

    date = models.DateField()

    requested_check_out = models.TimeField(
        help_text="The check-out time the employee is requesting."
    )

    approved_check_out = models.TimeField(
        null=True,
        blank=True,
        help_text="The check-out time HR actually approved (may differ from requested)."
    )

    reason = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    requested_at = models.DateTimeField(auto_now_add=True)

    reviewed_at = models.DateTimeField(null=True, blank=True)

    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_regularizations"
    )

    class Meta:
        ordering = ["-requested_at"]

    def __str__(self):
        return f"{self.employee.employee_id} | {self.date} | {self.status}"


class PasswordResetRequest(models.Model):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='reset_requests')
    requested_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=[('pending', 'Pending'), ('completed', 'Completed')], default='pending')
    resolved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='resolved_resets')
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-requested_at']

    def __str__(self):
        return f"{self.employee.employee_id} - {self.status} at {self.requested_at}"


class Notification(models.Model):
    recipient = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='notifications')
    message = models.CharField(max_length=255)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification for {self.recipient.employee_id}: {self.message[:30]}"