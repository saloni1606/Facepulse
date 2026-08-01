from .views import LeaveRequestViewSet, RegularizationRequestViewSet
"""
URL configuration for the REST API app.

Demonstrates:
- DRF Router: auto-generates URL patterns from ViewSets
- JWT token endpoints: obtain and refresh
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from . import views

# DRF Router auto-generates RESTful URL patterns
router = DefaultRouter()
router.register(r'departments', views.DepartmentViewSet, basename='department')
router.register(r'employees', views.EmployeeViewSet, basename='employee')
router.register(r'attendance', views.AttendanceViewSet, basename='attendance')
router.register(r'logs', views.AttendanceLogViewSet, basename='attendance-log')
router.register(r'leaves', LeaveRequestViewSet, basename='leaves')
router.register(r'regularization', RegularizationRequestViewSet, basename='regularization')
router.register(r'notifications', views.NotificationViewSet, basename='notifications')

urlpatterns = [
    # JWT Authentication endpoints
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/login/', views.APILoginView.as_view(), name='api_login'),
    path('auth/change-password/', views.APIChangePasswordView.as_view(), name='api_change_password'),
    path('auth/request-password-reset/', views.PasswordResetRequestView.as_view(), name='request_password_reset'),
    path('reports/', views.ReportsView.as_view(), name='reports'),

    # ViewSet routes
    path('', include(router.urls)),
]