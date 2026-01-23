import React from 'react';
import FaceScanLive from './FaceScanLive';
import './IntelligenceHub.css';

const IntelligenceHub = ({ onClose }) => {
    return (
        <div className="intelligence-hub-overlay">
            <div className="intelligence-hub-container">

                {/* Header with Close */}
                <div className="hub-header">
                    <div className="hub-brand">
                        <span className="hub-icon">🧠</span>
                        <h2>Emotional Intelligence Dashboard</h2>
                    </div>
                    <button className="hub-close" onClick={onClose}>✕</button>
                </div>

                <div className="hub-content-wrapper">

                    {/* LEFT SIDE: Live Inference Agent (Face Scan) */}
                    <div className="hub-left-panel">
                        <div className="panel-label">LIVE INFERENCE AGENT</div>
                        <div className="live-scan-integrated">
                            <FaceScanLive isIntegrated={true} />
                        </div>
                    </div>

                    {/* RIGHT SIDE: Intelligence Breakdown */}
                    <div className="hub-right-panel">
                        <div className="panel-label">SYSTEM ARCHITECTURE & FUSION LOGIC</div>

                        <div className="intelligence-details">
                            <section className="hub-section">
                                <h3>🎙️ Real-time Vocal Mood Intelligence</h3>
                                <p>
                                    AURA AI reconstructs your true emotional state with the state-of-the-art SER-Net engine,
                                    fusing facial micro-expressions, vocal prosody, and semantic context using a multi-agent framework.
                                </p>
                            </section>

                            <section className="hub-section">
                                <h4 className="sub-title">Multi-Agent Nodes</h4>
                                <div className="hub-nodes-grid">
                                    <div className="node-item">
                                        <span className="node-icon">👁️</span>
                                        <div>
                                            <strong>Visual Agent</strong>
                                            <p>Analyzes 68 facial landmarks for micro-expressions.</p>
                                        </div>
                                    </div>
                                    <div className="node-item">
                                        <span className="node-icon">🎙️</span>
                                        <div>
                                            <strong>Acoustic Agent</strong>
                                            <p>Tracks pitch, tone, and prosody shifts.</p>
                                        </div>
                                    </div>
                                    <div className="node-item">
                                        <span className="node-icon">🧠</span>
                                        <div>
                                            <strong>Fusion Hub</strong>
                                            <p>Resolves conflicts between signals via weighted consensus.</p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section className="hub-section">
                                <h4 className="sub-title">Explainability Glass Box</h4>
                                <div className="glass-box-card">
                                    <p>
                                        The system doesn't just "guess". It provides a reasoning log for every state change,
                                        linking physical cues (e.g., "Mouth Curvature + Tone Pitch") to inferred emotions.
                                    </p>
                                </div>
                            </section>

                            <section className="hub-section">
                                <h4 className="sub-title">Active Classifiers</h4>
                                <div className="hub-emotions-badges">
                                    <span>Happy</span>
                                    <span>Sad</span>
                                    <span>Angry</span>
                                    <span>Confused</span>
                                    <span>Neutral</span>
                                    <span>Excited</span>
                                </div>
                            </section>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IntelligenceHub;
