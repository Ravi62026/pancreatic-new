"""
Memory-efficient UNet training using on-the-fly slice generator
This script trains the UNet segmentation model for pancreatic tumor detection
from CT scan images.

Usage:
    python train_unet_segmentation.py

Requirements:
    - TensorFlow 2.x
    - NumPy
    - GPU with CUDA support (recommended)
    - Training data in .npy format (X_train, y_train, X_val, y_val, X_test, y_test)
"""

import numpy as np
import tensorflow as tf
from tensorflow.keras.models import Model
from tensorflow.keras.layers import Input, Conv2D, MaxPooling2D, UpSampling2D, Concatenate, Dropout, BatchNormalization
from tensorflow.keras.optimizers import Adam
from tensorflow.keras import regularizers
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau, ModelCheckpoint
import os

# ---------------------------------------------------------------------
# Safety & GPU config (try to avoid OOM by allowing memory growth)
gpus = tf.config.list_physical_devices('GPU')
if gpus:
    try:
        for g in gpus:
            tf.config.experimental.set_memory_growth(g, True)
        print("✅ GPU memory growth set.")
    except Exception as e:
        print(f"⚠️ Could not set memory growth: {e}")
else:
    print("⚠️ No GPU detected. Training will use CPU (slower).")
# ---------------------------------------------------------------------

smooth = 1.0

def dice_coefficient(y_true, y_pred):
    """
    Dice coefficient metric for segmentation evaluation.
    Measures overlap between predicted and ground truth masks.
    
    Args:
        y_true: Ground truth segmentation mask
        y_pred: Predicted segmentation mask
        
    Returns:
        Dice coefficient score (0-1, higher is better)
    """
    y_true_f = tf.keras.backend.flatten(tf.cast(y_true, tf.float32))
    y_pred_f = tf.keras.backend.flatten(tf.cast(y_pred, tf.float32))
    intersection = tf.reduce_sum(y_true_f * y_pred_f)
    return (2. * intersection + smooth) / (tf.reduce_sum(y_true_f) + tf.reduce_sum(y_pred_f) + smooth)

def dice_loss(y_true, y_pred):
    """
    Dice loss function for training segmentation models.
    
    Args:
        y_true: Ground truth segmentation mask
        y_pred: Predicted segmentation mask
        
    Returns:
        Dice loss (0-1, lower is better)
    """
    return 1.0 - dice_coefficient(y_true, y_pred)

def unet_model(input_size):
    """
    Build a smaller UNet architecture to reduce memory usage.
    This is a lightweight version optimized for memory efficiency.
    
    Architecture:
        - Encoder: 3 blocks (32, 64, 128 filters)
        - Decoder: 2 blocks (64, 32 filters)
        - Skip connections for feature preservation
        - Batch normalization and dropout for regularization
    
    Args:
        input_size: Tuple of (height, width, channels)
        
    Returns:
        Compiled Keras Model
    """
    l2 = regularizers.l2(1e-5)
    inputs = Input(input_size)

    # Encoder Path
    c1 = Conv2D(32, (3,3), activation='relu', padding='same', kernel_regularizer=l2)(inputs)
    c1 = BatchNormalization()(c1)
    p1 = MaxPooling2D((2,2))(c1)

    c2 = Conv2D(64, (3,3), activation='relu', padding='same', kernel_regularizer=l2)(p1)
    c2 = BatchNormalization()(c2)
    p2 = MaxPooling2D((2,2))(c2)

    c3 = Conv2D(128, (3,3), activation='relu', padding='same', kernel_regularizer=l2)(p2)
    c3 = BatchNormalization()(c3)
    c3 = Dropout(0.2)(c3)

    # Decoder Path
    u1 = UpSampling2D((2,2))(c3)
    concat1 = Concatenate()([u1, c2])
    c4 = Conv2D(64, (3,3), activation='relu', padding='same', kernel_regularizer=l2)(concat1)
    c4 = BatchNormalization()(c4)

    u2 = UpSampling2D((2,2))(c4)
    concat2 = Concatenate()([u2, c1])
    c5 = Conv2D(32, (3,3), activation='relu', padding='same', kernel_regularizer=l2)(concat2)
    c5 = BatchNormalization()(c5)

    # Output layer - force float32 output to avoid mixed precision issues
    outputs = Conv2D(1, (1,1), activation='sigmoid', dtype='float32')(c5)
    
    model = Model(inputs, outputs)
    model.compile(
        optimizer=Adam(learning_rate=1e-4),
        loss=dice_loss,
        metrics=['accuracy', dice_coefficient]
    )
    return model

