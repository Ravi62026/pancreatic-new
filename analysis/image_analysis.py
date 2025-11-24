import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import cv2
from PIL import Image
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.models import Sequential, Model
from tensorflow.keras.layers import (Conv2D, MaxPooling2D, Flatten, Dense, Dropout, BatchNormalization,
                                   GlobalAveragePooling2D, LSTM, Bidirectional, TimeDistributed,
                                   Reshape, Permute, Multiply, Lambda, Activation, Add, Input,
                                   SeparableConv2D, DepthwiseConv2D, Conv2DTranspose, UpSampling2D)
from tensorflow.keras.applications import DenseNet121, ResNet50, EfficientNetB0
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau, LearningRateScheduler
from tensorflow.keras.optimizers import Adam, SGD
from tensorflow.keras.regularizers import l2
from sklearn.metrics import classification_report, confusion_matrix, roc_curve, auc
import warnings
warnings.filterwarnings('ignore')

# Dataset paths
TRAIN_DIR = 'DATASET/train/train'
TEST_DIR = 'DATASET/test/test'

# Image parameters
IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 50

def analyze_dataset():
    """Analyze the image dataset structure and quality"""
    print("Analyzing Image Dataset...")

    # Count images in each class
    train_normal = len(os.listdir(os.path.join(TRAIN_DIR, 'normal')))
    train_tumor = len(os.listdir(os.path.join(TRAIN_DIR, 'pancreatic_tumor')))
    test_normal = len(os.listdir(os.path.join(TEST_DIR, 'normal')))
    test_tumor = len(os.listdir(os.path.join(TEST_DIR, 'pancreatic_tumor')))

    print(f"Dataset Statistics:")
    print(f"Training Set: {train_normal} normal, {train_tumor} tumor = {train_normal + train_tumor} total")
    print(f"Test Set: {test_normal} normal, {test_tumor} tumor = {test_normal + test_tumor} total")
    print(f"Total Images: {train_normal + train_tumor + test_normal + test_tumor}")

    # Analyze image properties
    sample_normal = os.path.join(TRAIN_DIR, 'normal', os.listdir(os.path.join(TRAIN_DIR, 'normal'))[0])
    sample_tumor = os.path.join(TRAIN_DIR, 'pancreatic_tumor', os.listdir(os.path.join(TRAIN_DIR, 'pancreatic_tumor'))[0])

    img_normal = cv2.imread(sample_normal)
    img_tumor = cv2.imread(sample_tumor)

    print(f"\nImage Properties:")
    print(f"Normal image shape: {img_normal.shape}")
    print(f"Tumor image shape: {img_tumor.shape}")
    print(f"Color channels: {img_normal.shape[2] if len(img_normal.shape) > 2 else 1}")

    return train_normal, train_tumor, test_normal, test_tumor

def create_data_generators():
    """Create data generators for training and testing"""
    print("\nCreating Data Generators...")

    # Data augmentation for training
    train_datagen = ImageDataGenerator(
        rescale=1./255,
        rotation_range=20,
        width_shift_range=0.2,
        height_shift_range=0.2,
        shear_range=0.2,
        zoom_range=0.2,
        horizontal_flip=True,
        fill_mode='nearest',
        validation_split=0.2
    )

    # Only rescaling for testing
    test_datagen = ImageDataGenerator(rescale=1./255)

    # Training generator
    train_generator = train_datagen.flow_from_directory(
        TRAIN_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        subset='training',
        shuffle=True
    )

    # Validation generator
    val_generator = train_datagen.flow_from_directory(
        TRAIN_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        subset='validation',
        shuffle=False
    )

    # Test generator
    test_generator = test_datagen.flow_from_directory(
        TEST_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        shuffle=False
    )

    return train_generator, val_generator, test_generator

