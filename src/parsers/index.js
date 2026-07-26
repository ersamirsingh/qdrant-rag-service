import path from 'node:path';
import fs from 'node:fs/promises';
import { parsePdf } from './pdf.js';
import { parseHtml } from './html.js';
import { parseMarkdown } from './md.js';

export async function parseDocument(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  switch (ext) {
    case '.pdf':
      return parsePdf(filePath);
    case '.html':
    case '.htm':
      return parseHtml(filePath);
    case '.md':
    case '.markdown':
      return parseMarkdown(filePath);
    case '.txt':
      const text = await fs.readFile(filePath, 'utf-8');
      return { content: text, pageCount: 1 };
    default:
      throw new Error(`Unsupported document extension: ${ext}`);
  }
}
