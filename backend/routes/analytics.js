const express = require('express');
const router = express.Router();
const Document = require('../models/Document');
const Chunk = require('../models/Chunk');
const Chat = require('../models/Chat');

router.get('/', async (req, res) => {
  try {
    const [docCount, chunkCount, chatCount] = await Promise.all([
      Document.countDocuments(),
      Chunk.countDocuments(),
      Chat.countDocuments()
    ]);

    res.json({
      documents: docCount,
      chunks: chunkCount,
      chats: chatCount,
      status: 'ok'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
