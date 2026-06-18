import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats as sp_stats


class ProbabilityDistributions:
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

    def plot_pdf(self, column, figsize=(10, 5)):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        mu, sigma = s.mean(), s.std()
        fig, ax = plt.subplots(figsize=figsize)
        n, bins, patches = ax.hist(s, bins=25, density=True, alpha=0.5,
                                   color='#4a7cf7', edgecolor='white', label='Empirical')
        x = np.linspace(s.min(), s.max(), 300)
        pdf = sp_stats.norm.pdf(x, mu, sigma)
        ax.plot(x, pdf, 'r-', linewidth=2.5, label=f'N({mu:.2f}, {sigma:.2f})')
        ax.axvline(mu, color='red', linestyle='--', alpha=0.7, label=f'μ = {mu:.2f}')
        ax.axvline(mu + sigma, color='orange', linestyle=':', alpha=0.6, label=f'μ ± σ')
        ax.axvline(mu - sigma, color='orange', linestyle=':', alpha=0.6)
        ax.axvline(mu + 2 * sigma, color='green', linestyle=':', alpha=0.4)
        ax.axvline(mu - 2 * sigma, color='green', linestyle=':', alpha=0.4)
        ax.set_xlabel(column, fontsize=12)
        ax.set_ylabel('Probability Density', fontsize=12)
        ax.set_title(f'PDF: {column} (Normal Overlay)', fontsize=14, fontweight='bold')
        ax.legend(fontsize=10)
        plt.tight_layout()
        return fig

    def plot_cdf(self, column, figsize=(10, 5)):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        mu, sigma = s.mean(), s.std()
        fig, ax = plt.subplots(figsize=figsize)
        sorted_data = np.sort(s)
        ecdf = np.arange(1, len(sorted_data) + 1) / len(sorted_data)
        ax.step(sorted_data, ecdf, where='post', color='#4a7cf7',
                linewidth=2, label='Empirical CDF')
        x = np.linspace(s.min(), s.max(), 300)
        cdf = sp_stats.norm.cdf(x, mu, sigma)
        ax.plot(x, cdf, 'r-', linewidth=2.5, label='Theoretical Normal CDF')
        ax.set_xlabel(column, fontsize=12)
        ax.set_ylabel('Cumulative Probability', fontsize=12)
        ax.set_title(f'CDF: {column}', fontsize=14, fontweight='bold')
        ax.legend(fontsize=10)
        plt.tight_layout()
        return fig

    def qq_plot(self, column, figsize=(7, 7)):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        fig, ax = plt.subplots(figsize=figsize)
        sp_stats.probplot(s, dist='norm', plot=ax)
        ax.get_lines()[0].set_markerfacecolor('#4a7cf7')
        ax.get_lines()[0].set_markeredgecolor('white')
        ax.get_lines()[0].set_alpha(0.7)
        ax.get_lines()[1].set_color('red')
        ax.get_lines()[1].set_linewidth(2)
        ax.set_xlabel('Theoretical Quantiles', fontsize=12)
        ax.set_ylabel('Sample Quantiles', fontsize=12)
        ax.set_title(f'Q-Q Plot: {column}', fontsize=14, fontweight='bold')
        plt.tight_layout()
        return fig

    def compare_distributions(self, column, figsize=(12, 5)):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        fig, axes = plt.subplots(1, 3, figsize=figsize)

        # Normal
        mu, sigma = s.mean(), s.std()
        x = np.linspace(s.min(), s.max(), 300)
        axes[0].hist(s, bins=25, density=True, alpha=0.4, color='#4a7cf7', edgecolor='white')
        axes[0].plot(x, sp_stats.norm.pdf(x, mu, sigma), 'r-', linewidth=2)
        axes[0].set_title('Normal Fit', fontsize=12, fontweight='bold')
        axes[0].set_xlabel(column, fontsize=10)
        axes[0].set_ylabel('Density', fontsize=10)

        # Exponential
        lam = 1 / s.mean()
        axes[1].hist(s, bins=25, density=True, alpha=0.4, color='#2ecc71', edgecolor='white')
        axes[1].plot(x, sp_stats.expon.pdf(x, scale=s.mean()), 'r-', linewidth=2)
        axes[1].set_title('Exponential Fit', fontsize=12, fontweight='bold')
        axes[1].set_xlabel(column, fontsize=10)
        axes[1].set_ylabel('Density', fontsize=10)

        # Uniform
        axes[2].hist(s, bins=25, density=True, alpha=0.4, color='#e74c3c', edgecolor='white')
        axes[2].plot(x, sp_stats.uniform.pdf(x, s.min(), s.max() - s.min()), 'r-', linewidth=2)
        axes[2].set_title('Uniform Fit', fontsize=12, fontweight='bold')
        axes[2].set_xlabel(column, fontsize=10)
        axes[2].set_ylabel('Density', fontsize=10)

        fig.suptitle(f'Distribution Comparison: {column}', fontsize=14, fontweight='bold')
        plt.tight_layout()
        return fig

    def goodness_of_fit(self, column):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        mu, sigma = s.mean(), s.std()
        results = []

        # Kolmogorov-Smirnov test against Normal
        ks_stat, ks_p = sp_stats.kstest(s, 'norm', args=(mu, sigma))
        results.append({
            'Distribution': 'Normal',
            'Test': 'Kolmogorov-Smirnov',
            'Statistic': round(ks_stat, 4),
            'P-value': round(ks_p, 4),
            'Verdict': 'Fail to reject H0 (may be normal)' if ks_p > 0.05 else 'Reject H0 (not normal)'
        })

        # Shapiro-Wilk
        if len(s) <= 5000:
            sw_stat, sw_p = sp_stats.shapiro(s)
            results.append({
                'Distribution': 'Normal',
                'Test': 'Shapiro-Wilk',
                'Statistic': round(sw_stat, 4),
                'P-value': round(sw_p, 4),
                'Verdict': 'Fail to reject H0 (may be normal)' if sw_p > 0.05 else 'Reject H0 (not normal)'
            })

        # Anderson-Darling
        ad_result = sp_stats.anderson(s, dist='norm')
        ad_stat = ad_result.statistic
        ad_crit = ad_result.critical_values[2]  # 5% significance
        results.append({
            'Distribution': 'Normal',
            'Test': 'Anderson-Darling',
            'Statistic': round(ad_stat, 4),
            'P-value': 'N/A (critical={:.4f})'.format(ad_crit),
            'Verdict': 'Fail to reject H0 (may be normal)' if ad_stat < ad_crit else 'Reject H0 (not normal)'
        })

        return pd.DataFrame(results)
