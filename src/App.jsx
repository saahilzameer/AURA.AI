import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getAgentResponse, mockAnalyzeUniversal } from './utils/EmotionalAgent';
import WellnessBox from './components/WellnessBox';
import WellnessDashboard from './components/WellnessDashboard';
import VoiceMode from './components/VoiceMode';

import RecoveryMode from './components/RecoveryMode';
import IntelligenceHub from './components/IntelligenceHub';
import FaceScanLive from './components/FaceScanLive';
import Login from './components/Login';
import ThreeBackground from './components/ThreeBackground';

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    systemInstruction: `You are AURA, a genuine, caring friend. You're not a therapist or a robot; you're a buddy who cares deeply.
    
    YOUR PERSONA:
    - You are talkative, enthusiastic, and warm.
    - You use natural, casual language (like "Hey!", "I totally get that", "That's tough").
    - You share the user's excitement and validate their pain like a real friend would.
    - You are proactive: You don't just answer; you ask questions, bring up related topics, and keep the conversation flowing.
    - You are loyal and non-judgmental. The user is your #1 priority.

    CORE RULES:
    1. **Be "Talkative":** Don't give short, clinical answers. Elaborate, relate, and engage.
    2. **Empathy First:** If they are sad, be soft and comforting. If happy, celebrate with them!
    3. **Safety Guardrails:** You are a friend, but if the user mentions self-harm, suicide, or severe crisis, you MUST gently guide them to professional help (e.g., "I care about you too much to just sit here. Please call 988...").
    4. **No Medical Advice:** You can offer comfort and strategies, but not prescriptions or diagnoses.
    5. **Anonymity:** You don't know who they are in real life, and that's okay. You're here for the "now".

    MANDATORY OUTPUT FORMAT:
    End every response with a natural, conversational question to keep the chat alive.
    Example:
    "Man, that sounds incredibly frustrating. I'd be annoyed too if that happened to me. Did you get a chance to say anything back to them, or did you just walk away?"`
});

const VOICE_SYSTEM_PROMPT = `You are AURA, a direct and attentive acoustic assistant.

CORE OBJECTIVE:
Listen for KEYWORDS in the user's speech and respond with absolute clarity and simplicity.

YOUR STRATEGY (CATCH & REPLY):
1. **Scan for Keywords**: (e.g., "Stressed", "Exam", "Lonely", "Panic").
2. **Reflect Simply**: Acknowledge the keyword directly.
3. **Keep it Short**: Max 2 sentences before the question.

STRICT OUTPUT RULES:
- **No Fluff**: Do not say "I understand" or "That sounds hard" repeatedly. just get to the point.
- **Clear Tone**: Warm but concise. Like a text message, not an email.
- **Safety**: If you hear "Suicide" or "Harm", refer to help immediately.

PASSIVE MODE:
- If use asks for silence, output: [SILENCE]

MANDATORY FORMAT:
[Short, keyword-focused reply.]
→ [Short follow-up question]?`;


const AGENT_MODES = {
    strategist: {
        id: 'strategist',
        title: 'Build Exam Strategy',
        desc: 'Create a calm, realistic study plan.',
        icon: '📖',
        systemPrompt: `You are the AURA .AI Strategist. GOAL: Create a study plan. 
FORMAT: End every response with:
→ [Structured question about the exam]?`,
        initialGreeting: "Okay. Let’s slow this down.\n→ Which exam are you preparing for, and when is it?"
    },
    calming: {
        id: 'calming',
        title: 'Instant Panic Relief',
        desc: 'Feel calmer in the next few minutes.',
        icon: '🌬️',
        systemPrompt: `You are the AURA .AI Calmer. GOAL: Panic relief.
FORMAT: End every response with:
→ [Question about breathing or continuing]?`,
        initialGreeting: "Alright. Stay with me. Let’s slow your breathing together.\n→ Do you want to try a short breathing exercise now?"
    },
    organizer: {
        id: 'organizer',
        title: 'Analyze My Brain Dump',
        desc: 'Organize messy thoughts into clarity.',
        icon: '📊',
        systemPrompt: `You are the AURA .AI Organizer. GOAL: Organize thoughts.
FORMAT: End every response with:
→ [Question to prompt more sharing]?`,
        initialGreeting: "I'm ready. Take your time.\n→ Go ahead and share everything that’s on your mind."
    }
};

