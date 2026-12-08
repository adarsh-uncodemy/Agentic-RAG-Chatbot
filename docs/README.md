# Agentic RAG Chatbot on Company Documents

Chat with your company documents. A team of AI agents understands the question, searches your documents, retries when nothing is found, and answers with citations.

**Stack:** plain JavaScript (Node.js + Express) · LanceDB (vector database) · Google Gemini (LLM + embeddings) · HTML/CSS/JS frontend (no framework, no build step)

---

## Quick start (VS Code)

### 1. Prerequisites
- [Node.js 18.17 or newer](https://nodejs.org) (check with `node -v`)
- A free Gemini API key: https://aistudio.google.com/apikey

### 2. Install
Open the `Agentic-RAG-Chatbot` folder in VS Code, open the terminal (`Ctrl + ~`) and run:

```bash
cd backend
npm install
```

### 3. Add your API key
Open `backend/.env` and replace the placeholder with a valid Gemini API key:

```env
GEMINI_API_KEY=your_real_key_here
```

### 4. Run

```bash
npm start
```

Open **http://localhost:3000**. The sample file `backend/uploads/company-policy.pdf` is indexed automatically on the first start (watch the terminal for `[sync]` messages). Then try:

- *How many casual leaves do employees get?*
- *What is the notice period for confirmed employees?*
- *Hotel limit for travel in metro cities?*

Use `npm run dev` for auto-restart while editing backend code.

---

## How it works

```
Upload -> documentLoader -> chunker -> embeddings -> LanceDB
                                                        |
User question -> Supervisor Agent                       |
                   |                                    |
                   |-- Query Agent   (intent, rewrite, search queries)
                   |-- Retrieval Agent (search -> retry if empty -> optional grading) <--+
                   '-- Response Agent (grounded answer with [1] [2] citations)
```

| Agent | Job |
|---|---|
| **Supervisor** | Runs the workflow and records a step-by-step trace shown in the chat ("How this answer was made") |
| **Query Agent** | Detects small talk vs. document question, rewrites follow-ups into standalone questions, creates 1-3 search queries |
| **Retrieval Agent** | Vector search; if nothing relevant is found it rewrites the queries and tries again; optional AI relevance grading |
| **Response Agent** | Writes the answer only from retrieved passages, with citations; says honestly when the answer is not in the documents |

## Project structure

```
backend/
  server.js            Express app, static frontend, startup indexing
  config/              database.js (LanceDB), gemini.js (REST client)
  routes/ controllers/ API endpoints and their logic
  agents/              supervisor, query, retrieval, response agents
  rag/                 loader, chunker, embeddings, vectorStore, retriever, generator
  middleware/          upload (multer), error handling
  utils/               file + response helpers
  uploads/             your documents
  database/            LanceDB files + analytics.json (auto-generated)
frontend/
  index.html + pages/  Dashboard, Chat, Documents, Search, Analytics, Settings
  css/ js/             styles and scripts (api.js talks to the backend)
```

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server status, models, defaults |
| POST | `/api/chat` | `{ message, history, settings }` -> answer, sources, trace |
| GET | `/api/documents` | List indexed documents |
| POST | `/api/documents/upload` | Multipart field `files` (PDF, DOCX, TXT, MD) |
| DELETE | `/api/documents/:id` | Remove a document and its vectors |
| POST | `/api/search` | `{ query, topK }` -> matching chunks |
| GET / DELETE | `/api/analytics` | Usage stats / reset |

## Configuration (`backend/.env`)

| Variable | Default | Meaning |
|---|---|---|
| `GEMINI_API_KEY` | - | Required |
| `CHAT_MODEL` | `gemini-2.5-flash` | Model for the agents and answers |
| `EMBEDDING_MODEL` | `gemini-embedding-001` | Model for vectors |
| `EMBEDDING_DIM` | `768` | Vector size |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | `1000` / `200` | Chunking (characters) |
| `TOP_K` / `MIN_SCORE` | `5` / `0.35` | Retrieval defaults (also adjustable in the Settings page) |
| `AUTO_INDEX_UPLOADS` | `true` | Index files in `backend/uploads` on startup |

If Google renames or retires a model, just change the model name here; no code changes needed.

> **Important:** if you change `EMBEDDING_MODEL` or `EMBEDDING_DIM` after indexing documents, delete the contents of `backend/database/` (except `.gitkeep`) and re-upload, because old and new vectors cannot be mixed.

## Troubleshooting

| Problem | Fix |
|---|---|
| `GEMINI_API_KEY is missing` | Set a valid key in `backend/.env` and restart the server. The backend loads this file relative to `server.js`, regardless of the terminal's current directory. |
| `Cannot reach the server` in the browser | Start the backend; open http://localhost:3000 |
| `429` / quota errors | Free tier limit. Wait a minute (the client retries automatically) or turn off *Relevance grading* in Settings |
| "No readable text found" on upload | The PDF is scanned images. Run OCR first |
| `npm install` fails for LanceDB | Use Node 18.17+ and a 64-bit OS; try deleting `node_modules` and `package-lock.json`, then reinstall |
| Using Live Server (port 5500) | Works: the frontend automatically calls the backend on port 3000 (backend must be running) |

## Ideas to extend
- Streaming answers (Server-Sent Events)
- User login and per-team document access
- Hybrid search (keyword + vector) and a reranker
- OCR for scanned PDFs
- Docker + deployment
