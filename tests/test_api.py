import requests
import json

# API base URL
BASE_URL = "http://localhost:5000"

def test_health():
    """Test health endpoint"""
    print("Testing /health endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/health")
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        print()
    except Exception as e:
        print(f"Error: {e}")
        print()

def test_models():
    """Test models endpoint"""
    print("Testing /models endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/models")
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        print()
    except Exception as e:
        print(f"Error: {e}")
        print()

def test_predict():
    """Test prediction endpoint with different models"""
    print("Testing /predict endpoint with different models...")

    # Sample patient data
    patient_data = {
        "case_id": "TCGA-TEST-001",
        "age": 65,
        "gender": "male",
        "race": "white",
        "tumor_grade": "G2",
        "tumor_size": 3.5,
        "lymph_nodes_positive": 2,
        "perineural_invasion": "Yes",
        "vascular_invasion": "No",
        "alcohol_history": "Yes",
        "smoking_status": "Current Smoker",
        "pack_years_smoked": 40,
        "family_cancer_history": "yes"
    }

    models_to_test = ['logistic_regression', 'svm', 'random_forest', 'xgboost']

    for model in models_to_test:
        print(f"\n--- Testing {model} ---")
        test_data = patient_data.copy()
        test_data['model'] = model

        try:
            response = requests.post(
                f"{BASE_URL}/predict",
                json=test_data,
                headers={"Content-Type": "application/json"}
            )
            print(f"Status Code: {response.status_code}")
            if response.status_code == 200:
                result = response.json()
                print("Prediction successful!")
                print(f"Case ID: {result['case_id']}")
                print(f"Predicted Stage: {result['prediction']['stage']}")
                print(f"Confidence: {result['prediction']['confidence']}%")
                print(f"Model Used: {result['model_used']}")
            else:
                print(f"Error: {response.json()}")
        except Exception as e:
            print(f"Error: {e}")

    print()

def test_report():
    """Test report generation endpoint"""
    print("Testing /report endpoint...")

    # Sample patient data
    patient_data = {
        "case_id": "TCGA-TEST-002",
        "age": 55,
        "gender": "female",
        "race": "white",
        "tumor_grade": "G3",
        "tumor_size": 4.2,
        "lymph_nodes_positive": 5,
        "perineural_invasion": "Yes",
        "vascular_invasion": "Yes",
        "alcohol_history": "No",
        "smoking_status": "Never Smoker",
        "pack_years_smoked": 0,
        "family_cancer_history": "no"
    }

    try:
        response = requests.post(
            f"{BASE_URL}/report",
            json=patient_data,
            headers={"Content-Type": "application/json"}
        )
        print(f"Status Code: {response.status_code}")
        if response.status_code == 200:
            result = response.json()
            print("Report generated successfully!")
            print("Report content:")
            print(result['report'])
        else:
            print(f"Error: {response.json()}")
        print()
    except Exception as e:
        print(f"Error: {e}")
        print()

def test_invalid_data():
    """Test with invalid data"""
    print("Testing /predict with invalid data...")

    # Invalid data (missing required fields)
    invalid_data = {
        "case_id": "TCGA-INVALID"
        # Missing all biomarker data
    }

    try:
        response = requests.post(
            f"{BASE_URL}/predict",
            json=invalid_data,
            headers={"Content-Type": "application/json"}
        )
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        print()
    except Exception as e:
        print(f"Error: {e}")
        print()

if __name__ == "__main__":
    print("Testing Pancreatic Cancer Biomarker Staging API")
    print("=" * 50)

    # Test all endpoints
    test_health()
    test_models()
    test_predict()
    test_report()
    test_invalid_data()

    print("API testing completed!")