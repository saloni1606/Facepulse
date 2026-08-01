"""Seed script: creates demo departments, employees, and attendance records."""
import os, sys, random
from datetime import date, timedelta, datetime
os.environ['DJANGO_SETTINGS_MODULE'] = 'attendance_system.settings'

import django
django.setup()

from django.contrib.auth.models import User
from django.utils import timezone
from core.models import Department, Employee, Attendance

# Departments
depts = []
for name in ['Engineering', 'Marketing', 'Human Resources', 'Finance', 'Operations']:
    d, _ = Department.objects.get_or_create(name=name, defaults={'description': f'{name} department'})
    depts.append(d)
    print(f'  Dept: {d.name}')

# HR Employee (link superuser)
admin = User.objects.get(username='admin')
hr_emp, _ = Employee.objects.get_or_create(
    user=admin,
    defaults={'employee_id': 'HR001', 'department': depts[2], 'role': 'hr'}
)
print(f'  HR: {hr_emp}')

# Demo employees
emp_data = [
    ('john.doe', 'John', 'Doe', 'EMP001', depts[0]),
    ('jane.smith', 'Jane', 'Smith', 'EMP002', depts[1]),
    ('mike.wilson', 'Mike', 'Wilson', 'EMP003', depts[0]),
    ('sarah.jones', 'Sarah', 'Jones', 'EMP004', depts[3]),
    ('alex.brown', 'Alex', 'Brown', 'EMP005', depts[4]),
]

employees = [hr_emp]
for uname, first, last, eid, dept in emp_data:
    u, created = User.objects.get_or_create(
        username=uname,
        defaults={'first_name': first, 'last_name': last, 'email': f'{uname}@company.com'}
    )
    if created:
        u.set_password('pass1234')
        u.save()
    emp, _ = Employee.objects.get_or_create(
        user=u,
        defaults={'employee_id': eid, 'department': dept, 'role': 'employee'}
    )
    employees.append(emp)
    print(f'  Employee: {emp}')

# Generate structured attendance data showcasing different statuses
from core.models import AttendanceEvent, LeaveRequest
print("Clearing old attendance events, records, and leave requests...")
AttendanceEvent.objects.all().delete()
Attendance.objects.all().delete()
LeaveRequest.objects.all().delete()

today = date.today()
weekday_days = []
day_offset = 0
while len(weekday_days) < 7:
    d = today - timedelta(days=day_offset)
    if d.weekday() < 5:  # Skip weekends
        weekday_days.append(d)
    day_offset += 1

print("Seeding attendance records & events...")
count = 0
for emp in employees:
    # Day 0: Normal Present
    d = weekday_days[0]
    dt_in = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=10, minute=0)))
    dt_out = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=19, minute=0)))
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_in, event_type='check_in', is_face_verified=True)
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_out, event_type='check_out', is_face_verified=True)

    # Day 1: Late
    d = weekday_days[1]
    dt_in = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=11, minute=15)))
    dt_out = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=19, minute=0)))
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_in, event_type='check_in', is_face_verified=True)
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_out, event_type='check_out', is_face_verified=True)

    # Day 2: Early Leave
    d = weekday_days[2]
    dt_in = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=10, minute=0)))
    dt_out = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=16, minute=0)))
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_in, event_type='check_in', is_face_verified=True)
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_out, event_type='check_out', is_face_verified=True)

    # Day 3: Gap-filling Early Leave (checkout in gap, total hours = 7 < 7.5)
    d = weekday_days[3]
    dt_in = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=10, minute=0)))
    dt_out = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=17, minute=0)))
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_in, event_type='check_in', is_face_verified=True)
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_out, event_type='check_out', is_face_verified=True)

    # Day 4: Multi clock-in
    d = weekday_days[4]
    dt_in1 = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=10, minute=0)))
    dt_out1 = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=13, minute=0)))
    dt_in2 = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=13, minute=45)))
    dt_out2 = timezone.make_aware(datetime.combine(d, datetime.min.time().replace(hour=18, minute=30)))
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_in1, event_type='check_in', is_face_verified=True)
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_out1, event_type='check_out', is_face_verified=True)
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_in2, event_type='check_in', is_face_verified=True)
    AttendanceEvent.objects.create(employee=emp, timestamp=dt_out2, event_type='check_out', is_face_verified=True)

    # Day 5: Absent
    d = weekday_days[5]
    Attendance.objects.create(employee=emp, date=d, status='absent', hours_worked=0.00)

    # Day 6: On Leave
    d = weekday_days[6]
    LeaveRequest.objects.create(
        employee=emp,
        leave_type='casual',
        start_date=d,
        end_date=d,
        reason='Family event',
        status='Approved'
    )
    Attendance.objects.create(employee=emp, date=d, status='on_leave', hours_worked=0.00)
    count += 7

print(f'\n[SUCCESS] Seeded {count} attendance records (present, late, early_leave, absent, on_leave) for {len(employees)} employees across {len(depts)} departments.')
print(f'\nLogin credentials:')
print(f'  HR Admin:  admin / admin123')
print(f'  Employee:  john.doe / pass1234')
