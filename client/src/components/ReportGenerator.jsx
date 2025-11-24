import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

const ReportGenerator = ({ analysis, onClose }) => {
  const { token } = useAuth();
  const [patientInfo, setPatientInfo] = useState({
    name: '',
    patient_id: '',
    age: '',
    gender: '',
    dob: '',
    physician: ''
  });
  const [emailAddress, setEmailAddress] = useState('');
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [activeTab, setActiveTab] = useState('patient-info');

  const handlePatientInfoChange = (e) => {
    const { name, value } = e.target;
    setPatientInfo(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const generatePreview = async () => {
    try {
      setDownloadLoading(true);
      
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/reports/preview', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          analysis_id: analysis.id,
          patient_info: patientInfo
        })
      });

      const data = await response.json();

      if (response.ok) {
        setPreview(data.preview);
        setActiveTab('preview');
      } else {
        alert(data.error || 'Failed to generate preview');
      }
    } catch {
      alert('Network error while generating preview');
    } finally {
      setDownloadLoading(false);
    }
  };

  const downloadReport = async () => {
    try {
      setDownloadLoading(true);
      
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/reports/generate', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          analysis_id: analysis.id,
          patient_info: patientInfo
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Convert base64 to blob and download
        const byteCharacters = atob(data.report.content);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        
        // Create download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = data.report.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        alert('Report downloaded successfully!');
      } else {
        alert(data.error || 'Failed to generate report');
      }
    } catch {
      alert('Network error while generating report');
    } finally {
      setDownloadLoading(false);
    }
  };

  const emailReport = async () => {
    if (!emailAddress) {
      alert('Please enter an email address');
      return;
    }

    try {
      setEmailLoading(true);
      
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/reports/email', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          analysis_id: analysis.id,
          patient_info: patientInfo,
          email_address: emailAddress
        })
      });

      const data = await response.json();

      if (response.ok) {
        alert(`Report sent successfully to ${emailAddress}!`);
        setEmailAddress('');
      } else {
        alert(data.error || 'Failed to send report');
      }
    } catch {
      alert('Network error while sending report');
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" style={{backgroundColor: '#ffffff'}}>
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold mb-2">📄 Medical Report Generator</h2>
              <p className="text-blue-100">Generate professional hospital-style reports</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 text-2xl font-bold"
            >
              ×
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b bg-gray-50" style={{backgroundColor: '#f8f9fa'}}>
          <button
            onClick={() => setActiveTab('patient-info')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'patient-info'
                ? 'border-b-2 border-blue-500 text-blue-600 bg-white'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            👤 Patient Information
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'preview'
                ? 'border-b-2 border-blue-500 text-blue-600 bg-white'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            👁️ Preview
          </button>
          <button
            onClick={() => setActiveTab('generate')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'generate'
                ? 'border-b-2 border-blue-500 text-blue-600 bg-white'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            📥 Generate & Send
          </button>
        </div>

        <div className="p-6" style={{backgroundColor: '#ffffff'}}>
          {/* Patient Information Tab */}
          {activeTab === 'patient-info' && (
            <div>
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Patient Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Patient Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={patientInfo.name}
                    onChange={handlePatientInfoChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter patient name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Patient ID
                  </label>
                  <input
                    type="text"
                    name="patient_id"
                    value={patientInfo.patient_id}
                    onChange={handlePatientInfoChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Auto-generated if empty"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    name="age"
                    value={patientInfo.age}
                    onChange={handlePatientInfoChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Patient age"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={patientInfo.gender}
                    onChange={handlePatientInfoChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={patientInfo.dob}
                    onChange={handlePatientInfoChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Referring Physician
                  </label>
                  <input
                    type="text"
                    name="physician"
                    value={patientInfo.physician}
                    onChange={handlePatientInfoChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Dr. AI Assistant"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={generatePreview}
                  disabled={downloadLoading || emailLoading || !patientInfo.name}
                  className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  {downloadLoading ? 'Generating...' : 'Generate Preview →'}
                </button>
              </div>
            </div>
          )}

          {/* Preview Tab */}
          {activeTab === 'preview' && (
            <div>
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Report Preview</h3>
              
              {preview ? (
                <div className="bg-gray-50 rounded-lg p-6" style={{backgroundColor: '#f8f9fa'}}>
                  <div className="bg-white rounded-lg p-6 shadow-sm border" style={{backgroundColor: '#ffffff'}}>
                    {/* Mock Report Header */}
                    <div className="text-center mb-6">
                      <h2 className="text-2xl font-bold text-blue-600 mb-2">🏥 PANCREATIC AI MEDICAL CENTER</h2>
                      <p className="text-gray-600">Advanced AI-Powered Cancer Detection & Analysis</p>
                      <p className="text-gray-600">Department of Radiology & Oncology</p>
                    </div>

                    <div className="border-t border-b border-gray-200 py-4 mb-6">
                      <h3 className="text-xl font-bold text-center text-red-600">PANCREATIC CANCER ANALYSIS REPORT</h3>
                    </div>

                    {/* Patient Info */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div>
                        <h4 className="font-semibold text-gray-800 mb-2">PATIENT INFORMATION</h4>
                        <div className="space-y-1 text-sm">
                          <p><strong>Name:</strong> {preview.patient_info.name}</p>
                          <p><strong>Patient ID:</strong> {preview.patient_info.patient_id}</p>
                          <p><strong>Age:</strong> {preview.patient_info.age || 'N/A'}</p>
                          <p><strong>Gender:</strong> {preview.patient_info.gender || 'N/A'}</p>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800 mb-2">REPORT DETAILS</h4>
                        <div className="space-y-1 text-sm">
                          <p><strong>Report Date:</strong> {new Date().toLocaleDateString()}</p>
                          <p><strong>Analysis Type:</strong> {preview.analysis_summary.analysis_type}</p>
                          <p><strong>Report ID:</strong> {preview.report_info.report_id.slice(-8)}</p>
                        </div>
                      </div>
                    </div>

                    {/* Executive Summary */}
                    <div className="mb-6">
                      <h4 className="font-semibold text-gray-800 mb-2">EXECUTIVE SUMMARY</h4>
                      <div className={`p-4 rounded-lg border ${
                        preview.analysis_summary.prediction === 'tumor' || preview.analysis_summary.prediction === 'pancreatic_tumor'
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-green-50 border-green-200 text-green-800'
                      }`}>
                        <p className="font-semibold">
                          {preview.analysis_summary.prediction === 'tumor' || preview.analysis_summary.prediction === 'pancreatic_tumor'
                            ? '🔴 CRITICAL FINDING: AI analysis indicates suspicious lesions'
                            : '🟢 NORMAL FINDING: No evidence of pancreatic malignancy'
                          }
                        </p>
                        <p className="mt-2">
                          Confidence: {preview.analysis_summary.confidence?.toFixed(1)}% | 
                          Risk Level: {preview.analysis_summary.risk_level}
                        </p>
                      </div>
                    </div>

                    <div className="text-center text-gray-500 text-sm">
                      <p>... Complete report will include detailed findings, AI analysis, medical images, and clinical recommendations ...</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">Please fill patient information and generate preview first.</p>
                </div>
              )}
            </div>
          )}

          {/* Generate & Send Tab */}
          {activeTab === 'generate' && (
            <div>
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Generate & Send Report</h3>
              
              <div className="space-y-6">
                {/* Download Section */}
                <div className="bg-blue-50 rounded-lg p-6 border border-blue-200" style={{backgroundColor: '#e3f2fd'}}>
                  <h4 className="font-semibold text-blue-800 mb-3">📥 Download PDF Report</h4>
                  <p className="text-blue-700 mb-4">
                    Generate and download a comprehensive medical report in PDF format.
                  </p>
                  <button
                    type="button"
                    onClick={downloadReport}
                    disabled={downloadLoading || emailLoading || !patientInfo.name}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg transition-colors font-medium"
                  >
                    {downloadLoading ? 'Generating PDF...' : '📄 Download PDF Report'}
                  </button>
                </div>

                {/* Email Section */}
                <div className="bg-green-50 rounded-lg p-6 border border-green-200" style={{backgroundColor: '#e8f5e8'}}>
                  <h4 className="font-semibold text-green-800 mb-3">📧 Email Report</h4>
                  <p className="text-green-700 mb-4">
                    Send the medical report directly to a healthcare professional's email.
                  </p>
                  <div className="flex space-x-3">
                    <input
                      type="email"
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      placeholder="doctor@hospital.com"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    <button
                      type="button"
                      onClick={emailReport}
                      disabled={emailLoading || downloadLoading || !patientInfo.name || !emailAddress}
                      className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-6 py-2 rounded-lg transition-colors font-medium"
                    >
                      {emailLoading ? 'Sending...' : '📧 Send Email'}
                    </button>
                  </div>
                </div>

                {/* Report Features */}
                <div className="bg-gray-50 rounded-lg p-6" style={{backgroundColor: '#f8f9fa'}}>
                  <h4 className="font-semibold text-gray-800 mb-3">📋 Report Features</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                      <p>✅ Professional hospital-style formatting</p>
                      <p>✅ Comprehensive patient information</p>
                      <p>✅ Executive summary with key findings</p>
                      <p>✅ Detailed AI analysis results</p>
                    </div>
                    <div className="space-y-2">
                      <p>✅ Medical images and visualizations</p>
                      <p>✅ Clinical recommendations</p>
                      <p>✅ Technical AI specifications</p>
                      <p>✅ Legal disclaimers and authorization</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportGenerator;