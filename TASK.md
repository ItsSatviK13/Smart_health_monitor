# Smart Health Monitoring System — Task Tracker

> Legend: `[ ]` = To Do · `[~]` = In Progress · `[x]` = Done
> Priority: 🔴 Critical · 🟡 High · 🟢 Normal

---

## Phase 1 — Foundation: MongoDB Atlas, Beanie ODM, Auth, Role Guards

### Backend — Cloud DB Setup
- [ ] 🔴 Create MongoDB Atlas cluster (free M0), create `smart_health` database, whitelist dev IP
- [ ] 🔴 Install dependencies: `motor`, `beanie`, `fastapi`, `pydantic-settings`, `python-jose`, `bcrypt`, `redis`, `celery`
- [ ] 🔴 Configure `config.py` with pydantic `BaseSettings` — load all env vars from `.env`
- [ ] 🔴 Create `database.py` — init `motor` async client, call `init_beanie()` with all Document models on app startup

### Backend — Beanie Document Models
- [ ] 🔴 Create `models/user.py` — fields: email (unique indexed), password_hash, role enum, is_active, created_at, updated_at
- [ ] 🔴 Create `models/admin_profile.py` — user_id (Link), name, permissions list
- [ ] 🔴 Create `models/consultant_profile.py` — user_id, name, specialization, license_number, bio, avatar_url, approval_status enum, active_patient_count
- [ ] 🔴 Create `models/patient_profile.py` — user_id, name, dob, gender, height_cm, weight_kg, bmi (float), avatar_url
- [ ] 🔴 Create `models/signup_request.py` — user_id, role, status enum, reviewed_by, reviewed_at, created_at
- [ ] 🔴 Define MongoDB indexes in each model's `Settings` inner class (e.g., unique email on `users`)
- [ ] 🔴 Register all models in `init_beanie()` call

### Backend — Auth Routes
- [ ] 🔴 `POST /auth/signup/patient` — validate body, hash password, insert `users` + `patient_profiles` docs
- [ ] 🔴 `POST /auth/signup/consultant` — validate body, hash password, insert `users` (`is_active=False`) + `consultant_profiles` (`approval_status=pending`) + `signup_requests` docs
- [ ] 🔴 `POST /auth/login` — fetch user by email, verify bcrypt hash, check `is_active`, return signed JWT access + refresh tokens
- [ ] 🔴 `POST /auth/refresh` — verify refresh token, issue new access token, rotate refresh token
- [ ] 🔴 `POST /auth/logout` — store access token JTI in Redis with TTL = remaining token lifetime (blacklist)
- [ ] 🟡 `POST /auth/forgot-password` — generate one-time token, store in Redis with 15min TTL, send email
- [ ] 🟡 `POST /auth/reset-password` — validate token from Redis, update `password_hash` in `users` doc

### Backend — Auth Dependencies
- [ ] 🔴 `dependencies/auth.py`: `get_current_user` — decode JWT, check Redis blacklist, fetch user from MongoDB
- [ ] 🔴 Role guard: `require_admin` — raises 403 if `user.role != "admin"`
- [ ] 🔴 Role guard: `require_consultant` — raises 403 if `user.role != "consultant"` (+ admin bypass)
- [ ] 🔴 Role guard: `require_patient` — raises 403 if `user.role != "patient"` (+ admin bypass)
- [ ] 🔴 `dependencies/connection.py`: `require_active_connection(connection_id)` — query `connections` collection, verify requester is a member and status is `active`
- [ ] 🟡 Seed script: insert first admin `users` + `admin_profiles` doc via CLI

### Frontend
- [ ] 🔴 Initialize Vite + React project, configure Tailwind CSS + shadcn/ui
- [ ] 🔴 Set up React Router v6 with all route paths defined
- [ ] 🔴 Set up Zustand store: `authStore` (user object, accessToken, role)
- [ ] 🔴 Build `/signup/patient` — form: name, email, password, DOB, gender, height, weight; React Hook Form + Zod
- [ ] 🔴 Build `/signup/consultant` — form: name, email, password, specialization, license number, bio; React Hook Form + Zod
- [ ] 🔴 Build `/login` — email + password form; on success store token + redirect by role
- [ ] 🔴 Axios instance: attach `Authorization: Bearer <token>` header to all requests
- [ ] 🔴 Axios interceptor: on 401 response, call `/auth/refresh` silently, retry original request
- [ ] 🔴 Protected route component: redirect to `/login` if no valid token in store
- [ ] 🔴 Role route guard: redirect to correct dashboard (`/admin/dashboard`, `/consultant/dashboard`, `/patient/dashboard`) based on role
- [ ] 🟡 "Awaiting approval" screen: shown after consultant signup / on login if `approval_status=pending`

