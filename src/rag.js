import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from './config.js';
import { logger } from './logger.js';
import { generateEmbedding } from './embeddings/gemini.js';
import { searchPoints } from './qdrant.js';

export async function processQuery(queryText, options = {}) {
  const startTime = Date.now();
  const topK = options.topK || config.rag.topK;
  const filterSource = options.filterSource || null;
  const threshold = options.similarityThreshold ?? config.rag.similarityThreshold;

  // 1. Embed query text
  const queryVector = await generateEmbedding(queryText);

  // 2. Perform similarity search in Qdrant
  const hits = await searchPoints(queryVector, topK, filterSource);
  const chunksRetrieved = hits.length;

  // Check similarity threshold
  const topScore = hits.length > 0 ? hits[0].score : 0;
  if (hits.length === 0 || topScore < threshold) {
    const latencyMs = Date.now() - startTime;
    logger.info(
      { queryText, topScore, threshold, latencyMs, chunksRetrieved: 0 },
      'Query below similarity threshold - triggering fallback answer'
    );
    return {
      answer: "I don't have enough information to answer this",
      sources: [],
      metrics: {
        latencyMs,
        chunksRetrieved: 0,
        topScore,
        tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      },
    };
  }

  // 3. Construct Context & Prompt with Citation Instructions
  const contextBlocks = hits.map((hit, idx) => {
    const p = hit.payload;
    return `--- Chunk [${idx + 1}] (Source: ${p.source}, Chunk Index: ${p.chunk_index}, Score: ${hit.score.toFixed(3)}) ---\n${p.text}`;
  });

  const prompt = `You are a factual Q&A assistant. Answer the user's question accurately using ONLY the provided context chunks.

CRITICAL CITATION RULES:
1. Every claim or factual statement in your answer MUST cite the source file and chunk index used, e.g. [Source: filename, Chunk: 0].
2. If the context does not contain enough evidence to answer the question, state: "I don't have enough information to answer this".

CONTEXT CHUNKS:
${contextBlocks.join('\n\n')}

QUESTION:
${queryText}
`;

  // 4. Send Prompt to Gemini
  const genAI = new GoogleGenerativeAI(config.gemini.apiKey);
  const model = genAI.getGenerativeModel({ model: config.gemini.model });

  const result = await model.generateContent(prompt);
  const response = result.response;
  const answerText = response.text();

  // Extract Gemini token usage metadata
  const usage = response.usageMetadata || {};
  const tokenUsage = {
    inputTokens: usage.promptTokenCount || 0,
    outputTokens: usage.candidatesTokenCount || 0,
    totalTokens: usage.totalTokenCount || 0,
  };

  const latencyMs = Date.now() - startTime;

  // Log query analytics
  logger.info(
    {
      queryText,
      latencyMs,
      chunksRetrieved,
      topScore,
      tokenUsage,
    },
    'RAG query processed successfully'
  );

  const sources = hits.map((hit) => ({
    source: hit.payload.source,
    chunkIndex: hit.payload.chunk_index,
    score: hit.score,
  }));

  return {
    answer: answerText,
    sources,
    metrics: {
      latencyMs,
      chunksRetrieved,
      topScore,
      tokenUsage,
    },
  };
}
