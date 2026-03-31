from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.services.sensor_simulator import start_simulator, stop_simulator

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await init_db()
    start_simulator()
    yield
    # Shutdown
    stop_simulator()

app = FastAPI(title="Smart Health Monitoring System", lifespan=lifespan)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.routers import auth, admin, patient, consultant, rag
from app.websockets import vitals_ws, chat_ws

import logging
import time
from fastapi import Request

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("api")

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    duration = round((time.time() - start) * 1000, 1)
    logger.info(f"{request.method} {request.url.path} → {response.status_code} ({duration}ms)")
    return response

@app.get("/health")
async def health_check():
    return {"status": "ok", "db": "connected"}

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(patient.router)
app.include_router(consultant.router)
app.include_router(rag.router)
app.include_router(vitals_ws.router)
app.include_router(chat_ws.router)