def slice_batch_generator(X_mem, y_mem, batch_size=1, shuffle=True, augment=None, seed=None):
    """
    On-the-fly slice batch generator using memmap arrays.
    This avoids creating huge X_slices arrays in RAM and enables
    memory-efficient training on large datasets.
    
    Args:
        X_mem: Memory-mapped array of shape (n_patients, n_slices, H, W)
        y_mem: Memory-mapped array of shape (n_patients, n_slices, H, W)
        batch_size: Number of slices per batch (default: 1)
        shuffle: Whether to shuffle the data (default: True)
        augment: ImageDataGenerator for augmentation (default: None)
        seed: Random seed for reproducibility (default: None)
        
    Yields:
        (batch_X, batch_y): Tuple of batches with shape (B, H, W, 1)
    """
    if seed is not None:
        np.random.seed(seed)
    
    n_pat = X_mem.shape[0]
    n_slices = X_mem.shape[1]
    
    # Create list of (patient_idx, slice_idx)
    indices = [(p, s) for p in range(n_pat) for s in range(n_slices)]
    total = len(indices)
    
    while True:
        if shuffle:
            np.random.shuffle(indices)
        
        for i in range(0, total, batch_size):
            batch_idx = indices[i:i+batch_size]
            bx = np.zeros((len(batch_idx), X_mem.shape[2], X_mem.shape[3], 1), dtype=np.float32)
            by = np.zeros_like(bx)
            
            for j, (p, s) in enumerate(batch_idx):
                # Load slice from memmap (no extra copy more than necessary)
                x_slice = X_mem[p, s].astype(np.float32)
                y_slice = y_mem[p, s].astype(np.float32)
                
                # Optional: normalize (if your data needs it)
                # Uncomment if normalization is required
                # x_slice = (x_slice - x_slice.min()) / (x_slice.max() - x_slice.min() + 1e-8)
                
                bx[j, ..., 0] = x_slice
                by[j, ..., 0] = y_slice
            
            # Augmentation via ImageDataGenerator if provided
            if augment is not None:
                aug_iter = augment.flow(bx, by, batch_size=len(batch_idx), shuffle=False)
                ax, ay = next(aug_iter)
                yield ax, ay
            else:
                yield bx, by

