import fs from 'node:fs/promises';
import * as cheerio from 'cheerio';

export async function parseHtml(filePath) {
  const htmlContent = await fs.readFile(filePath, 'utf-8');
  const $ = cheerio.load(htmlContent);

  // Remove script and style tags to avoid noise
  $('script, style, noscript, svg').remove();

  const text = $('body').length > 0 ? $('body').text() : $.text();
  const cleanedText = text.replace(/\s+/g, ' ').trim();

  return {
    content: cleanedText,
    pageCount: 1,
  };
}