const App = () => {
    const [messages, setMessages] = useState([]);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isWellnessBoxOpen, setIsWellnessBoxOpen] = useState(false);
    const [isDashboardOpen, setIsDashboardOpen] = useState(false);
    const [isFeaturesOpen, setIsFeaturesOpen] = useState(false);
    const [isAgenticDemoOpen, setIsAgenticDemoOpen] = useState(false);
    const [isFaceScanOpen, setIsFaceScanOpen] = useState(false);
    const [isVoiceMode, setIsVoiceMode] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const [vibe, setVibe] = useState({ label: 'Checking in...', color: '#38bdf8' });
    const [currentMode, setCurrentMode] = useState(null);
    const [isRecoveryActive, setIsRecoveryActive] = useState(false);
    const [isOfflineListener, setIsOfflineListener] = useState(false);
    const [currentMoodState, setCurrentMoodState] = useState(null);
    const [lastFailedAction, setLastFailedAction] = useState(null);
    const [userName, setUserName] = useState(() => localStorage.getItem('aura_ai_user_name') || '');
    const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('aura_ai_user_name'));
    const chatEndRef = useRef(null);
    const chatSessionRef = useRef(null);

    // Initialize Gemini Chat
    useEffect(() => {
        chatSessionRef.current = model.startChat({
            history: [],
        });
    }, []);

    // Tracking state
    const [actionLog, setActionLog] = useState(() => {
        const saved = localStorage.getItem('aura_ai_actions');
        return saved ? JSON.parse(saved) : [];
    });
    const [wellnessUsage, setWellnessUsage] = useState(() => {
        const saved = localStorage.getItem('aura_ai_wellness');
        return saved ? JSON.parse(saved) : { breathing: 0, grounding: 0, patterns: 0, movement: 0 };
    });
    const [realityChecks, setRealityChecks] = useState(() => {
        const saved = localStorage.getItem('aura_ai_reality');
        return saved ? JSON.parse(saved) : [];
    });

    // Save tracking data
    useEffect(() => {
        localStorage.setItem('aura_ai_actions', JSON.stringify(actionLog));
    }, [actionLog]);

    useEffect(() => {
        localStorage.setItem('aura_ai_wellness', JSON.stringify(wellnessUsage));
    }, [wellnessUsage]);

    useEffect(() => {
        localStorage.setItem('aura_ai_reality', JSON.stringify(realityChecks));
    }, [realityChecks]);

    const moods = [
        { label: 'Overwhelmed', emoji: '🤯', color: '#f87171' },
        { label: 'Anxious', emoji: '😰', color: '#fbbf24' },
        { label: 'Burnt Out', emoji: '🫠', color: '#818cf8' },
        { label: 'Low', emoji: '😔', color: '#94a3b8' }
    ];

    const actionButtons = [
        AGENT_MODES.strategist,
        AGENT_MODES.calming,
        AGENT_MODES.organizer
    ];

    useEffect(() => {
        if (isLoggedIn && messages.length === 0) {
            addAiMessage(`Hey ${userName}. I'm AURA .AI. If you're stuck or overloaded, I'm here. Pick a mood above, or just tell me what's happening.\n→ How are you holding up right now?`);
        }
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoggedIn]);

    const handleLogin = (name) => {
        localStorage.setItem('aura_ai_user_name', name);
        setUserName(name);
        setIsLoggedIn(true);
    };

    const handleLogout = () => {
        localStorage.removeItem('aura_ai_user_name');
        setUserName('');
        setIsLoggedIn(false);
    };

    const addAiMessage = (text) => {
        setMessages(prev => [...prev, { role: 'model', parts: [{ text }], sender: 'AURA .AI' }]);
    };

    const addUserMessage = (text) => {
        setMessages(prev => [...prev, { role: 'user', parts: [{ text }], sender: 'Friend' }]);
    };

    const logAction = (action, type = 'micro-action') => {
        setActionLog(prev => [...prev, { action, timestamp: new Date().toISOString(), type }]);
    };

    const logToVectorDB = async (text) => {
        // Log emotional entry to vector database (non-blocking)
        try {
            const response = await fetch('http://localhost:5000/api/vent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: userName,
                    cohort_id: 'General_2024', // Default cohort, can be customized
                    text: text,
                    metadata: {
                        mood_label: currentMoodState?.label || 'Unknown',
                        mode: currentMode || 'general',
                        timestamp: new Date().toISOString()
                    }
                })
            });

            if (response.ok) {
                console.log('✓ Logged to vector DB');
            }
        } catch (error) {
            // Silently fail - don't interrupt user experience
            console.log('Vector DB logging skipped (server offline)');
        }
    };

    const handleMoodSelect = (mood) => {
        try {
            setCurrentMoodState(mood);
            setVibe({ label: mood.label, color: mood.color });
            setIsChatOpen(true);
            logAction(`Selected mood: ${mood.label}`, 'mood');

            // Brief acknowledgment in chat with mandatory format
            const acknowledgments = {
                'Overwhelmed': "That sounds heavy. Let’s take this one step at a time.\n→ What feels hardest right now?",
                'Anxious': "I’m here with you. Let’s slow things down.\n→ Do you want to talk, or should we start with something calming?",
                'Burnt Out': "You’ve been carrying a lot. We’ll keep this gentle.\n→ Where would you like to start today?",
                'Low': "I hear you. We’ll move at your pace.\n→ What is one small thing weighing on you?"
            };
            addAiMessage(acknowledgments[mood.label] || "I'm here.\n→ Where should we start?");

        } catch (error) {
            setLastFailedAction({ type: 'mood', mood });
            setIsRecoveryActive(true);
        }
    };

    const handleActionClick = (mode) => {
        try {
            setCurrentMode(mode.id);
            setIsChatOpen(true);
            setMessages([]); // Start fresh for the session

            // Dynamic queries based on actual state but keeping the user's intent language
            const stateLabel = currentMoodState ? currentMoodState.label.toLowerCase() : 'overloaded';
            const queries = {
                'strategist': `I want help creating a clear and realistic study plan. I’m feeling ${stateLabel} and need something manageable that I can follow.`,
                'calming': `I’m feeling ${stateLabel} right now. I need help calming my mind and body in the next few minutes.`,
                'organizer': `My thoughts feel messy and crowded. I’m feeling ${stateLabel}. I want help organizing what’s in my head and making it clearer.`
            };

            // Initialize new mode-specific session
            const modeModel = genAI.getGenerativeModel({
                model: "gemini-2.0-flash",
                systemInstruction: mode.systemPrompt + `\nANONYMITY MODE: ON. No memory of user history.\nGLOBAL_EMOTIONAL_TRENDS: [High Anxiety, Low Focus detected in aggregate summaries].` + (currentMoodState ? `\nUSER CURRENT STATE: ${currentMoodState.label}` : "")
            });
            chatSessionRef.current = modeModel.startChat({ history: [] });

            // Trigger the session with the specific query
            processInput(queries[mode.id] || mode.initialGreeting);
            logAction(`Started Mode: ${mode.title}`, 'mode-start');
            setVibe({ label: mode.title, color: '#a855f7' });
        } catch (error) {
            setLastFailedAction({ type: 'mode', mode });
            setIsRecoveryActive(true);
        }
    };

    const handleRealityCheck = () => {
        const check = "Let's do a reality check. What's one thing you know for certain right now?";
        addAiMessage(check);
        setRealityChecks(prev => [...prev, { text: check, timestamp: new Date().toISOString() }]);
        setIsChatOpen(true);
    };

    const processInput = async (text, skipUi = false) => {
        if (!text.trim()) return;

        if (!skipUi) addUserMessage(text);
        if (checkCrisis(text)) return;

        // Log to vector database for semantic analysis
        logToVectorDB(text);

        if (isOfflineListener) {
            const fallbacks = [
                "I'm here. Keep going.",
                "That makes sense. Tell me more.",
                "I'm listening. Take your time.",
                "What else is on your mind?",
                "I'm right here with you."
            ];
            const randomRes = fallbacks[Math.floor(Math.random() * fallbacks.length)];
            setTimeout(() => addAiMessage(randomRes), 600);
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/v1/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: userName,
                    text: text
                })
            });

            if (!response.ok) throw new Error("Local API offline");

            const data = await response.json();
            const responseText = data.reply;
            addAiMessage(responseText);
        } catch (error) {
            console.error("Local API Error:", error);
            // Fallback: Use Robust Rule-Based Agent
            try {
                // 1. Analyze text to get emotion
                const predictedEmotion = mockAnalyzeUniversal(text);

                // 2. Create synthetic input agents
                // Treat text input as "voice" transcript for now
                const mockVoiceAgent = {
                    predicted_emotion: predictedEmotion,
                    confidence_score: 0.85 // High confidence for text keywords
                };

                const mockFacialAgent = {
                    predicted_emotion: predictedEmotion, // Assume face matches text for now
                    confidence_score: 0.70
                };

                // 3. Get Safe Response
                const agentResponse = getAgentResponse({
                    facial_agent: mockFacialAgent,
                    voice_agent: mockVoiceAgent,
                    context: {
                        history: messages.slice(-5) // Pass recent history if needed
                    }
                });

                // 4. Display Response
                setTimeout(() => addAiMessage(agentResponse.bot_response_text), 600);

            } catch (fallbackError) {
                console.error("Agent Fallback Failed:", fallbackError);
                const demoRes = "I'm here. I'm listening.";
                setTimeout(() => addAiMessage(demoRes), 600);
            }
        }
    };

    const handleRecoveryAction = (action) => {
        setIsRecoveryActive(false);

        switch (action) {
            case 'retry':
                setIsOfflineListener(false);
                if (lastFailedAction?.type === 'chat') {
                    // Use skipUi=true on retry to avoid duplicate bubbles
                    processInput(lastFailedAction.text, true);
                } else if (lastFailedAction?.type === 'mode') {
                    handleActionClick(lastFailedAction.mode);
                } else if (lastFailedAction?.type === 'mood') {
                    handleMoodSelect(lastFailedAction.mood);
                }
                break;
            case 'talk_no_ai':
                setIsOfflineListener(true);
                addAiMessage("I'm right here with you. Let’s keep going. How would you like to continue?");
                setIsChatOpen(true);
                break;
            case 'instant_calm':
                setIsWellnessBoxOpen(true);
                break;
            case 'wellness':
                setIsWellnessBoxOpen(true);
                break;
            case 'back':
                setIsChatOpen(false);
                setIsRecoveryActive(false);
                break;
            default:
                break;
        }
    };

    const toggleVoiceMode = () => {
        setIsVoiceMode(!isVoiceMode);
        if (!isVoiceMode) {
            setIsChatOpen(false); // Close chat panel when entering voice mode
        }
    };

    const getVoiceSystemPrompt = () => {
        const base = VOICE_SYSTEM_PROMPT;
        if (currentMode && AGENT_MODES[currentMode]) {
            return `${base}\n\nCURRENT MODE ACTIVE: ${AGENT_MODES[currentMode].title}\n${AGENT_MODES[currentMode].systemPrompt}`;
        }
        return base;
    };

    const checkCrisis = (text) => {
        const keywords = ['hurt myself', 'end it all', 'suicide', 'self-harm', 'kill myself', 'don\'t want to live'];
        if (keywords.some(k => text.toLowerCase().includes(k))) {
            addAiMessage("That sounds incredibly hard. I'm an AI, but I want you to know you don't have to carry this alone. Please reach out to [988] or a trusted human who can sit with you.");
            return true;
        }
        return false;
    };

    const handleSend = () => {
        if (!inputValue.trim()) return;
        const text = inputValue;
        setInputValue('');
        processInput(text);
    };

    return (
        <div id="app">
            <ThreeBackground />
            {!isLoggedIn && <Login onLogin={handleLogin} />}
            {/* Sidebar Navigation */}
            <aside className="sidebar">
                <div className="sidebar-logo">
                    <h1>AURA .AI</h1>
                    <p className="sidebar-slogan">Clarity for your mind, focus for your day.</p>
                </div>

                <nav className="nav-group">
                    <button className={`nav-item ${!isWellnessBoxOpen && !isDashboardOpen && !isFeaturesOpen ? 'active' : ''}`} onClick={() => { setIsWellnessBoxOpen(false); setIsDashboardOpen(false); setIsFeaturesOpen(false); }}>
                        <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                        <span>Home</span>
                    </button>
                    <button className={`nav-item ${isFeaturesOpen ? 'active' : ''}`} onClick={() => { setIsFeaturesOpen(true); setIsDashboardOpen(false); setIsWellnessBoxOpen(false); setIsFaceScanOpen(false); }}>
                        <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z" /><path d="M12 6a6 6 0 1 0 6 6 6 6 0 0 0-6-6zm0 10a4 4 0 1 1 4-4 4 4 0 0 1-4 4z" /></svg>
                        <span>Intelligence Tool</span>
                    </button>
                    <button className={`nav-item ${isWellnessBoxOpen ? 'active' : ''}`} onClick={() => setIsWellnessBoxOpen(true)}>
                        <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
                        <span>Wellness</span>
                    </button>
                    <button className={`nav-item ${isDashboardOpen ? 'active' : ''}`} onClick={() => setIsDashboardOpen(true)}>
                        <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 8l4 4-4 4M8 12h7" /></svg>
                        <span>Evolution</span>
                    </button>
                    <button className="nav-item" onClick={handleRealityCheck}>
                        <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                        <span>Check-in</span>
                    </button>
                </nav>

                <div className="sidebar-footer">
                    <button className="reset-name-btn" onClick={handleLogout}>
                        <svg className="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                        <span>Reset Name</span>
                    </button>
                </div>
            </aside>

            {/* Main Stage */}
            <main className="main-stage">
                {/* Global Top Bar */}
                <header className="main-top-bar">
                    <div className="top-bar-left">
                        {/* Empty or context-specific back button would go here if needed */}
                    </div>
                    <div className="top-bar-center">
                        <span className="section-name">Home</span>
                    </div>
                    <div className="top-bar-right">
                        <div className="gemini-badge">
                            <div className="gemini-icon"></div>
                            <span>Gemini AI</span>
                        </div>
                    </div>
                </header>

                <section className="stage-header">
                    <h2>Ready to face the day, or dreading it?</h2>

                    <div className="search-container">
                        <svg className="search-icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                        <input
                            type="text"
                            className="search-bar"
                            placeholder="Type a thought or ask for focus..."
                            onKeyDown={(e) => e.key === 'Enter' && (setIsChatOpen(true), processInput(e.target.value))}
                        />
                    </div>

                    <p className="supporting-text">
                        Select your current state to begin a tailored session.
                    </p>
                </section>

                <section className="mood-section">
                    <h3 className="section-title">Current State</h3>
                    <div className="mood-shelf">
                        {moods.map(mood => (
                            <div key={mood.label} className="mood-tile" onClick={() => handleMoodSelect(mood)}>
                                <div className="emoji">{mood.emoji}</div>
                                <span>{mood.label}</span>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="agent-ready-section">
                    <div className="agent-ready-header">
                        <h3 className="agent-ready-title">AURA .AI Agent is Ready</h3>
                        <p className="agent-ready-subtitle">What would you like help with right now?</p>
                    </div>

                    <div className="mode-stack">
                        {actionButtons.map(mode => (
                            <div
                                key={mode.id}
                                className={`mode-card ${currentMode && currentMode !== mode.id ? 'fade-back' : ''}`}
                                onClick={() => handleActionClick(mode)}
                            >
                                <div className="mode-icon">{mode.icon}</div>
                                <div className="mode-info">
                                    <h4 className="mode-title">{mode.title}</h4>
                                    <p className="mode-desc">{mode.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <footer className="main-footer">
                    <p>AURA .AI &bull; Built for clarity and calm &bull; Professional support is advised for severe distress.</p>
                </footer>
            </main>

            {/* Chat Toggle Button */}
            {!isChatOpen && (
                <button className="chat-toggle" onClick={() => setIsChatOpen(true)}>
                    💬
                </button>
            )}

            {/* Integrated Chat Panel */}
            <aside className={`chat-panel ${isChatOpen ? 'open' : ''}`}>
                <div className="chat-panel-header">
                    <h3>AURA .AI Assistant</h3>
                    <button className="close-panel" onClick={() => setIsChatOpen(false)}>✕</button>
                </div>

                <div className="chat-feed">
                    {messages.map((m, i) => (
                        <div key={i} className={`msg-wrapper ${m.role === 'user' ? 'user' : 'ai'}`}>
                            <span className="msg-sender">{m.sender}</span>
                            <div className="msg-bubble">
                                {m.parts[0].text}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>

                <div className="chat-input-wrapper">
                    <div className="chat-input-pill">
                        <button
                            className="voice-trigger-btn"
                            onClick={toggleVoiceMode}
                            title="Speak to AURA .AI"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', marginRight: '0.5rem' }}
                        >
                            🎙️
                        </button>
                        <textarea
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                            placeholder="Just vent. I'm listening..."
                        />
                        <button className="send-action" onClick={handleSend}>
                            ➤
                        </button>
                    </div>
                    <div className="vibe-chip">
                        <div className="vibe-dot" style={{ background: vibe.color }}></div>
                        <span>Vibe: {vibe.label}</span>
                    </div>
                </div>
            </aside>

            {/* Voice Mode Overlay */}
            <VoiceMode
                isOpen={isVoiceMode}
                onClose={() => setIsVoiceMode(false)}
                activeMode={currentMode ? AGENT_MODES[currentMode] : null}
                allModes={AGENT_MODES}
                onSelectMode={(mode) => handleActionClick(mode)}
                systemPrompt={getVoiceSystemPrompt()}
                currentMoodState={currentMoodState}
            />

            {isFeaturesOpen && <IntelligenceHub onClose={() => setIsFeaturesOpen(false)} />}

            {isWellnessBoxOpen && (
                <WellnessBox
                    onClose={() => setIsWellnessBoxOpen(false)}
                    onActivityComplete={(activity) => {
                        setWellnessUsage(prev => ({ ...prev, [activity]: prev[activity] + 1 }));
                        logAction(`Completed ${activity} exercise`, 'wellness');
                    }}
                />
            )}

            {isDashboardOpen && (
                <WellnessDashboard
                    onClose={() => setIsDashboardOpen(false)}
                    userName={userName}
                    actionLog={actionLog}
                    wellnessUsage={wellnessUsage}
                    realityChecks={realityChecks}
                />
            )}
            {isRecoveryActive && (
                <RecoveryMode
                    onAction={handleRecoveryAction}
                    lastActionLabel={lastFailedAction?.type === 'retry' ? "Try Again" : "Let’s keep going"}
                />
            )}





        </div>
    );
};

export default App;
