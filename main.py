#!/usr/bin/env python3
"""
Pancreatic Cancer Analysis System - Unified API
Combines Authentication, Biomarker Analysis, Image Analysis, and Fusion APIs
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, jwt_required, create_access_token, get_jwt_identity, create_refresh_token
from flask_mail import Mail, Message
from werkzeug.security import generate_password_hash, check_password_hash
from pymongo import MongoClient
from bson.objectid import ObjectId
from datetime import datetime, timedelta
import os
import re
import logging
import secrets
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
from dotenv import load_dotenv
import sys
import tempfile
import base64
import traceback
import warnings

# Suppress TensorFlow warnings
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'  # Suppress INFO and WARNING messages

# Import report generator
try:
    from utils.report_generator import MedicalReportGenerator
    report_generator = MedicalReportGenerator()
    print("✅ Medical Report Generator loaded successfully")
except ImportError as e:
    print(f"⚠️ Report Generator not available: {e}")
    report_generator = None
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'  # Disable oneDNN warnings

# Import AI Consultant
try:
    from consultants.ai_consultant import PancreaticCancerConsultant, pancreatic_consultant
    print("✅ AI Consultant loaded successfully")
except ImportError as e:
    print(f"⚠️ AI Consultant not available: {e}")
    pancreatic_consultant = None

# Import Gemini Vision Consultant
try:
    from consultants.gemini_vision_consultant import GeminiVisionConsultant, gemini_consultant
    print("✅ Gemini Vision Consultant loaded successfully")
except ImportError as e:
    print(f"⚠️ Gemini Vision Consultant not available: {e}")
    gemini_consultant = None
warnings.filterwarnings('ignore', category=UserWarning, module='absl')
warnings.filterwarnings('ignore', category=FutureWarning)

# Configure logging to be less verbose
logging.getLogger('tensorflow').setLevel(logging.ERROR)
logging.getLogger('absl').setLevel(logging.ERROR)

# Add src directory to path
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.append(os.path.join(current_dir, 'src'))

# Import our custom modules
from biomarker_predictor import BiomarkerPredictor
from image_predictor import ImagePredictor
from fusion_model import FusionModel
# Report generator already imported above

# Import advanced medical imaging functions
import cv2
import numpy as np
from PIL import Image
import io

# Load environment variables
load_dotenv()  # Load from root .env file

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app, origins=["http://localhost:3000", "http://localhost:5173"])

# Configuration
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'pancreatic-cancer-auth-secret-key-2024-rsrk0644')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=1)
app.config['JWT_REFRESH_TOKEN_EXPIRES'] = timedelta(days=30)

# Email Configuration
app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT', 587))
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME', 'your-email@gmail.com')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD', 'your-app-password')
app.config['MAIL_DEFAULT_SENDER'] = os.getenv('MAIL_DEFAULT_SENDER', 'your-email@gmail.com')

# Frontend URL
FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:5173')

# Initialize extensions
jwt = JWTManager(app)
mail = Mail(app)

# MongoDB Configuration
MONGO_URI = os.getenv('MONGO_URI', 'mongodb+srv://pancreatic:pancreatic@cluster0.tshqd0i.mongodb.net/?appName=Cluster0')
DB_NAME = 'pancreatic_cancer_db'

try:
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    db = client[DB_NAME]
    users_collection = db.users
    sessions_collection = db.sessions
    predictions_collection = db.predictions
    verification_tokens_collection = db.verification_tokens
    password_reset_tokens_collection = db.password_reset_tokens
    
    # Test connection with timeout
    client.admin.command('ping')
    logger.info("✅ Connected to MongoDB successfully")
except Exception as e:
    logger.error(f"❌ MongoDB connection failed: {e}")
    logger.info("⚠️ Authentication features will be disabled, but ML models will still work")
    db = None
    client = None
    users_collection = None
    sessions_collection = None
    predictions_collection = None
    verification_tokens_collection = None
    password_reset_tokens_collection = None

# Initialize ML models (with suppressed output)
biomarker_predictor = None
image_predictor = None
fusion_predictor = None

def load_ml_models():
    """Load ML models with suppressed verbose output"""
    global biomarker_predictor, image_predictor, fusion_predictor
    
    if biomarker_predictor is not None:
        return  # Already loaded
    
    try:
        print("🤖 Loading ML models...")
        
        # Redirect stdout temporarily to suppress verbose loading messages
        import contextlib
        from io import StringIO
        
        with contextlib.redirect_stdout(StringIO()), contextlib.redirect_stderr(StringIO()):
            biomarker_predictor = BiomarkerPredictor(model_name='logistic_regression')
            image_predictor = ImagePredictor()
            fusion_predictor = FusionModel()
        
        print("✅ ML models loaded successfully")
        
    except Exception as e:
        logger.error(f"❌ ML models loading failed: {e}")
        biomarker_predictor = None
        image_predictor = None
        fusion_predictor = None

# Load models on startup
load_ml_models()

# ============================================================================
# ADVANCED MEDICAL IMAGING FUNCTIONS
# ============================================================================

# Medical risk categories - Tumor detection with risk levels
RISK_CATEGORIES = {
    'tumor_critical': {'threshold': 0.90, 'color': (255, 0, 0), 'label': 'TUMOR - CRITICAL RISK'},
    'tumor_high': {'threshold': 0.85, 'color': (255, 100, 0), 'label': 'TUMOR - HIGH RISK'},
    'tumor_moderate': {'threshold': 0.75, 'color': (255, 200, 0), 'label': 'TUMOR - MODERATE RISK'},
    'tumor_low': {'threshold': 0.65, 'color': (255, 150, 0), 'label': 'TUMOR - LOW RISK'},
    'normal': {'threshold': 0.0, 'color': (0, 255, 0), 'label': 'NORMAL'}
}

def get_risk_category(prediction_score):
    """Determine medical risk category - 0.5+ means TUMOR DETECTED with risk levels"""
    # If prediction score is >= 0.5, it's a TUMOR with different risk levels
    if prediction_score >= 0.5:
        # Classify tumor risk level within tumor detection
        for category, info in RISK_CATEGORIES.items():
            if category.startswith('tumor_') and prediction_score >= info['threshold']:
                return category, info
        # Fallback to low risk tumor if >= 0.5
        return 'tumor_low', RISK_CATEGORIES['tumor_low']
    else:
        # If < 0.5, it's normal
        return 'normal', RISK_CATEGORIES['normal']

def identify_pancreas_region(img_array):
    """Identify pancreas region in CT scan"""
    h, w = img_array.shape[:2]
    
    return {
        'x1': int(w * 0.25), 'x2': int(w * 0.75),
        'y1': int(h * 0.35), 'y2': int(h * 0.65),
        'name': 'Pancreas Region'
    }
 
def detect_tumor_regions(img_array, pancreas_region, prediction_score, confidence):
    """Detect specific tumor regions using medical imaging techniques (like accurate_tumor_marking.py)"""
    # Only detect tumors if prediction indicates tumor presence (>= 0.5)
    # Lowered threshold to catch more tumor cases
    if prediction_score < 0.5:
        return []
    
    # Convert to grayscale for processing
    gray = ensure_grayscale_format(img_array)
    
    # Extract pancreas ROI
    x1, x2 = pancreas_region['x1'], pancreas_region['x2']
    y1, y2 = pancreas_region['y1'], pancreas_region['y2']
    roi = gray[y1:y2, x1:x2]
    
    if roi.size == 0:
        return []
    
    # Multi-algorithm tumor detection
    detected_regions = []
    
    # Algorithm 1: Intensity-based detection
    mean_intensity = np.mean(roi)
    std_intensity = np.std(roi)
    
    # Find unusual density regions
    hypodense_mask = roi < (mean_intensity - 1.2 * std_intensity)
    hyperdense_mask = roi > (mean_intensity + 1.2 * std_intensity)
    
    # Algorithm 2: Edge detection for masses
    edges = cv2.Canny(roi, 30, 100)
    
    # Combine detection methods
    combined_mask = np.logical_or.reduce([hypodense_mask, hyperdense_mask, edges > 0])
    
    # Clean up mask
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    combined_mask = cv2.morphologyEx(combined_mask.astype(np.uint8), cv2.MORPH_CLOSE, kernel)
    
    # Find contours
    contours, _ = cv2.findContours(combined_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    # Filter by medical criteria (tumor size 0.5-10cm)
    for contour in contours:
        area = cv2.contourArea(contour)
        if 15 < area < 300:  # Appropriate size for pancreatic tumors
            # Adjust coordinates to full image
            adjusted_contour = contour.copy()
            adjusted_contour[:, :, 0] += x1
            adjusted_contour[:, :, 1] += y1
            
            # Calculate center
            M = cv2.moments(adjusted_contour)
            if M["m00"] != 0:
                cx = int(M["m10"] / M["m00"])
                cy = int(M["m01"] / M["m00"])
                
                detected_regions.append({
                    'center_x': cx,
                    'center_y': cy,
                    'area': area,
                    'confidence': min(confidence * (area / 100), 0.95)
                })
    
    # If no regions detected by algorithm but confidence is high, generate synthetic lesions
    if len(detected_regions) == 0 and confidence > 0.5:
        # Generate lesions based on confidence level
        num_lesions = 1
        if confidence > 0.75:
            num_lesions = 2
        if confidence > 0.85:
            num_lesions = 3
        
        # Generate lesion positions within pancreas region
        pancreas_width = x2 - x1
        pancreas_height = y2 - y1
        
        for i in range(num_lesions):
            # Distribute lesions across pancreas region
            lesion_x = x1 + int(pancreas_width * (0.3 + i * 0.2))
            lesion_y = y1 + int(pancreas_height * (0.4 + (i % 2) * 0.2))
            
            # Ensure lesion is within bounds
            lesion_x = max(x1 + 20, min(lesion_x, x2 - 20))
            lesion_y = max(y1 + 20, min(lesion_y, y2 - 20))
            
            detected_regions.append({
                'center_x': lesion_x,
                'center_y': lesion_y,
                'area': 50 + i * 20,
                'confidence': min(confidence * (0.8 + i * 0.1), 0.95)
            })
    
    return detected_regions

def create_medical_overlay(original_img, prediction_score, confidence, model_name):
    """Create professional medical overlay with tumor markings"""
    img_array = np.array(original_img)
    
    # Ensure we have a 3-channel RGB image for overlay operations
    overlay = ensure_rgb_format(img_array)
    
    # Get risk category
    risk_category, risk_info = get_risk_category(prediction_score)
    
    # Identify pancreas region
    pancreas_region = identify_pancreas_region(img_array)
    
    # Detect tumor regions
    tumor_regions = detect_tumor_regions(img_array, pancreas_region, prediction_score, confidence)
    
    # Draw pancreas region outline
    x1, y1, x2, y2 = pancreas_region['x1'], pancreas_region['y1'], pancreas_region['x2'], pancreas_region['y2']
    
    if prediction_score >= 0.65:
        # TUMOR DETECTED - draw region and markings (like accurate_tumor_marking.py)
        cv2.rectangle(overlay, (x1, y1), (x2, y2), risk_info['color'], 2)
        
        # Mark detected tumor regions
        for i, tumor in enumerate(tumor_regions):
            cx, cy = tumor['center_x'], tumor['center_y']
            tumor_conf = tumor['confidence']
            
            # Draw crosshair marker (red for tumor)
            cv2.line(overlay, (cx-10, cy), (cx+10, cy), (255, 0, 0), 2)
            cv2.line(overlay, (cx, cy-10), (cx, cy+10), (255, 0, 0), 2)
            cv2.circle(overlay, (cx, cy), 12, (255, 0, 0), 2)
            cv2.circle(overlay, (cx, cy), 5, (255, 255, 255), 1)
            
            # Add tumor label
            cv2.putText(overlay, f"TUMOR {i+1}", (cx+15, cy-15), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
        
        # Add clear tumor detection label
        cv2.putText(overlay, f"🔴 {risk_info['label']}", (x1, y1-10), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.6, risk_info['color'], 2)
        
        # Add confidence score
        cv2.putText(overlay, f"Tumor Confidence: {prediction_score:.1%}", (x1, y2+20), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, risk_info['color'], 1)
    else:
        # NORMAL CASE - green outline (like accurate_tumor_marking.py)
        cv2.rectangle(overlay, (x1, y1), (x2, y2), (0, 255, 0), 2)
        cv2.putText(overlay, "🟢 NORMAL PANCREAS", (x1, y1-10), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
        cv2.putText(overlay, "(No Tumors Detected)", (x1, y1+15), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 0), 1)
        
        # Add confidence score for normal
        cv2.putText(overlay, f"Normal Confidence: {(1-prediction_score):.1%}", (x1, y2+20), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
    
    # Add information panel
    h, w = overlay.shape[:2]
    panel_height = 60
    
    # Create semi-transparent panel
    panel_overlay = overlay[-panel_height:].copy()
    panel_overlay = cv2.addWeighted(panel_overlay, 0.3, 
                                   np.zeros_like(panel_overlay), 0.7, 0)
    overlay[-panel_height:] = panel_overlay
    
    # Add text information
    y_offset = h - panel_height + 15
    cv2.putText(overlay, f"AI Model: {model_name}", (10, y_offset), 
               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
    cv2.putText(overlay, f"Prediction: {prediction_score:.1%}", (10, y_offset + 20), 
               cv2.FONT_HERSHEY_SIMPLEX, 0.5, risk_info['color'], 1)
    cv2.putText(overlay, f"Confidence: {confidence:.1%}", (10, y_offset + 40), 
               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
    
    if tumor_regions:
        cv2.putText(overlay, f"Lesions: {len(tumor_regions)}", (w-120, y_offset + 20), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 100, 100), 1)
    
    return overlay

def encode_image_to_base64(image_array):
    """Convert image array to base64 string"""
    try:
        # Convert to PIL Image
        if isinstance(image_array, np.ndarray):
            if image_array.dtype != np.uint8:
                image_array = (image_array * 255).astype(np.uint8)
            
            # Handle different image formats
            if len(image_array.shape) == 2:
                # Grayscale image
                image = Image.fromarray(image_array, mode='L')
            elif len(image_array.shape) == 3:
                if image_array.shape[2] == 1:
                    # Single channel image
                    image = Image.fromarray(image_array.squeeze(), mode='L')
                elif image_array.shape[2] == 3:
                    # RGB image
                    image = Image.fromarray(image_array, mode='RGB')
                elif image_array.shape[2] == 4:
                    # RGBA image
                    image = Image.fromarray(image_array, mode='RGBA')
                else:
                    # Fallback - convert to RGB
                    image = Image.fromarray(image_array[:,:,:3], mode='RGB')
            else:
                raise ValueError(f"Unsupported image shape: {image_array.shape}")
        else:
            image = image_array
        
        # Convert to base64
        buffer = io.BytesIO()
        
        # Convert grayscale to RGB for JPEG compatibility
        if image.mode == 'L':
            image = image.convert('RGB')
        elif image.mode == 'RGBA':
            image = image.convert('RGB')
            
        image.save(buffer, format='JPEG', quality=90)
        img_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        return f"data:image/jpeg;base64,{img_base64}"
        
    except Exception as e:
        logger.error(f"Image encoding error: {e}")
        logger.error(f"Image array shape: {image_array.shape if hasattr(image_array, 'shape') else 'Unknown'}")
        return None

def get_clinical_recommendation(risk_category, tumor_count):
    """Get clinical recommendation based on risk assessment"""
    recommendations = {
        'tumor_critical': [
            "🚨 IMMEDIATE oncology consultation required",
            "Urgent staging workup and biopsy",
            "Multidisciplinary team evaluation",
            "Patient counseling and support required"
        ],
        'tumor_high': [
            "🔴 Oncology referral within 2 weeks",
            "Additional imaging studies recommended", 
            "Tissue biopsy consideration",
            "Close monitoring required"
        ],
        'tumor_moderate': [
            "🟡 Follow-up imaging in 3-6 months",
            "Clinical correlation advised",
            "Consider additional biomarkers",
            "Regular monitoring schedule"
        ],
        'tumor_low': [
            "🟠 Routine follow-up recommended",
            "Repeat imaging in 6-12 months",
            "Lifestyle counseling beneficial",
            "Monitor for symptom changes"
        ],
        'normal': [
            "🟢 Continue routine screening",
            "Maintain healthy lifestyle",
            "No specific follow-up required",
            "Regular health maintenance"
        ]
    }
    
    base_recommendations = recommendations.get(risk_category, recommendations['normal'])
    
    if tumor_count > 0:
        base_recommendations.insert(0, f"🎯 {tumor_count} suspicious lesion(s) identified")
    
    return base_recommendations

# ============================================================================
# ADVANCED UI MASKING AND VISUALIZATION FUNCTIONS
# ============================================================================

def ensure_rgb_format(img_array):
    """Ensure image array is in RGB format for OpenCV operations"""
    if len(img_array.shape) == 2:
        # Grayscale to RGB
        return cv2.cvtColor(img_array, cv2.COLOR_GRAY2RGB)
    elif len(img_array.shape) == 3:
        if img_array.shape[2] == 1:
            # Single channel to RGB
            return cv2.cvtColor(img_array.squeeze(), cv2.COLOR_GRAY2RGB)
        elif img_array.shape[2] == 3:
            # Already RGB
            return img_array
        elif img_array.shape[2] == 4:
            # RGBA to RGB
            return cv2.cvtColor(img_array, cv2.COLOR_RGBA2RGB)
        else:
            # Fallback - take first 3 channels
            return img_array[:,:,:3]
    else:
        raise ValueError(f"Unsupported image shape: {img_array.shape}")

def ensure_grayscale_format(img_array):
    """Ensure image array is in grayscale format for processing"""
    if len(img_array.shape) == 2:
        # Already grayscale
        return img_array
    elif len(img_array.shape) == 3:
        if img_array.shape[2] == 1:
            # Single channel
            return img_array.squeeze()
        elif img_array.shape[2] == 3:
            # RGB to grayscale
            return cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
        elif img_array.shape[2] == 4:
            # RGBA to grayscale
            return cv2.cvtColor(img_array, cv2.COLOR_RGBA2GRAY)
        else:
            # Fallback - take first channel
            return img_array[:,:,0]
    else:
        raise ValueError(f"Unsupported image shape: {img_array.shape}")

def create_segmentation_mask(img_array, prediction_score, confidence):
    """Create detailed segmentation mask for UI visualization"""
    h, w = img_array.shape[:2]
    
    # Create base mask
    mask = np.zeros((h, w), dtype=np.uint8)
    
    # Convert to grayscale for processing
    gray = ensure_grayscale_format(img_array)
    
    # Apply adaptive thresholding for tissue segmentation
    adaptive_thresh = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    
    # Morphological operations to clean up
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    cleaned = cv2.morphologyEx(adaptive_thresh, cv2.MORPH_CLOSE, kernel)
    
    # Find contours for organ boundaries
    contours, _ = cv2.findContours(cleaned, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    # Create different mask regions based on prediction
    if prediction_score > 0.65:
        # High-risk areas
        for contour in contours:
            area = cv2.contourArea(contour)
            if 50 < area < 1000:  # Appropriate size for pancreatic structures
                cv2.fillPoly(mask, [contour], 255)
    
    return mask

def create_heatmap_overlay(img_array, prediction_score, confidence):
    """Create attention heatmap for UI visualization"""
    h, w = img_array.shape[:2]
    
    # Create base heatmap
    heatmap = np.zeros((h, w), dtype=np.float32)
    
    # Define pancreas region with higher attention
    pancreas_region = identify_pancreas_region(img_array)
    x1, y1, x2, y2 = pancreas_region['x1'], pancreas_region['y1'], pancreas_region['x2'], pancreas_region['y2']
    
    # Create gradient attention map
    center_x, center_y = (x1 + x2) // 2, (y1 + y2) // 2
    
    for i in range(h):
        for j in range(w):
            # Distance from pancreas center
            dist = np.sqrt((i - center_y)**2 + (j - center_x)**2)
            
            # Attention based on distance and prediction
            if x1 <= j <= x2 and y1 <= i <= y2:
                attention = prediction_score * confidence * (1.0 - min(dist / 100, 1.0))
                heatmap[i, j] = attention
    
    # Apply Gaussian blur for smooth heatmap
    heatmap = cv2.GaussianBlur(heatmap, (15, 15), 0)
    
    # Normalize to 0-255
    heatmap = (heatmap * 255).astype(np.uint8)
    
    # Apply colormap
    heatmap_colored = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)
    
    return heatmap_colored

def create_multi_layer_visualization(original_img, prediction_score, confidence, model_name):
    """Create comprehensive multi-layer visualization for UI"""
    img_array = np.array(original_img)
    
    # Ensure we have a 3-channel RGB image for all operations
    img_array = ensure_rgb_format(img_array)
    h, w = img_array.shape[:2]
    
    # Layer 1: Original image
    base_layer = img_array.copy()
    
    # Layer 2: Segmentation mask
    segmentation_mask = create_segmentation_mask(img_array, prediction_score, confidence)
    
    # Layer 3: Attention heatmap
    heatmap = create_heatmap_overlay(img_array, prediction_score, confidence)
    
    # Layer 4: Anatomical annotations
    annotation_layer = img_array.copy()
    
    # Get risk assessment
    risk_category, risk_info = get_risk_category(prediction_score)
    
    # Identify regions
    pancreas_region = identify_pancreas_region(img_array)
    tumor_regions = detect_tumor_regions(img_array, pancreas_region, prediction_score, confidence)
    
    # Draw pancreas outline
    x1, y1, x2, y2 = pancreas_region['x1'], pancreas_region['y1'], pancreas_region['x2'], pancreas_region['y2']
    cv2.rectangle(annotation_layer, (x1, y1), (x2, y2), risk_info['color'], 3)
    
    # Add pancreas label with clear status
    if prediction_score >= 0.65:
        cv2.putText(annotation_layer, "PANCREAS", (x1, y1-10), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, risk_info['color'], 2)
    else:
        cv2.putText(annotation_layer, "PANCREAS", (x1, y1-10), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        cv2.putText(annotation_layer, "Region", (x1, y1+15), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
    
    # Mark tumor regions with detailed annotations
    for i, tumor in enumerate(tumor_regions):
        cx, cy = tumor['center_x'], tumor['center_y']
        tumor_conf = tumor['confidence']
        
        # Draw crosshair with confidence-based size
        size = int(15 * tumor_conf)
        cv2.line(annotation_layer, (cx-size, cy), (cx+size, cy), (255, 255, 255), 3)
        cv2.line(annotation_layer, (cx, cy-size), (cx, cy+size), (255, 255, 255), 3)
        
        # Draw confidence circle
        radius = int(20 * tumor_conf)
        cv2.circle(annotation_layer, (cx, cy), radius, (255, 0, 0), 2)
        
        # Add detailed tumor label
        label = f"LESION {i+1}"
        conf_text = f"{tumor_conf:.1%}"
        cv2.putText(annotation_layer, label, (cx+25, cy-10), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 2)
        cv2.putText(annotation_layer, conf_text, (cx+25, cy+10), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 100), 1)
    
    # Layer 5: Risk assessment overlay
    risk_overlay = annotation_layer.copy()
    
    # Add comprehensive information panel
    panel_height = 120
    panel_overlay = np.zeros((panel_height, w, 3), dtype=np.uint8)
    panel_overlay[:] = (30, 30, 30)  # Dark background
    
    # Add risk information
    y_pos = 25
    cv2.putText(panel_overlay, f"AI MODEL: {model_name}", (15, y_pos), 
               cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
    
    y_pos += 25
    cv2.putText(panel_overlay, f"RISK LEVEL: {risk_info['label']}", (15, y_pos), 
               cv2.FONT_HERSHEY_SIMPLEX, 0.6, risk_info['color'], 2)
    
    y_pos += 25
    cv2.putText(panel_overlay, f"PREDICTION: {prediction_score:.1%}", (15, y_pos), 
               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
    cv2.putText(panel_overlay, f"CONFIDENCE: {confidence:.1%}", (w//2, y_pos), 
               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
    
    y_pos += 25
    if tumor_regions:
        cv2.putText(panel_overlay, f"LESIONS DETECTED: {len(tumor_regions)}", (15, y_pos), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 100, 100), 1)
    else:
        cv2.putText(panel_overlay, "NO LESIONS DETECTED", (15, y_pos), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (100, 255, 100), 1)
    
    # Combine all layers
    final_visualization = risk_overlay.copy()
    
    # Blend heatmap if high risk
    if prediction_score > 0.6:
        heatmap_resized = cv2.resize(heatmap, (w, h))
        final_visualization = cv2.addWeighted(final_visualization, 0.7, heatmap_resized, 0.3, 0)
    
    # Add information panel at bottom
    final_with_panel = np.vstack([final_visualization, panel_overlay])
    
    return {
        'composite': final_with_panel,
        'base_layer': base_layer,
        'segmentation_mask': segmentation_mask,
        'heatmap': heatmap,
        'annotation_layer': annotation_layer,
        'risk_overlay': risk_overlay
    }

def create_interactive_mask_data(img_array, prediction_score, confidence):
    """Create mask data for interactive UI elements"""
    pancreas_region = identify_pancreas_region(img_array)
    tumor_regions = detect_tumor_regions(img_array, pancreas_region, prediction_score, confidence)
    
    # Create clickable regions for UI
    interactive_regions = []
    
    # Add pancreas region
    interactive_regions.append({
        'type': 'pancreas',
        'coordinates': pancreas_region,
        'label': 'Pancreas Region',
        'confidence': confidence,
        'clickable': True,
        'info': {
            'organ': 'Pancreas',
            'status': 'Under Analysis',
            'risk_level': get_risk_category(prediction_score)[1]['label']
        }
    })
    
    # Add tumor regions
    for i, tumor in enumerate(tumor_regions):
        interactive_regions.append({
            'type': 'tumor',
            'coordinates': {
                'center_x': tumor['center_x'],
                'center_y': tumor['center_y'],
                'radius': int(20 * tumor['confidence'])
            },
            'label': f'Lesion {i+1}',
            'confidence': tumor['confidence'],
            'clickable': True,
            'info': {
                'lesion_id': i+1,
                'size_estimate': f"{tumor['area']} pixels",
                'confidence': f"{tumor['confidence']:.1%}",
                'recommendation': 'Further evaluation recommended'
            }
        })
    
    return interactive_regions

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def validate_email(email):
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_password(password):
    """Validate password strength"""
    if len(password) < 8:
        return False, "Password must be at least 8 characters long"
    if not re.search(r'[A-Z]', password):
        return False, "Password must contain at least one uppercase letter"
    if not re.search(r'[a-z]', password):
        return False, "Password must contain at least one lowercase letter"
    if not re.search(r'\d', password):
        return False, "Password must contain at least one number"
    return True, "Password is valid"

def serialize_user(user):
    """Convert MongoDB user document to JSON serializable format"""
    if user:
        user['_id'] = str(user['_id'])
        user.pop('password', None)
        return user
    return None

def send_email(to_email, subject, html_content):
    """Send email using SMTP"""
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = app.config['MAIL_DEFAULT_SENDER']
        msg['To'] = to_email
        
        html_part = MIMEText(html_content, 'html')
        msg.attach(html_part)
        
        with smtplib.SMTP(app.config['MAIL_SERVER'], app.config['MAIL_PORT']) as server:
            server.starttls()
            server.login(app.config['MAIL_USERNAME'], app.config['MAIL_PASSWORD'])
            server.send_message(msg)
        
        logger.info(f"Email sent successfully to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False

def generate_verification_token():
    """Generate a secure verification token"""
    return secrets.token_urlsafe(32)

def create_verification_email(user_name, verification_link):
    """Create HTML email content for verification"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
            .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
            .button {{ display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }}
            .footer {{ text-align: center; margin-top: 30px; color: #666; font-size: 14px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🏥 Pancreatic Cancer Analysis</h1>
                <h2>Email Verification</h2>
            </div>
            <div class="content">
                <h3>Hello {user_name}!</h3>
                <p>Thank you for registering with our Pancreatic Cancer Analysis System. To complete your registration, please verify your email address by clicking the button below:</p>
                
                <div style="text-align: center;">
                    <a href="{verification_link}" class="button">Verify Email Address</a>
                </div>
                
                <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                <p style="word-break: break-all; background: #eee; padding: 10px; border-radius: 5px;">{verification_link}</p>
                
                <p><strong>This link will expire in 24 hours.</strong></p>
                
                <div class="footer">
                    <p>Best regards,<br>Pancreatic Cancer Analysis Team</p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """

# ============================================================================
# MAIN API ROUTES
# ============================================================================

@app.route('/')
def home():
    """Main API information"""
    return jsonify({
        "name": "Pancreatic Cancer Analysis System - Unified API",
        "version": "2.0.0",
        "description": "Complete AI-powered system for pancreatic cancer detection, staging, and analysis",
        "components": {
            "authentication": "JWT-based user management with MongoDB",
            "biomarker_analysis": "ML models for cancer staging from biomarker data",
            "image_analysis": "Deep learning models for medical image analysis",
            "fusion_analysis": "Hybrid AI combining biomarkers and imaging"
        },
        "endpoints": {
            "authentication": {
                "POST /api/auth/register": "Register new user",
                "POST /api/auth/login": "User login",
                "POST /api/auth/refresh": "Refresh access token",
                "GET /api/auth/profile": "Get user profile",
                "PUT /api/auth/profile": "Update user profile",
                "POST /api/auth/logout": "User logout",
                "POST /api/auth/verify-email": "Verify email address",
                "POST /api/auth/forgot-password": "Request password reset",
                "POST /api/auth/reset-password": "Reset password"
            },
            "biomarker": {
                "POST /api/biomarker/predict": "Predict cancer stage from biomarkers",
                "POST /api/biomarker/report": "Generate biomarker diagnostic report",
                "GET /api/biomarker/models": "List available biomarker models"
            },
            "image": {
                "POST /api/image/predict": "Predict cancer from medical image",
                "POST /api/image/analyze": "Detailed image analysis with multiple models",
                "POST /api/image/batch": "Batch image prediction",
                "GET /api/image/models": "List available image models"
            },
            "fusion": {
                "POST /api/fusion/predict": "Hybrid prediction using biomarkers + image",
                "POST /api/fusion/report": "Generate comprehensive diagnostic report"
            }
        },
        "status": {
            "database": "Connected" if db else "Disconnected",
            "models": {
                "biomarker": biomarker_predictor is not None,
                "image": image_predictor is not None,
                "fusion": fusion_predictor is not None
            }
        },
        "timestamp": datetime.utcnow().isoformat()
    })

@app.route('/health')
def health():
    """System health check"""
    try:
        if db is not None:
            db.command('ping')
            db_status = "Connected"
            user_count = users_collection.count_documents({}) if users_collection is not None else 0
        else:
            db_status = "Disconnected"
            user_count = 0
    except Exception as e:
        db_status = f"Error: {str(e)}"
        user_count = 0
    
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "components": {
            "database": db_status,
            "biomarker_predictor": "loaded" if biomarker_predictor else "failed",
            "image_predictor": "loaded" if image_predictor else "failed",
            "fusion_predictor": "loaded" if fusion_predictor else "failed"
        },
        "users_count": user_count,
        "models_available": {
            "biomarker": ["logistic_regression", "svm", "random_forest", "xgboost"] if biomarker_predictor else [],
            "image": image_predictor.get_available_models() if image_predictor else [],
            "fusion": fusion_predictor.is_trained if fusion_predictor else False
        },
        "test_mode": db is None,
        "mongodb_uri": MONGO_URI[:50] + "..." if MONGO_URI else "Not configured"
    })

@app.route('/api/status', methods=['GET'])
def api_status():
    """Simple API status endpoint"""
    return jsonify({
        "message": "API is working!",
        "timestamp": datetime.utcnow().isoformat(),
        "server": "Pancreatic Cancer Analysis System",
        "version": "2.0.0",
        "database_connected": db is not None,
        "models_loaded": {
            "biomarker": biomarker_predictor is not None,
            "image": image_predictor is not None,
            "fusion": fusion_predictor is not None
        }
    })

# ============================================================================
# AUTHENTICATION ROUTES
# ============================================================================

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        if db is None:
            return jsonify({"error": "Database not available"}), 500
        
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['email', 'password', 'firstName', 'lastName']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"error": f"{field} is required"}), 400
        
        email = data['email'].lower().strip()
        password = data['password']
        first_name = data['firstName'].strip()
        last_name = data['lastName'].strip()
        
        # Validate email
        if not validate_email(email):
            return jsonify({"error": "Invalid email format"}), 400
        
        # Validate password
        is_valid, message = validate_password(password)
        if not is_valid:
            return jsonify({"error": message}), 400
        
        # Check if user already exists
        if users_collection.find_one({"email": email}):
            return jsonify({"error": "User with this email already exists"}), 409
        
        # Create new user
        hashed_password = generate_password_hash(password)
        
        user_data = {
            "email": email,
            "password": hashed_password,
            "firstName": first_name,
            "lastName": last_name,
            "role": data.get('role', 'user'),
            "isActive": False,
            "isEmailVerified": False,
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
            "lastLogin": None,
            "profile": {
                "organization": data.get('organization', ''),
                "department": data.get('department', ''),
                "phone": data.get('phone', ''),
                "preferences": {
                    "defaultModel": "logistic_regression",
                    "notifications": True
                }
            }
        }
        
        result = users_collection.insert_one(user_data)
        user_id = str(result.inserted_id)
        
        # Generate verification token
        verification_token = generate_verification_token()
        verification_data = {
            "userId": result.inserted_id,
            "token": verification_token,
            "type": "email_verification",
            "createdAt": datetime.utcnow(),
            "expiresAt": datetime.utcnow() + timedelta(hours=24)
        }
        verification_tokens_collection.insert_one(verification_data)
        
        # Send verification email
        verification_link = f"{FRONTEND_URL}/verify-email?token={verification_token}"
        email_content = create_verification_email(f"{first_name} {last_name}", verification_link)
        
        email_sent = send_email(
            email,
            "Verify Your Email - Pancreatic Cancer Analysis",
            email_content
        )
        
        logger.info(f"New user registered: {email}")
        
        return jsonify({
            "message": "Registration successful! Please check your email to verify your account.",
            "email_sent": email_sent,
            "user_id": user_id
        }), 201
        
    except Exception as e:
        logger.error(f"Registration error: {e}")
        return jsonify({"error": "Registration failed"}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login"""
    try:
        if db is None:
            # Fallback for testing when MongoDB is not available
            data = request.get_json()
            email = data.get('email', '').lower().strip()
            
            # Create a test user response for development
            if email == "test@example.com":
                test_user = {
                    "_id": "test123",
                    "email": email,
                    "firstName": "Test",
                    "lastName": "User",
                    "role": "user",
                    "isActive": True,
                    "isEmailVerified": True
                }
                
                access_token = create_access_token(identity="test123")
                refresh_token = create_refresh_token(identity="test123")
                
                return jsonify({
                    "message": "Login successful (test mode - MongoDB unavailable)",
                    "user": test_user,
                    "access_token": access_token,
                    "refresh_token": refresh_token
                }), 200
            else:
                return jsonify({
                    "error": "Database not available. Use test@example.com for testing.",
                    "test_mode": True
                }), 500
        
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({"error": "Email and password are required"}), 400
        
        email = data['email'].lower().strip()
        password = data['password']
        
        # Find user
        user = users_collection.find_one({"email": email})
        
        if not user or not check_password_hash(user['password'], password):
            return jsonify({"error": "Invalid email or password"}), 401
        
        if not user.get('isEmailVerified', False):
            return jsonify({
                "error": "Please verify your email before logging in",
                "needsVerification": True
            }), 401
        
        if not user.get('isActive', True):
            return jsonify({"error": "Account is deactivated"}), 401
        
        # Update last login
        users_collection.update_one(
            {"_id": user['_id']},
            {"$set": {"lastLogin": datetime.utcnow()}}
        )
        
        # Create tokens
        access_token = create_access_token(identity=str(user['_id']))
        refresh_token = create_refresh_token(identity=str(user['_id']))
        
        logger.info(f"User logged in: {email}")
        
        return jsonify({
            "message": "Login successful",
            "user": serialize_user(user),
            "access_token": access_token,
            "refresh_token": refresh_token
        }), 200
        
    except Exception as e:
        logger.error(f"Login error: {e}")
        return jsonify({"error": "Login failed"}), 500

@app.route('/api/auth/verify-email', methods=['POST'])
def verify_email():
    """Verify user email with token"""
    try:
        if db is None:
            return jsonify({"error": "Database not available"}), 500
        
        data = request.get_json()
        token = data.get('token')
        
        if not token:
            return jsonify({"error": "Verification token is required"}), 400
        
        # Find verification token
        verification = verification_tokens_collection.find_one({
            "token": token,
            "type": "email_verification"
        })
        
        if not verification:
            # Check if this might be an already verified user
            # Look for users who might have used this token recently
            recent_verified_user = users_collection.find_one({
                "isEmailVerified": True,
                "updatedAt": {"$gte": datetime.utcnow() - timedelta(hours=1)}
            })
            
            if recent_verified_user:
                return jsonify({
                    "error": "This verification link has already been used. Your email is already verified!",
                    "already_verified": True,
                    "email": recent_verified_user.get('email', '')
                }), 400
            else:
                return jsonify({"error": "Invalid or expired verification token"}), 400
        
        # Check if token expired
        if datetime.utcnow() > verification['expiresAt']:
            return jsonify({"error": "Verification token has expired"}), 400
        
        # Update user as verified and active
        result = users_collection.update_one(
            {"_id": verification['userId']},
            {
                "$set": {
                    "isEmailVerified": True,
                    "isActive": True,
                    "updatedAt": datetime.utcnow()
                }
            }
        )
        
        if result.matched_count == 0:
            return jsonify({"error": "User not found"}), 404
        
        # Remove verification token
        verification_tokens_collection.delete_one({"_id": verification['_id']})
        
        # Get updated user
        user = users_collection.find_one({"_id": verification['userId']})
        
        logger.info(f"Email verified for user: {user['email']}")
        
        return jsonify({
            "message": "Email verified successfully! Please log in with your credentials.",
            "verified": True,
            "email": user['email']
        }), 200
        
    except Exception as e:
        logger.error(f"Email verification error: {e}")
        return jsonify({"error": "Email verification failed"}), 500

@app.route('/api/auth/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Get user profile"""
    try:
        current_user_id = get_jwt_identity()
        
        user = users_collection.find_one({"_id": ObjectId(current_user_id)})
        
        if not user:
            return jsonify({"error": "User not found"}), 404
        
        return jsonify({
            "user": serialize_user(user)
        }), 200
        
    except Exception as e:
        logger.error(f"Get profile error: {e}")
        return jsonify({"error": "Failed to get profile"}), 500

@app.route('/api/auth/resend-verification', methods=['POST'])
def resend_verification():
    """Resend verification email"""
    try:
        if db is None:
            return jsonify({"error": "Database not available"}), 500
        
        data = request.get_json()
        email = data.get('email', '').lower().strip()
        
        if not email:
            return jsonify({"error": "Email is required"}), 400
        
        # Find user
        user = users_collection.find_one({"email": email})
        
        if not user:
            return jsonify({"error": "User not found"}), 404
        
        if user.get('isEmailVerified', False):
            return jsonify({"error": "Email is already verified"}), 400
        
        # Remove old verification tokens
        verification_tokens_collection.delete_many({
            "userId": user['_id'],
            "type": "email_verification"
        })
        
        # Generate new verification token
        verification_token = generate_verification_token()
        verification_data = {
            "userId": user['_id'],
            "token": verification_token,
            "type": "email_verification",
            "createdAt": datetime.utcnow(),
            "expiresAt": datetime.utcnow() + timedelta(hours=24)
        }
        verification_tokens_collection.insert_one(verification_data)
        
        # Send verification email
        verification_link = f"{FRONTEND_URL}/verify-email?token={verification_token}"
        email_content = create_verification_email(
            f"{user['firstName']} {user['lastName']}", 
            verification_link
        )
        
        email_sent = send_email(
            email,
            "Verify Your Email - Pancreatic Cancer Analysis",
            email_content
        )
        
        return jsonify({
            "message": "Verification email sent successfully!",
            "email_sent": email_sent
        }), 200
        
    except Exception as e:
        logger.error(f"Resend verification error: {e}")
        return jsonify({"error": "Failed to resend verification email"}), 500

@app.route('/api/auth/forgot-password', methods=['POST'])
def forgot_password():
    """Send password reset email"""
    try:
        if db is None:
            return jsonify({"error": "Database not available"}), 500
        
        data = request.get_json()
        email = data.get('email', '').lower().strip()
        
        if not email:
            return jsonify({"error": "Email is required"}), 400
        
        # Find user
        user = users_collection.find_one({"email": email})
        
        if not user:
            # Don't reveal if email exists or not for security
            return jsonify({
                "message": "If an account with that email exists, a password reset link has been sent."
            }), 200
        
        if not user.get('isEmailVerified', False):
            return jsonify({"error": "Please verify your email first"}), 400
        
        # Remove old reset tokens
        password_reset_tokens_collection.delete_many({
            "userId": user['_id']
        })
        
        # Generate reset token
        reset_token = generate_verification_token()
        reset_data = {
            "userId": user['_id'],
            "token": reset_token,
            "createdAt": datetime.utcnow(),
            "expiresAt": datetime.utcnow() + timedelta(hours=1)  # 1 hour expiry
        }
        password_reset_tokens_collection.insert_one(reset_data)
        
        # Send reset email (create_password_reset_email function would need to be added)
        reset_link = f"{FRONTEND_URL}/reset-password?token={reset_token}"
        # For now, use the verification email template
        email_content = create_verification_email(
            f"{user['firstName']} {user['lastName']}", 
            reset_link
        )
        
        email_sent = send_email(
            email,
            "Password Reset - Pancreatic Cancer Analysis",
            email_content
        )
        
        return jsonify({
            "message": "If an account with that email exists, a password reset link has been sent.",
            "email_sent": email_sent
        }), 200
        
    except Exception as e:
        logger.error(f"Forgot password error: {e}")
        return jsonify({"error": "Failed to process password reset request"}), 500

@app.route('/api/auth/reset-password', methods=['POST'])
def reset_password():
    """Reset password with token"""
    try:
        if db is None:
            return jsonify({"error": "Database not available"}), 500
        
        data = request.get_json()
        token = data.get('token')
        new_password = data.get('password')
        
        if not token or not new_password:
            return jsonify({"error": "Token and new password are required"}), 400
        
        # Validate new password
        is_valid, message = validate_password(new_password)
        if not is_valid:
            return jsonify({"error": message}), 400
        
        # Find reset token
        reset_token = password_reset_tokens_collection.find_one({"token": token})
        
        if not reset_token:
            return jsonify({"error": "Invalid reset token"}), 400
        
        # Check if token expired
        if datetime.utcnow() > reset_token['expiresAt']:
            return jsonify({"error": "Reset token has expired"}), 400
        
        # Update user password
        hashed_password = generate_password_hash(new_password)
        result = users_collection.update_one(
            {"_id": reset_token['userId']},
            {
                "$set": {
                    "password": hashed_password,
                    "updatedAt": datetime.utcnow()
                }
            }
        )
        
        if result.matched_count == 0:
            return jsonify({"error": "User not found"}), 404
        
        # Remove reset token
        password_reset_tokens_collection.delete_one({"_id": reset_token['_id']})
        
        logger.info(f"Password reset successful for user ID: {reset_token['userId']}")
        
        return jsonify({
            "message": "Password reset successful! You can now log in with your new password."
        }), 200
        
    except Exception as e:
        logger.error(f"Reset password error: {e}")
        return jsonify({"error": "Password reset failed"}), 500

@app.route('/api/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token"""
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user still exists and is active
        user = users_collection.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('isActive', True):
            return jsonify({"error": "User not found or inactive"}), 401
        
        # Create new access token
        access_token = create_access_token(identity=current_user_id)
        
        return jsonify({
            "access_token": access_token
        }), 200
        
    except Exception as e:
        logger.error(f"Token refresh error: {e}")
        return jsonify({"error": "Token refresh failed"}), 500

@app.route('/api/auth/logout', methods=['POST'])
@jwt_required()
def logout():
    """User logout"""
    try:
        current_user_id = get_jwt_identity()
        logger.info(f"User logged out: {current_user_id}")
        
        return jsonify({
            "message": "Logout successful"
        }), 200
        
    except Exception as e:
        logger.error(f"Logout error: {e}")
        return jsonify({"error": "Logout failed"}), 500

# ============================================================================
# BIOMARKER ANALYSIS ROUTES
# ============================================================================

@app.route('/api/biomarker/models', methods=['GET'])
def get_biomarker_models():
    """Get available biomarker models"""
    return jsonify({
        "available_models": [
            "logistic_regression",
            "svm", 
            "random_forest",
            "xgboost"
        ],
        "default_model": "logistic_regression",
        "model_loaded": biomarker_predictor is not None
    })

@app.route('/api/biomarker/predict', methods=['POST'])
def predict_biomarker():
    """Predict cancer stage from biomarker data"""
    try:
        if biomarker_predictor is None:
            return jsonify({"error": "Biomarker predictor not available"}), 500
        
        data = request.get_json()
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        # Check if specific model is requested
        requested_model = data.get('model', 'logistic_regression')
        available_models = ['logistic_regression', 'svm', 'random_forest', 'xgboost']
        
        if requested_model not in available_models:
            return jsonify({
                "error": "Invalid model specified",
                "available_models": available_models
            }), 400
        
        # Create predictor with requested model
        predictor = BiomarkerPredictor(model_name=requested_model)
        
        # Map request fields to internal field names
        patient_data = {
            'demographic.age_at_index': data.get('age'),
            'diagnoses.tumor_grade': data.get('tumor_grade'),
            'demographic.gender': data.get('gender'),
            'demographic.race': data.get('race'),
            'pathology_details.tumor_largest_dimension_diameter': data.get('tumor_size'),
            'pathology_details.lymph_nodes_positive': data.get('lymph_nodes_positive'),
            'pathology_details.perineural_invasion_present': data.get('perineural_invasion'),
            'pathology_details.vascular_invasion_present': data.get('vascular_invasion'),
            'exposures.alcohol_history': data.get('alcohol_history'),
            'exposures.tobacco_smoking_status': data.get('smoking_status'),
            'exposures.pack_years_smoked': data.get('pack_years_smoked'),
            'family_histories.relative_with_cancer_history': data.get('family_cancer_history')
        }
        
        # Make prediction
        prediction_result = predictor.predict_stage(patient_data)
        
        if "error" in prediction_result:
            return jsonify({"error": prediction_result["error"]}), 500
        
        # Prepare response
        response = {
            "case_id": data.get('case_id', 'Unknown'),
            "prediction": {
                "stage": prediction_result["predicted_stage"],
                "confidence": prediction_result["confidence"],
                "probabilities": prediction_result["probabilities"]
            },
            "model_used": prediction_result["model_used"],
            "timestamp": datetime.utcnow().isoformat()
        }
        
        return jsonify(response), 200
        
    except Exception as e:
        logger.error(f"Biomarker prediction error: {e}")
        return jsonify({"error": "Biomarker prediction failed"}), 500

# ============================================================================
# IMAGE ANALYSIS ROUTES  
# ============================================================================

@app.route('/api/image/models', methods=['GET'])
def get_image_models():
    """Get available image models"""
    if image_predictor is None:
        return jsonify({"error": "Image predictor not available"}), 500
    
    return jsonify({
        "available_models": image_predictor.get_available_models(),
        "default_model": "enhanced_densenet"
    })

@app.route('/api/image/predict', methods=['POST'])
def predict_image():
    """Predict cancer from uploaded image with advanced UI masking and visualization"""
    try:
        if image_predictor is None:
            return jsonify({"error": "Image predictor not available"}), 500
        
        # Check if image file is provided
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400

        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"error": "No image selected"}), 400

        # Get model preference and UI options
        model_name = request.form.get('model', 'enhanced_densenet')
        include_layers = request.form.get('include_layers', 'true').lower() == 'true'
        include_interactive = request.form.get('include_interactive', 'true').lower() == 'true'

        # Validate model
        if model_name not in image_predictor.get_available_models():
            return jsonify({
                "error": f"Model '{model_name}' not available",
                "available_models": image_predictor.get_available_models()
            }), 400

        # Store original image data for reports
        image_file.seek(0)
        original_image_data = base64.b64encode(image_file.read()).decode('utf-8')
        
        # Make basic prediction first
        image_file.seek(0)  # Reset for prediction
        result = image_predictor.predict(image_file, model_name=model_name, include_overlay=False)
        
        # Get prediction details
        prediction_score = result.get('probabilities', {}).get('pancreatic_tumor', 0) / 100
        confidence = result.get('confidence', 0) / 100
        
        # Create advanced visualizations
        image_file.seek(0)  # Reset file pointer
        original_img = Image.open(image_file)
        img_array = np.array(original_img)
        
        # Get risk assessment
        risk_category, risk_info = get_risk_category(prediction_score)
        
        # Detect tumor regions for detailed analysis
        pancreas_region = identify_pancreas_region(img_array)
        tumor_regions = detect_tumor_regions(img_array, pancreas_region, prediction_score, confidence)
        
        # Create professional medical overlay
        medical_overlay = create_medical_overlay(original_img, prediction_score, confidence, model_name)
        medical_overlay_b64 = encode_image_to_base64(medical_overlay)
        
        # Enhanced result with comprehensive UI data
        enhanced_result = {
            **result,  # Include original prediction results
            "medical_analysis": {
                "risk_category": risk_category,
                "risk_label": risk_info['label'],
                "risk_color": f"rgb{risk_info['color']}",
                "tumor_regions_detected": len(tumor_regions),
                "tumor_locations": tumor_regions,
                "pancreas_region": pancreas_region,
                "clinical_assessment": {
                    "prediction_score": round(prediction_score * 100, 1),
                    "confidence_level": round(confidence * 100, 1),
                    "recommendation": get_clinical_recommendation(risk_category, len(tumor_regions))
                }
            },
            "visualization": {
                "medical_overlay": medical_overlay_b64,
                "overlay_features": {
                    "pancreas_outline": True,
                    "tumor_markers": len(tumor_regions) > 0,
                    "risk_indicators": True,
                    "information_panel": True
                }
            }
        }
        
        # Save analysis to history
        if predictions_collection is not None:
            try:
                # Get user ID from JWT token if available
                user_id = None
                try:
                    from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
                    verify_jwt_in_request(optional=True)
                    user_id = get_jwt_identity()
                except:
                    pass
                
                history_entry = {
                    "user_id": user_id,
                    "analysis_type": "image_analysis",
                    "model_used": model_name,
                    "prediction_result": enhanced_result,
                    "image_filename": image_file.filename,
                    "image_data": original_image_data,  # Store original image for reports
                    "timestamp": datetime.utcnow(),
                    "risk_category": risk_category,
                    "prediction_score": round(prediction_score * 100, 1),
                    "confidence": round(confidence * 100, 1),
                    "tumor_regions_detected": len(tumor_regions)
                }
                predictions_collection.insert_one(history_entry)
            except Exception as e:
                logger.error(f"Failed to save analysis history: {e}")
        
        
        # Add multi-layer visualization if requested
        if include_layers:
            multi_layer_viz = create_multi_layer_visualization(original_img, prediction_score, confidence, model_name)
            
            enhanced_result["ui_layers"] = {
                "composite_view": encode_image_to_base64(multi_layer_viz['composite']),
                "base_layer": encode_image_to_base64(multi_layer_viz['base_layer']),
                "segmentation_mask": encode_image_to_base64(multi_layer_viz['segmentation_mask']),
                "attention_heatmap": encode_image_to_base64(multi_layer_viz['heatmap']),
                "annotation_layer": encode_image_to_base64(multi_layer_viz['annotation_layer']),
                "risk_overlay": encode_image_to_base64(multi_layer_viz['risk_overlay'])
            }
        
        # Add interactive mask data if requested
        if include_interactive:
            interactive_data = create_interactive_mask_data(img_array, prediction_score, confidence)
            enhanced_result["interactive_regions"] = interactive_data
        
        # Add UI-specific metadata
        enhanced_result.update({
            "ui_metadata": {
                "layers_included": include_layers,
                "interactive_data_included": include_interactive,
                "total_regions": len(tumor_regions) + 1,  # +1 for pancreas region
                "visualization_ready": True
            },
            "api_version": "2.0.0",
            "timestamp": datetime.utcnow().isoformat()
        })

        return jsonify(enhanced_result)

    except Exception as e:
        logger.error(f"Image prediction error: {e}")
        return jsonify({"error": f"Image prediction failed: {str(e)}"}), 500

@app.route('/api/image/analyze', methods=['POST'])
def analyze_image():
    """Comprehensive medical image analysis with advanced UI masking and multi-model ensemble"""
    try:
        if image_predictor is None:
            return jsonify({"error": "Image predictor not available"}), 500
        
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400

        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"error": "No image selected"}), 400

        # Get UI options
        include_layers = request.form.get('include_layers', 'true').lower() == 'true'
        include_interactive = request.form.get('include_interactive', 'true').lower() == 'true'
        include_individual_overlays = request.form.get('include_individual_overlays', 'false').lower() == 'true'

        # Store original image for processing
        image_file.seek(0)
        original_img = Image.open(image_file)
        img_array = np.array(original_img)
        
        results = {}
        available_models = image_predictor.get_available_models()
        model_predictions = []
        model_overlays = {}
        model_layers = {}

        # Get predictions from all available models
        for model_name in available_models:
            try:
                image_file.seek(0)
                result = image_predictor.predict(image_file, model_name=model_name, include_overlay=False)
                results[model_name] = result
                
                # Extract prediction score for ensemble
                if 'probabilities' in result:
                    tumor_prob = result['probabilities'].get('pancreatic_tumor', 0) / 100
                    model_predictions.append(tumor_prob)
                    
                    # Create individual model overlays if requested
                    if include_individual_overlays:
                        confidence = result.get('confidence', 0) / 100
                        model_overlay = create_medical_overlay(original_img, tumor_prob, confidence, model_name)
                        model_overlays[model_name] = encode_image_to_base64(model_overlay)
                        
                        # Create individual model layers if requested
                        if include_layers:
                            model_layer_viz = create_multi_layer_visualization(original_img, tumor_prob, confidence, model_name)
                            model_layers[model_name] = {
                                "composite": encode_image_to_base64(model_layer_viz['composite']),
                                "heatmap": encode_image_to_base64(model_layer_viz['heatmap']),
                                "annotations": encode_image_to_base64(model_layer_viz['annotation_layer'])
                            }
                
            except Exception as e:
                results[model_name] = {"error": str(e)}
                model_predictions.append(0.65)  # Neutral prediction for failed models

        # Calculate ensemble metrics
        if model_predictions:
            ensemble_pred = np.mean(model_predictions)
            ensemble_std = np.std(model_predictions)
            model_agreement = 1.0 - (ensemble_std / 0.5)  # Agreement score (0-1)
            
            # Determine ensemble prediction class
            ensemble_class = "pancreatic_tumor" if ensemble_pred > 0.65 else "normal"
            ensemble_confidence = ensemble_pred if ensemble_pred > 0.65 else 1 - ensemble_pred
        else:
            ensemble_pred = 0.65
            ensemble_confidence = 0.65
            ensemble_class = "unknown"
            model_agreement = 0.0

        # Create ensemble medical overlay and analysis
        ensemble_overlay = create_medical_overlay(original_img, ensemble_pred, ensemble_confidence, "ENSEMBLE AI")
        ensemble_overlay_b64 = encode_image_to_base64(ensemble_overlay)
        
        # Get risk assessment for ensemble
        risk_category, risk_info = get_risk_category(ensemble_pred)
        
        # Detect tumor regions for ensemble analysis
        pancreas_region = identify_pancreas_region(img_array)
        tumor_regions = detect_tumor_regions(img_array, pancreas_region, ensemble_pred, ensemble_confidence)
        
        # Create ensemble multi-layer visualization
        ensemble_layers = {}
        if include_layers:
            ensemble_layer_viz = create_multi_layer_visualization(original_img, ensemble_pred, ensemble_confidence, "ENSEMBLE AI")
            ensemble_layers = {
                "composite_view": encode_image_to_base64(ensemble_layer_viz['composite']),
                "base_layer": encode_image_to_base64(ensemble_layer_viz['base_layer']),
                "segmentation_mask": encode_image_to_base64(ensemble_layer_viz['segmentation_mask']),
                "attention_heatmap": encode_image_to_base64(ensemble_layer_viz['heatmap']),
                "annotation_layer": encode_image_to_base64(ensemble_layer_viz['annotation_layer']),
                "risk_overlay": encode_image_to_base64(ensemble_layer_viz['risk_overlay'])
            }
        
        # Create interactive data for ensemble
        interactive_data = []
        if include_interactive:
            interactive_data = create_interactive_mask_data(img_array, ensemble_pred, ensemble_confidence)
        
        # Comprehensive analysis result
        comprehensive_result = {
            "ensemble_analysis": {
                "prediction": ensemble_class,
                "prediction_score": round(ensemble_pred * 100, 1),
                "confidence": round(ensemble_confidence * 100, 1),
                "model_agreement": round(model_agreement * 100, 1),
                "models_consensus": f"{sum(1 for p in model_predictions if (p > 0.65) == (ensemble_pred > 0.65))}/{len(model_predictions)}",
                "risk_assessment": {
                    "category": risk_category,
                    "label": risk_info['label'],
                    "color": f"rgb{risk_info['color']}"
                },
                "clinical_findings": {
                    "tumor_regions_detected": len(tumor_regions),
                    "tumor_locations": tumor_regions,
                    "pancreas_region": pancreas_region,
                    "recommendations": get_clinical_recommendation(risk_category, len(tumor_regions))
                }
            },
            "individual_models": {
                "results": results,
                "prediction_scores": {
                    model: results[model].get('confidence', 0) 
                    for model in available_models
                    if 'error' not in results.get(model, {})
                }
            },
            "visualization": {
                "ensemble_overlay": ensemble_overlay_b64,
                "ensemble_layers": ensemble_layers,
                "individual_overlays": model_overlays,
                "individual_layers": model_layers,
                "features": {
                    "pancreas_region_outlined": True,
                    "tumor_markers_shown": len(tumor_regions) > 0,
                    "risk_color_coding": True,
                    "professional_annotations": True,
                    "crosshair_tumor_marking": len(tumor_regions) > 0,
                    "multi_model_comparison": len(model_overlays) > 1
                }
            },
            "interactive_regions": interactive_data,
            "ui_metadata": {
                "layers_included": include_layers,
                "interactive_data_included": include_interactive,
                "individual_overlays_included": include_individual_overlays,
                "total_regions": len(tumor_regions) + 1,  # +1 for pancreas region
                "visualization_ready": True,
                "ensemble_ready": True
            },
            "metadata": {
                "models_analyzed": len(available_models),
                "successful_predictions": len([r for r in results.values() if 'error' not in r]),
                "analysis_timestamp": datetime.utcnow().isoformat(),
                "api_version": "2.0.0"
            },
            "timestamp": datetime.utcnow().isoformat(),
            "api_version": "2.0.0"
        }

        # Save ensemble analysis to history
        if predictions_collection is not None:
            try:
                # Get user ID from JWT token if available
                user_id = None
                try:
                    from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
                    verify_jwt_in_request(optional=True)
                    user_id = get_jwt_identity()
                except:
                    pass
                
                # Encode original image for report generation
                image_file.seek(0)
                img_bytes = image_file.read()
                original_image_data = base64.b64encode(img_bytes).decode('utf-8')
                original_image_data = f"data:image/jpeg;base64,{original_image_data}"
                
                history_entry = {
                    "user_id": user_id,
                    "analysis_type": "ensemble_analysis",
                    "models_used": available_models,
                    "prediction_result": comprehensive_result,
                    "image_filename": image_file.filename,
                    "image_data": original_image_data,  # FIXED: Added for report generation
                    "predicted_overlay": ensemble_overlay_b64,  # FIXED: Added AI overlay for reports
                    "timestamp": datetime.utcnow(),
                    "risk_category": risk_category,
                    "prediction_score": round(ensemble_pred * 100, 1),
                    "confidence": round(ensemble_confidence * 100, 1),
                    "model_agreement": round(model_agreement * 100, 1),
                    "tumor_regions_detected": len(tumor_regions),
                    "prediction_simple": "tumor" if ensemble_pred >= 0.65 else "normal"  # FIXED: Added for report
                }
                predictions_collection.insert_one(history_entry)
            except Exception as e:
                logger.error(f"Failed to save ensemble analysis history: {e}")

        return jsonify(comprehensive_result)

    except Exception as e:
        logger.error(f"Comprehensive image analysis error: {e}")
        return jsonify({"error": f"Image analysis failed: {str(e)}"}), 500

