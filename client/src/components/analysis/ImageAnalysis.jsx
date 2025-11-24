import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const ImageAnalysis = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedModel, setSelectedModel] = useState('enhanced_densenet');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysisType, setAnalysisType] = useState('single'); // 'single' or 'multi'
  
  // New masking and visualization states
  const [includeLayers, setIncludeLayers] = useState(true);
  const [includeInteractive, setIncludeInteractive] = useState(true);
  const [includeIndividualOverlays, setIncludeIndividualOverlays] = useState(false);
  const [activeVisualization, setActiveVisualization] = useState('composite');
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [showLayerControls, setShowLayerControls] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        setError('File size must be less than 10MB');
        return;
      }

      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file');
        return;
      }

      setSelectedFile(file);
      setError('');
      
      // Create preview URL
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      const event = { target: { files: [file] } };
      handleFileSelect(event);
    }
  };

  const handleSingleAnalysis = async () => {
    if (!selectedFile) {
      setError('Please select an image file');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('model', selectedModel);
      formData.append('include_layers', includeLayers.toString());
      formData.append('include_interactive', includeInteractive.toString());

      console.log('🚀 Starting Single Image Analysis...');
      console.log('📁 File:', selectedFile.name);
      console.log('🤖 Model:', selectedModel);

      // Prepare headers with authentication
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/image/predict', {
        method: 'POST',
        headers: headers,
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        console.log('✅ Single Image Analysis Response:', data);
        console.log('📊 Medical Analysis:', data.medical_analysis);
        if (data.medical_analysis) {
          console.log('🏥 Risk Category:', data.medical_analysis.risk_category);
          console.log('🔖 Risk Label:', data.medical_analysis.risk_label);
          console.log('📈 Prediction Score:', data.medical_analysis.clinical_assessment?.prediction_score);
          console.log('🎯 Confidence:', data.medical_analysis.clinical_assessment?.confidence_level);
        }
        setResult(data);
        setActiveVisualization('composite');
      } else {
        console.error('❌ Analysis Error:', data.error);
        setError(data.error || 'Analysis failed');
      }
    } catch (err) {
      console.error('🚨 Network Error:', err);
      setError('Network error. Please check if the API server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleMultiModelAnalysis = async () => {
    if (!selectedFile) {
      setError('Please select an image file');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('include_layers', includeLayers.toString());
      formData.append('include_interactive', includeInteractive.toString());
      formData.append('include_individual_overlays', includeIndividualOverlays.toString());

      console.log('🚀 Starting Multi-Model Ensemble Analysis...');
      console.log('📁 File:', selectedFile.name);
      console.log('🔧 Include Layers:', includeLayers);
      console.log('🔧 Include Interactive:', includeInteractive);

      // Prepare headers with authentication
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/image/analyze', {
        method: 'POST',
        headers: headers,
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        console.log('✅ Ensemble Analysis Response:', data);
        console.log('🤖 Ensemble Analysis:', data.ensemble_analysis);
        if (data.ensemble_analysis) {
          console.log('🏥 Risk Category:', data.ensemble_analysis.risk_assessment?.category);
          console.log('🔖 Risk Label:', data.ensemble_analysis.risk_assessment?.label);
          console.log('📈 Prediction Score:', data.ensemble_analysis.prediction_score);
          console.log('🎯 Confidence:', data.ensemble_analysis.confidence);
          console.log('🤝 Model Agreement:', data.ensemble_analysis.model_agreement);
        }
        setResult(data);
        setActiveVisualization('composite');
      } else {
        console.error('❌ Ensemble Analysis Error:', data.error);
        setError(data.error || 'Analysis failed');
      }
    } catch (err) {
      console.error('🚨 Network Error:', err);
      setError('Network error. Please check if the API server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = () => {
    if (analysisType === 'single') {
      handleSingleAnalysis();
    } else {
      handleMultiModelAnalysis();
    }
  };

  const resetAnalysis = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError('');
    setSelectedRegion(null);
    setActiveVisualization('composite');
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleRegionClick = (region) => {
    setSelectedRegion(region);
  };

  const getVisualizationImage = () => {
    if (!result) return null;
    
    // For single model analysis
    if (result.ui_layers) {
      switch (activeVisualization) {
        case 'composite': return result.ui_layers.composite_view;
        case 'base': return result.ui_layers.base_layer;
        case 'segmentation': return result.ui_layers.segmentation_mask;
        case 'heatmap': return result.ui_layers.attention_heatmap;
        case 'annotations': return result.ui_layers.annotation_layer;
        case 'risk': return result.ui_layers.risk_overlay;
        default: return result.visualization?.medical_overlay;
      }
    }
    
    // For ensemble analysis
    if (result.visualization?.ensemble_layers) {
      switch (activeVisualization) {
        case 'composite': return result.visualization.ensemble_layers.composite_view;
        case 'base': return result.visualization.ensemble_layers.base_layer;
        case 'segmentation': return result.visualization.ensemble_layers.segmentation_mask;
        case 'heatmap': return result.visualization.ensemble_layers.attention_heatmap;
        case 'annotations': return result.visualization.ensemble_layers.annotation_layer;
        case 'risk': return result.visualization.ensemble_layers.risk_overlay;
        default: return result.visualization?.ensemble_overlay;
      }
    }
    
    // Fallback to basic overlay
    return result.visualization?.medical_overlay || result.overlay_image;
  };

  const getRiskColor = (category) => {
    const colors = {
      'tumor_critical': 'text-red-600 bg-red-50 border-red-200',
      'tumor_high': 'text-orange-600 bg-orange-50 border-orange-200',
      'tumor_moderate': 'text-yellow-600 bg-yellow-50 border-yellow-200',
      'tumor_low': 'text-orange-600 bg-orange-50 border-orange-200',
      'normal': 'text-green-600 bg-green-50 border-green-200'
    };
    return colors[category] || 'text-gray-600 bg-gray-50 border-gray-200';
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                🖼️ Medical Image Analysis
              </h1>
              <p className="text-gray-600">
                Upload medical images for AI-powered cancer detection using deep learning models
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
          {/* Upload and Settings */}
          <div className="space-y-6">
            {/* File Upload */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Upload Image</h2>
              
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => document.getElementById('fileInput').click()}
              >
                {previewUrl ? (
                  <div className="space-y-4">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="max-w-full max-h-64 mx-auto rounded-lg shadow-md"
                    />
                    <p className="text-sm text-gray-600">
                      {selectedFile?.name} ({(selectedFile?.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        resetAnalysis();
                      }}
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                    >
                      Remove Image
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-gray-400 text-6xl">📁</div>
                    <div>
                      <p className="text-lg font-medium text-gray-700">
                        Drop your image here or click to browse
                      </p>
                      <p className="text-sm text-gray-500 mt-2">
                        Supports: PNG, JPG, JPEG (Max: 10MB)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <input
                id="fileInput"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            {/* Analysis Settings */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Analysis Settings</h2>
              
              <div className="space-y-4">
                {/* Analysis Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Analysis Type
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="analysisType"
                        value="single"
                        checked={analysisType === 'single'}
                        onChange={(e) => setAnalysisType(e.target.value)}
                        className="mr-2"
                      />
                      <span className="text-sm">Single Model Analysis</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="analysisType"
                        value="multi"
                        checked={analysisType === 'multi'}
                        onChange={(e) => setAnalysisType(e.target.value)}
                        className="mr-2"
                      />
                      <span className="text-sm">Multi-Model Ensemble Analysis</span>
                    </label>
                  </div>
                </div>

                {/* Model Selection (only for single analysis) */}
                {analysisType === 'single' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Model
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="enhanced_densenet">Enhanced DenseNet (Default - Best Performance)</option>
                      <option value="enhanced_cnn">Enhanced CNN (Convolutional Neural Network)</option>
                      <option value="enhanced_bilstm">Enhanced BiLSTM (Bidirectional LSTM)</option>
                    </select>
                  </div>
                )}

                {/* Advanced Visualization Options */}
                <div className="border-t pt-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">🎨 Visualization Options</h3>
                  
                  <div className="space-y-3">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={includeLayers}
                        onChange={(e) => setIncludeLayers(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm">Multi-layer visualization (segmentation, heatmap, annotations)</span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={includeInteractive}
                        onChange={(e) => setIncludeInteractive(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm">Interactive region data (clickable areas)</span>
                    </label>
                    
                    {analysisType === 'multi' && (
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={includeIndividualOverlays}
                          onChange={(e) => setIncludeIndividualOverlays(e.target.checked)}
                          className="mr-2"
                        />
                        <span className="text-sm">Individual model overlays (for comparison)</span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Analyze Button */}
                <button
                  onClick={handleAnalyze}
                  disabled={!selectedFile || loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-3 px-4 rounded-lg transition-colors"
                >
                  {loading ? 'Analyzing...' : `${analysisType === 'single' ? 'Analyze Image' : 'Run Ensemble Analysis'}`}
                </button>
              </div>

              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}
            </div>
          </div>

          {/* Results */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Analysis Results</h2>
              {result && (result.ui_layers || result.visualization?.ensemble_layers) && (
                <button
                  onClick={() => setShowLayerControls(!showLayerControls)}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                >
                  {showLayerControls ? 'Hide' : 'Show'} Layer Controls
                </button>
              )}
            </div>
            
            {result ? (
              <div className="space-y-6">
                {/* Medical Analysis Summary */}
                {result.medical_analysis && (
                  <div className={`border rounded-lg p-4 ${getRiskColor(result.medical_analysis.risk_category)}`}>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-lg mb-1">🏥 Medical Assessment</h3>
                        <p className="text-2xl font-bold">{result.medical_analysis.risk_label}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">Prediction: {result.medical_analysis.clinical_assessment.prediction_score}%</p>
                        <p className="text-sm">Confidence: {result.medical_analysis.clinical_assessment.confidence_level}%</p>
                      </div>
                    </div>
                    
                    {result.medical_analysis.tumor_regions_detected > 0 && (
                      <div className="bg-white bg-opacity-50 rounded p-3 mb-3">
                        <p className="font-medium">🎯 {result.medical_analysis.tumor_regions_detected} Suspicious Lesion(s) Detected</p>
                        <div className="text-sm mt-2 space-y-1">
                          {result.medical_analysis.tumor_locations.map((tumor, idx) => (
                            <p key={idx}>
                              Lesion {idx + 1}: Center ({tumor.center_x}, {tumor.center_y}) - Confidence: {(tumor.confidence * 100).toFixed(1)}%
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="bg-white bg-opacity-50 rounded p-3">
                      <h4 className="font-medium mb-2">📋 Clinical Recommendations:</h4>
                      <ul className="text-sm space-y-1">
                        {result.medical_analysis.clinical_assessment.recommendation.map((rec, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="mr-2">•</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Ensemble Analysis Summary */}
                {result.ensemble_analysis && (
                  <div className={`border rounded-lg p-4 ${getRiskColor(result.ensemble_analysis.risk_assessment.category)}`}>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-lg mb-1">🤖 Ensemble AI Analysis</h3>
                        <p className="text-2xl font-bold">{result.ensemble_analysis.risk_assessment.label}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">Prediction: {result.ensemble_analysis.prediction_score}%</p>
                        <p className="text-sm">Confidence: {result.ensemble_analysis.confidence}%</p>
                        <p className="text-sm">Agreement: {result.ensemble_analysis.model_agreement}%</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white bg-opacity-50 rounded p-3">
                        <h4 className="font-medium mb-2">🔬 Clinical Findings:</h4>
                        <p className="text-sm">Tumor Regions: {result.ensemble_analysis.clinical_findings.tumor_regions_detected}</p>
                        <p className="text-sm">Models Consensus: {result.ensemble_analysis.models_consensus}</p>
                      </div>
                      
                      <div className="bg-white bg-opacity-50 rounded p-3">
                        <h4 className="font-medium mb-2">📊 Model Scores:</h4>
                        {result.individual_models?.prediction_scores && Object.entries(result.individual_models.prediction_scores).map(([model, score]) => (
                          <p key={model} className="text-sm">{model}: {score}%</p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Layer Controls */}
                {showLayerControls && (result.ui_layers || result.visualization?.ensemble_layers) && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-800 mb-3">🎨 Visualization Layers</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                      {['composite', 'base', 'segmentation', 'heatmap', 'annotations', 'risk'].map((layer) => (
                        <button
                          key={layer}
                          onClick={() => setActiveVisualization(layer)}
                          className={`px-3 py-2 rounded text-sm transition-colors ${
                            activeVisualization === layer
                              ? 'bg-blue-600 text-white'
                              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {layer.charAt(0).toUpperCase() + layer.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Advanced Medical Visualization */}
                {getVisualizationImage() && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-semibold text-gray-800">
                        🖼️ Medical Visualization - {activeVisualization.charAt(0).toUpperCase() + activeVisualization.slice(1)} View
                      </h3>
                      <div className="text-sm text-gray-600">
                        Click on regions for detailed information
                      </div>
                    </div>
                    
                    <div className="relative">
                      <img
                        src={getVisualizationImage()}
                        alt={`Medical Analysis - ${activeVisualization}`}
                        className="max-w-full rounded-lg shadow-md cursor-pointer"
                        onClick={(e) => {
                          // Simple click handling - in a real app, you'd calculate coordinates
                          const rect = e.target.getBoundingClientRect();
                          const x = e.clientX - rect.left;
                          const y = e.clientY - rect.top;
                          console.log('Clicked at:', x, y);
                        }}
                      />
                      
                      {/* Interactive Region Overlays */}
                      {includeInteractive && result.interactive_regions && (
                        <div className="absolute inset-0">
                          {result.interactive_regions.map((region, idx) => (
                            <div
                              key={idx}
                              className="absolute cursor-pointer"
                              style={{
                                left: region.coordinates.x1 || region.coordinates.center_x - (region.coordinates.radius || 10),
                                top: region.coordinates.y1 || region.coordinates.center_y - (region.coordinates.radius || 10),
                                width: region.coordinates.width || (region.coordinates.radius || 10) * 2,
                                height: region.coordinates.height || (region.coordinates.radius || 10) * 2,
                              }}
                              onClick={() => handleRegionClick(region)}
                              title={region.label}
                            >
                              <div className="w-full h-full border-2 border-yellow-400 bg-yellow-200 bg-opacity-30 rounded hover:bg-opacity-50 transition-all">
                                <span className="text-xs font-bold text-yellow-800 p-1">{region.label}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-3 text-xs text-gray-600 space-y-1">
                      <p>• <strong>Composite:</strong> Complete analysis with all overlays</p>
                      <p>• <strong>Segmentation:</strong> Tissue and organ boundaries</p>
                      <p>• <strong>Heatmap:</strong> AI attention and focus areas</p>
                      <p>• <strong>Annotations:</strong> Tumor markers and labels</p>
                      <p>• <strong>Risk:</strong> Color-coded risk assessment</p>
                    </div>
                  </div>
                )}

                {/* Selected Region Details */}
                {selectedRegion && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-800 mb-2">🎯 Region Details: {selectedRegion.label}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm"><strong>Type:</strong> {selectedRegion.type}</p>
                        <p className="text-sm"><strong>Confidence:</strong> {(selectedRegion.confidence * 100).toFixed(1)}%</p>
                      </div>
                      <div>
                        {selectedRegion.info && Object.entries(selectedRegion.info).map(([key, value]) => (
                          <p key={key} className="text-sm"><strong>{key.replace(/_/g, ' ')}:</strong> {value}</p>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedRegion(null)}
                      className="mt-3 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Close Details
                    </button>
                  </div>
                )}

                {/* Individual Model Overlays (for ensemble analysis) */}
                {result.visualization?.individual_overlays && includeIndividualOverlays && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-800 mb-3">🔍 Individual Model Comparisons</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(result.visualization.individual_overlays).map(([model, overlay]) => (
                        <div key={model} className="bg-white rounded-lg p-3 shadow">
                          <h4 className="font-medium text-sm mb-2">{model.toUpperCase()}</h4>
                          <img
                            src={overlay}
                            alt={`${model} overlay`}
                            className="w-full rounded shadow-sm"
                          />
                          <p className="text-xs text-gray-600 mt-2">
                            Score: {result.individual_models?.prediction_scores?.[model] || 'N/A'}%
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Analysis Metadata */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">📊 Analysis Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                    <div>
                      <p>Timestamp: {result.timestamp ? new Date(result.timestamp).toLocaleString() : (new Date().toLocaleString())}</p>
                      <p>API Version: {result.api_version || '2.0.0'}</p>
                      {result.ui_metadata && (
                        <>
                          <p>Layers Included: {result.ui_metadata.layers_included ? 'Yes' : 'No'}</p>
                          <p>Interactive Data: {result.ui_metadata.interactive_data_included ? 'Yes' : 'No'}</p>
                        </>
                      )}
                    </div>
                    <div>
                      {result.metadata && (
                        <>
                          <p>Models Analyzed: {result.metadata.models_analyzed || 1}</p>
                          <p>Successful Predictions: {result.metadata.successful_predictions || 1}</p>
                        </>
                      )}
                      {result.models_used && (
                        <p>Models Used: {Object.values(result.models_used).join(', ')}</p>
                      )}
                      {result.ui_metadata && (
                        <p>Total Regions: {result.ui_metadata.total_regions || 'N/A'}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 text-6xl mb-4">🖼️</div>
                <p className="text-gray-500">
                  Upload a medical image and click "Analyze" to see AI-powered results with advanced masking
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageAnalysis;