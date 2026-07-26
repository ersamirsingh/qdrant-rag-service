import { QdrantClient } from '@qdrant/js-client-rest';
import { config } from './config.js';
import { logger } from './logger.js';

let clientInstance = null;

export function getQdrantClient() {
  if (!clientInstance) {
    if (!config.qdrant.url || !config.qdrant.apiKey) {
      throw new Error('QDRANT_URL and QDRANT_API_KEY environment variables are required.');
    }
    clientInstance = new QdrantClient({
      url: config.qdrant.url,
      apiKey: config.qdrant.apiKey,
    });
  }
  return clientInstance;
}

/**
 * Ensures the target Qdrant collection exists with proper vector size and distance metric.
 */
export async function ensureCollection(customClient = null) {
  const client = customClient || getQdrantClient();
  const collectionName = config.qdrant.collectionName;

  try {
    const collections = await client.getCollections();
    const exists = collections.collections.some((col) => col.name === collectionName);

    if (!exists) {
      logger.info({ collectionName }, 'Creating Qdrant collection');
      await client.createCollection(collectionName, {
        vectors: {
          size: config.qdrant.vectorSize,
          distance: config.qdrant.distanceMetric,
        },
      });
    }
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) {
      logger.error('Qdrant Cloud authentication failed. Check your QDRANT_API_KEY.');
    } else if (err?.message?.includes('fetch failed') || err?.code === 'UND_ERR_CONNECT_TIMEOUT') {
      logger.error('Qdrant Cloud cluster is unreachable or sleeping. Verify QDRANT_URL and cluster state.');
    }
    throw err;
  }
}

/**
 * Upserts a batch of points into Qdrant idempotently.
 */
export async function upsertPoints(points, customClient = null) {
  const client = customClient || getQdrantClient();
  await ensureCollection(client);

  try {
    const result = await client.upsert(config.qdrant.collectionName, {
      points,
      wait: true,
    });
    return result;
  } catch (err) {
    logger.error({ err }, 'Error upserting points to Qdrant');
    throw err;
  }
}

/**
 * Searches Qdrant collection using query vector and optional metadata filter.
 */
export async function searchPoints(vector, topK, filterSource = null, customClient = null) {
  const client = customClient || getQdrantClient();
  await ensureCollection(client);

  const searchParams = {
    vector,
    limit: topK || config.rag.topK,
    with_payload: true,
  };

  if (filterSource) {
    searchParams.filter = {
      must: [
        {
          key: 'source',
          match: { value: filterSource },
        },
      ],
    };
  }

  try {
    const hits = await client.search(config.qdrant.collectionName, searchParams);
    return hits.map((hit) => ({
      id: hit.id,
      score: hit.score,
      payload: hit.payload,
    }));
  } catch (err) {
    logger.error({ err, filterSource }, 'Qdrant vector search failed');
    throw err;
  }
}
