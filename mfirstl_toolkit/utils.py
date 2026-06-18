import pandas as pd
import os

_SAMPLE_DIR = os.path.join(os.path.dirname(__file__), '..', 'samples')

_SAMPLE_FILES = {
    'iris': 'iris.csv',
    'sales': 'sales_data.csv',
    'students': 'student_scores.csv',
}


def load_sample_dataset(name='iris'):
    name = name.lower().strip()
    if name not in _SAMPLE_FILES:
        available = ', '.join(_SAMPLE_FILES.keys())
        raise ValueError(f"Unknown dataset '{name}'. Available: {available}")
    path = os.path.abspath(os.path.join(_SAMPLE_DIR, _SAMPLE_FILES[name]))
    if not os.path.exists(path):
        path = os.path.abspath(os.path.join(
            os.path.dirname(__file__), '..', 'samples', _SAMPLE_FILES[name]
        ))
    return pd.read_csv(path)


def list_sample_datasets():
    return list(_SAMPLE_FILES.keys())


def auto_detect_columns(df):
    numeric = df.select_dtypes(include=['number']).columns.tolist()
    categorical = df.select_dtypes(exclude=['number']).columns.tolist()
    return numeric, categorical


def describe_dataframe(df):
    buf = []
    buf.append(f"Shape: {df.shape[0]} rows x {df.shape[1]} columns")
    buf.append(f"Numeric columns: {len(df.select_dtypes(include=['number']).columns)}")
    buf.append(f"Categorical columns: {len(df.select_dtypes(exclude=['number']).columns)}")
    buf.append(f"Missing values (total): {df.isnull().sum().sum()}")
    buf.append(f"Duplicate rows: {df.duplicated().sum()}")
    return '\n'.join(buf)
