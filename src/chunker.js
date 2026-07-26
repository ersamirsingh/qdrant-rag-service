import crypto from 'node:crypto';

/**
 * Estimates token count for text.
 * Rule of thumb: ~4 characters per token in standard text.
 */
export function countTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Formats a SHA-256 hash into a valid 36-char UUID string format.
 */
export function generatePointId(sourcePath, chunkIndex, content) {
  const payload = `${sourcePath}::${chunkIndex}::${content.trim()}`;
  const hash = crypto.createHash('sha256').update(payload).digest('hex');

  // Format hash as standard UUID v4 style string (8-4-4-4-12)
  return [
    hash.substring(0, 8),
    hash.substring(8, 12),
    '4' + hash.substring(13, 16),
    '8' + hash.substring(17, 20),
    hash.substring(20, 32),
  ].join('-');
}

/**
 * Chunks document text using estimated token counts with specified overlap.
 */
export function chunkText(text, options = {}) {
  const chunkSize = options.chunkSize || 500;
  const overlap = options.chunkOverlap || 50;

  const charChunkSize = chunkSize * 4;
  const charOverlap = overlap * 4;
  const step = Math.max(charChunkSize - charOverlap, 100);

  const chunks = [];
  const normalized = text.replace(/\r\n/g, '\n').trim();

  if (!normalized) return [];

  let start = 0;
  let chunkIndex = 0;

  while (start < normalized.length) {
    let end = start + charChunkSize;
    
    // Try to break cleanly on paragraph or sentence boundaries if available
    if (end < normalized.length) {
      const lastBreak = normalized.lastIndexOf('\n\n', end);
      if (lastBreak > start + charChunkSize * 0.5) {
        end = lastBreak + 2;
      } else {
        const lastPeriod = normalized.lastIndexOf('. ', end);
        if (lastPeriod > start + charChunkSize * 0.5) {
          end = lastPeriod + 2;
        }
      }
    } else {
      end = normalized.length;
    }

    const chunkContent = normalized.substring(start, end).trim();
    if (chunkContent.length > 0) {
      chunks.push({
        index: chunkIndex,
        content: chunkContent,
        tokenCount: countTokens(chunkContent),
      });
      chunkIndex++;
    }

    if (end >= normalized.length) break;
    start = Math.max(end - charOverlap, start + step);
  }

  return chunks;
}
