/**
 * Central Emotional Intelligence Orchestrator (CEIO)
 * 
 * IDENTITY & ROLE:
 * Synthesizes conflicting sensory data (Facial, Vocal, Text) to determine 
 * "True Emotional State" using the 55/38/7 Mehrabian Rule.
 * 
 * CORE EMOTIONS: [Happy, Sad, Angry, Confused, Neutral, Excited]
 */

const SYSTEM_CONFIG = {
    fusion_weights: {
        face: 0.55,   // Agent-V
        voice: 0.38,  // Agent-A
        text: 0.07    // Literal Words
    },
    thresholds: {
        leakage_intensity: 0.75, // If voice intensity > 0.75, it's a "Leakage"
        masking_confidence: 0.60  // Min confidence to claim masking
    }
};

const EMOTION_PACKS = {
    "Happy": {
        tone: "warm, uplifting",
        responses: [
            "Your energy is contagious! What sparked this?",
            "That’s really nice to hear. I’m glad things are going well.",
            "I can see the joy in your face, and it's great to see."
        ],
        voiceConfig: { pitch: 1.1, rate: 1.05 }
    },
    "Sad": {
        tone: "soft, slower, lower-pitch",
        responses: [
            "I can hear a bit of sadness in your voice. I'm here for you—how can I help?",
            "You seem a bit down. Let's take a breath—how can I make this easier?",
            "It looks like you're carrying a lot right now. I'm listening."
        ],
        voiceConfig: { pitch: 0.85, rate: 0.85 } // Slow & Low
    },
    "Angry": {
        tone: "calm, steady, de-escalating",
        responses: [
            "I can hear the frustration in your voice. Let's take a breath.",
            "I can tell this is really bothering you. I'm listening.",
            "It makes sense that you'd feel this way. Let's slow down."
        ],
        voiceConfig: { pitch: 0.9, rate: 0.9 } // Stable, slightly slower
    },
    "Confused": {
        tone: "patient, clear, articulate",
        responses: [
            "It sounds like there's some uncertainty. Let me clarify.",
            "I see a bit of confusion. Should I explain that part again?",
            "Let's break this down step by step."
        ],
        voiceConfig: { pitch: 1.0, rate: 0.95 }
    },
    "Excited": {
        tone: "high-energy, rapid, dynamic",
        responses: [
            "I can hear the hype in your voice! Tell me more!",
            "That sounds amazing! I'm loving this energy!",
            "Wow! That is huge news!"
        ],
        voiceConfig: { pitch: 1.25, rate: 1.2 }
    },
    "Neutral": {
        tone: "attentive, balanced",
        responses: [
            "I'm listening. Go on.",
            "I see. Tell me more about that.",
            "I'm right here. What's on your mind?"
        ],
        voiceConfig: { pitch: 1.0, rate: 1.0 }
    }
};

/**
 * AGENT-L (Literal Text Analysis - 7%)
 * Analyzes semantic sentiment of words only.
 */
function analyzeTextSentiment(text) {
    if (!text) return { emotion: 'Neutral', confidence: 0.5 };
    const lower = text.toLowerCase();

    // Simple Keyword Heuristics for "Literal Meaning"
    if (lower.match(/happy|great|good|awesome/)) return { emotion: 'Happy', confidence: 0.8 };
    if (lower.match(/love|amazing/)) return { emotion: 'Excited', confidence: 0.9 };

    // "Fine" and "Okay" are often neutral/dismissive in this context
    if (lower.match(/fine|okay/)) return { emotion: 'Neutral', confidence: 0.6 };

    if (lower.match(/sad|bad|terrible|hurt/)) return { emotion: 'Sad', confidence: 0.8 };
    if (lower.match(/angry|hate|mad/)) return { emotion: 'Angry', confidence: 0.8 };
    if (lower.match(/what|why|how|confused/)) return { emotion: 'Confused', confidence: 0.8 };

    return { emotion: 'Neutral', confidence: 0.6 };
}

/**
 * AGENT-A (Vocal/Acoustic Analysis - 38%)
 * Analyzes Prosody (Tone, Pitch, Speed, Volume).
 * *Simulated via Text Formatting since we don't have raw audio features yet*
 */
function analyzeVocalProsody(text) {
    if (!text) return { emotion: 'Neutral', intensity: 0, confidence: 0.5 };

    const capsCount = (text.match(/[A-Z]/g) || []).length;
    const bangCount = (text.match(/!/g) || []).length;
    const dotsCount = (text.match(/\.\.\./g) || []).length;

    let intensity = 0.3; // Default
    let emotion = 'Neutral';

    // Heuristic: High Intensity (Caps/Bangs) -> Angry or Excited
    if (capsCount > 3 || bangCount > 0) {
        intensity = 0.9;
        // Disambiguate based on words (rough approx for Audio)
        emotion = text.match(/WOW|YES|YAY/) ? 'Excited' : 'Angry';
    }
    // Heuristic: Low Tempo (Ellipses) -> Sad or Confused
    else if (dotsCount > 0) {
        intensity = 0.2;
        emotion = 'Sad';
    }

    return { emotion, intensity, confidence: 0.7 };
}

