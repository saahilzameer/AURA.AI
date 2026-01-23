import os
import numpy as np

# Try-except to allow mock operation if dependencies are missing
try:
    import tensorflow as tf
    from ..models.vocal_ser.ser_net import build_ser_net
    TENSORFLOW_AVAILABLE = True
except ImportError:
    TENSORFLOW_AVAILABLE = False
    print("WARNING: TensorFlow not found. VocalService falling back to MOCK mode.")

class VocalService:
    """
    Service for Speech Emotion Recognition.
    Wraps the SERNet model for easy inference within the backend.
    """
    def __init__(self, model_variant='base', model_path=None):
        self.input_shape = (300, 180) # Default expected by SERNet demo
        self.num_classes = 8
        self.labels = [
            "Neutral", "Calm", "Happy", "Sad", 
            "Angry", "Fearful", "Disgust", "Surprised"
        ]
        
        if TENSORFLOW_AVAILABLE:
            print(f"Initializing VocalService (variant: {model_variant})...")
            try:
                self.model = build_ser_net(
                    input_shape=self.input_shape,
                    num_classes=self.num_classes,
                    variant=model_variant,
                    pretrained_weights=model_path
                )
            except Exception as e:
                print(f"Failed to build SERNet: {e}. Falling back to MOCK.")
                self.model = None
        else:
            self.model = None

    def analyze_audio_features(self, features):
        """
        Analyze acoustic features (e.g., Mel-spectrogram or MFCCs).
        """
        if self.model is None:
            return self._mock_analyze(features)
            
        if isinstance(features, list):
            features = np.array(features)
            
        if len(features.shape) == 2:
            features = np.expand_dims(features, axis=0)
            
        predictions = self.model(features, training=False)
        top_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][top_idx])
        
        return {
            "emotion": self.labels[top_idx],
            "confidence": confidence,
            "all_scores": {
                label: float(score) for label, score in zip(self.labels, predictions[0])
            },
            "is_mock": False
        }

    def _mock_analyze(self, features):
        """Rule-based mock analysis for demonstration."""
        # Simple heuristic based on 'feature variance'
        # In mock mode we just pick a random emotion based on dummy signal
        avg_signal = np.mean(features) if isinstance(features, (list, np.ndarray)) else 0.5
        
        # Determine emotion based on avg signal (dummy mapping)
        idx = int(avg_signal * 10) % len(self.labels)
        
        return {
            "emotion": self.labels[idx],
            "confidence": 0.5 + (avg_signal % 0.4),
            "is_mock": True,
            "note": "Acoustic features analyzed via local heuristics (TensorFlow unavailable)"
        }

# Lazy loader
_vocal_service = None
def get_vocal_service():
    global _vocal_service
    if _vocal_service is None:
        _vocal_service = VocalService()
    return _vocal_service
