const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.clientOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(config.uploads.dir, { fallthrough: false, maxAge: '1h' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'escape-api', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/books', require('./routes/bookRoutes'));
app.use('/api/collection', require('./routes/collectionRoutes'));
app.use('/api/clubs', require('./routes/clubRoutes'));
app.use('/api', require('./routes/clubChildRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/trades', require('./routes/tradeRoutes'));
app.use('/api/reports', require('./routes/memberReportRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
