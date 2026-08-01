"""
Views for the Face Attendance System.

Demonstrates:
- Django MVT architecture: views render templates with context
- Authentication & authorization decorators
- CSRF protection via {% csrf_token %} in templates
- Form handling (GET for display, POST for processing)
- ORM queries: filter, aggregate, annotate
"""

import json
import base64
import io
from datetime import date, timedelta, datetime

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.utils import timezone
from django.db.models import Count, Avg, Q, Sum
from django.views.decorators.http import require_POST

from .models import Employee, Attendance, Department, AttendanceLog
from .forms import LoginForm, EmployeeRegistrationForm, AttendanceFilterForm, FaceCaptureForm


# ---------------------------------------------------------------------------
# Helper: get Employee profile for the logged-in user
# ---------------------------------------------------------------------------
def _get_employee(user):
    """Safely retrieve the Employee profile for a given user."""
    try:
        return user.employee_profile
    except Employee.DoesNotExist:
        return None


def _is_hr(user):
    """Check whether the user has HR/admin role."""
    emp = _get_employee(user)
    return emp and emp.is_hr


# ---------------------------------------------------------------------------
# Authentication Views
# ---------------------------------------------------------------------------
def login_view(request):
    """
    Dual login for HR/Admin and Employee.
    Redirects to appropriate dashboard based on role.
    """
    if request.user.is_authenticated:
        return redirect('core:router')

    form = LoginForm()

    if request.method == 'POST':
        form = LoginForm(request.POST)
        if form.is_valid():
            user = authenticate(
                request,
                username=form.cleaned_data['username'],
                password=form.cleaned_data['password'],
            )
            if user is not None:
                login(request, user)
                messages.success(request, f'Welcome back, {user.get_full_name() or user.username}!')
                return redirect('core:router')
            else:
                messages.error(request, 'Invalid username or password.')

    return render(request, 'core/login.html', {'form': form})


@login_required
def logout_view(request):
    """Log out and redirect to login page."""
    logout(request)
    messages.info(request, 'You have been logged out.')
    return redirect('core:login')


@login_required
def router_view(request):
    """Route authenticated users to their role-specific dashboard."""
    if request.user.is_superuser or _is_hr(request.user):
        return redirect('core:hr_dashboard')
    return redirect('core:employee_dashboard')


# ---------------------------------------------------------------------------
# HR / Admin Views
# ---------------------------------------------------------------------------
@login_required
def hr_dashboard(request):
    """
    HR dashboard with KPI cards and analytics.
    Uses ORM aggregations and the data_analysis utilities.
    """
    if not (request.user.is_superuser or _is_hr(request.user)):
        messages.error(request, 'Access denied. HR privileges required.')
        return redirect('core:employee_dashboard')

    today = date.today()
    total_employees = Employee.objects.count()
    today_attendance = Attendance.objects.filter(date=today)
    present_today = today_attendance.filter(status__in=['present', 'late']).count()
    late_today = today_attendance.filter(status='late').count()
    avg_hours = today_attendance.filter(hours_worked__gt=0).aggregate(avg=Avg('hours_worked'))['avg'] or 0

    # Weekly trend data for chart
    week_labels = []
    week_present = []
    week_absent = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        week_labels.append(d.strftime('%a %d'))
        day_att = Attendance.objects.filter(date=d)
        week_present.append(day_att.filter(status__in=['present', 'late']).count())
        week_absent.append(total_employees - day_att.filter(status__in=['present', 'late']).count())

    # Department breakdown
    departments = Department.objects.annotate(
        emp_count=Count('employees'),
        present_count=Count(
            'employees__attendance_records',
            filter=Q(employees__attendance_records__date=today, employees__attendance_records__status__in=['present', 'late'])
        ),
    )

    # Recent attendance logs
    recent_logs = AttendanceLog.objects.select_related('employee__user').order_by('-timestamp')[:10]

    # All Employees list for Management section
    all_employees = Employee.objects.select_related('user', 'department').all()

    context = {
        'total_employees': total_employees,
        'present_today': present_today,
        'late_today': late_today,
        'avg_hours': round(avg_hours, 1),
        'attendance_rate': round((present_today / total_employees * 100), 1) if total_employees else 0,
        'week_labels': json.dumps(week_labels),
        'week_present': json.dumps(week_present),
        'week_absent': json.dumps(week_absent),
        'departments': departments,
        'recent_logs': recent_logs,
        'all_employees': all_employees,
    }
    return render(request, 'core/hr_dashboard.html', context)

