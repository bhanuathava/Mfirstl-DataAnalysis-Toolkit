import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns


class Visualizer:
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

    def scatter(self, x, y, color_col=None, figsize=(8, 6), palette='viridis'):
        if self.df is None:
            return None
        fig, ax = plt.subplots(figsize=figsize)
        if color_col and color_col in self.df.columns:
            categories = self.df[color_col].unique()
            colors = plt.cm.get_cmap(palette, len(categories))
            for i, cat in enumerate(categories):
                subset = self.df[self.df[color_col] == cat]
                ax.scatter(subset[x], subset[y], label=str(cat),
                           color=colors(i / len(categories)), alpha=0.7, edgecolors='white', s=60)
            ax.legend(title=color_col, fontsize=9)
        else:
            ax.scatter(self.df[x], self.df[y], color='#4a7cf7',
                       alpha=0.6, edgecolors='white', s=60)
        ax.set_xlabel(x, fontsize=12)
        ax.set_ylabel(y, fontsize=12)
        ax.set_title(f'Scatter Plot: {x} vs {y}', fontsize=14, fontweight='bold')
        plt.tight_layout()
        return fig

    def line(self, x, y, figsize=(10, 5), marker='o'):
        if self.df is None:
            return None
        fig, ax = plt.subplots(figsize=figsize)
        ax.plot(self.df[x], self.df[y], color='#e74c3c', linewidth=2,
                marker=marker, markersize=5, markerfacecolor='#c0392b')
        ax.fill_between(self.df[x], self.df[y], alpha=0.1, color='#e74c3c')
        ax.set_xlabel(x, fontsize=12)
        ax.set_ylabel(y, fontsize=12)
        ax.set_title(f'Line Plot: {y} over {x}', fontsize=14, fontweight='bold')
        plt.tight_layout()
        return fig

    def bar(self, x, y, figsize=(8, 6), palette='viridis'):
        if self.df is None:
            return None
        fig, ax = plt.subplots(figsize=figsize)
        bars = ax.bar(self.df[x], self.df[y], edgecolor='white', linewidth=0.8)
        cmap = plt.cm.get_cmap(palette, len(bars))
        for i, bar in enumerate(bars):
            bar.set_facecolor(cmap(i / len(bars)))
        ax.set_xlabel(x, fontsize=12)
        ax.set_ylabel(y, fontsize=12)
        ax.set_title(f'Bar Chart: {y} by {x}', fontsize=14, fontweight='bold')
        plt.xticks(rotation=30, ha='right')
        for bar in bars:
            height = bar.get_height()
            ax.text(bar.get_x() + bar.get_width() / 2, height + 0.1 * height,
                    f'{height:.1f}', ha='center', va='bottom', fontsize=9)
        plt.tight_layout()
        return fig

    def area(self, x, y, figsize=(10, 5)):
        if self.df is None:
            return None
        fig, ax = plt.subplots(figsize=figsize)
        ax.fill_between(self.df[x], self.df[y], alpha=0.5, color='#2ecc71')
        ax.plot(self.df[x], self.df[y], color='#27ae60', linewidth=2)
        ax.set_xlabel(x, fontsize=12)
        ax.set_ylabel(y, fontsize=12)
        ax.set_title(f'Area Plot: {y} over {x}', fontsize=14, fontweight='bold')
        plt.tight_layout()
        return fig

    def correlation_heatmap(self, figsize=(9, 7), cmap='RdBu_r'):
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
        ax.set_xticklabels(corr.columns, rotation=45, ha='right', fontsize=10)
        ax.set_yticklabels(corr.columns, fontsize=10)
        for i in range(len(corr.columns)):
            for j in range(len(corr.columns)):
                val = corr.iloc[i, j]
                color = 'white' if abs(val) > 0.6 else 'black'
                ax.text(j, i, f'{val:.2f}', ha='center', va='center', fontsize=9, color=color)
        ax.set_title('Pearson Correlation Heatmap', fontsize=14, fontweight='bold')
        cbar = plt.colorbar(im, ax=ax, shrink=0.8)
        cbar.set_label('Correlation Coefficient', fontsize=11)
        plt.tight_layout()
        return fig

    def pairplot(self, vars=None, hue=None, figsize=(10, 10)):
        if self.df is None:
            return None
        if vars is None:
            vars = self.df.select_dtypes(include=['number']).columns[:4].tolist()
        g = sns.pairplot(self.df, vars=vars, hue=hue, diag_kind='kde',
                         plot_kws={'alpha': 0.6, 'edgecolor': 'white'})
        g.fig.suptitle('Pairwise Relationships', fontsize=14, fontweight='bold', y=1.02)
        return g.fig
