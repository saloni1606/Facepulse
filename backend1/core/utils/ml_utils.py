"""
Machine Learning & Deep Learning Utilities.

Demonstrates:
- kNN (K-Nearest Neighbors) Classifier
- Decision Tree Classifier
- Random Forest Classifier
- SVM (Support Vector Machine) Classifier
- Linear Regression
- Polynomial Regression
- Neural Network with Keras (Dense, ReLU, Sigmoid, Softmax)
- CNN Architecture Demo
- Transfer Learning concept
"""

import logging
import numpy as np
import pandas as pd


logger = logging.getLogger(__name__)


def _prepare_attendance_features() -> tuple:
    """
    Prepare feature matrix (X) and target (y) from attendance data.

    Features:
    - day_of_week (0-6)
    - month (1-12)
    - is_monday (bool)
    - is_friday (bool)
    - prev_day_present (bool)

    Target:
    - is_present (1 or 0)

    Returns:
        (X, y, feature_names) or (None, None, None) if insufficient data.
    """
    from core.models import Attendance

    records = Attendance.objects.values('employee__employee_id', 'date', 'status', 'hours_worked')
    df = pd.DataFrame(list(records))

    if df.empty or len(df) < 20:
        # Generate synthetic data for demo when real data is scarce
        return _generate_synthetic_data()

    df.columns = ['employee_id', 'date', 'status', 'hours_worked']
    df['date'] = pd.to_datetime(df['date'])
    df['is_present'] = df['status'].isin(['present', 'late']).astype(int)
    df['day_of_week'] = df['date'].dt.dayofweek
    df['month'] = df['date'].dt.month
    df['is_monday'] = (df['day_of_week'] == 0).astype(int)
    df['is_friday'] = (df['day_of_week'] == 4).astype(int)
    df['hours_worked'] = pd.to_numeric(df['hours_worked'], errors='coerce').fillna(0)

    feature_names = ['day_of_week', 'month', 'is_monday', 'is_friday', 'hours_worked']
    X = df[feature_names].values
    y = df['is_present'].values

    return X, y, feature_names


def _generate_synthetic_data() -> tuple:
    """Generate synthetic attendance data for ML demos when real data is insufficient."""
    np.random.seed(42)
    n_samples = 500

    day_of_week = np.random.randint(0, 7, n_samples)
    month = np.random.randint(1, 13, n_samples)
    is_monday = (day_of_week == 0).astype(int)
    is_friday = (day_of_week == 4).astype(int)
    hours_worked = np.random.normal(7.5, 2, n_samples).clip(0, 12)

    # Target: more likely present on weekdays, less on weekends
    prob_present = 0.85 - 0.3 * (day_of_week >= 5).astype(float)
    prob_present += 0.05 * is_monday - 0.05 * is_friday
    is_present = (np.random.random(n_samples) < prob_present).astype(int)

    feature_names = ['day_of_week', 'month', 'is_monday', 'is_friday', 'hours_worked']
    X = np.column_stack([day_of_week, month, is_monday, is_friday, hours_worked])

    return X, is_present, feature_names


# ═══════════════════════════════════════════════════════════════════════════
# CLASSIFICATION MODELS
# ═══════════════════════════════════════════════════════════════════════════

def predict_attendance_knn(n_neighbors: int = 5) -> dict:
    """
    K-Nearest Neighbors Classifier for attendance prediction.

    Demonstrates:
    - kNN algorithm
    - train_test_split
    - accuracy_score, classification_report
    """
    from sklearn.model_selection import train_test_split
    from sklearn.neighbors import KNeighborsClassifier
    from sklearn.metrics import accuracy_score, classification_report
    from sklearn.preprocessing import StandardScaler

    X, y, feature_names = _prepare_attendance_features()
    if X is None:
        return {'error': 'Insufficient data'}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # Scale features for kNN (distance-based)
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = KNeighborsClassifier(n_neighbors=n_neighbors)
    model.fit(X_train_scaled, y_train)
    y_pred = model.predict(X_test_scaled)

    return {
        'model': 'K-Nearest Neighbors',
        'n_neighbors': n_neighbors,
        'accuracy': round(accuracy_score(y_test, y_pred) * 100, 2),
        'report': classification_report(y_test, y_pred, output_dict=True, zero_division=0),
        'feature_names': feature_names,
    }


