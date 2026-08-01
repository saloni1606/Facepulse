from core.models import LeaveRequest, RegularizationRequest
"""
DRF Serializers for the Face Attendance System.

Demonstrates:
- ModelSerializer: auto-generates fields from Django models
- SerializerMethodField: computed/custom fields
- Nested serializers
- Validation logic in serializers
"""

from rest_framework import serializers
from django.contrib.auth.models import User
from core.models import Department, Employee, Attendance, AttendanceLog


class UserSerializer(serializers.ModelSerializer):
    """Serializer for Django's built-in User model."""
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email']
        read_only_fields = ['id']


class DepartmentSerializer(serializers.ModelSerializer):
    """Serializer for Department model."""
    employee_count = serializers.IntegerField(source='employee_count', read_only=True)

    class Meta:
        model = Department
        fields = ['id', 'name', 'description', 'employee_count', 'created_at']
        read_only_fields = ['id', 'created_at']

    # Allow employee_count property to work
    def get_fields(self):
        fields = super().get_fields()
        # Override source to use SerializerMethodField
        fields['employee_count'] = serializers.SerializerMethodField()
        return fields

    def get_employee_count(self, obj):
        return obj.employees.count()


class EmployeeSerializer(serializers.ModelSerializer):
    """
    Serializer for Employee model with nested user data.
    Demonstrates nested serialization and SerializerMethodField.
    """
    user = UserSerializer(read_only=True)
    full_name = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', required=False, allow_blank=True)
    email = serializers.EmailField(source='user.email', required=False, allow_blank=True)

    class Meta:
        model = Employee
        fields =[
    'id',
    'user',
    'employee_id',
    'full_name',
    'department',
    'department_name',
    'role',
    'phone',
    'designation',
    'gender',
    'address',
    'date_of_joining',
    'is_face_registered',
    'created_at',
    'first_name',
    'last_name',
     'email',
     'must_change_password',
        ] 
        read_only_fields = ['id', 'is_face_registered', 'created_at', 'must_change_password']

    def get_full_name(self, obj):
        return obj.full_name

    def get_department_name(self, obj):
        return obj.department.name if obj.department else None

    def update(self, instance, validated_data):
        # Extract user data if provided (nested dict created by DRF's source mapping)
        user_data = validated_data.pop('user', None)

        # Update Employee fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update linked User fields
        if user_data:
            user = instance.user
            for attr, value in user_data.items():
                setattr(user, attr, value)
            user.save()

        return instance


class EmployeeCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating an employee (with flat name and optional user fields)."""
    name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    first_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    last_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    email = serializers.EmailField(write_only=True, required=False, allow_blank=True)
    username = serializers.CharField(write_only=True, required=False)
    password = serializers.CharField(write_only=True, required=False, style={'input_type': 'password'})
    face_images = serializers.ListField(child=serializers.CharField(), write_only=True, required=False)

    class Meta:
        model = Employee
        fields = [
    'name',
    'first_name',
    'last_name',
    'username',
    'password',
    'email',
    'employee_id',
    'department',
    'role',
    'phone',
    'designation',
    'gender',
    'address',
    'date_of_joining',
    'face_photo',
    'face_images',
]
    def validate_username(self, value):
        if value and User.objects.filter(username=value).exists():
            raise serializers.ValidationError('Username already taken.')
        return value

    def validate_email(self, value):
        if value and User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered.')
        return value

    def create(self, validated_data):
        import random
        face_images = validated_data.pop('face_images', [])
        
        # Resolve Name to first_name/last_name
        full_name = validated_data.pop('name', '')
        first_name = validated_data.pop('first_name', '')
        last_name = validated_data.pop('last_name', '')
        
        if full_name and not (first_name or last_name):
            parts = full_name.strip().split(' ', 1)
            first_name = parts[0]
            last_name = parts[1] if len(parts) > 1 else ''

        employee_id = validated_data.get('employee_id')
        username = validated_data.pop('username', None)
        if not username:
            username = employee_id if employee_id else f"user_{random.randint(1000, 9999)}"
            # Ensure unique username
            base_username = username
            counter = 1
            while User.objects.filter(username=username).exists():
                username = f"{base_username}_{counter}"
                counter += 1

        email = validated_data.pop('email', None)
        if not email:
            email = f"{username}@company.com"

        password = validated_data.pop('password', 'pass1234')

        user = User.objects.create_user(
            username=username,
            password=password,
            first_name=first_name,
            last_name=last_name,
            email=email,
        )

        employee = Employee.objects.create(user=user, **validated_data)

        # Process 5 face images from webcam
        if face_images:
            try:
                from core.utils.face_utils import get_embedding_from_base64, average_and_normalize_embeddings
                import pickle
                
                encodings = []
                for base64_str in face_images:
                    enc = get_embedding_from_base64(base64_str)
                    if enc is not None:
                        encodings.append(enc)
                
                if encodings:
                    avg_normalized_enc = average_and_normalize_embeddings(encodings)
                    if avg_normalized_enc is not None:
                        employee.face_encoding = pickle.dumps(avg_normalized_enc)
                        employee.is_face_registered = True
                        employee.save()
            except Exception as e:
                print(f"Error processing face images in serializer: {e}")
        elif employee.face_photo:
            # Single photo fallback
            try:
                from core.utils.face_utils import encode_face, average_and_normalize_embeddings
                import pickle
                enc = encode_face(employee.face_photo.path)
                if enc is not None:
                    # Normalize single encoding
                    avg_normalized_enc = average_and_normalize_embeddings([enc])
                    employee.face_encoding = pickle.dumps(avg_normalized_enc)
                    employee.is_face_registered = True
                    employee.save()
            except Exception as e:
                print(f"Error generating face encoding in API serializer: {e}")

        return employee


class AttendanceSerializer(serializers.ModelSerializer):
    """
    Serializer for Attendance records.
    Includes employee name for readability.
    """
    employee_name = serializers.SerializerMethodField()
    employee_id_str = serializers.CharField(source='employee.employee_id', read_only=True)

    class Meta:
        model = Attendance
        fields = [
            'id', 'employee', 'employee_id_str', 'employee_name',
            'date', 'check_in', 'check_out', 'status',
            'hours_worked', 'is_face_verified', 'notes', 'created_at',
        ]
        read_only_fields = ['id', 'hours_worked', 'created_at']

    def get_employee_name(self, obj):
        return obj.employee.full_name


class AttendanceLogSerializer(serializers.ModelSerializer):
    """Serializer for attendance audit logs."""
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)

    class Meta:
        model = AttendanceLog
        fields = ['id', 'employee', 'employee_name', 'timestamp', 'action', 'confidence', 'success']
        read_only_fields = ['id', 'timestamp']


class AttendanceStatsSerializer(serializers.Serializer):
    """Serializer for aggregated attendance statistics."""
    total_employees = serializers.IntegerField()
    present_today = serializers.IntegerField()
    absent_today = serializers.IntegerField()
    late_today = serializers.IntegerField()
    avg_hours = serializers.FloatField()
    attendance_rate = serializers.FloatField()


class LeaveRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(
        source="employee.full_name",
        read_only=True
    )

    employee_id = serializers.CharField(
        source="employee.employee_id",
        read_only=True
    )

    reviewed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = LeaveRequest

        fields = [
            "id",
            "employee",
            "employee_name",
            "employee_id",
            "leave_type",
            "start_date",
            "end_date",
            "reason",
            "status",
            "remarks",
            "applied_at",
            "reviewed_at",
            "reviewed_by_name",
        ]

        read_only_fields = [
            "employee",
            "status",
            "applied_at",
            "reviewed_at",
            "reviewed_by_name",
        ]

    def get_reviewed_by_name(self, obj):
        if obj.reviewed_by:
            return obj.reviewed_by.get_full_name()


class RegularizationRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(
        source="employee.full_name",
        read_only=True
    )

    employee_id = serializers.CharField(
        source="employee.employee_id",
        read_only=True
    )

    reviewed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = RegularizationRequest
        fields = [
            "id",
            "employee",
            "employee_name",
            "employee_id",
            "date",
            "requested_check_out",
            "approved_check_out",
            "reason",
            "status",
            "requested_at",
            "reviewed_at",
            "reviewed_by_name",
        ]
        read_only_fields = [
            "employee",
            "status",
            "approved_check_out",
            "requested_at",
            "reviewed_at",
            "reviewed_by_name",
        ]

    def get_reviewed_by_name(self, obj):
        if obj.reviewed_by:
            return obj.reviewed_by.get_full_name()
        return None


from core.models import Notification

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'recipient', 'message', 'is_read', 'created_at']
        read_only_fields = ['id', 'recipient', 'created_at']