---

## Phase 2 — Admin Module

### Backend
- [ ] 🔴 `GET /admin/{id}/dashboard` — MongoDB aggregation: count users by role, count active connections, count pending signup_requests, latest vitals summary
- [ ] 🔴 `GET /admin/{id}/users` — paginated query on `users` collection; support filter by role, is_active; populate profile name via aggregation `$lookup`
- [ ] 🔴 `PATCH /admin/{id}/users/{user_id}/toggle-status` — flip `is_active` field on `users` doc; return updated doc
- [ ] 🔴 `GET /admin/{id}/signup-requests` — query `signup_requests` where `status=pending`; `$lookup` to join `consultant_profiles` for display fields
- [ ] 🔴 `PATCH /admin/{id}/signup-requests/{req_id}/review` — body: `{action: "approve"|"reject"}`; on approve: set `users.is_active=true`, `consultant_profiles.approval_status=approved`, `signup_requests.status=approved`; on reject: set status=rejected only
- [ ] 🔴 `GET /admin/{id}/connections` — query all `connections` docs; `$lookup` patient and consultant names
- [ ] 🔴 `POST /admin/{id}/admins` — create new `users` doc (role=admin) + `admin_profiles` doc
- [ ] 🟡 Write audit log helper: record admin action, target user_id, timestamp into an `audit_logs` collection

### Frontend
- [ ] 🔴 Admin layout shell: sidebar with nav links (Dashboard, Users, Connections, Approvals, RAG Documents)
- [ ] 🔴 `/admin/dashboard` — stat tiles (total users, active connections, pending approvals) + line/bar charts (Recharts)
- [ ] 🔴 `/admin/users` — TanStack Table with server-side pagination, role + status filters, toggle-status button per row
- [ ] 🔴 `/admin/signup-requests` — card list of pending consultants; Approve / Reject buttons; optimistic UI update
- [ ] 🔴 `/admin/connections` — table: patient name, consultant name, status, requested date, responded date
- [ ] 🟡 "Create Admin" modal form accessible from `/admin/users` page

---

## Phase 3 — Patient Module

### Backend
- [ ] 🔴 `GET /patient/{id}/profile` — fetch `patient_profiles` doc by user_id; include BMI field
- [ ] 🔴 `PUT /patient/{id}/profile` — update `patient_profiles` doc; recalculate and store `bmi = weight_kg / (height_cm / 100) ** 2` before saving
- [ ] 🔴 `GET /patient/{id}/dashboard` — fetch latest `vitals` doc by `{ patient_id, recorded_at: -1 }` limit 1; return with bmi from profile
- [ ] 🔴 Create `models/vitals.py` — patient_id, heartrate, spo2, temperature, recorded_at; add compound index `{ patient_id: 1, recorded_at: -1 }`
- [ ] 🔴 `GET /patient/{id}/vitals` — paginated: query `vitals` with skip/limit, filter by optional date range; return total count for pagination
- [ ] 🔴 `GET /patient/{id}/vitals/chart` — query `vitals` for last N hours/days, return time-bucketed aggregation suitable for Recharts
- [ ] 🔴 Create `models/medical_history.py` — patient_id, entry_type, title, description, date, attachments, is_deleted, timestamps; index `{ patient_id: 1, date: -1 }`
- [ ] 🔴 `GET /patient/{id}/history` — paginated query; filter `is_deleted=false`
- [ ] 🔴 `POST /patient/{id}/history` — insert new `medical_history` doc
- [ ] 🔴 `PUT /patient/{id}/history/{entry_id}` — update doc; verify `patient_id` matches (owner check)
- [ ] 🔴 `DELETE /patient/{id}/history/{entry_id}` — soft delete: set `is_deleted=true`

