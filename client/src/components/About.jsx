import React from 'react';

const About = () => {
  return (
    <div className="bg-white">
      {/* Hero Header - Enhanced */}
      <section className="relative bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 py-20 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-96 h-96 bg-white rounded-full mix-blend-overlay filter blur-3xl opacity-10 animate-blob"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full mix-blend-overlay filter blur-3xl opacity-10 animate-blob animation-delay-2000"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
            <span className="text-white font-semibold text-sm">REVOLUTIONIZING CANCER DIAGNOSIS</span>
          </div>
          <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6">
            About PANTRACE
          </h1>
          <p className="text-xl text-white/90 max-w-3xl mx-auto leading-relaxed">
            Advancing pancreatic cancer diagnosis through cutting-edge artificial intelligence, 
            deep learning, and 7,500+ medical image analysis.
          </p>
        </div>

        <style>{`
          @keyframes blob {
            0%, 100% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.9); }
          }
          .animate-blob { animation: blob 7s infinite; }
          .animation-delay-2000 { animation-delay: 2s; }
        `}</style>
      </section>

      <div className="max-w-7xl mx-auto px-6">

        {/* Mission */}
        <section className="mission">
          <div className="mission-content">
            <div className="mission-text">
              <h2>Our Mission</h2>
              <p>
                Pancreatic cancer is one of the most challenging cancers to diagnose and treat, 
                with a five-year survival rate of only 10%. Early detection and accurate staging 
                are crucial for improving patient outcomes.
              </p>
              <p>
                Our AI-powered platform combines clinical biomarker analysis with advanced 
                machine learning to provide healthcare professionals with accurate, fast, 
                and reliable diagnostic support for pancreatic cancer staging.
              </p>
            </div>
            <div className="mission-stats">
              <div className="stat-card">
                <h3>10%</h3>
                <p>5-year survival rate for pancreatic cancer</p>
              </div>
              <div className="stat-card">
                <h3>4th</h3>
                <p>Leading cause of cancer death</p>
              </div>
              <div className="stat-card">
                <h3>80%</h3>
                <p>Cases diagnosed at advanced stages</p>
              </div>
            </div>
          </div>
        </section>

        {/* Technology */}
        <section className="technology-section">
          <h2>Our Technology</h2>
          <div className="tech-grid">
            <div className="tech-item">
              <div className="tech-header">
                <span className="tech-icon">🧬</span>
                <h3>Biomarker Analysis</h3>
              </div>
              <p>
                Our system analyzes 12 key clinical biomarkers including patient demographics, 
                tumor characteristics, and risk factors using multiple machine learning algorithms.
              </p>
              <ul>
                <li>Age and demographic factors</li>
                <li>Tumor grade and size</li>
                <li>Lymph node involvement</li>
                <li>Vascular and perineural invasion</li>
                <li>Smoking and alcohol history</li>
                <li>Family cancer history</li>
              </ul>
            </div>

            <div className="tech-item">
              <div className="tech-header">
                <span className="tech-icon">🖼️</span>
                <h3>Deep Learning Image Analysis</h3>
              </div>
              <p>
                Advanced deep learning models (CNN, DenseNet, BiLSTM) process medical images 
                for tumor detection, characterization, and risk assessment.
              </p>
              <ul>
                <li>Enhanced CNN architecture (89.5% accuracy)</li>
                <li>DenseNet feature extraction (92.1% accuracy)</li>
                <li>BiLSTM sequential analysis (87.3% accuracy)</li>
                <li>Grad-CAM visualization</li>
                <li>Automated region highlighting</li>
              </ul>
            </div>

            <div className="tech-item">
              <div className="tech-header">
                <span className="tech-icon">🎨</span>
                <h3>U-Net Visual Segmentation</h3>
              </div>
              <p>
                State-of-the-art U-Net architecture for precise pancreatic tumor segmentation 
                from CT scans with pixel-level accuracy.
              </p>
              <ul>
                <li>U-Net segmentation (90.8% accuracy)</li>
                <li>Dice coefficient: 90.3%</li>
                <li>IoU score: 82.5%</li>
                <li>DICOM image processing</li>
                <li>Contour extraction & overlay</li>
              </ul>
            </div>

            <div className="tech-item">
              <div className="tech-header">
                <span className="tech-icon">🔬</span>
                <h3>Fusion AI</h3>
              </div>
              <p>
                Hybrid model combining biomarker data with image analysis using BiLSTM 
                architecture for comprehensive cancer detection and staging.
              </p>
              <ul>
                <li>Multi-modal data fusion</li>
                <li>BiLSTM neural networks</li>
                <li>Ensemble predictions</li>
                <li>Confidence scoring</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Dataset */}
        <section className="dataset-section">
          <h2>Research Foundation</h2>
          <div className="dataset-content">
            <div className="dataset-info">
              <h3>TCGA-PAAD Dataset</h3>
              <p>
                Our models are trained on The Cancer Genome Atlas Pancreatic Adenocarcinoma 
                (TCGA-PAAD) dataset, providing a robust foundation for accurate predictions.
              </p>
              <div className="dataset-stats">
                <div className="dataset-stat">
                  <strong>1,082</strong>
                  <span>Total patients</span>
                </div>
                <div className="dataset-stat">
                  <strong>695</strong>
                  <span>With staging information</span>
                </div>
                <div className="dataset-stat">
                  <strong>12</strong>
                  <span>Clinical biomarkers</span>
                </div>
              </div>
            </div>
            <div className="model-performance">
              <h3>AI Model Performance</h3>
              <div className="performance-table">
                <div className="performance-header">
                  <span>Model Category</span>
                  <span>Best Model</span>
                  <span>Accuracy</span>
                </div>
                <div className="performance-row">
                  <span>🧬 Biomarker ML</span>
                  <span>XGBoost</span>
                  <span>93.5%</span>
                </div>
                <div className="performance-row">
                  <span>🖼️ Deep Learning</span>
                  <span>Enhanced DenseNet</span>
                  <span>92.1%</span>
                </div>
                <div className="performance-row">
                  <span>🎨 Segmentation</span>
                  <span>U-Net</span>
                  <span>90.8%</span>
                </div>
                <div className="performance-row">
                  <span>🔬 Ensemble</span>
                  <span>Multi-Model Fusion</span>
                  <span>94.2%</span>
                </div>
                <div className="performance-row">
                  <span>⭐ Fusion Model</span>
                  <span>Biomarker + Image</span>
                  <span>95.7%</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="team-section">
          <h2>Research & Development</h2>
          <p className="team-intro">
            Our platform is built on rigorous scientific research and validated 
            machine learning methodologies for medical applications.
          </p>
          <div className="research-areas">
            <div className="research-area">
              <h4>🔬 Machine Learning Research</h4>
              <p>Advanced algorithms for medical data analysis and prediction</p>
            </div>
            <div className="research-area">
              <h4>🏥 Clinical Validation</h4>
              <p>Rigorous testing and validation with medical professionals</p>
            </div>
            <div className="research-area">
              <h4>📊 Data Science</h4>
              <p>Statistical analysis and model optimization techniques</p>
            </div>
            <div className="research-area">
              <h4>🖥️ Software Engineering</h4>
              <p>Scalable and reliable platform architecture</p>
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="disclaimer">
          <div className="disclaimer-content">
            <h3>⚠️ Important Disclaimer</h3>
            <p>
              This platform is designed for research and educational purposes. 
              All predictions and analyses should be reviewed by qualified medical 
              professionals. This system is not intended to replace clinical judgment 
              or professional medical diagnosis.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;