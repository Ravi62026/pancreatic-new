# 🔄 Cancer Detection Prediction Flow - Visual Guide

## 1️⃣ IMAGE ANALYSIS FLOW

```
┌─────────────────────────────────────────────────────────────────┐
│                    UPLOAD MEDICAL IMAGE                         │
│                   (CT Scan, MRI, etc.)                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              PREPROCESS IMAGE (224x224 RGB)                     │
│         Normalize pixels to 0-1 range                           │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│         SELECT MODEL (Choose one or all)                        │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │ Enhanced CNN     │  │ Enhanced DenseNet│  │ Enhanced     │  │
│  │                  │  │ (DEFAULT)        │  │ BiLSTM       │  │
│  └──────────────────┘  └──────────────────┘  └──────────────┘  │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              MODEL PREDICTION OUTPUT                            │
│                                                                 │
│  probabilities = {                                              │
│    "normal": 5.8,                                               │
│    "pancreatic_tumor": 94.2                                     │
│  }                                                              │
│                                                                 │
│  confidence = 94.2%                                             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
        ┌────────────────────────────────────┐
        │  IS CONFIDENCE >= 0.5 (50%)?       │
        └────────────────────────────────────┘
                    │              │
          YES ◄─────┘              └─────► NO
          (94.2%)                  (< 50%)
            │                         │
            ▼                         ▼
    ┌──────────────────┐    ┌──────────────────┐
    │ CANCER DETECTED  │    │ NORMAL TISSUE    │
    │ "pancreatic_     │    │ "normal"         │
    │  tumor"          │    │                  │
    └────────┬─────────┘    └────────┬─────────┘
             │                       │
             ▼                       ▼
    ┌──────────────────────────────────────────┐
    │  CLASSIFY RISK LEVEL (if cancer)         │
    │                                          │
    │  >= 0.85 → CRITICAL RISK (Red)          │
    │  0.70-0.84 → HIGH RISK (Orange-Red)     │
    │  0.60-0.69 → MODERATE RISK (Orange)     │
    │  0.50-0.59 → LOW RISK (Light Orange)    │
    │  < 0.50 → NORMAL (Green)                │
    └────────────┬─────────────────────────────┘
                 │
                 ▼
    ┌──────────────────────────────────────────┐
    │  DETECT TUMOR REGIONS                    │
    │  (Only if prediction_score >= 0.5)       │
    │                                          │
    │  • Identify pancreas region              │
    │  • Find abnormal density areas           │
    │  • Mark lesion centers                   │
    │  • Calculate confidence per lesion       │
    └────────────┬─────────────────────────────┘
                 │
                 ▼
    ┌──────────────────────────────────────────┐
    │  CREATE VISUALIZATIONS                   │
    │                                          │
    │  • Medical overlay (tumor markers)       │
    │  • Segmentation mask                     │
    │  • Attention heatmap (Grad-CAM)          │
    │  • Multi-layer visualization             │
    │  • Interactive regions                   │
    └────────────┬─────────────────────────────┘
                 │
                 ▼
    ┌──────────────────────────────────────────┐
    │  GENERATE CLINICAL RECOMMENDATIONS       │
    │                                          │
    │  CRITICAL: 🚨 IMMEDIATE consultation     │
    │  HIGH: 🔴 Referral within 2 weeks       │
    │  MODERATE: 🟡 Follow-up in 3-6 months   │
    │  LOW: 🟠 Routine follow-up               │
    │  NORMAL: 🟢 Continue screening           │
    └────────────┬─────────────────────────────┘
                 │
                 ▼
    ┌──────────────────────────────────────────┐
    │  SAVE TO DATABASE                        │
    │                                          │
    │  • Prediction result                     │
    │  • Confidence score                      │
    │  • Risk category                         │
    │  • Tumor regions                         │
    │  • Timestamp                             │
    │  • User ID                               │
    └────────────┬─────────────────────────────┘
                 │
                 ▼
    ┌──────────────────────────────────────────┐
    │  RETURN JSON RESPONSE TO FRONTEND        │
    └──────────────────────────────────────────┘
```

---

## 2️⃣ BIOMARKER ANALYSIS FLOW