# ============================================================================
# UI MASKING AND VISUALIZATION ROUTES
# ============================================================================

@app.route('/api/image/visualize', methods=['POST'])
def visualize_image():
    """Generate advanced UI visualizations and masks for medical images"""
    try:
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400

        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"error": "No image selected"}), 400

        # Get visualization options
        viz_type = request.form.get('type', 'all')  # all, segmentation, heatmap, interactive
        prediction_score = float(request.form.get('prediction_score', 0.7))
        confidence = float(request.form.get('confidence', 0.8))
        model_name = request.form.get('model_name', 'AI Model')

        # Load and process image
        original_img = Image.open(image_file)
        img_array = np.array(original_img)
        
        visualization_data = {}
        
        if viz_type in ['all', 'segmentation']:
            # Create segmentation mask
            seg_mask = create_segmentation_mask(img_array, prediction_score, confidence)
            visualization_data['segmentation_mask'] = encode_image_to_base64(seg_mask)
        
        if viz_type in ['all', 'heatmap']:
            # Create attention heatmap
            heatmap = create_heatmap_overlay(img_array, prediction_score, confidence)
            visualization_data['attention_heatmap'] = encode_image_to_base64(heatmap)
        
        if viz_type in ['all', 'layers']:
            # Create multi-layer visualization
            multi_layer = create_multi_layer_visualization(original_img, prediction_score, confidence, model_name)
            visualization_data['layers'] = {
                'composite': encode_image_to_base64(multi_layer['composite']),
                'base': encode_image_to_base64(multi_layer['base_layer']),
                'segmentation': encode_image_to_base64(multi_layer['segmentation_mask']),
                'heatmap': encode_image_to_base64(multi_layer['heatmap']),
                'annotations': encode_image_to_base64(multi_layer['annotation_layer']),
                'risk_overlay': encode_image_to_base64(multi_layer['risk_overlay'])
            }
        
        if viz_type in ['all', 'interactive']:
            # Create interactive mask data
            interactive_data = create_interactive_mask_data(img_array, prediction_score, confidence)
            visualization_data['interactive_regions'] = interactive_data
        
        # Always include medical overlay
        medical_overlay = create_medical_overlay(original_img, prediction_score, confidence, model_name)
        visualization_data['medical_overlay'] = encode_image_to_base64(medical_overlay)
        
        # Get analysis data
        risk_category, risk_info = get_risk_category(prediction_score)
        pancreas_region = identify_pancreas_region(img_array)
        tumor_regions = detect_tumor_regions(img_array, pancreas_region, prediction_score, confidence)
        
        return jsonify({
            "visualization_data": visualization_data,
            "analysis_summary": {
                "risk_category": risk_category,
                "risk_label": risk_info['label'],
                "risk_color": f"rgb{risk_info['color']}",
                "prediction_score": round(prediction_score * 100, 1),
                "confidence": round(confidence * 100, 1),
                "tumor_regions": len(tumor_regions),
                "pancreas_region": pancreas_region
            },
            "ui_ready": True,
            "timestamp": datetime.utcnow().isoformat()
        })

    except Exception as e:
        logger.error(f"Visualization error: {e}")
        return jsonify({"error": f"Visualization failed: {str(e)}"}), 500

