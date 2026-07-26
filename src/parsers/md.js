import fs from 'node:fs/promises';
import { marked } from 'marked';

export async function parseMarkdown(filePath) {
  const mdContent = await fs.readFile(filePath, 'utf-8');
  // Render markdown to HTML and strip tags or use raw text for rich semantic chunks
  const tokens = marked.lexer(mdContent);
  const plainText = tokens
    .map((token) => (token.text ? token.text : ''))
    .filter(Boolean)
    .join('\n\n');

  return {
    content: plainText || mdContent,
    pageCount: 1,
  };
}
