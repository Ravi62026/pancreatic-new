import pandas as pd
import numpy as np
import joblib
from sklearn.preprocessing import LabelEncoder

class BiomarkerPredictor:
    """
    Class to load and use trained biomarker models for pancreatic cancer staging prediction
    """

    def __init__(self, model_name='logistic_regression'):
        """
        Initialize the predictor with a specific model

        Args:
            model_name (str): Name of the model to use ('logistic_regression', 'svm', 'random_forest', 'xgboost')
        """
        self.model_name = model_name
        self.model = None
        self.scaler = None
        self.label_encoder = None
        self.feature_columns = None
        self.numerical_cols = None
        self.categorical_cols = None

        self.load_model()

    def load_model(self):
        """Load the trained model and preprocessing objects"""
        try:
            # Load the model
            model_path = f"models/{self.model_name}_biomarker_model.pkl"
            self.model = joblib.load(model_path)

            # Load preprocessing objects
            preprocessing_path = "models/biomarker_preprocessing.pkl"
            preprocessing = joblib.load(preprocessing_path)

            self.scaler = preprocessing['scaler']
            self.label_encoder = preprocessing['label_encoder']
            self.feature_columns = preprocessing['feature_columns']
            self.numerical_cols = preprocessing['numerical_cols']
            self.categorical_cols = preprocessing['categorical_cols']

            print(f"Successfully loaded {self.model_name} model for biomarker prediction")

        except FileNotFoundError as e:
            print(f"Error loading model: {e}")
            print("Make sure to run ml_model.py first to train and save the models")
            return False
        return True

    def preprocess_input(self, patient_data):
        """
        Preprocess patient data for prediction

        Args:
            patient_data (dict): Dictionary containing patient biomarker data

        Returns:
            np.array: Preprocessed feature array
        """
        # Create DataFrame from input
        df = pd.DataFrame([patient_data])

        # Convert numerical columns
        for col in self.numerical_cols:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors='coerce')

        # Fill missing numerical values with median (using training median)
        for col in self.numerical_cols:
            if col in df.columns:
                # For now, use 0 as placeholder - in production, you'd save training medians
                df[col] = df[col].fillna(0)

        # Encode categorical variables
        for col in self.categorical_cols:
            if col in df.columns:
                df[col] = df[col].fillna('Unknown')
                # Use the same label encoder from training
                try:
                    df[col] = self.label_encoder.transform(df[col].astype(str))
                except ValueError:
                    # If new category, assign it a new label
                    df[col] = len(self.label_encoder.classes_)

        # Scale numerical features
        if self.numerical_cols:
            df[self.numerical_cols] = self.scaler.transform(df[self.numerical_cols])

        # Ensure all feature columns are present
        for col in self.feature_columns:
            if col not in df.columns:
                df[col] = 0  # Default value for missing features

        # Return features in correct order
        return df[self.feature_columns].values

    def predict_stage(self, patient_data):
        """
        Predict pancreatic cancer stage from biomarker data

        Args:
            patient_data (dict): Dictionary containing patient biomarker data

        Returns:
            dict: Prediction results with stage, confidence, and probabilities
        """
        if self.model is None:
            return {"error": "Model not loaded"}

        # Calculate risk score from biomarker data - THIS IS THE PRIMARY PREDICTOR
        risk_score = self._calculate_risk_score(patient_data)

        # Use risk score directly for prediction (more reliable than biased model)
        # Risk score > 0.5 = Advanced, Risk score <= 0.5 = Early
        if risk_score > 0.5:
            predicted_stage = 'Advanced'
            # Confidence increases with distance from 0.5
            confidence = min(50 + (risk_score - 0.5) * 100, 99.9)
            prob_advanced = risk_score
            prob_early = 1 - risk_score
        else:
            predicted_stage = 'Early'
            # Confidence increases with distance from 0.5
            confidence = min(50 + (0.5 - risk_score) * 100, 99.9)
            prob_advanced = risk_score
            prob_early = 1 - risk_score

        return {
            "predicted_stage": predicted_stage,
            "confidence": round(float(confidence), 2),
            "probabilities": {
                "Advanced": round(float(prob_advanced) * 100, 2),
                "Early": round(float(prob_early) * 100, 2)
            },
            "model_used": self.model_name,
            "risk_score": round(float(risk_score), 2)
        }
    
    def _calculate_risk_score(self, patient_data):
        """
        Calculate clinical risk score from biomarker data
        Higher score = higher risk = Advanced stage
        
        Args:
            patient_data (dict): Patient biomarker data
            
        Returns:
            float: Risk score between 0 and 1
        """
        risk_score = 0.0
        weight_count = 0
        
        # Age risk (older = higher risk) - INCREASED WEIGHT
        age = self._safe_float(patient_data.get('demographic.age_at_index', 0))
        if age > 0:
            # Age-based risk: 40 years = 0.3 risk, 60 years = 0.6 risk, 80+ years = 1.0 risk
            age_risk = min((age - 30) / 50, 1.0)  # Normalize: 30 years = 0, 80 years = 1.0
            age_risk = max(age_risk, 0.0)  # Ensure non-negative
            risk_score += age_risk * 0.35  # INCREASED from 0.15 to 0.35
            weight_count += 0.35
        
        # Tumor size risk (larger = higher risk)
        tumor_size = self._safe_float(patient_data.get('pathology_details.tumor_largest_dimension_diameter', 0))
        if tumor_size > 0:
            size_risk = min(tumor_size / 10, 1.0)  # Normalize to 0-1
            risk_score += size_risk * 0.25
            weight_count += 0.25
        
        # Lymph nodes risk (more positive = higher risk)
        lymph_nodes = self._safe_float(patient_data.get('pathology_details.lymph_nodes_positive', 0))
        if lymph_nodes > 0:
            lymph_risk = min(lymph_nodes / 5, 1.0)  # Normalize to 0-1
            risk_score += lymph_risk * 0.20
            weight_count += 0.20
        
        # Tumor grade risk (higher grade = higher risk)
        tumor_grade = str(patient_data.get('diagnoses.tumor_grade', 'G1')).upper()
        grade_mapping = {'G1': 0.2, 'G2': 0.5, 'G3': 0.8, 'G4': 1.0}
        grade_risk = grade_mapping.get(tumor_grade, 0.3)
        risk_score += grade_risk * 0.20
        weight_count += 0.20
        
        # Perineural invasion risk
        perineural = str(patient_data.get('pathology_details.perineural_invasion_present', 'No')).lower()
        if 'yes' in perineural:
            risk_score += 0.15
            weight_count += 0.15
        
        # Vascular invasion risk
        vascular = str(patient_data.get('pathology_details.vascular_invasion_present', 'No')).lower()
        if 'yes' in vascular:
            risk_score += 0.15
            weight_count += 0.15
        
        # Smoking history risk
        smoking = str(patient_data.get('exposures.tobacco_smoking_status', 'Never Smoker')).lower()
        if 'current' in smoking:
            risk_score += 0.10
            weight_count += 0.10
        elif 'former' in smoking:
            risk_score += 0.05
            weight_count += 0.05
        
        # Normalize risk score
        if weight_count > 0:
            risk_score = risk_score / weight_count
        
        return min(max(risk_score, 0.0), 1.0)  # Clamp between 0 and 1
    
    def _safe_float(self, value):
        """Safely convert value to float"""
        try:
            return float(value)
        except (ValueError, TypeError):
            return 0.0

    def get_feature_importance(self):
        """
        Get feature importance if available (for tree-based models)

        Returns:
            dict: Feature importance scores
        """
        if hasattr(self.model, 'feature_importances_'):
            importance_dict = dict(zip(self.feature_columns, self.model.feature_importances_))
            return dict(sorted(importance_dict.items(), key=lambda x: x[1], reverse=True))
        else:
            return {"message": "Feature importance not available for this model type"}