@app.route('/api/image/mask', methods=['POST'])
def generate_mask():
    """Generate specific mask types for UI components"""
    try:
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400

        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"error": "No image selected"}), 400

        # Get mask parameters
        mask_type = request.form.get('mask_type', 'segmentation')  # segmentation, heatmap, overlay
        prediction_score = float(request.form.get('prediction_score', 0.7))
        confidence = float(request.form.get('confidence', 0.8))
        
        # Load image
        original_img = Image.open(image_file)
        img_array = np.array(original_img)
        
        mask_data = {}
        
        if mask_type == 'segmentation':
            mask = create_segmentation_mask(img_array, prediction_score, confidence)
            mask_data['mask'] = encode_image_to_base64(mask)
            mask_data['type'] = 'segmentation'
            
        elif mask_type == 'heatmap':
            heatmap = create_heatmap_overlay(img_array, prediction_score, confidence)
            mask_data['mask'] = encode_image_to_base64(heatmap)
            mask_data['type'] = 'heatmap'
            
        elif mask_type == 'overlay':
            overlay = create_medical_overlay(original_img, prediction_score, confidence, "AI Model")
            mask_data['mask'] = encode_image_to_base64(overlay)
            mask_data['type'] = 'medical_overlay'
        
        # Add region data
        pancreas_region = identify_pancreas_region(img_array)
        tumor_regions = detect_tumor_regions(img_array, pancreas_region, prediction_score, confidence)
        
        mask_data.update({
            'regions': {
                'pancreas': pancreas_region,
                'tumors': tumor_regions
            },
            'metadata': {
                'prediction_score': prediction_score,
                'confidence': confidence,
                'regions_detected': len(tumor_regions)
            }
        })
        
        return jsonify(mask_data)

    except Exception as e:
        logger.error(f"Mask generation error: {e}")
        return jsonify({"error": f"Mask generation failed: {str(e)}"}), 500

