# Open-Source Intelligent Chatbot Architecture Blueprint
**Project:** AURA .AI (Open Source Edition)  
**Version:** 1.0.0  
**Architect:** AURA .AI Senior Architect

---

## 1. Executive Summary
This document outlines the complete architectural blueprint for a privacy-first, fully open-source intelligent chatbot widget. The system is designed to be embedded in web applications, providing human-like interaction via text and voice without relying on proprietary APIs (like OpenAI or Gemini). It utilizes local inference, semantic search, and robust state management.

## 2. Technology Stack (Strict Open-Source)

| Component | Technology Choices | Justification |
| :--- | :--- | :--- |
| **Frontend** | **React.js + Vite** | High performance, component reusability, fast build times. |
| **Styling** | **Tailwind CSS** | Utility-first, responsive, easy to implement dark/light modes. |
| **UI Components** | **Headless UI / Lucide React** | Accessible, unstyled primitives for maximum flexible design. |
| **Voice (Browser)** | **Web Speech API** | Native browser support for zero-latency detection (where supported). |
| **Backend API** | **Python (FastAPI)** | High speed, native support for async ML operations. |
| **NLU / Dialog** | **Rasa Open Source** | Industry standard for self-hosted intent recognition & story management. |
| **LLM Inference** | **Hugging Face (Mistral-7B / Llama-3)** | State-of-the-art open weights for natural text generation. |
| **Vector DB** | **ChromaDB / FAISS** | Semantic memory, locally hostable, fast retrieval. |
| **Database** | **PostgreSQL** | Robust relational data storage for logs and users. |
| **Analytics** | **PostHog (Self-hosted)** | Privacy-compliant user interaction tracking. |

---

## 3. System Architecture

### High-Level Data Flow

1.  **User Interaction**: User types or speaks in the React Widget.
2.  **Frontend Processing**: 
    *   Text is sanitized.
    *   Voice is converted to text via Web Speech API (or sent as audio to backend if Vosk is used).
3.  **API Gateway (FastAPI)**: Receives request, handles authentication (JWT).
4.  **NLU (Rasa)**: 
    *   Extracts Intent (e.g., `ask_stress_relief`) and Entities (e.g., `exam`).
    *   Determines if a "Hard-coded" response is needed (Action) or "Generative" response.
5.  **Context Retrieval (ChromaDB)**:
    *   If generative, system fetches relevant RAG context (e.g., "Techniques for exam stress").
6.  **LLM Generation (Hugging Face)**:
    *   Prompt constructed: `System + Context + User Input`.
    *   Model generates natural response.
7.  **Response Delivery**: JSON containing text, active UI elements (buttons), and sentiment metadata sent back to UI.
8.  **Feedback Loop**: Interaction logged to PostgreSQL/PostHog.

---

## 4. Database Schema (PostgreSQL)

### `users`
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key |
| `anonymous_id` | String | Browser fingerprint hash |
| `created_at` | Timestamp | First visit |
| `consent_given` | Boolean | Privacy agreement |

### `conversations`
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key |
| `user_id` | UUID | FK -> users.id |
| `started_at` | Timestamp | Session start |
| `metadata` | JSONB | Session context (page URL, user mood) |

### `messages`
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key |
| `conversation_id` | UUID | FK -> conversations.id |
| `sender` | Enum | 'user', 'bot' |
| `content` | Text | The actual message content |
| `intent` | String | Detected intent (if sender=user) |
| `sentiment_score` | Float | -1.0 to 1.0 |
| `timestamp` | Timestamp | Time of message |

---

## 5. Directory Structure

