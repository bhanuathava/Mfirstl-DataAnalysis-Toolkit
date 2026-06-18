# Mfirstl Data Analysis Toolkit — User Guide

## Overview

The Mfirstl Data Analysis Toolkit is a modular Python library that helps you explore, describe, visualize, and draw inferences from data. It is designed to be accessible to users with limited programming experience while remaining powerful enough for advanced analysis.

Each major capability is encapsulated in its own class, and every plotting method returns a `matplotlib.figure.Figure` that you can display, save, or customize further.

---

## 1. Getting Started

### Import the toolkit

```python
from mfirstl_toolkit import (
    DataExplorer,
    DescriptiveStats,
    Visualizer,
    ProbabilityDistributions,
    StatisticalInference,
    load_sample_dataset,
)
```

### Load a sample dataset

```python
df = load_sample_dataset('iris')   # Options: 'iris', 'sales', 'students'
```

### Load your own CSV

```python
de = DataExplorer()
df = de.load_csv('path/to/your/file.csv')
```

---

## 2. Data Exploration (`DataExplorer`)

### Initialize

```python
de = DataExplorer(df)
```

### View dataset information

```python
print(de.info())
```

Sample output:
```
Dataset Shape: 150 rows x 5 columns

  sepal_length              | float64      | nulls:    0 | unique: 35
  sepal_width               | float64      | nulls:    0 | unique: 23
  petal_length              | float64      | nulls:    0 | unique: 43
  petal_width               | float64      | nulls:    0 | unique: 22
  species                   | object       | nulls:    0 | unique: 3
```

### Missing value analysis

```python
missing_table = de.missing_analysis()
print(missing_table)
fig = de.plot_missing()    # Returns a bar chart figure
plt.show()                 # Display the figure
```

### Clean missing values

```python
de.fill_missing(strategy='mean')    # or 'median', 'mode', 'zero'
de.drop_missing(axis=0)              # drop rows with any nulls
```

### Detect outliers (IQR method)

```python
outliers = de.detect_outliers_iqr('sepal_length')
print(outliers)
```

### Filter rows

```python
de.filter_rows('species == "setosa"')
```

### Export to CSV

```python
de.export_csv('cleaned_data.csv')
```

---

## 3. Descriptive Statistics (`DescriptiveStats`)

### Initialize

```python
ds = DescriptiveStats(df)
```

### Summary table

```python
table = ds.summary_table()
print(table)
```

Returns a DataFrame with 17 statistics per numeric column: mean, median, mode, std dev, variance, min, Q1, Q3, max, IQR, range, skewness, kurtosis, CV%, SEM, count.

### Histogram

```python
fig = ds.plot_histogram('sepal_length', bins=15)
plt.show()
```

Rainbow-gradient bars with mean (red dashed) and median (green dashed) reference lines.
- **X-axis:** Values of the column
- **Y-axis:** Frequency count

### Box plot

```python
fig = ds.plot_boxplot(columns=['sepal_length', 'sepal_width', 'petal_length'])
plt.show()
```

Shows Q1/Q3 box, median line, mean diamond, and outlier dots.
- **X-axis:** Column names
- **Y-axis:** Value range

### Correlation plot

```python
fig = ds.correlation_plot()
plt.show()
```

Color-coded correlation matrix with numeric annotations.
- **X-axis:** Column names
- **Y-axis:** Column names

### Frequency table

```python
freq = ds.freq_table('species')
print(freq)
```

---

## 4. Data Visualization (`Visualizer`)

### Initialize

```python
vis = Visualizer(df)
```

### Scatter plot

```python
fig = vis.scatter('sepal_length', 'petal_length', color_col='species')
plt.show()
```
- **X-axis:** sepal_length
- **Y-axis:** petal_length
- Color grouping by species automatically adds a legend.

### Line plot

```python
fig = vis.line('month', 'sales')
plt.show()
```
- **X-axis:** month
- **Y-axis:** sales
- Area under the line is filled for visual emphasis.

### Bar chart

```python
fig = vis.bar('month', 'sales')
plt.show()
```
- **X-axis:** month
- **Y-axis:** sales
- Rainbow gradient bars with value labels on top.

### Area plot

```python
fig = vis.area('month', 'sales')
plt.show()
```
- **X-axis:** month
- **Y-axis:** sales
- Gradient fill with overlay line.

### Correlation heatmap

```python
fig = vis.correlation_heatmap()
plt.show()
```
- **X-axis:** Numeric column names
- **Y-axis:** Numeric column names
- Color bar shows correlation strength (RdBu_r colormap).

### Pairplot

```python
fig = vis.pairplot(vars=['sepal_length', 'sepal_width', 'petal_length'], hue='species')
plt.show()
```

---

## 5. Probability Distributions (`ProbabilityDistributions`)

### Initialize

```python
pd_dist = ProbabilityDistributions(df)
```

### PDF (Probability Density Function)

```python
fig = pd_dist.plot_pdf('sepal_length')
plt.show()
```
- **X-axis:** Column values
- **Y-axis:** Probability density
- Shows empirical histogram + Normal curve overlay with μ ± σ reference lines.