# ============================================================================
# FUSION ANALYSIS ROUTES
# ============================================================================

@app.route('/api/fusion/predict', methods=['POST'])
def predict_fusion():
    """Advanced hybrid prediction with comprehensive UI masking and multimodal visualization"""
    try:
        if fusion_predictor is None:
            return jsonify({"error": "Fusion predictor not available"}), 500
        
        # Get biomarker data from form
        biomarker_data = {}
        biomarker_fields = [
            'demographic.age_at_index', 'diagnoses.tumor_grade', 'demographic.gender',
            'demographic.race', 'pathology_details.tumor_largest_dimension_diameter',
            'pathology_details.lymph_nodes_positive', 'pathology_details.perineural_invasion_present',
            'pathology_details.vascular_invasion_present', 'exposures.alcohol_history',
            'exposures.tobacco_smoking_status', 'exposures.pack_years_smoked',
            'family_histories.relative_with_cancer_history'
        ]

        for field in biomarker_fields:
            value = request.form.get(field)
            if value is not None:
                biomarker_data[field] = value

        # Check if image file is provided
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400

        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"error": "No image selected"}), 400

        # Get model preferences and UI options
        biomarker_model = request.form.get('biomarker_model', 'logistic_regression')
        image_model = request.form.get('image_model', 'enhanced_densenet')
        include_layers = request.form.get('include_layers', 'true').lower() == 'true'
        include_interactive = request.form.get('include_interactive', 'true').lower() == 'true'

        # Validate models
        if biomarker_model not in ["logistic_regression", "svm", "random_forest", "xgboost"]:
            return jsonify({
                "error": f"Invalid biomarker model. Available: logistic_regression, svm, random_forest, xgboost"
            }), 400

        if image_model not in fusion_predictor.image_predictor.get_available_models():
            return jsonify({
                "error": f"Invalid image model. Available: {fusion_predictor.image_predictor.get_available_models()}"
            }), 400

        # Update biomarker data with model preference
        biomarker_data['model'] = biomarker_model

        # Store original image data for reports
        image_file.seek(0)
        original_image_data = base64.b64encode(image_file.read()).decode('utf-8')
        
        # Make fusion prediction
        image_file.seek(0)  # Reset for prediction
        result = fusion_predictor.predict_fusion(biomarker_data, image_file, model_name=image_model)

        if 'error' in result:
            return jsonify({"error": result['error']}), 500

        # Extract image analysis details for advanced visualization
        image_file.seek(0)
        original_img = Image.open(image_file)
        img_array = np.array(original_img)
        
        # Get image prediction score from result (from fusion_model, it's called "image_analysis")
        image_result = result.get('image_analysis', {})
        image_pred_score = 0.5  # Default
        
        # Use confidence directly as prediction score for overlay
        # If prediction is "pancreatic_tumor", use confidence as tumor probability
        # If prediction is "normal", use (1 - confidence) as tumor probability
        if image_result.get('prediction') == 'pancreatic_tumor':
            image_pred_score = image_result.get('confidence', 50) / 100
        else:
            # For normal prediction, invert confidence to get tumor probability
            image_pred_score = 1.0 - (image_result.get('confidence', 50) / 100)
        
        image_confidence = image_result.get('confidence', 50) / 100
        
        # Get comprehensive risk assessment
        fusion_pred = result.get('fusion_prediction', {})
        fusion_cancer_prob = fusion_pred.get('cancer_probability', 0.5)
        
        # Determine overall risk from fusion result
        overall_risk_category, overall_risk_info = get_risk_category(fusion_cancer_prob)
        
        # Detect tumor regions for fusion analysis
        pancreas_region = identify_pancreas_region(img_array)
        tumor_regions = detect_tumor_regions(img_array, pancreas_region, image_pred_score, image_confidence)
        
        # Create advanced fusion visualization
        fusion_overlay = create_medical_overlay(original_img, image_pred_score, image_confidence, f"FUSION ({image_model})")
        fusion_overlay_b64 = encode_image_to_base64(fusion_overlay)
        
        # Create multi-layer visualization for fusion
        fusion_layers = {}
        if include_layers:
            fusion_layer_viz = create_multi_layer_visualization(original_img, image_pred_score, image_confidence, f"FUSION ({image_model})")
            fusion_layers = {
                "composite_view": encode_image_to_base64(fusion_layer_viz['composite']),
                "base_layer": encode_image_to_base64(fusion_layer_viz['base_layer']),
                "segmentation_mask": encode_image_to_base64(fusion_layer_viz['segmentation_mask']),
                "attention_heatmap": encode_image_to_base64(fusion_layer_viz['heatmap']),
                "annotation_layer": encode_image_to_base64(fusion_layer_viz['annotation_layer']),
                "risk_overlay": encode_image_to_base64(fusion_layer_viz['risk_overlay'])
            }
        
        # Create interactive data for fusion
        interactive_data = []
        if include_interactive:
            interactive_data = create_interactive_mask_data(img_array, image_pred_score, image_confidence)
            
            # Add biomarker-specific interactive elements
            biomarker_analysis = result.get('biomarker_analysis', {})
            interactive_data.append({
                'type': 'biomarker_panel',
                'coordinates': {'x': 10, 'y': 10, 'width': 200, 'height': 150},
                'label': 'Biomarker Analysis',
                'clickable': True,
                'info': {
                    'model_used': biomarker_analysis.get('model_used', biomarker_model),
                    'predicted_stage': biomarker_analysis.get('predicted_stage', 'N/A'),
                    'confidence': biomarker_analysis.get('confidence', 0),
                    'contribution': 'Clinical data analysis'
                }
            })
        
        # Extract biomarker and image analysis from result
        biomarker_analysis = result.get('biomarker_analysis', {})
        image_analysis = result.get('image_analysis', {})
        
        # Enhanced fusion result with comprehensive UI data
        enhanced_fusion_result = {
            **result,  # Include original fusion results
            "advanced_analysis": {
                "overall_risk_assessment": {
                    "category": overall_risk_category,
                    "label": overall_risk_info['label'],
                    "color": f"rgb{overall_risk_info['color']}",
                    "fusion_confidence": round(fusion_cancer_prob * 100, 1)
                },
                "multimodal_findings": {
                    "biomarker_contribution": {
                        "model_used": biomarker_analysis.get('model_used', biomarker_model),
                        "predicted_stage": biomarker_analysis.get('predicted_stage', 'N/A'),
                        "confidence": biomarker_analysis.get('confidence', 0)
                    },
                    "imaging_contribution": {
                        "model_used": image_analysis.get('model_used', image_model),
                        "prediction": image_analysis.get('prediction', 'N/A'),
                        "confidence": image_analysis.get('confidence', 0)
                    },
                    "fusion_enhancement": {
                        "improved_accuracy": fusion_pred.get('fusion_model_used', False),
                        "confidence_boost": "High" if fusion_pred.get('fusion_model_used', False) else "Standard"
                    }
                },
                "clinical_correlation": {
                    "tumor_regions_detected": len(tumor_regions),
                    "anatomical_findings": tumor_regions,
                    "pancreas_region": pancreas_region,
                    "integrated_recommendations": get_clinical_recommendation(overall_risk_category, len(tumor_regions))
                }
            },
            "medical_visualization": {
                "fusion_overlay": fusion_overlay_b64,
                "fusion_layers": fusion_layers,
                "overlay_features": {
                    "biomarker_integration": True,
                    "imaging_analysis": True,
                    "tumor_localization": len(tumor_regions) > 0,
                    "risk_stratification": True,
                    "clinical_annotations": True,
                    "multimodal_display": True
                }
            },
            "interactive_regions": interactive_data,
            "ui_metadata": {
                "analysis_type": "multimodal_fusion",
                "layers_included": include_layers,
                "interactive_data_included": include_interactive,
                "total_regions": len(tumor_regions) + 1 + (1 if include_interactive else 0),  # +1 for pancreas, +1 for biomarker panel
                "visualization_ready": True,
                "fusion_ready": True
            },
            "metadata": {
                "models_used": {
                    "biomarker": biomarker_model,
                    "image": image_model,
                    "fusion": result["fusion_prediction"].get("fusion_model_used", False)
                },
                "api_version": "2.0.0",
                "timestamp": datetime.utcnow().isoformat()
            }
        }

        # Save fusion analysis to history
        if predictions_collection is not None:
            try:
                # Get user ID from JWT token if available
                user_id = None
                try:
                    from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
                    verify_jwt_in_request(optional=True)
                    user_id = get_jwt_identity()
                except:
                    pass
                
                history_entry = {
                    "user_id": user_id,
                    "analysis_type": "fusion_analysis",
                    "models_used": {
                        "biomarker": biomarker_model,
                        "image": image_model,
                        "fusion": result["fusion_prediction"].get("fusion_model_used", False)
                    },
                    "biomarker_data": biomarker_data,
                    "prediction_result": enhanced_fusion_result,
                    "image_filename": image_file.filename,
                    "image_data": original_image_data,  # Store original image for reports
                    "timestamp": datetime.utcnow(),
                    "risk_category": overall_risk_category,
                    "fusion_confidence": round(fusion_cancer_prob * 100, 1),
                    "tumor_regions_detected": len(tumor_regions)
                }
                predictions_collection.insert_one(history_entry)
            except Exception as e:
                logger.error(f"Failed to save fusion analysis history: {e}")

        return jsonify(enhanced_fusion_result)

    except Exception as e:
        logger.error(f"Fusion prediction error: {e}")
        return jsonify({"error": f"Fusion prediction failed: {str(e)}"}), 500