```text
/aura-open-source
│
├── /frontend               # React Widget
│   ├── /src
│   │   ├── /components     # ChatWidget, MessageBubble, VoiceRecorder
│   │   ├── /hooks          # useChat, useSpeech
│   │   ├── /lib            # API client
│   │   └── /styles         # Tailwind setup
│   ├── package.json
│   └── vite.config.js
│
├── /backend                # Python API (Brain)
│   ├── /app
│   │   ├── /api            # Endpoints (v1/chat, v1/voice)
│   │   ├── /core           # Config, Security
│   │   ├── /services       # LLM_Service, Vector_Service
│   │   └── main.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── /ml-engine              # Rasa & Models
│   ├── /data               # NLU training data (nlu.yml, stories.yml)
│   ├── /models             # Serialized .tar.gz models
│   ├── config.yml          # Rasa pipeline config
│   └── domain.yml          # Intents and Responses
│
└── /infrastructure         # Deployment
    ├── docker-compose.yml  # Orchestrates Frontend, Backend, PG, Chroma
    └── prometheus.yml
```

---

## 6. Implementation Stages

### Phase 1: The Shell (Frontend)
*   **Goal**: Create the floating widget that looks correct.
*   **Action**: Build `ChatWidget.jsx` with Framer Motion animations. Implement text input and message list.
*   **State**: Local React State.

### Phase 2: The Brain (Rasa + FastAPI)
*   **Goal**: Understand Intent.
*   **Action**: 
    1.  Install Rasa.
    2.  Define core intents: `greet`, `mood_sad`, `ask_help`, `goodbye`.
    3.  Train `nlu.yml`.
    4.  Create FastAPI endpoint `/predict` that calls Rasa Agent.

### Phase 3: The Soul (LLM Integration)
*   **Goal**: Flexible, non-robotic responses.
*   **Action**:
    1.  Set up local Hugging Face `text-generation-inference` server or use libraries like `ctransformers` for quantized models (to run on CPU/low-resource).
    2.  If intent confidence is low OR intent is `chat_general`, pass to LLM.
    3.  Prompt: "You are Aura. Be concise and kind. User said: {input}"

### Phase 4: Long-Term Memory (Vector DB)
*   **Goal**: Remember context.
*   **Action**:
    1.  Spin up ChromaDB Docker container.
    2.  On every user message, embed text (using `sentence-transformers/all-MiniLM-L6-v2`) and upsert to DB.
    3.  Retrieve top 3 similar past interactions before generating response.

---

## 7. UX & Interface Design (Floating Widget)

*   **Closed State**:
    *   A floating gradient circle (60px x 60px) in bottom-right.
    *   Icon: Minimalist Pulse or Smile.
    *   Micro-animation: Hover causes a subtle "glow" expansion.
*   **Open State**:
    *   Dimensions: 380px (width) x 600px (height).
    *   Border-radius: 20px.
    *   Backdrop Blur: Glassmorphism (`backdrop-filter: blur(12px)`).
    *   **Header**: "Aura" + Status Dot (Green/Online).
    *   **Body**: Scrollable message area.
    *   **Footer**: Input field (pill shape), Send Button, Mic Button.
*   **Typing Indicator**:
    *   Three bouncing dots (`span.dot` with `animation-delay`).
    *   Shows for 600ms minimum to simulate "thought".

---

## 8. Deployment Strategy (Low Cost)

Since we are strictly open source:
1.  **Frontend**: Vercel (Free Tier) or Netlify.
2.  **Backend/DB**:
    *   *Option A (Cheap)*: 1x VPS (DigitalOcean Droplet or Hetzner, ~$10/mo). Run everything via Docker Compose.
    *   *Option B (Scalable)*: AWS EC2 (t3.medium) or Google Cloud Run.
3.  **Models**:
    *   Use **Quantized Models (GGUF)** (e.g., Llama-3-8b-Q4) to run on standard RAM without needing expensive GPUs.

---

## 9. Future Roadmap

1.  **Emotion Detection**: Integration of `wav2vec2-emotion` handling audio blobs from frontend to detect tone (Anger/Sadness) in the backend.
2.  **Multilingual Support**: Switch to `XLM-RoBERTa` for NLU to support 100+ languages.
3.  **Admin Dashboard**: A React Admin panel to view anonymized chat logs and retrain intents manually based on missed utterances.

