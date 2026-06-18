import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns


class DescriptiveStats:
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

    def numeric_cols(self):
        if self.df is None:
            return []
        return self.df.select_dtypes(include=['number']).columns.tolist()

    def summary_table(self):
        if self.df is None:
            return None
        cols = self.numeric_cols()
        if not cols:
            return None
        rows = []
        for c in cols:
            s = self.df[c].dropna()
            if len(s) == 0:
                continue
            q1 = s.quantile(0.25)
            q3 = s.quantile(0.75)
            iqr = q3 - q1
            rng = s.max() - s.min()
            skew = s.skew()
            kurt = s.kurtosis()
            cv = (s.std() / s.mean() * 100) if s.mean() != 0 else np.nan
            sem = s.std() / np.sqrt(len(s))
            rows.append({
                'Column': c,
                'Mean': round(s.mean(), 4),
                'Median': round(s.median(), 4),
                'Mode': s.mode().iloc[0] if not s.mode().empty else np.nan,
                'Std Dev': round(s.std(), 4),
                'Variance': round(s.var(), 4),
                'Min': round(s.min(), 4),
                'Q1': round(q1, 4),
                'Q3': round(q3, 4),
                'Max': round(s.max(), 4),
                'IQR': round(iqr, 4),
                'Range': round(rng, 4),
                'Skewness': round(skew, 4),
                'Kurtosis': round(kurt, 4),
                'CV (%)': round(cv, 2),
                'SEM': round(sem, 4),
                'Count': len(s),
            })
        return pd.DataFrame(rows).set_index('Column')

    def plot_histogram(self, column, bins=12, figsize=(10, 5), color=None):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        if color is None:
            color = '#4a7cf7'
        fig, ax = plt.subplots(figsize=figsize)
        cmap = plt.cm.rainbow(np.linspace(0, 1, bins))
        n, bins_edges, patches = ax.hist(s, bins=bins, edgecolor='white', linewidth=0.8)
        for patch, c in zip(patches, cmap):
            patch.set_facecolor(c)
        mean_val = s.mean()
        median_val = s.median()
        ax.axvline(mean_val, color='red', linestyle='--', linewidth=2, label=f'Mean = {mean_val:.2f}')
        ax.axvline(median_val, color='green', linestyle='--', linewidth=2, label=f'Median = {median_val:.2f}')
        ax.set_xlabel(column, fontsize=12)
        ax.set_ylabel('Frequency', fontsize=12)
        ax.set_title(f'Histogram of {column} (bins={bins})', fontsize=14, fontweight='bold')
        ax.legend(fontsize=10)
        plt.tight_layout()
        return fig

    def plot_boxplot(self, columns=None, figsize=(10, 6)):
        if self.df is None:
            return None
        if columns is None:
            columns = self.numeric_cols()[:6]
        fig, ax = plt.subplots(figsize=figsize)
        data = [self.df[c].dropna().values for c in columns]
        bp = ax.boxplot(data, patch_artist=True, labels=columns,
                        showmeans=True, meanprops=dict(marker='D', markerfacecolor='red', markersize=6))
        colors = plt.cm.Set2(np.linspace(0, 1, len(columns)))
        for patch, color in zip(bp['boxes'], colors):
            patch.set_facecolor(color)
            patch.set_alpha(0.7)
        ax.set_xlabel('Columns', fontsize=12)
        ax.set_ylabel('Value', fontsize=12)
        ax.set_title('Box & Whisker Plot', fontsize=14, fontweight='bold')
        plt.xticks(rotation=30)
        plt.tight_layout()
        return fig

    def correlation_plot(self, figsize=(8, 6), cmap='coolwarm'):
        if self.df is None:
            return None
        numeric = self.df.select_dtypes(include=['number'])
        if numeric.shape[1] < 2:
            return None
        corr = numeric.corr()
        fig, ax = plt.subplots(figsize=figsize)
        im = ax.imshow(corr, cmap=cmap, vmin=-1, vmax=1, aspect='auto')
        ax.set_xticks(range(len(corr.columns)))
        ax.set_yticks(range(len(corr.columns)))
        ax.set_xticklabels(corr.columns, rotation=45, ha='right', fontsize=9)
        ax.set_yticklabels(corr.columns, fontsize=9)
        for i in range(len(corr.columns)):
            for j in range(len(corr.columns)):
                val = corr.iloc[i, j]
                color = 'white' if abs(val) > 0.5 else 'black'
                ax.text(j, i, f'{val:.2f}', ha='center', va='center', fontsize=8, color=color)
        ax.set_title('Correlation Matrix', fontsize=14, fontweight='bold')
        plt.colorbar(im, ax=ax, shrink=0.8)
        plt.tight_layout()
        return fig

    def freq_table(self, column):
        if self.df is None or column not in self.df.columns:
            return None
        freq = self.df[column].value_counts().reset_index()
        freq.columns = [column, 'Count']
        freq['Percentage'] = (freq['Count'] / freq['Count'].sum() * 100).round(2)
        return freq
