"""
Data Analysis & Visualization Utilities.

Demonstrates:
- Data Analysis with Pandas: Series, DataFrame, read_csv, cleaning, groupby, merge, describe, corr
- Outlier Detection: IQR method
- Data Visualization: Seaborn (boxplot, scatter, heatmap), Plotly (interactive charts)
- NetworkX: Department collaboration network graph
- Web Scraping: BeautifulSoup + requests for holiday data
"""

import json
import logging
from datetime import date

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)


# ═══════════════════════════════════════════════════════════════════════════
# PANDAS & EDA
# ═══════════════════════════════════════════════════════════════════════════

def get_attendance_dataframe() -> pd.DataFrame:
    """
    Convert Django ORM QuerySet to a Pandas DataFrame.

    Demonstrates:
    - pd.DataFrame construction from list of dicts
    - Selecting specific columns via .values()
    """
    from core.models import Attendance

    records = Attendance.objects.select_related(
        'employee__user', 'employee__department'
    ).values(
        'employee__employee_id',
        'employee__user__first_name',
        'employee__user__last_name',
        'employee__department__name',
        'date', 'check_in', 'check_out',
        'status', 'hours_worked', 'is_face_verified',
    )

    df = pd.DataFrame(list(records))
    if df.empty:
        return df

    # Rename columns for readability
    df.columns = [
        'employee_id', 'first_name', 'last_name',
        'department', 'date', 'check_in', 'check_out',
        'status', 'hours_worked', 'is_face_verified',
    ]

    # Data cleaning: fill NaN, convert types
    df['full_name'] = df['first_name'].fillna('') + ' ' + df['last_name'].fillna('')
    df['hours_worked'] = pd.to_numeric(df['hours_worked'], errors='coerce').fillna(0)
    df['date'] = pd.to_datetime(df['date'])
    df['day_of_week'] = df['date'].dt.day_name()
    df['month'] = df['date'].dt.month_name()
    df['is_present'] = df['status'].isin(['present', 'late']).astype(int)

    return df


def attendance_eda(df: pd.DataFrame = None) -> dict:
    """
    Comprehensive Exploratory Data Analysis on attendance data.

    Demonstrates:
    - describe(): summary statistics
    - corr(): correlation matrix
    - groupby(): grouped aggregations
    - merge(): joining DataFrames
    - Outlier detection via IQR
    - Series operations: value_counts, mean, std
    """
    if df is None:
        df = get_attendance_dataframe()

    if df.empty:
        return {'message': 'No attendance data available for analysis.'}

    results = {}

    # ── 1. describe() — Summary Statistics ──
    numeric_cols = df.select_dtypes(include=[np.number])
    results['describe'] = numeric_cols.describe().round(2).to_dict()

    # ── 2. Series operations ──
    status_counts = df['status'].value_counts()
    results['status_distribution'] = status_counts.to_dict()
    results['total_records'] = len(df)
    results['unique_employees'] = df['employee_id'].nunique()

    # ── 3. groupby() — Department-wise statistics ──
    if 'department' in df.columns:
        dept_stats = df.groupby('department').agg(
            avg_hours=('hours_worked', 'mean'),
            total_present=('is_present', 'sum'),
            total_records=('employee_id', 'count'),
        ).round(2)
        dept_stats['attendance_rate'] = (
            (dept_stats['total_present'] / dept_stats['total_records']) * 100
        ).round(1)
        results['department_stats'] = dept_stats.to_dict('index')

    # ── 4. groupby() — Day-of-week patterns ──
    dow_stats = df.groupby('day_of_week').agg(
        avg_hours=('hours_worked', 'mean'),
        attendance_rate=('is_present', 'mean'),
    ).round(2)
    dow_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    dow_stats = dow_stats.reindex(dow_order).dropna()
    results['day_of_week_stats'] = dow_stats.to_dict('index')

    # ── 5. corr() — Correlation matrix ──
    corr_matrix = numeric_cols.corr().round(3)
    results['correlation'] = corr_matrix.to_dict()

    # ── 6. merge() — Merge with employee summary ──
    emp_summary = df.groupby('employee_id').agg(
        total_days=('date', 'nunique'),
        avg_hours=('hours_worked', 'mean'),
        total_present=('is_present', 'sum'),
    ).round(2).reset_index()

    name_map = df[['employee_id', 'full_name']].drop_duplicates()
    merged = pd.merge(emp_summary, name_map, on='employee_id', how='left')
    merged['attendance_pct'] = ((merged['total_present'] / merged['total_days']) * 100).round(1)
    results['employee_summary'] = merged.to_dict('records')

    # ── 7. Outlier Detection (IQR method) ──
    results['outliers'] = detect_outliers_iqr(df, 'hours_worked')

    return results