/**
 * AGENT-F (Fusion Decision Agent)
 * Implements 55/38/7 Rule & Conflict Resolution.
 */
function fuseModalities(facial, vocal, textAnalysis) {
    const faceEmo = facial.predicted_emotion || 'Neutral';
    const faceConf = facial.confidence_score || 0;

    const voiceEmo = vocal.emotion || 'Neutral';
    const voiceConf = vocal.confidence || 0;
    const voiceInt = vocal.intensity || 0;

    const textEmo = textAnalysis.emotion || 'Neutral';
    const textConf = textAnalysis.confidence || 0;

    let decision = {
        emotion: 'Neutral',
        confidence: 0,
        reasoning: ""
    };

    // ---------------------------------------------------------
    // CONFLICT LOGIC #1: LEAKAGE (Voice overrides Text Mask)
    // Scenario: Text="I'm fine" (Neutral), Voice=Trembling/LOUD (High Intensity)
    // ---------------------------------------------------------
    if (voiceInt > SYSTEM_CONFIG.thresholds.leakage_intensity && textEmo === 'Neutral') {
        return {
            emotion: voiceEmo,
            confidence: 0.9,
            reasoning: `[Internal Logic]: Text is '${textEmo}' (Masking), but Vocal Intensity is High (${voiceInt}). Detecting Emotional Leakage.`
        };
    }

    // ---------------------------------------------------------
    // CONFLICT LOGIC #2: MASKING (Face overrides Text)
    // Scenario: Text="I'm good" (Happy), Face="Sad"
    // ---------------------------------------------------------
    if ((textEmo === 'Happy' || textEmo === 'Neutral') &&
        (faceEmo === 'Sad' || faceEmo === 'Angry') &&
        faceConf > SYSTEM_CONFIG.thresholds.masking_confidence) {
        return {
            emotion: faceEmo,
            confidence: faceConf,
            reasoning: `[Internal Logic]: User said '${textEmo}' but visual micro-expressions reveal '${faceEmo}'. Flagging as Masking/Sarcasm.`
        };
    }

    // ---------------------------------------------------------
    // LOGIC #3: MEHRABIAN WEIGHTED VOTING (55/38/7)
    // ---------------------------------------------------------
    let scores = {};
    const addScore = (emo, weight, conf) => {
        if (!scores[emo]) scores[emo] = 0;
        scores[emo] += weight * conf;
    };

    addScore(faceEmo, SYSTEM_CONFIG.fusion_weights.face, faceConf);
    addScore(voiceEmo, SYSTEM_CONFIG.fusion_weights.voice, voiceConf);
    addScore(textEmo, SYSTEM_CONFIG.fusion_weights.text, textConf);

    let winner = 'Neutral';
    let maxScore = -1;

    for (const [emo, score] of Object.entries(scores)) {
        if (score > maxScore) {
            maxScore = score;
            winner = emo;
        }
    }

    return {
        emotion: winner,
        confidence: maxScore,
        reasoning: `[Internal Logic]: Weighted Fusion Result. Face(${faceEmo})*0.55 + Voice(${voiceEmo})*0.38 + Text(${textEmo})*0.07. Winner: ${winner}.`
    };
}

/**
 * MAIN ORCHESTRATOR
 */
export function getAgentResponse(inputData) {
    const { facial_agent, voice_agent, user_text } = inputData;

    // Step 1: Agent-L (Text)
    const agentL = analyzeTextSentiment(user_text);

    // Step 2: Agent-A (Voice)
    // If external voice agent data provided, use it; else simulate
    const agentA = (voice_agent && voice_agent.text_content)
        ? analyzeVocalProsody(voice_agent.text_content) // Use the text content to simulate prosody (caps/tempo)
        : analyzeVocalProsody(user_text);

    // Step 3: Agent-V (Face)
    // Ensure we have a valid object even if empty
    const agentV = facial_agent || { predicted_emotion: 'Neutral', confidence_score: 0 };

    // Step 4: Agent-F (Fusion)
    const fusion = fuseModalities(agentV, agentA, agentL);

    // Step 5: Response Generation (Tone Matching)
    let finalKey = fusion.emotion;
    if (!EMOTION_PACKS[finalKey]) finalKey = 'Neutral';
    const pack = EMOTION_PACKS[finalKey];

    const responseText = pack.responses[Math.floor(Math.random() * pack.responses.length)];

    return {
        final_emotion: finalKey,
        confidence: fusion.confidence,
        bot_response_text: responseText,
        bot_voice_parameters: pack.voiceConfig,
        explanation: fusion.reasoning, // Matches [Internal Logic] format for UI
        metadata: {
            text_emotion: agentL.emotion,
            face_emotion: agentV.predicted_emotion,
            voice_emotion: agentA.emotion
        }
    };
}

// Export for legacy compatibility
export const mockAnalyzeUniversal = (text) => analyzeTextSentiment(text).emotion;
