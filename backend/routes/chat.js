const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const runSupervisor = require('../agents/supervisor');

// POST /api/chat  { message, history?, chatId? }
router.post('/', async (req, res) => {
  try {
    const { message, history = [], chatId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Run the multi-agent pipeline
    const result = await runSupervisor(message.trim(), history);

    // Optionally save to MongoDB
    let chat;
    if (chatId) {
      chat = await Chat.findById(chatId);
    }
    if (!chat) {
      chat = new Chat({ title: message.substring(0, 60) });
    }

    chat.messages.push({ role: 'user', content: message });
    chat.messages.push({
      role: 'assistant',
      content: result.answer,
      sources: result.sources,
      trace: result.trace
    });
    chat.updatedAt = new Date();
    await chat.save();

    res.json({
      answer: result.answer,
      sources: result.sources,
      trace: result.trace,
      chatId: chat._id
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({
      error: err.message || 'Failed to process chat',
      answer: 'Sorry, something went wrong. Please check your Gemini API key and try again.'
    });
  }
});

// GET recent chats
router.get('/', async (req, res) => {
  try {
    const chats = await Chat.find().sort({ updatedAt: -1 }).limit(20).select('title updatedAt createdAt');
    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
