"""
Pancreatic Tumor Segmentation Module

This module contains UNet-based segmentation tools for pancreatic CT scans:
- train_unet.py: Training script for UNet segmentation model
- inference_unet.py: Inference script for segmentation and visualization
"""

__version__ = "1.0.0"
__author__ = "Pancreatic Cancer Analysis Team"

# Import main functions for easy access
try:
    from .train_unet import main as train_model
    from .inference_unet import main as run_inference
except ImportError:
    # Handle case when dependencies are not installed
    pass