@login_required
def delete_employee(request, employee_id):
    """Delete an employee and their associated user account."""
    if not (request.user.is_superuser or _is_hr(request.user)):
        messages.error(request, 'Access denied. HR privileges required.')
        return redirect('core:employee_dashboard')

    if request.method == 'POST':
        employee = get_object_or_404(Employee, id=employee_id)
        # Prevent deleting yourself
        if employee.user == request.user:
            messages.error(request, 'You cannot delete your own account.')
        else:
            # Delete the underlying User which cascades to Employee and Attendance records
            user = employee.user
            user.delete()
            messages.success(request, f'Employee {employee.employee_id} deleted successfully.')
            
    return redirect('core:hr_dashboard')


@login_required
def employee_dashboard(request):
    """Employee's personal attendance dashboard."""
    emp = _get_employee(request.user)
    if not emp:
        messages.error(request, 'Employee profile not found.')
        return redirect('core:login')

    today = date.today()
    today_record = Attendance.objects.filter(employee=emp, date=today).first()

    # Monthly summary
    month_start = today.replace(day=1)
    monthly_records = Attendance.objects.filter(employee=emp, date__gte=month_start, date__lte=today)
    days_present = monthly_records.filter(status__in=['present', 'late']).count()
    days_late = monthly_records.filter(status='late').count()
    total_hours = monthly_records.aggregate(total=Sum('hours_worked'))['total'] or 0

    # Weekly hours for chart
    week_labels = []
    week_hours = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        week_labels.append(d.strftime('%a'))
        record = Attendance.objects.filter(employee=emp, date=d).first()
        week_hours.append(float(record.hours_worked) if record else 0)

    # Recent records
    recent_records = Attendance.objects.filter(employee=emp).order_by('-date')[:10]

    context = {
        'employee': emp,
        'today_record': today_record,
        'days_present': days_present,
        'days_late': days_late,
        'total_hours': round(total_hours, 1),
        'week_labels': json.dumps(week_labels),
        'week_hours': json.dumps(week_hours),
        'recent_records': recent_records,
    }
    return render(request, 'core/employee_dashboard.html', context)


# ---------------------------------------------------------------------------
# Face Registration (HR only)
# ---------------------------------------------------------------------------
@login_required
def register_face(request):
    """HR registers a new employee with face photo."""
    if not (request.user.is_superuser or _is_hr(request.user)):
        messages.error(request, 'Access denied.')
        return redirect('core:employee_dashboard')

    form = EmployeeRegistrationForm()

    if request.method == 'POST':
        form = EmployeeRegistrationForm(request.POST, request.FILES)
        if form.is_valid():
            employee = form.save()

            # Attempt face encoding if photo provided
            if employee.face_photo:
                try:
                    from .utils.face_utils import encode_face
                    encoding = encode_face(employee.face_photo.path)
                    if encoding is not None:
                        import pickle
                        employee.face_encoding = pickle.dumps(encoding)
                        employee.is_face_registered = True
                        employee.save()
                        messages.success(
                            request,
                            f'Employee {employee.employee_id} registered with face encoding!'
                        )
                    else:
                        messages.warning(
                            request,
                            f'Employee registered but no face detected in the photo. '
                            f'Please upload a clear face photo.'
                        )
                except ImportError:
                    employee.is_face_registered = False
                    employee.save()
                    messages.warning(
                        request,
                        f'Employee {employee.employee_id} registered. '
                        f'face_recognition library not installed — face encoding skipped.'
                    )
            else:
                messages.success(request, f'Employee {employee.employee_id} registered (no face photo).')

            return redirect('core:hr_dashboard')

    departments = Department.objects.all()
    return render(request, 'core/register_face.html', {'form': form, 'departments': departments})


# ---------------------------------------------------------------------------
# Mark Attendance via Face Recognition
# ---------------------------------------------------------------------------
@login_required
def mark_attendance(request):
    """
    Employee marks attendance using webcam face recognition.
    Accepts a base64-encoded image from the webcam.
    """
    emp = _get_employee(request.user)
    if not emp:
        messages.error(request, 'Employee profile not found.')
        return redirect('core:login')

    today = date.today()
    today_record = Attendance.objects.filter(employee=emp, date=today).first()

    if request.method == 'POST':
        form = FaceCaptureForm(request.POST)
        if form.is_valid():
            face_image_data = form.cleaned_data['face_image']

            # Decode base64 image
            try:
                # Remove data URL prefix if present
                if ',' in face_image_data:
                    face_image_data = face_image_data.split(',')[1]
                image_bytes = base64.b64decode(face_image_data)
            except Exception:
                return JsonResponse({'success': False, 'message': 'Invalid image data.'})

            # Attempt face verification
            verified = False
            confidence = 0.0

            if emp.is_face_registered and emp.face_encoding:
                try:
                    import pickle
                    import numpy as np
                    from .utils.face_utils import verify_face

                    known_encoding = pickle.loads(emp.face_encoding)
                    verified, confidence = verify_face(image_bytes, known_encoding)
                except ImportError:
                    # face_recognition not installed
                    from .utils.face_utils import detect_faces_in_frame
                    faces = detect_faces_in_frame(image_bytes)
                    verified = len(faces) > 0
                    confidence = 0.99 if verified else 0.0
            else:
                # No face registered
                return JsonResponse({
                    'success': False,
                    'message': 'No face data found! Please log in as Admin and register your face photo first.'
                })

            if verified:
                now = timezone.now()
                action = request.POST.get('action', 'check_in')

                if action == 'check_in':
                    # Temporary Testing Mode: Allow multiple check-ins
                    # if today_record and today_record.check_in:
                    #     return JsonResponse({
                    #         'success': False,
                    #         'message': 'You have already checked in today.'
                    #     })
                    record, created = Attendance.objects.get_or_create(
                        employee=emp,
                        date=today,
                        defaults={'check_in': now, 'status': 'present', 'is_face_verified': True}
                    )
                    if not created:
                        record.check_in = now
                        record.status = 'present'
                        record.is_face_verified = True
                        record.save()

                    AttendanceLog.objects.create(
                        employee=emp, action='check_in',
                        confidence=confidence, success=True,
                        ip_address=request.META.get('REMOTE_ADDR')
                    )
                    return JsonResponse({
                        'success': True,
                        'message': f'Check-in successful at {now.strftime("%I:%M %p")}',
                        'time': now.strftime("%I:%M %p"),
                    })

                elif action == 'check_out':
                    if not today_record or not today_record.check_in:
                        return JsonResponse({
                            'success': False,
                            'message': 'Please check in first.'
                        })
                    # Temporary Testing Mode: Allow multiple check-outs
                    # if today_record.check_out:
                    #     return JsonResponse({
                    #         'success': False,
                    #         'message': 'You have already checked out today.'
                    #     })
                    today_record.check_out = now
                    today_record.save()  # auto-calculates hours_worked

                    AttendanceLog.objects.create(
                        employee=emp, action='check_out',
                        confidence=confidence, success=True,
                        ip_address=request.META.get('REMOTE_ADDR')
                    )
                    return JsonResponse({
                        'success': True,
                        'message': f'Check-out successful at {now.strftime("%I:%M %p")}. '
                                   f'Hours worked: {today_record.hours_worked}h',
                        'time': now.strftime("%I:%M %p"),
                        'hours': str(today_record.hours_worked),
                    })
            else:
                AttendanceLog.objects.create(
                    employee=emp, action=request.POST.get('action', 'check_in'),
                    confidence=confidence, success=False,
                    ip_address=request.META.get('REMOTE_ADDR')
                )
                return JsonResponse({
                    'success': False,
                    'message': 'Face verification failed. Please try again.'
                })

    context = {
        'employee': emp,
        'today_record': today_record,
    }
    return render(request, 'core/mark_attendance.html', context)


# ---------------------------------------------------------------------------
# Reports
# ---------------------------------------------------------------------------
@login_required
def reports_view(request):
    """
    Attendance reports with filters and visualizations.
    HR sees all employees; regular employees see only their own.
    """
    is_hr_user = request.user.is_superuser or _is_hr(request.user)
    form = AttendanceFilterForm(request.GET or None)

    records = Attendance.objects.select_related('employee__user', 'employee__department')

    if not is_hr_user:
        emp = _get_employee(request.user)
        print("=" * 50)
        print("Employee:", emp.employee_id if emp else None)
        print("is_face_registered:", emp.is_face_registered if emp else None)
        print("face_encoding exists:", bool(emp.face_encoding) if emp else None)
        print("=" * 50)
        if emp:
            records = records.filter(employee=emp)

    # Apply filters
    if form.is_valid():
        if form.cleaned_data.get('start_date'):
            records = records.filter(date__gte=form.cleaned_data['start_date'])
        if form.cleaned_data.get('end_date'):
            records = records.filter(date__lte=form.cleaned_data['end_date'])
        if form.cleaned_data.get('department'):
            records = records.filter(employee__department=form.cleaned_data['department'])
        if form.cleaned_data.get('status'):
            records = records.filter(status=form.cleaned_data['status'])

    # Summary stats
    total = records.count()
    present = records.filter(status__in=['present', 'late']).count()
    avg_hours = records.filter(hours_worked__gt=0).aggregate(avg=Avg('hours_worked'))['avg'] or 0

    context = {
        'form': form,
        'records': records[:200],  # Limit for performance
        'total_records': total,
        'present_count': present,
        'avg_hours': round(avg_hours, 1),
        'is_hr': is_hr_user,
    }
    return render(request, 'core/reports.html', context)


# ---------------------------------------------------------------------------
# AJAX API endpoints for chart data
# ---------------------------------------------------------------------------
@login_required
def chart_data(request):
    """
    Returns JSON data for interactive Plotly charts.
    Demonstrates: ORM queries, JSON serialization, groupby aggregation.
    """
    chart_type = request.GET.get('type', 'weekly_trend')
    today = date.today()

    if chart_type == 'weekly_trend':
        labels, present_data, absent_data = [], [], []
        total_emp = Employee.objects.count() or 1
        for i in range(29, -1, -1):
            d = today - timedelta(days=i)
            labels.append(d.strftime('%b %d'))
            p = Attendance.objects.filter(date=d, status__in=['present', 'late']).count()
            present_data.append(p)
            absent_data.append(total_emp - p)
        return JsonResponse({
            'labels': labels,
            'datasets': [
                {'label': 'Present', 'data': present_data, 'backgroundColor': '#10B981'},
                {'label': 'Absent', 'data': absent_data, 'backgroundColor': '#EF4444'},
            ]
        })

    elif chart_type == 'department_breakdown':
        departments = Department.objects.annotate(
            present=Count(
                'employees__attendance_records',
                filter=Q(employees__attendance_records__date=today, employees__attendance_records__status__in=['present', 'late'])
            ),
            total=Count('employees'),
        )
        return JsonResponse({
            'labels': [d.name for d in departments],
            'present': [d.present for d in departments],
            'total': [d.total for d in departments],
        })

    elif chart_type == 'hours_distribution':
        records = Attendance.objects.filter(
            date__gte=today - timedelta(days=30),
            hours_worked__gt=0,
        ).values_list('hours_worked', flat=True)
        return JsonResponse({'hours': [float(h) for h in records]})

    return JsonResponse({'error': 'Unknown chart type'}, status=400)


# ---------------------------------------------------------------------------
# ML Predictions endpoint
# ---------------------------------------------------------------------------
@login_required
def ml_predictions(request):
    """
    Returns ML-based attendance predictions.
    Demonstrates: integration with ml_utils for kNN, Decision Tree, etc.
    """
    try:
        from .utils.ml_utils import predict_attendance_summary
        results = predict_attendance_summary()
        return JsonResponse({'success': True, 'predictions': results})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})
