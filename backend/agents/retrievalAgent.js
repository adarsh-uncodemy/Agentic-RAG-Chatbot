const Chunk = require('../models/Chunk');
const { generateEmbedding } = require('../config/gemini');

/**
 * Simple cosine similarity
 */
function cosineSimilarity(a, b) {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
}

/**
 * Retrieval Agent
 * - Embeds queries
 * - Searches MongoDB chunks
 * - Retries with rewritten queries if results are poor
 */
async function retrievalAgent(queries, topK = 5) {
  let allChunks = await Chunk.find({}).lean();
  if (allChunks.length === 0) {
    return { chunks: [], retried: false };
  }

  async function search(queryList) {
    const results = [];
    for (const q of queryList) {
      try {
        const emb = await generateEmbedding(q);
        const scored = allChunks
          .map((c) => ({
            ...c,
            score: cosineSimilarity(emb, c.embedding || [])
          }))
          .filter((c) => c.score > 0.25)
          .sort((a, b) => b.score - a.score)
          .slice(0, topK);
        results.push(...scored);
      } catch (err) {
        console.error('Embedding error:', err.message);
      }
    }

    // Deduplicate by text
    const seen = new Set();
    return results
      .filter((r) => {
        const key = r.text.substring(0, 100);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  let chunks = await search(queries);
  let retried = false;

  // Retry if too few results
  if (chunks.length < 2 && queries.length > 0) {
    retried = true;
    const retryQueries = queries.map((q) => `key information about ${q}`);
    const retryChunks = await search(retryQueries);
    // Merge
    const existing = new Set(chunks.map((c) => c._id.toString()));
    for (const c of retryChunks) {
      if (!existing.has(c._id.toString())) chunks.push(c);
    }
    chunks = chunks.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  return { chunks, retried };
}

module.exports = retrievalAgent;
