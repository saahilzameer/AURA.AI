import { getAgentResponse } from './EmotionalAgent.js';

const testCases = [
    {
        name: "Direct Q&A Match - Happiness (V3)",
        input: { user_text: "Are you happy right now?" },
        expectedEmotion: "happiness",
        expectedEmoji: "😊"
    },
    {
        name: "Direct Q&A Match - Jealousy (Completed)",
        input: { user_text: "Do you get jealous?" },
        expectedEmotion: "jealousy",
        expectedEmoji: "😒"
    },
    {
        name: "Synonym Match - Sadness (V3)",
        input: { user_text: "I feel so heartbroken today" },
        expectedEmotion: "Sadness",
        expectedEmoji: "😢"
    },
    {
        name: "Voice Parameter Mapping - Excitement",
        input: { user_text: "Are you excited?" },
        expectedEmotion: "excitement"
    }
];

async function runTests() {
    console.log("Starting Verification Tests for Emotion Pack 3.0...\n");
    let passed = 0;

    for (const tc of testCases) {
        try {
            const response = getAgentResponse(tc.input);
            const emotionMatch = response.final_emotion.toLowerCase() === tc.expectedEmotion.toLowerCase();
            const emojiMatch = tc.expectedEmoji ? response.emoji === tc.expectedEmoji : true;

            const success = emotionMatch && emojiMatch;

            console.log(`[${success ? 'PASS' : 'FAIL'}] ${tc.name}`);
            console.log(`   Input: "${tc.input.user_text}"`);
            console.log(`   Result: ${response.final_emotion} ${response.emoji}`);
            console.log(`   Tone: ${response.tone_description}`);
            console.log(`   Voice: Pitch ${response.bot_voice_parameters.pitch}, Rate ${response.bot_voice_parameters.rate}`);
            console.log(`   QA Match: ${response.metadata.is_qa_match}\n`);

            if (success) passed++;
        } catch (err) {
            console.error(`[ERROR] ${tc.name}:`, err.message);
        }
    }

    console.log(`Tests Completed. ${passed}/${testCases.length} Passed.`);
    if (passed === testCases.length) {
        console.log("AURA.AI 3.0 ULTIMATE is fully operational!");
    }
}

runTests();
