import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 text-2xl font-bold text-blue-400 mb-6">
              <span className="text-3xl">🏥</span>
              <span>PANTRACE</span>
            </div>
            <p className="text-gray-300 leading-relaxed mb-6">
              Advanced AI platform for pancreatic cancer analysis, combining
              machine learning with clinical expertise for accurate diagnosis
              and staging.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Platform</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/"
                  className="text-gray-300 hover:text-blue-400 transition-colors duration-300"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="text-gray-300 hover:text-blue-400 transition-colors duration-300"
                >
                  About
                </Link>
              </li>
            </ul>
          </div>

          <div>
            
            <ul className="space-y-2 text-gray-300">
              <li>Biomarker Analysis</li>
              <li>Image Analysis</li>
              <li>Fusion AI</li>
              <li>API Integration</li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Technology</h3>
            <ul className="space-y-2 text-gray-300">
              <li>Machine Learning</li>
              <li>Deep Learning</li>
              <li>Neural Networks</li>
              <li>Data Science</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-700 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-center md:text-left">
              <p className="text-gray-300">
                &copy; 2025 PancreaticAI. Research Platform.
              </p>
              <p className="text-gray-400 text-sm">
                Built for advancing pancreatic cancer diagnosis through AI.
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <span>95.7% Accuracy</span>
              <span>•</span>
              <span>7,500+ Images</span>
              <span>•</span>
              <span>1,084 Patients</span>
              <span>•</span>
              <span>10+ AI Models</span>
            </div>
          </div>
        </div>

        <div className="bg-yellow-100 text-yellow-800 p-4 rounded-lg mt-8">
          <p className="text-sm text-center">
            <strong>Medical Disclaimer:</strong> This platform is for research
            and educational purposes only. All predictions should be reviewed by
            qualified medical professionals. Not intended for clinical diagnosis
            without professional medical oversight.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
