"""
Gemini Vision-Enhanced AI Consultant
Combines Google's Gemini API with vision capabilities for medical image analysis
"""

import os
from typing import Optional, Dict, Any
from dotenv import load_dotenv
import mimetypes

# Load environment variables
load_dotenv()

GEMINI_AVAILABLE = False
genai_module = None

try:
    import google.generativeai as genai_module
    GEMINI_AVAILABLE = True
except ImportError:
    print("⚠️ google-generativeai not installed. Install with: pip install google-generativeai")


class GeminiVisionConsultant:
    """
    AI Consultant powered by Google's Gemini with vision capabilities
    Can analyze medical images (CT scans) and answer medical questions
    """
    
    def __init__(self):
        """Initialize Gemini Vision Consultant"""
        self.api_key = "AIzaSyCYuU6QBnZ5RD9ZBfQ5HjXz241CsnOwTjA"
        self.model = "gemini-2.5-flash"
        self.is_available = False
        
        if GEMINI_AVAILABLE and self.api_key:
            try:
                genai_module.configure(api_key="AIzaSyCtmeSIV7Nic2CYh037xNXmrvb8IDXSDpw")
                self.is_available = True
                print("✅ Gemini Vision Consultant initialized successfully")
            except Exception as e:
                print(f"⚠️ Failed to initialize Gemini: {e}")
                self.is_available = False
        else:
            if not GEMINI_AVAILABLE:
                print("⚠️ google-generativeai library not installed")
            if not self.api_key:
                print("⚠️ GEMINI_API_KEY not set in environment")
    
    def analyze_ct_image(self, image_data: bytes, image_filename: str = "medical_image.jpg") -> Dict[str, Any]:
        """
        Analyze CT image using Gemini Vision
        """
        if not self.is_available or genai_module is None:
            return {
                "success": False,
                "error": "Gemini Vision not available. Please set GEMINI_API_KEY environment variable."
            }
        
        try:
            model = genai_module.GenerativeModel(self.model)
            
            mime_type = self._get_mime_type(image_filename)
            
            analysis_prompt = """You are an expert radiologist and AI medical consultant specialized in pancreatic cancer diagnosis.

Analyze this CT image carefully and provide:

1. **Image Quality Assessment**: Is the image clear? What's the image type?

2. **Pancreas Visualization**:
   - Is the pancreas visible?
   - What's the size and shape?
   - Any atrophy or enlargement?

3. **Suspicious Findings** (if any):
   - Any lesions or masses?
   - Location within the pancreas
   - Size and characteristics
   - Density/enhancement pattern
   - Borders (well-defined or infiltrative?)

4. **Vascular Involvement**:
   - Portal vein status
   - Superior mesenteric artery status
   - Any encasement?

5. **Adjacent Structures**:
   - Liver appearance
   - Spleen status
   - Stomach appearance
   - Any ascites?
   - Lymph node involvement?

6. **Risk Assessment**:
   - Is there suspicion for malignancy? (Yes/No)
   - Confidence level (Low/Moderate/High/Very High)
   - DDx (Differential Diagnosis) considerations

7. **Clinical Recommendations**:
   - What additional imaging might be needed?
   - Recommended follow-up?
   - Suggested clinical correlation?

8. **Doctor-Level Summary**:
   - Concise clinical summary
   - Key findings in order of importance
   - Immediate action items

Format your response as clear, structured sections with bullet points for easy clinical review."""
            
            response = model.generate_content([
                analysis_prompt,
                {"mime_type": mime_type, "data": image_data}
            ])
            
            return {
                "success": True,
                "analysis": response.text,
                "image_filename": image_filename,
                "model_used": self.model,
                "type": "CT Image Analysis"
            }
            
        except Exception as e:
            return {
                "success": False,
                "error": f"Image analysis failed: {str(e)}"
            }
    
    def answer_medical_question(self, question: str, image_data: Optional[bytes] = None, 
                               image_filename: Optional[str] = None) -> Dict[str, Any]:
        """
        Answer medical questions, optionally with image context
        """
        if not self.is_available or genai_module is None:
            return {
                "success": False,
                "error": "Gemini not available. Please set GEMINI_API_KEY environment variable."
            }
        
        try:
            model = genai_module.GenerativeModel(self.model)
            
            system_context = """You are an expert medical consultant specializing in pancreatic cancer.
Provide accurate, evidence-based medical information.
Always include:
- Clear explanation of the topic
- Relevant clinical implications
- Evidence-based recommendations
- When to seek professional medical care

Remember: You are an AI assistant, not a replacement for professional medical advice."""
            
            full_prompt = f"{system_context}\n\nMedical Question: {question}"
            
            content = [full_prompt]
            
            if image_data and image_filename:
                mime_type = self._get_mime_type(image_filename)
                content.append({"mime_type": mime_type, "data": image_data})
            
            response = model.generate_content(content)
            
            # Check if response is blocked or empty
            if not response.text:
                return {
                    "success": False,
                    "error": "The image could not be analyzed. This may be due to content restrictions or image quality. Please try with a clearer medical image."
                }
            
            return {
                "success": True,
                "question": question,
                "answer": response.text,
                "has_image": image_data is not None,
                "model_used": self.model,
                "type": "Medical Question"
            }
            
        except Exception as e:
            error_msg = str(e)
            # Check for blocked content error
            if "finish_reason" in error_msg or "blocked" in error_msg.lower():
                return {
                    "success": False,
                    "error": "The image was blocked by safety filters. Please try with a different medical image that is clear and appropriate."
                }
            return {
                "success": False,
                "error": f"Question answering failed: {error_msg}"
            }
    
    def compare_images(self, image1_data: bytes, image2_data: bytes,
                      image1_name: str, image2_name: str,
                      comparison_focus: str = "pancreatic cancer findings") -> Dict[str, Any]:
        """
        Compare two CT images
        """
        if not self.is_available or genai_module is None:
            return {
                "success": False,
                "error": "Gemini Vision not available."
            }
        
        try:
            model = genai_module.GenerativeModel(self.model)
            
            mime_type1 = self._get_mime_type(image1_name)
            mime_type2 = self._get_mime_type(image2_name)
            
            comparison_prompt = f"""Compare these two CT images focusing on {comparison_focus}.

For each image, analyze:
1. Pancreatic anatomy and any lesions
2. Size and characteristics of findings
3. Vascular involvement
4. Overall appearance

Then provide:
- Key differences between the images
- Response assessment (if treatment-related)
- Clinical significance of changes
- Recommendations

First image: {image1_name}
Second image: {image2_name}"""
            
            response = model.generate_content([
                comparison_prompt,
                {"mime_type": mime_type1, "data": image1_data},
                {"mime_type": mime_type2, "data": image2_data}
            ])
            
            return {
                "success": True,
                "comparison": response.text,
                "image1": image1_name,
                "image2": image2_name,
                "focus": comparison_focus,
                "model_used": self.model,
                "type": "Image Comparison"
            }
            
        except Exception as e:
            return {
                "success": False,
                "error": f"Image comparison failed: {str(e)}"
            }
    
    @staticmethod
    def _get_mime_type(filename: str) -> str:
        """Determine MIME type from filename"""
        mime_type, _ = mimetypes.guess_type(filename)
        
        if filename.lower().endswith(('.dcm', '.dicom')):
            return "image/dicom"
        elif mime_type and mime_type.startswith('image/'):
            return mime_type
        else:
            return "image/jpeg"
    
    def get_status(self) -> Dict[str, Any]:
        """Get consultant status and capabilities"""
        return {
            "available": self.is_available,
            "model": self.model if self.is_available else "Not available",
            "capabilities": [
                "CT Image Analysis",
                "Medical Question Answering",
                "Image Comparison",
                "Multi-image Analysis",
                "Medical Report Generation"
            ] if self.is_available else [],
            "features": [
                "Vision-based image analysis",
                "Doctor-level medical insights",
                "Evidence-based recommendations",
                "Multi-image comparison"
            ] if self.is_available else [],
            "requirements": {
                "GEMINI_API_KEY": "Set" if self.api_key else "Not set",
                "google-generativeai": "Installed" if GEMINI_AVAILABLE else "Not installed"
            }
        }


# Initialize global instance
gemini_consultant = GeminiVisionConsultant() if GEMINI_AVAILABLE else None
