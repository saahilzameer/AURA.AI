# System Integration & AI Architecture

> **Status**: Active | **Last Updated**: January 2026

## Overview

MindEase's intelligence is derived from a sophisticated integration of **local rule-based heuristics**, **vector-based long-term memory**, and **Large Language Models (LLMs)**. This hybrid approach ensures low latency for interactions while maintaining deep context for therapeutic value.

---

## 1. The Core AI Pipeline

Data flows through three distinct stages: **Perception**, **Cognition**, and **Expression**.

### Stage 1: Perception (Frontend Layer)
*   **Input**: Raw audio (Web Speech API) or Text Input.
*   **Preprocessing**:
    *   **Text Normalization**: Noise reduction, punctuation stripping.
    *   **Keyword Extraction**: Regex-based fast pass for immediate triggers (e.g., "Help", "Stop").
    *   **Safety Check**: Local evaluation for self-harm keywords before sending data to the cloud.

### Stage 2: Cognition (Hybrid Intelligence Engine)

The system intelligently routes queries between a **Fast Path** and a **Slow Path** based on complexity and urgency.

#### A. Fast Path (Agentic Engine)
*   **Location**: Client-side (`src/utils/EmotionalAgent.js`).
*   **Latency**: < 50ms (Real-time).
*   **Logic**: Matches input against `UNIVERSAL_EMOTION_PACK` heuristics.
*   **Use Case**:
    *   Immediate emotional mirroring (UI color shifts).
    *   Safety validations.
    *   Simple conversational phatics ("I'm listening...", "Go on...").

#### B. Slow Path (Deep Backend)
*   **Location**: Server-side (`backend/main.py`).
*   **Latency**: 500ms - 1.5s.
*   **Logic**:
    1.  **Embed**: Convert user query into high-dimensional vectors.
    2.  **Retrieve**: Query **ChromaDB** for semantically similar past interactions.
    3.  **Augment (RAG)**: Construct a prompt with User Query + Retrieved Memories.
    4.  **Generate**: detailed empathetic response using LLM (Gemini Pro).
*   **Use Case**: Complex advice, therapy sessions, pattern recognition (e.g., "You seem stressed every Monday").

### Stage 3: Expression (Multimodal Output)
*   **Text Response**: Rendered via React state with typewriter effects.
*   **Vocal Synthesis**:
    *   Uses `SpeechSynthesisUtterance`.
    *   **Dynamic Tuning**: Pitch, Rate, and Volume are adjusted in real-time based on the detected **Sentiment Score**.

---

## 2. Vector Database Integration (RAG)

We utilize **ChromaDB** as our local semantic memory store to provide continuity across sessions.

### Memory Schema
```json
{
  "collection": "mindease_memories_v1",
  "documents": [
    {
      "id": "session_456_msg_1",
      "text": "I feel anxious about my upcoming math final.",
      "metadata": {
        "user_id": "u_12345",
        "timestamp": "2026-01-23T12:00:00Z",
        "emotion_tag": "Anxiety",
        "intensity": 0.8
      },
      "embedding": [0.023, -0.154, 0.882, "..."]
    }
  ]
}
```

### Retrieval Logic
When a user says *"I feel that same panic again"*:
1.  **Query**: System embeds "I feel that same panic again".
2.  **Search**: `collection.query(query_embeddings=[vec], n_results=3)`.
3.  **Result**: Returns context -> *"User previously felt panic during Math Midterms on Oct 12th."*
4.  **Synthesis**: LLM responds -> *"Is this related to the math final we talked about last time?"*

---

## 3. Data Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Client as Client (React)
    participant LocalAgent as Local Agent
    participant API as FastAPI Backend
    participant VDB as Chroma VectorDB
    
    User->>Client: Speaks "I'm stressed"
    
    par Parallel Processing
        Client->>LocalAgent: Analyze(text)
        LocalAgent-->>Client: Detect "Stress" (Conf: 0.9)
        Client->>User: *UI turns Deep Blue* (Immediate Feedback)
    and Deep Processing
        Client->>API: POST /chat {text, user_id}
        API->>VDB: Query Context (RAG)
        VDB-->>API: Return Related Memories
        API->>API: Generate LLM Response
        API-->>Client: Return Advice
    end
    
    Client->>User: "I hear you. Let's take a breath."
```

---

## 4. Security & Privacy Protocols

*   **Local First**: All initial emotion detection happens in-browser.
*   **Encryption**: TLS 1.3 for all data in transit.
*   **Anonymization**: User IDs are hashed (SHA-256) before storage in ChromaDB; no PII is stored in the vector store.
*   **Data Control**: Users can request a "Memory Wipe" which purges their vector indices.
