const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config/env');
const { AppError } = require('../utils/errors');

fs.mkdirSync(config.uploads.dir, { recursive: true });

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']],
  ['image/webp', ['.webp']],
  ['image/gif', ['.gif']],
  ['application/pdf', ['.pdf']],
  ['text/plain', ['.txt']],
  ['text/markdown', ['.md']],
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.uploads.dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

function fileFilter(req, file, cb) {
  const allowedExts = ALLOWED_MIME_TYPES.get(file.mimetype);
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!allowedExts || !allowedExts.includes(ext)) {
    return cb(
      new AppError(
        'Unsupported attachment type. Allowed: JPG, PNG, WEBP, GIF, PDF, TXT, MD.',
        400,
        'INVALID_FILE_TYPE'
      )
    );
  }
  cb(null, true);
}

const uploadAttachment = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.uploads.maxBytes,
    files: 3,
  },
});

module.exports = { uploadAttachment, ALLOWED_MIME_TYPES };
