import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const BiomarkerAnalysis = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [formData, setFormData] = useState({
    age: '',
    gender: '',
    race: '',
    tumor_grade: '',
    tumor_size: '',
    lymph_nodes_positive: '',
    perineural_invasion: '',
    vascular_invasion: '',
    alcohol_history: '',
    smoking_status: '',
    pack_years_smoked: '',
    family_cancer_history: '',
    model: 'logistic_regression'
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      // Prepare headers with authentication
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/biomarker/predict', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setResult(data);
      } else {
        setError(data.error || 'Prediction failed');
      }
    } catch (error) {
      console.error('Network error. Please check if the API server is running.', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      age: '',
      gender: '',
      race: '',
      tumor_grade: '',
      tumor_size: '',
      lymph_nodes_positive: '',
      perineural_invasion: '',
      vascular_invasion: '',
      alcohol_history: '',
      smoking_status: '',
      pack_years_smoked: '',
      family_cancer_history: '',
      model: 'logistic_regression'
    });
    setResult(null);
    setError('');
  };

  const fillSampleData = () => {
    setFormData({
      age: '65',
      gender: 'male',
      race: 'white',
      tumor_grade: 'G2',
      tumor_size: '3.5',
      lymph_nodes_positive: '2',
      perineural_invasion: 'Yes',
      vascular_invasion: 'No',
      alcohol_history: 'Yes',
      smoking_status: 'Current Smoker',
      pack_years_smoked: '40',
      family_cancer_history: 'yes',
      model: 'logistic_regression'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                🧬 Biomarker Analysis
              </h1>
              <p className="text-gray-600">
                Predict cancer stage using patient biomarker data and machine learning models
              </p>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Patient Data</h2>
              <div className="space-x-2">
                <button
                  onClick={fillSampleData}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                >
                  Fill Sample
                </button>
                <button
                  onClick={resetForm}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors"
                >
                  Reset
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Demographics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    name="age"
                    value={formData.age}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 65"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Race
                  </label>
                  <select
                    name="race"
                    value={formData.race}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Race</option>
                    <option value="white">White</option>
                    <option value="black or african american">Black or African American</option>
                    <option value="asian">Asian</option>
                    <option value="american indian or alaska native">American Indian or Alaska Native</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tumor Grade
                  </label>
                  <select
                    name="tumor_grade"
                    value={formData.tumor_grade}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select Grade</option>
                    <option value="G1">G1 (Well differentiated)</option>
                    <option value="G2">G2 (Moderately differentiated)</option>
                    <option value="G3">G3 (Poorly differentiated)</option>
                    <option value="G4">G4 (Undifferentiated)</option>
                  </select>
                </div>
              </div>

              {/* Pathology */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tumor Size (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="tumor_size"
                    value={formData.tumor_size}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 3.5"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lymph Nodes Positive
                  </label>
                  <input
                    type="number"
                    name="lymph_nodes_positive"
                    value={formData.lymph_nodes_positive}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 2"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Perineural Invasion
                  </label>
                  <select
                    name="perineural_invasion"
                    value={formData.perineural_invasion}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vascular Invasion
                  </label>
                  <select
                    name="vascular_invasion"
                    value={formData.vascular_invasion}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
              </div>

              {/* Lifestyle */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alcohol History
                  </label>
                  <select
                    name="alcohol_history"
                    value={formData.alcohol_history}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Smoking Status
                  </label>
                  <select
                    name="smoking_status"
                    value={formData.smoking_status}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select</option>
                    <option value="Current Smoker">Current Smoker</option>
                    <option value="Former Smoker">Former Smoker</option>
                    <option value="Never Smoker">Never Smoker</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pack Years Smoked
                  </label>
                  <input
                    type="number"
                    name="pack_years_smoked"
                    value={formData.pack_years_smoked}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 40"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Family Cancer History
                  </label>
                  <select
                    name="family_cancer_history"
                    value={formData.family_cancer_history}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </div>
              </div>

              {/* Model Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ML Model
                </label>
                <select
                  name="model"
                  value={formData.model}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="logistic_regression">Logistic Regression</option>
                  <option value="svm">Support Vector Machine</option>
                  <option value="random_forest">Random Forest</option>
                  <option value="xgboost">XGBoost</option>
                </select>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                {loading ? 'Analyzing...' : 'Analyze Biomarkers'}
              </button>
            </form>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600">{error}</p>
              </div>
            )}
          </div>

          {/* Results */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Analysis Results</h2>
            
            {result ? (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-800 mb-2">Prediction</h3>
                  <p className="text-2xl font-bold text-blue-600">
                    {result.prediction?.stage || 'Unknown'}
                  </p>
                  <p className="text-sm text-blue-600">
                    Confidence: {result.prediction?.confidence?.toFixed(2)}%
                  </p>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">Model Information</h3>
                  <p className="text-sm text-gray-600">
                    Model Used: {result.model_used}
                  </p>
                  <p className="text-sm text-gray-600">
                    Timestamp: {new Date(result.timestamp).toLocaleString()}
                  </p>
                </div>

                {result.prediction?.probabilities && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h3 className="font-semibold text-green-800 mb-2">Stage Probabilities</h3>
                    {Object.entries(result.prediction.probabilities).map(([stage, prob]) => (
                      <div key={stage} className="flex justify-between items-center mb-1">
                        <span className="text-sm text-green-700">{stage}:</span>
                        <span className="text-sm font-medium text-green-800">
                          {(prob ).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">🧬</div>
                <p className="text-gray-500">
                  Fill out the patient data form and click "Analyze Biomarkers" to see results
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BiomarkerAnalysis;