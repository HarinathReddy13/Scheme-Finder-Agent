# Smart Government Scheme Finder Agent

A minimal full-stack MVP that uses a real RAG pipeline to match user profiles with a small curated government-scheme dataset.

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- LLM orchestration: Google ADK for TypeScript
- LLM + embeddings: Gemini API via `@google/genai`
- Vector search: in-memory cosine similarity

## Architecture

```text
backend/
├── routes/
├── controllers/
├── services/
│   ├── agentService.js
│   ├── llmService.js
│   ├── embeddingService.js
│   ├── vectorStore.js
│   ├── schemeMatcher.js
│   └── schemeRepository.js
├── data/
│   └── schemes.json
```

## Required Environment

Create `backend/.env`:

```bash
GEMINI_API_KEY=your_api_key_here
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
GEMINI_MODEL=gemini-2.5-flash
EMBEDDING_MODEL=gemini-embedding-001
```

Optional `frontend/.env`:

```bash
VITE_API_BASE_URL=http://localhost:4000
```

## Install

```bash
npm install --workspaces
```

## Run

Backend:

```bash
npm run dev --workspace backend
```

Frontend:

```bash
npm run dev --workspace frontend
```

## API

`POST /get-schemes`

```json
{
  "userInput": "I am a student from Telangana with low income"
}
```

## Sample Inputs

- `I am a student from Telangana with annual family income of 180000 and I belong to OBC category.`
- `I am a woman entrepreneur in Karnataka with income 400000 and general category.`
- `I am a farmer from Maharashtra with annual income 250000 and ST category.`
- `I am a self-employed artisan in Uttar Pradesh with annual income 220000 and SC category.`

## Notes

- The dataset is intentionally small and the eligibility rules are simplified for MVP use.
- Embeddings are generated from Gemini when the backend starts and kept in memory.
- Retrieval happens before deterministic eligibility filtering, and only the filtered set is passed to the explanation model.
