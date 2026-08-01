# 📋 Project Plan — FaceAttend AI

## Syllabus Topic ↔ File Mapping

This document maps every topic from **"Fundamentals of Computer Science using Python - II"** to the specific file(s) in this project that demonstrate it.

---

### 1. Data Analysis with Pandas & EDA

| Topic | File | Function/Section |
|-------|------|-----------------|
| Series | `core/utils/data_analysis.py` | `status_counts = df['status'].value_counts()` |
| DataFrame | `core/utils/data_analysis.py` | `get_attendance_dataframe()` |
| read_csv | `core/utils/data_analysis.py` | `generate_sample_csv()` + notebook |
| Data Cleaning | `core/utils/data_analysis.py` | `fillna()`, `to_numeric()`, type conversion |
| groupby | `core/utils/data_analysis.py` | `attendance_eda()` — dept & day-of-week groups |
| merge | `core/utils/data_analysis.py` | `pd.merge(emp_summary, name_map)` |
| describe | `core/utils/data_analysis.py` | `numeric_cols.describe()` |
| corr | `core/utils/data_analysis.py` | `numeric_cols.corr()` |
| Outliers | `core/utils/data_analysis.py` | `detect_outliers_iqr()` — IQR method |

### 2. Data Visualization

| Topic | File | Function/Section |
|-------|------|-----------------|
| Seaborn boxplot | `core/utils/data_analysis.py` | `generate_seaborn_charts()` |
| Seaborn scatter | `core/utils/data_analysis.py` | `generate_seaborn_charts()` |
| Seaborn heatmap | `core/utils/data_analysis.py` | `generate_seaborn_charts()` |
| Plotly interactive | `core/utils/data_analysis.py` | `generate_plotly_charts()` |
| Plotly in templates | `core/templates/core/hr_dashboard.html` | `Plotly.newPlot()` |
| NetworkX | `core/utils/data_analysis.py` | `generate_network_graph()` |

### 3. Machine Learning

| Topic | File | Function |
|-------|------|----------|
| kNN | `core/utils/ml_utils.py` | `predict_attendance_knn()` |
| Decision Tree | `core/utils/ml_utils.py` | `predict_attendance_decision_tree()` |
| Random Forest | `core/utils/ml_utils.py` | `predict_attendance_random_forest()` |
| SVM | `core/utils/ml_utils.py` | `predict_attendance_svm()` |
| Linear Regression | `core/utils/ml_utils.py` | `predict_hours_linear()` |
| Polynomial Regression | `core/utils/ml_utils.py` | `predict_hours_polynomial()` |

### 4. Deep Learning

| Topic | File | Function |
|-------|------|----------|
| Neural Network (Keras) | `core/utils/ml_utils.py` | `build_keras_classifier()` |
| ReLU activation | `core/utils/ml_utils.py` | `Dense(64, activation='relu')` |
| Sigmoid activation | `core/utils/ml_utils.py` | `Dense(1, activation='sigmoid')` |
| Softmax activation | `core/utils/ml_utils.py` | `build_keras_multiclass()` |
| CNN basics | `core/utils/ml_utils.py` | `build_cnn_demo()` |
| Transfer Learning | `core/utils/face_utils.py` | Uses pre-trained ResNet via face_recognition |

### 5. Web Scraping & APIs

| Topic | File | Function |
|-------|------|----------|
| BeautifulSoup | `core/utils/data_analysis.py` | `scrape_public_holidays()` |
| requests | `core/utils/data_analysis.py` | `scrape_public_holidays()` |
| JSON parsing | `core/utils/data_analysis.py` | `response.json()` |
| Pagination | `core/utils/data_analysis.py` | `soup.find('a', class_='next-page')` |

### 6. Django Framework

| Topic | File |
|-------|------|
| MVT Architecture | `core/models.py`, `core/views.py`, `core/templates/` |
| Models & ORM | `core/models.py` — Employee, Attendance, Department |
| Migrations | Auto-generated from models via `manage.py migrate` |
| Forms | `core/forms.py` — ModelForm, form validation |
| Authentication | `core/views.py` — `login_view`, `@login_required` |
| CSRF Protection | All templates use `{% csrf_token %}` |

### 7. REST APIs & Backend Services

| Topic | File |
|-------|------|
| Django REST Framework | `api/views.py` — ModelViewSets |
| Serializers | `api/serializers.py` — ModelSerializer |
| ViewSets | `api/views.py` — CRUD + custom actions |
| JWT Authentication | `api/urls.py` — TokenObtainPairView |
| Custom Permissions | `api/authentication.py` — IsHRUser, IsOwnerOrHR |
