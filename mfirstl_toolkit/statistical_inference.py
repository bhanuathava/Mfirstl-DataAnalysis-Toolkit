import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats as sp_stats


class StatisticalInference:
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

    def confidence_interval(self, column, confidence=0.95, figsize=(6, 4)):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        n = len(s)
        mean = s.mean()
        se = s.std() / np.sqrt(n)
        t_crit = sp_stats.t.ppf((1 + confidence) / 2, df=n - 1)
        margin = t_crit * se
        ci_low = mean - margin
        ci_high = mean + margin

        fig, ax = plt.subplots(figsize=figsize)
        ax.errorbar(1, mean, yerr=margin, fmt='o', color='#4a7cf7',
                     capsize=10, capthick=2, markersize=12, linewidth=3)
        ax.axhline(ci_low, color='red', linestyle='--', alpha=0.5, label=f'CI Lower = {ci_low:.3f}')
        ax.axhline(ci_high, color='green', linestyle='--', alpha=0.5, label=f'CI Upper = {ci_high:.3f}')
        ax.axhline(mean, color='darkblue', linestyle='-', alpha=0.7, label=f'Mean = {mean:.3f}')
        ax.set_xlim(0.5, 1.5)
        ax.set_xticks([])
        ax.set_ylabel('Value', fontsize=12)
        ax.set_title(f'{int(confidence*100)}% CI for {column}', fontsize=14, fontweight='bold')
        ax.legend(fontsize=9)
        plt.tight_layout()

        return {
            'column': column,
            'confidence_level': confidence,
            'mean': mean,
            'se': se,
            't_critical': t_crit,
            'margin_of_error': margin,
            'ci_lower': ci_low,
            'ci_upper': ci_high,
            'interpretation': f"We are {int(confidence*100)}% confident that the true population mean of '{column}' lies between {ci_low:.3f} and {ci_high:.3f}.",
            'fig': fig,
        }

    def confidence_interval_grouped(self, group_col, value_col, confidence=0.95, figsize=(10, 6)):
        if self.df is None:
            return None
        groups = self.df.groupby(group_col)[value_col]
        means = groups.mean()
        sems = groups.sem()
        counts = groups.count()
        df_vals = counts - 1
        t_crits = [sp_stats.t.ppf((1 + confidence) / 2, df=d) for d in df_vals]
        margins = sems * t_crits

        fig, ax = plt.subplots(figsize=figsize)
        x_pos = range(len(means))
        ax.errorbar(x_pos, means, yerr=margins, fmt='o', color='#e74c3c',
                     capsize=8, capthick=2, markersize=10, linewidth=2.5)
        ax.bar(x_pos, means, alpha=0.3, color='#4a7cf7', edgecolor='white', width=0.5)
        ax.set_xticks(x_pos)
        ax.set_xticklabels(means.index, rotation=30, ha='right')
        ax.set_xlabel(group_col, fontsize=12)
        ax.set_ylabel(f'Mean {value_col}', fontsize=12)
        ax.set_title(f'{int(confidence*100)}% CI for {value_col} by {group_col}', fontsize=14, fontweight='bold')
        plt.tight_layout()

        result = pd.DataFrame({
            'Group': means.index,
            'Mean': means.values,
            'SEM': sems.values,
            'Count': counts.values,
            'CI_Lower': (means - margins).values,
            'CI_Upper': (means + margins).values,
        })
        return {'result': result, 'fig': fig}

    def t_test_one_sample(self, column, popmean=0, alternative='two-sided'):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        t_stat, p_val = sp_stats.ttest_1samp(s, popmean, alternative=alternative)
        mean = s.mean()
        se = s.std() / np.sqrt(len(s))
        d = (mean - popmean) / s.std()  # Cohen's d
        return {
            'test': 'One-Sample T-Test',
            'column': column,
            'population_mean': popmean,
            'sample_mean': mean,
            't_statistic': t_stat,
            'p_value': p_val,
            'degrees_of_freedom': len(s) - 1,
            'effect_size_cohens_d': d,
            'standard_error': se,
            'alternative': alternative,
            'significant': p_val < 0.05,
            'interpretation': (
                f"The sample mean ({mean:.3f}) is {'significantly' if p_val < 0.05 else 'not significantly'} "
                f"different from the population mean ({popmean}) (t({len(s)-1}) = {t_stat:.3f}, p = {p_val:.4f})."
            ),
        }

    def t_test_two_sample(self, col1=None, col2=None, group_col=None, value_col=None, equal_var=False):
        if group_col and value_col:
            groups = self.df[group_col].unique()
            if len(groups) < 2:
                return None
            if len(groups) > 2:
                groups = groups[:2]
            s1 = self.df[self.df[group_col] == groups[0]][value_col].dropna()
            s2 = self.df[self.df[group_col] == groups[1]][value_col].dropna()
            label1, label2 = str(groups[0]), str(groups[1])
        elif col2 and col1:
            s1 = self.df[col1].dropna()
            s2 = self.df[col2].dropna()
            label1, label2 = col1, col2
        else:
            return None

        t_stat, p_val = sp_stats.ttest_ind(s1, s2, equal_var=equal_var)
        n1, n2 = len(s1), len(s2)
        m1, m2 = s1.mean(), s2.mean()
        pooled_std = np.sqrt(((n1 - 1) * s1.var() + (n2 - 1) * s2.var()) / (n1 + n2 - 2))
        d = (m1 - m2) / pooled_std if pooled_std != 0 else 0

        return {
            'test': "Welch's T-Test" if not equal_var else "Student's T-Test",
            'group1': label1,
            'group2': label2,
            'mean1': m1,
            'mean2': m2,
            't_statistic': t_stat,
            'p_value': p_val,
            'degrees_of_freedom': n1 + n2 - 2,
            'effect_size_cohens_d': d,
            'significant': p_val < 0.05,
            'interpretation': (
                f"There is {'a significant' if p_val < 0.05 else 'no significant'} difference "
                f"between {label1} (M={m1:.3f}) and {label2} (M={m2:.3f}) "
                f"(t({n1 + n2 - 2}) = {t_stat:.3f}, p = {p_val:.4f})."
            ),
        }

    def plot_ttest_comparison(self, col1=None, col2=None, group_col=None, value_col=None, figsize=(8, 5)):
        if group_col and value_col:
            groups = self.df[group_col].unique()
            s1 = self.df[self.df[group_col] == groups[0]][value_col].dropna()
            s2 = self.df[self.df[group_col] == groups[1]][value_col].dropna()
            labels = [str(groups[0]), str(groups[1])]
        elif col2:
            s1 = self.df[col1].dropna()
            s2 = self.df[col2].dropna()
            labels = [col1, col2]
        else:
            return None

        fig, ax = plt.subplots(figsize=figsize)
        bp = ax.boxplot([s1, s2], patch_artist=True, labels=labels,
                         showmeans=True, meanprops=dict(marker='D', markerfacecolor='red', markersize=8))
        colors = ['#4a7cf7', '#e74c3c']
        for patch, color in zip(bp['boxes'], colors):
            patch.set_facecolor(color)
            patch.set_alpha(0.6)
        ax.set_ylabel('Value', fontsize=12)
        ax.set_title('T-Test: Group Comparison', fontsize=14, fontweight='bold')
        plt.tight_layout()
        return fig

    def normality_test(self, column):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        results = []

        # Shapiro-Wilk
        if len(s) <= 5000:
            stat, p = sp_stats.shapiro(s)
            results.append({
                'Test': 'Shapiro-Wilk',
                'Statistic': round(stat, 4),
                'P-value': round(p, 4),
                'Verdict': 'Normal (p > 0.05)' if p > 0.05 else 'Not normal (p <= 0.05)'
            })

        # Kolmogorov-Smirnov
        mu, sigma = s.mean(), s.std()
        ks_stat, ks_p = sp_stats.kstest(s, 'norm', args=(mu, sigma))
        results.append({
            'Test': 'Kolmogorov-Smirnov',
            'Statistic': round(ks_stat, 4),
            'P-value': round(ks_p, 4),
            'Verdict': 'Normal (p > 0.05)' if ks_p > 0.05 else 'Not normal (p <= 0.05)'
        })

        # Anderson-Darling
        ad = sp_stats.anderson(s, dist='norm')
        results.append({
            'Test': 'Anderson-Darling',
            'Statistic': round(ad.statistic, 4),
            'P-value': f'Crit(5%)={ad.critical_values[2]:.4f}',
            'Verdict': 'Normal' if ad.statistic < ad.critical_values[2] else 'Not normal'
        })

        # D'Agostino-Pearson
        dp_stat, dp_p = sp_stats.normaltest(s)
        results.append({
            'Test': "D'Agostino-Pearson",
            'Statistic': round(dp_stat, 4),
            'P-value': round(dp_p, 4),
            'Verdict': 'Normal (p > 0.05)' if dp_p > 0.05 else 'Not normal (p <= 0.05)'
        })

        return pd.DataFrame(results)

    def plot_normality_hist(self, column, figsize=(10, 4)):
        if self.df is None or column not in self.df.columns:
            return None
        s = self.df[column].dropna()
        fig, axes = plt.subplots(1, 2, figsize=figsize)
        # Histogram with normal curve
        mu, sigma = s.mean(), s.std()
        axes[0].hist(s, bins=20, density=True, alpha=0.5, color='#4a7cf7', edgecolor='white')
        x = np.linspace(s.min(), s.max(), 300)
        axes[0].plot(x, sp_stats.norm.pdf(x, mu, sigma), 'r-', linewidth=2)
        axes[0].set_xlabel(column, fontsize=11)
        axes[0].set_ylabel('Density', fontsize=11)
        axes[0].set_title(f'Histogram + Normal Curve', fontsize=12, fontweight='bold')
        # Q-Q plot
        sp_stats.probplot(s, dist='norm', plot=axes[1])
        axes[1].get_lines()[0].set_markerfacecolor('#4a7cf7')
        axes[1].get_lines()[0].set_markeredgecolor('white')
        axes[1].get_lines()[1].set_color('red')
        axes[1].set_title('Q-Q Plot', fontsize=12, fontweight='bold')
        axes[1].set_xlabel('Theoretical Quantiles', fontsize=11)
        axes[1].set_ylabel('Sample Quantiles', fontsize=11)
        plt.tight_layout()
        return fig

    def z_test_proportion(self, successes, n, p_null=0.5, confidence=0.95):
        p_hat = successes / n
        se = np.sqrt(p_null * (1 - p_null) / n)
        z_stat = (p_hat - p_null) / se
        p_val = 2 * (1 - sp_stats.norm.cdf(abs(z_stat)))
        z_crit = sp_stats.norm.ppf((1 + confidence) / 2)
        ci_low = p_hat - z_crit * np.sqrt(p_hat * (1 - p_hat) / n)
        ci_high = p_hat + z_crit * np.sqrt(p_hat * (1 - p_hat) / n)
        return {
            'test': 'Z-Test for Proportion',
            'sample_proportion': p_hat,
            'null_hypothesis_proportion': p_null,
            'z_statistic': z_stat,
            'p_value': p_val,
            'confidence_interval': (ci_low, ci_high),
            'significant': p_val < 0.05,
        }

    def plot_z_rejection_region(self, confidence=0.95, figsize=(8, 4)):
        z_crit = sp_stats.norm.ppf((1 + confidence) / 2)
        x = np.linspace(-4, 4, 500)
        y = sp_stats.norm.pdf(x, 0, 1)
        fig, ax = plt.subplots(figsize=figsize)
        ax.plot(x, y, 'b-', linewidth=2, label='Standard Normal')
        ax.fill_between(x, y, where=(x <= -z_crit), color='red', alpha=0.3, label='Rejection Region')
        ax.fill_between(x, y, where=(x >= z_crit), color='red', alpha=0.3)
        ax.fill_between(x, y, where=(abs(x) < z_crit), color='green', alpha=0.15, label='Acceptance Region')
        ax.axvline(-z_crit, color='red', linestyle='--', linewidth=1.5, label=f'z = ±{z_crit:.3f}')
        ax.axvline(z_crit, color='red', linestyle='--', linewidth=1.5)
        ax.axvline(0, color='gray', linestyle='-', linewidth=1)
        ax.set_xlabel('Z-Score', fontsize=12)
        ax.set_ylabel('Probability Density', fontsize=12)
        ax.set_title(f'Z-Distribution: {int(confidence*100)}% Confidence Rejection Regions', fontsize=13, fontweight='bold')
        ax.legend(fontsize=9)
        plt.tight_layout()
        return fig
