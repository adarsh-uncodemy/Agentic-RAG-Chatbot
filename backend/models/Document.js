const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  originalName: { type: String },
  size: { type: Number },
  mimeType: { type: String },
  status: { type: String, enum: ['processing', 'indexed', 'failed'], default: 'processing' },
  chunkCount: { type: Number, default: 0 },
  uploadedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Document', documentSchema);
