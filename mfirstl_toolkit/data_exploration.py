import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from io import StringIO
from .utils import describe_dataframe


class DataExplorer:
    def __init__(self, df=None):
        self.df = df
        self._style_setup()

    def _style_setup(self):
        sns.set_style("whitegrid")
        plt.rcParams.update({
            'figure.facecolor': '#f8f9fa',
            'axes.facecolor': '#ffffff',
            'axes.edgecolor': '#dddddd',
            'axes.grid': True,
            'grid.alpha': 0.3,
            'font.size': 11,
        })

    def load_csv(self, path_or_str, **kwargs):
        if path_or_str.endswith('.csv'):
            self.df = pd.read_csv(path_or_str, **kwargs)
        else:
            self.df = pd.read_csv(StringIO(path_or_str), **kwargs)
        return self.df

    def export_csv(self, path):
        if self.df is not None:
            self.df.to_csv(path, index=False)

    def head(self, n=5):
        return self.df.head(n) if self.df is not None else None

    def info(self):
        if self.df is None:
            return "No data loaded."
        buf = []
        buf.append(f"Dataset Shape: {self.df.shape[0]} rows x {self.df.shape[1]} columns\n")
        for col in self.df.columns:
            dtype = self.df[col].dtype
            nulls = self.df[col].isnull().sum()
            uniq = self.df[col].nunique()
            buf.append(f"  {col:25s} | {str(dtype):12s} | nulls: {nulls:4d} | unique: {uniq}")
        return '\n'.join(buf)

    def missing_analysis(self):
        if self.df is None:
            return None
        missing = self.df.isnull().sum()
        missing_pct = 100 * missing / len(self.df)
        result = pd.DataFrame({
            'Missing Count': missing,
            'Missing %': missing_pct.round(2)
        })
        return result[result['Missing Count'] > 0].sort_values('Missing Count', ascending=False)

    def plot_missing(self, figsize=(10, 5)):
        if self.df is None:
            return
        missing = self.df.isnull().sum()
        missing = missing[missing > 0]
        if len(missing) == 0:
            fig, ax = plt.subplots(figsize=figsize)
            ax.text(0.5, 0.5, 'No missing values', ha='center', va='center', fontsize=14)
            ax.set_title('Missing Value Analysis', fontsize=14, fontweight='bold')
            plt.tight_layout()
            return fig
        fig, ax = plt.subplots(figsize=figsize)
        colors = plt.cm.Reds(np.linspace(0.3, 0.8, len(missing)))
        bars = ax.barh(missing.index, missing.values, color=colors, edgecolor='white')
        for bar, val in zip(bars, missing.values):
            ax.text(bar.get_width() + 0.3, bar.get_y() + bar.get_height() / 2,
                    str(val), va='center', fontsize=10)
        ax.set_xlabel('Number of Missing Values', fontsize=12)
        ax.set_ylabel('Columns', fontsize=12)
        ax.set_title('Missing Values by Column', fontsize=14, fontweight='bold')
        plt.tight_layout()
        return fig

    def fill_missing(self, strategy='mean', columns=None):
        if self.df is None:
            return
        if columns is None:
            columns = self.df.select_dtypes(include=['number']).columns
        for col in columns:
            if strategy == 'mean':
                self.df[col] = self.df[col].fillna(self.df[col].mean())
            elif strategy == 'median':
                self.df[col] = self.df[col].fillna(self.df[col].median())
            elif strategy == 'mode':
                self.df[col] = self.df[col].fillna(self.df[col].mode().iloc[0] if not self.df[col].mode().empty else 0)
            elif strategy == 'zero':
                self.df[col] = self.df[col].fillna(0)

    def drop_missing(self, axis=0, thresh=None):
        if self.df is not None:
            self.df = self.df.dropna(axis=axis, thresh=thresh)

    def summary(self):
        if self.df is None:
            return "No data loaded."
        return describe_dataframe(self.df)

    def filter_rows(self, query_str):
        if self.df is not None:
            self.df = self.df.query(query_str)

    def rename_columns(self, mapping):
        if self.df is not None:
            self.df = self.df.rename(columns=mapping)

    def detect_outliers_iqr(self, column):
        if self.df is None or column not in self.df.columns:
            return None
        Q1 = self.df[column].quantile(0.25)
        Q3 = self.df[column].quantile(0.75)
        IQR = Q3 - Q1
        lower = Q1 - 1.5 * IQR
        upper = Q3 + 1.5 * IQR
        outliers = self.df[(self.df[column] < lower) | (self.df[column] > upper)]
        return outliers