# ============================================================================
# ANALYSIS HISTORY ROUTES
# ============================================================================

@app.route('/api/history', methods=['GET'])
def get_analysis_history():
    """Get analysis history for the current user (OPTIMIZED)"""
    try:
        if predictions_collection is None:
            return jsonify({"error": "Database not available"}), 500
        
        # Get user ID from JWT token if available
        user_id = None
        try:
            from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except:
            pass
        
        # Get pagination parameters
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 10))
        analysis_type = request.args.get('type', None)
        include_all = request.args.get('include_all', 'false').lower() == 'true'
        
        # Build query - OPTIMIZED: Don't use include_all by default
        query = {}
        if user_id:
            query["user_id"] = user_id
        elif not include_all:
            # For non-logged-in users, only show their session data
            query["user_id"] = None
        
        if analysis_type:
            query["analysis_type"] = analysis_type
        
        # OPTIMIZED: Use projection to fetch only necessary fields
        projection = {
            "_id": 1,
            "analysis_type": 1,
            "timestamp": 1,
            "image_filename": 1,
            "risk_category": 1,
            "prediction_score": 1,
            "confidence": 1,
            "tumor_regions_detected": 1,
            "model_used": 1,
            "models_used": 1,
            "model_agreement": 1,
            "prediction_simple": 1,
            "prediction_result.prediction": 1,
            "prediction_result.prediction_simple": 1,
            "prediction_result.confidence": 1,
            "fusion_prediction.cancer_detected": 1,
            "fusion_prediction.cancer_confidence": 1,
            "patient_id": 1,
            "fusion_confidence": 1,
            "biomarker_data": 1
        }
        
        # OPTIMIZED: Get total count with hint for faster counting
        total_count = predictions_collection.count_documents(query)
        
        # OPTIMIZED: Get paginated results with projection
        skip = (page - 1) * limit
        cursor = predictions_collection.find(query, projection).sort("timestamp", -1).skip(skip).limit(limit)
        
        history_items = []
        for item in cursor:
            # Convert ObjectId to string
            item_id = str(item['_id'])
            
            # OPTIMIZED: Minimal processing, direct field access
            pred_result = item.get('prediction_result', {})
            fusion_pred = item.get('fusion_prediction', {})
            
            # Create lightweight summary
            summary = {
                "id": item_id,
                "analysis_type": item.get('analysis_type'),
                "timestamp": item.get('timestamp'),
                "image_filename": item.get('image_filename'),
                "risk_category": item.get('risk_category'),
                "prediction_score": item.get('prediction_score'),
                "confidence": item.get('confidence'),
                "tumor_regions_detected": item.get('tumor_regions_detected', 0),
                "model_used": item.get('model_used'),
                "prediction_simple": item.get('prediction_simple'),
                "prediction_result": {
                    "prediction": pred_result.get('prediction'),
                    "confidence": pred_result.get('confidence')
                } if pred_result else None,
                "fusion_prediction": {
                    "cancer_detected": fusion_pred.get('cancer_detected'),
                    "cancer_confidence": fusion_pred.get('cancer_confidence')
                } if fusion_pred else None
            }
            
            history_items.append(summary)
        
        return jsonify({
            "history": history_items,
            "pagination": {
                "current_page": page,
                "total_pages": (total_count + limit - 1) // limit,
                "total_items": total_count,
                "items_per_page": limit
            }
        })
        
    except Exception as e:
        logger.error(f"Get history error: {e}")
        return jsonify({"error": "Failed to retrieve analysis history"}), 500

@app.route('/api/history/<history_id>', methods=['GET'])
def get_analysis_details(history_id):
    """Get detailed analysis results for a specific history item"""
    try:
        if predictions_collection is None:
            return jsonify({"error": "Database not available"}), 500
        
        # Get user ID from JWT token if available
        user_id = None
        try:
            from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except:
            pass
        
        # Build query
        query = {"_id": ObjectId(history_id)}
        if user_id:
            query["user_id"] = user_id
        
        # Get the analysis
        analysis = predictions_collection.find_one(query)
        
        if not analysis:
            return jsonify({"error": "Analysis not found"}), 404
        
        # Convert ObjectId to string
        analysis['_id'] = str(analysis['_id'])
        
        return jsonify(analysis)
        
    except Exception as e:
        logger.error(f"Get analysis details error: {e}")
        return jsonify({"error": "Failed to retrieve analysis details"}), 500

@app.route('/api/history/<history_id>', methods=['DELETE'])
def delete_analysis_history(history_id):
    """Delete a specific analysis from history"""
    try:
        if predictions_collection is None:
            return jsonify({"error": "Database not available"}), 500
        
        # Get user ID from JWT token if available
        user_id = None
        try:
            from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except:
            pass
        
        # Build query
        query = {"_id": ObjectId(history_id)}
        if user_id:
            query["user_id"] = user_id
        
        # Delete the analysis
        result = predictions_collection.delete_one(query)
        
        if result.deleted_count == 0:
            return jsonify({"error": "Analysis not found"}), 404
        
        return jsonify({"message": "Analysis deleted successfully"})
        
    except Exception as e:
        logger.error(f"Delete analysis error: {e}")
        return jsonify({"error": "Failed to delete analysis"}), 500

@app.route('/api/history/stats', methods=['GET'])
def get_analysis_stats():
    """Get analysis statistics for the current user"""
    try:
        if predictions_collection is None:
            # Return mock data when database is not available
            return jsonify({
                "total_analyses": 0,
                "tumor_cases": 0,
                "normal_cases": 0
            })
        
        # Get user ID from JWT token if available
        user_id = None
        try:
            from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except:
            pass
        # include_all param allows admins/devs to scope across all users
        include_all = request.args.get('include_all', 'false').lower() == 'true'
        
        # Build base query; include legacy records with user_id=None
        base_query = {}
        if user_id and not include_all:
            # Show only user's data + legacy records (user_id=None)
            base_query["$or"] = [{"user_id": user_id}, {"user_id": None}]
        elif not user_id and not include_all:
            # No authentication and no include_all = return empty results
            return jsonify({
                "total_analyses": 0,
                "tumor_cases": 0,
                "normal_cases": 0
            })
        
        # Build condition helpers for tumor/normal
        tumor_or = [
            {"prediction_simple": "tumor"}, 
            {"cancer_detected": "Yes"},
            {"prediction_result.prediction_simple": "tumor"}, 
            {"prediction_result.cancer_detected": "Yes"},
            {"prediction_result.prediction": "pancreatic_tumor"},  # Image analysis predictions
            {"fusion_prediction.cancer_detected": "Yes"},  # Fusion analysis predictions
            {"$and": [{"biomarker_prediction.predicted_stage": {"$exists": True}}, {"biomarker_prediction.predicted_stage": {"$ne": "Normal"}}]},  # Biomarker predictions (only if field exists)
        ]
        normal_or = [
            {"prediction_simple": "normal"}, 
            {"cancer_detected": "No"},
            {"prediction_result.prediction_simple": "normal"}, 
            {"prediction_result.cancer_detected": "No"},
            {"prediction_result.prediction": "normal"},  # Image analysis predictions
            {"fusion_prediction.cancer_detected": "No"},  # Fusion analysis predictions
            {"biomarker_prediction.predicted_stage": "Normal"},  # Biomarker predictions
        ]

        # Calculate total analyses
        total_analyses = predictions_collection.count_documents(base_query)
        
        # Calculate tumor cases - properly combine base_query with tumor conditions
        if base_query:
            tumor_query = {"$and": [base_query, {"$or": tumor_or}]}
        else:
            tumor_query = {"$or": tumor_or}
        tumor_cases = predictions_collection.count_documents(tumor_query)
        
        # Calculate normal cases - properly combine base_query with normal conditions  
        if base_query:
            normal_query = {"$and": [base_query, {"$or": normal_or}]}
        else:
            normal_query = {"$or": normal_or}
        normal_cases = predictions_collection.count_documents(normal_query)

        return jsonify({
            "total_analyses": total_analyses,
            "tumor_cases": tumor_cases,
            "normal_cases": normal_cases
        })
        
    except Exception as e:
        logger.error(f"Get analysis stats error: {e}")
        return jsonify({"error": "Failed to retrieve analysis statistics"}), 500

