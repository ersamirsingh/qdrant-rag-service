import { jest } from '@jest/globals';
import { ensureCollection, searchPoints, upsertPoints } from '../src/vectorstore/qdrantClient.js';

describe('Qdrant Vector Store Wrapper (Mocked)', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = {
      getCollections: jest.fn().mockResolvedValue({ collections: [{ name: 'rag_documents' }] }),
      createCollection: jest.fn().mockResolvedValue(true),
      upsert: jest.fn().mockResolvedValue({ status: 'completed' }),
      search: jest.fn().mockResolvedValue([
        {
          id: 'test-uuid-1',
          score: 0.88,
          payload: { source: 'hr_policy.pdf', chunk_index: 0, text: 'Sample text chunk' },
        },
      ]),
    };
  });

  test('ensureCollection skips creation if collection exists', async () => {
    await ensureCollection(mockClient);
    expect(mockClient.getCollections).toHaveBeenCalled();
    expect(mockClient.createCollection).not.toHaveBeenCalled();
  });

  test('upsertPoints calls client.upsert with points', async () => {
    const dummyPoints = [{ id: 'uuid-1', vector: [0.1, 0.2], payload: { text: 'test' } }];
    const res = await upsertPoints(dummyPoints, mockClient);

    expect(mockClient.upsert).toHaveBeenCalledWith('rag_documents', {
      points: dummyPoints,
      wait: true,
    });
    expect(res.status).toBe('completed');
  });

  test('searchPoints constructs correct filter payload', async () => {
    const queryVector = [0.1, 0.2, 0.3];
    const results = await searchPoints(queryVector, 3, 'hr_policy.pdf', mockClient);

    expect(mockClient.search).toHaveBeenCalledWith('rag_documents', {
      vector: queryVector,
      limit: 3,
      with_payload: true,
      filter: {
        must: [{ key: 'source', match: { value: 'hr_policy.pdf' } }],
      },
    });

    expect(results).toHaveLength(1);
    expect(results[0].score).toBe(0.88);
  });
});
