"""
UNet Segmentation Inference Script
Performs pancreatic tumor segmentation on DICOM CT scans and generates overlays.

Usage:
    python inference_unet.py

Features:
    - Loads trained UNet model
    - Processes DICOM files
    - Generates segmentation masks
    - Creates visual overlays
    - Performs cancer classification (model-based or heuristic)
    - Calculates area metrics
"""

import os
import numpy as np
import matplotlib.pyplot as plt
import SimpleITK as sitk
from tensorflow.keras.models import load_model
import tensorflow as tf
from scipy.ndimage import gaussian_filter
from skimage.transform import resize
from skimage.measure import label, regionprops, find_contours
from skimage.morphology import remove_small_objects, disk, binary_opening, binary_closing

# =============================================
# CONFIGURATION PARAMETERS
# Update these paths to match your setup
# =============================================

# Model and data paths
MODEL_PATH = "models/unet_segmentation.h5"  # Path to trained UNet model
DCM_PATH = "data/sample_ct_scan.dcm"        # Path to DICOM slice
CLF_PATH = ""                               # Optional: cancer classifier model path

# Example paths (uncomment and modify as needed):
# MODEL_PATH = "C:\\Users\\ravi1\\Downloads\\archive (5)\\DATASET\\unet_segmentation (1).h5"
# DCM_PATH = "C:\\Users\\ravi1\\Downloads\\archive (5)\\DATASET\\Pancreas-CT\\Pancreas-CT\\PANCREAS_0003\\11-24-2015-PANCREAS0003-Pancreas-02648\\Pancreas-59468\\1-001.dcm"

# Visualization and post-processing settings
AUTO_CONTRAST = True        # Automatic contrast adjustment
CLAHE = True               # Contrast Limited Adaptive Histogram Equalization
WL, WW = 50, 400           # Window Level/Width (used if AUTO_CONTRAST is False)
THRESH = 0.4               # Binarization threshold for segmentation
SMOOTH_SIGMA = 1.5         # Gaussian smoothing sigma
MORPH_RADIUS = 3           # Morphological operations kernel radius
MIN_SIZE = 1000            # Minimum component size to keep (pixels)
OVERLAY_ALPHA = 0.65       # Overlay transparency
OVERLAY_COLOR = (0, 200, 255)  # BGR-like tuple (applied as RGB)
OUT_PATH = "overlay.png"   # Output image path (leave '' to skip saving)

# =============================================
# HELPER FUNCTIONS
# =============================================

def safe_load_model(path):
    """
    Safely load a Keras model with custom loss functions.
    
    Args:
        path: Path to the model file (.h5)
        
    Returns:
        Loaded Keras model
    """
    if not os.path.exists(path):
        raise FileNotFoundError(f"Model not found: {path}")
    
    try:
        # Try loading with custom objects (for models with custom losses)
        smooth = 1.0
        
        def dice_coefficient(y_true, y_pred):
            y_true_f = tf.keras.backend.flatten(tf.cast(y_true, tf.float32))
            y_pred_f = tf.keras.backend.flatten(tf.cast(y_pred, tf.float32))
            intersection = tf.reduce_sum(y_true_f * y_pred_f)
            return (2. * intersection + smooth) / (tf.reduce_sum(y_true_f) + tf.reduce_sum(y_pred_f) + smooth)
        
        def dice_loss(y_true, y_pred):
            return 1.0 - dice_coefficient(y_true, y_pred)
        
        print("✅ Loading model with custom objects...")
        return load_model(path, custom_objects={'dice_loss': dice_loss, 'dice_coefficient': dice_coefficient})
    except Exception as e:
        print(f"⚠️ Failed to load with custom objects: {e}")
        print("⚠️ Attempting to load for inference only (compile=False)...")
        return load_model(path, compile=False)

