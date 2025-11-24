import React, { useState } from 'react';
import { Upload, Image as ImageIcon, Loader, AlertCircle, CheckCircle, Settings, Eye, Download } from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000';

const VisualOverlaying = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState('composite');
  const [patientId, setPatientId] = useState('');
  
  // Advanced parameters
  const [parameters, setParameters] = useState({
    threshold: 0.4,
    smooth_sigma: 1.5,
    morph_radius: 3,
    min_size: 1000,
    overlay_alpha: 0.65,
    auto_contrast: true,
    clahe: true,
    wl: 50,
    ww: 400
  });
  
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setResult(null);
      
      // Create preview for regular images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setPreviewUrl(null);
      }
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setResult(null);
      
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setPreviewUrl(null);
      }
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select a DICOM or image file');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      if (patientId) formData.append('patient_id', patientId);
      
      // Add parameters
      Object.keys(parameters).forEach(key => {
        formData.append(key, parameters[key]);
      });

      const token = localStorage.getItem('access_token');
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/api/segmentation/unet`, {
        method: 'POST',
        headers: headers,
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Segmentation failed');
      }

      setResult(data);
      // Prefer composite if available
      if (data?.images?.composite) {
        setActiveView('composite');
      } else {
        setActiveView('overlay');
      }
    } catch (err) {
      setError(err.message || 'Failed to perform segmentation');
      console.error('Segmentation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleParameterChange = (key, value) => {
    setParameters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const downloadImage = (imageData, filename) => {
    const link = document.createElement('a');
    link.href = imageData;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAnalysis = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-3">
            🔬 Visual Overlaying - UNet Segmentation
          </h1>
          <p className="text-lg text-gray-600">
            Upload DICOM/DCM images for pancreatic segmentation with visual overlay
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - Upload & Controls */}
          <div className="space-y-6">
            {/* File Upload */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <Upload className="mr-2" size={24} />
                Upload Image
              </h2>

              {/* Patient ID */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient ID (optional)</label>
                <input
                  type="text"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  placeholder="e.g., P-000123"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className="border-3 border-dashed border-blue-300 rounded-xl p-8 text-center hover:border-blue-500 transition-all cursor-pointer bg-blue-50"
              >
                <input
                  type="file"
                  id="file-upload"
                  accept=".dcm,.dicom,.jpg,.jpeg,.png"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <ImageIcon className="mx-auto mb-4 text-blue-500" size={48} />
                  <p className="text-lg font-medium text-gray-700 mb-2">
                    {selectedFile ? selectedFile.name : 'Drop DICOM/Image file here or click to browse'}
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports: .dcm, .dicom, .jpg, .png
                  </p>
                </label>
              </div>

              {previewUrl && (
                <div className="mt-4">
                  <img src={previewUrl} alt="Preview" className="w-full rounded-lg shadow-md" />
                </div>
              )}
            </div>

            {/* Advanced Parameters */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div 
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setShowAdvanced(!showAdvanced)}
              >
                <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                  <Settings className="mr-2" size={24} />
                  Advanced Parameters
                </h2>
                <button className="text-blue-600 hover:text-blue-800">
                  {showAdvanced ? '▼' : '▶'}
                </button>
              </div>

              {showAdvanced && (
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Threshold: {parameters.threshold}
                    </label>
                    <input
                      type="range"
                      min="0.1"
                      max="0.9"
                      step="0.05"
                      value={parameters.threshold}
                      onChange={(e) => handleParameterChange('threshold', parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Smooth Sigma: {parameters.smooth_sigma}
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="0.5"
                      value={parameters.smooth_sigma}
                      onChange={(e) => handleParameterChange('smooth_sigma', parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Overlay Alpha: {parameters.overlay_alpha}
                    </label>
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={parameters.overlay_alpha}
                      onChange={(e) => handleParameterChange('overlay_alpha', parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={parameters.auto_contrast}
                        onChange={(e) => handleParameterChange('auto_contrast', e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Auto Contrast</span>
                    </label>

                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={parameters.clahe}
                        onChange={(e) => handleParameterChange('clahe', e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">CLAHE</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <button
                onClick={handleAnalyze}
                disabled={!selectedFile || loading}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Loader className="animate-spin mr-2" size={20} />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Eye className="mr-2" size={20} />
                    Analyze & Segment
                  </>
                )}
              </button>

              {result && (
                <button
                  onClick={resetAnalysis}
                  className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-start">
                <AlertCircle className="text-red-500 mr-3 flex-shrink-0" size={24} />
                <div>
                  <h3 className="font-semibold text-red-800">Error</h3>
                  <p className="text-red-700">{error}</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Results */}
          <div className="space-y-6">
            {result && (
              <>
                {/* View Selector */}
                <div className="bg-white rounded-2xl shadow-lg p-4">
                  <div className="flex space-x-2 overflow-x-auto">
                    {['composite', 'original', 'overlay', 'contour', 'mask']
                      .filter(view => view === 'composite' ? result?.images?.composite : true)
                      .map((view) => (
                      <button
                        key={view}
                        onClick={() => setActiveView(view)}
                        className={`px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap ${
                          activeView === view
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {view.charAt(0).toUpperCase() + view.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Image Display */}
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-gray-800">
                      {activeView.charAt(0).toUpperCase() + activeView.slice(1)} View
                    </h2>
                    <button
                      onClick={() => downloadImage(result.images[activeView], `${activeView}_view.jpg`)}
                      className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
                    >
                      <Download size={18} className="mr-2" />
                      Download
                    </button>
                  </div>
                  <img
                    src={result.images[activeView]}
                    alt={`${activeView} view`}
                    className="w-full rounded-lg shadow-md"
                  />
                </div>

                {/* Segmentation Results */}
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                    <CheckCircle className="mr-2 text-green-500" size={24} />
                    Segmentation Results
                  </h2>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Area (pixels)</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {result.segmentation.area_pixels.toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-purple-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Area (%)</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {result.segmentation.area_percentage}%
                      </p>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Area (mm²)</p>
                      <p className="text-2xl font-bold text-green-600">
                        {result.segmentation.area_mm2.toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Contours</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {result.segmentation.contours_count}
                      </p>
                    </div>
                  </div>

                  {/* Classification */}
                  <div className={`mt-4 p-4 rounded-lg ${
                    result.classification.cancer_detected === 'Yes' 
                      ? 'bg-red-50 border-l-4 border-red-500' 
                      : 'bg-green-50 border-l-4 border-green-500'
                  }`}>
                    <h3 className="font-semibold text-lg mb-2">
                      Cancer Detection: {result.classification.cancer_detected}
                    </h3>
                    <p className="text-gray-700">
                      Confidence: <span className="font-bold">{result.classification.confidence}%</span>
                    </p>
                  </div>

                  {/* Image Info */}
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-semibold text-gray-800 mb-2">Image Information</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-600">Dimensions:</span>
                        <span className="ml-2 font-medium">{result.image_info.width} × {result.image_info.height}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Model Input:</span>
                        <span className="ml-2 font-medium">{result.image_info.model_input_size}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Spacing X:</span>
                        <span className="ml-2 font-medium">{result.segmentation.spacing_mm.x} mm</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Spacing Y:</span>
                        <span className="ml-2 font-medium">{result.segmentation.spacing_mm.y} mm</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {!result && !loading && (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <ImageIcon className="mx-auto mb-4 text-gray-300" size={64} />
                <p className="text-xl text-gray-500">
                  Upload an image to see segmentation results
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisualOverlaying;
