import os
import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras.models import Model, load_model
from tensorflow.keras.layers import Dense, Dropout, Concatenate, Input, LSTM, Bidirectional, GlobalAveragePooling2D
from tensorflow.keras.optimizers import Adam
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
import joblib
import warnings
warnings.filterwarnings('ignore')

# Import our existing predictors
from biomarker_predictor import BiomarkerPredictor
from image_predictor import ImagePredictor

class FusionModel:
    """
    Hybrid model that combines biomarker data and image analysis
    for comprehensive pancreatic cancer detection and staging
    """

    def __init__(self):
        self.biomarker_predictor = BiomarkerPredictor()
        self.image_predictor = ImagePredictor()

        # Fusion model components
        self.scaler = None
        self.fusion_model = None
        self.is_trained = False

        # Model paths
        self.FUSION_MODEL_PATH = 'models/fusion_model.h5'
        self.SCALER_PATH = 'models/fusion_scaler.pkl'

        # Load existing models
        self._load_components()

    def _load_components(self):
        """Load all component models"""
        try:
            # Load fusion model if exists
            if os.path.exists(self.FUSION_MODEL_PATH):
                self.fusion_model = load_model(self.FUSION_MODEL_PATH)
                self.is_trained = True
                print("Fusion model loaded successfully")

            # Load scaler if exists
            if os.path.exists(self.SCALER_PATH):
                self.scaler = joblib.load(self.SCALER_PATH)
                print("Fusion scaler loaded successfully")

        except Exception as e:
            print(f"Error loading fusion components: {str(e)}")

    def create_fusion_architecture(self, biomarker_features=12, image_features=1024):
        """
        Create the fusion neural network architecture

        Args:
            biomarker_features: Number of biomarker features (12)
            image_features: Number of image features from CNN/DenseNet (1024)
        """
        # Biomarker input branch
        biomarker_input = Input(shape=(biomarker_features,), name='biomarker_input')
        biomarker_dense = Dense(64, activation='relu')(biomarker_input)
        biomarker_dense = Dropout(0.3)(biomarker_dense)
        biomarker_dense = Dense(32, activation='relu')(biomarker_dense)
        biomarker_dense = Dropout(0.2)(biomarker_dense)

        # Image features input branch
        image_input = Input(shape=(image_features,), name='image_input')
        image_dense = Dense(256, activation='relu')(image_input)
        image_dense = Dropout(0.3)(image_dense)
        image_dense = Dense(128, activation='relu')(image_dense)
        image_dense = Dropout(0.2)(image_dense)

        # Sequence modeling with BiLSTM (for temporal/image sequence features)
        # Reshape for LSTM input
        image_reshaped = tf.keras.layers.Reshape((32, 32))(image_dense)  # 1024 -> 32x32
        bilstm = Bidirectional(LSTM(64, return_sequences=True))(tf.keras.layers.Reshape((32, 1))(image_reshaped))
        bilstm = Bidirectional(LSTM(32))(bilstm)

        # Fusion layer
        combined = Concatenate()([biomarker_dense, bilstm])

        # Final classification layers
        fusion_dense = Dense(64, activation='relu')(combined)
        fusion_dense = Dropout(0.3)(fusion_dense)
        fusion_dense = Dense(32, activation='relu')(fusion_dense)
        fusion_dense = Dropout(0.2)(fusion_dense)

        # Output layers
        cancer_detection = Dense(1, activation='sigmoid', name='cancer_detection')(fusion_dense)
        stage_prediction = Dense(1, activation='sigmoid', name='stage_prediction')(fusion_dense)

        # Create model
        self.fusion_model = Model(
            inputs=[biomarker_input, image_input],
            outputs=[cancer_detection, stage_prediction],
            name='pancreatic_cancer_fusion_model'
        )

        # Compile model
        self.fusion_model.compile(
            optimizer=Adam(learning_rate=0.001),
            loss={
                'cancer_detection': 'binary_crossentropy',
                'stage_prediction': 'binary_crossentropy'
            },
            metrics={
                'cancer_detection': ['accuracy', tf.keras.metrics.AUC()],
                'stage_prediction': ['accuracy', tf.keras.metrics.AUC()]
            }
        )

        print("Fusion model architecture created successfully")
        return self.fusion_model

    def extract_image_features(self, image_file, model_name='enhanced_densenet'):
        """
        Extract features from image using pre-trained CNN/DenseNet

        Args:
            image_file: Image file or path
            model_name: 'cnn' or 'densenet'

        Returns:
            np.array: Feature vector
        """
        try:
            # Get the model
            if model_name not in self.image_predictor.models:
                raise ValueError(f"Model {model_name} not available")

            model = self.image_predictor.models[model_name]

            # Import the preprocessing function from image_predictor
            from image_predictor import preprocess_image
            img_array, _ = preprocess_image(image_file)

            # Create feature extractor (remove final classification layers)
            # Use a simpler approach - extract features from intermediate layers
            feature_extractor = None
            try:
                if model_name == 'cnn':
                    # For custom CNN, try different layer indices
                    for i in [-2, -3, -4]:
                        try:
                            feature_extractor = Model(
                                inputs=model.input,
                                outputs=model.layers[i].output
                            )
                            # Test with dummy input
                            dummy_input = np.zeros((1, 224, 224, 3))
                            test_output = feature_extractor.predict(dummy_input, verbose=0)
                            break
                        except:
                            continue
                else:
                    # For DenseNet, use global average pooling layer
                    feature_extractor = Model(
                        inputs=model.input,
                        outputs=model.layers[-2].output  # Before classification head
                    )
            except Exception as e:
                print(f"Error creating feature extractor: {str(e)}")
                # Fallback: use the model output directly (though this won't be features)
                feature_extractor = model

            if feature_extractor is None:
                raise ValueError("Could not create feature extractor")

            # Extract features
            features = feature_extractor.predict(img_array, verbose=0)
            features = features.flatten()

            # Ensure consistent feature dimension (1024)
            if len(features) > 1024:
                features = features[:1024]
            elif len(features) < 1024:
                features = np.pad(features, (0, 1024 - len(features)), 'constant')

            return features

        except Exception as e:
            print(f"Error extracting image features: {str(e)}")
            return np.zeros(1024)  # Return zero vector on error

    def prepare_fusion_data(self, biomarker_data, image_file, model_name='enhanced_densenet'):
        """
        Prepare data for fusion model prediction

        Args:
            biomarker_data: Dict of biomarker values
            image_file: Image file or path
            model_name: Image model to use

        Returns:
            tuple: (biomarker_features, image_features)
        """
        # Prepare biomarker features
        biomarker_features = self.biomarker_predictor.preprocess_input(biomarker_data)

        # Extract image features
        image_features = self.extract_image_features(image_file, model_name)

        return biomarker_features, image_features

    def predict_fusion(self, biomarker_data, image_file, model_name='enhanced_densenet'):
        """
        Make hybrid prediction using both biomarker and image data

        Args:
            biomarker_data: Dict of biomarker values
            image_file: Image file or path
            model_name: Image model to use ('enhanced_densenet', 'enhanced_cnn', 'enhanced_bilstm', 'cnn', or 'densenet')

        Returns:
            dict: Comprehensive prediction results
        """
        try:
            # Get individual predictions first
            biomarker_result = self.biomarker_predictor.predict_stage(biomarker_data)
            image_result = self.image_predictor.predict(image_file, model_name=model_name, include_overlay=False)

            # Prepare fusion input
            biomarker_features, image_features = self.prepare_fusion_data(biomarker_data, image_file, model_name)

            # Scale features if scaler exists
            if self.scaler:
                biomarker_features = self.scaler.transform(biomarker_features.reshape(1, -1)).flatten()

            # Make fusion prediction if model is trained
            if self.is_trained and self.fusion_model:
                # Reshape for model input
                biomarker_input = biomarker_features.reshape(1, -1)
                image_input = image_features.reshape(1, -1)

                # Predict
                cancer_pred, stage_pred = self.fusion_model.predict([biomarker_input, image_input], verbose=0)

                # Process predictions
                cancer_prob = float(cancer_pred[0][0])
                stage_prob = float(stage_pred[0][0])

                # Cancer detection (Yes/No)
                cancer_detected = cancer_prob > 0.5
                cancer_confidence = cancer_prob if cancer_detected else (1 - cancer_prob)

                # Stage prediction (Early/Advanced)
                stage_predicted = "Early" if stage_prob < 0.5 else "Advanced"
                stage_confidence = (1 - stage_prob) if stage_predicted == "Early" else stage_prob

                fusion_result = {
                    "cancer_detected": "Yes" if cancer_detected else "No",
                    "cancer_confidence": round(cancer_confidence * 100, 2),
                    "stage_prediction": stage_predicted,
                    "stage_confidence": round(stage_confidence * 100, 2),
                    "fusion_model_used": True
                }
            else:
                # Fallback to weighted ensemble
                fusion_result = self._ensemble_prediction(biomarker_result, image_result)

            # Combine all results
            result = {
                "fusion_prediction": fusion_result,
                "biomarker_analysis": biomarker_result,
                "image_analysis": image_result,
                "model_used": f"fusion_{model_name}",
                "timestamp": pd.Timestamp.now().isoformat(),
                "api_version": "2.0.0"
            }

            return result

        except Exception as e:
            return {
                "error": f"Fusion prediction failed: {str(e)}",
                "timestamp": pd.Timestamp.now().isoformat()
            }

    def _ensemble_prediction(self, biomarker_result, image_result):
        """
        Create ensemble prediction when fusion model is not trained
        """
        # Extract probabilities
        biomarker_stage = biomarker_result.get('predicted_stage', 'Advanced')
        biomarker_conf = biomarker_result.get('confidence', 50) / 100

        image_pred = image_result.get('prediction', 'normal')
        image_conf = image_result.get('confidence', 50) / 100

        # Simple weighted ensemble
        # Give more weight to image analysis for cancer detection
        image_weight = 0.6
        biomarker_weight = 0.4

        # Cancer detection logic - if image shows tumor with good confidence, it's cancer
        image_cancer = image_pred == "pancreatic_tumor" and image_conf > 0.65
        
        # Combined confidence for cancer detection
        cancer_confidence = (image_conf * image_weight) + (biomarker_conf * biomarker_weight)
        
        # Cancer is detected if image shows tumor OR combined confidence is high
        cancer_detected = image_cancer or cancer_confidence > 0.65

        # Stage prediction based on biomarker analysis
        # If biomarker says Early, use Early; otherwise Advanced
        if biomarker_stage == "Early":
            stage_pred = "Early"
            stage_conf = biomarker_conf
        else:
            stage_pred = "Advanced"
            stage_conf = biomarker_conf

        return {
            "cancer_detected": "Yes" if cancer_detected else "No",
            "cancer_confidence": round(cancer_confidence * 100, 2),
            "stage_prediction": stage_pred,
            "stage_confidence": round(stage_conf * 100, 2),
            "fusion_model_used": False,
            "method": "weighted_ensemble"
        }

    def save_fusion_model(self):
        """Save the trained fusion model and scaler"""
        try:
            if self.fusion_model:
                self.fusion_model.save(self.FUSION_MODEL_PATH)
                print(f"Fusion model saved to {self.FUSION_MODEL_PATH}")

            if self.scaler:
                joblib.dump(self.scaler, self.SCALER_PATH)
                print(f"Fusion scaler saved to {self.SCALER_PATH}")

        except Exception as e:
            print(f"Error saving fusion model: {str(e)}")

# Global fusion predictor instance
fusion_predictor = FusionModel()

if __name__ == "__main__":
    print("Pancreatic Cancer Fusion Model")
    print("=" * 40)

    # Test the fusion predictor
    predictor = FusionModel()

    print(f"Biomarker models: {['logistic_regression', 'svm', 'random_forest', 'xgboost']}")
    print(f"Image models: {predictor.image_predictor.get_available_models()}")
    print(f"Fusion model trained: {predictor.is_trained}")

    # Test with sample data
    sample_biomarker_data = {
        "model": "logistic_regression",
        "case_id": "TCGA-FUSION-001",
        "demographic.age_at_index": 65,
        "diagnoses.tumor_grade": "G3",
        "demographic.gender": "male",
        "demographic.race": "white",
        "pathology_details.tumor_largest_dimension_diameter": 3.5,
        "pathology_details.lymph_nodes_positive": 2,
        "pathology_details.perineural_invasion_present": "Yes",
        "pathology_details.vascular_invasion_present": "No",
        "exposures.alcohol_history": "Yes",
        "exposures.tobacco_smoking_status": "Former Smoker",
        "exposures.pack_years_smoked": 40,
        "family_histories.relative_with_cancer_history": "no"
    }

    sample_image_path = "DATASET/test/test/pancreatic_tumor/1-001.jpg"

    if os.path.exists(sample_image_path):
        print(f"\nTesting fusion prediction with sample data...")

        try:
            result = predictor.predict_fusion(sample_biomarker_data, sample_image_path)

            if 'error' not in result:
                fusion = result['fusion_prediction']
                print("Fusion prediction successful!")
                print(f"Cancer Detected: {fusion['cancer_detected']}")
                print(f"Cancer Confidence: {fusion['cancer_confidence']}%")
                print(f"Stage Prediction: {fusion['stage_prediction']}")
                print(f"Stage Confidence: {fusion['stage_confidence']}%")
                print(f"Fusion Model Used: {fusion['fusion_model_used']}")
            else:
                print(f"Test failed: {result['error']}")

        except Exception as e:
            print(f"Test failed: {str(e)}")
    else:
        print("No test image found for testing")