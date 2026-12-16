import { Router } from 'express';
import multer from 'multer';
import Book from '../models/Book.js';
import { getGridBucket } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import path from 'node:path';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, done) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.mimetype)) {
      const error = new Error('Cover must be a JPG, PNG, WEBP or SVG image.');
      error.status = 400;
      return done(error);
    }
    done(null, true);
  },
});

function finishUpload(bucket, file) {
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(file.originalname, {
      metadata: { contentType: file.mimetype, uploadedAt: new Date() },
    });
    stream.on('error', reject);
    stream.on('finish', () => resolve(stream.id));
    stream.end(file.buffer);
  });
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = {};
    const search = req.query.search?.trim();
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = ['title', 'author', 'description'].map(field => ({ [field]: new RegExp(safeSearch, 'i') }));
    }
    if (req.query.category && req.query.category !== 'all') filter.category = req.query.category;
    const selectedFormat = req.query.format && req.query.format !== 'all' ? req.query.format : null;
    if (selectedFormat && req.query.availability === 'available') {
      filter.formats = { $elemMatch: { name: selectedFormat, availableCopies: { $gt: 0 } } };
    } else if (selectedFormat) {
      filter['formats.name'] = selectedFormat;
    } else if (req.query.availability === 'available') {
      filter.formats = { $elemMatch: { availableCopies: { $gt: 0 } } };
    }

    const [books, total] = await Promise.all([
      Book.find(filter).sort({ title: 1 }).skip((page - 1) * limit).limit(limit),
      Book.countDocuments(filter),
    ]);
    res.json({ books, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/cover', async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id).select('coverFileId');
    if (!book?.coverFileId) return res.status(404).json({ message: 'Cover image not found.' });
    const bucket = getGridBucket();
    const files = await bucket.find({ _id: book.coverFileId }).toArray();
    if (!files.length) return res.status(404).json({ message: 'Cover image not found.' });
    const extension = path.extname(files[0].filename || '').toLowerCase();
    const imageTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
    };
    const contentType = files[0].metadata?.contentType || imageTypes[extension] || 'application/octet-stream';
    res.set('Content-Type', contentType);
    bucket.openDownloadStream(book.coverFileId).on('error', next).pipe(res);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.json({ book });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, upload.single('cover'), async (req, res, next) => {
  let coverFileId;
  try {
    const formats = JSON.parse(req.body.formats || '[]');
    if (!req.file) return res.status(400).json({ message: 'A cover image is required.' });
    coverFileId = await finishUpload(getGridBucket(), req.file);
    const book = await Book.create({
      title: req.body.title,
      author: req.body.author,
      description: req.body.description,
      category: req.body.category,
      formats,
      coverFileId,
    });
    res.status(201).json({ book });
  } catch (error) {
    if (coverFileId) getGridBucket().delete(coverFileId).catch(() => {});
    if (error instanceof SyntaxError) return res.status(400).json({ message: 'Formats must be valid JSON.' });
    next(error);
  }
});

export { finishUpload };
export default router;