def predict_attendance_decision_tree(max_depth: int = 5) -> dict:
    """
    Decision Tree Classifier for attendance prediction.

    Demonstrates:
    - Decision Tree algorithm
    - Feature importance
    """
    from sklearn.model_selection import train_test_split
    from sklearn.tree import DecisionTreeClassifier
    from sklearn.metrics import accuracy_score, classification_report

    X, y, feature_names = _prepare_attendance_features()
    if X is None:
        return {'error': 'Insufficient data'}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = DecisionTreeClassifier(max_depth=max_depth, random_state=42)
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    importance = dict(zip(feature_names, [round(v, 4) for v in model.feature_importances_]))

    return {
        'model': 'Decision Tree',
        'max_depth': max_depth,
        'accuracy': round(accuracy_score(y_test, y_pred) * 100, 2),
        'report': classification_report(y_test, y_pred, output_dict=True, zero_division=0),
        'feature_importance': importance,
    }


def predict_attendance_random_forest(n_estimators: int = 100) -> dict:
    """
    Random Forest Classifier for attendance prediction.

    Demonstrates:
    - Ensemble method: Random Forest (many decision trees)
    - Feature importance averaging across trees
    """
    from sklearn.model_selection import train_test_split
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.metrics import accuracy_score, classification_report

    X, y, feature_names = _prepare_attendance_features()
    if X is None:
        return {'error': 'Insufficient data'}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestClassifier(n_estimators=n_estimators, max_depth=10, random_state=42)
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    importance = dict(zip(feature_names, [round(v, 4) for v in model.feature_importances_]))

    return {
        'model': 'Random Forest',
        'n_estimators': n_estimators,
        'accuracy': round(accuracy_score(y_test, y_pred) * 100, 2),
        'report': classification_report(y_test, y_pred, output_dict=True, zero_division=0),
        'feature_importance': importance,
    }


def predict_attendance_svm(kernel: str = 'rbf') -> dict:
    """
    Support Vector Machine Classifier for attendance prediction.

    Demonstrates:
    - SVM with different kernels (linear, rbf, poly)
    - Feature scaling (critical for SVM)
    """
    from sklearn.model_selection import train_test_split
    from sklearn.svm import SVC
    from sklearn.metrics import accuracy_score, classification_report
    from sklearn.preprocessing import StandardScaler

    X, y, feature_names = _prepare_attendance_features()
    if X is None:
        return {'error': 'Insufficient data'}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = SVC(kernel=kernel, probability=True, random_state=42)
    model.fit(X_train_scaled, y_train)
    y_pred = model.predict(X_test_scaled)

    return {
        'model': 'Support Vector Machine',
        'kernel': kernel,
        'accuracy': round(accuracy_score(y_test, y_pred) * 100, 2),
        'report': classification_report(y_test, y_pred, output_dict=True, zero_division=0),
        'n_support_vectors': model.n_support_.tolist(),
    }


# ═══════════════════════════════════════════════════════════════════════════
# REGRESSION MODELS
# ═══════════════════════════════════════════════════════════════════════════

def _prepare_hours_features() -> tuple:
    """Prepare features for hours worked regression."""
    X, y_class, feature_names = _prepare_attendance_features()
    if X is None:
        return None, None, None

    # For regression, use hours_worked (last feature) as target
    y_hours = X[:, -1].copy()  # hours_worked column
    X_reg = X[:, :-1]  # All features except hours_worked
    reg_features = feature_names[:-1]

    # Only keep rows where employee was present
    mask = y_class == 1
    return X_reg[mask], y_hours[mask], reg_features


def predict_hours_linear() -> dict:
    """
    Linear Regression for predicting hours worked.

    Demonstrates:
    - Simple linear regression
    - R² score, MSE, coefficients
    """
    from sklearn.model_selection import train_test_split
    from sklearn.linear_model import LinearRegression
    from sklearn.metrics import r2_score, mean_squared_error

    X, y, feature_names = _prepare_hours_features()
    if X is None or len(X) < 10:
        return {'error': 'Insufficient data'}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = LinearRegression()
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    coefficients = dict(zip(feature_names, [round(c, 4) for c in model.coef_]))

    return {
        'model': 'Linear Regression',
        'r2_score': round(r2_score(y_test, y_pred) * 100, 2),
        'mse': round(mean_squared_error(y_test, y_pred), 4),
        'rmse': round(np.sqrt(mean_squared_error(y_test, y_pred)), 4),
        'intercept': round(model.intercept_, 4),
        'coefficients': coefficients,
    }


def predict_hours_polynomial(degree: int = 3) -> dict:
    """
    Polynomial Regression for predicting hours worked.

    Demonstrates:
    - Polynomial feature transformation
    - Non-linear regression
    - Comparison with linear regression
    """
    from sklearn.model_selection import train_test_split
    from sklearn.linear_model import LinearRegression
    from sklearn.preprocessing import PolynomialFeatures
    from sklearn.metrics import r2_score, mean_squared_error

    X, y, feature_names = _prepare_hours_features()
    if X is None or len(X) < 10:
        return {'error': 'Insufficient data'}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # Transform features to polynomial
    poly = PolynomialFeatures(degree=degree, include_bias=False)
    X_train_poly = poly.fit_transform(X_train)
    X_test_poly = poly.transform(X_test)

    model = LinearRegression()
    model.fit(X_train_poly, y_train)
    y_pred = model.predict(X_test_poly)

    return {
        'model': 'Polynomial Regression',
        'degree': degree,
        'n_features_original': len(feature_names),
        'n_features_polynomial': X_train_poly.shape[1],
        'r2_score': round(r2_score(y_test, y_pred) * 100, 2),
        'mse': round(mean_squared_error(y_test, y_pred), 4),
        'rmse': round(np.sqrt(mean_squared_error(y_test, y_pred)), 4),
    }


