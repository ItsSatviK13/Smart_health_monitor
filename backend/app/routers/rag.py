from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel
from beanie import PydanticObjectId
from app.models.user import User
from app.models.rag_document import RagDocument
from app.models.vitals import VitalsLog
from app.dependencies.auth import get_current_user, require_admin
import logging

logger = logging.getLogger("rag_router")

router = APIRouter(tags=["rag"])

# ─── Admin PDF Management ───

@router.post("/admin/{id}/rag/upload")
async def upload_pdf(id: PydanticObjectId, file: UploadFile = File(...), current_user: User = Depends(require_admin)):
    if current_user.id != id:
        raise HTTPException(status_code=403)
    
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    # Create doc record
    doc = RagDocument(filename=file.filename, status="processing")
    await doc.insert()
    
    try:
        from app.services import rag_service
        file_bytes = await file.read()
        chunk_count = await rag_service.ingest_pdf(file_bytes, str(doc.id))
        doc.status = "ready"
        doc.chunk_count = chunk_count
        await doc.save()
        return {"message": f"Uploaded and indexed {chunk_count} chunks", "doc_id": str(doc.id)}
    except Exception as e:
        logger.error(f"PDF processing error: {e}", exc_info=True)
        doc.status = "failed"
        doc.error_message = str(e)
        await doc.save()
        raise HTTPException(status_code=500, detail=f"Failed to process PDF: {str(e)}")

@router.get("/admin/{id}/rag/documents")
async def list_documents(id: PydanticObjectId, current_user: User = Depends(require_admin)):
    if current_user.id != id:
        raise HTTPException(status_code=403)
    
    docs = await RagDocument.find_all().sort("-uploaded_at").to_list()
    return [{
        "id": str(d.id),
        "filename": d.filename,
        "status": d.status,
        "chunk_count": d.chunk_count,
        "uploaded_at": d.uploaded_at,
        "error_message": d.error_message
    } for d in docs]

@router.delete("/admin/{id}/rag/documents/{doc_id}")
async def delete_document(id: PydanticObjectId, doc_id: PydanticObjectId, current_user: User = Depends(require_admin)):
    if current_user.id != id:
        raise HTTPException(status_code=403)
    
    doc = await RagDocument.get(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    try:
        from app.services import rag_service
        await rag_service.delete_document(str(doc_id))
    except Exception:
        pass
    
    await doc.delete()
    return {"message": "Document deleted"}

# ─── RAG Chat ───

class ChatRequest(BaseModel):
    query: str
    include_vitals: bool = False

@router.post("/rag/chat")
async def rag_chat(body: ChatRequest, current_user: User = Depends(get_current_user)):
    try:
        from app.services import rag_service
        
        vitals_data = None
        if body.include_vitals:
            latest = await VitalsLog.find(
                VitalsLog.patient_id.id == current_user.id
            ).sort("-recorded_at").limit(1).to_list()
            
            if latest:
                vitals_data = {
                    "heart_rate": latest[0].heart_rate,
                    "temperature": latest[0].temperature
                }
        
        chunks = await rag_service.retrieve(body.query)
        answer = await rag_service.generate(body.query, chunks, vitals_data)
        
        return {"answer": answer, "chunks_used": len(chunks)}
    except Exception as e:
        logger.error(f"RAG chat error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"AI processing error: {str(e)}")

@router.get("/rag/premade-questions")
async def get_premade_questions(current_user: User = Depends(get_current_user)):
    from app.services import rag_service
    return rag_service.PREMADE_QUESTIONS
