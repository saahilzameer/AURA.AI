/**
 * Agentic Emotion-Aware Assistant
 * System Mode: lightweight_rule_based_no_llm
 * 
 * Objective: Generate human-like, empathetic responses using emotion packs and rules
 * without any LLM or keyword-only replies.
 */

const SYSTEM_CONFIG = {
    hard_guards: {
        disable_keyword_only_replies: true,
        minimum_response_words: 6,
        reject_single_word_output: true,
        emotion_first_always: true
    }
};

const EMOTION_PACKS = {
    // --- POSITIVE PACK ---
    "Happiness": {
        tone: "warm, uplifting",
        strategy: "reinforce positivity",
        responses: [
            "That’s really nice to hear. I’m glad things are going well for you.",
            "That sounds like a positive moment. Want to share more?"
        ],
        voiceConfig: { pitch: 1.1, rate: 1.05 }
    },
    "Excitement": {
        tone: "energetic, enthusiastic",
        strategy: "amplify energy",
        responses: [
            "That’s exciting! Your energy really comes through.",
            "Wow, that sounds amazing. Tell me more!"
        ],
        voiceConfig: { pitch: 1.3, rate: 1.2 }
    },
    "Pride": {
        tone: "affirming, respectful",
        strategy: "acknowledge achievement",
        responses: [
            "You’ve clearly put in effort, and it shows.",
            "That’s something to be proud of."
        ],
        voiceConfig: { pitch: 1.0, rate: 1.0 }
    },
    "Gratitude": {
        tone: "polite, warm",
        strategy: "reciprocate appreciation",
        responses: [
            "You’re welcome. I’m glad I could help.",
            "I appreciate you saying that."
        ],
        voiceConfig: { pitch: 1.0, rate: 1.0 }
    },
    "Relief": {
        tone: "calm, soothing",
        strategy: "confirm safety or success",
        responses: [
            "I’m glad that pressure is off now.",
            "That sounds like a weight has been lifted."
        ],
        voiceConfig: { pitch: 0.9, rate: 0.9 }
    },

    // --- NEGATIVE PACK ---
    "Sadness": {
        tone: "gentle, empathetic",
        strategy: "comfort and listen",
        responses: [
            "That sounds really heavy. I’m here with you.",
            "I’m sorry you’re feeling this way. You don’t have to face it alone."
        ],
        voiceConfig: { pitch: 0.85, rate: 0.85 }
    },
    "Anger": {
        tone: "calm, steady",
        strategy: "de-escalate and validate",
        responses: [
            "I can sense how frustrating this is. Let’s slow things down.",
            "Your feelings are valid. I’m listening."
        ],
        voiceConfig: { pitch: 0.8, rate: 0.9 }
    },
    "Fear": {
        tone: "reassuring, protective",
        strategy: "reduce uncertainty",
        responses: [
            "I understand this feels scary. Let’s take it step by step.",
            "You’re safe right now. I’m here with you."
        ],
        voiceConfig: { pitch: 1.1, rate: 1.1 }
    },
    "Anxiety": {
        tone: "supportive, grounding",
        strategy: "provide structure",
        responses: [
            "Let’s pause and take this one step at a time.",
            "It’s okay to feel this way. We can work through it together."
        ],
        voiceConfig: { pitch: 0.95, rate: 0.85 }
    },
    "Frustration": {
        tone: "patient, helpful",
        strategy: "reduce friction",
        responses: [
            "I know this feels blocking right now. Let’s find a way forward.",
            "That does sound frustrating. Let me help."
        ],
        voiceConfig: { pitch: 0.9, rate: 0.95 }
    },
    "Loneliness": {
        tone: "warm, present",
        strategy: "offer companionship",
        responses: [
            "You’re not alone right now. I’m here with you.",
            "I’m glad you reached out."
        ],
        voiceConfig: { pitch: 1.0, rate: 0.95 }
    },
    "Guilt": {
        tone: "non-judgmental",
        strategy: "encourage self-forgiveness",
        responses: [
            "Mistakes happen. What matters is learning from them.",
            "Be gentle with yourself."
        ],
        voiceConfig: { pitch: 0.9, rate: 0.9 }
    },
    "Shame": {
        tone: "compassionate",
        strategy: "affirm self-worth",
        responses: [
            "This doesn’t define who you are.",
            "You still deserve understanding and respect."
        ],
        voiceConfig: { pitch: 0.9, rate: 0.9 }
    },

    // --- COGNITIVE PACK ---
    "Confusion": {
        tone: "patient, clear",
        strategy: "explain step by step",
        responses: [
            "That’s okay. Let me explain this clearly.",
            "Which part should we go through first?"
        ],
        voiceConfig: { pitch: 1.0, rate: 0.95 }
    },
    "Curiosity": {
        tone: "engaging, informative",
        strategy: "encourage exploration",
        responses: [
            "That’s a good question. Let’s explore it.",
            "I like your curiosity. Here’s how it works."
        ],
        voiceConfig: { pitch: 1.1, rate: 1.05 }
    },
    "Boredom": {
        tone: "light, re-engaging",
        strategy: "increase engagement",
        responses: [
            "Let’s make this more interesting.",
            "Want to try something different?"
        ],
        voiceConfig: { pitch: 0.9, rate: 1.0 }
    },
    "Neutral": {
        tone: "professional",
        strategy: "assist efficiently",
        responses: [
            "Alright. How can I help you? I'm listening.",
            "I’m listening right now. What’s on your mind?"
        ],
        voiceConfig: { pitch: 1.0, rate: 1.0 }
    },

    // --- COMPLEX PACK ---
    "Mixed_Emotions": {
        tone: "balanced, validating",
        strategy: "acknowledge complexity",
        responses: [
            "It sounds like you’re feeling more than one thing at once.",
            "That mix of emotions makes sense."
        ],
        voiceConfig: { pitch: 1.0, rate: 1.0 }
    },
    "Emotional_Ambiguity": {
        tone: "transparent",
        strategy: "ask clarification",
        responses: [
            "I might not be reading this perfectly. How are you feeling?",
            "Can you tell me a bit more about what’s going on?"
        ],
        voiceConfig: { pitch: 1.0, rate: 1.0 }
    },
    "Emotional_Drift": {
        tone: "adaptive",
        strategy: "adjust gradually",
        responses: [
            "I notice things feel different now compared to earlier.",
            "Let’s adjust based on how you’re feeling right now."
        ],
        voiceConfig: { pitch: 1.0, rate: 1.0 }
    }
};

