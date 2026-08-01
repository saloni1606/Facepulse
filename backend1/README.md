# 🤖 FaceAttend AI — AI-Powered Employee Face Recognition Attendance System

A comprehensive Django project demonstrating all topics from **"Fundamentals of Computer Science using Python - II"**.

## ✨ Features

- **Dual Login**: HR/Admin and Employee portals
- **Face Registration**: HR registers employees with face photos
- **Face Recognition Attendance**: Employees check-in/out via webcam
- **Real-time Dashboard**: KPI cards, Plotly charts, department analytics
- **ML Predictions**: Compare kNN, Decision Tree, Random Forest, SVM
- **REST API**: Full CRUD with JWT authentication for mobile apps
- **Attendance Reports**: Filterable, exportable attendance records

## 🎨 Design

| Element | Color |
|---------|-------|
| Primary | `#1E3A8A` (Deep Blue) |
| Secondary | `#3B82F6` (Bright Blue) |
| Accent | `#10B981` (Green) |
| Background | `#F8FAFC` (Light Gray) |
| Text | `#1F2937` (Dark Slate) |

## 🚀 Quick Start

```bash
# 1. Create virtual environment
python -m venv venv
venv\Scripts\activate       # Windows
# source venv/bin/activate  # Linux/Mac

# 2. Install dependencies
pip install -r requirements.txt

# 3. Run migrations
python manage.py migrate

# 4. Create superuser (HR admin)
python manage.py createsuperuser

# 5. Run development server
python manage.py runserver
```

Then visit: **http://127.0.0.1:8000/**

## 📁 Project Structure

```
face_attendance_system/
├── manage.py                   # Django entry point
├── requirements.txt            # Dependencies
├── .env                        # Environment variables
├── attendance_system/          # Project configuration
│   ├── settings.py             # Django settings (REST, JWT, CORS)
│   ├── urls.py                 # Root URL dispatcher
│   ├── wsgi.py / asgi.py       # Server entry points
├── core/                       # Main application
│   ├── models.py               # Employee, Attendance, Department
│   ├── views.py                # MVT views with auth decorators
│   ├── forms.py                # Django forms with CSRF
│   ├── admin.py                # Admin customization
│   ├── urls.py                 # App URL patterns
│   ├── utils/
│   │   ├── face_utils.py       # Face recognition (CNN, Transfer Learning)
│   │   ├── data_analysis.py    # Pandas EDA, Seaborn, Plotly, NetworkX
│   │   └── ml_utils.py         # kNN, DT, RF, SVM, Regression, Keras
│   ├── templates/core/         # HTML templates (Bootstrap 5)
│   └── static/core/css/        # Custom CSS
├── api/                        # REST API (DRF)
│   ├── serializers.py          # ModelSerializers
│   ├── views.py                # ViewSets
│   ├── urls.py                 # Router + JWT endpoints
│   └── authentication.py       # Custom permissions
├── notebooks/
│   └── Attendance_EDA.ipynb    # Jupyter notebook EDA demo
└── docs/
    └── EXPLANATION.md           # Syllabus topic mapping
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/token/` | Get JWT access + refresh tokens |
| POST | `/api/token/refresh/` | Refresh JWT token |
| GET | `/api/employees/` | List employees (HR only) |
| GET | `/api/employees/me/` | Current employee profile |
| GET | `/api/attendance/` | List attendance records |
| GET | `/api/attendance/today/` | Today's attendance summary |
| GET | `/api/attendance/stats/` | Aggregated statistics |
| POST | `/api/attendance/mark/` | Mark check-in/check-out |
| GET/POST | `/api/departments/` | CRUD departments |

## 🧪 Testing

```bash
# Run Django tests
python manage.py test

# Access API with curl
curl -X POST http://127.0.0.1:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

## 📋 Notes

- **Face Recognition**: Requires `dlib` and `face_recognition`. Falls back to demo mode if unavailable.
- **Database**: Uses SQLite by default. Configure PostgreSQL in `.env` for production.
- **Media Files**: Employee face photos are stored in `media/employee_faces/`.
