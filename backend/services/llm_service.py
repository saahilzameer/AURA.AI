from transformers import pipeline
import torch
import os

class LocalLLM:
    def __init__(self, model_id="TinyLlama/TinyLlama-1.1B-Chat-v1.0"):
        self.model_id = model_id
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"Loading local LLM ({model_id}) on {self.device}...")
        
        # We use a pipeline for simplicity in Phase 3
        # In a production environment, we'd use llama.cpp or vLLM for optimization
        self.generator = pipeline(
            "text-generation",
            model=model_id,
            torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
            device_map="auto"
        )

    def generate_response(self, prompt: str, context: str = ""):
        """Generates a response using the local open-source model."""
        
        # Simple RAG-style prompt construction
        full_prompt = f"""
        <|system|>
        You are AURA, a kind and simple mental wellness assistant. 
        Always be concise (max 2 sentences).
        Past context for reference: {context}
        </s>
        <|user|>
        {prompt}
        </s>
        <|assistant|>
        """
        
        outputs = self.generator(
            full_prompt,
            max_new_tokens=64,
            do_sample=True,
            temperature=0.7,
            top_k=50,
            top_p=0.95
        )
        
        response = outputs[0]["generated_text"].split("<|assistant|>")[-1].strip()
        return response

# Lazy loader to avoid overhead if not used
_llm = None
def get_llm():
    global _llm
    if _llm is None:
        _llm = LocalLLM()
    return _llm
