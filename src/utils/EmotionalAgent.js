import { completeEmotionPack } from './emotionData.js';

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

/**
 * Helper to map descriptive pitch/speed strings from Emotion Pack 3.0 to numeric values
 */
const mapVoiceParams = (pitchStr, speedStr) => {
    let pitch = 1.0;
    let rate = 1.0;

    const lowerPitch = pitchStr.toLowerCase();
    if (lowerPitch.includes("higher")) pitch = 1.2;
    if (lowerPitch.includes("high")) pitch = 1.3;
    if (lowerPitch.includes("uplifting")) pitch = 1.15;
    if (lowerPitch.includes("gentle") || lowerPitch.includes("soothing")) pitch = 0.95;
    if (lowerPitch.includes("lower") || lowerPitch.includes("muted")) pitch = 0.85;
    if (lowerPitch.includes("hollow") || lowerPitch.includes("flat")) pitch = 0.8;
    if (lowerPitch.includes("strained")) pitch = 1.1;

    const lowerSpeed = speedStr.toLowerCase();
    if (lowerSpeed.includes("faster") || lowerSpeed.includes("dynamic")) rate = 1.2;
    if (lowerSpeed.includes("fast")) rate = 1.3;
    if (lowerSpeed.includes("moderate")) rate = 1.0;
    if (lowerSpeed.includes("slower") || lowerSpeed.includes("measured")) rate = 0.85;
    if (lowerSpeed.includes("heavy") || lowerSpeed.includes("relaxed") || lowerSpeed.includes("dragging")) rate = 0.75;
    if (lowerSpeed.includes("hesitant") || lowerSpeed.includes("sparse")) rate = 0.8;

    return { pitch, rate };
};

/**
 * Legacy Fallback Packs (for UI stability)
 */
const EMOTION_PACKS = {
    "Happy": { tone: "warm, uplifting", responses: ["That's wonderful to hear!", "I can feel your positive energy."], voiceConfig: { pitch: 1.1, rate: 1.05 } },
    "Sad": { tone: "soft, slower, lower-pitch", responses: ["I'm here for you. It's okay to feel this way.", "I'm listening. Tell me more about what's happening."], voiceConfig: { pitch: 0.85, rate: 0.85 } },
    "Angry": { tone: "calm, steady, de-escalating", responses: ["I understand that this is frustrating.", "Let's take a deep breath together."], voiceConfig: { pitch: 0.9, rate: 0.9 } },
    "Confused": { tone: "patient, clear, articulate", responses: ["Let's try to break this down.", "I'm here to help clarify things."], voiceConfig: { pitch: 1.0, rate: 0.95 } },
    "Excited": { tone: "high-energy, rapid, dynamic", responses: ["Wow! That sounds amazing!", "I'm so excited for you!"], voiceConfig: { pitch: 1.25, rate: 1.2 } },
    "Neutral": { tone: "attentive, balanced", responses: ["I hear you.", "Please go on."], voiceConfig: { pitch: 1.0, rate: 1.0 } }
};

const lookupEmotionData = (emotionName) => {
    const name = emotionName.toLowerCase();
    for (const category of ['positiveEmotions', 'negativeEmotions', 'complexEmotions']) {
        if (completeEmotionPack[category] && completeEmotionPack[category][name]) {
            return completeEmotionPack[category][name];
        }
    }
    return null;
};

/**
 * AGENT-L (Literal Text Analysis - 7%)
 */
function analyzeTextSentiment(text) {
    if (!text) return { emotion: 'Neutral', confidence: 0.5 };
    const lower = text.toLowerCase();

    for (const category of ['positiveEmotions', 'negativeEmotions']) {
        for (const [key, data] of Object.entries(completeEmotionPack[category])) {
            if (lower.split(' ').some(word => data.intensity.includes(word) || word === key)) {
                return { emotion: key.charAt(0).toUpperCase() + key.slice(1), confidence: 0.85 };
            }
        }
    }

    if (lower.match(/happy|great|good|awesome/)) return { emotion: 'Happy', confidence: 0.8 };
    if (lower.match(/love|amazing/)) return { emotion: 'Love', confidence: 0.9 };
    if (lower.match(/fine|okay/)) return { emotion: 'Neutral', confidence: 0.6 };
    if (lower.match(/sad|bad|terrible|hurt/)) return { emotion: 'Sad', confidence: 0.8 };
    if (lower.match(/angry|hate|mad/)) return { emotion: 'Angry', confidence: 0.8 };

    return { emotion: 'Neutral', confidence: 0.6 };
}

/**
 * AGENT-A (Vocal/Acoustic Analysis - 38%)
 */
function analyzeVocalProsody(text) {
    if (!text) return { emotion: 'Neutral', intensity: 0, confidence: 0 };

    const capsCount = (text.match(/[A-Z]/g) || []).length;
    const bangCount = (text.match(/!/g) || []).length;
    const dotsCount = (text.match(/\.\.\./g) || []).length;

    let intensity = 0.3;
    let emotion = 'Neutral';
    let confidence = 0.1;

    if (capsCount > 3 || bangCount > 0) {
        intensity = 0.9;
        emotion = text.match(/WOW|YES|YAY/) ? 'Excited' : 'Angry';
        confidence = 0.4; // Text-based prosody is low confidence
    } else if (dotsCount > 0) {
        intensity = 0.2;
        emotion = 'Sad';
        confidence = 0.4;
    }

    return { emotion, intensity, confidence };
}

