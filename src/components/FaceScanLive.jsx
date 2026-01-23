import React, { useState, useEffect, useRef } from 'react';
import './FaceScanLive.css';

// Ensure faceapi is available from window after CDN load
const faceapi = window.faceapi;

const FaceScanLive = ({ onClose, isIntegrated = false, onFaceUpdate }) => {
    // --- State ---
    const [initializing, setInitializing] = useState(true);
    const [permissionGranted, setPermissionGranted] = useState(false);
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [isScanning, setIsScanning] = useState(false);

    // Emotion State
    const [dominantEmotion, setDominantEmotion] = useState({ label: 'Waiting...', score: 0 });
    const [rawEmotions, setRawEmotions] = useState([]); // [{ emotion: 'happy', score: 0.9 }, ...]
    const [statusMessage, setStatusMessage] = useState('Initializing Models...');

    // --- Refs ---
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const intervalRef = useRef(null);
    const historyRef = useRef([]); // For smoothing scores
    const HISTORY_LIMIT = 8; // Number of frames to average

    // --- 1. Load Models on Mount ---
    useEffect(() => {
        const loadModels = async () => {
            if (!faceapi) {
                setStatusMessage("Error: face-api.js not loaded.");
                return;
            }

            try {
                // Using a reliable CDN for models
                const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';

                setStatusMessage("Loading Neural Networks...");
                const loadPromises = [];
                if (!faceapi.nets.ssdMobilenetv1.isLoaded) loadPromises.push(faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL));
                if (!faceapi.nets.faceLandmark68Net.isLoaded) loadPromises.push(faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL));
                if (!faceapi.nets.faceExpressionNet.isLoaded) loadPromises.push(faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL));

                await Promise.all(loadPromises);

                setModelsLoaded(true);
                setInitializing(false);
                setStatusMessage("AI Models Ready.");
            } catch (err) {
                console.error("Model Load Error:", err);
                setStatusMessage("Failed to load AI models. Check connection.");
            }
        };

        loadModels();

        return () => stopScan(); // Cleanup
    }, []);

    // --- 2. Start Camera Detection ---
    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user'
                }
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setPermissionGranted(true);
            setIsScanning(true);
            setStatusMessage("Optimizing detection...");
        } catch (err) {
            console.error("Camera Error:", err);
            alert("Camera permission denied. Please allow access to scan.");
        }
    };

    const stopScan = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        setIsScanning(false);
        setPermissionGranted(false);
    };

    const handleVideoPlay = () => {
        if (!videoRef.current || !canvasRef.current) return;

        // Start Loop
        intervalRef.current = setInterval(async () => {
            if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) return;

            // Detect using SSD MobileNet (More accurate than TinyFaceDetector)
            const detections = await faceapi.detectAllFaces(
                videoRef.current,
                new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 })
            ).withFaceLandmarks().withFaceExpressions();

            if (!canvasRef.current) return;

            // Draw to Canvas
            const displaySize = { width: videoRef.current.videoWidth, height: videoRef.current.videoHeight };
            faceapi.matchDimensions(canvasRef.current, displaySize);

            const resizedDetections = faceapi.resizeResults(detections, displaySize);

            // Clear previous draw
            const ctx = canvasRef.current.getContext('2d');
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

            // Draw box and landmarks for visual accuracy
            faceapi.draw.drawDetections(canvasRef.current, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvasRef.current, resizedDetections);

            // Process Emotion Logic
            if (detections.length > 0) {
                const expressions = detections[0].expressions;
                processExpressions(expressions);
                setStatusMessage("Analyzing Landmarks...");
            } else {
                setDominantEmotion({ label: 'No Face', score: 0 });
                setRawEmotions([]);
                setStatusMessage("Scanning for subject...");
                historyRef.current = []; // Clear history when face lost
            }

        }, 150); // Slightly slower for better CPU usage with SSD
    };

    // --- 3. Emotion Processing Engine with Smoothing ---
    const processExpressions = (expressions) => {
        // Map raw face-api outcomes to AURA classes
        const auraMap = [
            { label: 'Happy', score: expressions.happy },
            { label: 'Sad', score: expressions.sad },
            { label: 'Angry', score: expressions.angry },
            { label: 'Neutral', score: expressions.neutral },
            { label: 'Excited', score: expressions.surprised },
            { label: 'Confused', score: Math.max(expressions.disgusted, expressions.fearful) }
        ];

        // Add to history for temporal smoothing
        historyRef.current.push(auraMap);
        if (historyRef.current.length > HISTORY_LIMIT) {
            historyRef.current.shift();
        }

        // Calculate smoothed average
        const smoothedEmotions = auraMap.map(emotion => {
            const sum = historyRef.current.reduce((acc, curr) => {
                const found = curr.find(e => e.label === emotion.label);
                return acc + (found ? found.score : 0);
            }, 0);
            return {
                label: emotion.label,
                score: sum / historyRef.current.length
            };
        });

        // Sort by score
        const sorted = [...smoothedEmotions].sort((a, b) => b.score - a.score);
        const top = sorted[0];

        setDominantEmotion(top);
        setRawEmotions(smoothedEmotions);

        if (onFaceUpdate) {
            onFaceUpdate({
                predicted_emotion: top.label,
                confidence_score: top.score,
                raw_data: smoothedEmotions
            });
        }
    };

    // --- Render Helpers ---
    const getEmotionColor = (label) => {
        switch (label) {
            case 'Happy': return '#fbbf24';
            case 'Sad': return '#60a5fa';
            case 'Angry': return '#f87171';
            case 'Excited': return '#c084fc';
            case 'Confused': return '#a78bfa';
            default: return '#94a3b8';
        }
    };

    return (
        <div className={`face-scan-container ${isIntegrated ? 'integrated' : ''}`}>
            {/* Header - Only show if not integrated */}
            {!isIntegrated && (
                <div className="scan-header">
                    <div className="header-left">
                        <h2>
                            <span>👁️</span> Real-time Face Scan
                        </h2>
                        <span className={`live-indicator ${isScanning ? 'active' : ''}`}>
                            {isScanning ? 'LIVE FEED' : 'OFFLINE'}
                        </span>
                    </div>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>
            )}

            {/* Main Content */}
            <div className="scan-content">

                {/* 1. Camera Stage */}
                <div className="camera-stage">
                    {!permissionGranted && !initializing && (
                        <div className="permission-view">
                            <div className="p-icon">📷</div>
                            <h3>Camera Access Required</h3>
                            <p>To analyze facial expressions in real-time, AURA AI needs access to your webcam.<br />No video is stored or sent to any server.</p>
                            <button className="p-btn" onClick={startCamera}>
                                Enable Camera
                            </button>
                        </div>
                    )}

                    {/* Video Element */}
                    <div className="video-wrapper" style={{ display: permissionGranted ? 'block' : 'none' }}>
                        <video
                            ref={videoRef}
                            className="face-video"
                            autoPlay
                            muted
                            onPlay={handleVideoPlay}
                        />
                        <canvas ref={canvasRef} className="face-overlay" />

                        {/* Overlay UI */}
                        <div className="video-overlay-data">
                            <div className="detected-emotion-large">
                                <span className="label-sm" style={{ color: '#888', marginBottom: '0.2rem' }}>Dominant Emotion</span>
                                <span className="emotion-label-large" style={{ color: getEmotionColor(dominantEmotion.label) }}>
                                    {dominantEmotion.label}
                                </span>
                                <div className="confidence-bar-large">
                                    <div className="c-track">
                                        <div className="c-fill" style={{
                                            width: `${(dominantEmotion.score * 100).toFixed(0)}%`,
                                            background: getEmotionColor(dominantEmotion.label)
                                        }}></div>
                                    </div>
                                    <span className="c-val">{(dominantEmotion.score * 100).toFixed(0)}%</span>
                                </div>
                            </div>

                            <div className={`status-badge ${dominantEmotion.score > 0 ? 'detecting' : ''}`}>
                                {statusMessage}
                            </div>
                        </div>
                    </div>

                    {/* Loading/Init Overlay */}
                    {initializing && (
                        <div className="loading-overlay">
                            <div className="spinner"></div>
                            <p>Initializing Neural Networks...</p>
                        </div>
                    )}
                </div>

                {/* 2. Sidebar Analytics - Hidden in integrated mode to prevent squashing */}
                {!isIntegrated && (
                    <div className="scan-sidebar">
                        <div className="sidebar-section">
                            <div className="section-header">
                                <div className="pulse-dot"></div>
                                <h3>Live Inference Engine</h3>
                            </div>
                            <p className="section-desc">
                                Analyzing 68 facial landmarks to classify complex emotional states in real-time.
                            </p>

                            <div className="emotion-grid">
                                {rawEmotions.map((e) => (
                                    <div className="e-card" key={e.label}>
                                        <div className="e-card-header">
                                            <span className="e-name">{e.label}</span>
                                            <span className="e-percent">{(e.score * 100).toFixed(0)}%</span>
                                        </div>
                                        <div className="e-bar-container">
                                            <div
                                                className={`e-fill fill-${e.label}`}
                                                style={{ width: `${(e.score * 100).toFixed(0)}%` }}
                                            >
                                                <div className="e-glow"></div>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {rawEmotions.length === 0 && (
                                    <div className="waiting-container">
                                        <div className="radar-sweep"></div>
                                        <span className="waiting-text">Waiting for face data...</span>
                                        <span className="waiting-sub">Position yourself within the camera frame</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="privacy-card">
                            <div className="shield-icon">🔒</div>
                            <div className="privacy-content">
                                <h4>Local Privacy Shield Active</h4>
                                <p>All biometric processing occurs on-device. No data leaves your secure session.</p>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default FaceScanLive;
