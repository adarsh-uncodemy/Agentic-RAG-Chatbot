const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Agentic RAG API is running',
    timestamp: new Date().toISOString(),
    models: {
      chat: process.env.CHAT_MODEL || 'gemini-2.0-flash',
      embedding: process.env.EMBEDDING_MODEL || 'text-embedding-004'
    }
  });
});

module.exports = router;
