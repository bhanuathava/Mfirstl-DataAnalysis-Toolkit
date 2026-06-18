#!/usr/bin/env python3
"""
Mfirstl Data Analysis Toolkit — Complete Demo Script

Run:  python demo_script.py
"""

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from mfirstl_toolkit import (
    DataExplorer, DescriptiveStats, Visualizer,
    ProbabilityDistributions, StatisticalInference,
    load_sample_dataset
)

print("=" * 60)
print("  Mfirstl Data Analysis Toolkit — Demo")
print("=" * 60)

# ──────────────────────────────────────
# 1. Load Data
# ──────────────────────────────────────
print("\n[1] Loading Iris dataset...")
df = load_sample_dataset('iris')
print(f"    Shape: {df.shape[0]} rows x {df.shape[1]} columns")

# ──────────────────────────────────────
# 2. Data Exploration
# ──────────────────────────────────────
print("\n[2] Data Exploration...")
de = DataExplorer(df)
print(de.info())
fig = de.plot_missing()
fig.savefig('output_missing.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_missing.png")

# ──────────────────────────────────────
# 3. Descriptive Statistics
# ──────────────────────────────────────
print("\n[3] Descriptive Statistics...")
ds = DescriptiveStats(df)
print(ds.summary_table())
fig = ds.plot_histogram('petal_length', bins=15)
fig.savefig('output_histogram.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_histogram.png")
fig = ds.plot_boxplot()
fig.savefig('output_boxplot.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_boxplot.png")
fig = ds.correlation_plot()
fig.savefig('output_correlation.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_correlation.png")

# ──────────────────────────────────────
# 4. Data Visualization
# ──────────────────────────────────────
print("\n[4] Data Visualization...")
vis = Visualizer(df)
fig = vis.scatter('sepal_length', 'petal_length', color_col='species')
fig.savefig('output_scatter.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_scatter.png")
fig = vis.correlation_heatmap()
fig.savefig('output_heatmap.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_heatmap.png")

# ──────────────────────────────────────
# 5. Probability Distributions
# ──────────────────────────────────────
print("\n[5] Probability Distributions...")
pd_dist = ProbabilityDistributions(df)
fig = pd_dist.plot_pdf('sepal_length')
fig.savefig('output_pdf.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_pdf.png")
fig = pd_dist.qq_plot('sepal_length')
fig.savefig('output_qqplot.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_qqplot.png")
fig = pd_dist.compare_distributions('sepal_length')
fig.savefig('output_dist_compare.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_dist_compare.png")
gof = pd_dist.goodness_of_fit('sepal_length')
print(gof)

# ──────────────────────────────────────
# 6. Statistical Inference
# ──────────────────────────────────────
print("\n[6] Statistical Inference...")
si = StatisticalInference(df)

ci = si.confidence_interval('petal_length', confidence=0.95)
print(f"    CI: {ci['interpretation']}")
ci['fig'].savefig('output_ci.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_ci.png")

result = si.t_test_two_sample(group_col='species', value_col='sepal_length')
print(f"    T-Test: {result['interpretation']}")
fig = si.plot_ttest_comparison(group_col='species', value_col='sepal_length')
fig.savefig('output_ttest.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_ttest.png")

norm = si.normality_test('sepal_length')
print(f"    Normality Tests:\n{norm}")
fig = si.plot_normality_hist('sepal_length')
fig.savefig('output_normality.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_normality.png")

fig = si.plot_z_rejection_region(confidence=0.95)
fig.savefig('output_zregion.png', dpi=120, bbox_inches='tight')
print("    -> Saved: output_zregion.png")

print("\n" + "=" * 60)
print("  Demo complete! All output images saved.")
print("=" * 60)
