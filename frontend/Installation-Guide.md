# Agentic RAG Chatbot (MERN Stack)

A full **MERN** (MongoDB + Express + React-style frontend + Node.js) Agentic RAG system that lets you chat with your company documents using multiple cooperating AI agents.

---

## Architecture Overview

```
User Question
     │
     ▼
┌────────────────────┐
│  Supervisor Agent  │  ← Orchestrates everything + builds a visible trace
└─────────┬──────────┘
          │
          ├── Query Agent        → Intent detection, query rewriting, multi-query generation
          ├── Retrieval Agent    → Vector search + automatic retry if results are poor
          └── Response Agent     → Grounded answer with citations (or honest "not found")
```

**Tech Stack**
- **MongoDB** – Documents metadata, chat history, and chunk storage (with embeddings)
- **Express + Node.js** – Backend API & multi-agent orchestration
- **Frontend** – Modern HTML/CSS/JS dashboard (Chat, Documents, Search, Analytics, Settings)
- **Google Gemini** – LLM + Embeddings

---

## Prerequisites

1. **Node.js** 18+ → https://nodejs.org  
2. **MongoDB** (local or Atlas)  
   - Local: install from https://www.mongodb.com/try/download/community  
   - Or use a free MongoDB Atlas cluster  
3. **Gemini API Key** (free) → https://aistudio.google.com/apikey  

---

## Quick Start

### 1. Install backend dependencies

```bash
cd backend
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Open `backend/.env` and set:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/agentic_rag
GEMINI_API_KEY=your_real_gemini_key_here
```

### 3. Start MongoDB

If using local MongoDB:

```bash
mongod
```

(Or just make sure your Atlas URI is correct.)

### 4. Run the server

```bash
npm start
```

You should see:

```
✅ MongoDB Connected: ...
🚀 Agentic RAG Server running on http://localhost:5000
```

### 5. Open the application

Open your browser at:

**http://localhost:5000**

---

## How to use

1. Go to the **Documents** page (or use the upload area in the Live Demo).
2. Upload PDF / TXT / MD files.
3. Wait for indexing (status becomes “indexed”).
4. Go to **Chat** and ask questions about your documents.
5. Expand “How this answer was made” to see the agent trace.

Example questions:
- How many casual leaves do employees get?
- What is the notice period?
- Summarize the travel policy.

---

## Project Structure

```
Agentic-RAG-MERN/
├── backend/
│   ├── server.js              # Express entry point
│   ├── config/
│   │   ├── db.js              # MongoDB connection
│   │   └── gemini.js          # Gemini API helper
│   ├── models/                # Mongoose models (Document, Chat, Chunk)
│   ├── agents/                # Supervisor + Query + Retrieval + Response
│   ├── routes/                # API routes
│   ├── uploads/               # Uploaded files
│   └── .env                   # Your secrets (not committed)
├── frontend/
│   ├── index.html             # Main documentation + dashboard
│   ├── css/  js/  pages/      # UI assets
└── README.md                  # This guide
```

---

## API Endpoints

| Method | Endpoint                  | Description                     |
|--------|---------------------------|---------------------------------|
| GET    | `/api/health`             | Health check                    |
| POST   | `/api/chat`               | Send message → agentic answer   |
| GET    | `/api/documents`          | List uploaded documents         |
| POST   | `/api/documents/upload`   | Upload & index files            |
| DELETE | `/api/documents/:id`      | Delete document + chunks        |
| POST   | `/api/search`             | Semantic search                 |
| GET    | `/api/analytics`          | Basic stats                     |

---

## Troubleshooting

| Problem                              | Solution                                              |
|--------------------------------------|-------------------------------------------------------|
| `GEMINI_API_KEY is missing`          | Put a valid key in `backend/.env` and restart         |
| Cannot connect to MongoDB            | Make sure `mongod` is running or Atlas URI is correct |
| Upload fails / 0 chunks indexed      | Check Gemini quota / API key                          |
| Frontend shows “Cannot reach server” | Backend must be running on port 5000                  |

---

## Notes

- Embeddings and vectors are stored in MongoDB for simplicity (great for demos and learning).
- For production you can switch to a dedicated vector database (LanceDB, Pinecone, Chroma, MongoDB Atlas Vector Search, etc.).
- The multi-agent design makes the system more robust than classic single-pass RAG.

Happy building!
