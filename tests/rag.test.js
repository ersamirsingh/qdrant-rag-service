import { jest } from '@jest/globals';

// Mock dependencies
jest.unstable_mockModule('../src/embeddings/gemini.js', () => ({
  generateEmbedding: jest.fn().mockResolvedValue(new Array(768).fill(0.1)),
}));

jest.unstable_mockModule('../src/vectorstore/qdrantClient.js', () => ({
  searchPoints: jest.fn(),
  ensureCollection: jest.fn(),
  upsertPoints: jest.fn(),
}));

jest.unstable_mockModule('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: () => ({
      generateContent: jest.fn().mockResolvedValue({
        response: {
          text: () => 'Employees get 25 days leave. [Source: hr_policy.pdf, Chunk: 0]',
          usageMetadata: { promptTokenCount: 150, candidatesTokenCount: 30, totalTokenCount: 180 },
        },
      }),
    }),
  })),
}));

const { processQuery } = await import('../src/services/ragService.js');
const { searchPoints } = await import('../src/vectorstore/qdrantClient.js');

describe('RAG Pipeline & Threshold Fallback (Mocked)', () => {
  test('returns fallback string when score is below similarity threshold', async () => {
    // Return low similarity score
    searchPoints.mockResolvedValueOnce([
      { id: '1', score: 0.35, payload: { source: 'irrelevant.txt', text: 'Unrelated text' } },
    ]);

    const result = await processQuery('What is the PTO policy?', { similarityThreshold: 0.6 });

    expect(result.answer).toBe("I don't have enough information to answer this");
    expect(result.metrics.chunksRetrieved).toBe(0);
    expect(result.sources).toEqual([]);
  });

  test('processes query and returns Gemini answer with citation when similarity threshold is met', async () => {
    searchPoints.mockResolvedValueOnce([
      {
        id: '1',
        score: 0.85,
        payload: { source: 'hr_policy.pdf', chunk_index: 0, text: 'PTO policy allows 25 days.' },
      },
    ]);

    const result = await processQuery('What is the PTO policy?', { similarityThreshold: 0.5 });

    expect(result.answer).toContain('25 days');
    expect(result.sources).toHaveLength(1);
    expect(result.metrics.tokenUsage.totalTokens).toBe(180);
    expect(result.metrics.chunksRetrieved).toBe(1);
  });
});