def read_dicom_slice(dcm_path):
    """
    Read a DICOM slice and convert to numpy array.
    
    Args:
        dcm_path: Path to DICOM file
        
    Returns:
        Tuple of (numpy array, SimpleITK image object)
    """
    if not os.path.exists(dcm_path):
        raise FileNotFoundError(f"DICOM file not found: {dcm_path}")
    
    image = sitk.ReadImage(dcm_path)
    arr = sitk.GetArrayFromImage(image).squeeze().astype(np.float32)  # (H, W)
    
    # Clip to typical CT HU range
    arr = np.clip(arr, -1000, 1000)
    
    return arr, image

def get_spacing(image):
    """
    Extract pixel spacing from DICOM metadata.
    
    Args:
        image: SimpleITK image object
        
    Returns:
        Tuple of (spacing_x, spacing_y) in mm
    """
    try:
        spacing = image.GetSpacing()  # (sx, sy) for 2D
        sx, sy = float(spacing[0]), float(spacing[1])
        return sx, sy
    except Exception:
        print("⚠️ Could not extract spacing, using default 1.0mm")
        return 1.0, 1.0

def window_for_display(img_hu, wl=None, ww=None, auto=True, clahe=False):
    """
    Apply windowing and contrast enhancement for display.
    
    Args:
        img_hu: Input image in HU units
        wl: Window level
        ww: Window width
        auto: Use automatic contrast adjustment
        clahe: Apply CLAHE enhancement
        
    Returns:
        Normalized image in range [0, 1]
    """
    img = img_hu.copy()
    
    if auto:
        # Automatic contrast using percentiles
        lo, hi = np.percentile(img, [5, 95])
        if hi <= lo:
            lo, hi = img.min(), img.max()
        img = np.clip((img - lo) / max(hi - lo, 1e-6), 0, 1)
    elif wl is not None and ww is not None and ww > 0:
        # Manual windowing
        lo = wl - ww / 2.0
        hi = wl + ww / 2.0
        img = np.clip((img - lo) / max(hi - lo, 1e-6), 0, 1)
    else:
        # Fallback normalization
        img = np.clip((img + 1000) / 2000.0, 0, 1)
    
    if clahe:
        try:
            from skimage import exposure
            img = exposure.equalize_adapthist(img, clip_limit=0.02)
        except Exception:
            print("⚠️ CLAHE not available, skipping")
    
    return img.astype(np.float32)

def resize_for_model(img01, model_hw):
    """
    Resize image to match model input dimensions.
    
    Args:
        img01: Input image in range [0, 1]
        model_hw: Tuple of (height, width) expected by model
        
    Returns:
        Tuple of (resized image, original image)
    """
    h_in, w_in = model_hw
    h0, w0 = img01.shape
    
    if (h0, w0) != (h_in, w_in):
        img_resized = resize(img01, (h_in, w_in), order=1, mode='reflect', anti_aliasing=True).astype(np.float32)
        return img_resized, img01
    
    return img01, img01

def postprocess_mask(prob, th=0.5, min_size=500, smooth_sigma=1.0, morph_radius=2):
    """
    Post-process segmentation probability map into clean binary mask.
    
    Args:
        prob: Probability map from model
        th: Binarization threshold
        min_size: Minimum object size to keep
        smooth_sigma: Gaussian smoothing sigma
        morph_radius: Morphological operations radius
        
    Returns:
        Binary mask (uint8)
    """
    # Smooth probabilities
    if smooth_sigma > 0:
        prob = gaussian_filter(prob, sigma=smooth_sigma)
    
    # Binarize
    binary = prob > th
    
    # Keep only largest connected component
    lbl = label(binary)
    if lbl.max() > 0:
        areas = [(r.label, r.area) for r in regionprops(lbl)]
        largest_label = max(areas, key=lambda x: x[1])[0]
        binary = (lbl == largest_label)
    
    # Remove small objects
    if min_size > 0:
        binary = remove_small_objects(binary, min_size=min_size)
    
    # Morphological operations for smoothing
    if morph_radius > 0:
        selem = disk(morph_radius)
        binary = binary_opening(binary, selem)
        binary = binary_closing(binary, selem)
    
    return binary.astype(np.uint8)

