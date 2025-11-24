import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="bg-white">
      {/* Hero Section - Enhanced with gradient and animations */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-20 min-h-screen flex items-center">
        {/* Animated background shapes */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
          <div className="absolute top-40 right-10 w-72 h-72 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-40 w-72 h-72 bg-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>

        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
          <div className="space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg border border-blue-100">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </span>
              <span className="text-sm font-semibold text-gray-700">AI-Powered Medical Analysis</span>
            </div>

            {/* Main Heading with gradient text */}
            <h1 className="text-5xl lg:text-7xl font-extrabold leading-tight">
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Advanced AI
              </span>
              <br />
              <span className="text-gray-900">for Pancreatic</span>
              <br />
              <span className="text-gray-900">Cancer Analysis</span>
            </h1>

            {/* Description */}
            <p className="text-xl text-gray-600 leading-relaxed max-w-xl">
              Revolutionizing diagnosis with <span className="font-semibold text-blue-600">10+ AI models</span> 
              trained on <span className="font-semibold text-purple-600">7,500+ medical images</span> and 
              <span className="font-semibold text-pink-600">1,084 patient records</span> for unparalleled accuracy.
            </p>

            {/* Stats badges */}
            <div className="flex flex-wrap gap-4">
              <div className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-xl shadow-lg border border-gray-100">
                <div className="text-2xl font-bold text-blue-600">95.7%</div>
                <div className="text-sm text-gray-600">Best Accuracy</div>
              </div>
              <div className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-xl shadow-lg border border-gray-100">
                <div className="text-2xl font-bold text-purple-600">7,500+</div>
                <div className="text-sm text-gray-600">Medical Images</div>
              </div>
              <div className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-xl shadow-lg border border-gray-100">
                <div className="text-2xl font-bold text-pink-600">1,084</div>
                <div className="text-sm text-gray-600">Patient Records</div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              {isAuthenticated ? (
                <button 
                  className="group relative bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
                  onClick={() => navigate('/dashboard')}
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Go to Dashboard
                    <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </span>
                </button>
              ) : (
                <>
                  <button 
                    className="group relative bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
                    onClick={() => navigate('/auth')}
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      Get Started Free
                      <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </span>
                  </button>
                  <button 
                    className="group border-2 border-gray-300 hover:border-blue-600 text-gray-700 hover:text-blue-600 hover:bg-blue-50 px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300"
                    onClick={() => navigate('/about')}
                  >
                    <span className="flex items-center gap-2">
                      Learn More
                      <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right side - 3D floating elements */}
          <div className="relative flex justify-center items-center">
            <div className="relative w-full h-[500px]">
              {/* Floating cards with 3D effect - repositioned to avoid overlap */}
              <div className="absolute top-0 right-8 bg-white/90 backdrop-blur-sm p-5 rounded-2xl shadow-2xl border border-gray-100 transform hover:scale-105 transition-all duration-300 hover:shadow-blue-200 animate-float">
                <div className="text-4xl mb-2">🧬</div>
                <div className="text-sm font-semibold text-gray-700">Biomarker ML</div>
                <div className="text-xs text-blue-600 font-bold">1,084 Patients</div>
              </div>

              <div className="absolute bottom-8 left-0 bg-white/90 backdrop-blur-sm p-5 rounded-2xl shadow-2xl border border-gray-100 transform hover:scale-105 transition-all duration-300 hover:shadow-purple-200 animate-float animation-delay-2000">
                <div className="text-4xl mb-2">🖼️</div>
                <div className="text-sm font-semibold text-gray-700">Deep Learning</div>
                <div className="text-xs text-purple-600 font-bold">2,500+ CT Images</div>
              </div>

              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gradient-to-br from-blue-500 to-purple-600 p-6 rounded-2xl shadow-2xl hover:scale-105 transition-all duration-300 animate-float animation-delay-4000 z-10">
                <div className="text-5xl mb-2">🔬</div>
                <div className="text-sm font-bold text-white">AI Fusion</div>
                <div className="text-xs text-white/90">95.7% Accuracy</div>
              </div>

              <div className="absolute top-12 left-8 bg-white/90 backdrop-blur-sm p-5 rounded-2xl shadow-2xl border border-gray-100 transform hover:scale-105 transition-all duration-300 hover:shadow-pink-200 animate-float animation-delay-1000">
                <div className="text-4xl mb-2">🎨</div>
                <div className="text-sm font-semibold text-gray-700">U-Net Segmentation</div>
                <div className="text-xs text-pink-600 font-bold">4,000+ DICOM/NII</div>
              </div>
            </div>
          </div>
        </div>

        {/* Add custom CSS for animations */}
        <style>{`
          @keyframes blob {
            0%, 100% {
              transform: translate(0px, 0px) scale(1);
            }
            33% {
              transform: translate(30px, -50px) scale(1.1);
            }
            66% {
              transform: translate(-20px, 20px) scale(0.9);
            }
          }
          @keyframes float {
            0%, 100% {
              transform: translateY(0px);
            }
            50% {
              transform: translateY(-20px);
            }
          }
          .animate-blob {
            animation: blob 7s infinite;
          }
          .animate-float {
            animation: float 3s ease-in-out infinite;
          }
          .animation-delay-1000 {
            animation-delay: 1s;
          }
          .animation-delay-2000 {
            animation-delay: 2s;
          }
          .animation-delay-4000 {
            animation-delay: 4s;
          }
        `}</style>
      </section>

      {/* Features Section - Enhanced with cards and gradients */}
      <section className="py-20 bg-white relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-50 to-white"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          {/* Section Header */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-full mb-4">
              <span className="text-blue-600 font-semibold text-sm">COMPREHENSIVE PLATFORM</span>
            </div>
            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
              Multi-Modal AI Analysis
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Combining biomarker analysis, deep learning imaging, and visual segmentation 
              for the most comprehensive pancreatic cancer detection available.
            </p>
          </div>

          {/* Feature Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Biomarker Analysis Card */}
            <div className="group relative bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-2xl hover:border-blue-200 transition-all duration-300 hover:-translate-y-2">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-blue-600 rounded-t-2xl"></div>
              <div className="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-300">🧬</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Biomarker Analysis</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Advanced ML models analyze 12 clinical biomarkers including age, tumor characteristics, 
                and risk factors for precise cancer staging and risk assessment.
              </p>
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>1,084 patient records analyzed</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>4 ML algorithms (LR, SVM, RF, XGBoost)</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>12 clinical biomarkers</span>
                </div>
              </div>
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                <div className="text-sm text-gray-600 mb-1">Best Accuracy</div>
                <div className="text-3xl font-bold text-blue-600">93.5%</div>
                <div className="text-xs text-gray-500">XGBoost Model</div>
              </div>
            </div>

            {/* Image Analysis Card */}
            <div className="group relative bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-2xl hover:border-purple-200 transition-all duration-300 hover:-translate-y-2">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-purple-600 rounded-t-2xl"></div>
              <div className="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-300">🖼️</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Deep Learning Imaging</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">
                State-of-the-art CNN, DenseNet, and BiLSTM architectures process medical images 
                for tumor detection, classification, and risk stratification.
              </p>
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <svg className="w-5 h-5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>2,500+ CT scan images</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <svg className="w-5 h-5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>3 deep learning architectures</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <svg className="w-5 h-5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>Grad-CAM visualization</span>
                </div>
              </div>
              <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                <div className="text-sm text-gray-600 mb-1">Best Accuracy</div>
                <div className="text-3xl font-bold text-purple-600">92.1%</div>
                <div className="text-xs text-gray-500">Enhanced DenseNet</div>
              </div>
            </div>

            {/* Fusion AI Card */}
            <div className="group relative bg-gradient-to-br from-pink-500 to-orange-500 rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 text-white">
              <div className="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-300">🔬</div>
              <h3 className="text-2xl font-bold mb-4">AI Fusion Technology</h3>
              <p className="text-white/90 mb-6 leading-relaxed">
                Hybrid model combining biomarker data with medical imaging plus U-Net segmentation 
                for the most comprehensive cancer detection and staging available.
              </p>
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-sm text-white/90">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>Multi-modal data fusion</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-white/90">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>4,000+ DICOM/NIfTI for segmentation</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-white/90">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  <span>Ensemble & U-Net models</span>
                </div>
              </div>
              <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4 border border-white/30">
                <div className="text-sm text-white/90 mb-1">⭐ Best Overall Accuracy</div>
                <div className="text-3xl font-bold text-white">95.7%</div>
                <div className="text-xs text-white/80">Fusion AI Model</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="statistics">
        <div className="container">
          <h2>Powered by Massive Medical Datasets</h2>
          <p className="text-center text-gray-600 mb-12 max-w-3xl mx-auto">
            Our AI models are trained on comprehensive, diverse medical datasets ensuring 
            robust performance across different patient populations and imaging modalities.
          </p>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-number">1,084</div>
              <div className="stat-label">Patient Records</div>
              <div className="stat-source">TCGA-PAAD Biomarker Dataset</div>
              <div className="text-sm text-blue-600 font-semibold mt-2">🧬 ML Models Training</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">2,500+</div>
              <div className="stat-label">CT Scan Images</div>
              <div className="stat-source">Deep Learning Dataset</div>
              <div className="text-sm text-purple-600 font-semibold mt-2">🖼️ CNN, DenseNet, BiLSTM</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">4,000+</div>
              <div className="stat-label">DICOM & NIfTI Images</div>
              <div className="stat-source">Segmentation Training Set</div>
              <div className="text-sm text-pink-600 font-semibold mt-2">🎨 U-Net Architecture</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">95.7%</div>
              <div className="stat-label">Best Model Accuracy</div>
              <div className="stat-source">Fusion AI Model</div>
              <div className="text-sm text-green-600 font-semibold mt-2">🔬 Multi-Modal Analysis</div>
            </div>
          </div>
          
          {/* Dataset breakdown */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
              <div className="text-3xl mb-2">🧬</div>
              <h4 className="font-bold text-gray-800 mb-2">Biomarker Analysis</h4>
              <div className="text-sm text-gray-700 space-y-1">
                <p>• 1,084 patient records</p>
                <p>• 12 clinical biomarkers</p>
                <p>• 4 ML algorithms</p>
                <p className="text-blue-600 font-semibold">✓ 93.5% accuracy (XGBoost)</p>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
              <div className="text-3xl mb-2">🖼️</div>
              <h4 className="font-bold text-gray-800 mb-2">Image Analysis</h4>
              <div className="text-sm text-gray-700 space-y-1">
                <p>• 2,500+ CT scan images</p>
                <p>• 3 deep learning models</p>
                <p>• CNN, DenseNet, BiLSTM</p>
                <p className="text-purple-600 font-semibold">✓ 92.1% accuracy (DenseNet)</p>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-6 rounded-xl border border-pink-200">
              <div className="text-3xl mb-2">🎨</div>
              <h4 className="font-bold text-gray-800 mb-2">Visual Segmentation</h4>
              <div className="text-sm text-gray-700 space-y-1">
                <p>• 4,000+ DICOM/NIfTI files</p>
                <p>• U-Net architecture</p>
                <p>• Pixel-level accuracy</p>
                <p className="text-pink-600 font-semibold">✓ 90.8% accuracy + 90.3% Dice</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Technology Section - Redesigned with modern UI */}
      <section className="py-20 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 text-white relative overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute top-40 right-20 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-20 left-1/2 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          {/* Section Header */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-4">
              <span className="text-white font-semibold text-sm">CUTTING-EDGE TECHNOLOGY</span>
            </div>
            <h2 className="text-4xl lg:text-5xl font-bold mb-4">
              Powered by Advanced AI & Deep Learning
            </h2>
            <p className="text-xl text-white/80 max-w-3xl mx-auto">
              Our platform combines traditional ML, deep learning, and segmentation models 
              trained on 7,500+ medical images for unparalleled diagnostic accuracy.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left: Features */}
            <div className="space-y-8">
              <div className="group flex gap-6">
                <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center text-3xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  ⚡
                </div>
                <div>
                  <h4 className="text-xl font-bold mb-2">Real-Time Analysis</h4>
                  <p className="text-white/70 leading-relaxed">
                    Get instant predictions with confidence scores and risk assessments. 
                    Our optimized models deliver results in seconds, not minutes.
                  </p>
                </div>
              </div>

              <div className="group flex gap-6">
                <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl flex items-center justify-center text-3xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  🎯
                </div>
                <div>
                  <h4 className="text-xl font-bold mb-2">Clinical-Grade Precision</h4>
                  <p className="text-white/70 leading-relaxed">
                    Achieve up to 95.7% accuracy with our fusion model. Each prediction includes 
                    detailed confidence metrics and risk stratification.
                  </p>
                </div>
              </div>

              <div className="group flex gap-6">
                <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-pink-400 to-pink-600 rounded-2xl flex items-center justify-center text-3xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  📋
                </div>
                <div>
                  <h4 className="text-xl font-bold mb-2">Comprehensive Reports</h4>
                  <p className="text-white/70 leading-relaxed">
                    Detailed PDF reports with AI-generated insights, visualizations, and 
                    clinical recommendations for informed decision-making.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Model List */}
            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 border border-white/20 shadow-2xl">
              <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <span className="text-3xl">🧠</span>
                10+ AI Models Available
              </h3>
              
              <div className="space-y-6">
                {/* Biomarker ML */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xl">🧬</span>
                    <strong className="text-lg">Biomarker ML Models</strong>
                  </div>
                  <div className="space-y-2 ml-8">
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">Logistic Regression</span>
                      <span className="text-blue-400 font-semibold">92.86%</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">Support Vector Machine</span>
                      <span className="text-blue-400 font-semibold">92.86%</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">Random Forest</span>
                      <span className="text-blue-400 font-semibold">91.2%</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">XGBoost</span>
                      <span className="text-green-400 font-semibold">93.5%</span>
                    </div>
                  </div>
                </div>

                {/* Deep Learning */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xl">🖼️</span>
                    <strong className="text-lg">Deep Learning Models</strong>
                  </div>
                  <div className="space-y-2 ml-8">
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">Enhanced CNN</span>
                      <span className="text-purple-400 font-semibold">89.5%</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">Enhanced DenseNet</span>
                      <span className="text-green-400 font-semibold">92.1%</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">Enhanced BiLSTM</span>
                      <span className="text-purple-400 font-semibold">87.3%</span>
                    </div>
                  </div>
                </div>

                {/* Visual/Fusion */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xl">🎨</span>
                    <strong className="text-lg">Visual & Fusion Models</strong>
                  </div>
                  <div className="space-y-2 ml-8">
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">U-Net Segmentation</span>
                      <span className="text-pink-400 font-semibold">90.8%</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 rounded-lg px-4 py-2 hover:bg-white/10 transition-colors">
                      <span className="text-white/80">Ensemble Analysis</span>
                      <span className="text-green-400 font-semibold">94.2%</span>
                    </div>
                    <div className="flex justify-between items-center bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-lg px-4 py-2 border border-yellow-400/30">
                      <span className="text-white font-semibold">⭐ Fusion Model</span>
                      <span className="text-yellow-400 font-bold text-lg">95.7%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section - Enhanced with gradient and modern design */}
      {!isAuthenticated && (
        <section className="relative py-20 overflow-hidden">
          {/* Gradient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600"></div>
          
          {/* Animated overlay */}
          <div className="absolute inset-0">
            <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-3xl opacity-10 animate-blob"></div>
            <div className="absolute bottom-10 right-10 w-72 h-72 bg-white rounded-full mix-blend-overlay filter blur-3xl opacity-10 animate-blob animation-delay-2000"></div>
          </div>

          <div className="max-w-5xl mx-auto px-6 text-center relative z-10">
            {/* Icon */}
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-6">
              <span className="text-4xl">🚀</span>
            </div>

            {/* Heading */}
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Ready to Transform Cancer Diagnosis?
            </h2>
            
            {/* Description */}
            <p className="text-xl text-white/90 mb-10 max-w-3xl mx-auto leading-relaxed">
              Join leading healthcare professionals using our AI platform for advanced 
              pancreatic cancer analysis. Get started today with instant access to all 10+ models.
            </p>

            {/* Benefits */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 max-w-4xl mx-auto">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <div className="text-3xl mb-3">✅</div>
                <h4 className="text-lg font-semibold text-white mb-2">Free to Start</h4>
                <p className="text-white/80 text-sm">No credit card required</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <div className="text-3xl mb-3">⚡</div>
                <h4 className="text-lg font-semibold text-white mb-2">Instant Access</h4>
                <p className="text-white/80 text-sm">All models available immediately</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <div className="text-3xl mb-3">📈</div>
                <h4 className="text-lg font-semibold text-white mb-2">95.7% Accuracy</h4>
                <p className="text-white/80 text-sm">Clinical-grade performance</p>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button 
                className="group bg-white hover:bg-gray-100 text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 px-10 py-5 rounded-xl font-bold text-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl min-w-[250px]"
                onClick={() => navigate('/auth')}
                style={{ backgroundColor: 'white', color: '#2563eb' }}
              >
                <span className="flex items-center justify-center gap-2">
                  Create Free Account
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              </button>
              <button 
                className="group border-2 border-white/50 hover:border-white text-white hover:bg-white/10 px-10 py-5 rounded-xl font-semibold text-lg transition-all duration-300 min-w-[250px]"
                onClick={() => navigate('/about')}
              >
                <span className="flex items-center justify-center gap-2">
                  View Documentation
                  <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </span>
              </button>
            </div>

            {/* Trust badges */}
            <div className="mt-10 flex flex-wrap justify-center items-center gap-6 text-white/70 text-sm">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>HIPAA Compliant</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
                <span>Secure & Encrypted</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
                <span>Trusted by Healthcare Professionals</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;