import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ReportGenerator from "./ReportGenerator";

const History = () => {
  const navigate = useNavigate();
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterType, setFilterType] = useState("all");
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  const [selectedAnalysisForReport, setSelectedAnalysisForReport] = useState(null);

  // Fetch analysis history - OPTIMIZED
  const fetchAnalysisHistory = async (page = 1, type = "all") => {
    try {
      setLoading(true);
      const token = localStorage.getItem("access_token");
      const typeParam = type !== "all" ? `&type=${type}` : "";

      const headers = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      console.log('🔄 Fetching history (optimized)...');
      
      // OPTIMIZED: Removed include_all=true to fetch only user's data
      const response = await fetch(
        `http://localhost:5000/api/history?page=${page}&limit=12${typeParam}`,
        { headers }
      );

      console.log('📨 Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ History data received:', data.history?.length, 'items');
        setAnalysisHistory(data.history || []);
        setTotalPages(data.pagination?.total_pages || 1);
        setCurrentPage(data.pagination?.current_page || 1);
        setError("");
      } else {
        const errorData = await response.json();
        console.error('❌ Error response:', errorData);
        setError(errorData.error || "Failed to fetch analysis history");
        setAnalysisHistory([]);
      }
    } catch (error) {
      console.error("🚨 Network error while fetching history:", error);
      setError(
        "Network error: Please ensure the API server is running on http://localhost:5000"
      );
      setAnalysisHistory([]);
    } finally {
      setLoading(false);
    }
  };

  // Delete analysis
  const deleteAnalysis = async (analysisId) => {
    if (!window.confirm("Are you sure you want to delete this analysis?")) {
      return;
    }

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(
        `http://localhost:5000/api/history/${analysisId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        // Refresh the history
        fetchAnalysisHistory(currentPage, filterType);
      } else {
        alert("Failed to delete analysis");
      }
    } catch {
      alert("Network error while deleting analysis");
    }
  };

  // View analysis details function removed - details now included in report generation
  // const viewAnalysisDetails = async (analysisId) => { ... }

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
      tumor_critical: "🔴 CRITICAL RISK",
      tumor_high: "🟠 HIGH RISK",
      tumor_moderate: "🟡 MODERATE RISK",
      tumor_low: "🟠 LOW RISK",
      normal: "🟢 NORMAL",
    };
    return labels[category] || category?.toUpperCase() || "N/A";
  };

  // Get analysis type icon and label
  const getAnalysisInfo = (type) => {
    const info = {
      image_analysis: { icon: "🖼️", label: "Image Analysis", color: "bg-blue-100 text-blue-800" },
      ensemble_analysis: { icon: "🤖", label: "Ensemble Analysis", color: "bg-purple-100 text-purple-800" },
      fusion_analysis: { icon: "🔬", label: "Fusion Analysis", color: "bg-green-100 text-green-800" },
      unet_segmentation: { icon: "🔬", label: "Visual Overlaying", color: "bg-orange-100 text-orange-800" },
    };
    return info[type] || { icon: "📊", label: type, color: "bg-gray-100 text-gray-800" };
  };

  // Get prediction info
  const getPredictionInfo = (analysis) => {
    // Check different prediction formats
    if (analysis.prediction_result?.prediction) {
      return {
        prediction: analysis.prediction_result.prediction === "pancreatic_tumor" ? "tumor" : "normal",
        confidence: analysis.prediction_result.confidence || analysis.confidence,
        score: analysis.prediction_score
      };
    }
    
    if (analysis.fusion_prediction?.cancer_detected) {
      return {
        prediction: analysis.fusion_prediction.cancer_detected === "Yes" ? "tumor" : "normal",
        confidence: analysis.fusion_prediction.cancer_confidence || analysis.confidence,
        score: analysis.prediction_score
      };
    }
    
    if (analysis.prediction_simple) {
      return {
        prediction: analysis.prediction_simple,
        confidence: analysis.confidence,
        score: analysis.prediction_score
      };
    }
    
    return null;
  };

  useEffect(() => {
    fetchAnalysisHistory(1, filterType);
  }, [filterType]);

  const handleFilterChange = (type) => {
    setFilterType(type);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    fetchAnalysisHistory(page, filterType);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                📋 Analysis History
              </h1>
              <p className="text-gray-600">
                Complete history of all your medical analyses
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

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Filter by Type:</label>
              <select
                value={filterType}
                onChange={(e) => handleFilterChange(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Types</option>
                <option value="image_analysis">Image Analysis</option>
                <option value="ensemble_analysis">Ensemble Analysis</option>
                <option value="fusion_analysis">Fusion Analysis</option>
                <option value="unet_segmentation">Visual Overlaying</option>
              </select>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                Showing {analysisHistory.length} results
              </div>
              {analysisHistory.length > 0 && (
                <div className="text-sm text-blue-600 font-medium">
                  💡 Tip: Click "Generate Report" on any card to create professional medical reports
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Analysis Cards Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">⏳</div>
            <p className="text-gray-500 text-lg">Loading analysis history...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="text-red-400 text-6xl mb-4">❌</div>
            <p className="text-red-500 text-lg mb-4">{error}</p>
            <button
              onClick={() => fetchAnalysisHistory(1, filterType)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition-colors"
            >
              🔄 Retry
            </button>
          </div>
        ) : analysisHistory.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📊</div>
            <p className="text-gray-500 text-lg mb-4">
              No analysis history found.
            </p>
            <button
              onClick={() => navigate("/dashboard")}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Start Your First Analysis
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {analysisHistory.map((analysis) => {
                const analysisInfo = getAnalysisInfo(analysis.analysis_type);
                const predictionInfo = getPredictionInfo(analysis);
                
                return (
                  <div
                    key={analysis.id}
                    className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer border border-gray-200 hover:border-blue-300 transform hover:-translate-y-1"
                  >
                    {/* Card Header */}
                    <div className="p-6 border-b border-gray-100">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <span className="text-2xl">{analysisInfo.icon}</span>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${analysisInfo.color}`}>
                            {analysisInfo.label}
                          </span>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAnalysisForReport(analysis);
                              setShowReportGenerator(true);
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-md text-sm font-medium transition-colors"
                            title="Generate Medical Report"
                          >
                            📄 Report
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteAnalysis(analysis.id);
                            }}
                            className="text-gray-400 hover:text-red-500 transition-colors text-lg"
                            title="Delete Analysis"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                      
                      <h3 className="font-semibold text-gray-800 mb-1">
                        {analysis.image_filename || `Analysis ${analysis.id?.slice(-6)}`}
                      </h3>
                      
                      <p className="text-sm text-gray-500">
                        {analysis.timestamp ? new Date(analysis.timestamp).toLocaleString() : 'Unknown date'}
                      </p>
                    </div>

                    {/* Card Body */}
                    <div className="p-6">
                      {/* Prediction Result */}
                      {predictionInfo && (
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700">Result:</span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              predictionInfo.prediction === 'tumor'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-green-100 text-green-700'
                            }`}>
                              {predictionInfo.prediction === 'tumor' ? '🔴 Tumor' : '🟢 Normal'}
                            </span>
                          </div>
                          
                          {predictionInfo.confidence && (
                            <div className="mb-2">
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-600">Confidence:</span>
                                <span className="font-medium">{predictionInfo.confidence.toFixed(1)}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full ${
                                    predictionInfo.confidence >= 80 ? 'bg-green-500' :
                                    predictionInfo.confidence >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                                  }`}
                                  style={{ width: `${predictionInfo.confidence}%` }}
                                ></div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Risk Category */}
                      {analysis.risk_category && (
                        <div className="mb-4">
                          <span className="text-sm font-medium text-gray-700">Risk Level:</span>
                          <div className="mt-1">
                            <span 
                              className="inline-block px-2 py-1 rounded-full text-xs font-medium text-white"
                              style={{ backgroundColor: getRiskColor(analysis.risk_category) }}
                            >
                              {getRiskLabel(analysis.risk_category)}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Tumor Regions */}
                      {typeof analysis.tumor_regions_detected === 'number' && (
                        <div className="mb-4">
                          <span className="text-sm font-medium text-gray-700">Regions Detected:</span>
                          <span className="ml-2 text-sm text-gray-600">
                            {analysis.tumor_regions_detected} suspicious area(s)
                          </span>
                        </div>
                      )}

                      {/* Model Used */}
                      {analysis.model_used && (
                        <div className="text-xs text-gray-500">
                          Model: {analysis.model_used}
                        </div>
                      )}
                    </div>

                    {/* Card Footer */}
                    <div className="px-6 py-3 bg-gray-50 rounded-b-xl border-t border-gray-200">
                      <div className="flex justify-between items-center">
                        <button 
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
                        >
                          View Details →
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAnalysisForReport(analysis);
                            setShowReportGenerator(true);
                          }}
                          className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                        >
                          <span>📄</span>
                          <span>Generate Report</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Previous
                </button>
                
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => handlePageChange(i + 1)}
                    className={`px-3 py-2 border rounded-md ${
                      currentPage === i + 1
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}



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
    </div>
  );
};

export default History;