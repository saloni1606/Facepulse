"""
Custom Authentication & Permission classes.

Demonstrates:
- Custom DRF permissions
- JWT authentication (via djangorestframework-simplejwt)
- Role-based access control
"""

from rest_framework import permissions


class IsHRUser(permissions.BasePermission):
    """
    Permission class that only allows HR/Admin users.
    Used to protect HR-only API endpoints.
    """
    message = 'HR/Admin access required.'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        try:
            return request.user.employee_profile.role == 'hr'
        except Exception:
            return False


class IsEmployeeUser(permissions.BasePermission):
    """
    Permission class that allows authenticated employees.
    """
    message = 'Employee access required.'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        try:
            return hasattr(request.user, 'employee_profile')
        except Exception:
            return False


class IsOwnerOrHR(permissions.BasePermission):
    """
    Object-level permission: allows the employee to see their own data,
    or HR to see any data.
    """
    def has_object_permission(self, request, view, obj):
        if request.user.is_superuser:
            return True
        try:
            if request.user.employee_profile.role == 'hr':
                return True
        except Exception:
            pass
        # Check if the object belongs to the requesting user
        if hasattr(obj, 'employee'):
            return obj.employee.user == request.user
        if hasattr(obj, 'user'):
            return obj.user == request.user
        return False


import ipaddress
import os

class IsKioskAllowedIP(permissions.BasePermission):
    """
    Permission class that restricts access to allowlisted CIDRs in environment settings.
    """
    message = 'Access denied: IP address is not allowlisted for Face Attendance Kiosk.'

    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

    def has_permission(self, request, view):
        allowed_cidrs_str = os.environ.get('FACE_MARK_ALLOWED_CIDRS', '')
        if not allowed_cidrs_str:
            # Default to allowing localhost for testing if environment variable is not defined
            allowed_cidrs_str = '127.0.0.1/32,::1/128'

        client_ip_str = self.get_client_ip(request)
        if not client_ip_str:
            return False

        try:
            client_ip = ipaddress.ip_address(client_ip_str)
        except ValueError:
            return False

        cidr_list = [c for cidr in allowed_cidrs_str.split(',') if (c := cidr.strip())]
        for cidr in cidr_list:
            try:
                network = ipaddress.ip_network(cidr, strict=False)
                if client_ip in network:
                    return True
            except ValueError:
                pass

        return False
