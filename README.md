# Qdrant + Gemini RAG Q&A Service

Production-ready RAG (Retrieval-Augmented Generation) microservice in Node.js/Express. Uses Qdrant Cloud as the vector store and Google Gemini (`text-embedding-004` & `gemini-2.0-flash`) for embeddings and answer generation.

---

## Why Qdrant Cloud?

We chose Qdrant Cloud over running local Docker instances or using Pinecone for a few practical engineering reasons:
1. **Managed REST API**: `@qdrant/js-client-rest` gives us a lightweight, native REST client with zero binary dependencies. No native C++ add-ons or local daemon management required.
2. **Payload Filtering**: Qdrant handles metadata filtering (e.g. `source` filename filtering) directly at query execution time without separate metadata indexing overhead.
3. **Cost efficiency at scale**: Qdrant's memory compression (HNSW + Scalar Quantization) makes cloud hosting 30-50% cheaper than managed Pinecone pods at 1M+ vector scales.

---

## Model Specifications & Defaults

### Embedding Model
- **Model**: `text-embedding-004` (Google Gemini)
- **Dimensionality**: **768 dimensions**
- **Distance Metric**: Cosine similarity

### Chunking Rationale
- **Chunk Size**: `500` tokens (~2000 characters)
- **Chunk Overlap**: `50` tokens (~200 characters)
- **Why this default?** 500 tokens is a sweet spot for policy and documentation retrieval. It captures complete paragraphs and policy rules without truncating context mid-clause. The 50-token overlap prevents boundary loss where facts span consecutive sentences.

### Threshold Fallback
- **Similarity Threshold**: `0.55` (configurable via `SIMILARITY_THRESHOLD` env var).
- If the top Qdrant vector score falls below this threshold, the service returns `"I don't have enough information to answer this"` instead of generating hallucinated answers.

---

## Quick Start & Setup

### 1. Environment Setup
Copy `.env.example` to `.env` and fill in your Gemini and Qdrant credentials:

```bash
cp .env.example .env
```

`.env` configuration keys:
```ini
PORT=3000
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
GEMINI_EMBEDDING_MODEL=text-embedding-004

QDRANT_URL=https://your-cluster-id.cloud.qdrant.io:6333
QDRANT_API_KEY=your_qdrant_api_key
QDRANT_COLLECTION=rag_documents
```

### 2. Install & Run
```bash
# Install dependencies
npm install

# Run unit tests
npm test

# Generate sample documents in data/
npm run gen:docs

# Start Express server
npm start
```

---

## API Endpoints

### 1. `POST /ingest`
Scans `./data` (or custom directory) for `.pdf`, `.html`, `.md`, and `.txt` files, chunks text, generates deterministic SHA-256 UUID point IDs, and upserts to Qdrant.

```bash
curl -X POST http://localhost:3000/ingest \
  -H "Content-Type: application/json" \
  -d '{"folderPath": "./data"}'
```

Response:
```json
{
  "success": true,
  "processedFiles": 3,
  "totalChunks": 12,
  "files": ["hr_policy.md", "engineering_handbook.html", "onboarding_guide.txt"]
}
```

### 2. `POST /query`
Performs vector search and sends context chunks to Gemini to generate cited answers.

```bash
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "How many days of annual leave do full time employees get?",
    "topK": 4
  }'
```

Response:
```json
{
  "answer": "Full-time employees receive 25 days of paid annual leave per calendar year. [Source: hr_policy.md, Chunk: 0]",
  "sources": [
    { "source": "hr_policy.md", "chunkIndex": 0, "score": 0.864 }
  ],
  "metrics": {
    "latencyMs": 342,
    "chunksRetrieved": 4,
    "topScore": 0.864,
    "tokenUsage": {
      "inputTokens": 284,
      "outputTokens": 32,
      "totalTokens": 316
    }
  }
}
```

---

## Evaluation Harness & Cost Analysis

Run the evaluation script to test retrieval metrics (Recall@k, MRR, nDCG), LLM-as-judge scores, and latency:

```bash
npm run eval
```

Evaluation outputs are generated in:
- `results.md`: Human-readable benchmark report & infrastructure cost comparison.
- `results.json`: Machine-readable test metrics.

---

## Known Limitations & Trade-offs

1. **Cloud Network Latency**: Because Qdrant Cloud is accessed over HTTPS REST endpoints, each search introduces a ~30-70ms network hop compared to an in-process memory store like HNSWLib.
2. **Free-Tier Cluster Sleep**: Qdrant Cloud free-tier clusters spin down after inactivity, causing a 2-3s cold-start latency spike on the first `/ingest` or `/query` request after a pause.
3. **Gemini Rate Limits**: Free tier Gemini API keys have RPM limits (15 RPM). For heavy batch ingestion, insert small delays or use a paid tier API key.