/**
 * AGENT-F (Fusion Decision Agent)
 */
function fuseModalities(facial, vocal, textAnalysis) {
    const faceEmo = facial.predicted_emotion || 'Neutral';
    const faceConf = facial.confidence_score || 0;
    const voiceEmo = vocal.emotion || 'Neutral';
    const voiceConf = vocal.confidence || 0;
    const voiceInt = vocal.intensity || 0;
    const textEmo = textAnalysis.emotion || 'Neutral';
    const textConf = textAnalysis.confidence || 0;

    if (voiceInt > SYSTEM_CONFIG.thresholds.leakage_intensity && textEmo === 'Neutral' && voiceConf > 0.6) {
        return {
            emotion: voiceEmo,
            confidence: 0.95,
            reasoning: `[Internal Logic]: Leakage detected. High-confidence Vocal Tone (${voiceEmo}) overrides mask.`
        };
    }

    if ((textEmo === 'Happy' || textEmo === 'Neutral') &&
        (faceEmo === 'Sad' || faceEmo === 'Angry') &&
        faceConf > SYSTEM_CONFIG.thresholds.masking_confidence) {
        return {
            emotion: faceEmo,
            confidence: faceConf,
            reasoning: `[Internal Logic]: Masking/Sarcasm detected via facial micro-expressions.`
        };
    }

    let scores = {};
    const addScore = (emo, weight, conf) => {
        if (conf <= 0) return;
        if (!scores[emo]) scores[emo] = 0;
        scores[emo] += weight * conf;
    };

    addScore(faceEmo, SYSTEM_CONFIG.fusion_weights.face, faceConf);
    addScore(voiceEmo, SYSTEM_CONFIG.fusion_weights.voice, voiceConf);
    addScore(textEmo, SYSTEM_CONFIG.fusion_weights.text, textConf);

    if (Object.keys(scores).length === 0) {
        return { emotion: 'Neutral', confidence: 0.5, reasoning: "[Internal Logic]: Defaulting to Neutral." };
    }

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
        reasoning: `[Multimodal Fusion]: Combined data from Frontal Camera and SER-Net (Winner: ${winner}).`
    };
}

/**
 * MAIN ORCHESTRATOR
 */
export function getAgentResponse(inputData) {
    const { facial_agent, voice_agent, user_text } = inputData;
    const cleanText = (user_text || "").trim();

    const agentL = analyzeTextSentiment(cleanText);

    // Check if we have real Vocal Data from SER-Net backend
    let agentA;
    if (voice_agent && voice_agent.emotion && voice_agent.confidence > 0.45) {
        // High confidence real vocal analysis
        agentA = {
            emotion: voice_agent.emotion,
            intensity: voice_agent.intensity || 0.5,
            confidence: voice_agent.confidence
        };
    } else {
        // Fallback to text-based prosody
        agentA = analyzeVocalProsody(cleanText);
    }

    const agentV = facial_agent || { predicted_emotion: 'Neutral', confidence_score: 0 };

    const fusion = fuseModalities(agentV, agentA, agentL);

    let finalKey = fusion.emotion;
    let responseText = "";
    let emoji = "🤖";
    let detectedTone = "neutral";
    let voiceParams = { pitch: 1.0, rate: 1.0 };

    const lowerText = cleanText.toLowerCase();
    let qaMatch = null;

    for (const category of ['positiveEmotions', 'negativeEmotions', 'complexEmotions']) {
        if (!completeEmotionPack[category]) continue;
        for (const [key, data] of Object.entries(completeEmotionPack[category])) {
            const found = data.questions.find(q => lowerText.includes(q.q.toLowerCase()));
            if (found) {
                qaMatch = found;
                // Use data.emotion if present, else use the object key
                const emoName = data.emotion || key;
                finalKey = emoName.charAt(0).toUpperCase() + emoName.slice(1);
                emoji = data.emoji;
                detectedTone = found.tone;
                voiceParams = mapVoiceParams(data.pitch, data.speed);
                break;
            }
        }
        if (qaMatch) break;
    }

    if (qaMatch) {
        responseText = qaMatch.a;
    } else {
        const expandedData = lookupEmotionData(finalKey);
        if (expandedData && expandedData.questions.length > 0) {
            const randomQA = expandedData.questions[Math.floor(Math.random() * expandedData.questions.length)];
            responseText = randomQA.a;
            emoji = expandedData.emoji;
            detectedTone = randomQA.tone || expandedData.voiceTone;
            voiceParams = mapVoiceParams(expandedData.pitch, expandedData.speed);
        } else {
            const legacyPack = EMOTION_PACKS[finalKey] || EMOTION_PACKS['Neutral'];
            responseText = legacyPack.responses[Math.floor(Math.random() * legacyPack.responses.length)];
            voiceParams = legacyPack.voiceConfig;
        }
    }

    return {
        final_emotion: finalKey,
        confidence: fusion.confidence,
        bot_response_text: responseText,
        bot_voice_parameters: voiceParams,
        emoji: emoji,
        tone_description: detectedTone,
        explanation: qaMatch ? `[Internal Logic]: Q&A Match (${detectedTone} tone).` : fusion.reasoning,
        metadata: {
            text_emotion: agentL.emotion,
            face_emotion: agentV.predicted_emotion,
            voice_emotion: agentA.emotion,
            is_qa_match: !!qaMatch
        }
    };
}

export const mockAnalyzeUniversal = (text) => analyzeTextSentiment(text).emotion;

