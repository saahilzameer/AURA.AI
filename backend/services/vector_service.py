import chromadb
from chromadb.utils import embedding_functions
import os
from datetime import datetime

class MemoryDB:
    def __init__(self, db_path="./chroma_db"):
        self.client = chromadb.PersistentClient(path=db_path)
        # Using a standard open-source embedding model
        self.embed_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"
        )
        self.collection = self.client.get_or_create_collection(
            name="aura_memory",
            embedding_function=self.embed_fn,
            metadata={"hnsw:space": "cosine"}
        )

    async def store_interaction(self, user_id: str, text: str, role: str, intent: str = "general"):
        """Stores a chat message in the local vector database."""
        timestamp = datetime.now().isoformat()
        doc_id = f"{user_id}_{int(datetime.now().timestamp() * 1000)}"
        
        self.collection.add(
            ids=[doc_id],
            documents=[text],
            metadatas=[{
                "user_id": user_id,
                "role": role,
                "intent": intent,
                "timestamp": timestamp
            }]
        )

    async def get_context(self, user_id: str, query: str, limit: int = 3):
        """Retrieves semantically similar past interactions for context."""
        results = self.collection.query(
            query_texts=[query],
            n_results=limit,
            where={"user_id": user_id}
        )
        
        if not results['documents'][0]:
            return ""
            
        # Format as a simple string for the LLM/Decision engine
        context = "\n".join([
            f"{m['role']}: {d}" 
            for d, m in zip(results['documents'][0], results['metadatas'][0])
        ])
        return context

# Singleton instance
memory_db = MemoryDB()
