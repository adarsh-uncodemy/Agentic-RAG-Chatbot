const express = require('express');
const router = express.Router();
const retrievalAgent = require('../agents/retrievalAgent');

router.post('/', async (req, res) => {
  try {
    const { query, topK = 5 } = req.body;
    if (!query) return res.status(400).json({ error: 'query is required' });

    const result = await retrievalAgent([query], topK);
    res.json({
      query,
      results: result.chunks.map((c) => ({
        text: c.text,
        filename: c.filename,
        score: c.score,
        chunkIndex: c.chunkIndex
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
