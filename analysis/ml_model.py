#!/usr/bin/env python3
# pyright: ignore[reportAttributeAccessIssue, reportCallIssue]
import pandas as pd
import numpy as np
from typing import Any
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, precision_score, recall_score, f1_score
from xgboost import XGBClassifier
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
import os

# Load and merge data
data_dir = os.path.join(os.path.dirname(__file__), '..', 'data')
clinical_df = pd.read_csv(os.path.join(data_dir, 'clinical.tsv'), sep='\t')
pathology_df = pd.read_csv(os.path.join(data_dir, 'pathology_detail.tsv'), sep='\t')
exposure_df = pd.read_csv(os.path.join(data_dir, 'exposure.tsv'), sep='\t')
family_df = pd.read_csv(os.path.join(data_dir, 'family_history.tsv'), sep='\t')

# Select relevant columns
clinical_cols = ['cases.case_id', 'diagnoses.ajcc_pathologic_stage', 'diagnoses.tumor_grade', 'demographic.age_at_index', 'demographic.gender', 'demographic.race']
pathology_cols = ['cases.case_id', 'pathology_details.tumor_largest_dimension_diameter', 'pathology_details.lymph_nodes_positive', 'pathology_details.perineural_invasion_present', 'pathology_details.vascular_invasion_present']
exposure_cols = ['cases.case_id', 'exposures.alcohol_history', 'exposures.tobacco_smoking_status', 'exposures.pack_years_smoked']
family_cols = ['cases.case_id', 'family_histories.relative_with_cancer_history']

# Merge dataframes
merged_df = clinical_df[clinical_cols].merge(pathology_df[pathology_cols], on='cases.case_id', how='left')
merged_df = merged_df.merge(exposure_df[exposure_cols], on='cases.case_id', how='left')
merged_df = merged_df.merge(family_df[family_cols], on='cases.case_id', how='left')

# Remove duplicates based on case_id
merged_df = merged_df.drop_duplicates(subset='cases.case_id')

# Filter out rows with missing stage information
merged_df = merged_df[merged_df['diagnoses.ajcc_pathologic_stage'] != '--']

# Create binary target: Early (Stage I-II) vs Advanced (Stage III-IV)
def stage_to_binary(stage: Any) -> Any:
    if pd.isna(stage) or stage == '--':
        return np.nan
    if stage in ['Stage IA', 'Stage IB', 'Stage I', 'Stage IIA', 'Stage IIB', 'Stage II']:
        return 'Early'
    elif stage in ['Stage III', 'Stage IV']:
        return 'Advanced'
    else:
        return np.nan

merged_df['stage_binary'] = merged_df['diagnoses.ajcc_pathologic_stage'].apply(stage_to_binary)  # pyright: ignore[reportAttributeAccessIssue]
merged_df = merged_df.dropna(subset=['stage_binary'])  # pyright: ignore[reportCallIssue]

print("Final dataset shape:", merged_df.shape)
print("\nActual Stage Distribution:")
print(merged_df['diagnoses.ajcc_pathologic_stage'].value_counts().sort_index())
print("\nBinary Stage Distribution (Early vs Advanced):")
print(merged_df['stage_binary'].value_counts())

# Preprocessing
# Convert numerical columns
numerical_cols = ['demographic.age_at_index', 'pathology_details.tumor_largest_dimension_diameter',
                  'pathology_details.lymph_nodes_positive', 'exposures.pack_years_smoked']

for col in numerical_cols:
    merged_df[col] = pd.to_numeric(merged_df[col], errors='coerce')

# Fill missing numerical values with median
for col in numerical_cols:
    merged_df[col] = merged_df[col].fillna(merged_df[col].median())

# Encode categorical variables
categorical_cols = ['diagnoses.tumor_grade', 'demographic.gender', 'demographic.race',
                    'pathology_details.perineural_invasion_present', 'pathology_details.vascular_invasion_present',
                    'exposures.alcohol_history', 'exposures.tobacco_smoking_status',
                    'family_histories.relative_with_cancer_history']

le = LabelEncoder()
for col in categorical_cols:
    merged_df[col] = merged_df[col].fillna('Unknown')
    merged_df[col] = le.fit_transform(merged_df[col].astype(str))

# Encode target
merged_df['stage_binary'] = le.fit_transform(merged_df['stage_binary'])

# Features and target
feature_cols = numerical_cols + categorical_cols
X = merged_df[feature_cols]
y = merged_df['stage_binary']

