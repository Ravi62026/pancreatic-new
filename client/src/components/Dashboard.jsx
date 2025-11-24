import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import ReportGenerator from "./ReportGenerator";

const Dashboard = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [analysisStats, setAnalysisStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [serverStatus, setServerStatus] = useState("checking");
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  const [selectedAnalysisForReport, setSelectedAnalysisForReport] = useState(null);

  const handleLogout = async () => {
    await logout();
  };

  // Fetch recent analysis history (top 3 for dashboard)
  const fetchRecentAnalysisHistory = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("access_token");

      const headers = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(
        `http://localhost:5000/api/history?page=1&limit=3`,
        {
          headers,
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("📋 Recent Analysis History Response:", data);
        setAnalysisHistory(data.history || []);
        setError("");
      } else {
        const errorData = await response.json();
        console.error("❌ History Fetch Error:", errorData);
        setError(errorData.error || "Failed to fetch analysis history");
        setAnalysisHistory([]);
      }
    } catch (err) {
      console.error("Network error while fetching history:", err);
      setError(
        "Network error: Please ensure the API server is running on http://localhost:5000"
      );
      setAnalysisHistory([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch analysis statistics
  const fetchAnalysisStats = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const headers = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(
        "http://localhost:5000/api/history/stats",
        {
          headers,
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("📊 Analysis Stats Response:", data);
        console.log("📈 Total Analyses:", data.total_analyses);
        console.log("🟥 Tumor Cases:", data.tumor_cases);
        console.log("🟩 Normal Cases:", data.normal_cases);
        setAnalysisStats(data);
      } else {
        console.warn("⚠️ Stats API failed, using defaults");
        // Set default stats if API fails
        setAnalysisStats({
          total_analyses: 0,
          tumor_cases: 0,
          normal_cases: 0,
        });
      }
    } catch (err) {
      console.error("Failed to fetch analysis stats:", err);
      // Set default stats on network error
      setAnalysisStats({
        total_analyses: 0,
        tumor_cases: 0,
        normal_cases: 0,
      });
    }
  };

  // Get prediction info for display
  const getPredictionInfo = (analysis) => {
    // Check different prediction formats
    if (analysis.prediction_result?.prediction) {
      return {
        prediction:
          analysis.prediction_result.prediction === "pancreatic_tumor"
            ? "tumor"
            : "normal",
        confidence:
          analysis.prediction_result.confidence || analysis.confidence,
      };
    }

    if (analysis.fusion_prediction?.cancer_detected) {
      return {
        prediction:
          analysis.fusion_prediction.cancer_detected === "Yes"
            ? "tumor"
            : "normal",
        confidence:
          analysis.fusion_prediction.cancer_confidence || analysis.confidence,
      };
    }

    if (analysis.prediction_simple) {
      return {
        prediction: analysis.prediction_simple,
        confidence: analysis.confidence,
      };
    }

    return null;
  };

  // Get risk color and label
  const getRiskColor = (category) => {
    const colors = {
      tumor_critical: "#dc3545",
      tumor_high: "#fd7e14",
      tumor_moderate: "#ffc107",
      tumor_low: "#ff8c00",
      normal: "#28a745",
    };
    return colors[category] || "#6c757d";
  };

  const getRiskLabel = (category) => {
    const labels = {
      tumor_critical: "🔴 TUMOR - CRITICAL RISK",
      tumor_high: "🟠 TUMOR - HIGH RISK",
      tumor_moderate: "🟡 TUMOR - MODERATE RISK",
      tumor_low: "🟠 TUMOR - LOW RISK",
      normal: "🟢 NORMAL",
    };
    return labels[category] || category?.toUpperCase() || "N/A";
  };

  // Get analysis type info
  const getAnalysisInfo = (type) => {
    const info = {
      image_analysis: {
        icon: "🖼️",
        label: "Image Analysis",
        color: "bg-blue-100 text-blue-800",
      },
      ensemble_analysis: {
        icon: "🤖",
        label: "Ensemble Analysis",
        color: "bg-purple-100 text-purple-800",
      },
      fusion_analysis: {
        icon: "🔬",
        label: "Fusion Analysis",
        color: "bg-green-100 text-green-800",
      },
      unet_segmentation: {
        icon: "🔬",
        label: "Visual Overlaying",
        color: "bg-orange-100 text-orange-800",
      },
    };
    return (
      info[type] || {
        icon: "📊",
        label: type,
        color: "bg-gray-100 text-gray-800",
      }
    );
  };

  // Test API connection
  const testApiConnection = async () => {
    try {
      setServerStatus("checking");
      const response = await fetch("http://localhost:5000/api/status");
      if (response.ok) {
        console.log("API connection successful");
        setServerStatus("connected");
        return true;
      }
    } catch (err) {
      console.error("API connection failed:", err);
      setServerStatus("disconnected");
      return false;
    }
    setServerStatus("disconnected");
    return false;
  };

  useEffect(() => {
    const initializeDashboard = async () => {
      const apiConnected = await testApiConnection();
      if (apiConnected) {
        fetchRecentAnalysisHistory();
        fetchAnalysisStats();
      } else {
        setError(
          "Cannot connect to API server. Please ensure the server is running on http://localhost:5000"
        );
        setLoading(false);
      }
    };

    initializeDashboard();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8" style={{backgroundColor: '#f8f9fa', minHeight: '100vh'}}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-3">
                🏥 Pancreatic Cancer Analysis Dashboard
              </h1>
              <p className="text-lg text-gray-600 mb-4">
                Welcome back, {user?.firstName} {user?.lastName}!
              </p>
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-500 mr-3">
                  Server Status:
                </span>
                <div
                  className={`flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${
                    serverStatus === "connected"
                      ? "bg-green-100 text-green-800"
                      : serverStatus === "disconnected"
                      ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}
                >
                  <div
                    className={`w-2.5 h-2.5 rounded-full mr-2 ${
                      serverStatus === "connected"
                        ? "bg-green-500"
                        : serverStatus === "disconnected"
                        ? "bg-red-500"
                        : "bg-yellow-500"
                    }`}
                  ></div>
                  {serverStatus === "connected"
                    ? "Connected"
                    : serverStatus === "disconnected"
                    ? "Disconnected"
                    : "Checking..."}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => {
                  testApiConnection();
                  if (serverStatus === "connected") {
                    fetchRecentAnalysisHistory();
                    fetchAnalysisStats();
                  }
                }}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-lg transition-all text-sm font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
              >
                🔄 Refresh
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-600 text-white px-5 py-2.5 rounded-lg transition-all font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      {analysisStats && (
        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl border border-blue-100 shadow-lg p-8 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-center">
                <div className="p-4 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl shadow-sm">
                  <span className="text-3xl">📊</span>
                </div>
                <div className="ml-6">
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Total Analyses
                  </p>
                  <p className="text-4xl font-extrabold text-gray-800">
                    {analysisStats.total_analyses}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-white to-yellow-50 rounded-2xl border border-yellow-100 shadow-lg p-8 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-center">
                <div className="p-4 bg-gradient-to-br from-yellow-100 to-yellow-200 rounded-2xl shadow-sm">
                  <span className="text-3xl">🎯</span>
                </div>
                <div className="ml-6">
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Tumor Cases
                  </p>
                  <p className="text-4xl font-extrabold text-yellow-600">
                    {analysisStats.tumor_cases}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-white to-green-50 rounded-2xl border border-green-100 shadow-lg p-8 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="flex items-center">
                <div className="p-4 bg-gradient-to-br from-green-100 to-green-200 rounded-2xl shadow-sm">
                  <span className="text-3xl">🟢</span>
                </div>
                <div className="ml-6">
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Normal Cases
                  </p>
                  <p className="text-4xl font-extrabold text-green-600">
                    {analysisStats.normal_cases}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">
          🚀 Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={() => navigate("/analysis/biomarker")}
            className="p-6 border-2 border-blue-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all text-left group hover:shadow-md"
          >
            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">
              🧬
            </div>
            <h3 className="font-semibold text-gray-800 mb-2">
              Biomarker Analysis
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Analyze clinical biomarkers for cancer staging
            </p>
          </button>

          <button
            onClick={() => navigate("/analysis/image")}
            className="p-6 border-2 border-green-200 rounded-xl hover:border-green-400 hover:bg-green-50 transition-all text-left group hover:shadow-md"
          >
            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">
              🖼️
            </div>
            <h3 className="font-semibold text-gray-800 mb-2">Image Analysis</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              AI-powered medical image analysis
            </p>
          </button>

          <button
            onClick={() => navigate("/analysis/fusion")}
            className="p-6 border-2 border-purple-200 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all text-left group hover:shadow-md"
          >
            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">
              🔬
            </div>
            <h3 className="font-semibold text-gray-800 mb-2">
              Fusion Analysis
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Hybrid AI combining biomarkers and imaging
            </p>
          </button>

          <button
            onClick={() => navigate("/analysis/visual-overlaying")}
            className="p-6 border-2 border-orange-200 rounded-xl hover:border-orange-400 hover:bg-orange-50 transition-all text-left group hover:shadow-md"
          >
            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">
              🔬
            </div>
            <h3 className="font-semibold text-gray-800 mb-2">
              Visual Overlaying
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              UNet segmentation for DICOM images
            </p>
          </button>

          <button
            onClick={() => navigate("/model-report")}
            className="p-6 border-2 border-pink-200 rounded-xl hover:border-pink-400 hover:bg-pink-50 transition-all text-left group hover:shadow-md"
          >
            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">
              📊
            </div>
            <h3 className="font-semibold text-gray-800 mb-2">
              Model Reports
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              View complete performance metrics & graphs
            </p>
          </button>

          <button
            onClick={() => navigate("/model-comparison")}
            className="p-6 border-2 border-indigo-200 rounded-xl hover:border-indigo-400 hover:bg-indigo-50 transition-all text-left group hover:shadow-md"
          >
            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">
              ⚖️
            </div>
            <h3 className="font-semibold text-gray-800 mb-2">
              Model Comparison
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Compare all models with detailed info & tables
            </p>
          </button>
        </div>
      </div>

      {/* Recent Analysis History */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">
            📋 Recent Analysis History
          </h2>
          <button
            onClick={() => navigate("/history")}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium"
          >
            View All History →
          </button>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="text-gray-400 text-4xl mb-2">⏳</div>
            <p className="text-gray-500">Loading recent analyses...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <div className="text-red-400 text-4xl mb-2">❌</div>
            <p className="text-red-500">{error}</p>
          </div>
        ) : analysisHistory.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No Analysis History
            </h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Start your first medical analysis to see results here. Choose from
              our AI-powered analysis tools below.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <button
                onClick={() => navigate("/analysis/image")}
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 py-3 rounded-xl transition-all font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-1"
              >
                🖼️ Start Image Analysis
              </button>
              <button
                onClick={() => navigate("/analysis/fusion")}
                className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-6 py-3 rounded-xl transition-all font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-1"
              >
                🔬 Start Fusion Analysis
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {analysisHistory.map((analysis) => {
                const analysisInfo = getAnalysisInfo(analysis.analysis_type);
                const predictionInfo = getPredictionInfo(analysis);

                return (
                  <div
                    key={analysis.id}
                    className="bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all duration-300 hover:border-blue-300 transform hover:-translate-y-2 hover:shadow-xl"
                  >
                    {/* Card Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-xl">{analysisInfo.icon}</span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${analysisInfo.color}`}
                        >
                          {analysisInfo.label}
                        </span>
                      </div>
                    </div>

                    {/* File Name */}
                    <h3 className="font-semibold text-gray-800 mb-1 truncate">
                      {analysis.image_filename ||
                        `Analysis ${analysis.id?.slice(-6)}`}
                    </h3>

                    {/* Date */}
                    <p className="text-xs text-gray-500 mb-3">
                      {analysis.timestamp
                        ? new Date(analysis.timestamp).toLocaleDateString()
                        : "Unknown date"}
                    </p>

                    {/* Prediction Result */}
                    {predictionInfo && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-gray-600">
                            Result:
                          </span>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              predictionInfo.prediction === "tumor"
                                ? "bg-red-100 text-red-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {predictionInfo.prediction === "tumor"
                              ? "🔴 Tumor"
                              : "🟢 Normal"}
                          </span>
                        </div>

                        {predictionInfo.confidence && (
                          <div className="mt-2">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-gray-500">Confidence:</span>
                              <span className="font-medium">
                                {predictionInfo.confidence.toFixed(1)}%
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5">
                              <div
                                className={`h-1.5 rounded-full ${
                                  predictionInfo.confidence >= 80
                                    ? "bg-green-500"
                                    : predictionInfo.confidence >= 60
                                    ? "bg-yellow-500"
                                    : "bg-red-500"
                                }`}
                                style={{
                                  width: `${predictionInfo.confidence}%`,
                                }}
                              ></div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Risk Category */}
                    {analysis.risk_category && (
                      <div className="mb-3">
                        <span
                          className="inline-block px-2 py-1 rounded-full text-xs font-medium text-white"
                          style={{
                            backgroundColor: getRiskColor(
                              analysis.risk_category
                            ),
                          }}
                        >
                          {getRiskLabel(analysis.risk_category)}
                        </span>
                      </div>
                    )}

                    {/* Footer */}
                    <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
                      <span 
                        onClick={() => navigate("/history")}
                        className="text-blue-600 text-xs font-medium cursor-pointer hover:text-blue-800"
                      >
                        View details →
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAnalysisForReport(analysis);
                          setShowReportGenerator(true);
                        }}
                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                      >
                        📄 Report
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* View More Button */}
            <div className="text-center mt-8">
              <button
                onClick={() => navigate("/history")}
                className="bg-gradient-to-r from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 text-gray-700 px-8 py-4 rounded-xl transition-all font-medium shadow-sm hover:shadow-md transform hover:-translate-y-1"
              >
                📊 View All Analysis History (
                {analysisStats?.total_analyses || 0} total)
              </button>
            </div>
          </>
        )}
      </div>

      {/* Report Generator Modal */}
      {showReportGenerator && selectedAnalysisForReport && (
        <ReportGenerator
          analysis={selectedAnalysisForReport}
          onClose={() => {
            setShowReportGenerator(false);
            setSelectedAnalysisForReport(null);
          }}
        />
      )}
    </div>
  );
};

export default Dashboard;
