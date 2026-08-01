"""
Admin configuration for the Face Attendance System.

Demonstrates:
- Django Admin customization
- list_display, list_filter, search_fields, readonly_fields
"""

from django.contrib import admin
from .models import Department, Employee, Attendance, AttendanceLog


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ('name', 'employee_count', 'created_at')
    search_fields = ('name',)


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ('employee_id', 'full_name', 'department', 'role', 'is_face_registered', 'date_of_joining')
    list_filter = ('role', 'department', 'is_face_registered')
    search_fields = ('employee_id', 'user__first_name', 'user__last_name', 'user__email')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ('employee', 'date', 'check_in', 'check_out', 'status', 'hours_worked', 'is_face_verified')
    list_filter = ('status', 'date', 'is_face_verified')
    search_fields = ('employee__employee_id', 'employee__user__first_name')
    date_hierarchy = 'date'


@admin.register(AttendanceLog)
class AttendanceLogAdmin(admin.ModelAdmin):
    list_display = ('employee', 'action', 'timestamp', 'confidence', 'success')
    list_filter = ('action', 'success')
    readonly_fields = ('timestamp',)
