"""
Pancreatic Cancer AI Consultant
Advanced AI system providing doctor-level insights and recommendations
Powered entirely by Gemini AI for dynamic, context-aware responses
"""

import json
from typing import Dict, List, Any, Optional
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

GEMINI_AVAILABLE = False
genai_module = None

try:
    import google.generativeai as genai_module
    GEMINI_AVAILABLE = True
except ImportError:
    pass


class PancreaticCancerConsultant:
    """
    Expert AI consultant specialized in pancreatic cancer analysis
    Provides comprehensive medical recommendations using Gemini AI
    """
    
    def __init__(self):
        self.expertise_areas = [
            "Pancreatic Cancer Detection",
            "Tumor Classification",
            "Risk Assessment",
            "Clinical Recommendations",
            "Follow-up Protocols"
        ]
        
        # Risk thresholds for classification
        self.risk_thresholds = {
            'critical': 0.85,
            'high': 0.70,
            'moderate': 0.60,
            'low': 0.50,
        }
        
        # Initialize Gemini
        self.gemini_model = self._initialize_gemini()
    
    def _initialize_gemini(self):
        """Initialize Gemini AI model"""
        if not GEMINI_AVAILABLE or genai_module is None:
            print("[AI Consultant] ⚠️ Gemini not available")
            return None
        
        try:
            api_key = os.getenv('AIzaSyDJlkXKB6UnbP5Z49nFraJMO4Gi7QTQrdk')
            if not api_key:
                print("[AI Consultant] ⚠️ GEMINI_API_KEY not set")
                return None
            
            genai_module.configure(api_key=api_key)
            return genai_module.GenerativeModel('gemini-2.5-flash')
        except Exception as e:
            print(f"[AI Consultant] ❌ Failed to initialize Gemini: {e}")
            return None
    
    def _call_gemini(self, prompt: str) -> Optional[str]:
        """Call Gemini AI with a prompt"""
        if not self.gemini_model:
            print("[AI Consultant] ⚠️ Gemini model not available")
            return None
        
        try:
            response = self.gemini_model.generate_content(prompt)
            if response and response.text:
                return response.text
            return None
        except Exception as e:
            print(f"[AI Consultant] ❌ Gemini error: {e}")
            return None
    
    def generate_clinical_insights(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generate comprehensive clinical insights from analysis data using Gemini AI
        """
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        insights = {
            'timestamp': datetime.now().isoformat(),
            'analysis_summary': self._summarize_analysis(analysis_data),
            'clinical_recommendations': self._generate_recommendations(analysis_data),
            'risk_assessment': self._assess_risk(analysis_data),
            'follow_up_protocol': self._create_follow_up_protocol(analysis_data),
            'differential_diagnosis': self._suggest_differential_diagnosis(analysis_data),
            'imaging_findings': self._analyze_imaging(analysis_data),
            'biomarker_analysis': self._analyze_biomarkers(analysis_data),
            'staging_assessment': self._assess_staging(analysis_data),
            'treatment_considerations': self._treatment_considerations(analysis_data),
            'patient_counseling_points': self._patient_counseling(analysis_data)
        }
        return insights
    
    def _summarize_analysis(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """Summarize the analysis in doctor-level language using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are an expert radiologist and oncologist. Provide a professional medical summary of this pancreatic cancer AI analysis:

AI Prediction: {prediction}
Confidence Level: {confidence:.1%}

Generate a concise, doctor-level summary including:
1. Primary finding (tumor detected or normal)
2. Key observations
3. Risk stratification
4. Recommended next steps

Keep it professional and actionable.
        """
        
        summary_text = self._call_gemini(prompt)
        
        return {
            'summary': summary_text or f"AI Analysis: {prediction} (Confidence: {confidence:.1%})",
            'prediction': prediction,
            'confidence': confidence
        }
    
    def _generate_recommendations(self, analysis_data: Dict[str, Any]) -> List[Dict[str, str]]:
        """Generate point-by-point clinical recommendations using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are an expert oncologist. Generate clinical recommendations for this pancreatic cancer case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide 5-8 prioritized recommendations in JSON format:
[
  {{
    "priority": "URGENT|HIGH|MODERATE|ROUTINE",
    "point": "Short title",
    "detail": "Detailed action",
    "rationale": "Why this is important"
  }}
]

Focus on actionable, evidence-based recommendations.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            recommendations = json.loads(response_text)
            return recommendations if isinstance(recommendations, list) else []
        except:
            return [{
                'priority': 'HIGH',
                'point': 'Specialist Consultation',
                'detail': response_text or 'Consult with oncology team for personalized recommendations',
                'rationale': 'Professional medical evaluation required'
            }]
    
    def _assess_risk(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """Comprehensive risk assessment using Gemini AI"""
        confidence = self._get_primary_confidence(analysis_data)
        prediction = self._get_primary_prediction(analysis_data)
        
        prompt = f"""
You are an expert oncologist. Provide a comprehensive risk assessment for this pancreatic cancer case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide assessment in JSON format:
{{
  "overall_risk_level": "CRITICAL|HIGH|MODERATE|LOW",
  "confidence_score": {confidence},
  "mortality_risk": {{"1_year": "X%", "3_year": "Y%", "5_year": "Z%"}},
  "treatment_response_prediction": "description",
  "complications_risk": "description",
  "prognosis": "description"
}}
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return {
                'overall_risk_level': self._get_risk_level(confidence),
                'confidence_score': confidence,
                'mortality_risk': {'1_year': 'Pending', '3_year': 'Pending', '5_year': 'Pending'},
                'treatment_response_prediction': response_text or 'Requires specialist evaluation',
                'complications_risk': 'Requires specialist evaluation',
                'prognosis': 'Requires specialist evaluation'
            }
    
    def _create_follow_up_protocol(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create personalized follow-up protocol using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are an expert oncologist. Create a personalized follow-up protocol for this pancreatic cancer case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide follow-up protocol in JSON format:
{{
  "immediate_actions": ["action1", "action2"],
  "short_term": {{"interval": "timeframe", "actions": ["action1", "action2"]}},
  "ongoing": {{"interval": "timeframe", "monitoring": ["item1", "item2"]}}
}}

Be specific and actionable.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return {
                'immediate_actions': ['Specialist consultation'],
                'short_term': {'interval': '1-2 weeks', 'actions': ['Staging workup']},
                'ongoing': {'interval': 'Per specialist recommendation', 'monitoring': ['Clinical assessment']}
            }
    
    def _suggest_differential_diagnosis(self, analysis_data: Dict[str, Any]) -> List[Dict[str, str]]:
        """Suggest differential diagnoses using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are an expert radiologist and pathologist. Suggest differential diagnoses for this pancreatic imaging case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide 3-4 differential diagnoses in JSON format:
[
  {{"diagnosis": "name", "likelihood": "Most likely|Consider|Less likely", "notes": "brief explanation"}}
]

Be clinically relevant and evidence-based.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return [
                {'diagnosis': 'Pancreatic Ductal Adenocarcinoma', 'likelihood': 'Most likely', 'notes': 'Most common pancreatic malignancy'},
                {'diagnosis': 'Benign lesion', 'likelihood': 'Consider', 'notes': 'Requires further evaluation'}
            ]
    
    def _analyze_imaging(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """Detailed imaging analysis using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are an expert radiologist. Provide detailed imaging analysis for this pancreatic CT/MRI case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide analysis in JSON format:
{{
  "pancreatic_assessment": {{"parenchyma": "description", "main_duct": "description", "contour": "description"}},
  "adjacent_structures": {{"vessels": "description", "liver": "description", "peritoneum": "description"}},
  "lymph_nodes": {{"regional": "description", "distant": "description"}}
}}

Be specific and radiologically accurate.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return {
                'pancreatic_assessment': {'parenchyma': 'Requires specialist review', 'main_duct': 'Requires specialist review', 'contour': 'Requires specialist review'},
                'adjacent_structures': {'vessels': 'Requires specialist review', 'liver': 'Requires specialist review', 'peritoneum': 'Requires specialist review'},
                'lymph_nodes': {'regional': 'Requires specialist review', 'distant': 'Requires specialist review'}
            }
    
    def _analyze_biomarkers(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze biomarker data using Gemini AI"""
        biomarker_data = analysis_data.get('biomarker_data', {})
        
        prompt = f"""
You are an expert oncologist. Analyze biomarkers for this pancreatic cancer case:

Biomarker Data: {biomarker_data if biomarker_data else 'Not provided'}

Provide biomarker analysis in JSON format:
{{
  "ca_19_9": {{"status": "Normal|Elevated|Pending", "significance": "clinical significance"}},
  "cea": {{"status": "Normal|Elevated|Pending", "significance": "clinical significance"}},
  "imaging_biomarkers": {{"texture_analysis": "description", "radiomics": "description"}}
}}

Include clinical interpretation.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return {
                'ca_19_9': {'status': 'Pending', 'significance': 'Key biomarker for pancreatic cancer monitoring'},
                'cea': {'status': 'Pending', 'significance': 'Supportive biomarker'},
                'imaging_biomarkers': {'texture_analysis': 'AI-derived features', 'radiomics': 'Emerging prognostic tool'}
            }
    
    def _assess_staging(self, analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """TNM staging assessment using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are an expert oncologist. Provide TNM staging assessment for this pancreatic cancer case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide staging assessment in JSON format:
{{
  "stage_estimate": "Stage I-IV estimate",
  "note": "Important clinical note",
  "tnm_pending": "What additional information is needed"
}}

Be evidence-based and clinically relevant.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return {
                'stage_estimate': 'Requires complete staging workup',
                'note': 'Final staging requires imaging, labs, and tissue diagnosis',
                'tnm_pending': 'TNM staging: Tumor size/location (T), lymph node status (N), metastatic disease (M)'
            }
    
    def _treatment_considerations(self, analysis_data: Dict[str, Any]) -> List[Dict[str, str]]:
        """Treatment considerations using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are an expert oncologist. Provide treatment considerations for this pancreatic cancer case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide 4-6 treatment options in JSON format:
[
  {{"option": "treatment name", "indication": "when to use", "details": "description"}}
]

Include evidence-based options and clinical rationale.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return [
                {'option': 'Specialist Consultation', 'indication': 'All cases', 'details': 'Multidisciplinary team evaluation required'},
                {'option': 'Staging Workup', 'indication': 'All cases', 'details': 'Complete imaging and labs for treatment planning'}
            ]
    
    def _patient_counseling(self, analysis_data: Dict[str, Any]) -> List[str]:
        """Key points for patient counseling using Gemini AI"""
        prediction = self._get_primary_prediction(analysis_data)
        confidence = self._get_primary_confidence(analysis_data)
        
        prompt = f"""
You are a compassionate oncologist. Provide patient counseling points for this pancreatic cancer case:

AI Prediction: {prediction}
Confidence: {confidence:.1%}

Provide 5-8 key counseling points as a JSON array of strings:
["point 1", "point 2", ...]

Be empathetic, clear, and actionable. Avoid medical jargon.
        """
        
        response_text = self._call_gemini(prompt)
        
        try:
            return json.loads(response_text)
        except:
            return [
                'Your healthcare team will discuss your diagnosis and treatment options with you',
                'Ask your doctor any questions you have about your condition and treatment',
                'Support services are available to help you through this process',
                'Maintain open communication with your medical team'
            ]
    
    def answer_question(self, question: str, analysis_data: Optional[Dict[str, Any]] = None) -> Dict[str, str]:
        """Answer medical questions about pancreatic cancer using Gemini AI"""
        response = {
            'question': question,
            'answer': '',
            'category': 'Medical Query',
            'source': 'Gemini AI'
        }
        
        # Determine category from question
        question_lower = question.lower()
        if any(word in question_lower for word in ['what', 'define', 'explain', 'is']):
            response['category'] = 'Disease Understanding'
        elif any(word in question_lower for word in ['symptom', 'sign', 'present', 'warning']):
            response['category'] = 'Symptoms'
        elif any(word in question_lower for word in ['diagnose', 'test', 'biopsy', 'imaging']):
            response['category'] = 'Diagnosis'
        elif any(word in question_lower for word in ['treat', 'surgery', 'chemotherapy', 'therapy']):
            response['category'] = 'Treatment'
        elif any(word in question_lower for word in ['prognosis', 'survival', 'outcome', 'chance']):
            response['category'] = 'Prognosis'
        elif any(word in question_lower for word in ['prevent', 'risk', 'lifestyle', 'smoking']):
            response['category'] = 'Prevention'
        elif any(word in question_lower for word in ['side effect', 'toxicity', 'adverse', 'nausea']):
            response['category'] = 'Side Effects'
        elif any(word in question_lower for word in ['recurrence', 'follow-up', 'monitor', 'surveillance']):
            response['category'] = 'Follow-up'
        
        # Use Gemini for all questions
        prompt = f"""
You are an expert medical consultant specializing in pancreatic cancer. Answer this patient/doctor question:

Question: {question}

Provide a clear, evidence-based, and compassionate answer. Include:
- Direct answer to the question
- Key clinical points
- When to seek professional medical care if applicable

Keep it concise but comprehensive.
        """
        
        answer_text = self._call_gemini(prompt)
        response['answer'] = answer_text or f"I can help answer your question about: {question}. Please consult with your healthcare team for personalized medical advice."
        
        return response
    
    # Helper methods
    def _get_primary_prediction(self, analysis_data: Dict[str, Any]) -> str:
        """Extract primary prediction"""
        if analysis_data.get('fusion_prediction', {}).get('cancer_detected'):
            return analysis_data['fusion_prediction']['cancer_detected']
        elif analysis_data.get('prediction_result', {}).get('prediction'):
            return analysis_data['prediction_result']['prediction']
        elif analysis_data.get('prediction_simple'):
            return analysis_data['prediction_simple']
        return 'Unknown'
    
    def _get_primary_confidence(self, analysis_data: Dict[str, Any]) -> float:
        """Extract primary confidence"""
        if analysis_data.get('fusion_prediction', {}).get('cancer_confidence'):
            return analysis_data['fusion_prediction']['cancer_confidence']
        elif analysis_data.get('prediction_result', {}).get('confidence'):
            return analysis_data['prediction_result']['confidence']
        elif analysis_data.get('confidence'):
            return analysis_data['confidence']
        return 0.0
    
    def _get_risk_level(self, confidence: float) -> str:
        """Get risk level description"""
        if confidence >= self.risk_thresholds['critical']:
            return 'CRITICAL'
        elif confidence >= self.risk_thresholds['high']:
            return 'HIGH'
        elif confidence >= self.risk_thresholds['moderate']:
            return 'MODERATE'
        elif confidence >= self.risk_thresholds['low']:
            return 'LOW'
        else:
            return 'MINIMAL'


# Initialize consultant
pancreatic_consultant = PancreaticCancerConsultant()
