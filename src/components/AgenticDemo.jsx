import React, { useState, useRef } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";
import './agentic.css';

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

const AgenticDemo = ({ onClose }) => {
    // Input States
    const [inputText, setInputText] = useState("I'm fine, really. It's just been a long day.");
    const [faceState, setFaceState] = useState({ emotion: 'Sad', confidence: 0.85 });
    const [voiceState, setVoiceState] = useState({ tone: 'Shaky', pace: 'Slow', intensity: 'Low' });

    // Processing States
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);

    // Configuration options
    const emotions = ['Happy', 'Sad', 'Angry', 'Confused', 'Neutral', 'Excited'];
    const tones = ['Neutral', 'Shaky', 'Loud', 'Whisper', 'Monotone', 'Fast-Paced'];

    const runAnalysis = async () => {
        setIsAnalyzing(true);
        setAnalysisResult(null);

        const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash",
            systemInstruction: `You are the Central Emotional Reasoning Agent of AURA .AI. 
      Your task is to fuse multimodal inputs (Text, Face, Voice) to determine the user's TRUE emotional state.
      
      INPUTS:
      1. Text: What the user said.
      2. Face: Detected micro-expressions.
      3. Voice: Detected prosody/tone.

      LOGIC:
      - If signals align, confidence is high.
      - If signals CONTRADICT (e.g. text says "I'm fine" but voice is "shaky"), prioritize non-verbal cues (Face/Voice).
      - Look for "Masking" behavior.

      OUTPUT FORMAT (JSON ONLY):
      {
        "agents": {
          "facial": { "status": "Detected", "desc": "User appears [Expression]" },
          "vocal": { "status": "Detected", "desc": "Tone is [Tone]" },
          "text": { "status": "Analyzed", "desc": "Content suggests [Sentiment]" }
        },
        "reasoning": {
          "conflict_detected": boolean,
          "explanation": "concise explanation of how you resolved the inputs"
        },
        "final_emotion": { "label": "one of the 6 core emotions", "confidence": "0-100%" },
        "response": "An empathetic response addressed to the user based on the TRUE emotion."
      }`
        });

        const prompt = `
      User Text: "${inputText}"
      Facial Expression: ${faceState.emotion} (Confidence: ${faceState.confidence})
      Vocal Tone: ${voiceState.tone}, Pace: ${voiceState.pace}
    `;

        try {
            const result = await model.generateContent(prompt);
            const start = result.response.text().indexOf('{');
            const end = result.response.text().lastIndexOf('}') + 1;
            const jsonStr = result.response.text().substring(start, end);
            const data = JSON.parse(jsonStr);

            // Simulate "processing time" for the animation effect
            setTimeout(() => {
                setAnalysisResult(data);
                setIsAnalyzing(false);
            }, 1500);

        } catch (error) {
            console.error("Agent Error:", error);
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="agentic-dashboard-overlay">
            <div className="agentic-container">

                {/* Header */}
                <div className="agentic-header">
                    <div className="agentic-title-group">
                        <h2>AURA Logic</h2>
                        <span className="live-badge">● LIVE DEBUG</span>
                    </div>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="agentic-grid">

                    {/* LEFT: Inputs Simulation */}
                    <div className="inputs-column">
                        <h3>1. Simulate Inputs</h3>

                        <div className="input-card">
                            <label>User Says (Text)</label>
                            <textarea
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                rows={3}
                            />
                        </div>

                        <div className="input-card">
                            <label>Facial Expression (Agent 1)</label>
                            <div className="pill-selector">
                                {emotions.map(e => (
                                    <button
                                        key={e}
                                        className={faceState.emotion === e ? 'active' : ''}
                                        onClick={() => setFaceState({ ...faceState, emotion: e })}
                                    >
                                        {e}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="input-card">
                            <label>Vocal Tone (Agent 2)</label>
                            <div className="pill-selector">
                                {tones.map(t => (
                                    <button
                                        key={t}
                                        className={voiceState.tone === t ? 'active' : ''}
                                        onClick={() => setVoiceState({ ...voiceState, tone: t })}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            className={`analyze-btn ${isAnalyzing ? 'processing' : ''}`}
                            onClick={runAnalysis}
                            disabled={isAnalyzing}
                        >
                            {isAnalyzing ? 'Fusing Signals...' : 'Run Multimodal Analysis'}
                        </button>
                    </div>

                    {/* RIGHT: Agent Visualization */}
                    <div className="visualizer-column">
                        <h3>2. Agentic Reasoning Layers</h3>

                        <div className="agents-visualization">
                            {/* Agent Nodes */}
                            <div className={`agent-node facial ${isAnalyzing ? 'pulse' : ''}`}>
                                <span className="icon">👁️</span>
                                <span className="label">Facial Agent</span>
                                {analysisResult && <div className="mini-output">{analysisResult.agents.facial.desc}</div>}
                            </div>

                            <div className={`agent-node vocal ${isAnalyzing ? 'pulse' : ''}`}>
                                <span className="icon">🎙️</span>
                                <span className="label">Vocal Agent</span>
                                {analysisResult && <div className="mini-output">{analysisResult.agents.vocal.desc}</div>}
                            </div>

                            <div className={`agent-node text ${isAnalyzing ? 'pulse' : ''}`}>
                                <span className="icon">💬</span>
                                <span className="label">Semantic Agent</span>
                                {analysisResult && <div className="mini-output">{analysisResult.agents.text.desc}</div>}
                            </div>

                            {/* Central Fusion Hub */}
                            <div className="fusion-lines"></div>

                            <div className={`central-hub ${analysisResult ? 'active' : ''}`}>
                                <span className="icon">🧠</span>
                                <span className="label">Central Emotional Reasoning</span>
                            </div>
                        </div>

                        {/* Final Output Console */}
                        {analysisResult && (
                            <div className="output-console animate-in">
                                <div className="console-row">
                                    <span className="key">Conflict Detected:</span>
                                    <span className={`value ${analysisResult.reasoning.conflict_detected ? 'alert' : 'safe'}`}>
                                        {analysisResult.reasoning.conflict_detected ? 'YES' : 'NO'}
                                    </span>
                                </div>
                                <div className="console-row">
                                    <span className="key">Inferred Emotion:</span>
                                    <span className="value highlight">{analysisResult.final_emotion.label.toUpperCase()} ({analysisResult.final_emotion.confidence})</span>
                                </div>
                                <div className="console-block">
                                    <span className="key">Logic Trace:</span>
                                    <p>{analysisResult.reasoning.explanation}</p>
                                </div>
                                <div className="console-block response-preview">
                                    <span className="key">AURA .AI Response:</span>
                                    <p>"{analysisResult.response}"</p>
                                </div>
                            </div>
                        )}

                        {!analysisResult && !isAnalyzing && (
                            <div className="empty-state">
                                Run analysis to see how AURA .AI fuses conflicting inputs.
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default AgenticDemo;