def build_cnn_model():
    """Build an improved CNN model with attention mechanism"""
    print("\nBuilding Enhanced CNN Model...")

    inputs = Input(shape=(224, 224, 3))
    
    # First block
    x = Conv2D(32, (3, 3), padding='same')(inputs)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = Conv2D(32, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = MaxPooling2D((2, 2))(x)
    x = Dropout(0.25)(x)
    
    # Second block
    x = Conv2D(64, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = Conv2D(64, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = MaxPooling2D((2, 2))(x)
    x = Dropout(0.25)(x)
    
    # Third block with attention
    x = Conv2D(128, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = Conv2D(128, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    
    # Attention mechanism
    attention = Conv2D(1, (1, 1), padding='same', activation='sigmoid')(x)
    x = Multiply()([x, attention])
    
    x = MaxPooling2D((2, 2))(x)
    x = Dropout(0.25)(x)
    
    # Fourth block
    x = Conv2D(256, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = Conv2D(256, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = MaxPooling2D((2, 2))(x)
    x = Dropout(0.25)(x)
    
    # Fifth block
    x = Conv2D(512, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    x = Conv2D(512, (3, 3), padding='same')(x)
    x = BatchNormalization()(x)
    x = Activation('relu')(x)
    
    # Global Average Pooling
    x = GlobalAveragePooling2D()(x)
    
    # Dense layers
    x = Dense(512, activation='relu', kernel_regularizer=l2(0.001))(x)
    x = Dropout(0.5)(x)
    x = Dense(256, activation='relu', kernel_regularizer=l2(0.001))(x)
    x = Dropout(0.3)(x)
    
    # Output layer
    outputs = Dense(1, activation='sigmoid')(x)
    
    model = Model(inputs=inputs, outputs=outputs, name='Enhanced_CNN')
    
    model.compile(
        optimizer=Adam(learning_rate=0.001),
        loss='binary_crossentropy',
        metrics=['accuracy', tf.keras.metrics.AUC(), tf.keras.metrics.Precision(), tf.keras.metrics.Recall()]
    )

    return model

def build_densenet_model():
    """Build DenseNet121 model with fine-tuning and attention"""
    print("\nBuilding Enhanced DenseNet Model...")

    # Load pre-trained DenseNet121
    base_model = DenseNet121(weights='imagenet', include_top=False, input_shape=(224, 224, 3))
    
    # Unfreeze the last few layers for fine-tuning
    for layer in base_model.layers[:-30]:
        layer.trainable = False
    for layer in base_model.layers[-30:]:
        layer.trainable = True

    # Add custom head with attention
    x = base_model.output
    
    # Spatial attention
    attention = Conv2D(1, (1, 1), padding='same', activation='sigmoid')(x)
    x = Multiply()([x, attention])
    
    # Global pooling
    x = GlobalAveragePooling2D()(x)
    
    # Dense layers with regularization
    x = Dense(1024, activation='relu', kernel_regularizer=l2(0.001))(x)
    x = Dropout(0.5)(x)
    x = Dense(512, activation='relu', kernel_regularizer=l2(0.001))(x)
    x = Dropout(0.4)(x)
    x = Dense(256, activation='relu', kernel_regularizer=l2(0.001))(x)
    x = Dropout(0.3)(x)
    
    # Output layer
    predictions = Dense(1, activation='sigmoid')(x)

    model = Model(inputs=base_model.input, outputs=predictions, name='Enhanced_DenseNet')

    # Use different learning rates for base and head
    model.compile(
        optimizer=Adam(learning_rate=0.0001),  # Lower LR for fine-tuning
        loss='binary_crossentropy',
        metrics=['accuracy', tf.keras.metrics.AUC(), tf.keras.metrics.Precision(), tf.keras.metrics.Recall()]
    )

    return model

def build_bilstm_model():
    """Build BiLSTM model with CNN feature extraction for temporal analysis"""
    print("\nBuilding Enhanced BiLSTM Model...")

    # Input for single image (we'll simulate sequence by using different augmentations)
    inputs = Input(shape=(224, 224, 3))
    
    # CNN feature extractor
    x = Conv2D(32, (3, 3), activation='relu', padding='same')(inputs)
    x = BatchNormalization()(x)
    x = MaxPooling2D((2, 2))(x)
    
    x = Conv2D(64, (3, 3), activation='relu', padding='same')(x)
    x = BatchNormalization()(x)
    x = MaxPooling2D((2, 2))(x)
    
    x = Conv2D(128, (3, 3), activation='relu', padding='same')(x)
    x = BatchNormalization()(x)
    x = MaxPooling2D((2, 2))(x)
    
    x = Conv2D(256, (3, 3), activation='relu', padding='same')(x)
    x = BatchNormalization()(x)
    x = MaxPooling2D((2, 2))(x)
    
    # Reshape for LSTM (treat spatial dimensions as sequence)
    # Shape: (batch, height, width, channels) -> (batch, height*width, channels)
    shape = tf.keras.backend.int_shape(x)
    x = Reshape((shape[1] * shape[2], shape[3]))(x)
    
    # BiLSTM layers
    x = Bidirectional(LSTM(128, return_sequences=True, dropout=0.2, recurrent_dropout=0.2))(x)
    x = Bidirectional(LSTM(64, return_sequences=True, dropout=0.2, recurrent_dropout=0.2))(x)
    x = Bidirectional(LSTM(32, dropout=0.2, recurrent_dropout=0.2))(x)
    
    # Dense layers
    x = Dense(256, activation='relu', kernel_regularizer=l2(0.001))(x)
    x = Dropout(0.5)(x)
    x = Dense(128, activation='relu', kernel_regularizer=l2(0.001))(x)
    x = Dropout(0.3)(x)
    
    # Output layer
    outputs = Dense(1, activation='sigmoid')(x)
    
    model = Model(inputs=inputs, outputs=outputs, name='Enhanced_BiLSTM')

    model.compile(
        optimizer=Adam(learning_rate=0.001),
        loss='binary_crossentropy',
        metrics=['accuracy', tf.keras.metrics.AUC(), tf.keras.metrics.Precision(), tf.keras.metrics.Recall()]
    )

    return model

def train_model(model, model_name, train_generator, val_generator, test_generator):
    """Train a model with callbacks"""
    print(f"\nTraining {model_name}...")

    # Create callbacks
    callbacks = [
        EarlyStopping(monitor='val_loss', patience=10, restore_best_weights=True),
        ModelCheckpoint(f'models/{model_name.lower()}_best.h5', monitor='val_accuracy', save_best_only=True),
        ReduceLROnPlateau(monitor='val_loss', factor=0.2, patience=5, min_lr=1e-6)
    ]

    # Create models directory if it doesn't exist
    os.makedirs('models', exist_ok=True)

    # Train the model
    history = model.fit(
        train_generator,
        epochs=EPOCHS,
        validation_data=val_generator,
        callbacks=callbacks,
        verbose=1
    )

    # Evaluate on test set
    test_loss, test_accuracy, test_auc, test_precision, test_recall = model.evaluate(test_generator, verbose=0)

    print(f"\n📊 {model_name} Test Results:")
    print(f"Accuracy: {test_accuracy:.4f}")
    print(f"AUC: {test_auc:.4f}")
    print(f"Precision: {test_precision:.4f}")
    print(f"Recall: {test_recall:.4f}")
    print(f"F1 Score: {2 * (test_precision * test_recall) / (test_precision + test_recall):.4f}")

    # Save the final model
    model.save(f'models/{model_name.lower()}_final.h5')

    return history, model

def plot_training_history(history, model_name):
    """Plot training history"""
    fig, ((ax1, ax2), (ax3, ax4)) = plt.subplots(2, 2, figsize=(15, 10))

    # Accuracy
    ax1.plot(history.history['accuracy'], label='Training Accuracy')
    ax1.plot(history.history['val_accuracy'], label='Validation Accuracy')
    ax1.set_title(f'{model_name} - Accuracy')
    ax1.set_xlabel('Epoch')
    ax1.set_ylabel('Accuracy')
    ax1.legend()

    # Loss
    ax2.plot(history.history['loss'], label='Training Loss')
    ax2.plot(history.history['val_loss'], label='Validation Loss')
    ax2.set_title(f'{model_name} - Loss')
    ax2.set_xlabel('Epoch')
    ax2.set_ylabel('Loss')
    ax2.legend()

    # AUC
    if 'auc' in history.history:
        ax3.plot(history.history['auc'], label='Training AUC')
        ax3.plot(history.history['val_auc'], label='Validation AUC')
        ax3.set_title(f'{model_name} - AUC')
        ax3.set_xlabel('Epoch')
        ax3.set_ylabel('AUC')
        ax3.legend()

    # Precision & Recall
    if 'precision' in history.history and 'recall' in history.history:
        ax4.plot(history.history['precision'], label='Training Precision')
        ax4.plot(history.history['recall'], label='Training Recall')
        ax4.plot(history.history['val_precision'], label='Validation Precision')
        ax4.plot(history.history['val_recall'], label='Validation Recall')
        ax4.set_title(f'{model_name} - Precision & Recall')
        ax4.set_xlabel('Epoch')
        ax4.set_ylabel('Score')
        ax4.legend()

    plt.tight_layout()
    plt.savefig(f'plots/{model_name.lower()}_training_history.png', dpi=300, bbox_inches='tight')
    plt.show()

def evaluate_model(model, model_name, test_generator):
    """Evaluate model performance"""
    print(f"\nEvaluating {model_name}...")

    # Get predictions
    y_pred_prob = model.predict(test_generator)
    y_pred = (y_pred_prob > 0.5).astype(int).flatten()
    y_true = test_generator.classes

    # Classification report
    print(f"\n📋 {model_name} Classification Report:")
    print(classification_report(y_true, y_pred, target_names=['Normal', 'Pancreatic Tumor']))

    # Confusion matrix
    cm = confusion_matrix(y_true, y_pred)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
                xticklabels=['Normal', 'Pancreatic Tumor'],
                yticklabels=['Normal', 'Pancreatic Tumor'])
    plt.title(f'{model_name} - Confusion Matrix')
    plt.ylabel('True Label')
    plt.xlabel('Predicted Label')
    plt.savefig(f'plots/{model_name.lower()}_confusion_matrix.png', dpi=300, bbox_inches='tight')
    plt.show()

    # ROC curve
    fpr, tpr, _ = roc_curve(y_true, y_pred_prob)
    roc_auc = auc(fpr, tpr)

    plt.figure(figsize=(8, 6))
    plt.plot(fpr, tpr, color='darkorange', lw=2, label=f'ROC curve (AUC = {roc_auc:.2f})')
    plt.plot([0, 1], [0, 1], color='navy', lw=2, linestyle='--')
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.05])
    plt.xlabel('False Positive Rate')
    plt.ylabel('True Positive Rate')
    plt.title(f'{model_name} - ROC Curve')
    plt.legend(loc="lower right")
    plt.savefig(f'plots/{model_name.lower()}_roc_curve.png', dpi=300, bbox_inches='tight')
    plt.show()

    return {
        'accuracy': (y_pred == y_true).mean(),
        'auc': roc_auc,
        'confusion_matrix': cm.tolist()
    }

def build_segmentation_model():
    """Build U-Net model for pancreas segmentation"""
    print("\nBuilding U-Net Segmentation Model...")
    
    inputs = Input(shape=(224, 224, 3))
    
    # Encoder (Contracting Path)
    c1 = Conv2D(64, (3, 3), activation='relu', padding='same')(inputs)
    c1 = Conv2D(64, (3, 3), activation='relu', padding='same')(c1)
    p1 = MaxPooling2D((2, 2))(c1)
    
    c2 = Conv2D(128, (3, 3), activation='relu', padding='same')(p1)
    c2 = Conv2D(128, (3, 3), activation='relu', padding='same')(c2)
    p2 = MaxPooling2D((2, 2))(c2)
    
    c3 = Conv2D(256, (3, 3), activation='relu', padding='same')(p2)
    c3 = Conv2D(256, (3, 3), activation='relu', padding='same')(c3)
    p3 = MaxPooling2D((2, 2))(c3)
    
    c4 = Conv2D(512, (3, 3), activation='relu', padding='same')(p3)
    c4 = Conv2D(512, (3, 3), activation='relu', padding='same')(c4)
    p4 = MaxPooling2D((2, 2))(c4)
    
    # Bottleneck
    c5 = Conv2D(1024, (3, 3), activation='relu', padding='same')(p4)
    c5 = Conv2D(1024, (3, 3), activation='relu', padding='same')(c5)
    
    # Decoder (Expanding Path)
    u6 = UpSampling2D((2, 2))(c5)
    u6 = tf.keras.layers.concatenate([u6, c4])
    c6 = Conv2D(512, (3, 3), activation='relu', padding='same')(u6)
    c6 = Conv2D(512, (3, 3), activation='relu', padding='same')(c6)
    
    u7 = UpSampling2D((2, 2))(c6)
    u7 = tf.keras.layers.concatenate([u7, c3])
    c7 = Conv2D(256, (3, 3), activation='relu', padding='same')(u7)
    c7 = Conv2D(256, (3, 3), activation='relu', padding='same')(c7)
    
    u8 = UpSampling2D((2, 2))(c7)
    u8 = tf.keras.layers.concatenate([u8, c2])
    c8 = Conv2D(128, (3, 3), activation='relu', padding='same')(u8)
    c8 = Conv2D(128, (3, 3), activation='relu', padding='same')(c8)
    
    u9 = UpSampling2D((2, 2))(c8)
    u9 = tf.keras.layers.concatenate([u9, c1])
    c9 = Conv2D(64, (3, 3), activation='relu', padding='same')(u9)
    c9 = Conv2D(64, (3, 3), activation='relu', padding='same')(c9)
    
    # Output layer for segmentation
    outputs = Conv2D(1, (1, 1), activation='sigmoid')(c9)
    
    model = Model(inputs=inputs, outputs=outputs, name='UNet_Segmentation')
    
    model.compile(
        optimizer=Adam(learning_rate=0.001),
        loss='binary_crossentropy',
        metrics=['accuracy', tf.keras.metrics.IoU(num_classes=2, target_class_ids=[1])]
    )
    
    return model

def create_grad_cam_heatmap(model, img_array, layer_name=None):
    """Generate Grad-CAM heatmap for visual explanation"""
    
    # Find the last convolutional layer if not specified
    if layer_name is None:
        for layer in reversed(model.layers):
            if len(layer.output_shape) == 4:  # Conv layer
                layer_name = layer.name
                break
    
    # Create a model that maps the input image to the activations of the last conv layer
    grad_model = tf.keras.models.Model(
        [model.inputs], [model.get_layer(layer_name).output, model.output]
    )
    
    # Compute the gradient of the top predicted class for our input image
    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(img_array)
        loss = predictions[:, 0]  # For binary classification
    
    # Extract the gradients of the top predicted class with regard to the output feature map
    grads = tape.gradient(loss, conv_outputs)
    
    # Pool the gradients over all the axes leaving out the channel dimension
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    
    # Multiply each channel in the feature map array by "how important this channel is"
    conv_outputs = conv_outputs[0]
    heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
    heatmap = tf.squeeze(heatmap)
    
    # Normalize the heatmap between 0 & 1 for visualization
    heatmap = tf.maximum(heatmap, 0) / tf.math.reduce_max(heatmap)
    
    return heatmap.numpy()

def visualize_predictions(model, test_generator, num_samples=5):
    """Visualize model predictions with Grad-CAM"""
    print(f"\nGenerating visual predictions...")
    
    # Get some test samples
    test_images, test_labels = next(test_generator)
    predictions = model.predict(test_images[:num_samples])
    
    fig, axes = plt.subplots(num_samples, 3, figsize=(15, 5*num_samples))
    
    for i in range(num_samples):
        # Original image
        axes[i, 0].imshow(test_images[i])
        axes[i, 0].set_title(f'Original\nTrue: {"Tumor" if test_labels[i] == 1 else "Normal"}')
        axes[i, 0].axis('off')
        
        # Grad-CAM heatmap
        heatmap = create_grad_cam_heatmap(model, np.expand_dims(test_images[i], axis=0))
        axes[i, 1].imshow(heatmap, cmap='jet')
        axes[i, 1].set_title(f'Grad-CAM Heatmap\nPred: {predictions[i][0]:.3f}')
        axes[i, 1].axis('off')
        
        # Overlay
        heatmap_resized = cv2.resize(heatmap, (224, 224))
        overlay = test_images[i] * 0.6 + plt.cm.jet(heatmap_resized)[:,:,:3] * 0.4
        axes[i, 2].imshow(overlay)
        axes[i, 2].set_title(f'Overlay\nConfidence: {predictions[i][0]:.3f}')
        axes[i, 2].axis('off')
    
    plt.tight_layout()
    plt.savefig('plots/visual_predictions.png', dpi=300, bbox_inches='tight')
    plt.show()

def create_learning_rate_scheduler():
    """Create learning rate scheduler"""
    def scheduler(epoch, lr):
        if epoch < 10:
            return lr
        elif epoch < 20:
            return lr * 0.5
        else:
            return lr * 0.1
    
    return LearningRateScheduler(scheduler)

def main():
    """Main function to run the complete image analysis pipeline"""
    print("🏥 Enhanced Pancreatic Cancer Image Analysis Pipeline")
    print("=" * 60)

    # Create directories
    os.makedirs('plots', exist_ok=True)
    os.makedirs('models', exist_ok=True)

    # Step 1: Analyze dataset
    analyze_dataset()

    # Step 2: Create data generators
    train_generator, val_generator, test_generator = create_data_generators()

    # Step 3: Build and train all models
    models_to_train = [
        ('Enhanced_CNN', build_cnn_model),
        ('Enhanced_DenseNet', build_densenet_model),
        ('Enhanced_BiLSTM', build_bilstm_model)
    ]

    results = {}
    trained_models = {}

    for model_name, model_builder in models_to_train:
        try:
            print(f"\n{'='*50}")
            print(f"Training {model_name}")
            print(f"{'='*50}")
            
            # Build model
            model = model_builder()
            print(f"Model architecture: {model.count_params():,} parameters")
            
            # Train model
            history, trained_model = train_model(model, model_name, train_generator, val_generator, test_generator)
            trained_models[model_name] = trained_model
            
            # Plot training history
            plot_training_history(history, model_name)
            
            # Evaluate model
            evaluation_results = evaluate_model(trained_model, model_name, test_generator)
            results[model_name] = evaluation_results
            
            # Generate visual predictions for CNN and DenseNet
            if model_name in ['Enhanced_CNN', 'Enhanced_DenseNet']:
                visualize_predictions(trained_model, test_generator)

        except Exception as e:
            print(f"❌ Error training {model_name}: {str(e)}")
            import traceback
            traceback.print_exc()
            continue

    # Step 4: Compare models
    print(f"\n{'='*60}")
    print("📊 MODEL PERFORMANCE COMPARISON")
    print(f"{'='*60}")
    
    comparison_df = pd.DataFrame(results).T
    print(comparison_df.round(4))
    
    # Save comparison
    comparison_df.to_csv('models/model_comparison.csv')
    
    # Plot comparison
    fig, axes = plt.subplots(1, 2, figsize=(15, 6))
    
    # Accuracy comparison
    model_names = list(results.keys())
    accuracies = [results[name]['accuracy'] for name in model_names]
    aucs = [results[name]['auc'] for name in model_names]
    
    axes[0].bar(model_names, accuracies, color=['#1f77b4', '#ff7f0e', '#2ca02c'])
    axes[0].set_title('Model Accuracy Comparison')
    axes[0].set_ylabel('Accuracy')
    axes[0].set_ylim(0, 1)
    for i, v in enumerate(accuracies):
        axes[0].text(i, v + 0.01, f'{v:.3f}', ha='center', va='bottom')
    
    axes[1].bar(model_names, aucs, color=['#1f77b4', '#ff7f0e', '#2ca02c'])
    axes[1].set_title('Model AUC Comparison')
    axes[1].set_ylabel('AUC')
    axes[1].set_ylim(0, 1)
    for i, v in enumerate(aucs):
        axes[1].text(i, v + 0.01, f'{v:.3f}', ha='center', va='bottom')
    
    plt.tight_layout()
    plt.savefig('plots/model_comparison.png', dpi=300, bbox_inches='tight')
    plt.show()

    # Step 5: Save results
    with open('models/image_model_results.json', 'w') as f:
        import json
        json.dump(results, f, indent=4)

    # Step 6: Best model summary
    best_model_name = max(results.keys(), key=lambda x: results[x]['accuracy'])
    best_accuracy = results[best_model_name]['accuracy']
    
    print(f"\n🏆 BEST MODEL: {best_model_name}")
    print(f"📊 Accuracy: {best_accuracy:.4f}")
    print(f"📊 AUC: {results[best_model_name]['auc']:.4f}")

    print(f"\n✅ Enhanced image analysis pipeline completed!")
    print(f"📁 Models saved in 'models/' directory")
    print(f"📊 Plots and visualizations saved in 'plots/' directory")
    print(f"📈 Model comparison saved as 'models/model_comparison.csv'")

if __name__ == "__main__":
    main()