# ═══════════════════════════════════════════════════════════════════════════
# DEEP LEARNING (KERAS)
# ═══════════════════════════════════════════════════════════════════════════

def build_keras_classifier() -> dict:
    """
    Build and train a Neural Network classifier using Keras.

    Demonstrates:
    - Sequential model
    - Dense layers
    - Activation functions: ReLU, Sigmoid, Softmax
    - Binary classification with binary_crossentropy
    - Training with fit(), evaluation with evaluate()
    """
    try:
        from tensorflow import keras
        from tensorflow.keras import layers
    except ImportError:
        try:
            import keras
            from keras import layers
        except ImportError:
            return {'error': 'Keras/TensorFlow not installed'}

    from sklearn.model_selection import train_test_split
    from sklearn.preprocessing import StandardScaler

    X, y, feature_names = _prepare_attendance_features()
    if X is None:
        return {'error': 'Insufficient data'}

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test = scaler.transform(X_test)

    # Build Neural Network
    model = keras.Sequential([
        # Input layer + Hidden layer 1 with ReLU activation
        keras.Input(shape=(X_train.shape[1],)),
        layers.Dense(64, activation='relu', name='hidden_1'),
        layers.Dropout(0.3),

        # Hidden layer 2 with ReLU activation
        layers.Dense(32, activation='relu', name='hidden_2'),
        layers.Dropout(0.2),

        # Hidden layer 3 with ReLU activation
        layers.Dense(16, activation='relu', name='hidden_3'),

        # Output layer with Sigmoid activation (binary classification)
        layers.Dense(1, activation='sigmoid', name='output'),
    ])

    model.compile(
        optimizer='adam',
        loss='binary_crossentropy',
        metrics=['accuracy'],
    )

    # Train
    history = model.fit(
        X_train, y_train,
        epochs=30,
        batch_size=32,
        validation_split=0.2,
        verbose=0,
    )

    # Evaluate
    loss, accuracy = model.evaluate(X_test, y_test, verbose=0)

    return {
        'model': 'Keras Neural Network',
        'architecture': [
            'Dense(64, ReLU)', 'Dropout(0.3)',
            'Dense(32, ReLU)', 'Dropout(0.2)',
            'Dense(16, ReLU)',
            'Dense(1, Sigmoid)',
        ],
        'optimizer': 'Adam',
        'loss_function': 'Binary Crossentropy',
        'epochs': 30,
        'test_accuracy': round(accuracy * 100, 2),
        'test_loss': round(loss, 4),
        'training_history': {
            'accuracy': [round(v, 4) for v in history.history.get('accuracy', [])],
            'val_accuracy': [round(v, 4) for v in history.history.get('val_accuracy', [])],
        },
    }