### Frontend
- [ ] 🔴 Patient layout shell: sidebar (Dashboard, Vitals, History, Consultants, Chat, Bot)
- [ ] 🔴 `/patient/dashboard` — 4 stat tiles: Heartrate, SpO2, Temperature, BMI; tiles update live via WebSocket
- [ ] 🔴 `/patient/vitals` — toggle switch: Chart view (Recharts `LineChart`, multi-series) / Table view (TanStack paginated); date range filter
- [ ] 🔴 `/patient/history` — TanStack paginated table; Add Entry modal (React Hook Form); Edit / Delete actions per row
- [ ] 🔴 `/patient/profile` — edit form (name, DOB, gender, height, weight, avatar upload); show calculated BMI preview

---

## Phase 4 — Consultant Module

### Backend
- [ ] 🔴 `GET /consultant/{id}/profile` — fetch `consultant_profiles` doc by user_id
- [ ] 🔴 `PUT /consultant/{id}/profile` — update bio, specialization, avatar_url
- [ ] 🔴 `GET /consultant/{id}/dashboard` — count active connections, count pending requests, patients-over-time chart data
- [ ] 🔴 Create `models/connection.py` — patient_id, consultant_id, status enum, timestamps; compound indexes on `{patient_id, status}` and `{consultant_id, status}`
- [ ] 🔴 `GET /consultant/{id}/connections` — query `connections` by consultant_id; `$lookup` to join patient names; support status filter
- [ ] 🔴 `PATCH /consultant/{id}/connections/{conn_id}/respond` — body: `{action: "accept"|"reject"}`; on accept: check `active_patient_count < 15`, set `status=active`, increment `consultant_profiles.active_patient_count`; on reject: set `status=terminated`
- [ ] 🔴 `GET /consultant/{id}/patients/{patient_id}/vitals` — call `require_active_connection` dependency first; return paginated vitals
- [ ] 🔴 `GET /consultant/{id}/patients/{patient_id}/history` — call `require_active_connection` first; return paginated history
- [ ] 🔴 Enforce 15-patient cap: before accepting a connection, count `connections` where `consultant_id=X AND status=active`; return 400 if >= 15

### Frontend
- [ ] 🔴 Consultant layout shell: sidebar (Dashboard, Patients, Requests, Chat, Profile)
- [ ] 🔴 `/consultant/dashboard` — stat tiles (connected patients, pending requests, capacity bar); Recharts chart of connections over time
- [ ] 🔴 `/consultant/patients` — list of connected patients with quick stats; click → patient detail page
- [ ] 🔴 Patient detail page — tabbed layout: Vitals tab (chart + table toggle, paginated) / History tab (paginated table)
- [ ] 🔴 Connection requests inbox — pending request cards; Accept (disabled if at 15 capacity) / Reject buttons
- [ ] 🔴 `/consultant/profile` — edit form (name, bio, specialization, avatar)

---

## Phase 5 — Real-time: Sensor Simulation, Vitals WS, Chat WS

### Backend — Sensor Simulator
- [ ] 🔴 `services/sensor_simulator.py` — APScheduler `AsyncScheduler`, job interval 30s
- [ ] 🔴 Job logic: fetch all `patient_profiles` user_ids (or only those with active connections); for each, generate vitals using bounded random walk (heartrate 60–100, spo2 95–100, temp 36.1–37.2)
- [ ] 🔴 Insert new `vitals` document into MongoDB for each patient
- [ ] 🔴 Publish JSON payload to Redis channel `vitals:{patient_id}` via `aioredis`
- [ ] 🔴 Register scheduler in FastAPI `lifespan` event (startup/shutdown)

### Backend — Vitals WebSocket
- [ ] 🔴 `websockets/vitals.py`: `WS /ws/vitals/{patient_id}` — authenticate JWT from WS query param; subscribe to Redis channel `vitals:{patient_id}`; push JSON updates to client; unsubscribe on disconnect

