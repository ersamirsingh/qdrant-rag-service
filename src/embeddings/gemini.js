import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

let genAIInstance = null;

function getGenAI() {
  if (!genAIInstance) {
    if (!config.gemini.apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is missing.');
    }
    genAIInstance = new GoogleGenerativeAI(config.gemini.apiKey);
  }
  return genAIInstance;
}

export async function generateEmbedding(text) {
  const genAI = getGenAI();
  const primaryModel = config.gemini.embeddingModel || 'text-embedding-004';

  try {
    const model = genAI.getGenerativeModel({ model: primaryModel });
    const response = await model.embedContent(text);
    return response.embedding.values;
  } catch (err) {
    // If 404 is returned (e.g. text-embedding-004 not available for specific key/region API version), try embedding-001 fallback
    if (err?.status === 404 || err?.message?.includes('404')) {
      logger.warn({ primaryModel, fallbackModel: 'embedding-001' }, 'Primary embedding model returned 404, retrying with fallback model embedding-001');
      try {
        const fallbackModel = genAI.getGenerativeModel({ model: 'embedding-001' });
        const fallbackResponse = await fallbackModel.embedContent(text);
        return fallbackResponse.embedding.values;
      } catch (fallbackErr) {
        logger.error({ err: fallbackErr, textSnippet: text.substring(0, 50) }, 'Gemini fallback embedding generation failed');
        throw fallbackErr;
      }
    }

    logger.error({ err, textSnippet: text.substring(0, 50) }, 'Gemini embedding generation failed');
    throw err;
  }
}

export async function generateBatchEmbeddings(texts) {
  const vectors = [];
  for (const text of texts) {
    const vector = await generateEmbedding(text);
    vectors.push(vector);
  }
  return vectors;
}
