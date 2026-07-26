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
  try {
    const genAI = getGenAI();
    const model = genAI.getGenerativeModel({ model: config.gemini.embeddingModel });
    const response = await model.embedContent(text);
    return response.embedding.values;
  } catch (err) {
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