```
┌─────────────────────────────────────────────────────────────────┐
│              INPUT BIOMARKER VALUES (8 values)                  │
│                                                                 │
│  • CA 19-9        • CEA           • CA 125                      │
│  • CA 15-3        • AFP           • CA 72-4                     │
│  • CYFRA 21-1     • SCC-AG                                      │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│         SELECT MODEL (Choose one)                               │
│  ┌──────────────────┐  ┌──────────────────┐                    │
│  │ Logistic         │  │ SVM              │                    │
│  │ Regression       │  │                  │                    │
│  │ (DEFAULT)        │  │                  │                    │
│  └──────────────────┘  └──────────────────┘                    │
│  ┌──────────────────┐  ┌──────────────────┐                    │
│  │ Random Forest    │  │ XGBoost          │                    │
│  │                  │  │                  │                    │
│  └──────────────────┘  └──────────────────┘                    │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│         PREPROCESS BIOMARKER DATA                               │
│                                                                 │
│  • Scale numerical values                                       │
│  • Encode categorical variables                                │
│  • Handle missing values                                       │
│  • Normalize features                                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              MODEL PREDICTION OUTPUT                            │
│                                                                 │
│  probabilities = {                                              │
│    "Advanced": 87.5,                                            │
│    "Early": 12.5                                                │
│  }                                                              │
│                                                                 │
│  predicted_stage = "Advanced"                                   │
│  confidence = 87.5%                                             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
        ┌────────────────────────────────────┐
        │  WHAT IS PREDICTED STAGE?          │
        └────────────────────────────────────┘
                    │              │
          "Advanced"│              │"Early" or "Normal"
                    │              │
                    ▼              ▼
        ┌──────────────────┐  ┌──────────────────┐
        │ CANCER DETECTED  │  │ NORMAL or EARLY  │
        │ "Yes"            │  │ STAGE CANCER     │
        │                  │  │ "Yes" (if Early) │
        │ Confidence:      │  │ "No" (if Normal) │
        │ 87.5%            │  │                  │
        └────────┬─────────┘  └────────┬─────────┘
                 │                     │
                 └──────────┬──────────┘
                            │
                            ▼
        ┌──────────────────────────────────────────┐
        │  SAVE TO DATABASE                        │
        │                                          │
        │  • Predicted stage                       │
        │  • Confidence score                      │
        │  • Probabilities                         │
        │  • Model used                            │
        │  • Timestamp                             │
        │  • User ID                               │
        └────────────┬─────────────────────────────┘
                     │
                     ▼
        ┌──────────────────────────────────────────┐
        │  RETURN JSON RESPONSE TO FRONTEND        │
        └──────────────────────────────────────────┘
```

---

## 3️⃣ FUSION ANALYSIS FLOW (MOST ACCURATE)

```
┌─────────────────────────────────────────────────────────────────┐
│              INPUT BOTH BIOMARKER + IMAGE                       │
│                                                                 │
│  ┌──────────────────────┐    ┌──────────────────────┐          │
│  │ Biomarker Values (8) │    │ Medical Image        │          │
│  │ • CA 19-9, CEA, etc  │    │ • CT Scan, MRI, etc  │          │
│  └──────────────────────┘    └──────────────────────┘          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│         EXTRACT FEATURES FROM BOTH MODALITIES                   │
│                                                                 │
│  Biomarker Features:          Image Features:                  │
│  • Normalize values           • CNN/DenseNet extraction         │
│  • Scale to 0-1 range         • 1024-dimensional vector        │
│  • 12-dimensional vector      • Grad-CAM attention             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│         FUSION NEURAL NETWORK                                   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Biomarker Branch:                                       │   │
│  │ Input (12) → Dense(64) → Dropout → Dense(32) → Output  │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Image Branch:                                           │   │
│  │ Input (1024) → Dense(256) → Dropout → Dense(128)        │   │
│  │ → BiLSTM(64) → BiLSTM(32) → Output                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Fusion Layer:                                           │   │
│  │ Concatenate → Dense(64) → Dropout → Dense(32)           │   │
│  │ → Output Layer (Sigmoid)                                │   │
│  └─────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              FUSION MODEL OUTPUT                                │
│                                                                 │
│  cancer_probability = 0.952  (95.2%)                            │
│  stage_probability = 0.921   (92.1%)                            │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
        ┌────────────────────────────────────┐
        │  IS CANCER_PROB > 0.5?             │
        └────────────────────────────────────┘
                    │              │
          YES ◄─────┘              └─────► NO
          (95.2%)                  (< 50%)
            │                         │
            ▼                         ▼
    ┌──────────────────┐    ┌──────────────────┐
    │ CANCER DETECTED  │    │ NO CANCER        │
    │ "Yes"            │    │ "No"             │
    │ Confidence:      │    │ Confidence:      │
    │ 95.2%            │    │ (1-prob)*100     │
    └────────┬─────────┘    └────────┬─────────┘
             │                       │
             └──────────┬────────────┘
                        │
                        ▼
        ┌──────────────────────────────────────────┐
        │  DETERMINE STAGE                         │
        │                                          │
        │  If stage_prob > 0.5:                    │
        │    → "Advanced" (92.1% confidence)       │
        │  Else:                                   │
        │    → "Early" (7.9% confidence)           │
        └────────────┬─────────────────────────────┘
                     │
                     ▼
        ┌──────────────────────────────────────────┐
        │  COMBINE WITH INDIVIDUAL RESULTS         │
        │                                          │
        │  • Biomarker prediction                  │
        │  • Image prediction                      │
        │  • Fusion prediction (most accurate)     │
        │  • Model agreement score                 │
        └────────────┬─────────────────────────────┘
                     │
                     ▼
        ┌──────────────────────────────────────────┐
        │  SAVE TO DATABASE                        │
        │                                          │
        │  • Fusion prediction                     │
        │  • Cancer confidence                     │
        │  • Stage prediction                      │
        │  • Individual model results              │
        │  • Timestamp                             │
        │  • User ID                               │
        └────────────┬─────────────────────────────┘
                     │
                     ▼
        ┌──────────────────────────────────────────┐
        │  RETURN JSON RESPONSE TO FRONTEND        │
        └──────────────────────────────────────────┘
```