### Backend — Chat WebSocket & Messages
- [ ] 🔴 Create `models/message.py` — connection_id, sender_id, receiver_id, content, attachments array, is_bot_msg, sent_at, is_read; index `{ connection_id: 1, sent_at: -1 }`
- [ ] 🔴 `websockets/chat.py`: `WS /ws/chat/{connection_id}` — authenticate JWT; call `require_active_connection`; join Redis pub/sub room `chat:{connection_id}`
- [ ] 🔴 On WS message received: insert `messages` doc to MongoDB; publish to Redis channel; other participant's WS handler receives and forwards to their client
- [ ] 🔴 `GET /consultant/{id}/chat/{connection_id}` — paginated `messages` query, sorted `sent_at: -1`, newest-first
- [ ] 🔴 `GET /patient/{id}/chat/{connection_id}` — same, scoped to patient's connections
- [ ] 🔴 `POST /chat/{connection_id}/attachment` — upload file to Cloudinary/S3, return public URL; client includes URL in next message send
- [ ] 🟡 Mark messages as read: `PATCH /chat/{connection_id}/read` — set `is_read=true` on messages where receiver = current user

### Frontend — Vitals WebSocket
- [ ] 🔴 `hooks/useVitalsSocket.js` — open WS to `/ws/vitals/{patientId}` with JWT in query; on message parse JSON, update Zustand `vitalsStore`
- [ ] 🔴 Patient dashboard tiles consume `vitalsStore` — update values in real-time without page refresh

### Frontend — Chat UI
- [ ] 🔴 `components/chat/ChatWindow.jsx` — scrollable message list, input bar, send button, file attach button
- [ ] 🔴 `hooks/useChatSocket.js` — open WS to `/ws/chat/{connectionId}`; on message append to local message list; send message via WS
- [ ] 🔴 On `ChatWindow` mount: fetch paginated history via REST → set initial messages; then open WS for new messages; dedup by `_id`
- [ ] 🔴 `/patient/chat/:connectionId` page — wrap `ChatWindow` with patient layout
- [ ] 🔴 `/consultant/chat/:connectionId` page — wrap `ChatWindow` with consultant layout; show patient name in header
- [ ] 🔴 Render attachment files as downloadable links/thumbnails inside message bubbles
- [ ] 🟡 Unread message count badge on Chat nav item (from `is_read=false` count API)

---

## Phase 6 — RAG Chatbot (Pinecone + LangChain)

### Backend — Pinecone Setup
- [ ] 🔴 Create Pinecone account, create index `health-rag` (dimensions=1536, metric=cosine)
- [ ] 🔴 Install: `pinecone-client`, `langchain`, `langchain-openai`, `langchain-pinecone`, `pymupdf`, `celery`
- [ ] 🔴 `services/rag_service.py`: initialize Pinecone client and OpenAI embeddings on module load using env vars

### Backend — PDF Ingestion Pipeline
- [ ] 🔴 `POST /admin/{id}/rag/upload` — accept multipart PDF, upload to S3/Cloudinary, insert `rag_documents` doc with `status=processing`, enqueue Celery task with doc `_id`
- [ ] 🔴 `tasks/embed_pdf.py` Celery task:
  - Download PDF from storage URL using `requests`
  - Extract text with `pymupdf` (`fitz.open()`)
  - Chunk with LangChain `RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)`
  - Embed each chunk with `OpenAIEmbeddings(model="text-embedding-3-small")`
  - Upsert vectors into Pinecone under namespace `doc_{doc_id}` with metadata including `chunk_text`
  - Update `rag_documents` doc: `status=ready`, `chunk_count=N`, `embedded_at=now()`
  - On any failure: set `status=failed`
- [ ] 🔴 `GET /admin/{id}/rag/documents` — list all `rag_documents` docs; return filename, status, chunk_count, uploaded_at
- [ ] 🔴 `DELETE /admin/{id}/rag/documents/{doc_id}` — delete all Pinecone vectors in namespace `doc_{doc_id}`; delete `rag_documents` MongoDB doc; delete file from storage

### Backend — RAG Query Pipeline
- [ ] 🔴 `rag_service.retrieve(query, top_k=5)` — embed query with OpenAI, query Pinecone, extract `chunk_text` from result metadata, return list of chunk strings
- [ ] 🔴 `rag_service.generate(query, chunks, vitals=None)` — build prompt:
  - System: "You are a health assistant. Only answer health-related questions. If the question is not about health, respond: 'I can only assist with health-related queries.' Use the provided context and do not fabricate medical information."
  - Context: join retrieved chunks
  - Vitals (if provided): "Patient's current vitals — HR: X bpm, SpO2: Y%, Temp: Z°C"
  - User: patient's question
