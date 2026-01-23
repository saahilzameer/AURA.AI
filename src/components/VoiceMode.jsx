import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";
import RecoveryMode from './RecoveryMode';
import { getAgentResponse, mockAnalyzeUniversal } from '../utils/EmotionalAgent';
import FaceScanLive from './FaceScanLive';

const VoiceMode = ({ isOpen, onClose, systemPrompt, activeMode, allModes, onSelectMode, currentMoodState }) => {
    // Session State
    const [hasStarted, setHasStarted] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [aiReady, setAiReady] = useState(false);

    // DEBUG: Expose helper for testing
    useEffect(() => {
        window.simulateVoiceInput = (text) => handleUserInput(text);
    }, [aiReady, isSpeaking]); // Re-bind when state changes if needed

    // UI State
    const [status, setStatus] = useState('Ready to connect.');
    const [transcript, setTranscript] = useState('');
    const [lastAiResponse, setLastAiResponse] = useState('');
    const [debugLogs, setDebugLogs] = useState([]);
    const [isRecoveryActive, setIsRecoveryActive] = useState(false);
    const [lastFailedAction, setLastFailedAction] = useState(null);
    const [currentFaceData, setCurrentFaceData] = useState(null);
    const [vocalMood, setVocalMood] = useState({ emotion: 'Calibrating...', confidence: 0 });
    const [unifiedMood, setUnifiedMood] = useState({ emotion: 'Initializing...', confidence: 0 });

    // Refs
    const recognitionRef = useRef(null);
    const synthRef = useRef(window.speechSynthesis);
    const chatSessionRef = useRef(null);
    const isSessionActive = useRef(false);
    const canvasRef = useRef(null);

    // --- LOGGING HELPER ---
    const log = (msg) => {
        const time = new Date().toLocaleTimeString().split(' ')[0];
        const entry = `[${time}] ${msg}`;
        console.log(entry);
        setDebugLogs(prev => [entry, ...prev].slice(0, 50));
    };

    // --- COMPONENT LIFECYCLE ---
    useEffect(() => {
        if (isOpen) {
            log("--- SESSION OPENED ---");
            resetSession();
        } else {
            stopEverything();
        }
        return () => stopEverything();
    }, [isOpen]);

    const resetSession = () => {
        setHasStarted(false);
        setIsListening(false);
        setIsSpeaking(false);
        setAiReady(false);
        setStatus("Waiting for Start...");
        setTranscript('');
        setLastAiResponse('');
        isSessionActive.current = false;
    };

    const stopEverything = () => {
        log("--- STOPPING SESSION ---");
        isSessionActive.current = false;

        // Stop Mic
        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch (e) { }
        }

        // Stop TTS
        if (synthRef.current) {
            synthRef.current.cancel();
        }

        setIsListening(false);
        setIsSpeaking(false);
    };

    // --- MAIN START FLOW ---
    const handleStartWithMode = async (mode) => {
        onSelectMode(mode);
        // The rest of the startup will happen via handleStartSession or automatically
        // but to keep it simple, we'll trigger the session start here too
        handleStartSession();
    };

    const handleStartSession = async () => {
        setHasStarted(true);
        isSessionActive.current = true;
        log("User Clicked START");
        setStatus("Initializing...");

        try {
            // Request Mic early to ensure Audio Analyzer can start
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            // 2. Initialize Voice (Mandatory)
            const micOk = initSpeechRecognition();

            if (micOk) {
                // Initialize real-time acoustic feature extraction
                await initAudioAnalyzer(stream);

                // 1. Try Initialize Gemini (Non-blocking)
                await initGemini();

                // 3. Start Conversation
                triggerGreeting();
            } else {
                setLastFailedAction({ type: 'mic' });
                setIsRecoveryActive(true);
            }
        } catch (e) {
            log("Mic Permission Denied or Failed");
            alert("Vocal analysis requires microphone access. Please enable it to continue.");
            setHasStarted(false);
        }
    };

    // --- PART 1: GEMINI INIT ---
    const initGemini = async () => {
        try {
            log("Connecting to Gemini...");
            const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({
                model: "gemini-2.0-flash",
                systemInstruction: systemPrompt
            });

            chatSessionRef.current = model.startChat({ history: [] });
            setAiReady(true);
            log("Gemini Connected (gemini-2.0-flash)");
        } catch (e) {
            log(`GEMINI FAILED: ${e.message}`);
            log("Switching to Offline Fallback Mode");
            setAiReady(false);
            // We do NOT stop execution. Voice must still work.
        }
    };

    // PART 2: AUDIO ANALYZER (Mood detection)
    const audioContextRef = useRef(null);
    const analyzerNodeRef = useRef(null);
    const audioDataRef = useRef({ features: [] }); // Stores temporal snapshots

    const initAudioAnalyzer = async (stream) => {
        try {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            const source = audioContextRef.current.createMediaStreamSource(stream);
            analyzerNodeRef.current = audioContextRef.current.createAnalyser();
            analyzerNodeRef.current.fftSize = 256;
            source.connect(analyzerNodeRef.current);
            log("SER-Net Acoustic Stream Active");

            const bufferLength = analyzerNodeRef.current.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const drawVisualizer = () => {
                if (!isSessionActive.current) return;

                const canvas = canvasRef.current;
                if (!canvas) {
                    requestAnimationFrame(drawVisualizer);
                    return;
                }

                const ctx = canvas.getContext('2d');
                analyzerNodeRef.current.getByteFrequencyData(dataArray);

                // Feature Extraction for SER-Net
                if (isListening) {
                    const snapshot = Array.from(dataArray.slice(0, 180)).map(v => v / 255);
                    audioDataRef.current.features.push(snapshot);
                    if (audioDataRef.current.features.length > 300) audioDataRef.current.features.shift();
                }

                // Render Spectrum Visualizer
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                const barWidth = (canvas.width / bufferLength) * 2.5;
                let barHeight;
                let x = 0;

                for (let i = 0; i < bufferLength; i++) {
                    barHeight = (dataArray[i] / 255) * canvas.height;
                    const opacity = 0.3 + (barHeight / canvas.height) * 0.7;
                    ctx.fillStyle = isListening ? `rgba(168, 85, 247, ${opacity})` : `rgba(100, 116, 139, 0.2)`;
                    ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
                    x += barWidth + 1;
                }

                requestAnimationFrame(drawVisualizer);
            };
            drawVisualizer();
        } catch (e) {
            log("Audio Analyzer failed to init");
        }
    };

    // PART 3: VOICE INIT (Web Speech API)
    const initSpeechRecognition = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            log("Browser does not support Speech API");
            alert("Sorry, your browser doesn't support Voice Mode. Try Chrome.");
            return false;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = async () => {
            log("Mic: ON");
            if (isSessionActive.current) {
                setIsListening(true);
                setStatus("Listening...");
                // Reset session features
                audioDataRef.current.features = [];
            }
        };

        recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            log(`User said: "${text}"`);
            setTranscript(text);
            handleUserInput(text);
        };

        recognition.onerror = (event) => {
            log(`Mic Error: ${event.error}`);
            setIsListening(false);
            if (event.error === 'no-speech' && isSessionActive.current && !isSpeaking) {
                setTimeout(() => startMic(), 1500);
            }
        };

        recognition.onend = () => {
            log("Mic: OFF");
            setIsListening(false);
        };

        recognitionRef.current = recognition;
        return true;
    };

    const startMic = () => {
        if (!isSessionActive.current || isSpeaking) return;
        try {
            recognitionRef.current.start();
        } catch (e) { }
    };

    // --- PART 3: CONVERSATION LOGIC ---

    // Initial hello
    const triggerGreeting = async () => {
        // State-aware acknowledgments for voice with MANDATORY Format
        const acknowledgments = {
            'Overwhelmed': "That sounds heavy. Let’s take this one step at a time.\n→ What feels hardest right now?",
            'Anxious': "I’m here with you. Let’s slow things down.\n→ Do you want to talk, or should we start with something calming?",
            'Burnt Out': "You’ve been carrying a lot. We’ll keep this gentle.\n→ Where would you like to start today?",
            'Low': "I hear you. We’ll move at your pace.\n→ What is one small thing weighing on you?"
        };

        const stateGreeting = currentMoodState ? acknowledgments[currentMoodState.label] : null;

        // Intent queries for background sync (mirroring App.jsx)
        const stateLabel = currentMoodState ? currentMoodState.label.toLowerCase() : 'overloaded';
        const queries = {
            'strategist': `I want help creating a clear and realistic study plan. I’m feeling ${stateLabel} and need something manageable that I can follow.`,
            'calming': `I’m feeling ${stateLabel} right now. I need help calming my mind and body in the next few minutes.`,
            'organizer': `My thoughts feel messy and crowded. I’m feeling ${stateLabel}. I want help organizing what’s in my head and making it clearer.`
        };

        // If we are in a special mode, use its predefined initial greeting
        if (activeMode) {
            const finalGreeting = stateGreeting ? `${stateGreeting} ${activeMode.initialGreeting}` : activeMode.initialGreeting;
            speak(finalGreeting);

            // SYNC AI Context: Send the intent query silently to Gemini so it's ready for user's next response
            if (aiReady && chatSessionRef.current) {
                try {
                    // We don't speak the response here, we just prime the history
                    const query = queries[activeMode.id] || "I'm ready to start.";
                    await chatSessionRef.current.sendMessage(query);
                    log(`AI Primed with Mode: ${activeMode.id}`);
                } catch (e) {
                    log("AI Context Sync Failed");
                }
            }
            return;
        }

        if (aiReady && chatSessionRef.current) {
            try {
                // Incorporate state into the first AI message trigger
                const prompt = stateGreeting
                    ? `The user is feeling ${currentMoodState.label}. I've already said: "${stateGreeting}". Now say hello briefly and ask how you can help. 
MANDATORY: End your response with a follow-up question on a new line starting with "→".`
                    : `Start conversation. Say hello briefly. 
MANDATORY: End your response with a follow-up question on a new line starting with "→".`;
                const res = await chatSessionRef.current.sendMessage(prompt);
                const text = res.response.text();
                speak(text);
                return;
            } catch (e) {
                log("Greeting Gen Failed, using fallback");
            }
        }

        const fallback = stateGreeting ? stateGreeting : "Hi. I'm AURA .AI.\n→ How can I help you today?";
        speak(fallback);
    };

    const handleUserInput = async (text) => {
        if (!text.trim()) return;

        // ---------------------------------------------------------
        //  Agentic Multimodal Fusion Logic with SER-Net
        // ---------------------------------------------------------

        // 1. Perception Layer - Vocal Agent (Real SER-Net Inference)
        let voiceAgentData = {
            emotion: mockAnalyzeUniversal(text),
            intensity: 0.5,
            text_content: text,
            confidence: 0.6 // Lower confidence for text-only mock
        };

        try {
            log("Running Vocal Inference...");
            const vRes = await fetch('http://localhost:5000/api/analyze/vocal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    features: audioDataRef.current.features
                })
            });

            if (vRes.ok) {
                const vData = await vRes.json();
                voiceAgentData = {
                    emotion: vData.analysis.emotion,
                    intensity: vData.analysis.confidence,
                    text_content: text,
                    confidence: vData.analysis.confidence,
                    is_mock: vData.analysis.is_mock
                };
                log(`Vocal Agent detected: ${voiceAgentData.emotion} (${(voiceAgentData.confidence * 100).toFixed(0)}%)`);
            }
        } catch (e) {
            log("Vocal Inference API failed, using text fallback");
        }

        // Vision Agent (Real-time data or fallback)
        const facialAgentData = currentFaceData ? {
            predicted_emotion: currentFaceData.predicted_emotion,
            confidence_score: currentFaceData.confidence_score
        } : {
            predicted_emotion: 'Neutral',
            confidence_score: 0
        };

        // 2. Run Fusion Engine
        const agentOutput = getAgentResponse({
            facial_agent: facialAgentData,
            voice_agent: voiceAgentData,
            context: { previous_emotions: [] },
            user_text: text
        });

        // 3. Update UI & Speak
        let finalResponseText = agentOutput.bot_response_text;

        // Fallback or Contextual Chat
        if (agentOutput.final_emotion === "Neutral" && !text.match(/hello|hi|hey/)) {
            try {
                const response = await fetch('http://localhost:5000/api/v1/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user_id: "voice_user", text: text })
                });
                if (response.ok) {
                    const data = await response.json();
                    finalResponseText = data.reply;
                }
            } catch (e) { console.error("API Fallback failed", e); }
        }

        setLastAiResponse(finalResponseText);
        setVocalMood({ emotion: voiceAgentData.emotion, confidence: voiceAgentData.confidence });
        setUnifiedMood({ emotion: agentOutput.final_emotion, confidence: agentOutput.confidence });

        // Log explanation
        log(`[Agent Reasoning]: ${agentOutput.explanation}`);
        setStatus(`SER-Net Intelligence Active`);

        // Speak with adaptive parameters
        if (finalResponseText.includes('[SILENCE]')) {
            startMic();
        } else {
            speak(finalResponseText, agentOutput.bot_voice_parameters);
        }
    };

    // Helper for natural fallbacks
    const getFallbackResponse = () => {
        const fallbacks = [
            "I'm listening.",
            "I hear you.",
            "Take your time.",
            "I'm right here.",
            "..."
        ];
        return fallbacks[Math.floor(Math.random() * fallbacks.length)];
    };

    // --- PART 4: TTS (Text to Speech) ---
    // --- PART 4: TTS (Text to Speech) ---
    const speak = (text, voiceConfig = { pitch: 1.0, rate: 1.0 }) => {
        if (!synthRef.current) {
            // If TTS is not available, just simulate the end of speech to restart mic
            log("TTS Not Available - Skipping");
            setTimeout(() => {
                setIsSpeaking(false);
                if (isSessionActive.current) startMic();
            }, 2000);
            return;
        }

        // Cancel anything currently speaking
        synthRef.current.cancel();

        const cleanText = text.replace(/[*#]/g, ''); // Remove MD chars
        const utterance = new SpeechSynthesisUtterance(cleanText);

        // Voice Config
        const voices = synthRef.current.getVoices();
        const outputVoice = voices.find(v => v.name.includes('Google US')) || voices[0];
        if (outputVoice) utterance.voice = outputVoice;

        utterance.rate = voiceConfig.rate || 1.0;
        utterance.pitch = voiceConfig.pitch || 1.0;

        // CRITICAL: Safety Timeout
        // If TTS hangs (browser bug), we must force-finish so mic opens again.
        // Estimate duration: ~10 chars per second + 2s buffer
        const estimatedDuration = (cleanText.length / 10) * 1000 + 2000;
        const safetyTimer = setTimeout(() => {
            if (isSpeaking) {
                log("TTS Timeout detected - Forcing Mic restart");
                if (isSessionActive.current) {
                    setIsSpeaking(false);
                    startMic();
                }
            }
        }, estimatedDuration);

        utterance.onstart = () => {
            setIsSpeaking(true);
            setIsListening(false); // Ensure mic is off
            setStatus("Speaking...");
        };

        utterance.onend = () => {
            clearTimeout(safetyTimer);
            setIsSpeaking(false);
            log("Finished Speaking");

            // AUTOMATICALLY RE-OPEN MIC
            if (isSessionActive.current) {
                setStatus("Waiting for you...");
                // Short delay to avoid picking up echo
                setTimeout(() => startMic(), 1500);
            }
        };

        utterance.onerror = (e) => {
            clearTimeout(safetyTimer);
            log(`TTS Error: ${e.error}`);
            setIsSpeaking(false);
            // Try to recover
            if (isSessionActive.current) startMic();
        };

        try {
            synthRef.current.speak(utterance);
        } catch (e) {
            log("TTS Speak threw error");
            if (isSessionActive.current) startMic();
        }
    };

    const handleRecoveryAction = (action) => {
        setIsRecoveryActive(false);
        switch (action) {
            case 'retry':
                if (lastFailedAction?.type === 'mic') {
                    handleStartSession();
                } else if (lastFailedAction?.type === 'chat') {
                    handleUserInput(lastFailedAction.text);
                }
                break;
            case 'talk_no_ai':
                setAiReady(false); // Stay in fallback mode
                setStatus("Listener Mode Active");
                speak("I'm still here. Tell me what's on your mind.");
                break;
            case 'instant_calm':
                // For simplicity, we trigger the close and let App handle it, 
                // but usually we'd want to stay in voice.
                // However, the rule says "Opens Box Breathing or Grounding".
                onClose(); // Close voice and let app handle wellness
                break;
            case 'wellness':
                onClose();
                break;
            case 'back':
                onClose();
                break;
            default:
                break;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="voice-overlay">
            {/* TOP BAR */}
            <div className="voice-top-bar">
                <button className="voice-back-btn" onClick={onClose} aria-label="Go back">
                    <span className="back-icon">←</span>
                </button>
                <div className="voice-brand">AURA .AI</div>
                <div className="top-right-space"></div>
            </div>

            <div className="voice-content">
                {!hasStarted ? (
                    <div className="voice-ready-screen">
                        <div className="agent-ready-header">
                            <h1 className="agent-ready-title">AURA .AI Agent is Ready</h1>
                            <p className="agent-ready-subtitle">What would you like help with right now?</p>
                        </div>

                        <div className="mode-stack">
                            {Object.values(allModes).map(mode => (
                                <div
                                    key={mode.id}
                                    className={`mode-card ${activeMode?.id && activeMode.id !== mode.id ? 'fade-back' : ''}`}
                                    onClick={() => handleStartWithMode(mode)}
                                >
                                    <div className="mode-icon">{mode.icon}</div>
                                    <div className="mode-info">
                                        <h4 className="mode-title">{mode.title}</h4>
                                        <p className="mode-desc">{mode.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {!activeMode && (
                            <div className="voice-action-center" style={{ marginTop: '2rem' }}>
                                <button className="voice-primary-btn" onClick={handleStartSession}>
                                    Just start talking
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="voice-active-session">
                        {/* 1. Multimodal Core visualizer */}
                        <div className="multimodal-core">
                            <div className="visualizer-container">
                                <canvas ref={canvasRef} width="400" height="150" className="spectral-visualizer" />
                                <div className={`core-focal-point ${isSpeaking ? 'speaking' : ''} ${isListening ? 'listening' : ''}`}>
                                    <div className="inner-glow"></div>
                                </div>
                            </div>

                            {/* Multimodal Camera Side-feed */}
                            <div className="mini-face-feed">
                                <FaceScanLive
                                    isIntegrated={true}
                                    onFaceUpdate={(data) => setCurrentFaceData(data)}
                                />
                            </div>
                        </div>

                        {/* 2. Intelligence Dashboard (Real-time SER-Net metrics) */}
                        <div className="intelligence-readout">
                            <div className="mood-metric">
                                <span className="metric-label">Vocal SER-Net</span>
                                <span className="metric-value">{vocalMood.emotion}</span>
                                <div className="metric-bar">
                                    <div className="m-fill" style={{ width: `${(vocalMood.confidence * 100).toFixed(0)}%`, background: '#a855f7' }}></div>
                                </div>
                            </div>
                            <div className="mood-metric highlight">
                                <span className="metric-label">Unified Mood</span>
                                <span className="metric-value">{unifiedMood.emotion}</span>
                                <div className="metric-bar">
                                    <div className="m-fill" style={{ width: `${(unifiedMood.confidence * 100).toFixed(0)}%`, background: '#4ade80' }}></div>
                                </div>
                            </div>
                        </div>

                        {/* 3. TRANSCRIPT & REASONING */}
                        <div className="voice-status-container">
                            <div className="transcript-display">
                                {transcript && <p className="line-user">“{transcript}”</p>}
                                {lastAiResponse && <p className="line-ai">{lastAiResponse.substring(0, 180)}{lastAiResponse.length > 180 ? '...' : ''}</p>}

                                {lastAiResponse && debugLogs[0] && debugLogs[0].includes('[Agent Reasoning]') && (
                                    <div className="intelligent-reasoning">
                                        <span className="brain-icon">🧠</span>
                                        <p>{debugLogs[0].replace(/.*\[Agent Reasoning\]:/, '')}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Manual Trigger for Flaky Browsers */}
                        {!isListening && !isSpeaking && (
                            <button className="voice-primary-btn" onClick={startMic} style={{ marginTop: '-1rem', padding: '0.8rem 1.5rem', fontSize: '1rem' }}>
                                Tap to Speak
                            </button>
                        )}

                        <div className="voice-footer">
                            <button className="voice-stop-btn" onClick={stopEverything}>
                                End Session
                            </button>
                        </div>
                    </div>
                )}

                {/* DEBUG PANEL - Hidden but accessible if needed */}
                <div className="voice-debug-panel">
                    <div className="debug-header">
                        <span className={`debug-status-pill ${isListening ? 'active' : 'inactive'}`}>
                            MIC: {isListening ? 'ON' : 'OFF'}
                        </span>
                        <span className={`debug-status-pill ${aiReady ? 'active' : 'inactive'}`}>
                            AI: {aiReady ? 'READY' : 'OFFLINE'}
                        </span>
                    </div>
                    <div className="debug-logs">
                        {debugLogs.map((log, i) => (
                            <div key={i}>{log}</div>
                        ))}
                    </div>
                </div>

                {isRecoveryActive && (
                    <RecoveryMode
                        onAction={handleRecoveryAction}
                        lastActionLabel={lastFailedAction?.type === 'mic' ? "Try Connecting Again" : "Try Again"}
                    />
                )}
            </div>
        </div>
    );
};

export default VoiceMode;
