#!/usr/bin/env python3
"""
Pancreatic Cancer Stage Predictor
Uses trained models to predict specific cancer stages: Stage1, Stage2, Stage3, Stage4, Non-Cancer
"""

import os
import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.image import load_img, img_to_array
import cv2
from PIL import Image
import base64
import io
import warnings
warnings.filterwarnings('ignore')

# Model paths for stage classification
ENHANCED_CNN_STAGE_MODEL_PATH = 'models/Enhanced_CNN_Stage_stage_classifier.h5'
DENSENET_STAGE_MODEL_PATH = 'models/DenseNet_Stage_stage_classifier.h5'
RESNET_STAGE_MODEL_PATH = 'models/ResNet_Stage_stage_classifier.h5'

# Image parameters
IMG_SIZE = (224, 224)

# Stage mapping
STAGE_CLASSES = {
    0: 'Cancer_Stage1',
    1: 'Cancer_Stage2', 
    2: 'Cancer_Stage3',
    3: 'Cancer_Stage4',
    4: 'Non-Cancer'
}

# Stage descriptions
STAGE_DESCRIPTIONS = {
    'Cancer_Stage1': 'Early stage cancer - localized tumor',
    'Cancer_Stage2': 'Locally advanced cancer - spread to nearby tissues',
    'Cancer_Stage3': 'Regional spread - lymph nodes involved',
    'Cancer_Stage4': 'Advanced cancer - distant metastasis',
    'Non-Cancer': 'Normal pancreatic tissue'
}

# Treatment recommendations
TREATMENT_RECOMMENDATIONS = {
    'Cancer_Stage1': [
        'Surgical resection (Whipple procedure)',
        'Adjuvant chemotherapy',
        'Regular monitoring',
        'Nutritional support'
    ],
    'Cancer_Stage2': [
        'Neoadjuvant chemotherapy',
        'Surgical evaluation',
        'Radiation therapy consideration',
        'Multidisciplinary team consultation'
    ],
    'Cancer_Stage3': [
        'Systemic chemotherapy',
        'Radiation therapy',
        'Palliative care consultation',
        'Clinical trial consideration'
    ],
    'Cancer_Stage4': [
        'Palliative chemotherapy',
        'Symptom management',
        'Quality of life focus',
        'Supportive care'
    ],
    'Non-Cancer': [
        'Regular screening if high risk',
        'Lifestyle modifications',
        'Follow-up as recommended',
        'No immediate treatment needed'
    ]
}

def load_stage_models():
    """Load trained stage classification models"""
    models = {}
    
    try:
        if os.path.exists(ENHANCED_CNN_STAGE_MODEL_PATH):
            models['enhanced_cnn_stage'] = load_model(ENHANCED_CNN_STAGE_MODEL_PATH)
            print("Enhanced CNN Stage model loaded successfully")
        else:
            print("Enhanced CNN Stage model not found")
            
        if os.path.exists(DENSENET_STAGE_MODEL_PATH):
            models['densenet_stage'] = load_model(DENSENET_STAGE_MODEL_PATH)
            print("DenseNet Stage model loaded successfully")
        else:
            print("DenseNet Stage model not found")
            
        if os.path.exists(RESNET_STAGE_MODEL_PATH):
            models['resnet_stage'] = load_model(RESNET_STAGE_MODEL_PATH)
            print("ResNet Stage model loaded successfully")
        else:
            print("ResNet Stage model not found")
            
    except Exception as e:
        print(f"Error loading stage models: {str(e)}")
    
    return models

def preprocess_image_for_stage(image_file, target_size=IMG_SIZE):
    """Preprocess image for stage prediction"""
    try:
        if isinstance(image_file, str):
            img = load_img(image_file, target_size=target_size, color_mode='rgb')
        else:
            img = Image.open(image_file)
            if img.mode != 'RGB':
                img = img.convert('RGB')
            img = img.resize(target_size)
        
        img_array = img_to_array(img)
        img_array = img_array / 255.0  # Normalize to [0,1]
        img_array = np.expand_dims(img_array, axis=0)
        
        return img_array, img
        
    except Exception as e:
        raise ValueError(f"Error preprocessing image: {str(e)}")