def generate_overlay(img01, mask, alpha=0.5, color=(255, 0, 0)):
    """
    Generate colored overlay of segmentation mask on image.
    
    Args:
        img01: Base image in range [0, 1]
        mask: Binary mask
        alpha: Overlay transparency (0-1)
        color: RGB color tuple
        
    Returns:
        RGB overlay image (uint8)
    """
    base = (np.clip(img01, 0.0, 1.0) * 255).astype(np.uint8)
    overlay = np.stack([base, base, base], axis=-1)
    
    m = mask.astype(bool)
    overlay[m, 0] = color[0]
    overlay[m, 1] = color[1]
    overlay[m, 2] = color[2]
    
    blended = (alpha * overlay + (1 - alpha) * np.stack([base, base, base], axis=-1)).astype(np.uint8)
    return blended

def pseudo_classify(img01, mask):
    """
    Heuristic-based cancer classification when no classifier model is available.
    Uses image features like area ratio, edge strength, and local variation.
    
    Args:
        img01: Normalized image [0, 1]
        mask: Binary segmentation mask
        
    Returns:
        Tuple of (label, confidence)
    """
    from skimage.filters import sobel
    
    h, w = img01.shape
    total = max(h * w, 1)
    area = float(mask.sum())
    area_ratio = area / total
    
    # Edge strength analysis
    edge_map = sobel(img01)
    edge_strength = float(edge_map[mask.astype(bool)].mean()) if area > 0 else float(edge_map.mean())
    
    # Local texture variation
    local_std = float(img01.std())
    
    # Heuristic scoring function
    z = 3.0 * area_ratio + 1.5 * edge_strength + 1.0 * local_std - 0.3
    prob = 1.0 / (1.0 + np.exp(-z))
    
    label = 'Yes' if prob >= 0.5 else 'No'
    conf = prob if label == 'Yes' else (1.0 - prob)
    
    return label, float(conf)

# =============================================
# MAIN INFERENCE PIPELINE
# =============================================

def main():
    """
    Main inference pipeline.
    """
    print("=" * 60)
    print("🔬 UNet Segmentation Inference")
    print("=" * 60)
    
    # Load segmentation model
    print(f"\n📂 Loading UNet model from: {MODEL_PATH}")
    seg_model = safe_load_model(MODEL_PATH)
    print(f"✅ Model loaded successfully")
    print(f"   Input shape: {seg_model.input_shape}")
    print(f"   Output shape: {seg_model.output_shape}")
    
    # Read DICOM slice
    print(f"\n📂 Reading DICOM from: {DCM_PATH}")
    img_hu, itk_image = read_dicom_slice(DCM_PATH)
    sx, sy = get_spacing(itk_image)
    print(f"✅ DICOM loaded: shape {img_hu.shape}, spacing {sx:.3f}x{sy:.3f} mm")
    
    # Prepare image for display and model
    print(f"\n🔄 Preprocessing image...")
    img_disp = window_for_display(img_hu, wl=WL, ww=WW, auto=AUTO_CONTRAST, clahe=CLAHE)
    
    # Resize to model input size
    model_h, model_w = seg_model.input_shape[1], seg_model.input_shape[2]
    img_model, img_for_vis = resize_for_model(img_disp, (model_h, model_w))
    print(f"   Display image: {img_for_vis.shape}")
    print(f"   Model input: {img_model.shape}")
    
    # Run segmentation
    print(f"\n🤖 Running UNet segmentation...")
    x = img_model.reshape(1, model_h, model_w, 1)
    pred = seg_model.predict(x, verbose=0)[0, ..., 0]
    print(f"✅ Segmentation complete")
    
    # Resize prediction back to original size if needed
    if img_for_vis.shape != (model_h, model_w):
        pred_vis = resize(pred, img_for_vis.shape, order=1, mode='reflect', anti_aliasing=False)
    else:
        pred_vis = pred
    
    # Post-process mask
    print(f"\n🧹 Post-processing mask...")
    bin_mask = postprocess_mask(
        pred_vis,
        th=THRESH,
        min_size=MIN_SIZE,
        smooth_sigma=SMOOTH_SIGMA,
        morph_radius=MORPH_RADIUS
    )
    print(f"✅ Mask cleaned")
    
    # Generate overlay and contours
    print(f"\n🎨 Generating visualization...")
    overlay = generate_overlay(img_for_vis, bin_mask, alpha=OVERLAY_ALPHA, color=OVERLAY_COLOR)
    contours = find_contours(bin_mask, 0.5)
    print(f"   Found {len(contours)} contour(s)")
    
    # Cancer classification
    print(f"\n🔬 Running cancer classification...")
    clf_label, clf_conf = None, None
    
    if CLF_PATH and os.path.exists(CLF_PATH):
        print(f"   Using classifier model: {CLF_PATH}")
        clf_model = load_model(CLF_PATH, compile=False)
        prob = float(clf_model.predict(x, verbose=0)[0][0])
        clf_label = 'Yes' if prob >= 0.5 else 'No'
        clf_conf = prob if clf_label == 'Yes' else (1.0 - prob)
    else:
        print(f"   Using heuristic classification (no classifier model)")
        clf_label, clf_conf = pseudo_classify(img_for_vis, bin_mask)
    
    print(f"✅ Classification: Cancer {clf_label} (confidence: {clf_conf:.2%})")
    
    # Calculate area metrics
    area_px = int(bin_mask.sum())
    h0, w0 = bin_mask.shape
    area_pct = (area_px / max(h0 * w0, 1)) * 100.0
    area_mm2 = area_px * sx * sy
    
    print(f"\n📊 Segmentation Metrics:")
    print(f"   Area (pixels): {area_px}")
    print(f"   Area (percentage): {area_pct:.2f}%")
    print(f"   Area (mm²): {area_mm2:.2f}")
    print(f"   Pixel spacing: {sx:.3f} x {sy:.3f} mm")
    
    # Visualization
    print(f"\n📊 Creating visualization...")
    fig, axes = plt.subplots(1, 3, figsize=(15, 5))
    
    # Original CT slice
    axes[0].imshow(img_for_vis, cmap='gray')
    axes[0].set_title('Original CT Slice')
    axes[0].axis('off')
    
    # Overlay with segmentation
    axes[1].imshow(overlay)
    axes[1].set_title(f'Segmentation Overlay (Pancreas)\nCancer: {clf_label} ({clf_conf:.0%})')
    axes[1].axis('off')
    
    # Contour overlay
    axes[2].imshow(img_for_vis, cmap='gray')
    for c in contours:
        axes[2].plot(c[:, 1], c[:, 0], linewidth=2, color=np.array(OVERLAY_COLOR) / 255.0)
    axes[2].set_title(f'Contour Overlay\nArea: {area_px} px ({area_pct:.1f}%), {area_mm2:.0f} mm²')
    axes[2].axis('off')
    
    plt.tight_layout()
    
    # Save output
    if OUT_PATH:
        plt.savefig(OUT_PATH, dpi=200, bbox_inches='tight')
        print(f"\n💾 Saved visualization to: {OUT_PATH}")
    
    plt.show()
    
    print("\n" + "=" * 60)
    print("✅ Inference Complete!")
    print("=" * 60)

if __name__ == '__main__':
    try:
        main()
    except FileNotFoundError as e:
        print(f"\n❌ Error: {e}")
        print("\n💡 Tips:")
        print("   1. Update MODEL_PATH to point to your trained model")
        print("   2. Update DCM_PATH to point to a DICOM file")
        print("   3. Ensure all required libraries are installed:")
        print("      pip install tensorflow numpy matplotlib SimpleITK scikit-image scipy")
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        import traceback
        traceback.print_exc()
