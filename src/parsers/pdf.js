import fs from 'node:fs/promises';
import pdfParse from 'pdf-parse';

export async function parsePdf(filePath) {
  const dataBuffer = await fs.readFile(filePath);
  const parsed = await pdfParse(dataBuffer);
  return {
    content: parsed.text || '',
    pageCount: parsed.numpages || 1,
  };
}
