# Installation Instructions

## Prerequisites
- Python 3.8 or higher
- pip (Python package manager)
- Virtual environment (recommended)

## Installation Steps

### 1. Create Virtual Environment (Recommended)
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux/Mac
python3 -m venv venv
source venv/bin/activate
```

### 2. Install Production Dependencies
```bash
pip install -r requirements.txt
```

### 3. Install Development Dependencies (Optional)
```bash
# Only for development/testing
pip install -r requirements-dev.txt
```

### 4. Verify Installation
```bash
python -c "import flask, tensorflow, sklearn, pymongo; print('✅ All critical packages installed!')"
```

### 5. Set Up Environment Variables
Create a `.env` file in the root directory:
```env
# MongoDB
MONGO_URI=your_mongodb_connection_string

# JWT
JWT_SECRET_KEY=your_secret_key_here

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# Email (if using)
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_app_password
```

### 6. Run the Application
```bash
# Backend
python main.py

# Frontend (in separate terminal)
cd client
npm install
npm run dev
```

## Troubleshooting

### Common Issues:

1. **TensorFlow Installation Issues**
   ```bash
   pip install tensorflow==2.13.0 --no-cache-dir
   ```
   ```bash
   tensorflow required visual studio c++ 2015 update 3 or higher
   ```

2. **SimpleITK Installation Issues**
   ```bash
   pip install simpleitk --upgrade
   ```

3. **Memory Issues During Installation**
   ```bash
   pip install --no-cache-dir -r requirements.txt
   ```

4. **Version Conflicts**
   ```bash
   pip install --upgrade pip setuptools wheel
   pip install -r requirements.txt --upgrade
   ```

## Notes
- Total installation size: ~3-4 GB (mainly TensorFlow and deep learning libraries)
- Estimated installation time: 10-15 minutes (depending on internet speed)
- All critical packages for U-Net, ML models, and APIs are included
