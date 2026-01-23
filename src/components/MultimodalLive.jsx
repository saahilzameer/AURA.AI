import React, { useState, useEffect, useRef } from 'react';
import './multimodal.css';

const EMOTIONS = ['Happy', 'Sad', 'Angry', 'Confused', 'Neutral', 'Excited'];

const MultimodalLive = ({ onClose }) => {
    // --- State ---
    const [isStreaming, setIsStreaming] = useState(false);
    const [permissionGranted, setPermissionGranted] = useState(false);
    const [facialEmotion, setFacialEmotion] = useState({ label: 'Neutral', confidence: 0.0 });
    const [vocalEmotion, setVocalEmotion] = useState({ label: 'Neutral', confidence: 0.0, volume: 0 });
    const [finalState, setFinalState] = useState({ label: 'Neutral', confidence: 0.0 });
    const [reasoningLogs, setReasoningLogs] = useState([]);

    // --- Refs ---
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const waveCanvasRef = useRef(null);
    const streamRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const analysisInterval = useRef(null);
    const faceDetectorRef = useRef(null); // To store current face data

    const faceapi = window.faceapi;

    // --- Lifecycle ---
    useEffect(() => {
        const loadModels = async () => {
            if (faceapi) {
                const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
                await Promise.all([
                    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
                    faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
                ]);
                addLog("Facial Models Loaded", "sys");
            }
        };
        loadModels();
        return () => stopStream();
    }, []);

    // --- Core Agent Logic ---

    // 1. Start System
    const startSystem = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480 },
                audio: true
            });
            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }

            // Init Audio Analysis
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const analyser = audioCtx.createAnalyser();
            const source = audioCtx.createMediaStreamSource(stream);
            source.connect(analyser);
            analyser.fftSize = 256;

            audioContextRef.current = audioCtx;
            analyserRef.current = analyser;

            setPermissionGranted(true);
            setIsStreaming(true);

            // Start Agent Loop
            analysisInterval.current = setInterval(runAgentLoop, 500); // 2Hz Analysis
            drawWaveform();

            addLog("System Started: Camera & Mic Active", "sys");

        } catch (err) {
            console.error(err);
            alert("Permission Denied: Camera/Mic access is required for multimodal analysis.");
        }
    };

    const stopStream = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        if (analysisInterval.current) clearInterval(analysisInterval.current);
        if (audioContextRef.current) audioContextRef.current.close();

        setIsStreaming(false);
        setPermissionGranted(false);
        addLog("System Stopped", "sys");
    };

    // 2. The Main Loop (The "Brain")
    const runAgentLoop = async () => {
        // A. Run Facial Agent (Now REAL)
        const facialResult = await analyzeFace();

        // B. Run Vocal Agent
        const vocalResult = analyzeVoice();

        // C. Central Reasoning (Fusion)
        fuseSignals(facialResult, vocalResult);
    };

    // 3. Vocal Agent Logic (Real Vol/Pitch heuristics)
    const analyzeVoice = () => {
        if (!analyserRef.current) return { label: 'Neutral', confidence: 0, volume: 0 };

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        // Calculate Volume (Energy)
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) sum += dataArray[i];
        const average = sum / bufferLength; // 0-255

        // Heuristic Mapping
        let label = 'Neutral';
        let conf = 0.5;

        // More accurate vocal thresholds
        if (average > 120) { label = 'Excited'; conf = 0.85; }
        else if (average > 80) { label = 'Angry'; conf = 0.7; }
        else if (average < 5) { label = 'Sad'; conf = 0.6; }
        // Neutral is default

        const result = { label, confidence: conf, volume: average };
        setVocalEmotion(prev => ({ ...result })); // Update UI
        return result;
    };

    // 4. Facial Agent Logic - NOW USING REAL FACE-API
    const analyzeFace = async () => {
        if (!faceapi || !videoRef.current || videoRef.current.paused) return { label: 'Neutral', confidence: 0 };

        try {
            const detections = await faceapi.detectSingleFace(
                videoRef.current,
                new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 })
            ).withFaceExpressions();

            if (detections) {
                const expressions = detections.expressions;
                const sorted = Object.entries(expressions).sort((a, b) => b[1] - a[1]);
                const [label, score] = sorted[0];

                // Map face-api labels to our internal set
                const labelMap = {
                    happy: 'Happy',
                    sad: 'Sad',
                    angry: 'Angry',
                    neutral: 'Neutral',
                    surprised: 'Excited',
                    fearful: 'Confused',
                    disgusted: 'Confused'
                };

                const result = {
                    label: labelMap[label] || 'Neutral',
                    confidence: score
                };
                setFacialEmotion(result);
                return result;
            }
        } catch (err) {
            console.error("Face Analysis Error:", err);
        }

        return { label: facialEmotion.label, confidence: 0.5 }; // Fallback to last known
    };

    // 5. Central Fusion Logic
    const fuseSignals = (face, voice) => {
        let finalLabel = face.label;
        let finalConf = face.confidence;
        let conflict = false;

        // Logic: Voice Dominates if High Energy (Angry/Excited)
        // Face Dominates if Voice is Quiet (Sad/Neutral)

        if (voice.volume > 80 && (voice.label === 'Excited' || voice.label === 'Angry')) {
            // High Energy Override
            if (face.label !== voice.label) {
                conflict = true;
                addLog(`Conflict: Face says ${face.label}, but Voice is Loud/Intense. Prioritizing Voice.`, 'conflict');
            }
            finalLabel = voice.label;
            finalConf = (voice.confidence + face.confidence) / 2;
        } else {
            // Default to Face
            if (face.label !== voice.label) {
                // Determine if we should blend or stick
                if (face.confidence > voice.confidence) {
                    finalLabel = face.label;
                    addLog(`Fusion: Face confidence (${face.confidence.toFixed(2)}) outweighs Voice.`, 'reasoning');
                } else {
                    finalLabel = voice.label;
                    addLog(`Fusion: Voice signal stronger than Face.`, 'reasoning');
                }
            }
        }

        // Hysteresis / Stability check could go here
        setFinalState({ label: finalLabel, confidence: finalConf });
    };

    // 6. Output & Explainability
    const addLog = (text, type = 'info') => {
        setReasoningLogs(prev => [{
            time: new Date().toLocaleTimeString(),
            text,
            type
        }, ...prev].slice(0, 50));
    };

    // 7. Visualization Loop (Waveform)
    const drawWaveform = () => {
        if (!analyserRef.current || !waveCanvasRef.current) return;

        const canvas = waveCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const draw = () => {
            if (!isStreaming) return; // Stop if unmounted/stopped
            requestAnimationFrame(draw);

            analyserRef.current.getByteTimeDomainData(dataArray);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.02)'; // Fade effect
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.lineWidth = 2;
            ctx.strokeStyle = '#a855f7';
            ctx.beginPath();

            const sliceWidth = canvas.width / bufferLength;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0;
                const y = v * canvas.height / 2;

                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);

                x += sliceWidth;
            }

            ctx.lineTo(canvas.width, canvas.height / 2);
            ctx.stroke();
        };
        draw();
    };

    return (
        <div className="multimodal-overlay">
            <div className="multimodal-container">

                {/* LEFT PANEL */}
                <div className="agents-panel">
                    <div className="panel-header">
                        <h2>Agent Status</h2>
                        <p>Real-time Modal Analysis</p>
                    </div>

                    {/* Agent 1 */}
                    <div className={`agent-status-card ${isStreaming ? 'active' : ''}`}>
                        <div className="agent-header">
                            <span className="agent-name">👁️ Facial Agent</span>
                            <span className={`status-dot ${isStreaming ? 'live' : ''}`}></span>
                        </div>
                        <div className="agent-metrics">
                            <div className="metric-row">
                                <span>Emotion:</span>
                                <span className="metric-val">{facialEmotion.label}</span>
                            </div>
                            <div className="metric-row">
                                <span>Conf:</span>
                                <span className="metric-val">{(facialEmotion.confidence * 100).toFixed(0)}%</span>
                            </div>
                        </div>
                        <div className="inference-bar">
                            <div className="inference-fill" style={{ width: `${facialEmotion.confidence * 100}%` }}></div>
                        </div>
                    </div>

                    {/* Agent 2 */}
                    <div className={`agent-status-card ${isStreaming && vocalEmotion.volume > 10 ? 'active' : ''}`}>
                        <div className="agent-header">
                            <span className="agent-name">🎙️ Vocal Agent</span>
                            <span className={`status-dot ${isStreaming ? 'live' : ''}`}></span>
                        </div>
                        <div className="agent-metrics">
                            <div className="metric-row">
                                <span>Tone:</span>
                                <span className="metric-val">{vocalEmotion.label}</span>
                            </div>
                            <div className="metric-row">
                                <span>Vol:</span>
                                <span className="metric-val">{vocalEmotion.volume.toFixed(0)}</span>
                            </div>
                        </div>
                        <div className="inference-bar">
                            <div className="inference-fill" style={{ width: `${(vocalEmotion.volume / 255) * 100}%` }}></div>
                        </div>
                    </div>

                    <div className="controls-bar" style={{ flexDirection: 'column', marginTop: 'auto' }}>
                        <button className="ctrl-btn secondary" onClick={onClose}>
                            ← Return to Dashboard
                        </button>
                    </div>
                </div>

                {/* MAIN STAGE */}
                <div className="main-stage-live">
                    <div className="camera-container">
                        <video ref={videoRef} className="live-feed" autoPlay muted playsInline></video>

                        {/* Overlay UI */}
                        <div className="overlay-ui">
                            <div className="final-emotion-badge">
                                <span className="label">Reconstructed State:</span>
                                <strong style={{ color: '#a855f7', fontSize: '1.2rem' }}>{finalState.label}</strong>
                            </div>
                            <div className="confidence-ring"></div>
                        </div>
                    </div>

                    <canvas ref={waveCanvasRef} className="waveform-canvas" width="600" height="60"></canvas>

                    <div className="controls-bar">
                        {!isStreaming ? (
                            <button className="ctrl-btn primary" onClick={startSystem}>
                                ▶ Start Live Analysis
                            </button>
                        ) : (
                            <button className="ctrl-btn danger" onClick={stopStream}>
                                ⏹ Stop Analysis
                            </button>
                        )}
                    </div>
                </div>

                {/* RIGHT PANEL: REASONING */}
                <div className="reasoning-panel">
                    <div className="panel-header">
                        <h2>Explainability</h2>
                        <p>Central Reasoning Log</p>
                    </div>

                    <div className="log-stream">
                        {reasoningLogs.map((log, i) => (
                            <div key={i} className={`log-entry ${log.type}`}>
                                <span className="log-timestamp">{log.time}</span>
                                <span className="log-text">{log.text}</span>
                            </div>
                        ))}
                        {reasoningLogs.length === 0 && (
                            <div style={{ color: '#666', textAlign: 'center', marginTop: '2rem' }}>
                                System idle. Start analysis to see agent reasoning.
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default MultimodalLive;
