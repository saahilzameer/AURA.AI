import React, { useMemo } from 'react';
import VectorDBInsights from './VectorDBInsights';

const WellnessDashboard = ({ onClose, userName, actionLog, wellnessUsage, realityChecks }) => {
    // Calculate Evolution Score (0-100)
    const evolutionStats = useMemo(() => {
        const totalActions = actionLog.length;
        const totalWellness = Object.values(wellnessUsage).reduce((a, b) => a + b, 0);
        const totalReality = realityChecks.length;

        // Progress weightings
        const rawScore = (totalActions * 5) + (totalWellness * 15) + (totalReality * 10);
        const cappedScore = Math.min(rawScore, 100);

        // Circular progress calculations
        const radius = 90;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (cappedScore / 100) * circumference;

        return {
            score: cappedScore,
            offset,
            circumference,
            totalWellness
        };
    }, [actionLog, wellnessUsage, realityChecks]);

    const exportEvolutionHistory = () => {
        const data = {
            userName: userName || 'AURA User',
            exportDate: new Date().toISOString(),
            evolutionScore: evolutionStats.score,
            summary: {
                totalWellnessRituals: evolutionStats.totalWellness,
                totalMoodLogEntries: actionLog.filter(a => a.type === 'mood').length,
                totalRealityChecks: realityChecks.length
            },
            wellnessUsage,
            actionLog,
            realityChecks
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `aura_evolution_history_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const recentActions = actionLog.slice(-10).reverse();

    return (
        <div className="wellness-overlay" onClick={onClose}>
            <div className="dashboard-modal" onClick={(e) => e.stopPropagation()}>
                {/* Standardized Top Bar */}
                <div className="voice-top-bar">
                    <button className="voice-back-btn" onClick={onClose}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                    </button>
                    <div className="voice-brand">EVOLUTION</div>
                    <div className="top-right-space"></div>
                </div>

                <div className="dashboard-scroll">
                    {/* Evolution Round Hero */}
                    <section className="evolution-hero">
                        <div className="wellness-orbit-container">
                            <svg className="wellness-orbit-svg" width="200" height="200" viewBox="0 0 200 200">
                                <circle className="orbit-bg" cx="100" cy="100" r="90" />
                                <circle
                                    className="orbit-progress"
                                    cx="100"
                                    cy="100"
                                    r="90"
                                    strokeDasharray={evolutionStats.circumference}
                                    strokeDashoffset={evolutionStats.offset}
                                />
                            </svg>
                            <div className="orbit-content">
                                <span className="evolution-score">{evolutionStats.score}</span>
                                <span className="evolution-label">Exp</span>
                            </div>
                        </div>
                        <div className="hero-text">
                            <h2 className="agent-ready-title">Your Evolution</h2>
                            <p className="agent-ready-subtitle">Tracking your journey back to clarity.</p>
                        </div>
                    </section>

                    {/* Wellness Stats */}
                    <section className="wellness-stats">
                        <div className="stat-item">
                            <div className="stat-label">Rituals</div>
                            <div className="stat-value">{evolutionStats.totalWellness}</div>
                        </div>
                        <div className="stat-item">
                            <div className="stat-label">Moods</div>
                            <div className="stat-value">{actionLog.filter(a => a.type === 'mood').length}</div>
                        </div>
                        <div className="stat-item">
                            <div className="stat-label">Grounding</div>
                            <div className="stat-value">{realityChecks.length}</div>
                        </div>
                    </section>

                    {/* Evolution Export Button */}
                    <button className="export-evolution-btn" onClick={exportEvolutionHistory}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        <span>Export Evolution History</span>
                    </button>

                    {/* Action Timeline */}
                    <section className="dashboard-section">
                        <h3 className="section-title">Momentum Stream</h3>
                        {recentActions.length === 0 ? (
                            <div className="empty-state">No moments logged today. Take your first step.</div>
                        ) : (
                            <div className="action-timeline">
                                {recentActions.map((item, i) => (
                                    <div key={i} className="action-item" style={{ animationDelay: `${i * 0.1}s` }}>
                                        <div className="action-icon-circle">
                                            {item.type === 'wellness' ? '✦' : item.type === 'mood' ? '❤' : '→'}
                                        </div>
                                        <div className="action-details">
                                            <div className="action-text">{item.action}</div>
                                            <div className="action-time">{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Vector DB Community Insights */}
                    <section className="dashboard-section">
                        <VectorDBInsights />
                    </section>
                </div>
            </div>
        </div>
    );
};

export default WellnessDashboard;