# Scale numerical features
scaler = StandardScaler()
X[numerical_cols] = scaler.fit_transform(X[numerical_cols])

# Split data
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("Training set shape:", X_train.shape)  # pyright: ignore[reportAttributeAccessIssue]
print("Test set shape:", X_test.shape)  # pyright: ignore[reportAttributeAccessIssue]

# Create models directory if it doesn't exist
models_dir = os.path.join(os.path.dirname(__file__), '..', 'models')
if not os.path.exists(models_dir):
    os.makedirs(models_dir)

# Train models
models = {
    'Logistic Regression': LogisticRegression(random_state=42),
    'SVM': SVC(random_state=42, probability=True),  # Enable probability for SVM
    'Random Forest': RandomForestClassifier(random_state=42),
    'XGBoost': XGBClassifier(random_state=42)
}

results = {}

for name, model in models.items():
    print(f"\nTraining {name}...")
    model.fit(X_train, y_train)

    # Save the trained model
    model_filename = os.path.join(models_dir, f"{name.lower().replace(' ', '_')}_biomarker_model.pkl")
    joblib.dump(model, model_filename)
    print(f"Model saved as: {model_filename}")

    y_pred = model.predict(X_test)

    accuracy = accuracy_score(y_test, y_pred)
    precision = precision_score(y_test, y_pred, average='weighted')
    recall = recall_score(y_test, y_pred, average='weighted')
    f1 = f1_score(y_test, y_pred, average='weighted')

    results[name] = {
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1': f1,
        'predictions': y_pred
    }

    print(f"{name} Results:")
    print(f"Accuracy: {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall: {recall:.4f}")
    print(f"F1 Score: {f1:.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))

# Save preprocessing objects for future use
preprocessing_objects = {
    'scaler': scaler,
    'label_encoder': le,
    'feature_columns': feature_cols,
    'numerical_cols': numerical_cols,
    'categorical_cols': categorical_cols
}

preprocessing_filename = os.path.join(models_dir, 'biomarker_preprocessing.pkl')
joblib.dump(preprocessing_objects, preprocessing_filename)
print(f"Preprocessing objects saved as: {preprocessing_filename}")

# Plot results
model_names = list(results.keys())
accuracies = [results[name]['accuracy'] for name in model_names]
precisions = [results[name]['precision'] for name in model_names]
recalls = [results[name]['recall'] for name in model_names]
f1_scores = [results[name]['f1'] for name in model_names]

x = np.arange(len(model_names))
width = 0.2

fig, ax = plt.subplots(figsize=(12, 6))
ax.bar(x - 1.5*width, accuracies, width, label='Accuracy')
ax.bar(x - 0.5*width, precisions, width, label='Precision')
ax.bar(x + 0.5*width, recalls, width, label='Recall')
ax.bar(x + 1.5*width, f1_scores, width, label='F1 Score')

ax.set_xlabel('Models')
ax.set_ylabel('Scores')
ax.set_title('Model Performance Comparison')
ax.set_xticks(x)
ax.set_xticklabels(model_names, rotation=45)
ax.legend()

plt.tight_layout()
plt.savefig('model_comparison.png')
plt.show()

# Confusion matrix for best model (highest F1 score)
best_model = max(results, key=lambda x: results[x]['f1'])
best_predictions = results[best_model]['predictions']

cm = confusion_matrix(y_test, best_predictions)
plt.figure(figsize=(8, 6))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
            xticklabels=['Early', 'Advanced'],
            yticklabels=['Early', 'Advanced'])
plt.title(f'Confusion Matrix - {best_model}')
plt.ylabel('True Label')
plt.xlabel('Predicted Label')
plt.savefig('confusion_matrix.png')
plt.show()

print(f"\nBest performing model: {best_model} with F1 score: {results[best_model]['f1']:.4f}")

# Feature importance for Random Forest
if 'Random Forest' in models:
    rf_model = models['Random Forest']
    feature_importance = pd.DataFrame({
        'feature': feature_cols,
        'importance': rf_model.feature_importances_
    }).sort_values('importance', ascending=False)

    plt.figure(figsize=(10, 6))
    sns.barplot(x='importance', y='feature', data=feature_importance.head(10))
    plt.title('Top 10 Feature Importances (Random Forest)')
    plt.savefig('feature_importance.png')
    plt.show()

print("\nModel training and evaluation completed.")
print("Plots saved: model_comparison.png, confusion_matrix.png, feature_importance.png")