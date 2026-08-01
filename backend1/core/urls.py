"""
URL patterns for the core app.

Demonstrates:
- Django URL routing with named patterns
- app_name namespace for reverse URL lookups
"""

from django.urls import path
from . import views

app_name = 'core'

urlpatterns = [
    # Authentication
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('', views.router_view, name='router'),

    # Dashboards & Management
    path('dashboard/hr/', views.hr_dashboard, name='hr_dashboard'),
    path('dashboard/employee/', views.employee_dashboard, name='employee_dashboard'),
    path('delete-employee/<int:employee_id>/', views.delete_employee, name='delete_employee'),

    # Face Registration & Attendance
    path('register-face/', views.register_face, name='register_face'),
    path('mark-attendance/', views.mark_attendance, name='mark_attendance'),

    # Reports
    path('reports/', views.reports_view, name='reports'),

    # AJAX endpoints
    path('api/charts/', views.chart_data, name='chart_data'),
    path('api/ml-predictions/', views.ml_predictions, name='ml_predictions'),
]
