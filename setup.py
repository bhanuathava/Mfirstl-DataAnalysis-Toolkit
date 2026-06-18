from setuptools import setup, find_packages

setup(
    name='mfirstl-toolkit',
    version='1.0.0',
    description='Mfirstl Data Analysis Toolkit — Explore, Describe, Visualize, and Infer',
    long_description=open('README.md').read(),
    long_description_content_type='text/markdown',
    author='Mfirstl',
    packages=find_packages(),
    include_package_data=True,
    install_requires=[
        'pandas>=1.3.0',
        'numpy>=1.21.0',
        'matplotlib>=3.4.0',
        'seaborn>=0.11.0',
        'scipy>=1.7.0',
    ],
    python_requires='>=3.8',
)
