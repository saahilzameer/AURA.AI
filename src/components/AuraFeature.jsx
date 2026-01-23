import React from 'react';
import './AuraFeature.css';

const AuraFeature = ({ onOpenDemo }) => {
    return (
        <div className="aura-feature-container">
            <div className="aura-feature-content">

                {/* HERO SECTION */}
                <section className="feature-hero">
                    <h1>Agentic Multimodal<br />Emotion Intelligence</h1>
                    <p>
                        Beyond text. Beyond commands. AURA AI reconstructs your true emotional state
                        by fusing facial micro-expressions, vocal prosody, and semantic context—just like a human.
                    </p>
                    <button className="hero-cta-btn" onClick={onOpenDemo} style={{ marginTop: '2rem' }}>
                        <span>▶</span> Try Live Multimodal Demo
                    </button>
                </section>

                {/* AGENTS BREAKDOWN */}
                <section className="agents-section">
                    <h2 className="section-title">The Multi-Agent Architecture</h2>
                    <div className="agents-grid">
                        <div className="agent-card">
                            <div className="agent-icon">👁️</div>
                            <h3>Facial Analysis Agent</h3>
                            <p>
                                Detects subtle micro-expressions and visual emotional cues.
                                It identifies signals like sadness, excitement, or confusion even
                                when words say otherwise.
                            </p>
                        </div>
                        <div className="agent-card">
                            <div className="agent-icon">🎙️</div>
                            <h3>Vocal Analysis Agent</h3>
                            <p>
                                Interprets the "music" of your voice—tone, pitch, pace, and pauses.
                                It flags inconsistencies between what you say and how you sound.
                            </p>
                        </div>
                        <div className="agent-card">
                            <div className="agent-icon">🧠</div>
                            <h3>Central Reasoning Agent</h3>
                            <p>
                                The fusion hub. It resolves conflicts between face, voice, and text
                                using confidence weighting to reconstruct a holistic understanding
                                of your state.
                            </p>
                        </div>
                    </div>
                </section>

                {/* FUSION LOGIC */}
                <section className="fusion-section">
                    <h2 className="section-title">How It Works: Intelligent Fusion</h2>
                    <div className="fusion-content">
                        <div className="fusion-text">
                            <h3>Resolving Emotional Conflict</h3>
                            <p>Human emotions are messy. You might smile while stressed or speak calmly while angry. AURA AI manages this complexity by:</p>
                            <ul>
                                <li><strong>Weighted Fusion:</strong> Prioritizing biological signals (voice/face) when they contradict text.</li>
                                <li><strong>Context Awareness:</strong> Using conversation history to validate sudden emotional shifts.</li>
                                <li><strong>Uncertainty Management:</strong> Explicitly handling ambiguous signals rather than guessing blindly.</li>
                            </ul>
                        </div>
                        <div className="fusion-visual">
                            <div className="visual-circle">
                                <div className="visual-inner"></div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* EMOTION CLASSIFICATION */}
                <section className="emotions-section">
                    <h2 className="section-title">Core Emotion Classification</h2>
                    <p style={{ color: '#94a3b8' }}>The system maps complex signals into six actionable states:</p>
                    <div className="emotions-grid">
                        <div className="emotion-badge">Happy</div>
                        <div className="emotion-badge">Sad</div>
                        <div className="emotion-badge">Angry</div>
                        <div className="emotion-badge">Confused</div>
                        <div className="emotion-badge">Neutral</div>
                        <div className="emotion-badge">Excited</div>
                    </div>
                </section>

                {/* EXPLAINABILITY & RESPONSE */}
                <section className="trust-section">
                    <div className="trust-card">
                        <h3>Explainable Intelligence</h3>
                        <p>
                            Trust requires transparency. AURA AI effectively operates in a "Glass Box",
                            capable of explaining exactly which cues—a shaky voice, a furrowed brow—led
                            to its emotional inference. It creates a shared understanding, not a black-box guess.
                        </p>
                    </div>
                    <div className="trust-card">
                        <h3>Adaptive Response Generation</h3>
                        <p>
                            Empathy isn't a script. Based on the inferred state, AURA AI dynamically
                            adapts its language model's tone, pacing, and vocabulary. It knows when
                            to be concise and directive, and when to be warm and patient.
                        </p>
                    </div>
                </section>

                {/* CLOSING IMPACT */}
                <section className="feature-footer">
                    <h2>The End of "Robot Mode"</h2>
                    <p>
                        With Agentic Multimodal Intelligence, AURA AI evolves from a text processor
                        into a true digital companion—one that listens, sees, and understands.
                    </p>
                </section>

            </div>
        </div>
    );
};

export default AuraFeature;
