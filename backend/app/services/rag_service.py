import io
import logging
from typing import List, Optional
import fitz  # pymupdf
from langchain_text_splitters import RecursiveCharacterTextSplitter
from openai import OpenAI
from pinecone import Pinecone
from app.config import settings

logger = logging.getLogger("rag_service")

from dotenv import load_dotenv
load_dotenv()

# Initialize clients
openai_client = OpenAI(api_key=settings.openai_api_key)
pc = Pinecone(api_key=settings.pinecone_api_key)

EMBEDDING_MODEL = "text-embedding-3-small"
CHAT_MODEL = "gpt-4o-mini"
PINECONE_INDEX = settings.pinecone_index_name

SYSTEM_PROMPT = """You are a health assistant for the Smart Health Monitoring System. 
You ONLY answer health-related questions. If the question is not about health, medicine, wellness, 
nutrition, fitness, or medical conditions, respond EXACTLY with: 
'I can only assist with health-related queries.'

Use the provided context from medical documents to answer questions accurately.
Do NOT fabricate medical information. If the context doesn't contain enough information, 
say so honestly. Always recommend consulting a real doctor for serious concerns."""

PREMADE_QUESTIONS = [
    "What are the normal ranges for heart rate?",
    "How can I improve my cardiovascular health?",
    "What does elevated body temperature indicate?",
    "What is a healthy BMI range?",
    "How does stress affect heart rate?",
    "What are signs of dehydration?",
]

def get_index():
    return pc.Index(PINECONE_INDEX)

def embed_text(text: str) -> List[float]:
    response = openai_client.embeddings.create(
        input=text,
        model=EMBEDDING_MODEL
    )
    return response.data[0].embedding

def extract_text_from_pdf(file_bytes: bytes) -> str:
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    text = ""
    for page in doc:
        text += page.get_text()
    doc.close()
    return text

def chunk_text(text: str) -> List[str]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=50,
        separators=["\n\n", "\n", ". ", " ", ""]
    )
    return splitter.split_text(text)

async def ingest_pdf(file_bytes: bytes, doc_id: str) -> int:
    """Extract, chunk, embed, and upsert PDF content to Pinecone. Returns chunk count."""
    text = extract_text_from_pdf(file_bytes)
    chunks = chunk_text(text)
    
    if not chunks:
        return 0
    
    index = get_index()
    namespace = f"doc_{doc_id}"
    
    vectors = []
    for i, chunk in enumerate(chunks):
        embedding = embed_text(chunk)
        vectors.append({
            "id": f"{doc_id}_chunk_{i}",
            "values": embedding,
            "metadata": {"chunk_text": chunk, "doc_id": doc_id}
        })
    
    # Upsert in batches of 100
    batch_size = 100
    for i in range(0, len(vectors), batch_size):
        batch = vectors[i:i + batch_size]
        index.upsert(vectors=batch, namespace=namespace)
    
    logger.info(f"Ingested {len(chunks)} chunks for doc {doc_id}")
    return len(chunks)

async def delete_document(doc_id: str):
    """Delete all vectors for a document from Pinecone."""
    index = get_index()
    namespace = f"doc_{doc_id}"
    index.delete(delete_all=True, namespace=namespace)
    logger.info(f"Deleted vectors for doc {doc_id}")

async def retrieve(query: str, top_k: int = 5) -> List[str]:
    """Retrieve relevant chunks from Pinecone."""
    try:
        query_embedding = embed_text(query)
        index = get_index()
        
        results = index.query(
            vector=query_embedding,
            top_k=top_k,
            include_metadata=True
        )
        
        chunks = []
        matches = getattr(results, 'matches', None) or results.get("matches", []) if isinstance(results, dict) else []
        if hasattr(results, 'matches'):
            matches = results.matches
        
        for match in matches:
            meta = getattr(match, 'metadata', None) or (match.get('metadata', {}) if isinstance(match, dict) else {})
            ct = meta.get("chunk_text", "") if isinstance(meta, dict) else getattr(meta, 'chunk_text', "")
            if ct:
                chunks.append(ct)
        
        return chunks
    except Exception as e:
        logger.error(f"Retrieve error: {e}")
        return []

async def generate(query: str, chunks: List[str], vitals: Optional[dict] = None) -> str:
    """Generate an answer using retrieved context and optionally patient vitals."""
    context = "\n\n---\n\n".join(chunks) if chunks else "No relevant documents found."
    
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    
    user_content = f"Context from medical documents:\n{context}\n\n"
    
    if vitals:
        user_content += f"Patient's current vitals — HR: {vitals.get('heart_rate', 'N/A')} bpm, Temp: {vitals.get('temperature', 'N/A')}°C\n\n"
    
    user_content += f"Patient's question: {query}"
    
    messages.append({"role": "user", "content": user_content})
    
    response = openai_client.chat.completions.create(
        model=CHAT_MODEL,
        messages=messages,
        max_tokens=500,
        temperature=0.3
    )
    
    return response.choices[0].message.content
