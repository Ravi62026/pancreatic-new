import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ModelComparison = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('biomarker');
  const [expandedModel, setExpandedModel] = useState(null);

  // Model details with comprehensive information
  const modelDetails = {
    biomarker: {
      logistic_regression: {
        name: 'Logistic Regression',
        accuracy: 92.86,
        precision: 86.22,
        recall: 92.86,
        f1Score: 89.42,
        auc: 94.5,
        description: 'A linear model for binary classification using logistic function. Best for interpretable results with clear feature importance.',
        pros: ['Fast training', 'Highly interpretable', 'Low computational cost', 'Good baseline performance'],
        cons: ['Assumes linear relationships', 'May underfit complex patterns', 'Sensitive to outliers'],
        useCase: 'Ideal for quick analysis and when model interpretability is crucial',
        trainingTime: '< 1 minute',
        complexity: 'Low'
      },
      svm: {
        name: 'Support Vector Machine (SVM)',
        accuracy: 92.86,
        precision: 87.5,
        recall: 91.3,
        f1Score: 89.4,
        auc: 93.8,
        description: 'Finds optimal hyperplane to separate classes using kernel trick. Excellent for high-dimensional data.',
        pros: ['Effective in high dimensions', 'Memory efficient', 'Versatile kernel functions', 'Robust to overfitting'],
        cons: ['Slower training on large datasets', 'Requires careful parameter tuning', 'Less interpretable'],
        useCase: 'Best for complex biomarker patterns with non-linear relationships',
        trainingTime: '2-3 minutes',
        complexity: 'Medium'
      },
      random_forest: {
        name: 'Random Forest',
        accuracy: 91.2,
        precision: 85.8,
        recall: 90.5,
        f1Score: 88.1,
        auc: 92.7,
        description: 'Ensemble of decision trees using bagging. Reduces overfitting and provides feature importance.',
        pros: ['Handles non-linear relationships', 'Feature importance ranking', 'Robust to outliers', 'No feature scaling needed'],
        cons: ['Can be slow on large datasets', 'Less interpretable than single trees', 'May overfit noisy data'],
        useCase: 'Great for balanced performance and feature analysis',
        trainingTime: '3-5 minutes',
        complexity: 'Medium-High'
      },
      xgboost: {
        name: 'XGBoost',
        accuracy: 93.5,
        precision: 88.2,
        recall: 93.1,
        f1Score: 90.6,
        auc: 95.2,
        description: 'Gradient boosting framework with regularization. State-of-the-art performance for tabular data.',
        pros: ['Highest accuracy', 'Built-in regularization', 'Handles missing values', 'Feature importance'],
        cons: ['Requires careful tuning', 'Longer training time', 'Can overfit if not tuned properly'],
        useCase: 'Best overall performance for biomarker analysis',
        trainingTime: '5-7 minutes',
        complexity: 'High'
      }
    },
    image: {
      enhanced_cnn: {
        name: 'Enhanced CNN',
        accuracy: 89.5,
        precision: 84.2,
        recall: 88.7,
        f1Score: 86.4,
        auc: 91.3,
        description: 'Convolutional Neural Network with enhanced architecture. Extracts spatial features from medical images.',
        pros: ['Good baseline for images', 'Fast inference', 'Moderate resource usage', 'Transfer learning capable'],
        cons: ['May miss fine details', 'Requires data augmentation', 'Less accurate than DenseNet'],
        useCase: 'Quick image analysis with reasonable accuracy',
        trainingTime: '15-20 minutes',
        complexity: 'Medium',
        architecture: 'Conv2D → MaxPool → Conv2D → MaxPool → Dense → Output',
        parameters: '~2.5M parameters'
      },
      enhanced_densenet: {
        name: 'Enhanced DenseNet',
        accuracy: 92.1,
        precision: 88.5,
        recall: 91.2,
        f1Score: 89.8,
        auc: 94.7,
        description: 'Dense Convolutional Network with skip connections. Best feature reuse and gradient flow.',
        pros: ['Highest image accuracy', 'Feature reuse', 'Better gradient flow', 'Fewer parameters than ResNet'],
        cons: ['Higher memory usage', 'Slower training', 'Complex architecture'],
        useCase: 'Best for detailed tumor detection and classification',
        trainingTime: '25-30 minutes',
        complexity: 'High',
        architecture: 'DenseBlock → Transition → DenseBlock → Global Pool → Output',
        parameters: '~8M parameters'
      },
      enhanced_bilstm: {
        name: 'Enhanced BiLSTM',
        accuracy: 87.3,
        precision: 82.1,
        recall: 86.4,
        f1Score: 84.2,
        auc: 89.8,
        description: 'Bidirectional LSTM for sequential image analysis. Captures temporal patterns in image sequences.',
        pros: ['Good for image sequences', 'Captures temporal patterns', 'Bidirectional context', 'Handles variable lengths'],
        cons: ['Lower accuracy on single images', 'Slower inference', 'Requires sequential data'],
        useCase: 'Best for analyzing CT scan sequences and temporal changes',
        trainingTime: '30-35 minutes',
        complexity: 'High',
        architecture: 'BiLSTM → BiLSTM → Attention → Dense → Output',
        parameters: '~5M parameters'
      }
    }
  };

  // Comparison table data
  const getComparisonData = () => {
    const models = modelDetails[selectedCategory];
    return Object.entries(models).map(([key, model]) => ({
      key,
      ...model
    }));
  };

  const toggleModelExpansion = (modelKey) => {
    setExpandedModel(expandedModel === modelKey ? null : modelKey);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                🔬 Model Comparison & Details
              </h1>
              <p className="text-gray-600">
                Compare all models side-by-side with detailed information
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

        {/* Category Selection */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Select Category</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedCategory('biomarker')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                selectedCategory === 'biomarker'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🧬 Biomarker Models (4)
            </button>
            <button
              onClick={() => setSelectedCategory('image')}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                selectedCategory === 'image'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🖼️ Image Analysis Models (3)
            </button>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6 overflow-x-auto">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            📊 Performance Comparison Table
          </h2>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-3 text-left font-semibold">Model</th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">Accuracy</th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">Precision</th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">Recall</th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">F1 Score</th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">AUC</th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">Complexity</th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">Training Time</th>
              </tr>
            </thead>
            <tbody>
              {getComparisonData().map((model, idx) => (
                <tr key={model.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="border border-gray-300 px-4 py-3 font-medium">{model.name}</td>
                  <td className="border border-gray-300 px-4 py-3 text-center">
                    <span className={`font-bold ${model.accuracy >= 92 ? 'text-green-600' : 'text-blue-600'}`}>
                      {model.accuracy}%
                    </span>
                  </td>
                  <td className="border border-gray-300 px-4 py-3 text-center">{model.precision}%</td>
                  <td className="border border-gray-300 px-4 py-3 text-center">{model.recall}%</td>
                  <td className="border border-gray-300 px-4 py-3 text-center">{model.f1Score}%</td>
                  <td className="border border-gray-300 px-4 py-3 text-center">{model.auc}%</td>
                  <td className="border border-gray-300 px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      model.complexity === 'Low' ? 'bg-green-100 text-green-700' :
                      model.complexity === 'Medium' || model.complexity === 'Medium-High' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {model.complexity}
                    </span>
                  </td>
                  <td className="border border-gray-300 px-4 py-3 text-center text-sm">{model.trainingTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Best Model Recommendation */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg shadow-md p-6 mb-6 border-2 border-green-200">
          <div className="flex items-start">
            <div className="text-4xl mr-4">🏆</div>
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Recommended Model</h3>
              {selectedCategory === 'biomarker' ? (
                <div>
                  <p className="text-lg font-semibold text-green-700 mb-2">XGBoost - Best Overall Performance</p>
                  <p className="text-gray-700">
                    With 93.5% accuracy and 95.2% AUC, XGBoost provides the best performance for biomarker analysis. 
                    It handles complex patterns and provides excellent feature importance insights.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-lg font-semibold text-purple-700 mb-2">Enhanced DenseNet - Best Image Analysis</p>
                  <p className="text-gray-700">
                    Achieving 92.1% accuracy with superior feature reuse, DenseNet is the top choice for medical image 
                    classification and tumor detection tasks.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Detailed Model Information */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">📋 Detailed Model Information</h2>
          
          {getComparisonData().map((model) => (
            <div key={model.key} className="bg-white rounded-lg shadow-md overflow-hidden">
              {/* Model Header - Clickable */}
              <button
                onClick={() => toggleModelExpansion(model.key)}
                className="w-full px-6 py-4 flex justify-between items-center hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="text-3xl">
                    {selectedCategory === 'biomarker' ? '🧬' : '🖼️'}
                  </div>
                  <div className="text-left">
                    <h3 className="text-xl font-bold text-gray-800">{model.name}</h3>
                    <p className="text-sm text-gray-600">{model.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-2xl font-bold text-blue-600">{model.accuracy}%</p>
                    <p className="text-xs text-gray-500">Accuracy</p>
                  </div>
                  <svg
                    className={`w-6 h-6 text-gray-400 transition-transform ${
                      expandedModel === model.key ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {/* Expanded Details */}
              {expandedModel === model.key && (
                <div className="px-6 pb-6 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                    {/* Performance Metrics */}
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                        <span className="text-xl mr-2">📊</span>
                        Performance Metrics
                      </h4>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center bg-blue-50 px-3 py-2 rounded">
                          <span className="text-gray-700">Accuracy</span>
                          <span className="font-bold text-blue-600">{model.accuracy}%</span>
                        </div>
                        <div className="flex justify-between items-center bg-green-50 px-3 py-2 rounded">
                          <span className="text-gray-700">Precision</span>
                          <span className="font-bold text-green-600">{model.precision}%</span>
                        </div>
                        <div className="flex justify-between items-center bg-orange-50 px-3 py-2 rounded">
                          <span className="text-gray-700">Recall</span>
                          <span className="font-bold text-orange-600">{model.recall}%</span>
                        </div>
                        <div className="flex justify-between items-center bg-purple-50 px-3 py-2 rounded">
                          <span className="text-gray-700">F1 Score</span>
                          <span className="font-bold text-purple-600">{model.f1Score}%</span>
                        </div>
                        <div className="flex justify-between items-center bg-pink-50 px-3 py-2 rounded">
                          <span className="text-gray-700">AUC</span>
                          <span className="font-bold text-pink-600">{model.auc}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Model Characteristics */}
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                        <span className="text-xl mr-2">⚙️</span>
                        Model Characteristics
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Complexity</p>
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            model.complexity === 'Low' ? 'bg-green-100 text-green-700' :
                            model.complexity.includes('Medium') ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {model.complexity}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Training Time</p>
                          <p className="font-semibold text-gray-800">{model.trainingTime}</p>
                        </div>
                        {model.architecture && (
                          <div>
                            <p className="text-sm text-gray-600 mb-1">Architecture</p>
                            <p className="text-sm font-mono text-gray-700 bg-gray-100 px-2 py-1 rounded">
                              {model.architecture}
                            </p>
                          </div>
                        )}
                        {model.parameters && (
                          <div>
                            <p className="text-sm text-gray-600 mb-1">Parameters</p>
                            <p className="font-semibold text-gray-800">{model.parameters}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pros */}
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                        <span className="text-xl mr-2">✅</span>
                        Advantages
                      </h4>
                      <ul className="space-y-2">
                        {model.pros.map((pro, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="text-green-500 mr-2">•</span>
                            <span className="text-gray-700 text-sm">{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Cons */}
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center">
                        <span className="text-xl mr-2">⚠️</span>
                        Limitations
                      </h4>
                      <ul className="space-y-2">
                        {model.cons.map((con, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="text-orange-500 mr-2">•</span>
                            <span className="text-gray-700 text-sm">{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Use Case */}
                  <div className="mt-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
                    <h4 className="font-semibold text-gray-800 mb-2 flex items-center">
                      <span className="text-xl mr-2">💡</span>
                      Best Use Case
                    </h4>
                    <p className="text-gray-700">{model.useCase}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ModelComparison;