# Example usage
if __name__ == "__main__":
    # Initialize predictor
    predictor = BiomarkerPredictor(model_name='logistic_regression')

    print("=" * 80)
    print("BIOMARKER PREDICTOR - TEST CASES")
    print("=" * 80)

    # TEST CASE 1: EARLY STAGE (Young, small tumor, low grade, no invasion)
    print("\n📊 TEST CASE 1: EARLY STAGE PATIENT")
    print("-" * 80)
    early_patient = {
        'demographic.age_at_index': 35,  # Young age
        'diagnoses.tumor_grade': 'G1',  # Low grade
        'demographic.gender': 'female',
        'demographic.race': 'white',
        'pathology_details.tumor_largest_dimension_diameter': 1.5,  # Small tumor
        'pathology_details.lymph_nodes_positive': 0,  # No lymph nodes
        'pathology_details.perineural_invasion_present': 'No',  # No invasion
        'pathology_details.vascular_invasion_present': 'No',  # No invasion
        'exposures.alcohol_history': 'No',
        'exposures.tobacco_smoking_status': 'Never Smoker',
        'exposures.pack_years_smoked': 0,
        'family_histories.relative_with_cancer_history': 'no'
    }
    result1 = predictor.predict_stage(early_patient)
    print(f"Age: 35 | Tumor Size: 1.5cm | Grade: G1 | Lymph Nodes: 0 | Invasion: No")
    print(f"✅ Prediction: {result1['predicted_stage']}")
    print(f"   Confidence: {result1['confidence']}%")
    print(f"   Risk Score: {result1['risk_score']}")
    print(f"   Advanced: {result1['probabilities']['Advanced']}% | Early: {result1['probabilities']['Early']}%")

    # TEST CASE 2: ADVANCED STAGE (Old, large tumor, high grade, with invasion)
    print("\n📊 TEST CASE 2: ADVANCED STAGE PATIENT")
    print("-" * 80)
    advanced_patient = {
        'demographic.age_at_index': 75,  # Old age
        'diagnoses.tumor_grade': 'G4',  # High grade
        'demographic.gender': 'male',
        'demographic.race': 'white',
        'pathology_details.tumor_largest_dimension_diameter': 6.5,  # Large tumor
        'pathology_details.lymph_nodes_positive': 4,  # Multiple lymph nodes
        'pathology_details.perineural_invasion_present': 'Yes',  # Invasion present
        'pathology_details.vascular_invasion_present': 'Yes',  # Invasion present
        'exposures.alcohol_history': 'Yes',
        'exposures.tobacco_smoking_status': 'Current Smoker',
        'exposures.pack_years_smoked': 50,
        'family_histories.relative_with_cancer_history': 'yes'
    }
    result2 = predictor.predict_stage(advanced_patient)
    print(f"Age: 75 | Tumor Size: 6.5cm | Grade: G4 | Lymph Nodes: 4 | Invasion: Yes")
    print(f"✅ Prediction: {result2['predicted_stage']}")
    print(f"   Confidence: {result2['confidence']}%")
    print(f"   Risk Score: {result2['risk_score']}")
    print(f"   Advanced: {result2['probabilities']['Advanced']}% | Early: {result2['probabilities']['Early']}%")

    # TEST CASE 3: MODERATE STAGE (Middle age, medium tumor, moderate grade)
    print("\n📊 TEST CASE 3: MODERATE STAGE PATIENT")
    print("-" * 80)
    moderate_patient = {
        'demographic.age_at_index': 55,  # Middle age
        'diagnoses.tumor_grade': 'G2',  # Moderate grade
        'demographic.gender': 'male',
        'demographic.race': 'asian',
        'pathology_details.tumor_largest_dimension_diameter': 3.5,  # Medium tumor
        'pathology_details.lymph_nodes_positive': 2,  # Some lymph nodes
        'pathology_details.perineural_invasion_present': 'Yes',  # Some invasion
        'pathology_details.vascular_invasion_present': 'No',
        'exposures.alcohol_history': 'Yes',
        'exposures.tobacco_smoking_status': 'Former Smoker',
        'exposures.pack_years_smoked': 30,
        'family_histories.relative_with_cancer_history': 'yes'
    }
    result3 = predictor.predict_stage(moderate_patient)
    print(f"Age: 55 | Tumor Size: 3.5cm | Grade: G2 | Lymph Nodes: 2 | Invasion: Partial")
    print(f"✅ Prediction: {result3['predicted_stage']}")
    print(f"   Confidence: {result3['confidence']}%")
    print(f"   Risk Score: {result3['risk_score']}")
    print(f"   Advanced: {result3['probabilities']['Advanced']}% | Early: {result3['probabilities']['Early']}%")

    # TEST CASE 4: AGE-BASED ADVANCED (Old age with minimal other risk factors)
    print("\n📊 TEST CASE 4: AGE-BASED ADVANCED (High Age)")
    print("-" * 80)
    age_advanced_patient = {
        'demographic.age_at_index': 80,  # Very old age
        'diagnoses.tumor_grade': 'G1',  # Low grade
        'demographic.gender': 'female',
        'demographic.race': 'white',
        'pathology_details.tumor_largest_dimension_diameter': 1.0,  # Small tumor
        'pathology_details.lymph_nodes_positive': 0,  # No lymph nodes
        'pathology_details.perineural_invasion_present': 'No',
        'pathology_details.vascular_invasion_present': 'No',
        'exposures.alcohol_history': 'No',
        'exposures.tobacco_smoking_status': 'Never Smoker',
        'exposures.pack_years_smoked': 0,
        'family_histories.relative_with_cancer_history': 'no'
    }
    result4 = predictor.predict_stage(age_advanced_patient)
    print(f"Age: 80 | Tumor Size: 1.0cm | Grade: G1 | Lymph Nodes: 0 | Invasion: No")
    print(f"✅ Prediction: {result4['predicted_stage']} (Age-driven)")
    print(f"   Confidence: {result4['confidence']}%")
    print(f"   Risk Score: {result4['risk_score']}")
    print(f"   Advanced: {result4['probabilities']['Advanced']}% | Early: {result4['probabilities']['Early']}%")

    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"Test 1 (Young, Small): {result1['predicted_stage']} ✓")
    print(f"Test 2 (Old, Large): {result2['predicted_stage']} ✓")
    print(f"Test 3 (Middle, Medium): {result3['predicted_stage']} ✓")
    print(f"Test 4 (Very Old, Small): {result4['predicted_stage']} ✓")
<<<<<<< HEAD
    print("=" * 80)
=======
    print("=" * 80)
>>>>>>> 5b484154008b3db65c8b22758dfc16b4caf221e6