- [ ] 🔴 `POST /rag/chat` — body: `{query: str, include_vitals: bool}`; if `include_vitals=true`, fetch patient's latest `vitals` doc and pass to `generate()`; return `{answer: str}`
- [ ] 🔴 `GET /rag/premade-questions` — return active docs from `premade_questions` collection
- [ ] 🟡 Persist bot messages to `messages` collection with `is_bot_msg=true`, `connection_id=null`
- [ ] 🟡 Fallback: if Pinecone returns 0 results, return "I don't have enough information on that health topic."

### Frontend — Bot Interface
- [ ] 🔴 `/patient/bot` page — distinct styling from peer chat (bot avatar, different bubble colors)
- [ ] 🔴 Fetch and render pre-made question buttons above input bar; on click: auto-fill input and submit immediately
- [ ] 🔴 "Include my current vitals" toggle switch — when enabled, sends `include_vitals: true` with query
- [ ] 🔴 Loading state: typing indicator / skeleton while awaiting bot response
- [ ] 🔴 Render domain-refusal responses in a distinct style (e.g., amber-colored bubble with info icon)
- [ ] 🔴 `/admin/rag` page: PDF drag-and-drop upload zone (react-dropzone), upload progress bar, document list table with filename / status / chunk count / delete button

---

## Phase 7 — Connection Flow (Patient ↔ Consultant)

### Backend
- [ ] 🔴 `GET /patient/{id}/consultants/search` — query `consultant_profiles` where `approval_status=approved`; join `users.is_active=true`; return name, specialization, active_patient_count; support text search by name/specialization
- [ ] 🔴 `POST /patient/{id}/connections` — before insert: check no existing `connections` doc for this patient with `status=pending OR active`; if clear, insert with `status=pending`
- [ ] 🔴 `DELETE /patient/{id}/connections/{conn_id}` — set `status=terminated`, set `terminated_at=now()`; decrement `consultant_profiles.active_patient_count`; close Redis chat room channel
- [ ] 🔴 On WS: when connection is terminated, broadcast a `{type: "connection_terminated"}` event to both participants' WS connections

### Frontend
- [ ] 🔴 `/patient/consultants` page — searchable/filterable grid of consultant cards (name, specialization, patient count / 15 capacity bar)
- [ ] 🔴 "Send Request" button: disabled if patient already has pending or active connection; shows tooltip explaining why
- [ ] 🔴 Pending state: show "Request Sent — Awaiting Response" with Cancel Request button
- [ ] 🔴 Active connection panel: show connected consultant info + Terminate Connection button + confirmation modal

---

## Phase 8 — Cross-Cutting & Polish

### Backend
- [ ] 🟡 Standardize error response shape: `{detail: str, code: str, field?: str}`
- [ ] 🟡 Request logging middleware (log method, path, status, duration)
- [ ] 🟡 `slowapi` rate limiter: 10 req/min on `/rag/chat`, 20 req/min on `/auth/*`
- [ ] 🟡 CORS middleware: `allow_origins=[FRONTEND_ORIGIN]`
- [ ] 🟡 File upload validation middleware: check MIME type (allow only pdf/jpg/png/webp), max 10MB
- [ ] 🟡 `GET /health` — return `{status: "ok", db: "connected", pinecone: "connected"}`
- [ ] 🟢 OpenAPI metadata: tags, operation summaries, example request/response bodies

### Frontend
- [ ] 🟡 Global error boundary — catch unhandled React errors, show friendly error page
- [ ] 🟡 Toast notification system (shadcn/ui `Sonner`) — success/error toasts for all API mutations
- [ ] 🟡 Loading skeletons on all data-fetch pages (not just spinners)
- [ ] 🟡 Empty state components for empty lists and tables (illustration + CTA)
- [ ] 🟡 Responsive layout: patient dashboard and chat usable on mobile (≥375px)
- [ ] 🟡 Dark / light mode toggle using Tailwind `dark:` variant + `localStorage` persistence
- [ ] 🟢 Browser tab titles per route (React Helmet or Vite HTML template)
- [ ] 🟢 Custom 404 page with role-aware "Go to Dashboard" link