def detect_outliers_iqr(df: pd.DataFrame, column: str) -> dict:
    """
    Detect outliers using the Interquartile Range (IQR) method.

    Outlier = any value below Q1 - 1.5*IQR or above Q3 + 1.5*IQR

    Demonstrates:
    - Pandas quantile(), boolean indexing
    """
    if column not in df.columns or df[column].dropna().empty:
        return {'count': 0, 'indices': [], 'bounds': {}}

    Q1 = df[column].quantile(0.25)
    Q3 = df[column].quantile(0.75)
    IQR = Q3 - Q1
    lower_bound = Q1 - 1.5 * IQR
    upper_bound = Q3 + 1.5 * IQR

    outlier_mask = (df[column] < lower_bound) | (df[column] > upper_bound)
    outlier_indices = df[outlier_mask].index.tolist()

    return {
        'count': int(outlier_mask.sum()),
        'indices': outlier_indices[:20],  # Limit for display
        'bounds': {
            'Q1': round(float(Q1), 2),
            'Q3': round(float(Q3), 2),
            'IQR': round(float(IQR), 2),
            'lower': round(float(lower_bound), 2),
            'upper': round(float(upper_bound), 2),
        }
    }


# ═══════════════════════════════════════════════════════════════════════════
# DATA VISUALIZATION
# ═══════════════════════════════════════════════════════════════════════════

def generate_seaborn_charts(df: pd.DataFrame = None) -> dict:
    """
    Generate Seaborn charts and return as base64 images.

    Demonstrates:
    - Seaborn boxplot: distribution of hours worked
    - Seaborn heatmap: correlation matrix
    - Seaborn scatter: hours vs attendance pattern
    """
    import matplotlib
    matplotlib.use('Agg')  # Non-interactive backend
    import matplotlib.pyplot as plt
    import seaborn as sns
    import base64
    from io import BytesIO

    if df is None:
        df = get_attendance_dataframe()

    charts = {}

    if df.empty:
        return charts

    sns.set_theme(style='whitegrid', palette='muted')

    # ── Boxplot: Hours worked by department ──
    try:
        fig, ax = plt.subplots(figsize=(10, 6))
        sns.boxplot(data=df, x='department', y='hours_worked', palette='Blues_d', ax=ax)
        ax.set_title('Hours Worked Distribution by Department', fontsize=14, fontweight='bold')
        ax.set_xlabel('Department')
        ax.set_ylabel('Hours Worked')
        plt.xticks(rotation=45, ha='right')
        plt.tight_layout()
        buf = BytesIO()
        fig.savefig(buf, format='png', dpi=100, bbox_inches='tight')
        buf.seek(0)
        charts['boxplot'] = base64.b64encode(buf.getvalue()).decode('utf-8')
        plt.close(fig)
    except Exception as e:
        logger.error(f"Error generating boxplot: {e}")

    # ── Heatmap: Correlation matrix ──
    try:
        numeric = df.select_dtypes(include=[np.number])
        if numeric.shape[1] >= 2:
            fig, ax = plt.subplots(figsize=(8, 6))
            corr = numeric.corr()
            sns.heatmap(corr, annot=True, cmap='coolwarm', center=0, fmt='.2f',
                        linewidths=0.5, ax=ax)
            ax.set_title('Feature Correlation Heatmap', fontsize=14, fontweight='bold')
            plt.tight_layout()
            buf = BytesIO()
            fig.savefig(buf, format='png', dpi=100, bbox_inches='tight')
            buf.seek(0)
            charts['heatmap'] = base64.b64encode(buf.getvalue()).decode('utf-8')
            plt.close(fig)
    except Exception as e:
        logger.error(f"Error generating heatmap: {e}")

    # ── Scatter plot: Day vs Hours ──
    try:
        fig, ax = plt.subplots(figsize=(10, 6))
        day_map = {'Monday': 0, 'Tuesday': 1, 'Wednesday': 2, 'Thursday': 3,
                   'Friday': 4, 'Saturday': 5, 'Sunday': 6}
        plot_df = df.copy()
        plot_df['day_num'] = plot_df['day_of_week'].map(day_map)
        sns.scatterplot(data=plot_df, x='day_num', y='hours_worked',
                        hue='status', style='is_face_verified', s=80, alpha=0.7, ax=ax)
        ax.set_xticks(range(7))
        ax.set_xticklabels(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
        ax.set_title('Attendance Pattern: Day vs Hours Worked', fontsize=14, fontweight='bold')
        ax.set_xlabel('Day of Week')
        ax.set_ylabel('Hours Worked')
        plt.legend(bbox_to_anchor=(1.05, 1), loc='upper left')
        plt.tight_layout()
        buf = BytesIO()
        fig.savefig(buf, format='png', dpi=100, bbox_inches='tight')
        buf.seek(0)
        charts['scatter'] = base64.b64encode(buf.getvalue()).decode('utf-8')
        plt.close(fig)
    except Exception as e:
        logger.error(f"Error generating scatter plot: {e}")

    return charts


def generate_plotly_charts(df: pd.DataFrame = None) -> dict:
    """
    Generate interactive Plotly charts and return as JSON.

    Demonstrates:
    - Plotly interactive bar chart
    - Plotly line chart with hover info
    - Plotly pie chart
    """
    import plotly.graph_objects as go
    import plotly.express as px
    from plotly.utils import PlotlyJSONEncoder

    if df is None:
        df = get_attendance_dataframe()

    charts = {}

    if df.empty:
        return charts

    # ── Interactive attendance trend (line chart) ──
    try:
        daily = df.groupby('date').agg(
            present=('is_present', 'sum'),
            total=('employee_id', 'count'),
            avg_hours=('hours_worked', 'mean'),
        ).reset_index()

        fig = go.Figure()
        fig.add_trace(go.Scatter(
            x=daily['date'], y=daily['present'],
            mode='lines+markers', name='Present',
            line=dict(color='#10B981', width=3),
            marker=dict(size=6),
        ))
        fig.add_trace(go.Bar(
            x=daily['date'], y=daily['avg_hours'],
            name='Avg Hours', marker_color='#3B82F6', opacity=0.4,
            yaxis='y2',
        ))
        fig.update_layout(
            title='Daily Attendance Trend',
            xaxis_title='Date',
            yaxis=dict(title='Employees Present', side='left'),
            yaxis2=dict(title='Avg Hours', side='right', overlaying='y'),
            template='plotly_white',
            hovermode='x unified',
            legend=dict(orientation='h', yanchor='bottom', y=1.02),
        )
        charts['attendance_trend'] = json.loads(json.dumps(fig.to_dict(), cls=PlotlyJSONEncoder))
    except Exception as e:
        logger.error(f"Error generating Plotly trend: {e}")

    # ── Pie chart: Status distribution ──
    try:
        status_counts = df['status'].value_counts().reset_index()
        status_counts.columns = ['status', 'count']

        colors = {'present': '#10B981', 'late': '#F59E0B', 'absent': '#EF4444',
                  'half_day': '#8B5CF6', 'on_leave': '#6B7280'}

        fig = go.Figure(go.Pie(
            labels=status_counts['status'],
            values=status_counts['count'],
            hole=0.4,
            marker=dict(colors=[colors.get(s, '#999') for s in status_counts['status']]),
            textinfo='label+percent',
        ))
        fig.update_layout(title='Attendance Status Distribution', template='plotly_white')
        charts['status_pie'] = json.loads(json.dumps(fig.to_dict(), cls=PlotlyJSONEncoder))
    except Exception as e:
        logger.error(f"Error generating Plotly pie: {e}")

    # ── Department comparison bar chart ──
    try:
        if 'department' in df.columns:
            dept_data = df.groupby('department').agg(
                avg_hours=('hours_worked', 'mean'),
                attendance_rate=('is_present', 'mean'),
            ).round(2).reset_index()

            fig = px.bar(
                dept_data, x='department', y='avg_hours',
                color='attendance_rate', color_continuous_scale='Viridis',
                title='Department Performance Comparison',
                labels={'avg_hours': 'Average Hours', 'attendance_rate': 'Attendance Rate'},
            )
            fig.update_layout(template='plotly_white')
            charts['dept_comparison'] = json.loads(json.dumps(fig.to_dict(), cls=PlotlyJSONEncoder))
    except Exception as e:
        logger.error(f"Error generating Plotly department chart: {e}")

    return charts


def generate_network_graph() -> str | None:
    """
    Generate a department collaboration network graph using NetworkX.

    Demonstrates:
    - NetworkX graph creation
    - Adding nodes and edges
    - Graph visualization with matplotlib
    """
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt

    try:
        import networkx as nx
    except ImportError:
        logger.error("NetworkX not installed.")
        return None

    from core.models import Department, Employee
    import base64
    from io import BytesIO

    try:
        G = nx.Graph()
        departments = Department.objects.all()

        if not departments.exists():
            return None

        # Add department nodes
        for dept in departments:
            emp_count = dept.employees.count()
            G.add_node(dept.name, size=max(300, emp_count * 200), type='department')

        # Add edges between departments (simulating collaboration based on shared attendance dates)
        dept_list = list(departments)
        for i, d1 in enumerate(dept_list):
            for d2 in dept_list[i + 1:]:
                # Weight = number of employees (proxy for interaction)
                weight = min(d1.employees.count(), d2.employees.count())
                if weight > 0:
                    G.add_edge(d1.name, d2.name, weight=weight)

        if len(G.nodes) == 0:
            return None

        # Draw
        fig, ax = plt.subplots(figsize=(10, 8))
        pos = nx.spring_layout(G, k=2, seed=42)
        sizes = [G.nodes[n].get('size', 500) for n in G.nodes()]
        colors = plt.cm.Blues(np.linspace(0.4, 0.9, len(G.nodes())))

        nx.draw_networkx_nodes(G, pos, node_size=sizes, node_color=colors, alpha=0.9, ax=ax)
        nx.draw_networkx_labels(G, pos, font_size=10, font_weight='bold', ax=ax)

        if G.edges():
            weights = [G[u][v].get('weight', 1) for u, v in G.edges()]
            nx.draw_networkx_edges(G, pos, width=[w * 0.5 for w in weights],
                                   alpha=0.5, edge_color='#3B82F6', ax=ax)

        ax.set_title('Department Collaboration Network', fontsize=16, fontweight='bold', color='#1E3A8A')
        ax.axis('off')
        plt.tight_layout()

        buf = BytesIO()
        fig.savefig(buf, format='png', dpi=100, bbox_inches='tight')
        buf.seek(0)
        result = base64.b64encode(buf.getvalue()).decode('utf-8')
        plt.close(fig)
        return result

    except Exception as e:
        logger.error(f"Error generating network graph: {e}")
        return None


# ═══════════════════════════════════════════════════════════════════════════
# WEB SCRAPING
# ═══════════════════════════════════════════════════════════════════════════

def scrape_public_holidays(year: int = None, country: str = 'IN') -> list:
    """
    Scrape public holiday data from an API and parse with BeautifulSoup.

    Demonstrates:
    - requests library: HTTP GET requests
    - JSON parsing: response.json()
    - BeautifulSoup: HTML parsing (demonstrated on sample HTML)
    - Pagination: handling multi-page API responses
    """
    import requests
    from bs4 import BeautifulSoup

    if year is None:
        year = date.today().year

    holidays = []

    # ── Method 1: REST API (JSON) ──
    try:
        api_url = f'https://date.nager.at/api/v3/PublicHolidays/{year}/{country}'
        response = requests.get(api_url, timeout=10)

        if response.status_code == 200:
            data = response.json()  # JSON parsing
            for item in data:
                holidays.append({
                    'date': item.get('date', ''),
                    'name': item.get('localName', item.get('name', '')),
                    'type': 'Public Holiday',
                    'source': 'Nager.Date API',
                })
    except requests.RequestException as e:
        logger.warning(f"API request failed: {e}")

    # ── Method 2: BeautifulSoup HTML parsing demo ──
    # Demonstrates parsing an HTML table (using sample HTML for reliability)
    sample_html = """
    <html>
    <body>
        <table class="holiday-table">
            <thead><tr><th>Date</th><th>Holiday</th></tr></thead>
            <tbody>
                <tr><td>2026-01-26</td><td>Republic Day</td></tr>
                <tr><td>2026-08-15</td><td>Independence Day</td></tr>
                <tr><td>2026-10-02</td><td>Gandhi Jayanti</td></tr>
                <tr><td>2026-12-25</td><td>Christmas Day</td></tr>
            </tbody>
        </table>
        <a class="next-page" href="/holidays?page=2">Next</a>
    </body>
    </html>
    """

    soup = BeautifulSoup(sample_html, 'lxml')

    # Parse table rows
    table = soup.find('table', class_='holiday-table')
    if table:
        rows = table.find('tbody').find_all('tr')
        for row in rows:
            cells = row.find_all('td')
            if len(cells) >= 2:
                holidays.append({
                    'date': cells[0].get_text(strip=True),
                    'name': cells[1].get_text(strip=True),
                    'type': 'National Holiday',
                    'source': 'HTML Scraping Demo',
                })

    # Pagination demo: find "next page" link
    next_link = soup.find('a', class_='next-page')
    if next_link:
        next_url = next_link.get('href')
        logger.info(f"Pagination: Next page URL = {next_url}")
        # In production, you would follow this link and repeat scraping

    return holidays


def generate_sample_csv() -> str:
    """
    Generate a sample attendance CSV for notebook / read_csv demos.

    Demonstrates:
    - pd.DataFrame creation
    - df.to_csv()
    """
    np.random.seed(42)
    dates = pd.date_range(start='2026-01-01', periods=90, freq='B')  # Business days
    employees = ['EMP001', 'EMP002', 'EMP003', 'EMP004', 'EMP005']
    departments = ['Engineering', 'Marketing', 'HR', 'Finance', 'Operations']

    rows = []
    for d in dates:
        for i, emp in enumerate(employees):
            status = np.random.choice(['present', 'late', 'absent', 'half_day'],
                                       p=[0.7, 0.1, 0.1, 0.1])
            hours = round(np.random.normal(8, 1.5), 2) if status in ['present', 'late'] else 0
            hours = max(0, min(12, hours))
            rows.append({
                'employee_id': emp,
                'department': departments[i],
                'date': d.strftime('%Y-%m-%d'),
                'status': status,
                'hours_worked': hours,
                'check_in_hour': np.random.randint(8, 11) if status != 'absent' else None,
                'is_face_verified': np.random.choice([True, False], p=[0.8, 0.2]),
            })

    df = pd.DataFrame(rows)
    return df.to_csv(index=False)
