from .data_exploration import DataExplorer
from .descriptive_stats import DescriptiveStats
from .visualization import Visualizer
from .probability_distributions import ProbabilityDistributions
from .statistical_inference import StatisticalInference
from .utils import load_sample_dataset, list_sample_datasets

__all__ = [
    'DataExplorer',
    'DescriptiveStats',
    'Visualizer',
    'ProbabilityDistributions',
    'StatisticalInference',
    'load_sample_dataset',
    'list_sample_datasets',
]

__version__ = '1.0.0'
__name__ = 'Mfirstl Data Analysis Toolkit'
