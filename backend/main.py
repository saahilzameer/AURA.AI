import os
import time
from typing import List, Optional, Dict
from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import hashlib
from datetime import datetime

# Import local services
# Import local services with fallbacks for missing dependencies
try:
    from services.vector_service import memory_db
except ImportError:
    print("WARNING: ChromaDB not found. Using Mock Memory.")
    class MockDB:
        async def get_context(self, *args): return ""
        async def store_interaction(self, *args): pass
    memory_db = MockDB()

try:
    from services.llm_service import get_llm
except ImportError:
    print("WARNING: Transformers not found. Using Mock LLM.")
    class MockLLM:
        def generate_response(self, text, context=""): 
            return "I am running in Lightweight Mode (No LLM). Keywords only."
    def get_llm(): return MockLLM()

app = FastAPI(title="AURA .AI Open Source API", version="1.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- MODELS ---
class ChatMessage(BaseModel):
    user_id: str
    text: str
    context: Optional[Dict] = {}

class ChatResponse(BaseModel):
    reply: str
    intent: str
    timestamp: str
    suggestions: List[str] = []

# --- HELPERS ---
def hash_user(uid: str) -> str:
    return hashlib.sha256(uid.encode()).hexdigest()[:12]

# --- ENDPOINTS ---
@app.get("/health")
async def health():
    return {"status": "online", "engine": "FastAPI", "mode": "Open Source"}

@app.post("/api/v1/chat", response_model=ChatResponse)
async def chat_endpoint(msg: ChatMessage = Body(...)):
    """
    Intelligent Chat Endpoint (Phase 3 & 4)
    1. Retrieval: Get past context from ChromaDB.
    2. Classification: Check for keywords/intents.
    3. Generation: Use Local LLM for response if needed.
    4. Memory: Store interaction.
    """
    text = msg.text.lower()
    user_id = hash_user(msg.user_id)
    
    # 1. RETRIEVAL (Phase 4)
    past_context = await memory_db.get_context(user_id, text)
    
    # 2. INTENT CLASSIFICATION (Phase 2 - Heuristic)
    intent = "general_chat"
    reply = ""
    suggestions = ["Tell me more", "I'm okay"]

    # Keyword fast-pass
    if any(k in text for k in ["stress", "exam", "study"]):
        intent = "academic_stress"
        reply = "I hear you're feeling stressed about exams. We can work through this together. →"
    elif any(k in text for k in ["panic", "breath"]):
        intent = "crisis_alert"
        reply = "Slow down. Let's focus on your breath. I am here. →"
    elif "[silence]" in text:
        intent = "passive_mode"
        return ChatResponse(reply="[SILENCE]", intent=intent, timestamp=datetime.now().isoformat())
    
    # 3. GENERATION (Phase 3 - Local LLM)
    if not reply:
        try:
            llm = get_llm()
            reply = llm.generate_response(msg.text, context=past_context)
        except Exception as e:
            reply = "I'm here. What's on your mind? →"

    # 4. STORAGE (Phase 4)
    await memory_db.store_interaction(user_id, msg.text, "user", intent)
    await memory_db.store_interaction(user_id, reply, "assistant", intent)

    return ChatResponse(
        reply=reply,
        intent=intent,
        timestamp=datetime.now().isoformat(),
        suggestions=suggestions
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)
