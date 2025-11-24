import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const FusionAnalysis = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [biomarkerData, setBiomarkerData] = useState({
    age: "",
    gender: "",
    race: "",
    tumor_grade: "",
    tumor_size: "",
    lymph_nodes_positive: "",
    perineural_invasion: "",
    vascular_invasion: "",
    alcohol_history: "",
    smoking_status: "",
    pack_years_smoked: "",
    family_cancer_history: "",
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [biomarkerModel, setBiomarkerModel] = useState("logistic_regression");
  const [imageModel, setImageModel] = useState("enhanced_densenet"); // FIXED: Use correct model name
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("biomarker");

  // New masking and visualization states
  const [includeLayers, setIncludeLayers] = useState(true);
  const [includeInteractive, setIncludeInteractive] = useState(true);
  const [activeVisualization, setActiveVisualization] = useState("composite");
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [showLayerControls, setShowLayerControls] = useState(false);

  const handleBiomarkerChange = (e) => {
    const { name, value } = e.target;
    setBiomarkerData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB");
        return;
      }

      if (!file.type.startsWith("image/")) {
        setError("Please select a valid image file");
        return;
      }

      setSelectedFile(file);
      setError("");

      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const fillSampleData = () => {
    setBiomarkerData({
      age: "65",
      gender: "male",
      race: "white",
      tumor_grade: "G2",
      tumor_size: "3.5",
      lymph_nodes_positive: "2",
      perineural_invasion: "Yes",
      vascular_invasion: "No",
      alcohol_history: "Yes",
      smoking_status: "Current Smoker",
      pack_years_smoked: "40",
      family_cancer_history: "yes",
    });
  };

  const resetAll = () => {
    setBiomarkerData({
      age: "",
      gender: "",
      race: "",
      tumor_grade: "",
      tumor_size: "",
      lymph_nodes_positive: "",
      perineural_invasion: "",
      vascular_invasion: "",
      alcohol_history: "",
      smoking_status: "",
      pack_years_smoked: "",
      family_cancer_history: "",
    });
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError("");
    setSelectedRegion(null);
    setActiveVisualization("composite");
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  const handleRegionClick = (region) => {
    setSelectedRegion(region);
  };

  const getVisualizationImage = () => {
    if (!result) return null;

    // For fusion analysis
    if (result.medical_visualization?.fusion_layers) {
      switch (activeVisualization) {
        case "composite":
          return result.medical_visualization.fusion_layers.composite_view;
        case "base":
          return result.medical_visualization.fusion_layers.base_layer;
        case "segmentation":
          return result.medical_visualization.fusion_layers.segmentation_mask;
        case "heatmap":
          return result.medical_visualization.fusion_layers.attention_heatmap;
        case "annotations":
          return result.medical_visualization.fusion_layers.annotation_layer;
        case "risk":
          return result.medical_visualization.fusion_layers.risk_overlay;
        default:
          return result.medical_visualization?.fusion_overlay;
      }
    }

    // Fallback to basic overlay
    return (
      result.medical_visualization?.fusion_overlay ||
      result.image_analysis?.overlay_image
    );
  };

  const getRiskColor = (category) => {
    const colors = {
      tumor_critical: "text-red-600 bg-red-50 border-red-200",
      tumor_high: "text-orange-600 bg-orange-50 border-orange-200",
      tumor_moderate: "text-yellow-600 bg-yellow-50 border-yellow-200",
      tumor_low: "text-orange-600 bg-orange-50 border-orange-200",
      normal: "text-green-600 bg-green-50 border-green-200",
    };
    return colors[category] || "text-gray-600 bg-gray-50 border-gray-200";
  };

  const getAssessmentColor = () => {
    // Check if cancer is detected based on image analysis
    if (result?.image_analysis?.prediction === "pancreatic_tumor") {
      return "text-red-600 bg-red-50 border-red-200";
    }
    return "text-green-600 bg-green-50 border-green-200";
  };

  const handleFusionAnalysis = async () => {
    if (!selectedFile) {
      setError("Please upload a medical image");
      return;
    }

    // Check if required biomarker fields are filled
    const requiredFields = [
      "age",
      "gender",
      "race",
      "tumor_grade",
      "tumor_size",
    ];
    const missingFields = requiredFields.filter(
      (field) => !biomarkerData[field]
    );

    if (missingFields.length > 0) {
      setError(`Please fill required fields: ${missingFields.join(", ")}`);
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("image", selectedFile);
      formData.append("biomarker_model", biomarkerModel);
      formData.append("image_model", imageModel);
      formData.append("include_layers", includeLayers.toString());
      formData.append("include_interactive", includeInteractive.toString());

      // Add biomarker data to form with correct field mapping
      const fieldMapping = {
        age: 'demographic.age_at_index',
        gender: 'demographic.gender',
        race: 'demographic.race',
        tumor_grade: 'diagnoses.tumor_grade',
        tumor_size: 'pathology_details.tumor_largest_dimension_diameter',
        lymph_nodes_positive: 'pathology_details.lymph_nodes_positive',
        perineural_invasion: 'pathology_details.perineural_invasion_present',
        vascular_invasion: 'pathology_details.vascular_invasion_present',
        alcohol_history: 'exposures.alcohol_history',
        smoking_status: 'exposures.tobacco_smoking_status',
        pack_years_smoked: 'exposures.pack_years_smoked',
        family_cancer_history: 'family_histories.relative_with_cancer_history'
      };

      Object.entries(biomarkerData).forEach(([key, value]) => {
        if (value && fieldMapping[key]) {
          formData.append(fieldMapping[key], value);
        }
      });

      console.log("🚀 Starting Fusion Analysis...");
      console.log("📁 Image File:", selectedFile.name);
      console.log("🧬 Biomarker Model:", biomarkerModel);
      console.log("🖼️ Image Model:", imageModel);
      console.log("📊 Biomarker Data:", biomarkerData);

      // Prepare headers with authentication
      const headers = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch("http://localhost:5000/api/fusion/predict", {
        method: "POST",
        headers: headers,
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        console.log("✅ Fusion Analysis Response:", data);
        console.log("🔬 Advanced Analysis:", data.advanced_analysis);
        if (data.advanced_analysis) {
          console.log(
            "🏥 Overall Risk Category:",
            data.advanced_analysis.overall_risk_assessment?.category
          );
          console.log(
            "🔖 Overall Risk Label:",
            data.advanced_analysis.overall_risk_assessment?.label
          );
          console.log(
            "📈 Fusion Confidence:",
            data.advanced_analysis.overall_risk_assessment?.fusion_confidence
          );
        }
        console.log("🧬 Biomarker Result:", data.biomarker_prediction);
        console.log("🖼️ Image Result:", data.image_prediction);
        console.log("🔬 Fusion Result:", data.fusion_prediction);
        setResult(data);
      } else {
        console.error("❌ Fusion Analysis Error:", data.error);
        setError(data.error || "Fusion analysis failed");
      }
    } catch (error) {
      console.error("Network error. Please check if the API server is running.", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                🔬 Fusion Analysis
              </h1>
              <p className="text-gray-600">
                Comprehensive cancer analysis combining biomarker data and
                medical imaging with AI fusion models
              </p>
            </div>
            <button
              onClick={() => navigate("/dashboard")}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab("biomarker")}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === "biomarker"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              🧬 Biomarker Data
            </button>
            <button
              onClick={() => setActiveTab("image")}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === "image"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              🖼️ Medical Image
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === "settings"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              ⚙️ Model Settings
            </button>
          </div>

          <div className="p-6">
            {/* Biomarker Tab */}
            {activeTab === "biomarker" && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-gray-800">
                    Patient Biomarker Data
                  </h2>
                  <div className="space-x-2">
                    <button
                      onClick={fillSampleData}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Fill Sample
                    </button>
                    <button
                      onClick={() =>
                        setBiomarkerData({
                          age: "",
                          gender: "",
                          race: "",
                          tumor_grade: "",
                          tumor_size: "",
                          lymph_nodes_positive: "",
                          perineural_invasion: "",
                          vascular_invasion: "",
                          alcohol_history: "",
                          smoking_status: "",
                          pack_years_smoked: "",
                          family_cancer_history: "",
                        })
                      }
                      className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Demographics */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Age *
                    </label>
                    <input
                      type="number"
                      name="age"
                      value={biomarkerData.age}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., 65"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Gender *
                    </label>
                    <select
                      name="gender"
                      value={biomarkerData.gender}
                      onChange={handleBiomarkerChange}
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
                      Race *
                    </label>
                    <select
                      name="race"
                      value={biomarkerData.race}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Race</option>
                      <option value="white">White</option>
                      <option value="black or african american">
                        Black or African American
                      </option>
                      <option value="asian">Asian</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tumor Grade *
                    </label>
                    <select
                      name="tumor_grade"
                      value={biomarkerData.tumor_grade}
                      onChange={handleBiomarkerChange}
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

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tumor Size (cm) *
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      name="tumor_size"
                      value={biomarkerData.tumor_size}
                      onChange={handleBiomarkerChange}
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
                      value={biomarkerData.lymph_nodes_positive}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., 2"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Perineural Invasion
                    </label>
                    <select
                      name="perineural_invasion"
                      value={biomarkerData.perineural_invasion}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                      value={biomarkerData.vascular_invasion}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Alcohol History
                    </label>
                    <select
                      name="alcohol_history"
                      value={biomarkerData.alcohol_history}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                      value={biomarkerData.smoking_status}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                      value={biomarkerData.pack_years_smoked}
                      onChange={handleBiomarkerChange}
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
                      value={biomarkerData.family_cancer_history}
                      onChange={handleBiomarkerChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select</option>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Image Tab */}
            {activeTab === "image" && (
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  Medical Image Upload
                </h2>

                <div
                  className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                  onClick={() =>
                    document.getElementById("fusionFileInput").click()
                  }
                >
                  {previewUrl ? (
                    <div className="space-y-4">
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="max-w-full max-h-64 mx-auto rounded-lg shadow-md"
                      />
                      <p className="text-sm text-gray-600">
                        {selectedFile?.name} (
                        {(selectedFile?.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                          setPreviewUrl(null);
                          if (previewUrl) URL.revokeObjectURL(previewUrl);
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
                          Drop your medical image here or click to browse
                        </p>
                        <p className="text-sm text-gray-500 mt-2">
                          Supports: PNG, JPG, JPEG (Max: 10MB)
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <input
                  id="fusionFileInput"
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === "settings" && (
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  Model Configuration
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Biomarker Analysis Model
                    </label>
                    <select
                      value={biomarkerModel}
                      onChange={(e) => setBiomarkerModel(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="logistic_regression">
                        Logistic Regression
                      </option>
                      <option value="svm">Support Vector Machine</option>
                      <option value="random_forest">Random Forest</option>
                      <option value="xgboost">XGBoost</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Image Analysis Model
                    </label>
                    <select
                      value={imageModel}
                      onChange={(e) => setImageModel(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="enhanced_cnn">
                        Enhanced CNN (Convolutional Neural Network)
                      </option>
                      <option value="enhanced_densenet">
                        Enhanced DenseNet (Dense Convolutional Network)
                      </option>
                      <option value="enhanced_bilstm">
                        Enhanced BiLSTM (Bidirectional LSTM)
                      </option>
                    </select>
                  </div>
                </div>

                {/* Advanced Visualization Options */}
                <div className="mt-6 border-t pt-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">
                    🎨 Visualization Options
                  </h3>

                  <div className="space-y-3">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={includeLayers}
                        onChange={(e) => setIncludeLayers(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm">
                        Multi-layer fusion visualization (segmentation, heatmap,
                        annotations)
                      </span>
                    </label>

                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={includeInteractive}
                        onChange={(e) =>
                          setIncludeInteractive(e.target.checked)
                        }
                        className="mr-2"
                      />
                      <span className="text-sm">
                        Interactive biomarker + imaging regions
                      </span>
                    </label>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h3 className="font-semibold text-blue-800 mb-2">
                    Fusion Analysis Process
                  </h3>
                  <ol className="text-sm text-blue-700 space-y-1">
                    <li>
                      1. Biomarker data is analyzed using the selected ML model
                    </li>
                    <li>
                      2. Medical image is processed using the selected deep
                      learning model
                    </li>
                    <li>
                      3. Results are combined using advanced fusion algorithms
                    </li>
                    <li>
                      4. Final prediction provides comprehensive cancer
                      assessment
                    </li>
                    <li>5. Advanced masking shows multimodal AI insights</li>
                  </ol>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div className="space-x-4">
              <button
                onClick={handleFusionAnalysis}
                disabled={loading || !selectedFile}
                className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-medium py-3 px-6 rounded-lg transition-colors"
              >
                {loading
                  ? "Running Fusion Analysis..."
                  : "🔬 Run Fusion Analysis"}
              </button>

              <button
                onClick={resetAll}
                className="bg-gray-500 hover:bg-gray-600 text-white font-medium py-3 px-6 rounded-lg transition-colors"
              >
                Reset All
              </button>
            </div>

            <div className="text-sm text-gray-600">
              Status: {selectedFile ? "✅ Image Ready" : "❌ No Image"} |
              {Object.values(biomarkerData).filter((v) => v).length > 0
                ? " ✅ Biomarker Data"
                : " ❌ No Biomarker Data"}
            </div>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600">{error}</p>
            </div>
          )}
        </div>

        {/* Results */}
        {result && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Fusion Analysis Results
              </h2>
              {result.medical_visualization?.fusion_layers && (
                <button
                  onClick={() => setShowLayerControls(!showLayerControls)}
                  className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1 rounded text-sm transition-colors"
                >
                  {showLayerControls ? "Hide" : "Show"} Layer Controls
                </button>
              )}
            </div>

            <div className="space-y-6">
              {/* Advanced Fusion Analysis Summary */}
              {result.advanced_analysis && (
                <div
                  className={`border rounded-lg p-4 ${getAssessmentColor()}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg mb-1">
                        🔬 Multimodal Fusion Assessment
                      </h3>
                      <p className="text-2xl font-bold">
                        {result.image_analysis?.prediction === "pancreatic_tumor" ? "Cancer" : "Normal"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">
                        Fusion Confidence:{" "}
                        {
                          result.advanced_analysis.overall_risk_assessment
                            .fusion_confidence
                        }
                        %
                      </p>
                      <p className="text-xs">Enhanced by AI Fusion</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-white bg-opacity-50 rounded p-3">
                      <h4 className="font-medium mb-2">
                        🧬 Biomarker Contribution:
                      </h4>
                      <p className="text-sm">
                        Model:{" "}
                        {
                          result.advanced_analysis.multimodal_findings
                            .biomarker_contribution.model_used
                        }
                      </p>
                      <p className="text-sm">
                        Stage:{" "}
                        {
                          result.advanced_analysis.multimodal_findings
                            .biomarker_contribution.predicted_stage
                        }
                      </p>
                      <p className="text-sm">
                        Confidence:{" "}
                        {result.advanced_analysis.multimodal_findings.biomarker_contribution.confidence?.toFixed(
                          1
                        )}
                        %
                      </p>
                    </div>

                    <div className="bg-white bg-opacity-50 rounded p-3">
                      <h4 className="font-medium mb-2">
                        🖼️ Imaging Contribution:
                      </h4>
                      <p className="text-sm">
                        Model:{" "}
                        {
                          result.advanced_analysis.multimodal_findings
                            .imaging_contribution.model_used
                        }
                      </p>
                      <p className="text-sm">
                        Prediction:{" "}
                        {
                          result.advanced_analysis.multimodal_findings
                            .imaging_contribution.prediction
                        }
                      </p>
                      <p className="text-sm">
                        Confidence:{" "}
                        {result.advanced_analysis.multimodal_findings.imaging_contribution.confidence?.toFixed(
                          1
                        )}
                        %
                      </p>
                    </div>
                  </div>

                  {result.advanced_analysis.clinical_correlation
                    .tumor_regions_detected > 0 && (
                    <div className="bg-white bg-opacity-50 rounded p-3 mb-3">
                      <p className="font-medium">
                        🎯{" "}
                        {
                          result.advanced_analysis.clinical_correlation
                            .tumor_regions_detected
                        }{" "}
                        Suspicious Lesion(s) Detected
                      </p>
                      <div className="text-sm mt-2 space-y-1">
                        {result.advanced_analysis.clinical_correlation.anatomical_findings.map(
                          (tumor, idx) => (
                            <p key={idx}>
                              Lesion {idx + 1}: Center ({tumor.center_x},{" "}
                              {tumor.center_y}) - Confidence:{" "}
                              {(tumor.confidence * 100).toFixed(1)}%
                            </p>
                          )
                        )}
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* Individual Analysis Components */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Fusion Prediction */}
                {result.fusion_prediction && (
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h3 className="font-semibold text-purple-800 mb-2">
                      🔬 Fusion Prediction
                    </h3>
                    <p className="text-2xl font-bold text-purple-600 mb-1">
                      Cancer: {result.image_analysis?.prediction === "pancreatic_tumor" ? "Yes" : "No"}
                    </p>
                    <p className="text-lg font-semibold text-purple-600 mb-1">
                      Stage: {result.fusion_prediction.stage_prediction}
                    </p>
                    <p className="text-sm text-purple-600">
                      Cancer Confidence:{" "}
                      {result.image_analysis?.confidence?.toFixed(2)}%
                    </p>
                    <p className="text-sm text-purple-600">
                      Stage Confidence:{" "}
                      {result.fusion_prediction.stage_confidence}%
                    </p>
                    <div className="mt-2 text-xs text-purple-600">
                      <p>
                        Enhancement:{" "}
                        {
                          result.advanced_analysis?.multimodal_findings
                            .fusion_enhancement.confidence_boost
                        }
                      </p>
                    </div>
                  </div>
                )}

                {/* Biomarker Results */}
                {result.biomarker_analysis && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-800 mb-2">
                      🧬 Biomarker Analysis
                    </h3>
                    <p className="text-lg font-bold text-blue-600 mb-1">
                      {result.biomarker_analysis.predicted_stage || "N/A"}
                    </p>
                    <p className="text-sm text-blue-600">
                      Confidence:{" "}
                      {result.biomarker_analysis.confidence?.toFixed(2)}%
                    </p>
                    <p className="text-xs text-blue-600 mt-2">
                      Model: {result.biomarker_analysis.model_used}
                    </p>
                  </div>
                )}

                {/* Image Results */}
                {result.image_analysis && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h3 className="font-semibold text-green-800 mb-2">
                      🖼️ Image Analysis
                    </h3>
                    <p className="text-lg font-bold text-green-600 mb-1">
                      {result.image_analysis.prediction || "N/A"}
                    </p>
                    <p className="text-sm text-green-600">
                      Confidence: {result.image_analysis.confidence?.toFixed(2)}
                      %
                    </p>
                    <p className="text-xs text-green-600 mt-2">
                      Model: {result.image_analysis.model_used}
                    </p>
                  </div>
                )}
              </div>

              {/* Layer Controls */}
              {showLayerControls &&
                result.medical_visualization?.fusion_layers && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-800 mb-3">
                      🎨 Fusion Visualization Layers
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                      {[
                        "composite",
                        "base",
                        "segmentation",
                        "heatmap",
                        "annotations",
                        "risk",
                      ].map((layer) => (
                        <button
                          key={layer}
                          onClick={() => setActiveVisualization(layer)}
                          className={`px-3 py-2 rounded text-sm transition-colors ${
                            activeVisualization === layer
                              ? "bg-purple-600 text-white"
                              : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {layer.charAt(0).toUpperCase() + layer.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {/* Advanced Fusion Visualization */}
              {getVisualizationImage() && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-semibold text-gray-800">
                      🔬 Multimodal Fusion Visualization -{" "}
                      {activeVisualization.charAt(0).toUpperCase() +
                        activeVisualization.slice(1)}{" "}
                      View
                    </h3>
                    <div className="text-sm text-gray-600">
                      Biomarker + Imaging Integration
                    </div>
                  </div>

                  <div className="relative">
                    <img
                      src={getVisualizationImage()}
                      alt={`Fusion Analysis - ${activeVisualization}`}
                      className="max-w-full rounded-lg shadow-md cursor-pointer"
                      onClick={(e) => {
                        const rect = e.target.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        console.log("Clicked at:", x, y);
                      }}
                    />

                    {/* Interactive Region Overlays - Only show imaging regions, not biomarker panels */}
                    {includeInteractive && result.interactive_regions && (
                      <div className="absolute inset-0">
                        {result.interactive_regions
                          .filter(region => region.type !== "biomarker_panel")
                          .map((region, idx) => (
                          <div
                            key={idx}
                            className="absolute cursor-pointer"
                            style={{
                              left:
                                region.coordinates.x1 ||
                                region.coordinates.center_x -
                                  (region.coordinates.radius || 10),
                              top:
                                region.coordinates.y1 ||
                                region.coordinates.center_y -
                                  (region.coordinates.radius || 10),
                              width:
                                region.coordinates.width ||
                                (region.coordinates.radius || 10) * 2,
                              height:
                                region.coordinates.height ||
                                (region.coordinates.radius || 10) * 2,
                            }}
                            onClick={() => handleRegionClick(region)}
                            title={region.label}
                          >
                            <div className="w-full h-full border-2 border-yellow-400 bg-yellow-200 bg-opacity-30 rounded hover:bg-opacity-50 transition-all">
                              <span className="text-xs font-bold text-yellow-800 p-1">
                                {region.label}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 text-xs text-gray-600 space-y-1">
                    <p>
                      • <strong>Composite:</strong> Complete multimodal analysis
                      with biomarker integration
                    </p>
                    <p>
                      • <strong>Segmentation:</strong> Tissue boundaries
                      enhanced by clinical data
                    </p>
                    <p>
                      • <strong>Heatmap:</strong> AI attention weighted by
                      biomarker findings
                    </p>
                    <p>
                      • <strong>Annotations:</strong> Tumor markers correlated
                      with clinical data
                    </p>
                    <p>
                      • <strong>Risk:</strong> Integrated risk assessment from
                      all modalities
                    </p>
                  </div>
                </div>
              )}

              {/* Selected Region Details */}
              {selectedRegion && (
                <div
                  className={`border rounded-lg p-4 ${
                    selectedRegion.type === "biomarker_panel"
                      ? "bg-blue-50 border-blue-200"
                      : "bg-yellow-50 border-yellow-200"
                  }`}
                >
                  <h3
                    className={`font-semibold mb-2 ${
                      selectedRegion.type === "biomarker_panel"
                        ? "text-blue-800"
                        : "text-yellow-800"
                    }`}
                  >
                    🎯 Region Details: {selectedRegion.label}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm">
                        <strong>Type:</strong> {selectedRegion.type}
                      </p>
                      <p className="text-sm">
                        <strong>Confidence:</strong>{" "}
                        {(selectedRegion.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      {selectedRegion.info &&
                        Object.entries(selectedRegion.info).map(
                          ([key, value]) => (
                            <p key={key} className="text-sm">
                              <strong>{key.replace(/_/g, " ")}:</strong>{" "}
                              {typeof value === "object"
                                ? JSON.stringify(value)
                                : value}
                            </p>
                          )
                        )}
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedRegion(null)}
                    className={`mt-3 px-3 py-1 rounded text-sm transition-colors text-white ${
                      selectedRegion.type === "biomarker_panel"
                        ? "bg-blue-600 hover:bg-blue-700"
                        : "bg-yellow-600 hover:bg-yellow-700"
                    }`}
                  >
                    Close Details
                  </button>
                </div>
              )}

              {/* Analysis Metadata */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-2">
                  📊 Fusion Analysis Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <p>
                      Timestamp: {new Date(result.timestamp).toLocaleString()}
                    </p>
                    <p>API Version: {result.api_version}</p>
                    {result.ui_metadata && (
                      <>
                        <p>Analysis Type: {result.ui_metadata.analysis_type}</p>
                        <p>
                          Layers Included:{" "}
                          {result.ui_metadata.layers_included ? "Yes" : "No"}
                        </p>
                        <p>
                          Interactive Data:{" "}
                          {result.ui_metadata.interactive_data_included
                            ? "Yes"
                            : "No"}
                        </p>
                      </>
                    )}
                  </div>
                  <div>
                    {result.metadata?.models_used && (
                      <div>
                        <p>Models Used:</p>
                        <ul className="ml-4 list-disc">
                          <li>
                            Biomarker: {result.metadata.models_used.biomarker}
                          </li>
                          <li>Image: {result.metadata.models_used.image}</li>
                          <li>
                            Fusion:{" "}
                            {result.metadata.models_used.fusion
                              ? "Neural Network"
                              : "Weighted Ensemble"}
                          </li>
                        </ul>
                      </div>
                    )}
                    {result.advanced_analysis && (
                      <p className="mt-2 font-medium text-purple-600">
                        ✨ Enhanced with Advanced Multimodal AI Fusion
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FusionAnalysis;
