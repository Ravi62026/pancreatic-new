import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const AIAssistant = () => {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'assistant',
      text: "Hello! 👋 I'm your Pancreatic Cancer AI Consultant powered by Gemini. I can analyze CT images and answer medical questions. You can:\n\n1. 📸 Upload a CT image and ask 'Analyze this image' or 'What does this show?'\n2. 💬 Ask medical questions about pancreatic cancer\n3. 🔍 Compare before/after CT images\n\nHow can I help you?"
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() && !selectedImage) return;

    // Check if user is authenticated for Q&A
    if (!isAuthenticated) {
      setError('Please login to ask questions and analyze images');
      return;
    }

    // Log AI trigger
    const aiType = selectedImage ? 'Gemini Vision (Image Analysis)' : 'AI Consultant (Text)';
    console.log(`🤖 AI TRIGGERED - Bot: ${aiType}`);
    console.log(`Question: ${inputValue || 'Analyze this CT image'}`);
    if (selectedImage) {
      console.log(`Image File: ${selectedImage.name}`);
    }

    // ... rest of the function
    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      text: inputValue || (selectedImage ? 'Analyze this CT image' : ''),
      image: imagePreview
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);
    setError('');
    
    // Clear image immediately after sending
    const tempSelectedImage = selectedImage;
    setSelectedImage(null);
    setImagePreview(null);

    try {
      const formData = new FormData();
      
      // Add text question
      formData.append('question', inputValue || 'Analyze this CT image');
      
      // Add image if selected
      if (tempSelectedImage) {
        formData.append('image', tempSelectedImage);
      }

      // Determine endpoint based on whether we have an image
      const endpoint = tempSelectedImage 
        ? 'http://localhost:5000/api/gemini/question'
        : 'http://localhost:5000/api/ai-consultant/question';
      
      // For text-only questions, use JSON. For image questions, use FormData
      const response = await fetch(endpoint, {
        method: 'POST',
        body: tempSelectedImage ? formData : JSON.stringify({ question: inputValue }),
        headers: tempSelectedImage ? {} : { 'Content-Type': 'application/json' }
      });

      const data = await response.json();

      if (response.ok && (data.answer || data.response?.answer)) {
        const assistantMessage = {
          id: messages.length + 2,
          type: 'assistant',
          text: data.answer || data.response.answer,
          category: data.type || data.response?.category
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else if (response.status === 400 || response.status === 500) {
        // Handle blocked/invalid image
        setError(data.error || 'Failed to analyze image. Please try a different image.');
      } else {
        setError(data.error || 'Failed to get response');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-8 right-8 w-14 h-14 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 flex items-center justify-center text-white text-2xl z-40"
          title="Open AI Assistant"
        >
          🤖
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-8 right-8 w-96 h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-t-2xl flex justify-between items-center">
            <div>
              <h3 className="font-bold text-lg">🤖 AI Consultant</h3>
              <p className="text-sm text-blue-100">Pancreatic Cancer Expert</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white hover:text-gray-200 text-2xl font-bold"
            >
              ✕
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-sm px-4 py-3 rounded-lg ${
                    msg.type === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-white border border-gray-300 text-gray-800 rounded-bl-none max-w-md'
                  }`}
                >
                  {msg.category && (
                    <p className="text-xs font-semibold mb-2 opacity-75">
                      {msg.category}
                    </p>
                  )}
                  {msg.type === 'assistant' ? (
                    <div className="prose prose-sm max-w-none text-gray-800">
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({...props}) => <h2 className="text-base font-bold mt-3 mb-2 text-blue-700" {...props} />,
                          h2: ({...props}) => <h3 className="text-sm font-bold mt-2 mb-1 text-blue-600" {...props} />,
                          h3: ({...props}) => <h4 className="text-xs font-bold mt-2 mb-1 text-gray-700" {...props} />,
                          p: ({...props}) => <p className="text-xs leading-relaxed mb-2" {...props} />,
                          ul: ({...props}) => <ul className="list-disc list-inside text-xs mb-2 space-y-1" {...props} />,
                          ol: ({...props}) => <ol className="list-decimal list-inside text-xs mb-2 space-y-1" {...props} />,
                          li: ({...props}) => <li className="text-xs ml-2" {...props} />,
                          strong: ({...props}) => <strong className="font-bold text-blue-700" {...props} />,
                          em: ({...props}) => <em className="italic text-gray-600" {...props} />,
                          code: ({inline, ...props}) => 
                            inline ? 
                              <code className="bg-gray-200 px-1 rounded text-xs" {...props} /> :
                              <code className="block bg-gray-100 p-2 rounded text-xs overflow-x-auto mb-2" {...props} />,
                          blockquote: ({...props}) => <blockquote className="border-l-4 border-blue-500 pl-3 my-2 italic text-xs" {...props} />,
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>
                  )}
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-300 px-4 py-3 rounded-lg">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce delay-200"></div>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="flex justify-start">
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              </div>
            )}

            {!isAuthenticated && messages.length === 1 && (
              <div className="flex justify-start">
                <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg text-sm">
                  <strong>Note:</strong> Please login to use Q&A and image analysis features.
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t border-gray-200 p-4 bg-white rounded-b-2xl">
            {/* Image Preview */}
            {imagePreview && selectedImage && (
              <div className="mb-3 relative">
                <img src={imagePreview} alt="Preview" className="w-full h-24 object-cover rounded-lg" />
                <button
                  onClick={() => {
                    setSelectedImage(null);
                    setImagePreview(null);
                  }}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm"
                >
                  ✕
                </button>
              </div>
            )}
            
            <div className="flex space-x-2">
              {/* Image Upload Button */}
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <div className="flex items-center justify-center w-10 h-10 bg-blue-100 hover:bg-blue-200 rounded-lg text-blue-600 font-bold">
                  📸
                </div>
              </label>
              
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={selectedImage ? "Explain this image..." : "Ask me about pancreatic cancer..."}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm"
                rows="2"
              />
              <button
                onClick={handleSendMessage}
                disabled={loading || (!inputValue.trim() && !selectedImage)}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Send
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              💡 Upload CT image for analysis (JPG/PNG) or ask a question. Press Enter to send.
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default AIAssistant;
