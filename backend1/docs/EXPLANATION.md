# EXPLANATION — Comprehensive Syllabus Coverage

This document provides a detailed explanation of how each syllabus topic from
**"Fundamentals of Computer Science using Python - II"** is implemented in this project.

---

## 1. Data Analysis with Pandas & EDA

### File: `core/utils/data_analysis.py`

#### Series
A Pandas **Series** is a 1D labeled array. In `attendance_eda()`:
```python
status_counts = df['status'].value_counts()  # Returns a Series
```
- `df['status']` extracts a single column as a Series
- `.value_counts()` returns a Series of counts indexed by unique values

#### DataFrame
A **DataFrame** is a 2D labeled data structure. In `get_attendance_dataframe()`:
```python
df = pd.DataFrame(list(records))
```
We convert Django ORM QuerySet results (list of dicts) into a DataFrame.

#### read_csv
Demonstrated in `generate_sample_csv()` which creates CSV data, and in the
Jupyter notebook where `pd.read_csv()` loads it.

#### Data Cleaning
```python
df['hours_worked'] = pd.to_numeric(df['hours_worked'], errors='coerce').fillna(0)
df['full_name'] = df['first_name'].fillna('') + ' ' + df['last_name'].fillna('')
```
- `fillna()`: Replaces NaN values
- `to_numeric(errors='coerce')`: Converts strings to numbers, invalid → NaN
- Type conversion with `.astype()`

#### groupby
```python
dept_stats = df.groupby('department').agg(
    avg_hours=('hours_worked', 'mean'),
    total_present=('is_present', 'sum'),
)
```
Groups data by department and computes aggregates (mean, sum, count).

#### merge
```python
merged = pd.merge(emp_summary, name_map, on='employee_id', how='left')
```
SQL-style join between two DataFrames on a common key.

#### describe
```python
results['describe'] = numeric_cols.describe().round(2).to_dict()
```
Generates summary statistics: count, mean, std, min, 25%, 50%, 75%, max.

#### corr
```python
corr_matrix = numeric_cols.corr().round(3)
```
Computes pairwise Pearson correlation between numeric columns.

#### Outlier Detection (IQR)
```python
Q1 = df[column].quantile(0.25)
Q3 = df[column].quantile(0.75)
IQR = Q3 - Q1
outliers = (df[column] < Q1 - 1.5*IQR) | (df[column] > Q3 + 1.5*IQR)
```

---

## 2. Data Visualization

### File: `core/utils/data_analysis.py`

#### Seaborn Boxplot
```python
sns.boxplot(data=df, x='department', y='hours_worked', palette='Blues_d')
```
Shows distribution of hours worked per department with quartiles.

#### Seaborn Heatmap
```python
sns.heatmap(corr, annot=True, cmap='coolwarm', center=0)
```
Visualizes the correlation matrix with color-coded cells.

#### Seaborn Scatter
```python
sns.scatterplot(data=df, x='day_num', y='hours_worked', hue='status')
```
Shows relationship between day of week and hours worked, colored by status.

#### Plotly Interactive Charts
```python
fig = go.Figure()
fig.add_trace(go.Scatter(x=daily['date'], y=daily['present'], mode='lines+markers'))
```
Creates interactive charts with hover, zoom, and pan capabilities.
Used in `hr_dashboard.html` via `Plotly.newPlot()`.

#### NetworkX
```python
G = nx.Graph()
G.add_node(dept.name, size=emp_count * 200)
G.add_edge(d1.name, d2.name, weight=weight)
nx.draw_networkx_nodes(G, pos, node_size=sizes)
```
Creates a department collaboration network graph.

---

## 3. Machine Learning

### File: `core/utils/ml_utils.py`

All models use `train_test_split` for evaluation and `accuracy_score` for metrics.

#### kNN (K-Nearest Neighbors)
Classifies based on the K closest training samples using Euclidean distance.
Feature scaling with `StandardScaler` is critical for distance-based algorithms.

#### Decision Tree
Makes decisions by splitting features at optimal thresholds.
`feature_importances_` shows which features matter most.

#### Random Forest
Ensemble of many decision trees. More robust, less prone to overfitting.

#### SVM (Support Vector Machine)
Finds the hyperplane that maximally separates classes.
Uses kernel trick (`rbf`) for non-linear boundaries.

#### Linear Regression
Fits `y = w₁x₁ + w₂x₂ + ... + b` to predict continuous hours worked.

#### Polynomial Regression
Extends linear regression with polynomial features: `x², x³, x₁·x₂`, etc.

---

## 4. Deep Learning

### Files: `core/utils/ml_utils.py`, `core/utils/face_utils.py`

#### Neural Network with Keras
```python
model = keras.Sequential([
    layers.Dense(64, activation='relu'),     # ReLU activation
    layers.Dense(32, activation='relu'),
    layers.Dense(1, activation='sigmoid'),   # Sigmoid for binary classification
])
```
- **ReLU**: `f(x) = max(0, x)` — used in hidden layers
- **Sigmoid**: `f(x) = 1/(1+e^(-x))` — maps output to [0,1] for binary classification
- **Softmax**: Used in `build_keras_multiclass()` for multi-class output

#### CNN Basics
```python
layers.Conv2D(32, (3,3), activation='relu')  # Convolutional layer
layers.MaxPooling2D((2,2))                    # Pooling layer
layers.Flatten()                               # 2D → 1D
layers.Dense(10, activation='softmax')         # Classification head
```

#### Transfer Learning
`face_recognition` library uses a pre-trained ResNet model (trained on millions of faces)
to generate 128-dimensional face embeddings. We use these embeddings without retraining —
this is **Transfer Learning**.

---

## 5. Web Scraping & APIs

### File: `core/utils/data_analysis.py`

#### requests
```python
response = requests.get('https://date.nager.at/api/v3/PublicHolidays/2026/IN')
data = response.json()
```

#### BeautifulSoup
```python
soup = BeautifulSoup(html, 'lxml')
table = soup.find('table', class_='holiday-table')
rows = table.find('tbody').find_all('tr')
```

#### Pagination
```python
next_link = soup.find('a', class_='next-page')
next_url = next_link.get('href')  # Follow this URL for next page
```

---

## 6. Django Framework

| Concept | Implementation |
|---------|---------------|
| **MVT** | Models in `models.py`, Views in `views.py`, Templates in `templates/` |
| **ORM** | `Employee.objects.filter()`, `Attendance.objects.aggregate()` |
| **Migrations** | Auto-generated via `python manage.py makemigrations` |
| **Forms** | `ModelForm` in `forms.py` with validation |
| **Auth** | `authenticate()`, `login()`, `@login_required` |
| **CSRF** | `{% csrf_token %}` in all POST forms |

---

## 7. REST APIs & Backend Services

| Concept | Implementation |
|---------|---------------|
| **DRF** | `api/views.py` — ViewSets with CRUD |
| **Serializers** | `api/serializers.py` — ModelSerializer, nested serializers |
| **ViewSets** | `ModelViewSet` for auto CRUD + `@action` for custom endpoints |
| **JWT** | `TokenObtainPairView` at `/api/token/` |
| **Permissions** | `IsHRUser`, `IsOwnerOrHR` in `authentication.py` |