---

## Phase 9 — Testing

### Backend
- [ ] 🔴 Unit tests for `rag_service`: domain guard triggers correctly for off-topic queries, retrieval returns expected structure, vitals context injected when flag is true
- [ ] 🔴 Unit tests for auth service: signup hashes password, login validates hash, token blacklist checked on `get_current_user`
- [ ] 🔴 Integration tests for connection flow: request → accept → data accessible → terminate → data inaccessible (verify MongoDB state at each step)
- [ ] 🟡 Integration tests for admin toggle: `is_active=false` user gets 401 on next login
- [ ] 🟡 Integration tests for consultant approval: `pending` consultant cannot access any `/consultant/*` routes
- [ ] 🟡 WebSocket test: send message via WS, verify persisted in MongoDB `messages`, verify received by other participant
- [ ] 🟡 Test 15-patient cap: attempt to accept 16th connection, expect 400 response

### Frontend
- [ ] 🟡 Component test: `ChatWindow` renders message list, input, send button; fires correct handler on send
- [ ] 🟡 Component test: vitals dashboard tiles update when `vitalsStore` changes
- [ ] 🟢 E2E smoke test (Playwright): patient signs up → logs in → sees dashboard → sends bot query → receives answer

---

## Phase 10 — Deployment Prep

- [ ] 🔴 `backend/Dockerfile` — Python 3.11 slim, install requirements, run FastAPI with `uvicorn`; separate `Dockerfile.worker` for Celery
- [ ] 🔴 `frontend/Dockerfile` — Node build stage (Vite build), nginx serve stage
- [ ] 🔴 `docker-compose.yml` — services: `api`, `worker` (Celery), `frontend` (nginx), `redis`; no local Mongo or Pinecone (both are cloud)
- [ ] 🔴 `.env.example` — document every required env var with description and example value
- [ ] 🟡 `nginx.conf` — serve frontend static files; proxy `/api` to FastAPI; proxy `/ws` to FastAPI with `Upgrade: websocket` header
- [ ] 🟡 Atlas network access: add production server IP to MongoDB Atlas allowlist; confirm Redis Cloud allowlist
- [ ] 🟢 `README.md` — prerequisites, local setup steps, env var guide, how to seed first admin, how to run tests, docker-compose usage

---

## Dependency Map (Build Order)

```
Phase 1 (MongoDB Atlas + Auth + Role Guards)
    │
    ├──► Phase 2 (Admin) ──────────────────────┐
    │                                          │
    ├──► Phase 3 (Patient)                     ▼
    │       └──► Phase 5 (Sensor + Vitals WS)  Phase 6 (RAG — admin PDF upload side)
    │               └──► Phase 6 (RAG — vitals context injection)
    │
    ├──► Phase 4 (Consultant)
    │
    ├──► Phase 7 (Connection Flow) ◄── depends on Phase 3 + 4
    │
    └──► Phase 5 (Chat WS) ◄──────── depends on Phase 7
```

---

## Open Questions / Decisions Needed

| # | Question | Default Assumption |
|---|---|---|
| 1 | LLM provider for RAG generation? | OpenAI `gpt-4o-mini` (cheapest capable option, configurable via env) |
| 2 | File storage provider? | Cloudinary (easiest free tier for dev); switch to S3 for prod |
| 3 | Email provider for password reset? | SendGrid (free 100/day) or SMTP via env config |
| 4 | Should bot chat history persist between sessions? | Yes — stored in `messages` with `is_bot_msg=true` per patient |
| 5 | Who can edit pre-made questions? | Admin only, via a future `/admin/premade-questions` CRUD endpoint |
| 6 | Vitals simulation: all patients or only those with active connections? | All registered patients (simulates wearable always-on) |
| 7 | Terminated connections: retain message history as read-only? | Yes — messages archived, not deleted; access revoked but history visible to both parties |
| 8 | MongoDB Atlas tier for production? | Start M0 (free); upgrade to M10 ($57/mo) once data exceeds 512MB |
| 9 | Pinecone namespace per document or single namespace for all? | Per document — enables clean deletion without affecting other documents |