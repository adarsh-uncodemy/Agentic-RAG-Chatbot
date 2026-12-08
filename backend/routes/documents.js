const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdf = require('pdf-parse');
const Document = require('../models/Document');
const Chunk = require('../models/Chunk');
const { generateEmbedding } = require('../config/gemini');

// Ensure uploads folder exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.txt', '.md', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext) || file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, TXT, MD files are supported in this demo'));
    }
  }
});

// Simple text chunker
function chunkText(text, size = 900, overlap = 150) {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + size, text.length);
    chunks.push(text.slice(start, end).trim());
    start += size - overlap;
  }
  return chunks.filter((c) => c.length > 40);
}

// GET all documents
router.get('/', async (req, res) => {
  try {
    const docs = await Document.find().sort({ uploadedAt: -1 });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST upload + index
router.post('/upload', upload.array('files', 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const results = [];

    for (const file of req.files) {
      const doc = new Document({
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        status: 'processing'
      });
      await doc.save();

      try {
        let text = '';
        const ext = path.extname(file.originalname).toLowerCase();

        if (ext === '.pdf') {
          const dataBuffer = fs.readFileSync(file.path);
          const pdfData = await pdf(dataBuffer);
          text = pdfData.text;
        } else {
          text = fs.readFileSync(file.path, 'utf8');
        }

        const pieces = chunkText(text);
        let indexed = 0;

        for (let i = 0; i < pieces.length; i++) {
          try {
            const embedding = await generateEmbedding(pieces[i]);
            await Chunk.create({
              documentId: doc._id,
              filename: file.originalname,
              text: pieces[i],
              embedding,
              chunkIndex: i
            });
            indexed++;
          } catch (embErr) {
            console.error('Embedding failed for chunk', i, embErr.message);
          }
        }

        doc.status = 'indexed';
        doc.chunkCount = indexed;
        await doc.save();

        results.push({
          id: doc._id,
          filename: file.originalname,
          chunks: indexed,
          status: 'indexed'
        });
      } catch (err) {
        doc.status = 'failed';
        await doc.save();
        results.push({
          filename: file.originalname,
          status: 'failed',
          error: err.message
        });
      }
    }

    res.json({ message: 'Upload complete', results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE document + its chunks
router.delete('/:id', async (req, res) => {
  try {
    const doc = await Document.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    await Chunk.deleteMany({ documentId: req.params.id });

    // Remove file
    const filePath = path.join(uploadDir, doc.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    res.json({ message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
