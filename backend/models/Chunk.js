const mongoose = require('mongoose');

const chunkSchema = new mongoose.Schema({
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  filename: { type: String },
  text: { type: String, required: true },
  embedding: { type: [Number] }, // Gemini embedding vector
  chunkIndex: { type: Number },
  createdAt: { type: Date, default: Date.now }
});

// Index for basic queries
chunkSchema.index({ documentId: 1 });

module.exports = mongoose.model('Chunk', chunkSchema);