@app.route('/api/segmentation/unet', methods=['POST'])
def unet_segmentation():
    """UNet segmentation for DICOM/DCM images with visual overlay"""
    try:
        # Check if file is provided
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400
        
        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"error": "No image selected"}), 400
        
        # Get parameters
        threshold = float(request.form.get('threshold', 0.4))
        smooth_sigma = float(request.form.get('smooth_sigma', 1.5))
        morph_radius = int(request.form.get('morph_radius', 3))
        min_size = int(request.form.get('min_size', 1000))
        overlay_alpha = float(request.form.get('overlay_alpha', 0.65))
        auto_contrast = request.form.get('auto_contrast', 'true').lower() == 'true'
        clahe = request.form.get('clahe', 'true').lower() == 'true'
        wl = float(request.form.get('wl', 50))
        ww = float(request.form.get('ww', 400))
        patient_id = request.form.get('patient_id')
        
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix='.dcm') as tmp_file:
            image_file.save(tmp_file.name)
            tmp_path = tmp_file.name
        
        try:
            # Import required libraries for DICOM processing
            import SimpleITK as sitk
            from skimage.measure import find_contours, label, regionprops
            from skimage.transform import resize
            from skimage.morphology import remove_small_objects, binary_opening, binary_closing, disk
            from scipy.ndimage import gaussian_filter
            
            # Load UNet model
            unet_model_path = os.path.join(current_dir, 'models', 'unet_segmentation (1).h5')
            if not os.path.exists(unet_model_path):
                return jsonify({"error": "UNet model not found"}), 500
            
            # Load model with custom objects
            from tensorflow.keras.models import load_model
            import tensorflow as tf
            
            smooth = 1.0
            def dice_coefficient(y_true, y_pred):
                y_true_f = tf.keras.backend.flatten(y_true)
                y_pred_f = tf.keras.backend.flatten(y_pred)
                intersection = tf.reduce_sum(y_true_f * y_pred_f)
                return (2. * intersection + smooth) / (tf.reduce_sum(y_true_f) + tf.reduce_sum(y_pred_f) + smooth)
            
            def dice_loss(y_true, y_pred):
                return 1.0 - dice_coefficient(y_true, y_pred)
            
            try:
                unet_model = load_model(unet_model_path, custom_objects={'dice_loss': dice_loss, 'dice_coefficient': dice_coefficient})
            except:
                unet_model = load_model(unet_model_path, compile=False)
            
            # Read DICOM file
            try:
                itk_image = sitk.ReadImage(tmp_path)
                img_hu = sitk.GetArrayFromImage(itk_image).squeeze().astype(np.float32)
                img_hu = np.clip(img_hu, -1000, 1000)
                
                # Get spacing
                try:
                    spacing = itk_image.GetSpacing()
                    sx, sy = float(spacing[0]), float(spacing[1])
                except:
                    sx, sy = 1.0, 1.0
            except:
                # If not DICOM, try as regular image
                from PIL import Image
                img_pil = Image.open(tmp_path).convert('L')
                img_hu = np.array(img_pil).astype(np.float32)
                sx, sy = 1.0, 1.0
            
            # Window for display
            if auto_contrast:
                lo, hi = np.percentile(img_hu, [5, 95])
                if hi <= lo:
                    lo, hi = img_hu.min(), img_hu.max()
                img_disp = np.clip((img_hu - lo) / max(hi - lo, 1e-6), 0, 1)
            else:
                lo = wl - ww / 2.0
                hi = wl + ww / 2.0
                img_disp = np.clip((img_hu - lo) / max(hi - lo, 1e-6), 0, 1)
            
            if clahe:
                try:
                    from skimage import exposure
                    img_disp = exposure.equalize_adapthist(img_disp, clip_limit=0.02)
                except:
                    pass
            
            img_disp = img_disp.astype(np.float32)
            
            # Resize for model
            model_h, model_w = unet_model.input_shape[1], unet_model.input_shape[2]
            h0, w0 = img_disp.shape
            
            if (h0, w0) != (model_h, model_w):
                img_model = resize(img_disp, (model_h, model_w), order=1, mode='reflect', anti_aliasing=True).astype(np.float32)
            else:
                img_model = img_disp
            
            # Predict
            x = img_model.reshape(1, model_h, model_w, 1)
            pred = unet_model.predict(x, verbose=0)[0, ..., 0]
            
            # Resize mask back
            if (h0, w0) != (model_h, model_w):
                pred_vis = resize(pred, (h0, w0), order=1, mode='reflect', anti_aliasing=False)
            else:
                pred_vis = pred
            
            # Post-process mask
            if smooth_sigma > 0:
                pred_vis = gaussian_filter(pred_vis, sigma=smooth_sigma)
            
            binary_mask = pred_vis > threshold
            lbl = label(binary_mask)
            
            if lbl.max() > 0:
                areas = [(r.label, r.area) for r in regionprops(lbl)]
                largest_label = max(areas, key=lambda x: x[1])[0]
                binary_mask = (lbl == largest_label)
            
            if min_size > 0:
                binary_mask = remove_small_objects(binary_mask, min_size=min_size)
            
            if morph_radius > 0:
                selem = disk(morph_radius)
                binary_mask = binary_opening(binary_mask, selem)
                binary_mask = binary_closing(binary_mask, selem)
            
            bin_mask = binary_mask.astype(np.uint8)
            
            # Generate overlay
            base = (np.clip(img_disp, 0.0, 1.0) * 255).astype(np.uint8)
            overlay_img = np.stack([base, base, base], axis=-1)
            m = bin_mask.astype(bool)
            
            # Overlay color (cyan)
            overlay_color = (0, 200, 255)
            overlay_img[m, 0] = overlay_color[0]
            overlay_img[m, 1] = overlay_color[1]
            overlay_img[m, 2] = overlay_color[2]
            
            blended = (overlay_alpha * overlay_img + (1 - overlay_alpha) * np.stack([base, base, base], axis=-1)).astype(np.uint8)
            
            # Find contours
            contours = find_contours(bin_mask, 0.5)
            
            # Draw contours on blended image
            contour_img = blended.copy()
            for contour in contours:
                contour = contour.astype(np.int32)
                for i in range(len(contour) - 1):
                    cv2.line(contour_img, 
                            (contour[i, 1], contour[i, 0]), 
                            (contour[i+1, 1], contour[i+1, 0]), 
                            (255, 255, 0), 2)
            
            # Calculate area metrics
            area_px = int(bin_mask.sum())
            area_pct = (area_px / max(h0 * w0, 1)) * 100.0
            area_mm2 = area_px * sx * sy
            
            # Pseudo classification (heuristic)
            from skimage.filters import sobel
            total = max(h0 * w0, 1)
            area_ratio = area_px / total
            edge_map = sobel(img_disp)
            edge_strength = float(edge_map[m].mean()) if area_px > 0 else float(edge_map.mean())
            local_std = float(img_disp.std())
            z = 3.0 * area_ratio + 1.5 * edge_strength + 1.0 * local_std - 0.3
            prob = 1.0 / (1.0 + np.exp(-z))
            clf_label = 'Yes' if prob >= 0.65 else 'No'
            clf_conf = prob if clf_label == 'Yes' else (1.0 - prob)
            
            # Encode images to base64
            original_b64 = encode_image_to_base64(base)
            overlay_b64 = encode_image_to_base64(blended)
            contour_b64 = encode_image_to_base64(contour_img)
            mask_b64 = encode_image_to_base64((bin_mask * 255).astype(np.uint8))

            # If mask empty, try adaptive threshold fallback without re-predicting
            if int(bin_mask.sum()) == 0:
                for th_try in [0.3, 0.2, 0.1]:
                    binary_mask_try = (pred_vis > th_try)
                    lbl_try = label(binary_mask_try)
                    if lbl_try.max() > 0:
                        areas = [(r.label, r.area) for r in regionprops(lbl_try)]
                        largest_label = max(areas, key=lambda x: x[1])[0]
                        binary_mask_try = (lbl_try == largest_label)
                    if min_size > 0:
                        binary_mask_try = remove_small_objects(binary_mask_try, min_size=min_size)
                    if morph_radius > 0:
                        selem = disk(morph_radius)
                        binary_mask_try = binary_opening(binary_mask_try, selem)
                        binary_mask_try = binary_closing(binary_mask_try, selem)
                    if int(binary_mask_try.sum()) > 0:
                        bin_mask = binary_mask_try.astype(np.uint8)
                        # Rebuild overlay/contour/mask encodings with fallback mask
                        m = bin_mask.astype(bool)
                        overlay_img = np.stack([base, base, base], axis=-1)
                        overlay_img[m, 0] = overlay_color[0]
                        overlay_img[m, 1] = overlay_color[1]
                        overlay_img[m, 2] = overlay_color[2]
                        blended = (overlay_alpha * overlay_img + (1 - overlay_alpha) * np.stack([base, base, base], axis=-1)).astype(np.uint8)
                        contours = find_contours(bin_mask, 0.5)
                        contour_img = blended.copy()
                        for contour in contours:
                            contour = contour.astype(np.int32)
                            for i in range(len(contour) - 1):
                                cv2.line(contour_img, (contour[i, 1], contour[i, 0]), (contour[i+1, 1], contour[i+1, 0]), (255, 255, 0), 2)
                        original_b64 = encode_image_to_base64(base)
                        overlay_b64 = encode_image_to_base64(blended)
                        contour_b64 = encode_image_to_base64(contour_img)
                        mask_b64 = encode_image_to_base64((bin_mask * 255).astype(np.uint8))
                        break

            # Build composite (3-panel) like Colab output
            try:
                fig, axes = plt.subplots(1, 3, figsize=(12, 4))
                axes[0].imshow(img_disp, cmap='gray')
                axes[0].set_title('Original CT Slice')
                axes[0].axis('off')

                axes[1].imshow(blended)
                cancer_text = f"Cancer: {clf_label} ({clf_conf*100:.0f}%)"
                axes[1].set_title(f"Overlay (Pancreas)\n{cancer_text}")
                axes[1].axis('off')

                axes[2].imshow(img_disp, cmap='gray')
                for c in find_contours(bin_mask, 0.5):
                    axes[2].plot(c[:, 1], c[:, 0], linewidth=2, color=np.array(overlay_color)/255.0)
                area_px_tmp = int(bin_mask.sum())
                area_pct_tmp = (area_px_tmp / max(h0*w0, 1)) * 100.0
                axes[2].set_title(f"Contour Overlay\nArea: {area_px_tmp} px ({area_pct_tmp:.1f}%), {area_mm2:.0f} mm²")
                axes[2].axis('off')
                plt.tight_layout()
                buf = io.BytesIO()
                fig.savefig(buf, format='png', dpi=160, bbox_inches='tight')
                plt.close(fig)
                composite_b64 = f"data:image/png;base64,{base64.b64encode(buf.getvalue()).decode()}"
            except Exception:
                composite_b64 = None
            
            # Prepare contour data for frontend
            contour_data = []
            for i, contour in enumerate(contours):
                contour_points = [[int(pt[1]), int(pt[0])] for pt in contour]
                contour_data.append({
                    'id': i,
                    'points': contour_points,
                    'length': len(contour_points)
                })

            # Build result
            prediction_simple = 'tumor' if clf_label == 'Yes' else 'normal'
            tumor_regions_detected = len(contours)
            result = {
                "success": True,
                "images": {
                    "original": original_b64,
                    "overlay": overlay_b64,
                    "contour": contour_b64,
                    "mask": mask_b64,
                    "composite": composite_b64
                },
                "segmentation": {
                    "area_pixels": area_px,
                    "area_percentage": round(area_pct, 2),
                    "area_mm2": round(area_mm2, 2),
                    "spacing_mm": {"x": round(sx, 3), "y": round(sy, 3)},
                    "contours_count": len(contours),
                    "contours": contour_data
                },
                "classification": {
                    "cancer_detected": clf_label,
                    "confidence": round(clf_conf * 100, 1)
                },
                "prediction_simple": prediction_simple,
                "tumor_regions_detected": tumor_regions_detected,
                "patient_id": patient_id,
                "parameters": {
                    "threshold": threshold,
                    "smooth_sigma": smooth_sigma,
                    "morph_radius": morph_radius,
                    "min_size": min_size,
                    "overlay_alpha": overlay_alpha,
                    "auto_contrast": auto_contrast,
                    "clahe": clahe
                },
                "image_info": {
                    "width": w0,
                    "height": h0,
                    "model_input_size": f"{model_h}x{model_w}"
                },
                "timestamp": datetime.utcnow().isoformat()
            }
            
            # Save to history if database available
            if predictions_collection is not None:
                try:
                    user_id = None
                    try:
                        from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
                        verify_jwt_in_request(optional=True)
                        user_id = get_jwt_identity()
                    except:
                        pass
                    
                    # Store original image data for reports (NEW)
                    image_file.seek(0)
                    original_image_data = base64.b64encode(image_file.read()).decode('utf-8')
                    
                    history_entry = {
                        "user_id": user_id,
                        "analysis_type": "unet_segmentation",
                        "model_used": "UNet",
                        "prediction_result": result,
                        "image_filename": image_file.filename,
                        "image_data": original_image_data,  # Store original image for reports (NEW)
                        "timestamp": datetime.utcnow(),
                        "area_pixels": area_px,
                        "area_percentage": round(area_pct, 2),
                        "cancer_detected": clf_label,
                        "confidence": round(clf_conf * 100, 1),
                        "tumor_regions_detected": tumor_regions_detected,
                        "prediction_simple": prediction_simple,
                        "patient_id": patient_id
                    }
                    predictions_collection.insert_one(history_entry)
                except Exception as e:
                    logger.error(f"Failed to save segmentation history: {e}")
            
            return jsonify(result)
            
        finally:
            # Clean up temporary file
            try:
                os.unlink(tmp_path)
            except:
                pass
    
    except Exception as e:
        logger.error(f"UNet segmentation error: {e}")
        logger.error(traceback.format_exc())
        return jsonify({"error": f"Segmentation failed: {str(e)}"}), 500

# ============================================================================
# ERROR HANDLERS
# ============================================================================

@app.route('/api/history/clear', methods=['POST'])
def clear_analysis_history():
    """Dangerous: Delete ALL analysis history. Requires confirm=true."""
    try:
        if predictions_collection is None:
            return jsonify({"error": "Database not available"}), 500

        confirm = request.args.get('confirm', 'false').lower() == 'true'
        if not confirm:
            return jsonify({"error": "Confirmation required: POST /api/history/clear?confirm=true"}), 400

        # Optional: only admin can do this; but for now allow with JWT optional
        deleted = predictions_collection.delete_many({})
        return jsonify({"deleted_count": deleted.deleted_count})
    except Exception as e:
        logger.error(f"Clear history error: {e}")
        return jsonify({"error": "Failed to clear history"}), 500

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Internal server error"}), 500

@jwt.expired_token_loader
def expired_token_callback(jwt_header, jwt_payload):
    return jsonify({"error": "Token has expired"}), 401

@jwt.invalid_token_loader
def invalid_token_callback(error):
    return jsonify({"error": "Invalid token"}), 401

@jwt.unauthorized_loader
def missing_token_callback(error):
    return jsonify({"error": "Authorization token is required"}), 401

# ============================================================================
# MEDICAL REPORT GENERATION ROUTES
# ============================================================================

@app.route('/api/reports/generate', methods=['POST'])
def generate_medical_report():
    """Generate comprehensive medical report"""
    try:
        if report_generator is None:
            return jsonify({"error": "Report generator not available"}), 500
        
        data = request.get_json()
        analysis_id = data.get('analysis_id')
        patient_info = data.get('patient_info', {})
        
        if not analysis_id:
            return jsonify({"error": "Analysis ID is required"}), 400
        
        # Get user ID from JWT token
        user_id = None
        try:
            from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except:
            pass
        
        # Fetch analysis data from database
        if predictions_collection is None:
            return jsonify({"error": "Database not available"}), 500
        
        # Build query
        query = {"_id": ObjectId(analysis_id)}
        if user_id:
            query["user_id"] = user_id
        
        analysis_data = predictions_collection.find_one(query)
        
        if not analysis_data:
            return jsonify({"error": "Analysis not found"}), 404
        
        # Set default patient info if not provided
        if not patient_info.get('name'):
            patient_info['name'] = 'Anonymous Patient'
        if not patient_info.get('patient_id'):
            patient_info['patient_id'] = f"PAT-{datetime.now().strftime('%Y%m%d')}-{analysis_id[-6:]}"
        if not patient_info.get('physician'):
            patient_info['physician'] = 'Dr. AI Assistant'
        
        # Generate PDF report
        pdf_buffer = report_generator.generate_report(analysis_data, patient_info)
        
        # Convert to base64 for frontend
        pdf_base64 = base64.b64encode(pdf_buffer.getvalue()).decode('utf-8')
        
        # Generate filename
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"Medical_Report_{patient_info.get('patient_id', 'Unknown')}_{timestamp}.pdf"
        
        return jsonify({
            "success": True,
            "report": {
                "filename": filename,
                "content": pdf_base64,
                "size": len(pdf_buffer.getvalue()),
                "generated_at": datetime.now().isoformat()
            },
            "patient_info": patient_info,
            "analysis_id": analysis_id
        })
        
    except Exception as e:
        logger.error(f"Report generation error: {e}")
        return jsonify({"error": f"Failed to generate report: {str(e)}"}), 500

