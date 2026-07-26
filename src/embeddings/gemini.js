import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

let genAIInstance = null;

function getGenAI() {
  if (!genAIInstance) {
    if (!config.gemini.apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is missing in .env');
    }
    genAIInstance = new GoogleGenerativeAI(config.gemini.apiKey);
  }
  return genAIInstance;
}

export async function generateEmbedding(text) {
  const genAI = getGenAI();
  const primaryModel = config.gemini.embeddingModel || 'text-embedding-004';
  const fallbackModels = ['text-embedding-004', 'gemini-embedding-001', 'gemini-embedding-2'];

  const modelsToTry = [primaryModel, ...fallbackModels.filter((m) => m !== primaryModel)];

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const response = await model.embedContent(text);
      return response.embedding.values;
    } catch (err) {
      if (err?.status === 404 || err?.message?.includes('404')) {
        logger.warn({ modelName }, 'Embedding model returned 404, trying next available model...');
        continue;
      }
      logger.error({ err, modelName, textSnippet: text.substring(0, 50) }, 'Gemini embedding generation failed');
      throw err;
    }
  }

  throw new Error('None of the supported Gemini embedding models were available on this API key.');
}

export async function generateBatchEmbeddings(texts) {
  const vectors = [];
  for (const text of texts) {
    const vector = await generateEmbedding(text);
    vectors.push(vector);
  }
  return vectors;
}
