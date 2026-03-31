# Smart Health Monitoring System — Planning Document

## Project Overview

A full-stack health monitoring platform with three user roles (Admin, Consultant, Patient), real-time vitals simulation, persistent chat, and a RAG-based AI chatbot restricted to health-domain queries.

---

## Tech Stack

### Backend (Python)
- **Framework:** FastAPI
- **Primary Database:** MongoDB Atlas (cloud) via `motor` (async driver) + `beanie` (ODM)
- **Vector Store:** Pinecone (cloud) — for RAG embeddings
- **Cache / Pub-Sub:** Redis Cloud (Upstash free tier) — JWT blacklist, WebSocket pub/sub
- **Auth:** JWT (access + refresh tokens), bcrypt for hashing
- **Real-time:** WebSockets (FastAPI native) for chat and vitals streaming
- **RAG Pipeline:** LangChain + Pinecone + OpenAI embeddings (`text-embedding-3-small`) + LLM for generation
- **PDF Ingestion:** PyMuPDF (`fitz`) + LangChain document loaders
- **Sensor Simulation:** APScheduler background task generating synthetic heartrate, SpO2, temperature
- **File Storage:** Cloudinary or AWS S3 (chat attachments, avatars, PDF source files)
- **Task Queue:** Celery + Redis (for heavy PDF embedding jobs)

### Frontend (React + JSX + Node)
- **Framework:** React 18 (Vite)
- **Routing:** React Router v6
- **State Management:** Zustand
- **UI Library:** shadcn/ui + Tailwind CSS
- **Charts:** Recharts
- **Real-time:** Native WebSocket API
- **HTTP Client:** Axios
- **Forms:** React Hook Form + Zod validation
- **Table:** TanStack Table v8 (pagination built-in)

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          React Frontend                             │
│   /admin    /consultant    /patient    /login    /signup            │
└────────────────────────┬────────────────────────────────────────────┘
                         │ HTTPS / WSS
┌────────────────────────▼────────────────────────────────────────────┐
│                       FastAPI Backend                               │
│                                                                     │
│   Auth Routes   Admin Routes   Consultant Routes   Patient Routes   │
│         │             │               │                  │          │
│         └─────────────┴───────────────┴──────────────────┘          │
│                               │                                     │
│          ┌────────────────────┼──────────────────────┐              │
│          ▼                    ▼                      ▼              │
│   MongoDB Atlas           Redis Cloud           Pinecone            │
│   (users, vitals,         (JWT blacklist,       (document           │
│    messages, etc.)         WS pub/sub)           embeddings)        │
│                               │                                     │
│          RAG Service ◄────────┘    Sensor Simulator                 │
│     (LangChain + LLM)             (APScheduler)                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Cloud Services Summary

| Service | Purpose | Tier |
|---|---|---|
| **MongoDB Atlas** | All application documents | Free M0 (512MB) → scale as needed |
| **Pinecone** | Vector embeddings for RAG | Free (1 index, 100k vectors) |
| **Redis Cloud / Upstash** | JWT blacklist, WS pub/sub | Free tier |
| **Cloudinary / AWS S3** | File uploads (PDFs, avatars, chat attachments) | Free tier / pay-as-you-go |
| **OpenAI API** | Embeddings + LLM generation | Pay-as-you-go |

---

## MongoDB Collections & Document Schemas

MongoDB uses **documents** (not tables). All `_id` fields are MongoDB `ObjectId`. Cross-collection references store `ObjectId` values as fields (no foreign key constraints — enforced in application logic).

---

### `users`
```json
{
  "_id": "ObjectId",
  "email": "string (unique, indexed)",
  "password_hash": "string",
  "role": "admin | consultant | patient",
  "is_active": true,
  "created_at": "ISODate",
  "updated_at": "ISODate"
}
```

### `admin_profiles`
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId → users",
  "name": "string",
  "permissions": ["manage_users", "manage_rag", "view_analytics"]
}
```

### `consultant_profiles`
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId → users",
  "name": "string",
  "specialization": "string",
  "license_number": "string",
  "bio": "string",
  "avatar_url": "string",
  "approval_status": "pending | approved | rejected",
  "active_patient_count": 0
}
```