def main():
    """
    Main training flow for UNet segmentation model.
    """
    print("=" * 60)
    print("🏥 UNet Segmentation Model Training")
    print("=" * 60)
    
    # Paths - adjust these based on your data location
    # For local training, use these paths:
    data_dir = 'data/segmentation'  # Local data directory
    X_train_path = os.path.join(data_dir, 'X_train.npy')
    y_train_path = os.path.join(data_dir, 'y_train.npy')
    X_val_path = os.path.join(data_dir, 'X_val.npy')
    y_val_path = os.path.join(data_dir, 'y_val.npy')
    X_test_path = os.path.join(data_dir, 'X_test.npy')
    y_test_path = os.path.join(data_dir, 'y_test.npy')
    
    # For Google Colab, uncomment and use these paths:
    # X_train_path = '/content/drive/MyDrive/npy/X_train.npy'
    # y_train_path = '/content/drive/MyDrive/npy/y_train.npy'
    # X_val_path = '/content/drive/MyDrive/npy/X_val.npy'
    # y_val_path = '/content/drive/MyDrive/npy/y_val.npy'
    # X_test_path = '/content/drive/MyDrive/npy/X_test.npy'
    # y_test_path = '/content/drive/MyDrive/npy/y_test.npy'
    
    # Check if data files exist
    required_files = [X_train_path, y_train_path, X_val_path, y_val_path, X_test_path, y_test_path]
    missing_files = [f for f in required_files if not os.path.exists(f)]
    
    if missing_files:
        print("❌ Missing data files:")
        for f in missing_files:
            print(f"   - {f}")
        print("\n📝 Please ensure all training data files are present.")
        print("💡 Tip: Update the paths in this script to match your data location.")
        return
    
    # Memory-map load (no huge memory allocation)
    print("\n📂 Loading data using memory mapping...")
    X_train_mem = np.load(X_train_path, mmap_mode='r')
    y_train_mem = np.load(y_train_path, mmap_mode='r')
    X_val_mem = np.load(X_val_path, mmap_mode='r')
    y_val_mem = np.load(y_val_path, mmap_mode='r')
    X_test_mem = np.load(X_test_path, mmap_mode='r')
    y_test_mem = np.load(y_test_path, mmap_mode='r')
    
    print("✅ Loaded memmap arrays (no full in-memory copy).")
    print(f"📊 Train shape (patients, slices, H, W): {X_train_mem.shape}")
    print(f"📊 Val shape: {X_val_mem.shape}")
    print(f"📊 Test shape: {X_test_mem.shape}")
    
    # Hyperparameters - tune these if needed
    batch_size = 1          # Keep 1 to minimize memory; try 2 if GPU allows
    epochs = 50             # Adjust based on your needs
    input_h = X_train_mem.shape[2]
    input_w = X_train_mem.shape[3]
    input_shape = (input_h, input_w, 1)
    
    print(f"\n⚙️ Training Configuration:")
    print(f"   - Input shape: {input_shape}")
    print(f"   - Batch size: {batch_size}")
    print(f"   - Epochs: {epochs}")
    
    # Build model
    print("\n🏗️ Building UNet model...")
    seg_model = unet_model(input_shape)
    seg_model.summary()
    
    # Data augmentation (optional but recommended)
    print("\n🔄 Setting up data augmentation...")
    image_datagen = ImageDataGenerator(
        rotation_range=10,
        width_shift_range=0.05,
        height_shift_range=0.05,
        horizontal_flip=True,
        fill_mode='nearest'
    )
    
    # Create python generator instances
    train_gen = slice_batch_generator(X_train_mem, y_train_mem, batch_size=batch_size, shuffle=True, augment=image_datagen)
    val_gen = slice_batch_generator(X_val_mem, y_val_mem, batch_size=batch_size, shuffle=False, augment=None)
    
    # Compute steps per epoch from memmap shape
    train_steps = max(1, (X_train_mem.shape[0] * X_train_mem.shape[1]) // batch_size)
    val_steps = max(1, (X_val_mem.shape[0] * X_val_mem.shape[1]) // batch_size)
    
    print(f"   - Training steps per epoch: {train_steps}")
    print(f"   - Validation steps per epoch: {val_steps}")
    
    # Callbacks
    model_save_path = 'models/unet_segmentation.h5'
    os.makedirs('models', exist_ok=True)
    
    early_stop = EarlyStopping(
        monitor='val_dice_coefficient',
        mode='max',
        patience=5,
        restore_best_weights=True,
        verbose=1
    )
    reduce_lr = ReduceLROnPlateau(
        monitor='val_dice_coefficient',
        mode='max',
        factor=0.5,
        patience=2,
        min_lr=1e-6,
        verbose=1
    )
    ckpt = ModelCheckpoint(
        model_save_path,
        monitor='val_dice_coefficient',
        mode='max',
        save_best_only=True,
        verbose=1
    )
    
    # Training
    print("\n🚀 Starting training...")
    print("=" * 60)
    history = seg_model.fit(
        train_gen,
        validation_data=val_gen,
        epochs=epochs,
        steps_per_epoch=train_steps,
        validation_steps=val_steps,
        callbacks=[early_stop, reduce_lr, ckpt],
        verbose=1
    )
    
    # Evaluation on test set
    print("\n" + "=" * 60)
    print("🧪 Evaluating best model on test set...")
    test_gen = slice_batch_generator(X_test_mem, y_test_mem, batch_size=1, shuffle=False)
    test_steps = max(1, (X_test_mem.shape[0] * X_test_mem.shape[1]) // 1)
    
    best_model = tf.keras.models.load_model(
        model_save_path,
        custom_objects={'dice_loss': dice_loss, 'dice_coefficient': dice_coefficient}
    )
    
    results = best_model.evaluate(test_gen, steps=test_steps, verbose=1)
    
    print("\n" + "=" * 60)
    print("✅ Training Complete!")
    print("=" * 60)
    print(f"📊 Test Results:")
    print(f"   - Loss: {results[0]:.4f}")
    print(f"   - Accuracy: {results[1]:.4f}")
    print(f"   - Dice Coefficient: {results[2]:.4f}")
    print(f"\n💾 Model saved to: {model_save_path}")
    print("=" * 60)

if __name__ == '__main__':
    main()