/**
 * Fuse facial and voice inputs using Multi-Agent Confidence Weighting.
 */
function fuseEmotions(facial, voice, context) {
    // 1. Check for Agreement
    if (facial.predicted_emotion === voice.predicted_emotion) {
        return {
            emotion: facial.predicted_emotion,
            confidence: (facial.confidence_score + voice.confidence_score) / 2
        };
    }

    // 2. Disagreement: Prioritize Higher Confidence
    const winner = facial.confidence_score > voice.confidence_score ? facial : voice;
    const loser = facial.confidence_score > voice.confidence_score ? voice : facial;
    const diff = winner.confidence_score - loser.confidence_score;

    if (diff >= 0.15) {
        return {
            emotion: winner.predicted_emotion,
            confidence: winner.confidence_score
        };
    }

    // 3. Ambiguity
    return {
        emotion: "Emotional_Ambiguity",
        confidence: 0.6
    };
}

/**
 * Main Agent Entry Point
 */
export function getAgentResponse(inputData) {
    const { facial_agent, voice_agent, context } = inputData;

    // 1. Detect Emotion
    const decision = fuseEmotions(facial_agent, voice_agent, context);
    const emotionData = EMOTION_PACKS[decision.emotion] || EMOTION_PACKS["Neutral"];

    // 2. Select Response Template
    const templates = emotionData.responses;
    let selectedResponse = templates[Math.floor(Math.random() * templates.length)];

    // 3. Hard Guards Check
    if (SYSTEM_CONFIG.hard_guards.minimum_response_words > 0) {
        const wordCount = selectedResponse.split(' ').length;
        if (wordCount < SYSTEM_CONFIG.hard_guards.minimum_response_words) {
            // If response is too short, append a generic closer to meet length
            selectedResponse += " I am here to support you.";
        }
    }

    // 4. Construct Output
    return {
        final_emotion: decision.emotion,
        confidence_score: decision.confidence,
        bot_response_text: selectedResponse,
        bot_voice_parameters: emotionData.voiceConfig,
        explanation: `Using ${decision.emotion} pack with ${emotionData.strategy} strategy.`,
        metadata: {
            tone: emotionData.tone
        }
    };
}

// Updated Mock Analysis to map to NEW Emotional Packs
export function mockAnalyzeUniversal(text) {
    const lower = text.toLowerCase();

    // Positive
    if (lower.match(/happy|great|good/)) return "Happiness";
    if (lower.match(/excited|wow|amazing/)) return "Excitement";
    if (lower.match(/proud|did it|achievement/)) return "Pride";
    if (lower.match(/thanks|thank you|grateful/)) return "Gratitude";
    if (lower.match(/relief|phew|better/)) return "Relief";

    // Negative
    if (lower.match(/sad|cry|heavy/)) return "Sadness";
    if (lower.match(/angry|hate|furious|mad/)) return "Anger";
    if (lower.match(/scared|fear|afraid/)) return "Fear";
    if (lower.match(/anxious|worry|nervous/)) return "Anxiety";
    if (lower.match(/stuck|annoyed/)) return "Frustration";
    if (lower.match(/alone|isolated/)) return "Loneliness";
    if (lower.match(/guilt|fault|sorry/)) return "Guilt";
    if (lower.match(/shame|embarrassed/)) return "Shame";

    // Cognitive
    if (lower.match(/confused|what|don't understand/)) return "Confusion";
    if (lower.match(/curious|why|how/)) return "Curiosity";
    if (lower.match(/bored|dull/)) return "Boredom";

    // Complex
    if (lower.match(/mixed|weird/)) return "Mixed_Emotions";
    if (lower.match(/unsure|maybe/)) return "Emotional_Ambiguity";

    return "Neutral";
}
