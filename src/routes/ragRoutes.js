import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { parseDocument } from '../parsers/index.js';
import { chunkText, generatePointId } from '../utils/textChunker.js';
import { generateEmbedding } from '../embeddings/gemini.js';
import { upsertPoints } from '../vectorstore/qdrantClient.js';
import { processQuery } from '../services/ragService.js';

export const router = express.Router();

router.post('/ingest', async (req, res) => {
  try {
    const targetDir = req.body?.folderPath
      ? path.resolve(req.body.folderPath)
      : config.dataDir;

    logger.info({ targetDir }, 'Starting ingestion process');

    let files;
    try {
      files = await fs.readdir(targetDir);
    } catch (err) {
      return res.status(400).json({ error: `Directory not found or unreadable: ${targetDir}` });
    }

    const supportedExts = ['.pdf', '.html', '.htm', '.md', '.markdown', '.txt'];
    const validFiles = files.filter((f) => supportedExts.includes(path.extname(f).toLowerCase()));

    if (validFiles.length === 0) {
      return res.status(200).json({ message: 'No supported documents found to ingest', processedFiles: 0, totalChunks: 0 });
    }

    const points = [];
    const processedFiles = [];

    for (const filename of validFiles) {
      const fullPath = path.join(targetDir, filename);
      logger.info({ filename }, 'Parsing document');

      try {
        const parsed = await parseDocument(fullPath);
        const chunks = chunkText(parsed.content, {
          chunkSize: config.rag.chunkSize,
          chunkOverlap: config.rag.chunkOverlap,
        });

        for (const chunk of chunks) {
          const pointId = generatePointId(filename, chunk.index, chunk.content);
          const vector = await generateEmbedding(chunk.content);

          points.push({
            id: pointId,
            vector,
            payload: {
              source: filename,
              chunk_index: chunk.index,
              page: parsed.pageCount > 1 ? chunk.index + 1 : 1,
              text: chunk.content,
              token_count: chunk.tokenCount,
            },
          });
        }
        processedFiles.push(filename);
      } catch (docErr) {
        logger.error({ filename, err: docErr }, 'Failed to process document');
      }
    }

    if (points.length > 0) {
      await upsertPoints(points);
    }

    logger.info({ processedFiles: processedFiles.length, totalChunks: points.length }, 'Ingestion completed');

    return res.status(200).json({
      success: true,
      processedFiles: processedFiles.length,
      totalChunks: points.length,
      files: processedFiles,
    });
  } catch (err) {
    logger.error({ err }, 'Ingestion endpoint error');
    return res.status(500).json({ error: err.message || 'Internal server error during ingestion' });
  }
});

router.post('/query', async (req, res) => {
  try {
    const { query, topK, filter, similarityThreshold } = req.body || {};

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Field "query" is required and must be a string' });
    }

    const filterSource = filter?.source || null;
    const result = await processQuery(query, {
      topK,
      filterSource,
      similarityThreshold,
    });

    return res.status(200).json(result);
  } catch (err) {
    logger.error({ err }, 'Query endpoint error');
    return res.status(500).json({ error: err.message || 'Internal server error during query' });
  }
});
