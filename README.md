# Mfirstl Data Analysis Toolkit

A comprehensive, user-friendly Python toolkit for data exploration, descriptive statistics, visualization, probability distributions, and statistical inference. Designed for students, analysts, and researchers who need a quick and intuitive way to analyze data.

---

## Features

### 1. Data Exploration (`DataExplorer`)
- Load CSV files (local or raw text)
- Export cleaned datasets to CSV
- View dataset info, shape, and column types
- Missing value analysis (table + bar chart)
- Fill missing values (mean / median / mode / zero)
- Drop missing rows or columns
- Filter rows by query expression
- Detect outliers using the IQR method
- Rename columns

### 2. Descriptive Statistics (`DescriptiveStats`)
- Full summary table: mean, median, mode, std dev, variance, min, Q1, Q3, max, IQR, range, skewness, kurtosis, CV%, SEM, count
- Histogram with rainbow-color bins, mean/median reference lines
- Box & whisker plot with mean diamond markers
- Correlation matrix (heatmap with value annotations)
- Frequency table with percentages

### 3. Data Visualization (`Visualizer`)
- **Scatter plots** — with optional color grouping by category (x/y axis labeled)
- **Line plots** — with area fill under curve (x/y axis labeled)
- **Bar charts** — with rainbow-gradient bars and value labels (x/y axis labeled)
- **Area plots** — filled area + overlay line (x/y axis labeled)
- **Correlation heatmap** — Pearson coefficients with color scale (x/y axis labeled)
- **Pairplot** — pairwise scatter matrix with KDE diagonals

### 4. Probability Distributions (`ProbabilityDistributions`)
- **PDF** — empirical histogram with normal curve overlay, μ ± σ reference lines
- **CDF** — empirical step function vs theoretical normal CDF
- **Q-Q Plot** — sample quantiles vs theoretical quantiles with reference line
- **Distribution Comparison** — side-by-side: Normal vs Exponential vs Uniform fits
- **Goodness-of-Fit** — Kolmogorov-Smirnov, Shapiro-Wilk, and Anderson-Darling tests with verdicts

### 5. Statistical Inference (`StatisticalInference`)
- **Confidence Intervals** — 90% / 95% / 99% with formula, error bar plot, and plain-English interpretation
- **Grouped CIs** — bar chart with error bars by category
- **One-Sample T-Test** — with Cohen's d effect size, full summary
- **Two-Sample T-Test** — independent groups (Welch's / Student's), comparison box plot
- **Normality Tests** — Shapiro-Wilk, Kolmogorov-Smirnov, Anderson-Darling, D'Agostino-Pearson
- **Normality Diagnostic Plot** — histogram + Q-Q plot side-by-side
- **Z-Test for Proportion** — with confidence interval
- **Z Rejection Region** — visual shaded acceptance/rejection regions

---

## Sample Datasets

The toolkit ships with three built-in datasets:

| Dataset | Rows | Columns | Description |
|---------|------|---------|-------------|
| Iris | 150 | 5 | Flower measurements (setosa / versicolor / virginica) |
| Sales Data | 72 | 7 | Monthly sales by product and region |
| Student Scores | 50 | 10 | Academic performance & demographics |

Load any dataset with:

```python
from mfirstl_toolkit import load_sample_dataset

df = load_sample_dataset('iris')     # 'iris', 'sales', or 'students'
```

---

## Installation

### Requirements
- Python 3.8+
- pandas, numpy, matplotlib, seaborn, scipy

### One-liner install

```bash
pip install -r requirements.txt
```

Or install the package in development mode:

```bash
pip install -e .
```

---

## Quick Start

```python
import pandas as pd
from mfirstl_toolkit import (
    DataExplorer, DescriptiveStats, Visualizer,
    ProbabilityDistributions, StatisticalInference
)

# Load data
df = load_sample_dataset('iris')

# === Explore ===
de = DataExplorer(df)
print(de.info())
de.plot_missing()          # bar chart of missing values

# === Describe ===
ds = DescriptiveStats(df)
print(ds.summary_table())
ds.plot_histogram('sepal_length', bins=15)   # rainbow histogram
ds.plot_boxplot()                            # box & whisker
ds.correlation_plot()                        # correlation heatmap

# === Visualize ===
vis = Visualizer(df)
vis.scatter('sepal_length', 'petal_length', color_col='species')
vis.correlation_heatmap()

# === Distributions ===
pd_dist = ProbabilityDistributions(df)
pd_dist.plot_pdf('sepal_length')
pd_dist.qq_plot('sepal_length')
print(pd_dist.goodness_of_fit('sepal_length'))

# === Inference ===
si = StatisticalInference(df)
ci = si.confidence_interval('sepal_length', confidence=0.95)
print(ci['interpretation'])
result = si.t_test_two_sample(group_col='species', value_col='sepal_length')
print(result['interpretation'])
si.plot_normality_hist('petal_length')
```

---

## Project Structure

```
Mfirstl_DataAnalysis_Toolkit/
├── README.md                          # This file
├── user_guide.md                      # Extended user guide with examples
├── requirements.txt                   # Python dependencies
├── setup.py                           # Package installer
├── mfirstl_toolkit/                   # Main Python package
│   ├── __init__.py
│   ├── data_exploration.py            # DataExplorer class
│   ├── descriptive_stats.py           # DescriptiveStats class
│   ├── visualization.py               # Visualizer class
│   ├── probability_distributions.py   # ProbabilityDistributions class
│   ├── statistical_inference.py       # StatisticalInference class
│   └── utils.py                       # Helper functions
├── samples/
│   ├── iris.csv
│   ├── sales_data.csv
│   └── student_scores.csv
├── examples/
│   └── demo_notebook.ipynb            # Jupyter notebook demo
└── report/
    └── REPORT.md                      # Presentation & report document
```

---

## How to Run

### In a Jupyter Notebook (recommended for interactive use):

1. Install dependencies: `pip install -r requirements.txt`
2. Launch Jupyter: `jupyter notebook`
3. Open `examples/demo_notebook.ipynb`
4. Run cells sequentially

### As a Python script:

```python
python demo_script.py
```

### In Google Colab:

Upload the `mfirstl_toolkit/` folder and `samples/` folder, then:

```python
!pip install scipy seaborn matplotlib pandas numpy
from mfirstl_toolkit import *
```

---

## Uploading to GitHub

### Step-by-step:

1. **Create a GitHub account** at https://github.com (if you don't have one)

2. **Create a new repository**:
   - Click the green "New" button
   - Name it `Mfirstl-DataAnalysis-Toolkit`
   - Set to **Public**
   - Do NOT initialize with README (we already have one)
   - Click "Create repository"

3. **Upload files** (two methods):

   **Method A — Using the web upload:**
   ```
   On the repo page → Add file → Upload files
   Drag and drop the entire Mfirstl_DataAnalysis_Toolkit folder
   Commit directly to main branch
   ```

   **Method B — Using Git command line:**
   ```bash
   cd ~/Desktop/Mfirstl_DataAnalysis_Toolkit
   git init
   git add .
   git commit -m "Initial commit — Mfirstl Data Analysis Toolkit v1.0"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/Mfirstl-DataAnalysis-Toolkit.git
   git push -u origin main
   ```

4. **Your toolkit is now live!** Share the URL with anyone.

---

## License

This project is created for educational purposes as part of a Data Analysis course.

---

## Author

Mfirstl
