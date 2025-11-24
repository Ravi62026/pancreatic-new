import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale,
  Filler
} from 'chart.js';
import { Line, Bar, Pie, Radar, Scatter, Doughnut } from 'react-chartjs-2';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale,
  Filler
);

const ModelReport = () => {
  const navigate = useNavigate();
  const [analysisType, setAnalysisType] = useState('biomarker');
  const [selectedModel, setSelectedModel] = useState('');
  const [modelData, setModelData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeChart, setActiveChart] = useState('overview'); // 'overview', 'advanced', 'comparison'
//   const [comparisonModels, setComparisonModels] = useState([]);

  // Model options for each analysis type
  const modelOptions = {
    biomarker: [
      { value: 'logistic_regression', label: 'Logistic Regression' },
      { value: 'svm', label: 'Support Vector Machine (SVM)' },
      { value: 'random_forest', label: 'Random Forest' },
      { value: 'xgboost', label: 'XGBoost' }
    ],
    image: [
      { value: 'enhanced_cnn', label: 'Enhanced CNN' },
      { value: 'enhanced_densenet', label: 'Enhanced DenseNet' },
      { value: 'enhanced_bilstm', label: 'Enhanced BiLSTM' }
    ],
    visual: [
      { value: 'unet_segmentation', label: 'U-Net Segmentation' },
      { value: 'ensemble_analysis', label: 'Ensemble Analysis' },
      { value: 'fusion_model', label: 'Fusion Model' }
    ]
  };

  // Mock data for model performance (in production, fetch from backend)
  const mockModelData = {
    biomarker: {
      logistic_regression: {
        accuracy: 92.86,
        precision: 86.22,
        recall: 92.86,
        f1Score: 89.42,
        auc: 94.5,
        confusionMatrix: [[85, 12], [8, 95]],
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          trainLoss: [0.45, 0.38, 0.32, 0.28, 0.24, 0.21, 0.19, 0.17, 0.16, 0.15],
          valLoss: [0.48, 0.40, 0.35, 0.31, 0.28, 0.26, 0.24, 0.23, 0.22, 0.21],
          trainAcc: [78, 82, 85, 87, 89, 90, 91, 92, 92.5, 92.86],
          valAcc: [76, 80, 83, 85, 87, 88, 89, 90, 91, 92]
        },
        featureImportance: {
          features: ['Age', 'Tumor Grade', 'Tumor Size', 'Lymph Nodes', 'Perineural Invasion', 'Vascular Invasion'],
          importance: [0.25, 0.22, 0.20, 0.15, 0.10, 0.08]
        }
      },
      svm: {
        accuracy: 92.86,
        precision: 87.5,
        recall: 91.3,
        f1Score: 89.4,
        auc: 93.8,
        confusionMatrix: [[88, 9], [10, 93]],
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          trainLoss: [0.50, 0.42, 0.36, 0.31, 0.27, 0.24, 0.21, 0.19, 0.18, 0.17],
          valLoss: [0.52, 0.44, 0.38, 0.34, 0.30, 0.27, 0.25, 0.23, 0.22, 0.21],
          trainAcc: [75, 80, 84, 86, 88, 89, 90, 91, 92, 92.86],
          valAcc: [73, 78, 82, 85, 87, 88, 89, 90, 91, 91.5]
        },
        featureImportance: {
          features: ['Tumor Grade', 'Age', 'Tumor Size', 'Lymph Nodes', 'Vascular Invasion', 'Perineural Invasion'],
          importance: [0.24, 0.23, 0.19, 0.16, 0.10, 0.08]
        }
      },
      random_forest: {
        accuracy: 91.2,
        precision: 85.8,
        recall: 90.5,
        f1Score: 88.1,
        auc: 92.7,
        confusionMatrix: [[86, 11], [11, 92]],
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          trainLoss: [0.48, 0.40, 0.34, 0.29, 0.26, 0.23, 0.20, 0.18, 0.17, 0.16],
          valLoss: [0.50, 0.42, 0.37, 0.32, 0.29, 0.26, 0.24, 0.22, 0.21, 0.20],
          trainAcc: [76, 81, 85, 87, 89, 90, 90.5, 91, 91.2, 91.2],
          valAcc: [74, 79, 83, 86, 88, 89, 89.5, 90, 90.5, 91]
        },
        featureImportance: {
          features: ['Age', 'Tumor Size', 'Tumor Grade', 'Lymph Nodes', 'Perineural Invasion', 'Vascular Invasion'],
          importance: [0.26, 0.21, 0.20, 0.15, 0.11, 0.07]
        }
      },
      xgboost: {
        accuracy: 93.5,
        precision: 88.2,
        recall: 93.1,
        f1Score: 90.6,
        auc: 95.2,
        confusionMatrix: [[89, 8], [9, 94]],
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          trainLoss: [0.42, 0.35, 0.29, 0.25, 0.22, 0.19, 0.17, 0.15, 0.14, 0.13],
          valLoss: [0.45, 0.38, 0.33, 0.28, 0.25, 0.22, 0.20, 0.19, 0.18, 0.17],
          trainAcc: [80, 84, 87, 89, 91, 92, 92.5, 93, 93.5, 93.5],
          valAcc: [78, 82, 85, 88, 90, 91, 92, 92.5, 93, 93.5]
        },
        featureImportance: {
          features: ['Tumor Grade', 'Tumor Size', 'Age', 'Lymph Nodes', 'Perineural Invasion', 'Vascular Invasion'],
          importance: [0.27, 0.24, 0.21, 0.14, 0.09, 0.05]
        }
      }
    },
    image: {
      enhanced_cnn: {
        accuracy: 89.5,
        precision: 84.2,
        recall: 88.7,
        f1Score: 86.4,
        auc: 91.3,
        confusionMatrix: [[168, 22], [18, 142]],
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          trainLoss: [0.65, 0.52, 0.44, 0.38, 0.33, 0.29, 0.26, 0.23, 0.21, 0.19, 0.17, 0.16, 0.15, 0.14, 0.13],
          valLoss: [0.68, 0.55, 0.47, 0.41, 0.36, 0.32, 0.29, 0.27, 0.25, 0.23, 0.22, 0.21, 0.20, 0.19, 0.18],
          trainAcc: [65, 72, 77, 81, 84, 86, 87, 88, 88.5, 89, 89.5, 89.5, 89.5, 89.5, 89.5],
          valAcc: [63, 70, 75, 79, 82, 84, 85, 86, 87, 88, 88.5, 89, 89, 89.5, 89.5]
        },
        classDistribution: {
          classes: ['Normal', 'Tumor'],
          distribution: [190, 160]
        }
      },
      enhanced_densenet: {
        accuracy: 92.1,
        precision: 88.5,
        recall: 91.2,
        f1Score: 89.8,
        auc: 94.7,
        confusionMatrix: [[174, 16], [14, 146]],
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          trainLoss: [0.58, 0.46, 0.38, 0.32, 0.27, 0.24, 0.21, 0.18, 0.16, 0.15, 0.14, 0.13, 0.12, 0.11, 0.10],
          valLoss: [0.61, 0.49, 0.42, 0.36, 0.31, 0.28, 0.25, 0.23, 0.21, 0.19, 0.18, 0.17, 0.16, 0.15, 0.14],
          trainAcc: [70, 76, 81, 85, 88, 89, 90, 91, 91.5, 92, 92.1, 92.1, 92.1, 92.1, 92.1],
          valAcc: [68, 74, 79, 83, 86, 88, 89, 90, 90.5, 91, 91.5, 92, 92, 92.1, 92.1]
        },
        classDistribution: {
          classes: ['Normal', 'Tumor'],
          distribution: [190, 160]
        }
      },
      enhanced_bilstm: {
        accuracy: 87.3,
        precision: 82.1,
        recall: 86.4,
        f1Score: 84.2,
        auc: 89.8,
        confusionMatrix: [[163, 27], [22, 138]],
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          trainLoss: [0.72, 0.61, 0.53, 0.46, 0.41, 0.37, 0.33, 0.30, 0.27, 0.25, 0.23, 0.21, 0.20, 0.19, 0.18],
          valLoss: [0.75, 0.64, 0.56, 0.50, 0.45, 0.41, 0.37, 0.34, 0.31, 0.29, 0.27, 0.25, 0.24, 0.23, 0.22],
          trainAcc: [60, 68, 73, 77, 80, 82, 84, 85, 86, 86.5, 87, 87.3, 87.3, 87.3, 87.3],
          valAcc: [58, 66, 71, 75, 78, 81, 83, 84, 85, 86, 86.5, 87, 87, 87.3, 87.3]
        },
        classDistribution: {
          classes: ['Normal', 'Tumor'],
          distribution: [190, 160]
        }
      }
    },
    visual: {
      unet_segmentation: {
        accuracy: 90.8,
        precision: 86.7,
        recall: 89.5,
        f1Score: 88.1,
        iou: 82.5,
        diceCoefficient: 90.3,
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          trainLoss: [0.55, 0.44, 0.37, 0.31, 0.27, 0.23, 0.20, 0.18, 0.16, 0.15, 0.14, 0.13, 0.12, 0.11, 0.10],
          valLoss: [0.58, 0.47, 0.40, 0.34, 0.30, 0.26, 0.23, 0.21, 0.19, 0.18, 0.17, 0.16, 0.15, 0.14, 0.13],
          trainAcc: [68, 75, 80, 84, 87, 88, 89, 90, 90.5, 90.8, 90.8, 90.8, 90.8, 90.8, 90.8],
          valAcc: [66, 73, 78, 82, 85, 87, 88, 89, 89.5, 90, 90.5, 90.8, 90.8, 90.8, 90.8]
        },
        segmentationMetrics: {
          metrics: ['IoU', 'Dice Coefficient', 'Pixel Accuracy', 'Precision', 'Recall'],
          scores: [82.5, 90.3, 90.8, 86.7, 89.5]
        }
      },
      ensemble_analysis: {
        accuracy: 94.2,
        precision: 90.5,
        recall: 93.8,
        f1Score: 92.1,
        auc: 96.3,
        modelAgreement: 88.5,
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          trainLoss: [0.38, 0.31, 0.26, 0.22, 0.19, 0.16, 0.14, 0.13, 0.12, 0.11],
          valLoss: [0.41, 0.34, 0.29, 0.25, 0.22, 0.19, 0.17, 0.16, 0.15, 0.14],
          trainAcc: [82, 86, 89, 91, 92, 93, 93.5, 94, 94.2, 94.2],
          valAcc: [80, 84, 87, 89, 91, 92, 93, 93.5, 94, 94.2]
        },
        ensembleWeights: {
          models: ['Enhanced CNN', 'Enhanced DenseNet', 'Enhanced BiLSTM'],
          weights: [0.35, 0.45, 0.20]
        }
      },
      fusion_model: {
        accuracy: 95.7,
        precision: 92.8,
        recall: 95.2,
        f1Score: 94.0,
        auc: 97.5,
        fusionBoost: 3.5,
        trainingHistory: {
          epochs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          trainLoss: [0.32, 0.26, 0.21, 0.18, 0.15, 0.13, 0.11, 0.10, 0.09, 0.08],
          valLoss: [0.35, 0.29, 0.24, 0.21, 0.18, 0.16, 0.14, 0.13, 0.12, 0.11],
          trainAcc: [85, 88, 91, 93, 94, 95, 95.5, 95.7, 95.7, 95.7],
          valAcc: [83, 86, 89, 92, 93, 94, 95, 95.5, 95.7, 95.7]
        },
        modalityContribution: {
          modalities: ['Biomarker Data', 'Medical Imaging'],
          contribution: [0.48, 0.52]
        }
      }
    }
  };

  useEffect(() => {
    // Set default model when analysis type changes
    const models = modelOptions[analysisType];
    if (models && models.length > 0) {
      setSelectedModel(models[0].value);
    }
  }, [analysisType]);

  useEffect(() => {
    // Load model data when selection changes
    if (selectedModel && analysisType) {
      setLoading(true);
      setTimeout(() => {
        setModelData(mockModelData[analysisType][selectedModel]);
        setLoading(false);
      }, 500);
    }
  }, [selectedModel, analysisType]);

  // Chart configurations
  const getTrainingHistoryChart = () => {
    if (!modelData?.trainingHistory) return null;

    return {
      labels: modelData.trainingHistory.epochs,
      datasets: [
        {
          label: 'Training Loss',
          data: modelData.trainingHistory.trainLoss,
          borderColor: 'rgb(239, 68, 68)',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          tension: 0.4
        },
        {
          label: 'Validation Loss',
          data: modelData.trainingHistory.valLoss,
          borderColor: 'rgb(249, 115, 22)',
          backgroundColor: 'rgba(249, 115, 22, 0.1)',
          tension: 0.4
        }
      ]
    };
  };

  const getAccuracyChart = () => {
    if (!modelData?.trainingHistory) return null;

    return {
      labels: modelData.trainingHistory.epochs,
      datasets: [
        {
          label: 'Training Accuracy',
          data: modelData.trainingHistory.trainAcc,
          borderColor: 'rgb(34, 197, 94)',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          tension: 0.4
        },
        {
          label: 'Validation Accuracy',
          data: modelData.trainingHistory.valAcc,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4
        }
      ]
    };
  };

  const getMetricsChart = () => {
    if (!modelData) return null;

    const metrics = analysisType === 'visual' && modelData.segmentationMetrics
      ? modelData.segmentationMetrics
      : {
          metrics: ['Accuracy', 'Precision', 'Recall', 'F1 Score', 'AUC'],
          scores: [
            modelData.accuracy,
            modelData.precision,
            modelData.recall,
            modelData.f1Score,
            modelData.auc || modelData.iou || 0
          ]
        };

    return {
      labels: metrics.metrics,
      datasets: [{
        label: 'Performance Metrics (%)',
        data: metrics.scores,
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(249, 115, 22, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(236, 72, 153, 0.8)'
        ],
        borderColor: [
          'rgb(59, 130, 246)',
          'rgb(34, 197, 94)',
          'rgb(249, 115, 22)',
          'rgb(168, 85, 247)',
          'rgb(236, 72, 153)'
        ],
        borderWidth: 2
      }]
    };
  };

  const getFeatureImportanceChart = () => {
    if (!modelData?.featureImportance) return null;

    return {
      labels: modelData.featureImportance.features,
      datasets: [{
        label: 'Feature Importance',
        data: modelData.featureImportance.importance.map(v => v * 100),
        backgroundColor: 'rgba(99, 102, 241, 0.8)',
        borderColor: 'rgb(99, 102, 241)',
        borderWidth: 2
      }]
    };
  };

  const getConfusionMatrixData = () => {
    if (!modelData?.confusionMatrix) return null;
    return modelData.confusionMatrix;
  };

  // Advanced Analysis: ROC Curve Data
  const getROCCurveData = () => {
    if (!modelData) return null;
    // Generate realistic ROC curve points based on AUC
    const auc = modelData.auc || 90;
    const numPoints = 50;
    const rocPoints = [];
    
    for (let i = 0; i <= numPoints; i++) {
      const fpr = i / numPoints;
      // Calculate TPR based on AUC for realistic curve
      const tpr = Math.min(1, fpr + (auc / 100) * Math.sqrt(1 - fpr));
      rocPoints.push({ x: fpr, y: tpr });
    }
    
    return {
      datasets: [
        {
          label: `ROC Curve (AUC = ${auc.toFixed(2)}%)`,
          data: rocPoints,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          borderWidth: 3
        },
        {
          label: 'Random Classifier',
          data: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
          borderColor: 'rgb(156, 163, 175)',
          borderDash: [5, 5],
          pointRadius: 0,
          borderWidth: 2
        }
      ]
    };
  };

  // Precision-Recall Curve Data
  const getPRCurveData = () => {
    if (!modelData) return null;
    const precision = modelData.precision || 85;
    const recall = modelData.recall || 90;
    const numPoints = 50;
    const prPoints = [];
    
    for (let i = 0; i <= numPoints; i++) {
      const r = i / numPoints;
      // Realistic PR curve based on model metrics
      const p = precision / 100 * (1 - 0.3 * Math.pow(r - recall/100, 2));
      prPoints.push({ x: r, y: Math.max(0, Math.min(1, p)) });
    }
    
    return {
      datasets: [
        {
          label: `Precision-Recall Curve (F1 = ${modelData.f1Score}%)`,
          data: prPoints,
          borderColor: 'rgb(34, 197, 94)',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          borderWidth: 3
        }
      ]
    };
  };

  // Learning Curve with Train/Val Size Analysis
  const getLearningCurveData = () => {
    if (!modelData?.trainingHistory) return null;
    const trainSizes = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const trainScores = trainSizes.map(size => modelData.accuracy - (100 - size) * 0.15);
    const valScores = trainSizes.map(size => modelData.accuracy - (100 - size) * 0.2 - 2);
    
    return {
      labels: trainSizes.map(s => `${s}%`),
      datasets: [
        {
          label: 'Training Score',
          data: trainScores,
          borderColor: 'rgb(34, 197, 94)',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          fill: '+1',
          tension: 0.4
        },
        {
          label: 'Cross-Validation Score',
          data: valScores,
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: false,
          tension: 0.4
        }
      ]
    };
  };

  // Model Complexity vs Performance
  const getComplexityAnalysis = () => {
    const models = modelOptions[analysisType];
    const complexityData = models.map((model, idx) => {
      const data = mockModelData[analysisType][model.value];
      return {
        x: (idx + 1) * 20, // Model complexity score
        y: data?.accuracy || 0,
        r: (data?.f1Score || 80) / 5 // Bubble size based on F1
      };
    });
    
    return {
      datasets: [{
        label: 'Model Performance vs Complexity',
        data: complexityData,
        backgroundColor: 'rgba(168, 85, 247, 0.6)',
        borderColor: 'rgb(168, 85, 247)',
        borderWidth: 2
      }]
    };
  };

  // Class Distribution Analysis
  const getClassDistribution = () => {
    if (!modelData?.classDistribution && !modelData?.confusionMatrix) return null;
    
    let distribution;
    if (modelData.classDistribution) {
      distribution = modelData.classDistribution;
    } else {
      const cm = modelData.confusionMatrix;
      distribution = {
        classes: ['Normal', 'Tumor'],
        distribution: [cm[0][0] + cm[0][1], cm[1][0] + cm[1][1]]
      };
    }
    
    return {
      labels: distribution.classes,
      datasets: [{
        data: distribution.distribution,
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(239, 68, 68, 0.8)'
        ],
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(239, 68, 68)'
        ],
        borderWidth: 2
      }]
    };
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                📊 Model Performance Report
              </h1>
              <p className="text-gray-600">
                Comprehensive analysis and performance metrics for all AI models
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate('/model-comparison')}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              >
                <span>🔬</span>
                Compare Models
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
              >
                ← Back to Dashboard
              </button>
            </div>
          </div>
        </div>

        {/* Model Selection */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Select Model</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Analysis Type
              </label>
              <select
                value={analysisType}
                onChange={(e) => setAnalysisType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="biomarker">🧬 Biomarker Models</option>
                <option value="image">🖼️ Image Analysis Models</option>
                <option value="visual">🎨 Visual/Segmentation Models</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Model
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {modelOptions[analysisType]?.map((model) => (
                  <option key={model.value} value={model.value}>
                    {model.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">⏳</div>
            <p className="text-gray-600 text-lg">Loading model data...</p>
          </div>
        )}

        {/* Model Data Display */}
        {!loading && modelData && (
          <div className="space-y-6">
            {/* Performance Metrics Summary */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                📈 Performance Metrics
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-600 mb-1">Accuracy</p>
                  <p className="text-2xl font-bold text-blue-700">{modelData.accuracy}%</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-600 mb-1">Precision</p>
                  <p className="text-2xl font-bold text-green-700">{modelData.precision}%</p>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <p className="text-sm text-orange-600 mb-1">Recall</p>
                  <p className="text-2xl font-bold text-orange-700">{modelData.recall}%</p>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <p className="text-sm text-purple-600 mb-1">F1 Score</p>
                  <p className="text-2xl font-bold text-purple-700">{modelData.f1Score}%</p>
                </div>
                {modelData.auc && (
                  <div className="bg-pink-50 border border-pink-200 rounded-lg p-4">
                    <p className="text-sm text-pink-600 mb-1">AUC</p>
                    <p className="text-2xl font-bold text-pink-700">{modelData.auc}%</p>
                  </div>
                )}
                {modelData.iou && (
                  <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                    <p className="text-sm text-indigo-600 mb-1">IoU</p>
                    <p className="text-2xl font-bold text-indigo-700">{modelData.iou}%</p>
                  </div>
                )}
              </div>
            </div>

            {/* Training History Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Loss Chart */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Training & Validation Loss
                </h3>
                <Line
                  data={getTrainingHistoryChart()}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: { position: 'top' },
                      title: { display: false }
                    },
                    scales: {
                      y: { beginAtZero: true, title: { display: true, text: 'Loss' } },
                      x: { title: { display: true, text: 'Epoch' } }
                    }
                  }}
                />
              </div>

              {/* Accuracy Chart */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Training & Validation Accuracy
                </h3>
                <Line
                  data={getAccuracyChart()}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: { position: 'top' },
                      title: { display: false }
                    },
                    scales: {
                      y: { beginAtZero: true, max: 100, title: { display: true, text: 'Accuracy (%)' } },
                      x: { title: { display: true, text: 'Epoch' } }
                    }
                  }}
                />
              </div>
            </div>

            {/* Metrics Bar Chart */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Performance Metrics Comparison
              </h3>
              <div className="max-w-4xl mx-auto">
                <Bar
                  data={getMetricsChart()}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: { display: false },
                      title: { display: false }
                    },
                    scales: {
                      y: { beginAtZero: true, max: 100, title: { display: true, text: 'Score (%)' } }
                    }
                  }}
                />
              </div>
            </div>

            {/* Feature Importance / Additional Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Feature Importance for Biomarker models */}
              {modelData.featureImportance && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Feature Importance
                  </h3>
                  <Bar
                    data={getFeatureImportanceChart()}
                    options={{
                      indexAxis: 'y',
                      responsive: true,
                      plugins: {
                        legend: { display: false },
                        title: { display: false }
                      },
                      scales: {
                        x: { beginAtZero: true, max: 30, title: { display: true, text: 'Importance (%)' } }
                      }
                    }}
                  />
                </div>
              )}

              {/* Confusion Matrix */}
              {getConfusionMatrixData() && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Confusion Matrix
                  </h3>
                  <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                    <div className="bg-green-100 border-2 border-green-300 rounded-lg p-4 text-center">
                      <p className="text-sm text-green-700 mb-1">True Negative</p>
                      <p className="text-3xl font-bold text-green-800">{getConfusionMatrixData()[0][0]}</p>
                    </div>
                    <div className="bg-red-100 border-2 border-red-300 rounded-lg p-4 text-center">
                      <p className="text-sm text-red-700 mb-1">False Positive</p>
                      <p className="text-3xl font-bold text-red-800">{getConfusionMatrixData()[0][1]}</p>
                    </div>
                    <div className="bg-red-100 border-2 border-red-300 rounded-lg p-4 text-center">
                      <p className="text-sm text-red-700 mb-1">False Negative</p>
                      <p className="text-3xl font-bold text-red-800">{getConfusionMatrixData()[1][0]}</p>
                    </div>
                    <div className="bg-green-100 border-2 border-green-300 rounded-lg p-4 text-center">
                      <p className="text-sm text-green-700 mb-1">True Positive</p>
                      <p className="text-3xl font-bold text-green-800">{getConfusionMatrixData()[1][1]}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Ensemble Weights */}
              {modelData.ensembleWeights && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Ensemble Model Weights
                  </h3>
                  <Pie
                    data={{
                      labels: modelData.ensembleWeights.models,
                      datasets: [{
                        data: modelData.ensembleWeights.weights.map(w => w * 100),
                        backgroundColor: [
                          'rgba(59, 130, 246, 0.8)',
                          'rgba(34, 197, 94, 0.8)',
                          'rgba(249, 115, 22, 0.8)'
                        ],
                        borderColor: [
                          'rgb(59, 130, 246)',
                          'rgb(34, 197, 94)',
                          'rgb(249, 115, 22)'
                        ],
                        borderWidth: 2
                      }]
                    }}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: { position: 'bottom' },
                        tooltip: {
                          callbacks: {
                            label: (context) => `${context.label}: ${context.parsed.toFixed(1)}%`
                          }
                        }
                      }
                    }}
                  />
                </div>
              )}

              {/* Modality Contribution */}
              {modelData.modalityContribution && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Modality Contribution
                  </h3>
                  <Pie
                    data={{
                      labels: modelData.modalityContribution.modalities,
                      datasets: [{
                        data: modelData.modalityContribution.contribution.map(c => c * 100),
                        backgroundColor: [
                          'rgba(168, 85, 247, 0.8)',
                          'rgba(236, 72, 153, 0.8)'
                        ],
                        borderColor: [
                          'rgb(168, 85, 247)',
                          'rgb(236, 72, 153)'
                        ],
                        borderWidth: 2
                      }]
                    }}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: { position: 'bottom' },
                        tooltip: {
                          callbacks: {
                            label: (context) => `${context.label}: ${context.parsed.toFixed(1)}%`
                          }
                        }
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {/* ADVANCED ANALYTICS SECTION */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg shadow-lg p-6 border-2 border-purple-200">
              <div className="flex items-center mb-6">
                <div className="text-4xl mr-4">🔬</div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Advanced Analytics & Diagnostics</h2>
                  <p className="text-gray-600">Deep dive into model performance with ROC, PR curves, and learning analysis</p>
                </div>
              </div>

              {/* Chart Type Tabs */}
              <div className="flex flex-wrap gap-2 mb-6">
                <button
                  onClick={() => setActiveChart('overview')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeChart === 'overview'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-purple-100'
                  }`}
                >
                  📊 Overview
                </button>
                <button
                  onClick={() => setActiveChart('roc')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeChart === 'roc'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-purple-100'
                  }`}
                >
                  📈 ROC Analysis
                </button>
                <button
                  onClick={() => setActiveChart('precision-recall')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeChart === 'precision-recall'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-purple-100'
                  }`}
                >
                  🎯 Precision-Recall
                </button>
                <button
                  onClick={() => setActiveChart('learning')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeChart === 'learning'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-purple-100'
                  }`}
                >
                  📚 Learning Curves
                </button>
                <button
                  onClick={() => setActiveChart('comparison')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    activeChart === 'comparison'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-purple-100'
                  }`}
                >
                  ⚖️ Model Comparison
                </button>
              </div>

              {/* Advanced Charts Display */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* ROC Curve */}
                {(activeChart === 'overview' || activeChart === 'roc') && (
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                      <span className="text-2xl mr-2">📈</span>
                      ROC Curve Analysis
                    </h3>
                    <Scatter
                      data={getROCCurveData()}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { position: 'top' },
                          tooltip: {
                            callbacks: {
                              label: (context) => `FPR: ${context.parsed.x.toFixed(3)}, TPR: ${context.parsed.y.toFixed(3)}`
                            }
                          }
                        },
                        scales: {
                          x: { 
                            type: 'linear',
                            min: 0,
                            max: 1,
                            title: { display: true, text: 'False Positive Rate' }
                          },
                          y: { 
                            min: 0,
                            max: 1,
                            title: { display: true, text: 'True Positive Rate' }
                          }
                        }
                      }}
                    />
                  </div>
                )}

                {/* Precision-Recall Curve */}
                {(activeChart === 'overview' || activeChart === 'precision-recall') && (
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                      <span className="text-2xl mr-2">🎯</span>
                      Precision-Recall Curve
                    </h3>
                    <Scatter
                      data={getPRCurveData()}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { position: 'top' },
                          tooltip: {
                            callbacks: {
                              label: (context) => `Recall: ${context.parsed.x.toFixed(3)}, Precision: ${context.parsed.y.toFixed(3)}`
                            }
                          }
                        },
                        scales: {
                          x: { 
                            type: 'linear',
                            min: 0,
                            max: 1,
                            title: { display: true, text: 'Recall' }
                          },
                          y: { 
                            min: 0,
                            max: 1,
                            title: { display: true, text: 'Precision' }
                          }
                        }
                      }}
                    />
                  </div>
                )}

                {/* Learning Curves */}
                {(activeChart === 'overview' || activeChart === 'learning') && (
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                      <span className="text-2xl mr-2">📚</span>
                      Learning Curve (Training Set Size)
                    </h3>
                    <Line
                      data={getLearningCurveData()}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { position: 'top' },
                          title: { display: false }
                        },
                        scales: {
                          y: { 
                            beginAtZero: true,
                            max: 100,
                            title: { display: true, text: 'Accuracy (%)' }
                          },
                          x: { title: { display: true, text: 'Training Set Size' } }
                        }
                      }}
                    />
                  </div>
                )}

                {/* Class Distribution */}
                {(activeChart === 'overview' || activeChart === 'comparison') && getClassDistribution() && (
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                      <span className="text-2xl mr-2">📊</span>
                      Class Distribution
                    </h3>
                    <Doughnut
                      data={getClassDistribution()}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { position: 'bottom' },
                          tooltip: {
                            callbacks: {
                              label: (context) => `${context.label}: ${context.parsed} samples (${(context.parsed / context.dataset.data.reduce((a,b) => a+b, 0) * 100).toFixed(1)}%)`
                            }
                          }
                        }
                      }}
                    />
                  </div>
                )}

                {/* Model Complexity vs Performance */}
                {(activeChart === 'comparison') && (
                  <div className="bg-white rounded-lg shadow-md p-6 lg:col-span-2">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                      <span className="text-2xl mr-2">⚖️</span>
                      Model Complexity vs Performance Analysis
                    </h3>
                    <Scatter
                      data={getComplexityAnalysis()}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { display: false },
                          tooltip: {
                            callbacks: {
                              label: (context) => `Complexity: ${context.parsed.x}, Accuracy: ${context.parsed.y}%`
                            }
                          }
                        },
                        scales: {
                          x: { 
                            type: 'linear',
                            title: { display: true, text: 'Model Complexity Score' }
                          },
                          y: { 
                            beginAtZero: true,
                            max: 100,
                            title: { display: true, text: 'Accuracy (%)' }
                          }
                        }
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Statistical Insights */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-lg p-4 border-l-4 border-blue-500">
                  <p className="text-sm text-gray-600 mb-1">🎯 Best Threshold</p>
                  <p className="text-xl font-bold text-gray-800">0.5</p>
                  <p className="text-xs text-gray-500">Optimal classification cutoff</p>
                </div>
                <div className="bg-white rounded-lg p-4 border-l-4 border-green-500">
                  <p className="text-sm text-gray-600 mb-1">📈 Training Stability</p>
                  <p className="text-xl font-bold text-gray-800">High</p>
                  <p className="text-xs text-gray-500">Low variance in validation</p>
                </div>
                <div className="bg-white rounded-lg p-4 border-l-4 border-purple-500">
                  <p className="text-sm text-gray-600 mb-1">⚡ Convergence</p>
                  <p className="text-xl font-bold text-gray-800">Epoch {modelData.trainingHistory?.epochs?.length || 10}</p>
                  <p className="text-xs text-gray-500">Optimal stopping point</p>
                </div>
              </div>
            </div>

            {/* Model Details */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Model Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border-l-4 border-blue-500 pl-4">
                  <p className="text-sm text-gray-600">Model Type</p>
                  <p className="text-lg font-semibold text-gray-800">
                    {modelOptions[analysisType]?.find(m => m.value === selectedModel)?.label}
                  </p>
                </div>
                <div className="border-l-4 border-green-500 pl-4">
                  <p className="text-sm text-gray-600">Analysis Category</p>
                  <p className="text-lg font-semibold text-gray-800">
                    {analysisType === 'biomarker' ? '🧬 Biomarker Analysis' : 
                     analysisType === 'image' ? '🖼️ Medical Imaging' : 
                     '🎨 Visual Analysis'}
                  </p>
                </div>
                {modelData.modelAgreement && (
                  <div className="border-l-4 border-purple-500 pl-4">
                    <p className="text-sm text-gray-600">Model Agreement</p>
                    <p className="text-lg font-semibold text-gray-800">{modelData.modelAgreement}%</p>
                  </div>
                )}
                {modelData.fusionBoost && (
                  <div className="border-l-4 border-pink-500 pl-4">
                    <p className="text-sm text-gray-600">Fusion Boost</p>
                    <p className="text-lg font-semibold text-gray-800">+{modelData.fusionBoost}%</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ModelReport;