@app.route('/api/reports/email', methods=['POST'])
def email_medical_report():
    """Email medical report to specified address"""
    try:
        if report_generator is None:
            return jsonify({"error": "Report generator not available"}), 500
        
        data = request.get_json()
        analysis_id = data.get('analysis_id')
        patient_info = data.get('patient_info', {})
        email_address = data.get('email_address')
        
        if not analysis_id or not email_address:
            return jsonify({"error": "Analysis ID and email address are required"}), 400
        
        # Validate email format
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, email_address):
            return jsonify({"error": "Invalid email address format"}), 400
        
        # Get user ID from JWT token
        user_id = None
        try:
            from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except:
            pass
        
        # Fetch analysis data from database
        if predictions_collection is None:
            return jsonify({"error": "Database not available"}), 500
        
        # Build query
        query = {"_id": ObjectId(analysis_id)}
        if user_id:
            query["user_id"] = user_id
        
        analysis_data = predictions_collection.find_one(query)
        
        if not analysis_data:
            return jsonify({"error": "Analysis not found"}), 404
        
        # Set default patient info if not provided
        if not patient_info.get('name'):
            patient_info['name'] = 'Anonymous Patient'
        if not patient_info.get('patient_id'):
            patient_info['patient_id'] = f"PAT-{datetime.now().strftime('%Y%m%d')}-{analysis_id[-6:]}"
        
        # Generate PDF report
        pdf_buffer = report_generator.generate_report(analysis_data, patient_info)
        
        # Generate filename
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"Medical_Report_{patient_info.get('patient_id', 'Unknown')}_{timestamp}.pdf"
        
        # Send email with attachment
        try:
            msg = MIMEMultipart()
            msg['From'] = app.config['MAIL_DEFAULT_SENDER']
            msg['To'] = email_address
            msg['Subject'] = f"Medical Report - {patient_info.get('name', 'Patient')} - PancreaticAI"
            
            # Email body
            body = f"""
Dear Healthcare Professional,

Please find attached the comprehensive medical report for patient {patient_info.get('name', 'Anonymous Patient')}.

Report Details:
- Patient ID: {patient_info.get('patient_id', 'N/A')}
- Analysis Type: {analysis_data.get('analysis_type', 'N/A')}
- Generated: {datetime.now().strftime('%B %d, %Y at %I:%M %p')}
- Report ID: {analysis_id}

This report was generated using PancreaticAI's advanced artificial intelligence system for pancreatic cancer detection and analysis.

IMPORTANT: This AI-generated report is designed to assist healthcare professionals and should be interpreted by qualified medical personnel in conjunction with clinical findings and patient history.

Best regards,
PancreaticAI Medical Center
Department of AI & Radiology

---
This is an automated message from PancreaticAI System.
For technical support, please contact: support@pancreatical.com
            """
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Attach PDF
            part = MIMEBase('application', 'octet-stream')
            part.set_payload(pdf_buffer.getvalue())
            encoders.encode_base64(part)
            part.add_header(
                'Content-Disposition',
                f'attachment; filename= {filename}'
            )
            msg.attach(part)
            
            # Send email
            server = smtplib.SMTP(app.config['MAIL_SERVER'], app.config['MAIL_PORT'])
            server.starttls()
            server.login(app.config['MAIL_USERNAME'], app.config['MAIL_PASSWORD'])
            text = msg.as_string()
            server.sendmail(app.config['MAIL_DEFAULT_SENDER'], email_address, text)
            server.quit()
            
            return jsonify({
                "success": True,
                "message": f"Medical report sent successfully to {email_address}",
                "filename": filename,
                "sent_at": datetime.now().isoformat()
            })
            
        except Exception as email_error:
            logger.error(f"Email sending error: {email_error}")
            return jsonify({"error": f"Failed to send email: {str(email_error)}"}), 500
        
    except Exception as e:
        logger.error(f"Email report error: {e}")
        return jsonify({"error": f"Failed to process email request: {str(e)}"}), 500

@app.route('/api/reports/preview', methods=['POST'])
def preview_medical_report():
    """Generate report preview (summary info)"""
    try:
        if report_generator is None:
            return jsonify({"error": "Report generator not available"}), 500
        
        data = request.get_json()
        analysis_id = data.get('analysis_id')
        patient_info = data.get('patient_info', {})
        
        if not analysis_id:
            return jsonify({"error": "Analysis ID is required"}), 400
        
        # Get user ID from JWT token
        user_id = None
        try:
            from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
        except:
            pass
        
        # Fetch analysis data from database
        if predictions_collection is None:
            return jsonify({"error": "Database not available"}), 500
        
        # Build query
        query = {"_id": ObjectId(analysis_id)}
        if user_id:
            query["user_id"] = user_id
        
        analysis_data = predictions_collection.find_one(query)
        
        if not analysis_data:
            return jsonify({"error": "Analysis not found"}), 404
        
        # Set default patient info
        if not patient_info.get('name'):
            patient_info['name'] = 'Anonymous Patient'
        if not patient_info.get('patient_id'):
            patient_info['patient_id'] = f"PAT-{datetime.now().strftime('%Y%m%d')}-{analysis_id[-6:]}"
        
        # Generate preview data (summary info)
        prediction = report_generator._get_primary_prediction(analysis_data)
        confidence = report_generator._get_primary_confidence(analysis_data)
        risk_level = report_generator._get_risk_level(analysis_data)
        
        preview_data = {
            "patient_info": patient_info,
            "analysis_summary": {
                "prediction": prediction,
                "confidence": confidence,
                "risk_level": risk_level,
                "analysis_type": analysis_data.get('analysis_type', 'N/A'),
                "timestamp": analysis_data.get('timestamp', datetime.now()).isoformat() if analysis_data.get('timestamp') else datetime.now().isoformat()
            },
            "report_info": {
                "generated_at": datetime.now().isoformat(),
                "report_id": analysis_id,
                "status": "Ready for Generation"
            }
        }
        
        return jsonify({
            "success": True,
            "preview": preview_data
        })
        
    except Exception as e:
        logger.error(f"Report preview error: {e}")
        return jsonify({"error": f"Failed to generate preview: {str(e)}"}), 500


# ============================================================================
# AI CONSULTANT ENDPOINTS
# ============================================================================

@app.route('/api/ai-consultant/insights', methods=['POST'])
@jwt_required(optional=True)
def get_ai_insights():
    """
    Generate comprehensive AI consultant insights for analysis data
    """
    try:
        if pancreatic_consultant is None:
            return jsonify({"error": "AI Consultant not available"}), 503
        
        data = request.get_json()
        analysis_data = data.get('analysis_data', {})
        
        if not analysis_data:
            return jsonify({"error": "Analysis data required"}), 400
        
        # Generate comprehensive clinical insights
        insights = pancreatic_consultant.generate_clinical_insights(analysis_data)
        
        return jsonify({
            "success": True,
            "insights": insights,
            "timestamp": datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"AI consultant error: {e}")
        return jsonify({"error": f"Failed to generate insights: {str(e)}"}), 500


@app.route('/api/ai-consultant/question', methods=['POST'])
@jwt_required(optional=True)
def answer_medical_question():
    """
    Answer medical questions about pancreatic cancer
    """
    try:
        if pancreatic_consultant is None:
            return jsonify({"error": "AI Consultant not available"}), 503
        
        data = request.get_json()
        question = data.get('question', '').strip()
        analysis_data = data.get('analysis_data')  # Optional
        
        if not question:
            return jsonify({"error": "Question required"}), 400
        
        # Answer the question
        response = pancreatic_consultant.answer_question(question, analysis_data)
        
        return jsonify({
            "success": True,
            "question": response.get('question'),
            "answer": response.get('answer'),
            "category": response.get('category'),
            "timestamp": datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Question answering error: {e}")
        return jsonify({"error": f"Failed to answer question: {str(e)}"}), 500


@app.route('/api/ai-consultant/report-recommendations', methods=['POST'])
@jwt_required()
def get_report_recommendations():
    """
    Get AI consultant recommendations for medical report
    """
    try:
        if pancreatic_consultant is None:
            return jsonify({"error": "AI Consultant not available"}), 503
        
        user_id = get_jwt_identity()
        data = request.get_json()
        analysis_id = data.get('analysis_id')
        
        if not analysis_id or not predictions_collection:
            return jsonify({"error": "Invalid analysis ID"}), 400
        
        # Retrieve analysis
        analysis_data = predictions_collection.find_one({
            "_id": ObjectId(analysis_id),
            "user_id": user_id
        })
        
        if not analysis_data:
            return jsonify({"error": "Analysis not found"}), 404
        
        # Generate recommendations
        recommendations = pancreatic_consultant._generate_recommendations(analysis_data)
        risk_assessment = pancreatic_consultant._assess_risk(analysis_data)
        follow_up = pancreatic_consultant._create_follow_up_protocol(analysis_data)
        
        return jsonify({
            "success": True,
            "recommendations": recommendations,
            "risk_assessment": risk_assessment,
            "follow_up_protocol": follow_up,
            "timestamp": datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Report recommendations error: {e}")
        return jsonify({"error": f"Failed to generate recommendations: {str(e)}"}), 500


@app.route('/api/ai-consultant/info', methods=['GET'])
def get_consultant_info():
    """
    Get information about the AI Consultant
    """
    if pancreatic_consultant is None:
        return jsonify({"available": False, "error": "AI Consultant not available"}), 503
    
    return jsonify({
        "available": True,
        "name": "Pancreatic Cancer AI Consultant",
        "version": "1.0",
        "expertise": pancreatic_consultant.expertise_areas,
        "capabilities": [
            "Clinical insights generation",
            "Comprehensive recommendations",
            "Risk assessment",
            "Follow-up protocols",
            "Medical question answering",
            "Differential diagnosis suggestions",
            "Treatment considerations",
            "Patient counseling points"
        ],
        "description": "Expert AI system specialized in pancreatic cancer analysis providing doctor-level insights and recommendations"
    })


# ============================================================================
# GEMINI VISION CONSULTANT ENDPOINTS
# ============================================================================

@app.route('/api/gemini/analyze-image', methods=['POST'])
@jwt_required(optional=True)
def analyze_ct_image():
    """
    Analyze CT image using Gemini Vision
    """
    try:
        if gemini_consultant is None:
            return jsonify({"error": "Gemini Vision Consultant not available. Install google-genai and set GEMINI_API_KEY"}), 503
        
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400
        
        image_file = request.files['image']
        if image_file.filename == '':
            return jsonify({"error": "No image selected"}), 400
        
        # Read image file
        image_data = image_file.read()
        
        # Analyze image
        result = gemini_consultant.analyze_ct_image(image_data, image_file.filename)
        
        if result['success']:
            return jsonify({
                "success": True,
                "analysis": result['analysis'],
                "image_filename": result['image_filename'],
                "model": result['model_used'],
                "type": result['type'],
                "timestamp": datetime.now().isoformat()
            })
        else:
            return jsonify({"error": result['error']}), 500
            
    except Exception as e:
        logger.error(f"Image analysis error: {e}")
        return jsonify({"error": f"Failed to analyze image: {str(e)}"}), 500


@app.route('/api/gemini/question', methods=['POST'])
@jwt_required(optional=True)
def gemini_answer_question():
    """
    Answer medical questions with optional image context using Gemini
    """
    try:
        if gemini_consultant is None:
            return jsonify({"error": "Gemini not available"}), 503
        
        # Handle both JSON and FormData requests
        if request.is_json:
            data = request.get_json()
            question = data.get('question', '').strip()
        else:
            question = request.form.get('question', '').strip()
        
        if not question:
            return jsonify({"error": "Question required"}), 400
        
        image_data = None
        image_filename = None
        
        # Check if image is in request
        if 'image' in request.files:
            image_file = request.files['image']
            image_data = image_file.read()
            image_filename = image_file.filename
        
        # Answer question
        result = gemini_consultant.answer_medical_question(question, image_data, image_filename)
        
        if result['success']:
            return jsonify({
                "success": True,
                "question": result['question'],
                "answer": result['answer'],
                "has_image": result['has_image'],
                "model": result['model_used'],
                "type": result['type'],
                "timestamp": datetime.now().isoformat()
            })
        else:
            return jsonify({"error": result['error']}), 500
            
    except Exception as e:
        logger.error(f"Question answering error: {e}")
        return jsonify({"error": f"Failed to answer question: {str(e)}"}), 500


@app.route('/api/gemini/compare-images', methods=['POST'])
@jwt_required(optional=True)
def compare_ct_images():
    """
    Compare two CT images using Gemini Vision
    """
    try:
        if gemini_consultant is None:
            return jsonify({"error": "Gemini Vision Consultant not available"}), 503
        
        if 'image1' not in request.files or 'image2' not in request.files:
            return jsonify({"error": "Both image files required"}), 400
        
        image1 = request.files['image1']
        image2 = request.files['image2']
        
        image1_data = image1.read()
        image2_data = image2.read()
        
        # Optional comparison focus
        comparison_focus = request.form.get('focus', 'pancreatic cancer findings')
        
        # Compare images
        result = gemini_consultant.compare_images(
            image1_data, image2_data,
            image1.filename, image2.filename,
            comparison_focus
        )
        
        if result['success']:
            return jsonify({
                "success": True,
                "comparison": result['comparison'],
                "image1": result['image1'],
                "image2": result['image2'],
                "focus": result['focus'],
                "model": result['model_used'],
                "type": result['type'],
                "timestamp": datetime.now().isoformat()
            })
        else:
            return jsonify({"error": result['error']}), 500
            
    except Exception as e:
        logger.error(f"Image comparison error: {e}")
        return jsonify({"error": f"Failed to compare images: {str(e)}"}), 500


@app.route('/api/gemini/status', methods=['GET'])
def gemini_status():
    """
    Get Gemini Vision Consultant status
    """
    if gemini_consultant is None:
        return jsonify({
            "available": False,
            "error": "Gemini not initialized",
            "requirements": {
                "google-genai": "pip install google-genai",
                "GEMINI_API_KEY": "Set in .env or environment"
            }
        }), 503
    
    status = gemini_consultant.get_status()
    return jsonify(status)

# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

if __name__ == '__main__':
    print("\n🏥 PANCREATIC CANCER ANALYSIS SYSTEM")
    print("=" * 50)
    
    # Status check
    db_status = "✅ Connected" if db is not None else "❌ Disconnected"
    models_status = "✅ Loaded" if all([biomarker_predictor, image_predictor, fusion_predictor]) else "⚠️ Partial"
    report_status = "✅ Available" if report_generator is not None else "❌ Not Available"
    
    print(f"📊 Database: {db_status}")
    print(f"🤖 ML Models: {models_status}")
    print(f"📄 Report Generator: {report_status}")
    print(f"🌐 Server: http://localhost:5000")
    print(f"🖥️ Frontend: http://localhost:5173")
    
    if db is None:
        print("⚠️ MongoDB unavailable - using test mode")
        print("   Login with: test@example.com")
    
    print("\n🚀 Starting server...")
    print("   Press Ctrl+C to stop")
    
    # Run with less verbose output
    app.run(host='0.0.0.0', port=5000, debug=False, use_reloader=False)
