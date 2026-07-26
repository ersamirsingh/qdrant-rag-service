import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
    embeddingDimension: 768, // text-embedding-004 output dimension
  },

  qdrant: {
    url: process.env.QDRANT_URL || '',
    apiKey: process.env.QDRANT_API_KEY || '',
    collectionName: process.env.QDRANT_COLLECTION || 'rag_documents',
    vectorSize: parseInt(process.env.QDRANT_VECTOR_SIZE || '768', 10),
    distanceMetric: process.env.QDRANT_DISTANCE || 'Cosine',
  },

  rag: {
    chunkSize: parseInt(process.env.CHUNK_SIZE || '500', 10),
    chunkOverlap: parseInt(process.env.CHUNK_OVERLAP || '50', 10),
    topK: parseInt(process.env.TOP_K || '4', 10),
    similarityThreshold: parseFloat(process.env.SIMILARITY_THRESHOLD || '0.55'),
  },

  dataDir: path.resolve(process.cwd(), 'data'),
};