### CDF (Cumulative Distribution Function)

```python
fig = pd_dist.plot_cdf('sepal_length')
plt.show()
```
- **X-axis:** Column values
- **Y-axis:** Cumulative probability
- Empirical step function vs theoretical Normal CDF.

### Q-Q Plot

```python
fig = pd_dist.qq_plot('sepal_length')
plt.show()
```
- **X-axis:** Theoretical quantiles
- **Y-axis:** Sample quantiles
- Points close to the red diagonal = normal distribution.

### Distribution Comparison

```python
fig = pd_dist.compare_distributions('sepal_length')
plt.show()
```
Three panels: Normal fit, Exponential fit, Uniform fit (all with the same data).

### Goodness-of-Fit Tests

```python
gof = pd_dist.goodness_of_fit('sepal_length')
print(gof)
```

Returns a DataFrame with:
| Distribution | Test | Statistic | P-value | Verdict |
|---|---|---|---|---|
| Normal | Kolmogorov-Smirnov | 0.0632 | 0.6821 | May be normal |
| Normal | Shapiro-Wilk | 0.9765 | 0.0102 | Not normal |
| Normal | Anderson-Darling | 0.8892 | Critical=0.787 | Not normal |

---

## 6. Statistical Inference (`StatisticalInference`)

### Initialize

```python
si = StatisticalInference(df)
```

### Confidence Interval

```python
ci = si.confidence_interval('sepal_length', confidence=0.95)
print(ci['interpretation'])
ci['fig'].show()
```
- **Y-axis:** Mean value with error bars
- Returns formula info, margin of error, and plain-English interpretation.

### Grouped Confidence Intervals

```python
result = si.confidence_interval_grouped('species', 'sepal_length', confidence=0.95)
print(result['result'])
result['fig'].show()
```
Bar chart with error bars, one bar per group.

### One-Sample T-Test

```python
result = si.t_test_one_sample('math_score', popmean=75)
print(result['interpretation'])
print(f"Effect size (Cohen's d): {result['effect_size_cohens_d']:.3f}")
```

### Two-Sample T-Test

```python
# Using group column
result = si.t_test_two_sample(group_col='species', value_col='sepal_length')
print(result['interpretation'])

# Visual comparison
fig = si.plot_ttest_comparison(group_col='species', value_col='sepal_length')
plt.show()
```

### Normality Tests

```python
norm_table = si.normality_test('sepal_length')
print(norm_table)
```

Four tests in one table: Shapiro-Wilk, Kolmogorov-Smirnov, Anderson-Darling, D'Agostino-Pearson.

### Normality Diagnostic Plot

```python
fig = si.plot_normality_hist('sepal_length')
plt.show()
```
Two panels: histogram with normal curve overlay + Q-Q plot (both axes labeled).

### Z-Test for Proportion

```python
result = si.z_test_proportion(successes=45, n=100, p_null=0.5)
print(result)
```

### Z Rejection Region Plot

```python
fig = si.plot_z_rejection_region(confidence=0.95)
plt.show()
```
- **X-axis:** Z-score
- **Y-axis:** Probability density
- Green = acceptance, Red = rejection regions.

---

## 7. Saving Figures

Every plot method returns a `matplotlib.figure.Figure`. Save it like this:

```python
fig = ds.plot_histogram('sepal_length')
fig.savefig('histogram.png', dpi=150, bbox_inches='tight')
```

---

## 8. Example Walkthrough

```python
import matplotlib.pyplot as plt
from mfirstl_toolkit import load_sample_dataset, DataExplorer, DescriptiveStats, Visualizer, ProbabilityDistributions, StatisticalInference

# 1. Load data
df = load_sample_dataset('iris')

# 2. Explore
de = DataExplorer(df)
print(de.info())

# 3. Describe
ds = DescriptiveStats(df)
print(ds.summary_table())
ds.plot_histogram('petal_length', bins=15)
plt.show()

# 4. Visualize
vis = Visualizer(df)
vis.scatter('sepal_length', 'petal_width', color_col='species')
plt.show()

# 5. Distributions
pd_dist = ProbabilityDistributions(df)
pd_dist.plot_pdf('petal_length')
plt.show()
print(pd_dist.goodness_of_fit('petal_length'))

# 6. Inference
si = StatisticalInference(df)
ci = si.confidence_interval('petal_length', confidence=0.95)
print(ci['interpretation'])
si.plot_normality_hist('petal_length')
plt.show()
```

---

## 9. Troubleshooting

| Issue | Solution |
|-------|----------|
| `ModuleNotFoundError: mfirstl_toolkit` | Run `pip install -e .` from the project root |
| Plots not showing | Add `plt.show()` after calling a plot method |
| CSV won't load | Ensure the file path is correct; use raw strings for Windows paths: `r'C:\path\to\file.csv'` |
| No numeric columns found | Check that numeric data is not being read as strings |
| Slow performance | Use smaller datasets or subset columns |
