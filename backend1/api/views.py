from core.models import LeaveRequest, RegularizationRequest
from .serializers import LeaveRequestSerializer, RegularizationRequestSerializer
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone
"""
DRF ViewSets for the Face Attendance System REST API.

Demonstrates:
- ModelViewSet: full CRUD operations via REST
- Custom actions with @action decorator
- Permission-based access control
- Pagination
- Filtering via query parameters
"""

from datetime import date

from django.db.models import Avg, Count, Q
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from core.models import Department, Employee, Attendance, AttendanceLog
from .serializers import (
    DepartmentSerializer,
    EmployeeSerializer,
    EmployeeCreateSerializer,
    AttendanceSerializer,
    AttendanceLogSerializer,
)
from .authentication import IsHRUser, IsOwnerOrHR, IsKioskAllowedIP


class DepartmentViewSet(viewsets.ModelViewSet):
    """
    API endpoint for departments.

    GET    /api/departments/       → List all departments
    POST   /api/departments/       → Create a department (HR only)
    GET    /api/departments/{id}/  → Retrieve a department
    PUT    /api/departments/{id}/  → Update a department (HR only)
    DELETE /api/departments/{id}/  → Delete a department (HR only)
    """
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsHRUser()]
        return [IsAuthenticated()]


class EmployeeViewSet(viewsets.ModelViewSet):
    """
    API endpoint for employees.

    Supports list, create, retrieve, update, and custom actions.
    """
    queryset = Employee.objects.select_related('user', 'department').all()
    filter_backends = [filters.SearchFilter]
    search_fields = ['employee_id', 'user__first_name', 'user__last_name', 'department__name', 'phone', 'role']

    def get_serializer_class(self):
        if self.action == 'create':
            return EmployeeCreateSerializer
        return EmployeeSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'list']:
            return [IsAuthenticated(), IsHRUser()]
        return [IsAuthenticated()]

    @action(detail=False, methods=['get'], url_path='me')
    def current_employee(self, request):
        """Get the current authenticated employee's profile."""
        try:
            employee = request.user.employee_profile
            serializer = EmployeeSerializer(employee)
            return Response(serializer.data)
        except Employee.DoesNotExist:
            return Response(
                {'error': 'Employee profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=False, methods=['get'], url_path='reset-requests', permission_classes=[IsAuthenticated, IsHRUser])
    def reset_requests(self, request):
        """List all pending password reset requests (HR only)."""
        from core.models import PasswordResetRequest
        requests = PasswordResetRequest.objects.filter(status='pending').select_related('employee__user')
        data = [{
            'id': r.id,
            'employee_id': r.employee.employee_id,
            'employee_db_id': r.employee.id,
            'employee_name': r.employee.full_name,
            'requested_at': r.requested_at
        } for r in requests]
        return Response(data)

    @action(detail=True, methods=['post'], url_path='reset-password', permission_classes=[IsAuthenticated, IsHRUser])
    def reset_password(self, request, pk=None):
        """Reset password of an employee to a temporary one (HR only)."""
        employee = self.get_object()
        
        temp_password = request.data.get('temp_password')
        if not temp_password:
            import random
            temp_password = f"temp_{random.randint(1000, 9999)}"

        user = employee.user
        user.set_password(temp_password)
        user.save()

        employee.must_change_password = True
        employee.save()

        from core.models import PasswordResetRequest
        PasswordResetRequest.objects.filter(employee=employee, status='pending').update(
            status='completed',
            resolved_by=request.user,
            resolved_at=timezone.now()
        )

        Notification.objects.create(
            recipient=employee,
            message="Your password was reset by HR. Please change it upon logging in."
        )

        return Response({
            'message': f'Password reset successful for {employee.full_name}.',
            'temporary_password': temp_password
        })


from rest_framework.throttling import AnonRateThrottle

class FaceMarkAnonRateThrottle(AnonRateThrottle):
    rate = '10/minute'


class AttendanceViewSet(viewsets.ModelViewSet):
    """
    API endpoint for attendance records.

    Custom actions:
    - /api/attendance/today/    → Today's attendance summary
    - /api/attendance/stats/    → Aggregated statistics
    - /api/attendance/face-mark/ → Public face recognition check-in/out
    """
    serializer_class = AttendanceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """HR sees all records; employees see only their own."""
        user = self.request.user
        qs = Attendance.objects.select_related('employee__user', 'employee__department')

        if user.is_superuser:
            return qs

        try:
            if user.employee_profile.role == 'hr':
                return qs
            return qs.filter(employee=user.employee_profile)
        except Employee.DoesNotExist:
            return qs.none()

    def get_permissions(self):
        if self.action == 'face_mark':
            return [IsKioskAllowedIP()]
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsHRUser()]
        return [IsAuthenticated()]

    @action(detail=False, methods=['get'], url_path='today')
    def today_summary(self, request):
        """Get today's attendance summary."""
        today = date.today()
        records = Attendance.objects.filter(date=today).select_related('employee__user')
        serializer = self.get_serializer(records, many=True)
        return Response({
            'date': today.isoformat(),
            'total_records': records.count(),
            'present': records.filter(status__in=['present', 'late']).count(),
            'absent': records.filter(status='absent').count(),
            'records': serializer.data,
        })

    @action(detail=False, methods=['get'], url_path='stats')
    def statistics(self, request):
        """Aggregated attendance statistics."""
        today = date.today()
        total_emp = Employee.objects.count()
        today_att = Attendance.objects.filter(date=today)
        present = today_att.filter(status__in=['present', 'late']).count()
        late = today_att.filter(status='late').count()
        avg_hours = today_att.filter(hours_worked__gt=0).aggregate(
            avg=Avg('hours_worked')
        )['avg'] or 0

        # Calculate on leave count
        from core.models import LeaveRequest
        on_leave = LeaveRequest.objects.filter(
            status='Approved',
            start_date__lte=today,
            end_date__gte=today
        ).count()

        attendance_rate_val = round((present / total_emp * 100), 1) if total_emp else 0

        return Response({
            'total_employees': total_emp,
            'total': total_emp,
            'present_today': present,
            'present': present,
            'absent_today': total_emp - present,
            'absent': total_emp - present,
            'late_today': late,
            'late': late,
            'onLeave': on_leave,
            'on_leave': on_leave,
            'avg_hours': round(avg_hours, 2),
            'attendance_rate': f"{attendance_rate_val}%",
            'attendanceRate': f"{attendance_rate_val}%",
        })

    @action(detail=False, methods=['get'], url_path='departments', permission_classes=[IsAuthenticated])
    def departments_summary(self, request):
        """Get per-department employee headcount and today's presence (HR only)."""
        user = request.user
        is_hr = user.is_superuser or (getattr(user, 'employee_profile', None) and user.employee_profile.role == 'hr')
        if not is_hr:
            return Response([])

        from core.models import Department, Employee, Attendance
        today = date.today()
        departments = Department.objects.all()
        data = []
        for dept in departments:
            employees = Employee.objects.filter(department=dept)
            total_count = employees.count()
            present_count = Attendance.objects.filter(
                date=today,
                employee__department=dept,
                status__in=['present', 'late']
            ).count()
            
            data.append({
                'name': dept.name,
                'count': total_count,
                'present': present_count,
                'absent': total_count - present_count,
            })
        return Response(data)

    @action(detail=False, methods=['get'], url_path='trend', permission_classes=[IsAuthenticated])
    def trend_summary(self, request):
        """Get attendance trend for the last N days (HR only)."""
        user = request.user
        is_hr = user.is_superuser or (getattr(user, 'employee_profile', None) and user.employee_profile.role == 'hr')
        if not is_hr:
            return Response([])

        try:
            days = int(request.query_params.get('days', 7))
        except ValueError:
            days = 7

        from datetime import timedelta
        from core.models import Employee, Attendance
        today = date.today()
        data = []
        
        for i in range(days - 1, -1, -1):
            target_date = today - timedelta(days=i)
            total_emp = Employee.objects.count()
            records = Attendance.objects.filter(date=target_date)
            present_count = records.filter(status__in=['present', 'late']).count()
            absent_count = records.filter(status='absent').count()
            
            if records.exists():
                present_pct = round((present_count / total_emp * 100), 1) if total_emp else 0
                absent_pct = round((absent_count / total_emp * 100), 1) if total_emp else 0
            else:
                present_pct = 0.0
                absent_pct = 0.0

            data.append({
                'date': target_date.strftime('%b %d'),
                'present': present_pct,
                'absent': absent_pct,
                'present_count': present_count,
                'absent_count': absent_count,
            })
            
        return Response(data)

    @action(detail=False, methods=['post'], url_path='face-mark', throttle_classes=[FaceMarkAnonRateThrottle])
    def face_mark(self, request):
        """
        Mark attendance via public face recognition (no-auth).
        Expects: { "face_image": "base64..." }
        """
        face_image_data = request.data.get('face_image')
        if not face_image_data:
            return Response({'error': 'Face image is required.'}, status=status.HTTP_400_BAD_REQUEST)

        import base64
        try:
            if ',' in face_image_data:
                face_image_data = face_image_data.split(',')[1]
            image_bytes = base64.b64decode(face_image_data)
        except Exception as e:
            return Response({'error': 'Invalid image format.'}, status=status.HTTP_400_BAD_REQUEST)

        from core.utils.face_utils import identify_face
        from django.conf import settings

        try:
            employee_match = identify_face(image_bytes)
        except Exception as e:
            print(f"Error during face identification: {e}")
            return Response({'error': f'Face identification error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        if not employee_match:
            return Response({'error': 'Face not recognized. Please align your face and try again.'}, status=status.HTTP_400_BAD_REQUEST)

        employee_id = employee_match['employee_id']
        confidence = employee_match['confidence']

        try:
            employee = Employee.objects.get(employee_id=employee_id)
        except Employee.DoesNotExist:
            return Response({'error': 'Employee record not found.'}, status=status.HTTP_404_NOT_FOUND)

        from core.models import AttendanceEvent, Attendance
        from django.utils import timezone
        from django.utils.timezone import localdate

        now = timezone.now()
        today = localdate(now)

        latest_event = AttendanceEvent.objects.filter(
            employee=employee,
            timestamp__date=today
        ).order_by('timestamp').last()

        if not latest_event:
            action_type = 'check_in'
        elif latest_event.event_type == 'check_in':
            action_type = 'check_out'
        else:
            action_type = 'check_in'

        event = AttendanceEvent.objects.create(
            employee=employee,
            timestamp=now,
            event_type=action_type,
            is_face_verified=True
        )

        AttendanceLog.objects.create(
            employee=employee,
            action=action_type,
            confidence=confidence,
            success=True,
            ip_address=request.META.get('REMOTE_ADDR')
        )

        # Re-fetch daily aggregate attendance record updated by signal/model logic
        attendance = Attendance.objects.get(employee=employee, date=today)
        action_display = "Check In" if action_type == "check_in" else "Check Out"
        time_display = now.astimezone(timezone.get_current_timezone()).strftime("%I:%M %p")

        return Response({
            'message': f'{action_display} successful for {employee.full_name} at {time_display}',
            'employee_name': employee.full_name,
            'employee_id': employee.employee_id,
            'action': action_type,
            'confidence': confidence,
            'record': AttendanceSerializer(attendance).data,
        })

    @action(detail=False, methods=['post'], url_path='mark')
    def mark_attendance(self, request):
        """
        Mark attendance via API (for React frontend / mobile).
        Expects: { "action": "check_in" | "check_out", "face_image": "base64..." }
        """
        try:
            employee = request.user.employee_profile
        except Employee.DoesNotExist:
            return Response(
                {'error': 'Employee profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        action_type = request.data.get('action', 'check_in')
        face_image_data = request.data.get('face_image')
        today = date.today()
        from django.utils import timezone
        now = timezone.now()

        # ── 1. Face Verification ──
        verified = False
        confidence = 0.0

        if face_image_data:
            try:
                import base64
                if ',' in face_image_data:
                    face_image_data = face_image_data.split(',')[1]
                image_bytes = base64.b64decode(face_image_data)

                if employee.is_face_registered and employee.face_encoding:
                    import pickle
                    from core.utils.face_utils import verify_face
                    known_encoding = pickle.loads(employee.face_encoding)
                    verified, confidence = verify_face(image_bytes, known_encoding)
                else:
                    # Fallback if no face photo registered yet
                    verified = True
                    confidence = 1.0
            except Exception as e:
                print(f"Error processing face verification in API: {e}")
                from django.conf import settings
                if settings.DEBUG:
                    verified = True
                    confidence = 0.95
                else:
                    verified = False
                    confidence = 0.0
                    return Response(
                        {'error': f'Face verification error: {str(e)}'},
                        status=status.HTTP_500_INTERNAL_SERVER_ERROR
                    )
        else:
            # Fallback if webcam was not started / bypass
            verified = True
            confidence = 1.0

        if not verified:
            # Create a failed log
            AttendanceLog.objects.create(
                employee=employee,
                action=action_type,
                confidence=confidence,
                success=False,
                ip_address=request.META.get('REMOTE_ADDR')
            )
            return Response(
                {'error': 'Face verification failed. Please align your face properly.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # ── 2. Create Attendance Event and Update summary ──
        from core.models import AttendanceEvent
        event = AttendanceEvent.objects.create(
            employee=employee,
            timestamp=now,
            event_type=action_type,
            is_face_verified=True
        )

        # Log success
        AttendanceLog.objects.create(
            employee=employee,
            action=action_type,
            confidence=confidence,
            success=True,
            ip_address=request.META.get('REMOTE_ADDR')
        )

        record = Attendance.objects.get(employee=employee, date=today)
        return Response({
            'message': f'{action_type.replace("_", " ").title()} successful at {now.strftime("%I:%M %p")}',
            'record': AttendanceSerializer(record).data,
        })


class AttendanceLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only API endpoint for attendance audit logs.
    """
    serializer_class = AttendanceLogSerializer
    permission_classes = [IsAuthenticated, IsHRUser]
    queryset = AttendanceLog.objects.select_related('employee__user').all()


class LeaveRequestViewSet(viewsets.ModelViewSet):
    serializer_class = LeaveRequestSerializer

    def get_queryset(self):

        user = self.request.user

        # HR/Admin can see all leave requests
        if user.is_superuser or user.employee_profile.role == "hr":
            return LeaveRequest.objects.all()

        # Employee sees only own requests
        return LeaveRequest.objects.filter(
            employee=user.employee_profile
        )

    def perform_create(self, serializer):
        leave = serializer.save(
            employee=self.request.user.employee_profile
        )
        try:
            hr_employees = Employee.objects.filter(role='hr')
            for hr in hr_employees:
                Notification.objects.create(
                    recipient=hr,
                    message=f"{leave.employee.full_name} submitted a leave request ({leave.start_date} to {leave.end_date})"
                )
        except Exception as e:
            print(f"Error creating leave notification: {e}")

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):

        leave = self.get_object()

        leave.status = "Approved"
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()

        leave.save()

        Notification.objects.create(
            recipient=leave.employee,
            message=f"Your leave request from {leave.start_date} to {leave.end_date} has been approved."
        )

        return Response({
            "message": "Leave Approved"
        })

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):

        leave = self.get_object()

        leave.status = "Rejected"
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()

        leave.save()

        Notification.objects.create(
            recipient=leave.employee,
            message=f"Your leave request from {leave.start_date} to {leave.end_date} has been rejected."
        )

        return Response({
            "message": "Leave Rejected"
        })


class RegularizationRequestViewSet(viewsets.ModelViewSet):
    serializer_class = RegularizationRequestSerializer

    def get_queryset(self):
        user = self.request.user

        # HR/Admin can see all regularization requests
        if user.is_superuser or user.employee_profile.role == "hr":
            return RegularizationRequest.objects.all()

        # Employee sees only their own requests
        return RegularizationRequest.objects.filter(
            employee=user.employee_profile
        )

    def perform_create(self, serializer):
        reg = serializer.save(employee=self.request.user.employee_profile)
        try:
            hr_employees = Employee.objects.filter(role='hr')
            for hr in hr_employees:
                Notification.objects.create(
                    recipient=hr,
                    message=f"{reg.employee.full_name} submitted a regularization request for {reg.date}"
                )
        except Exception as e:
            print(f"Error creating regularization notification: {e}")

    def _apply_correction_to_attendance(self, regularization, approved_time):
        """
        Writes the approved check-out time onto the matching Attendance
        record for that date and recomputes hours_worked, so the
        regularization actually corrects the attendance data — not just
        the request's own status.
        """
        import datetime as dt

        try:
            attendance = Attendance.objects.get(
                employee=regularization.employee,
                date=regularization.date
            )
        except Attendance.DoesNotExist:
            # No attendance row for that day yet (e.g. they never checked
            # in) — nothing to correct. HR can still approve the request;
            # it just won't retroactively create a check-in.
            return

        naive_checkout = dt.datetime.combine(regularization.date, approved_time)
        aware_checkout = timezone.make_aware(naive_checkout) if timezone.is_naive(naive_checkout) else naive_checkout
        attendance.check_out = aware_checkout

        if attendance.check_in:
            delta = aware_checkout - attendance.check_in
            hours = max(delta.total_seconds() / 3600, 0)
            attendance.hours_worked = round(hours, 2)
            if attendance.status == 'absent':
                attendance.status = 'present'

        attendance.save()

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        regularization = self.get_object()

        # HR may optionally override the requested time; otherwise the
        # employee's requested check-out time is used as-is.
        import datetime as dt
        raw_override = request.data.get("approved_check_out")
        if raw_override:
            try:
                approved_time = dt.datetime.strptime(raw_override, "%H:%M").time()
            except ValueError:
                approved_time = dt.datetime.strptime(raw_override, "%H:%M:%S").time()
        else:
            approved_time = regularization.requested_check_out

        try:
            attendance = Attendance.objects.get(
                employee=regularization.employee,
                date=regularization.date
            )
            if attendance.check_in:
                naive_checkout = dt.datetime.combine(regularization.date, approved_time)
                aware_checkout = timezone.make_aware(naive_checkout) if timezone.is_naive(naive_checkout) else naive_checkout
                if aware_checkout <= attendance.check_in:
                    return Response(
                        {"error": "Approved check-out time must be after the recorded check-in time."},
                        status=status.HTTP_400_BAD_REQUEST
                    )
        except Attendance.DoesNotExist:
            pass

        regularization.status = "approved"
        regularization.approved_check_out = approved_time
        regularization.reviewed_by = request.user
        regularization.reviewed_at = timezone.now()
        regularization.save()

        self._apply_correction_to_attendance(regularization, regularization.approved_check_out)

        Notification.objects.create(
            recipient=regularization.employee,
            message=f"Your regularization request for {regularization.date} has been approved."
        )

        return Response({"message": "Regularization request approved and attendance corrected."})

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        regularization = self.get_object()

        regularization.status = "rejected"
        regularization.reviewed_by = request.user
        regularization.reviewed_at = timezone.now()
        regularization.save()

        Notification.objects.create(
            recipient=regularization.employee,
            message=f"Your regularization request for {regularization.date} has been rejected."
        )

        return Response({"message": "Regularization request rejected."})


from rest_framework.views import APIView
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken

class APILoginView(APIView):
    permission_classes = []  # Public

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        requested_role = request.data.get('role')
        
        user = authenticate(username=username, password=password)
        if not user:
            return Response({'error': 'Invalid username or password.'}, status=status.HTTP_400_BAD_REQUEST)
            
        employee = getattr(user, 'employee_profile', None)
        
        # Determine actual role
        actual_role = 'employee'
        if user.is_superuser:
            actual_role = 'hr'
        elif employee:
            actual_role = employee.role

        if requested_role and requested_role != actual_role:
            if requested_role == 'hr':
                return Response({'error': 'Access denied. You do not have HR privileges.'}, status=status.HTTP_403_FORBIDDEN)
            else:
                return Response({'error': 'Access denied. HR users cannot log in to the Employee Portal.'}, status=status.HTTP_403_FORBIDDEN)

        role = actual_role
        must_change_password = False
        emp_id = 'ADMIN'
        designation = 'Administrator'
        department_name = 'Administration'
        phone = ''
        
        if user.is_superuser:
            role = 'hr'
        elif employee:
            must_change_password = employee.must_change_password
            emp_id = employee.employee_id
            designation = employee.designation
            department_name = employee.department.name if employee.department else ''
            phone = employee.phone

        refresh = RefreshToken.for_user(user)
        
        return Response({
            'access_token': str(refresh.access_token),
            'refresh_token': str(refresh),
            'user': {
                'id': user.id,
                'username': user.username,
                'name': user.get_full_name() or user.username,
                'email': user.email,
                'employeeId': emp_id,
                'role': role,
                'must_change_password': must_change_password,
                'designation': designation,
                'department': department_name,
                'phone': phone
            },
            'user_role': role
        })


class APIChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        
        user = request.user
        if not user.check_password(old_password):
            return Response({'error': 'Current password does not match.'}, status=status.HTTP_400_BAD_REQUEST)
            
        user.set_password(new_password)
        user.save()
        
        employee = getattr(user, 'employee_profile', None)
        if employee:
            employee.must_change_password = False
            employee.save()
            
        return Response({'message': 'Password changed successfully.'})


class PasswordResetAnonRateThrottle(AnonRateThrottle):
    rate = '10/minute'


class PasswordResetRequestView(APIView):
    permission_classes = []  # Public
    throttle_classes = [PasswordResetAnonRateThrottle]

    def post(self, request):
        employee_id = request.data.get('employee_id')
        if not employee_id:
            employee_id = request.data.get('username')

        response_msg = "If this account exists, HR has been notified."
        
        if not employee_id:
            return Response({'message': response_msg})

        try:
            from django.db.models import Q
            from core.models import PasswordResetRequest
            employee = Employee.objects.get(Q(employee_id=employee_id) | Q(user__username=employee_id))
            reset_req, created = PasswordResetRequest.objects.get_or_create(
                employee=employee,
                status='pending'
            )
            if created:
                try:
                    hr_employees = Employee.objects.filter(role='hr')
                    for hr in hr_employees:
                        Notification.objects.create(
                            recipient=hr,
                            message=f"Password reset request received for {employee.full_name} ({employee.employee_id})."
                        )
                except Exception as ne:
                    print(f"Error creating password reset notification: {ne}")
        except Employee.DoesNotExist:
            pass
        except Exception as e:
            print(f"Error in request-password-reset: {e}")

        return Response({'message': response_msg})


from core.models import Notification
from .serializers import NotificationSerializer

class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        try:
            return Notification.objects.filter(recipient=user.employee_profile).order_by('-created_at')
        except Employee.DoesNotExist:
            return Notification.objects.none()

    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        return Response({'status': 'marked as read'})

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        user = self.request.user
        try:
            Notification.objects.filter(recipient=user.employee_profile, is_read=False).update(is_read=True)
            return Response({'status': 'all marked as read'})
        except Employee.DoesNotExist:
            return Response({'error': 'Employee profile not found'}, status=404)


class ReportsView(APIView):
    """
    HR-only attendance ledger used by the Reports page.
    Returns one row per Attendance record, joined with employee + department info,
    shaped to match exactly what the frontend table expects.

    Query params supported: search, department, status, month (YYYY-MM), year
    """
    permission_classes = [IsHRUser]

    def get(self, request):
        qs = Attendance.objects.select_related('employee', 'employee__user', 'employee__department')

        search = request.query_params.get('search', '').strip()
        department = request.query_params.get('department', '').strip()
        status_filter = request.query_params.get('status', '').strip()
        month = request.query_params.get('month', '').strip()   # e.g. "2026-07"
        year = request.query_params.get('year', '').strip()

        if search:
            qs = qs.filter(
                Q(employee__user__first_name__icontains=search) |
                Q(employee__user__last_name__icontains=search) |
                Q(employee__employee_id__icontains=search)
            )

        if department:
            qs = qs.filter(employee__department__name__iexact=department)

        if status_filter:
            qs = qs.filter(status__iexact=status_filter)

        if month:
            qs = qs.filter(date__year=int(month.split('-')[0]), date__month=int(month.split('-')[1]))
        elif year:
            qs = qs.filter(date__year=int(year))

        data = []
        for record in qs.order_by('-date'):
            emp = record.employee
            data.append({
                'id': record.id,
                'employee': emp.full_name,
                'employeeId': emp.employee_id,
                'department': emp.department.name if emp.department else '',
                'date': record.date.strftime('%Y-%m-%d'),
                'timeIn': timezone.localtime(record.check_in).strftime('%H:%M') if record.check_in else '--',
                'timeOut': timezone.localtime(record.check_out).strftime('%H:%M') if record.check_out else '--',
                'hours': str(record.hours_worked),
                'status': record.get_status_display(),
            })

        return Response(data)