def build_keras_multiclass() -> dict:
    """
    Multiclass Neural Network using Softmax output.

    Demonstrates:
    - Softmax activation for multi-class classification
    - categorical_crossentropy loss
    - One-hot encoding of labels
    """
    try:
        from tensorflow import keras
        from tensorflow.keras import layers
        from tensorflow.keras.utils import to_categorical
    except ImportError:
        try:
            import keras
            from keras import layers
            from keras.utils import to_categorical
        except ImportError:
            return {'error': 'Keras/TensorFlow not installed'}

    from sklearn.model_selection import train_test_split
    from sklearn.preprocessing import StandardScaler, LabelEncoder

    # Use status as multi-class target
    from core.models import Attendance
    records = Attendance.objects.values('date', 'status', 'hours_worked')
    df = pd.DataFrame(list(records))

    if df.empty or len(df) < 30:
        # Synthetic data
        np.random.seed(42)
        n = 500
        df = pd.DataFrame({
            'day': np.random.randint(0, 7, n),
            'month': np.random.randint(1, 13, n),
            'hours': np.random.normal(7, 2, n).clip(0, 12),
            'status': np.random.choice(['present', 'late', 'absent', 'half_day'], n, p=[0.6, 0.15, 0.15, 0.1]),
        })
    else:
        df['date'] = pd.to_datetime(df['date'])
        df['day'] = df['date'].dt.dayofweek
        df['month'] = df['date'].dt.month
        df['hours'] = pd.to_numeric(df['hours_worked'], errors='coerce').fillna(0)

    le = LabelEncoder()
    y_encoded = le.fit_transform(df['status'])
    n_classes = len(le.classes_)
    y_onehot = to_categorical(y_encoded, n_classes)

    X = df[['day', 'month', 'hours']].values

    X_train, X_test, y_train, y_test = train_test_split(X, y_onehot, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test = scaler.transform(X_test)

    model = keras.Sequential([
        keras.Input(shape=(3,)),
        layers.Dense(64, activation='relu'),
        layers.Dense(32, activation='relu'),
        # Softmax output for multi-class
        layers.Dense(n_classes, activation='softmax', name='softmax_output'),
    ])

    model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
    model.fit(X_train, y_train, epochs=20, batch_size=32, verbose=0)
    loss, accuracy = model.evaluate(X_test, y_test, verbose=0)

    return {
        'model': 'Keras Multiclass (Softmax)',
        'classes': le.classes_.tolist(),
        'n_classes': n_classes,
        'activation': 'Softmax',
        'loss': 'Categorical Crossentropy',
        'accuracy': round(accuracy * 100, 2),
    }


def build_cnn_demo() -> dict:
    """
    CNN Architecture demonstration.

    Demonstrates:
    - Conv2D layers
    - MaxPooling2D
    - Flatten
    - Dense output layers
    - Model summary

    Note: This is an architecture demo. In production, face_recognition
    already uses a pre-trained CNN (Transfer Learning).
    """
    try:
        from tensorflow import keras
        from tensorflow.keras import layers
    except ImportError:
        try:
            import keras
            from keras import layers
        except ImportError:
            return {'error': 'Keras/TensorFlow not installed'}

    model = keras.Sequential([
        # Convolutional Block 1
        keras.Input(shape=(128, 128, 3)),
        layers.Conv2D(32, (3, 3), activation='relu', name='conv1'),
        layers.MaxPooling2D((2, 2), name='pool1'),

        # Convolutional Block 2
        layers.Conv2D(64, (3, 3), activation='relu', name='conv2'),
        layers.MaxPooling2D((2, 2), name='pool2'),

        # Convolutional Block 3
        layers.Conv2D(128, (3, 3), activation='relu', name='conv3'),
        layers.MaxPooling2D((2, 2), name='pool3'),

        # Flatten and Dense layers
        layers.Flatten(name='flatten'),
        layers.Dense(128, activation='relu', name='dense1'),
        layers.Dropout(0.5, name='dropout'),
        layers.Dense(10, activation='softmax', name='output'),
    ])

    model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])

    # Get summary as string
    summary_lines = []
    model.summary(print_fn=lambda x: summary_lines.append(x))

    return {
        'model': 'CNN Architecture Demo',
        'purpose': 'Face/Image classification architecture (for demonstration)',
        'layers': [
            'Conv2D(32, 3x3, ReLU) → MaxPool(2x2)',
            'Conv2D(64, 3x3, ReLU) → MaxPool(2x2)',
            'Conv2D(128, 3x3, ReLU) → MaxPool(2x2)',
            'Flatten → Dense(128, ReLU) → Dropout(0.5)',
            'Dense(10, Softmax)',
        ],
        'total_params': model.count_params(),
        'summary': '\n'.join(summary_lines),
        'note': 'In production, face_recognition uses a pre-trained ResNet CNN (Transfer Learning).',
    }


# ═══════════════════════════════════════════════════════════════════════════
# SUMMARY: Compare all models
# ═══════════════════════════════════════════════════════════════════════════

def predict_attendance_summary() -> dict:
    """
    Run all classification models and compare accuracy.
    Returns a summary dict for the dashboard.
    """
    results = {}

    try:
        results['knn'] = predict_attendance_knn()
    except Exception as e:
        results['knn'] = {'model': 'kNN', 'error': str(e)}

    try:
        results['decision_tree'] = predict_attendance_decision_tree()
    except Exception as e:
        results['decision_tree'] = {'model': 'Decision Tree', 'error': str(e)}

    try:
        results['random_forest'] = predict_attendance_random_forest()
    except Exception as e:
        results['random_forest'] = {'model': 'Random Forest', 'error': str(e)}

    try:
        results['svm'] = predict_attendance_svm()
    except Exception as e:
        results['svm'] = {'model': 'SVM', 'error': str(e)}

    try:
        results['linear_regression'] = predict_hours_linear()
    except Exception as e:
        results['linear_regression'] = {'model': 'Linear Regression', 'error': str(e)}

    try:
        results['polynomial_regression'] = predict_hours_polynomial()
    except Exception as e:
        results['polynomial_regression'] = {'model': 'Polynomial Regression', 'error': str(e)}

    return results