def predict_stage(model, image_array):
    """Make stage prediction using the model"""
    try:
        predictions = model.predict(image_array, verbose=0)
        
        # Get probabilities for each stage
        stage_probabilities = {}
        for i, (stage_idx, stage_name) in enumerate(STAGE_CLASSES.items()):
            stage_probabilities[stage_name] = float(predictions[0][i]) * 100
        
        # Get predicted stage
        predicted_stage_idx = np.argmax(predictions[0])
        predicted_stage = STAGE_CLASSES[predicted_stage_idx]
        confidence = float(predictions[0][predicted_stage_idx]) * 100
        
        # Get top 2 predictions
        top_2_indices = np.argsort(predictions[0])[-2:][::-1]
        top_2_predictions = []
        for idx in top_2_indices:
            stage_name = STAGE_CLASSES[idx]
            prob = float(predictions[0][idx]) * 100
            top_2_predictions.append({
                'stage': stage_name,
                'probability': round(prob, 2),
                'description': STAGE_DESCRIPTIONS[stage_name]
            })
        
        return {
            'predicted_stage': predicted_stage,
            'confidence': round(confidence, 2),
            'stage_probabilities': {k: round(v, 2) for k, v in stage_probabilities.items()},
            'top_2_predictions': top_2_predictions,
            'description': STAGE_DESCRIPTIONS[predicted_stage],
            'treatment_recommendations': TREATMENT_RECOMMENDATIONS[predicted_stage]
        }
        
    except Exception as e:
        raise ValueError(f"Error making stage prediction: {str(e)}")

def create_stage_visualization(original_image, prediction_result):
    """Create visualization for stage prediction"""
    try:
        if isinstance(original_image, Image.Image):
            img_cv = cv2.cvtColor(np.array(original_image), cv2.COLOR_RGB2BGR)
        else:
            img_cv = original_image.copy()
        
        # Create overlay based on predicted stage
        predicted_stage = prediction_result['predicted_stage']
        confidence = prediction_result['confidence']
        
        # Color coding for different stages
        stage_colors = {
            'Non-Cancer': (0, 255, 0),      # Green
            'Cancer_Stage1': (255, 255, 0),  # Yellow
            'Cancer_Stage2': (255, 165, 0),  # Orange
            'Cancer_Stage3': (255, 69, 0),   # Red-Orange
            'Cancer_Stage4': (255, 0, 0)     # Red
        }
        
        color = stage_colors.get(predicted_stage, (255, 255, 255))
        
        # Add colored border
        border_thickness = 10
        img_cv = cv2.copyMakeBorder(
            img_cv, border_thickness, border_thickness, border_thickness, border_thickness,
            cv2.BORDER_CONSTANT, value=color
        )
        
        # Add text overlay
        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = 0.8
        thickness = 2
        
        # Main prediction
        text = f"PREDICTED: {predicted_stage.replace('_', ' ').upper()}"
        cv2.putText(img_cv, text, (20, 40), font, font_scale, color, thickness)
        
        # Confidence
        conf_text = f"Confidence: {confidence:.1f}%"
        cv2.putText(img_cv, conf_text, (20, 80), font, 0.6, color, thickness)
        
        # Stage description
        desc_text = prediction_result['description']
        if len(desc_text) > 50:
            desc_text = desc_text[:47] + "..."
        cv2.putText(img_cv, desc_text, (20, 120), font, 0.5, (255, 255, 255), 1)
        
        # Risk level indicator
        if 'Non-Cancer' in predicted_stage:
            risk_text = "RISK LEVEL: LOW"
            risk_color = (0, 255, 0)
        elif 'Stage1' in predicted_stage:
            risk_text = "RISK LEVEL: MODERATE"
            risk_color = (255, 255, 0)
        elif 'Stage2' in predicted_stage:
            risk_text = "RISK LEVEL: HIGH"
            risk_color = (255, 165, 0)
        else:
            risk_text = "RISK LEVEL: CRITICAL"
            risk_color = (255, 0, 0)
        
        cv2.putText(img_cv, risk_text, (20, img_cv.shape[0] - 20), font, 0.6, risk_color, thickness)
        
        return img_cv
        
    except Exception as e:
        print(f"Error creating stage visualization: {str(e)}")
        return original_image

def encode_image_to_base64(image):
    """Encode image to base64 string"""
    try:
        if isinstance(image, np.ndarray):
            image = Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
        
        buffer = io.BytesIO()
        image.save(buffer, format='JPEG')
        img_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        return f"data:image/jpeg;base64,{img_base64}"
        
    except Exception as e:
        print(f"Error encoding image: {str(e)}")
        return None

class StagePredictor:
    """Main class for pancreatic cancer stage prediction"""
    
    def __init__(self):
        self.models = load_stage_models()
        self.available_models = list(self.models.keys())
    
    def predict_stage(self, image_file, model_name='densenet_stage', include_visualization=True):
        """
        Predict cancer stage from uploaded image
        
        Args:
            image_file: File-like object or path to image
            model_name: 'enhanced_cnn_stage', 'densenet_stage', or 'resnet_stage'
            include_visualization: Whether to create visual overlay
            
        Returns:
            dict: Stage prediction results
        """
        if model_name not in self.models:
            raise ValueError(f"Model '{model_name}' not available. Available: {self.available_models}")
        
        # Preprocess image
        img_array, original_img = preprocess_image_for_stage(image_file)
        
        # Make prediction
        model = self.models[model_name]
        result = predict_stage(model, img_array)
        
        # Add model info
        result["model_used"] = model_name
        result["timestamp"] = pd.Timestamp.now().isoformat()
        
        # Create visualization if requested
        if include_visualization:
            overlay_img = create_stage_visualization(original_img, result)
            result["visualization_image"] = encode_image_to_base64(overlay_img)
        
        return result
    
    def predict_ensemble_stage(self, image_file, include_visualization=True):
        """
        Make ensemble prediction using all available models
        
        Args:
            image_file: File-like object or path to image
            include_visualization: Whether to create visual overlay
            
        Returns:
            dict: Ensemble stage prediction results
        """
        if not self.models:
            raise ValueError("No stage models available")
        
        # Get predictions from all models
        individual_predictions = {}
        all_probabilities = {}
        
        for model_name in self.available_models:
            try:
                pred = self.predict_stage(image_file, model_name, include_visualization=False)
                individual_predictions[model_name] = pred
                
                # Collect probabilities
                for stage, prob in pred['stage_probabilities'].items():
                    if stage not in all_probabilities:
                        all_probabilities[stage] = []
                    all_probabilities[stage].append(prob)
                    
            except Exception as e:
                individual_predictions[model_name] = {'error': str(e)}
        
        # Calculate ensemble prediction (average probabilities)
        ensemble_probabilities = {}
        for stage, probs in all_probabilities.items():
            ensemble_probabilities[stage] = np.mean(probs)
        
        # Get ensemble prediction
        predicted_stage = max(ensemble_probabilities, key=ensemble_probabilities.get)
        confidence = ensemble_probabilities[predicted_stage]
        
        # Create ensemble result
        ensemble_result = {
            'predicted_stage': predicted_stage,
            'confidence': round(confidence, 2),
            'stage_probabilities': {k: round(v, 2) for k, v in ensemble_probabilities.items()},
            'description': STAGE_DESCRIPTIONS[predicted_stage],
            'treatment_recommendations': TREATMENT_RECOMMENDATIONS[predicted_stage],
            'model_agreement': len([p for p in individual_predictions.values() 
                                  if 'predicted_stage' in p and p['predicted_stage'] == predicted_stage]),
            'total_models': len(self.available_models),
            'individual_predictions': individual_predictions,
            'timestamp': pd.Timestamp.now().isoformat()
        }
        
        # Create visualization if requested
        if include_visualization:
            img_array, original_img = preprocess_image_for_stage(image_file)
            overlay_img = create_stage_visualization(original_img, ensemble_result)
            ensemble_result["visualization_image"] = encode_image_to_base64(overlay_img)
        
        return ensemble_result
    
    def get_available_models(self):
        """Get list of available stage models"""
        return self.available_models
    
    def get_stage_info(self):
        """Get information about cancer stages"""
        return {
            'stages': STAGE_CLASSES,
            'descriptions': STAGE_DESCRIPTIONS,
            'treatments': TREATMENT_RECOMMENDATIONS
        }

# Global stage predictor instance
stage_predictor = StagePredictor()

if __name__ == "__main__":
    # Test the stage predictor
    print("Pancreatic Cancer Stage Predictor")
    print("=" * 50)
    
    predictor = StagePredictor()
    print(f"Available models: {predictor.get_available_models()}")
    
    # Display stage information
    stage_info = predictor.get_stage_info()
    print("\n📊 Cancer Stages:")
    for stage_id, stage_name in stage_info['stages'].items():
        print(f"  {stage_id}: {stage_name} - {stage_info['descriptions'][stage_name]}")
    
    # Test with a sample image if available
    test_image_path = "Input_Dataset/Cancer_Stage1/Pancreatic-Cancer/Pancreas-CT-CB_001/07-06-2012-NA-PANCREAS-59677/201.000000-PANCREAS DI iDose 3-97846/1-001.jpg"
    if os.path.exists(test_image_path):
        print(f"\n🧪 Testing with sample image: {test_image_path}")
        
        try:
            if predictor.available_models:
                result = predictor.predict_stage(test_image_path, model_name=predictor.available_models[0])
                print("✅ Stage prediction successful!")
                print(f"Model: {result['model_used']}")
                print(f"Predicted Stage: {result['predicted_stage']}")
                print(f"Confidence: {result['confidence']}%")
                print(f"Description: {result['description']}")
            else:
                print("❌ No trained models available. Please train models first.")
                
        except Exception as e:
            print(f"❌ Test failed: {str(e)}")
    else:
        print("❌ No test image found for testing")
        print("💡 Train the models first using: python train_stage_classification_model.py")