---

## 4️⃣ CONFIDENCE SCORE DECISION TREE

```
                    PREDICTION SCORE
                          │
                          ▼
                    ┌──────────────┐
                    │  >= 0.5?     │
                    └──────┬───────┘
                           │
                ┌──────────┴──────────┐
                │                     │
              YES                    NO
                │                     │
                ▼                     ▼
        ┌──────────────┐      ┌──────────────┐
        │ CANCER       │      │ NORMAL       │
        │ DETECTED     │      │ TISSUE       │
        └──────┬───────┘      └──────────────┘
               │
               ▼
        ┌──────────────────────┐
        │ CLASSIFY RISK LEVEL  │
        └──────┬───────────────┘
               │
        ┌──────┴──────┬──────────┬──────────┐
        │             │          │          │
        ▼             ▼          ▼          ▼
    >= 0.85      0.70-0.84   0.60-0.69   0.50-0.59
        │             │          │          │
        ▼             ▼          ▼          ▼
    CRITICAL      HIGH       MODERATE     LOW
    (Red)      (Orange-Red)  (Orange)  (Light Orange)
        │             │          │          │
        ▼             ▼          ▼          ▼
    🚨 URGENT    🔴 REFER    🟡 FOLLOW   🟠 ROUTINE
    CONSULT     2 WEEKS     3-6 MONTHS  FOLLOW-UP
```

---

## 5️⃣ DATABASE STORAGE DECISION

```
                    PREDICTION MADE
                          │
                          ▼
        ┌──────────────────────────────────┐
        │ IS PREDICTION_SCORE >= 0.5?      │
        └──────┬───────────────────────────┘
               │
        ┌──────┴──────┐
        │             │
      YES            NO
        │             │
        ▼             ▼
    ┌─────────┐  ┌─────────┐
    │ TUMOR   │  │ NORMAL  │
    └────┬────┘  └────┬────┘
         │            │
         ▼            ▼
    Store:       Store:
    • prediction_simple: "tumor"
    • cancer_detected: "Yes"
    • prediction_result.prediction: "pancreatic_tumor"
    • fusion_prediction.cancer_detected: "Yes"
    • biomarker_prediction.predicted_stage: "Advanced"/"Early"
         │            │
         └────┬───────┘
              │
              ▼
    ┌──────────────────────────────────┐
    │ HISTORY QUERY COUNTS             │
    │                                  │
    │ tumor_cases = count where        │
    │   prediction_simple = "tumor"    │
    │   OR cancer_detected = "Yes"     │
    │   OR prediction = "pancreatic_   │
    │       tumor"                     │
    │   OR fusion_cancer = "Yes"       │
    │   OR stage != "Normal"           │
    │                                  │
    │ normal_cases = count where       │
    │   prediction_simple = "normal"   │
    │   OR cancer_detected = "No"      │
    │   OR prediction = "normal"       │
    │   OR fusion_cancer = "No"        │
    │   OR stage = "Normal"            │
    └──────────────────────────────────┘
```

---

## 6️⃣ QUICK REFERENCE TABLE

| Scenario | Prediction Score | Result | Confidence | Action |
|----------|------------------|--------|-----------|--------|
| Image: High tumor probability | 0.94 | CANCER | 94% | 🔴 HIGH RISK - Refer |
| Image: Low tumor probability | 0.48 | NORMAL | 52% | 🟢 NORMAL - Screen |
| Biomarker: Advanced stage | 0.87 | CANCER | 87% | 🔴 HIGH RISK - Refer |
| Biomarker: Early stage | 0.65 | CANCER | 65% | 🟡 MODERATE - Follow-up |
| Fusion: Both agree cancer | 0.95 | CANCER | 95% | 🚨 CRITICAL - Urgent |
| Fusion: Both agree normal | 0.35 | NORMAL | 65% | 🟢 NORMAL - Screen |

---

## 🎯 Key Takeaways

1. **Magic Number: 0.5** - This is the threshold for cancer detection
2. **Confidence Matters** - Higher confidence = more reliable prediction
3. **Risk Levels** - Automatically classified into 4 tumor levels
4. **Fusion is Best** - Combining biomarker + image gives 96% accuracy
5. **Database Tracks Everything** - All predictions saved for history
6. **Clinical Recommendations** - Generated automatically based on risk level