### `patient_profiles`
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId → users",
  "name": "string",
  "dob": "ISODate",
  "gender": "male | female | other",
  "height_cm": 170.0,
  "weight_kg": 70.0,
  "bmi": 24.2,
  "avatar_url": "string"
}
```
> **BMI:** Computed in the Python service layer on every profile save: `weight_kg / (height_cm / 100) ** 2`. The result is written back to the document as a plain field.

### `vitals`
```json
{
  "_id": "ObjectId",
  "patient_id": "ObjectId → users",
  "heartrate": 72,
  "spo2": 98,
  "temperature": 36.6,
  "recorded_at": "ISODate"
}
```
> Index: `{ patient_id: 1, recorded_at: -1 }` — fast time-ordered pagination.

### `medical_history`
```json
{
  "_id": "ObjectId",
  "patient_id": "ObjectId → users",
  "entry_type": "diagnosis | medication | allergy | surgery | note",
  "title": "string",
  "description": "string",
  "date": "ISODate",
  "attachments": ["url1", "url2"],
  "is_deleted": false,
  "created_at": "ISODate",
  "updated_at": "ISODate"
}
```

### `connections`
```json
{
  "_id": "ObjectId",
  "patient_id": "ObjectId → users",
  "consultant_id": "ObjectId → users",
  "status": "pending | active | terminated",
  "requested_at": "ISODate",
  "responded_at": "ISODate | null",
  "terminated_at": "ISODate | null"
}
```
> Indexes: `{ patient_id: 1, status: 1 }` and `{ consultant_id: 1, status: 1 }`

### `messages`
```json
{
  "_id": "ObjectId",
  "connection_id": "ObjectId → connections (null for bot messages)",
  "sender_id": "ObjectId → users",
  "receiver_id": "ObjectId → users (null for bot)",
  "content": "string",
  "attachments": [
    { "url": "string", "filename": "string", "mime_type": "string" }
  ],
  "is_bot_msg": false,
  "sent_at": "ISODate",
  "is_read": false
}
```
> Index: `{ connection_id: 1, sent_at: -1 }` — paginated chat history.

### `rag_documents`
```json
{
  "_id": "ObjectId",
  "filename": "string",
  "storage_url": "string",
  "uploaded_by": "ObjectId → users (admin)",
  "chunk_count": 42,
  "pinecone_namespace": "doc_<_id>",
  "status": "processing | ready | failed",
  "uploaded_at": "ISODate",
  "embedded_at": "ISODate | null"
}
```

### `signup_requests`
```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId → users",
  "role": "consultant",
  "status": "pending | approved | rejected",
  "reviewed_by": "ObjectId → users (admin) | null",
  "reviewed_at": "ISODate | null",
  "created_at": "ISODate"
}
```

### `premade_questions`
```json
{
  "_id": "ObjectId",
  "question": "What does my current heart rate indicate?",
  "category": "vitals | general | nutrition | symptoms",
  "is_active": true
}
```

---

## Pinecone Index Design

| Setting | Value |
|---|---|
| Index name | `health-rag` |
| Dimensions | `1536` (OpenAI `text-embedding-3-small`) |
| Metric | `cosine` |
| Namespace strategy | One namespace per uploaded PDF: `doc_{rag_document_id}` |

**Vector upsert shape:**
```json
{
  "id": "doc_{doc_id}_chunk_{n}",
  "values": [0.023, "...1536 floats"],
  "metadata": {
    "rag_document_id": "...",
    "filename": "who-guidelines.pdf",
    "chunk_text": "...the actual text chunk...",
    "chunk_index": 3
  }
}
```

**Retrieval flow:** embed query → `query(top_k=5, namespace="doc_*")` → extract `chunk_text` from metadata → build LLM prompt.

**Deletion:** when admin removes a doc, call `delete(delete_all=True, namespace="doc_{id}")` on Pinecone → wipe `rag_documents` entry from MongoDB.

---

## Role-Based Access Control (RBAC)

| Endpoint Prefix | Allowed Roles | JWT Claim Checked |
|---|---|---|
| `/admin/{id}/...` | Admin only | `role == "admin"` |
| `/consultant/{id}/...` | Consultant (own id) + Admin | `role == "consultant"` |
| `/patient/{id}/...` | Patient (own id) + connected Consultant + Admin | `role == "patient"` |
| `/auth/...` | Public | — |
| `/chat/...` | Authenticated + active connection member | connection lookup |
| `/rag/...` | Authenticated patients + admins | — |

---

## Module Breakdown

### 1. Authentication & Authorization
- Patient signup → creates `users` doc + `patient_profiles` doc
- Consultant signup → creates `users` doc + `consultant_profiles` doc + `signup_requests` doc (`status=pending`)
- Admin approves consultant → sets `users.is_active=true` + `consultant_profiles.approval_status=approved` + `signup_requests.status=approved`
- JWT login for all roles; refresh token rotation; blacklisted tokens stored in Redis with TTL
- Password reset via emailed one-time token

### 2. Admin Module
- Dashboard analytics via MongoDB aggregation pipelines (counts, summaries)
- User management: list all users, toggle `is_active`, create new admin accounts
- Consultant approval queue: list pending `signup_requests`, approve/reject
- Connection oversight: list all `connections` docs with populated user names
- RAG doc management: upload PDF → S3 → Celery embed task → monitor `rag_documents` status

### 3. Consultant Module
- Profile CRUD
- Connection inbox: pending requests, accept (enforcing ≤15 active patients) / reject
- Patient list: all active connections → patient profiles + latest vitals
- Per-patient detail: vitals history (chart + paginated table), medical history (paginated)
- Persistent chat (scoped to `connection_id`, paginated)
- View file attachments shared by patients in chat

### 4. Patient Module
- Profile CRUD (height/weight → BMI recalculated and stored on every save)
- Medical history CRUD
- Dashboard: latest `vitals` doc + `bmi` from profile
- Consultant discovery, connection request (one active/pending enforced)
- Connection termination
- Persistent chat + file uploads in chat
- RAG bot interface with pre-made question buttons and vitals context toggle

### 5. Sensor Simulation
- APScheduler job every 30s
- For each patient with an active connection (or all patients), generate vitals via bounded random walk
- Insert into `vitals` collection
- Publish to Redis channel `vitals:{patient_id}` → picked up by WS handler

### 6. RAG Chatbot
- PDF upload → Celery: PyMuPDF extract → LangChain chunk → OpenAI embed → Pinecone upsert → update MongoDB `rag_documents`
- Query: embed → Pinecone search → retrieve chunks → build prompt with domain guard → LLM → return answer
- Domain guard in system prompt; vitals context optionally prepended
- Pre-made questions served from `premade_questions` collection

### 7. Real-time Chat
- WS rooms keyed by `connection_id`; Redis pub/sub bridges multiple server instances
- Every message persisted to `messages` collection immediately
- REST endpoint to fetch paginated history; WS for live new messages
- File attachments uploaded via REST, URLs stored in message documents

---

## API Design Summary

### Auth
```
POST /auth/signup/patient
POST /auth/signup/consultant
POST /auth/login
POST /auth/logout
POST /auth/refresh
POST /auth/forgot-password
POST /auth/reset-password
```

### Admin
```
GET    /admin/{id}/dashboard
GET    /admin/{id}/users
PATCH  /admin/{id}/users/{user_id}/toggle-status
GET    /admin/{id}/signup-requests
PATCH  /admin/{id}/signup-requests/{req_id}/review
GET    /admin/{id}/connections
POST   /admin/{id}/admins
POST   /admin/{id}/rag/upload
GET    /admin/{id}/rag/documents
DELETE /admin/{id}/rag/documents/{doc_id}
```

### Consultant
```
GET    /consultant/{id}/profile
PUT    /consultant/{id}/profile
GET    /consultant/{id}/dashboard
GET    /consultant/{id}/connections
PATCH  /consultant/{id}/connections/{conn_id}/respond
GET    /consultant/{id}/patients/{patient_id}/vitals
GET    /consultant/{id}/patients/{patient_id}/history
GET    /consultant/{id}/chat/{connection_id}
WS     /ws/chat/{connection_id}
```

### Patient
```
GET    /patient/{id}/profile
PUT    /patient/{id}/profile
GET    /patient/{id}/dashboard
GET    /patient/{id}/vitals
GET    /patient/{id}/vitals/chart
GET    /patient/{id}/history
POST   /patient/{id}/history
PUT    /patient/{id}/history/{entry_id}
DELETE /patient/{id}/history/{entry_id}
GET    /patient/{id}/consultants/search
POST   /patient/{id}/connections
DELETE /patient/{id}/connections/{conn_id}
GET    /patient/{id}/chat/{connection_id}
WS     /ws/chat/{connection_id}
WS     /ws/vitals/{patient_id}
```

### RAG
```
POST   /rag/chat
GET    /rag/premade-questions
```

---

## Frontend Routes

```
/                         → redirect by role
/login
/signup/patient
/signup/consultant

/admin/dashboard
/admin/users
/admin/connections
/admin/signup-requests
/admin/rag

/consultant/dashboard
/consultant/profile
/consultant/patients
/consultant/patients/:patientId/vitals
/consultant/patients/:patientId/history
/consultant/chat/:connectionId

/patient/dashboard
/patient/profile
/patient/history
/patient/vitals
/patient/consultants
/patient/chat/:connectionId
/patient/bot
```

---

## Security Considerations

- All routes except `/auth/*` require valid JWT
- Role guards enforced at FastAPI dependency layer (not just frontend)
- Consultant data access: `connections` collection queried server-side before returning any patient data
- Bot domain guard via LLM system prompt
- File uploads: MIME type + size validation (max 10MB)
- Admin approval gate: `approval_status != approved` → 403
- CORS restricted to frontend origin only
- Rate limiting via `slowapi` on `/rag/chat` and `/auth/*`
- MongoDB Atlas: IP allowlist + Atlas connection string in env vars only (never hardcoded)
- Pinecone API key in env vars only

---

## Development Phases

| Phase | Scope |
|---|---|
| Phase 1 | MongoDB Atlas + Beanie setup, all collection models, auth (signup/login/JWT/Redis blacklist), role guards |
| Phase 2 | Admin module (user mgmt, approval queue, toggles, analytics aggregations) |
| Phase 3 | Patient module (profile + BMI, vitals, history, dashboard) |
| Phase 4 | Consultant module (profile, patient views, connection flow, 15-cap) |
| Phase 5 | Real-time: sensor simulation, vitals WS, chat WS, Redis pub/sub |
| Phase 6 | RAG chatbot (Pinecone index, PDF ingestion pipeline, query flow, domain guard) |
| Phase 7 | Frontend: auth pages, admin UI, patient UI, consultant UI |
| Phase 8 | Frontend: chat UI, bot UI, charts, paginated tables |
| Phase 9 | Testing (unit, integration, WS, E2E) |


---

## Folder Structure

```
smart-health/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py              ← pydantic BaseSettings, loads .env
│   │   ├── database.py            ← motor client init + beanie document registration
│   │   ├── models/                ← Beanie Document classes (MongoDB collections)
│   │   │   ├── user.py
│   │   │   ├── consultant_profile.py
│   │   │   ├── patient_profile.py
│   │   │   ├── vitals.py
│   │   │   ├── connection.py
│   │   │   ├── message.py
│   │   │   ├── medical_history.py
│   │   │   ├── rag_document.py
│   │   │   ├── signup_request.py
│   │   │   └── premade_question.py
│   │   ├── schemas/               ← Pydantic request/response models (not DB models)
│   │   │   ├── auth.py
│   │   │   ├── admin.py
│   │   │   ├── consultant.py
│   │   │   ├── patient.py
│   │   │   └── rag.py
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── admin.py
│   │   │   ├── consultant.py
│   │   │   ├── patient.py
│   │   │   ├── chat.py
│   │   │   └── rag.py
│   │   ├── services/
│   │   │   ├── auth_service.py
│   │   │   ├── admin_service.py
│   │   │   ├── consultant_service.py
│   │   │   ├── patient_service.py
│   │   │   ├── chat_service.py
│   │   │   ├── sensor_simulator.py
│   │   │   └── rag_service.py
│   │   ├── dependencies/
│   │   │   ├── auth.py            ← JWT decode, get_current_user
│   │   │   └── connection.py      ← require_active_connection
│   │   ├── websockets/
│   │   │   ├── chat.py
│   │   │   └── vitals.py
│   │   └── tasks/
│   │       └── embed_pdf.py       ← Celery: PDF → chunks → Pinecone upsert
│   ├── tests/
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── routes/
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   ├── admin/
│   │   │   ├── consultant/
│   │   │   └── patient/
│   │   ├── components/
│   │   │   ├── shared/
│   │   │   ├── charts/
│   │   │   ├── tables/
│   │   │   ├── chat/
│   │   │   └── vitals/
│   │   ├── hooks/
│   │   ├── store/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.js
│

```

---

## Key `.env` Variables

```env
# MongoDB Atlas
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/smart_health

# Pinecone
PINECONE_API_KEY=pc-...
PINECONE_INDEX_NAME=health-rag
PINECONE_ENVIRONMENT=us-east-1-aws

# OpenAI
OPENAI_API_KEY=sk-...

# Redis (Upstash or Redis Cloud)
REDIS_URL=rediss://:password@host:port

# JWT
JWT_SECRET=your_secret_here
JWT_ACCESS_EXPIRE_MINUTES=30
JWT_REFRESH_EXPIRE_DAYS=7

# File Storage (Cloudinary example)
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

# App
FRONTEND_ORIGIN=http://localhost:5173
ENVIRONMENT=development
```