import { chunkText, generatePointId, countTokens } from '../src/utils/textChunker.js';

describe('Chunker & Point ID Generator', () => {
  test('countTokens estimates ~4 characters per token', () => {
    const text = 'Hello world, this is a test sentence.';
    expect(countTokens(text)).toBe(Math.ceil(text.length / 4));
  });

  test('chunkText splits text into overlapping chunks', () => {
    const paragraph = 'Word '.repeat(400); // ~500 tokens
    const chunks = chunkText(paragraph, { chunkSize: 100, chunkOverlap: 20 });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].index).toBe(0);
    expect(chunks[1].index).toBe(1);
  });

  test('generatePointId returns idempotent 36-char UUID format', () => {
    const path = 'documents/policy.pdf';
    const index = 0;
    const content = 'Employee annual leave entitlement is 25 days per year.';

    const id1 = generatePointId(path, index, content);
    const id2 = generatePointId(path, index, content);
    const idDifferentContent = generatePointId(path, index, 'Different content text.');

    expect(id1).toBe(id2); // Idempotent!
    expect(id1).not.toBe(idDifferentContent);

    // Validate standard UUID regex pattern
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    expect(id1).toMatch(uuidRegex);
  });
});
