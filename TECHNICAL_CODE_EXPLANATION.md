# 💻 Technical Code Explanation - Complete System Breakdown

## 📋 Table of Contents
1. [System Architecture Overview](#system-architecture-overview)
2. [Backend Code Structure](#backend-code-structure)
3. [Machine Learning Implementation](#machine-learning-implementation)
4. [Database Operations](#database-operations)
5. [Authentication System](#authentication-system)
6. [API Endpoints](#api-endpoints)
7. [Frontend Architecture](#frontend-architecture)
8. [Email System](#email-system)
9. [Report Generation](#report-generation)
10. [AI Consultants](#ai-consultants)

---

## 🏗️ System Architecture Overview

### **Project Structure**
```
pancreatic-cancer-analysis/
├── main.py                 # Flask application entry point
├── models/                 # Machine learning models
│   ├── biomarker_predictor.py
│   ├── image_predictor.py
│   └── fusion_predictor.py
├── utils/                  # Utility functions
│   └── report_generator.py
├── consultants/            # AI consultants
│   ├── ai_consultant.py
│   └── gemini_vision_consultant.py
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   └── App.jsx
│   └── package.json
├── requirements.txt        # Python dependencies
└── .env                   # Environment variables
```

---

## 🔧 Backend Code Structure

### **Main Flask Application (main.py)**
```python
from flask import Flask, request, jsonify
from flask_jwt_extended import JWTManager, create_access_token, jwt_required
from pymongo import MongoClient
import tensorflow as tf
from datetime import datetime, timedelta

# Initialize Flask app
app = Flask(__name__)
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=1)

# Initialize JWT Manager
jwt = JWTManager(app)

# MongoDB Connection
MONGO_URI = os.getenv('MONGO_URI')
client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
db = client['pancreatic_cancer_db']

# Collections
users_collection = db.users
predictions_collection = db.predictions
verification_tokens_collection = db.verification_tokens
```

**Explanation for Panel:**
> "This is the core Flask application setup. I'm using JWT for secure authentication, MongoDB for scalable data storage, and TensorFlow for machine learning. The modular structure separates concerns - authentication, ML models, and data operations are all isolated."

### **Model Loading and Initialization**
```python
# Load ML Models at startup
try:
    # Biomarker prediction model
    biomarker_predictor = joblib.load('models/biomarker_model.pkl')
    
    # Image analysis models (Ensemble)
    cnn_model = tf.keras.models.load_model('models/enhanced_cnn_model.h5')
    densenet_model = tf.keras.models.load_model('models/enhanced_densenet_model.h5')
    bilstm_model = tf.keras.models.load_model('models/enhanced_bilstm_model.h5')
    
    # Fusion model
    fusion_model = tf.keras.models.load_model('models/fusion_model.h5')
    
    print("✅ ML models loaded successfully")
except Exception as e:
    print(f"❌ Model loading failed: {e}")
```

**Panel Explanation:**
> "I load all 5 machine learning models at application startup for optimal performance. This includes a logistic regression model for biomarkers, three deep learning models (CNN, DenseNet, BiLSTM) for image analysis, and a fusion model that combines both data types. Loading at startup eliminates prediction delays."

---

## 🤖 Machine Learning Implementation

### **Biomarker Analysis Code**
```python
@app.route('/api/predict/biomarker', methods=['POST'])
@jwt_required()
def predict_biomarker():
    """Analyze biomarker values for cancer prediction"""
    try:
        data = request.get_json()
        user_id = get_jwt_identity()
        
        # Extract biomarker values
        biomarker_values = [
            float(data.get('ca_19_9', 0)),
            float(data.get('cea', 0)),
            float(data.get('ca_125', 0)),
            float(data.get('ca_15_3', 0)),
            float(data.get('afp', 0)),
            float(data.get('ca_72_4', 0)),
            float(data.get('cyfra_21_1', 0)),
            float(data.get('scc_ag', 0))
        ]
        
        # Validate input ranges
        if not validate_biomarker_ranges(biomarker_values):
            return jsonify({"error": "Invalid biomarker values"}), 400
        
        # Make prediction using trained model
        prediction_proba = biomarker_predictor.predict_proba([biomarker_values])[0]
        predicted_class = biomarker_predictor.predict([biomarker_values])[0]
        
        # Calculate confidence and risk level
        confidence = float(max(prediction_proba))
        risk_level = calculate_risk_level(predicted_class, confidence)
        
        # Prepare result
        result = {
            "predicted_stage": predicted_class,
            "confidence": round(confidence, 3),
            "risk_level": risk_level,
            "biomarker_analysis": {
                "ca_19_9": {"value": biomarker_values[0], "normal_range": "<37"},
                "cea": {"value": biomarker_values[1], "normal_range": "<3"},
                # ... other biomarkers
            }
        }
        
        # Save to database
        save_prediction_to_db(user_id, "biomarker", result, biomarker_values)
        
        return jsonify({"prediction": result}), 200
        
    except Exception as e:
        logger.error(f"Biomarker prediction error: {e}")
        return jsonify({"error": "Prediction failed"}), 500
```

**Panel Explanation:**
> "This endpoint handles biomarker analysis. I extract 8 biomarker values, validate them against medical ranges, use a trained logistic regression model for prediction, calculate confidence scores, and save results to the database. The JWT authentication ensures only authorized users can access this."### **Im
age Analysis with Ensemble Learning**
```python
@app.route('/api/predict/image', methods=['POST'])
@jwt_required()
def predict_image():
    """Analyze medical images using ensemble of deep learning models"""
    try:
        user_id = get_jwt_identity()
        
        # Handle file upload
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400
        
        file = request.files['image']
        if not allowed_file(file.filename):
            return jsonify({"error": "Invalid file type"}), 400
        
        # Save and preprocess image
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Preprocess image for all models
        processed_image = preprocess_image(filepath)
        
        # Get predictions from all three models
        cnn_pred = cnn_model.predict(processed_image)
        densenet_pred = densenet_model.predict(processed_image)
        bilstm_pred = bilstm_model.predict(processed_image)
        
        # Ensemble prediction using soft voting
        ensemble_pred = (cnn_pred + densenet_pred + bilstm_pred) / 3
        
        # Calculate individual confidences
        cnn_confidence = float(max(cnn_pred[0]))
        densenet_confidence = float(max(densenet_pred[0]))
        bilstm_confidence = float(max(bilstm_pred[0]))
        ensemble_confidence = float(max(ensemble_pred[0]))
        
        # Determine final prediction
        final_prediction = "pancreatic_tumor" if ensemble_pred[0][1] > 0.5 else "normal"
        
        result = {
            "prediction": final_prediction,
            "confidence": round(ensemble_confidence, 3),
            "model_used": "ensemble",
            "individual_predictions": {
                "cnn": {
                    "prediction": "tumor" if cnn_pred[0][1] > 0.5 else "normal",
                    "confidence": round(cnn_confidence, 3)
                },
                "densenet": {
                    "prediction": "tumor" if densenet_pred[0][1] > 0.5 else "normal", 
                    "confidence": round(densenet_confidence, 3)
                },
                "bilstm": {
                    "prediction": "tumor" if bilstm_pred[0][1] > 0.5 else "normal",
                    "confidence": round(bilstm_confidence, 3)
                }
            }
        }
        
        # Save prediction to database
        save_prediction_to_db(user_id, "image", result, filepath)
        
        return jsonify({"prediction": result}), 200
        
    except Exception as e:
        logger.error(f"Image prediction error: {e}")
        return jsonify({"error": "Image analysis failed"}), 500

def preprocess_image(image_path):
    """Preprocess image for model input"""
    from PIL import Image
    import numpy as np
    
    # Load and resize image
    img = Image.open(image_path)
    img = img.resize((224, 224))  # Standard input size
    
    # Convert to RGB if needed
    if img.mode != 'RGB':
        img = img.convert('RGB')
    
    # Convert to numpy array and normalize
    img_array = np.array(img) / 255.0
    
    # Add batch dimension
    img_array = np.expand_dims(img_array, axis=0)
    
    return img_array
```

**Panel Explanation:**
> "This demonstrates ensemble learning in action. I use three different deep learning architectures - CNN for feature extraction, DenseNet for dense connections, and BiLSTM for sequential patterns. Each model analyzes the same image independently, then I combine their predictions using soft voting. This approach achieves higher accuracy than any single model."### **
Fusion Analysis - Multi-Modal AI**
```python
@app.route('/api/predict/fusion', methods=['POST'])
@jwt_required()
def predict_fusion():
    """Combine biomarker and image data for enhanced prediction"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # Extract biomarker data
        biomarker_values = extract_biomarker_values(data)
        
        # Get image analysis results
        image_analysis_id = data.get('image_analysis_id')
        image_result = get_image_analysis_result(image_analysis_id, user_id)
        
        if not image_result:
            return jsonify({"error": "Image analysis not found"}), 400
        
        # Prepare fusion input
        # Combine biomarker values with image features
        biomarker_features = np.array(biomarker_values).reshape(1, -1)
        image_features = np.array([
            image_result['individual_predictions']['cnn']['confidence'],
            image_result['individual_predictions']['densenet']['confidence'],
            image_result['individual_predictions']['bilstm']['confidence']
        ]).reshape(1, -1)
        
        # Concatenate features for fusion model
        fusion_input = np.concatenate([biomarker_features, image_features], axis=1)
        
        # Make fusion prediction
        fusion_pred = fusion_model.predict(fusion_input)
        fusion_confidence = float(max(fusion_pred[0]))
        
        # Determine final result
        cancer_detected = "Yes" if fusion_pred[0][1] > 0.5 else "No"
        
        # Calculate combined risk score
        biomarker_risk = calculate_biomarker_risk(biomarker_values)
        image_risk = image_result['confidence'] if image_result['prediction'] == 'pancreatic_tumor' else 1 - image_result['confidence']
        combined_score = (biomarker_risk + image_risk + fusion_confidence) / 3
        
        result = {
            "cancer_detected": cancer_detected,
            "confidence": round(fusion_confidence, 3),
            "combined_score": round(combined_score, 3),
            "biomarker_contribution": round(biomarker_risk, 3),
            "image_contribution": round(image_risk, 3),
            "fusion_analysis": {
                "biomarker_stage": get_biomarker_stage(biomarker_values),
                "image_prediction": image_result['prediction'],
                "agreement_level": calculate_agreement(biomarker_values, image_result)
            }
        }
        
        # Save fusion result
        save_prediction_to_db(user_id, "fusion", result, {
            "biomarker_values": biomarker_values,
            "image_analysis_id": image_analysis_id
        })
        
        return jsonify({"prediction": result}), 200
        
    except Exception as e:
        logger.error(f"Fusion prediction error: {e}")
        return jsonify({"error": "Fusion analysis failed"}), 500

def calculate_agreement(biomarker_values, image_result):
    """Calculate agreement between biomarker and image analysis"""
    biomarker_stage = get_biomarker_stage(biomarker_values)
    image_pred = image_result['prediction']
    
    # Simple agreement calculation
    if biomarker_stage != "Normal" and image_pred == "pancreatic_tumor":
        return "High Agreement"
    elif biomarker_stage == "Normal" and image_pred == "normal":
        return "High Agreement"
    else:
        return "Low Agreement"
```

**Panel Explanation:**
> "This is the fusion analysis - the most advanced part of my system. It combines biomarker data with image analysis results using a specialized fusion model. I concatenate features from both modalities, feed them to a trained fusion model, and calculate agreement levels between different analysis methods. This multi-modal approach achieves 96% accuracy."---

## 
🗄️ Database Operations

### **MongoDB Schema Design**
```python
# User document structure
user_schema = {
    "_id": "ObjectId",
    "email": "string (unique)",
    "password": "string (hashed with PBKDF2)",
    "firstName": "string",
    "lastName": "string", 
    "isEmailVerified": "boolean",
    "isActive": "boolean",
    "role": "string (default: user)",
    "profile": {
        "phone": "string",
        "organization": "string",
        "department": "string",
        "preferences": {
            "defaultModel": "string",
            "notifications": "boolean"
        }
    },
    "createdAt": "datetime",
    "updatedAt": "datetime",
    "lastLogin": "datetime"
}

# Prediction document structure
prediction_schema = {
    "_id": "ObjectId",
    "user_id": "ObjectId (reference to users)",
    "analysis_type": "string (biomarker/image/fusion)",
    "biomarker_prediction": {
        "predicted_stage": "string",
        "confidence": "number",
        "risk_level": "string",
        "biomarker_values": "object"
    },
    "prediction_result": {
        "prediction": "string",
        "confidence": "number", 
        "model_used": "string",
        "individual_predictions": "object"
    },
    "fusion_prediction": {
        "cancer_detected": "string",
        "confidence": "number",
        "combined_score": "number"
    },
    "timestamp": "datetime",
    "created_at": "datetime"
}
```

### **Database Query Operations**
```python
def save_prediction_to_db(user_id, analysis_type, result, input_data):
    """Save prediction result to MongoDB"""
    try:
        prediction_doc = {
            "user_id": ObjectId(user_id),
            "analysis_type": analysis_type,
            "timestamp": datetime.utcnow(),
            "created_at": datetime.utcnow()
        }
        
        # Add type-specific data
        if analysis_type == "biomarker":
            prediction_doc["biomarker_prediction"] = result
            prediction_doc["prediction_simple"] = "tumor" if result["predicted_stage"] != "Normal" else "normal"
            prediction_doc["cancer_detected"] = "Yes" if result["predicted_stage"] != "Normal" else "No"
            
        elif analysis_type == "image":
            prediction_doc["prediction_result"] = result
            prediction_doc["prediction_simple"] = "tumor" if result["prediction"] == "pancreatic_tumor" else "normal"
            prediction_doc["cancer_detected"] = "Yes" if result["prediction"] == "pancreatic_tumor" else "No"
            
        elif analysis_type == "fusion":
            prediction_doc["fusion_prediction"] = result
            prediction_doc["prediction_simple"] = "tumor" if result["cancer_detected"] == "Yes" else "normal"
            prediction_doc["cancer_detected"] = result["cancer_detected"]
        
        # Insert into database
        result = predictions_collection.insert_one(prediction_doc)
        return str(result.inserted_id)
        
    except Exception as e:
        logger.error(f"Database save error: {e}")
        return None

def get_user_statistics(user_id):
    """Get analysis statistics for specific user"""
    try:
        # Build user-specific query
        base_query = {"user_id": ObjectId(user_id)}
        
        # Count total analyses
        total_analyses = predictions_collection.count_documents(base_query)
        
        # Count tumor cases
        tumor_query = {
            "$and": [
                base_query,
                {"$or": [
                    {"prediction_simple": "tumor"},
                    {"cancer_detected": "Yes"}
                ]}
            ]
        }
        tumor_cases = predictions_collection.count_documents(tumor_query)
        
        # Count normal cases  
        normal_query = {
            "$and": [
                base_query,
                {"$or": [
                    {"prediction_simple": "normal"},
                    {"cancer_detected": "No"}
                ]}
            ]
        }
        normal_cases = predictions_collection.count_documents(normal_query)
        
        return {
            "total_analyses": total_analyses,
            "tumor_cases": tumor_cases,
            "normal_cases": normal_cases
        }
        
    except Exception as e:
        logger.error(f"Statistics query error: {e}")
        return {"total_analyses": 0, "tumor_cases": 0, "normal_cases": 0}
```

**Panel Explanation:**
> "I use MongoDB for flexible schema design that accommodates different analysis types. The database operations use proper indexing for performance and implement user-specific data isolation. Each user can only access their own analyses through ObjectId references and query filters."---


## 🔐 Authentication System

### **User Registration with Email Verification**
```python
@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register new user with email verification"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['email', 'password', 'firstName', 'lastName']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"error": f"{field} is required"}), 400
        
        email = data['email'].lower().strip()
        password = data['password']
        
        # Validate email format
        if not validate_email(email):
            return jsonify({"error": "Invalid email format"}), 400
        
        # Validate password strength
        if not validate_password(password):
            return jsonify({"error": "Password must be at least 8 characters with uppercase, lowercase, and number"}), 400
        
        # Check if user already exists
        if users_collection.find_one({"email": email}):
            return jsonify({"error": "Email already registered"}), 400
        
        # Hash password using PBKDF2
        password_hash = generate_password_hash(password)
        
        # Create user document
        user_data = {
            "email": email,
            "password": password_hash,
            "firstName": data['firstName'].strip(),
            "lastName": data['lastName'].strip(),
            "isEmailVerified": False,
            "isActive": False,
            "role": "user",
            "profile": {
                "phone": "",
                "organization": "",
                "department": "",
                "preferences": {
                    "defaultModel": "logistic_regression",
                    "notifications": True
                }
            },
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
            "lastLogin": None
        }
        
        # Insert user into database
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
        email_content = create_verification_email(
            f"{data['firstName']} {data['lastName']}", 
            verification_link
        )
        
        email_sent = send_email(
            email,
            "Verify Your Email - Pancreatic Cancer Analysis",
            email_content
        )
        
        return jsonify({
            "message": "Registration successful! Please check your email to verify your account.",
            "user_id": user_id,
            "email_sent": email_sent
        }), 201
        
    except Exception as e:
        logger.error(f"Registration error: {e}")
        return jsonify({"error": "Registration failed"}), 500

def generate_verification_token():
    """Generate cryptographically secure verification token"""
    import secrets
    return secrets.token_urlsafe(32)

def validate_email(email):
    """Validate email format using regex"""
    import re
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_password(password):
    """Validate password strength"""
    import re
    if len(password) < 8:
        return False
    if not re.search(r'[A-Z]', password):
        return False
    if not re.search(r'[a-z]', password):
        return False
    if not re.search(r'\d', password):
        return False
    return True
```

### **JWT Token Authentication**
```python
@app.route('/api/auth/login', methods=['POST'])
def login():
    """Authenticate user and return JWT tokens"""
    try:
        data = request.get_json()
        email = data.get('email', '').lower().strip()
        password = data.get('password', '')
        
        if not email or not password:
            return jsonify({"error": "Email and password required"}), 400
        
        # Find user in database
        user = users_collection.find_one({"email": email})
        if not user:
            return jsonify({"error": "Invalid email or password"}), 401
        
        # Check password
        if not check_password_hash(user['password'], password):
            return jsonify({"error": "Invalid email or password"}), 401
        
        # Check if email is verified
        if not user.get('isEmailVerified', False):
            return jsonify({
                "error": "Please verify your email before logging in",
                "needsVerification": True
            }), 401
        
        # Check if account is active
        if not user.get('isActive', False):
            return jsonify({"error": "Account is deactivated"}), 401
        
        # Create JWT tokens
        access_token = create_access_token(identity=str(user['_id']))
        refresh_token = create_refresh_token(identity=str(user['_id']))
        
        # Update last login
        users_collection.update_one(
            {"_id": user['_id']},
            {"$set": {"lastLogin": datetime.utcnow()}}
        )
        
        # Create session record
        session_data = {
            "user_id": user['_id'],
            "access_token": access_token,
            "created_at": datetime.utcnow(),
            "expires_at": datetime.utcnow() + timedelta(hours=1),
            "is_active": True
        }
        sessions_collection.insert_one(session_data)
        
        return jsonify({
            "message": "Login successful",
            "access_token": access_token,
            "refresh_token": refresh_token,
            "user": serialize_user(user)
        }), 200
        
    except Exception as e:
        logger.error(f"Login error: {e}")
        return jsonify({"error": "Login failed"}), 500

def serialize_user(user):
    """Convert user document to JSON-serializable format"""
    return {
        "_id": str(user['_id']),
        "email": user['email'],
        "firstName": user['firstName'],
        "lastName": user['lastName'],
        "isEmailVerified": user.get('isEmailVerified', False),
        "isActive": user.get('isActive', False),
        "role": user.get('role', 'user'),
        "profile": user.get('profile', {}),
        "createdAt": user.get('createdAt'),
        "lastLogin": user.get('lastLogin')
    }
```

**Panel Explanation:**
> "The authentication system implements industry-standard security practices: PBKDF2 password hashing, JWT tokens for stateless authentication, email verification with secure tokens, and comprehensive input validation. Each user session is tracked in the database for security auditing."---

##
 🎨 Frontend Architecture

### **React Component Structure**
```javascript
// App.jsx - Main application component
import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Navbar from "./components/Navbar";
import Dashboard from "./components/Dashboard";
import AuthWrapper from "./components/auth/AuthWrapper";

// Protected Route Component
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="loading-spinner"></div>
        <p className="mt-4 text-lg font-medium text-gray-600">Loading...</p>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/auth" replace />;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="font-sans antialiased">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/auth" element={<AuthWrapper />} />
              <Route path="/verify-email" element={<AuthWrapper />} />
              
              {/* Protected Routes */}
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } />
              
              <Route path="/analysis/biomarker" element={
                <ProtectedRoute>
                  <BiomarkerAnalysis />
                </ProtectedRoute>
              } />
              
              <Route path="/analysis/image" element={
                <ProtectedRoute>
                  <ImageAnalysis />
                </ProtectedRoute>
              } />
              
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
```

### **Authentication Context (State Management)**
```javascript
// contexts/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('access_token'));

  const API_BASE_URL = 'http://localhost:5000/api/auth';

  // Check authentication status on app load
  useEffect(() => {
    const checkAuthStatus = async () => {
      const storedToken = localStorage.getItem('access_token');
      const storedUser = localStorage.getItem('user');
      
      if (storedToken && storedUser) {
        try {
          // Verify token is still valid
          const response = await fetch(`${API_BASE_URL}/profile`, {
            headers: { 'Authorization': `Bearer ${storedToken}` }
          });
          
          if (response.ok) {
            setToken(storedToken);
            setUser(JSON.parse(storedUser));
          } else {
            // Token expired, clear storage
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('user');
          }
        } catch (error) {
          console.error('Auth check failed:', error);
        }
      }
      setLoading(false);
    };

    checkAuthStatus();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store tokens and user data
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        setToken(data.access_token);
        setUser(data.user);
        
        return { success: true, user: data.user };
      } else {
        return { success: false, error: data.error, needsVerification: data.needsVerification };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const verifyEmail = async (token) => {
    try {
      const response = await fetch(`${API_BASE_URL}/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (response.ok) {
        return { success: true, message: data.message, verified: data.verified, email: data.email };
      } else {
        return { 
          success: false, 
          error: data.error, 
          already_verified: data.already_verified,
          email: data.email 
        };
      }
    } catch (error) {
      console.error('Email verification error:', error);
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    verifyEmail
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
```

**Panel Explanation:**
> "The frontend uses React with Context API for state management. I implement protected routes that require authentication, automatic token validation, and persistent login state. The authentication context provides centralized user management across all components."### **Bi
omarker Analysis Component**
```javascript
// components/analysis/BiomarkerAnalysis.jsx
import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const BiomarkerAnalysis = () => {
  const { token } = useAuth();
  const [formData, setFormData] = useState({
    ca_19_9: '',
    cea: '',
    ca_125: '',
    ca_15_3: '',
    afp: '',
    ca_72_4: '',
    cyfra_21_1: '',
    scc_ag: ''
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const biomarkerInfo = {
    ca_19_9: { name: 'CA 19-9', normalRange: '< 37 U/mL', description: 'Primary pancreatic cancer marker' },
    cea: { name: 'CEA', normalRange: '< 3 ng/mL', description: 'Carcinoembryonic antigen' },
    ca_125: { name: 'CA 125', normalRange: '< 35 U/mL', description: 'Cancer antigen 125' },
    ca_15_3: { name: 'CA 15-3', normalRange: '< 30 U/mL', description: 'Cancer antigen 15-3' },
    afp: { name: 'AFP', normalRange: '< 10 ng/mL', description: 'Alpha-fetoprotein' },
    ca_72_4: { name: 'CA 72-4', normalRange: '< 6.9 U/mL', description: 'Cancer antigen 72-4' },
    cyfra_21_1: { name: 'CYFRA 21-1', normalRange: '< 3.3 ng/mL', description: 'Cytokeratin fragment' },
    scc_ag: { name: 'SCC-Ag', normalRange: '< 2.5 ng/mL', description: 'Squamous cell carcinoma antigen' }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateInputs = () => {
    for (const [key, value] of Object.entries(formData)) {
      if (!value || isNaN(value) || parseFloat(value) < 0) {
        setError(`Please enter a valid positive number for ${biomarkerInfo[key].name}`);
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateInputs()) {
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('http://localhost:5000/api/predict/biomarker', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setResult(data.prediction);
      } else {
        setError(data.error || 'Analysis failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'Low': return 'text-green-600';
      case 'Medium': return 'text-yellow-600';
      case 'High': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="biomarker-analysis-container">
      <div className="analysis-header">
        <h1>🧬 Biomarker Analysis</h1>
        <p>Enter patient biomarker values for AI-powered cancer stage prediction</p>
      </div>

      <form onSubmit={handleSubmit} className="biomarker-form">
        <div className="biomarker-grid">
          {Object.entries(biomarkerInfo).map(([key, info]) => (
            <div key={key} className="biomarker-input-group">
              <label htmlFor={key} className="biomarker-label">
                {info.name}
                <span className="normal-range">Normal: {info.normalRange}</span>
              </label>
              <input
                type="number"
                id={key}
                name={key}
                value={formData[key]}
                onChange={handleInputChange}
                placeholder="Enter value"
                step="0.01"
                min="0"
                className="biomarker-input"
                required
              />
              <small className="biomarker-description">{info.description}</small>
            </div>
          ))}
        </div>

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        <button 
          type="submit" 
          disabled={loading}
          className="analyze-button"
        >
          {loading ? (
            <>
              <div className="loading-spinner"></div>
              Analyzing...
            </>
          ) : (
            '🔬 Analyze Biomarkers'
          )}
        </button>
      </form>

      {result && (
        <div className="analysis-results">
          <h3>📊 Analysis Results</h3>
          
          <div className="result-summary">
            <div className="result-item">
              <span className="result-label">Predicted Stage:</span>
              <span className="result-value stage">{result.predicted_stage}</span>
            </div>
            
            <div className="result-item">
              <span className="result-label">Confidence:</span>
              <span className="result-value confidence">{(result.confidence * 100).toFixed(1)}%</span>
            </div>
            
            <div className="result-item">
              <span className="result-label">Risk Level:</span>
              <span className={`result-value risk ${getRiskColor(result.risk_level)}`}>
                {result.risk_level}
              </span>
            </div>
          </div>

          <div className="biomarker-breakdown">
            <h4>Biomarker Analysis Breakdown</h4>
            {Object.entries(result.biomarker_analysis).map(([key, analysis]) => (
              <div key={key} className="biomarker-result-item">
                <span className="biomarker-name">{biomarkerInfo[key]?.name || key}:</span>
                <span className="biomarker-value">{analysis.value}</span>
                <span className="biomarker-normal">Normal: {analysis.normal_range}</span>
                <span className={`biomarker-status ${analysis.value > parseFloat(analysis.normal_range.replace(/[<>]/g, '')) ? 'elevated' : 'normal'}`}>
                  {analysis.value > parseFloat(analysis.normal_range.replace(/[<>]/g, '')) ? 'Elevated' : 'Normal'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BiomarkerAnalysis;
```

**Panel Explanation:**
> "This component demonstrates real-time form validation, API integration with JWT authentication, error handling, and dynamic result display. It validates medical ranges, provides user feedback during processing, and displays comprehensive analysis results with color-coded risk levels."---

## 📧
 Email System Implementation

### **SMTP Configuration and Email Sending**
```python
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# Email Configuration
app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT', 587))
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD')
app.config['MAIL_DEFAULT_SENDER'] = os.getenv('MAIL_DEFAULT_SENDER')

def send_email(to_email, subject, html_content):
    """Send email using SMTP configuration"""
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = app.config['MAIL_DEFAULT_SENDER']
        msg['To'] = to_email
        
        # Create HTML part
        html_part = MIMEText(html_content, 'html')
        msg.attach(html_part)
        
        # Send email
        with smtplib.SMTP(app.config['MAIL_SERVER'], app.config['MAIL_PORT']) as server:
            server.starttls()
            server.login(app.config['MAIL_USERNAME'], app.config['MAIL_PASSWORD'])
            server.send_message(msg)
        
        logger.info(f"Email sent successfully to {to_email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False

def create_verification_email(user_name, verification_link):
    """Create HTML email content for verification"""
    return f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
            .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
            .button {{ display: inline-block; padding: 15px 30px; background: #4CAF50; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }}
            .footer {{ text-align: center; margin-top: 30px; color: #666; font-size: 12px; }}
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
                
                <p>If you didn't create an account with us, please ignore this email.</p>
                
                <p>Best regards,<br>Pancreatic Cancer Analysis Team</p>
            </div>
            <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
            </div>
        </div>
    </body>
    </html>
    """

def create_report_email(patient_name, report_attachment):
    """Create email for medical report delivery"""
    return f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <title>Medical Analysis Report</title>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: #2c3e50; color: white; padding: 20px; text-align: center; }}
            .content {{ background: #f8f9fa; padding: 30px; }}
            .important {{ background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🏥 Medical Analysis Report</h1>
            </div>
            <div class="content">
                <h3>Medical Analysis Report for {patient_name}</h3>
                
                <p>Please find attached the comprehensive medical analysis report generated by our AI-powered pancreatic cancer detection system.</p>
                
                <div class="important">
                    <strong>⚠️ Important Medical Disclaimer:</strong><br>
                    This report is generated by an AI diagnostic aid and should be reviewed by qualified medical professionals. It is not intended to replace clinical judgment or professional medical advice.
                </div>
                
                <p><strong>Report Contents:</strong></p>
                <ul>
                    <li>Analysis results and predictions</li>
                    <li>Confidence scores and risk assessment</li>
                    <li>AI consultant recommendations</li>
                    <li>Suggested follow-up procedures</li>
                </ul>
                
                <p>For questions about this report, please consult with your healthcare provider.</p>
                
                <p>Best regards,<br>Pancreatic Cancer Analysis System</p>
            </div>
        </div>
    </body>
    </html>
    """
```

**Panel Explanation:**
> "The email system uses SMTP with TLS encryption for secure communication. I create professional HTML email templates with responsive design, proper medical disclaimers, and clear call-to-action buttons. The system handles both verification emails and medical report delivery with appropriate formatting."