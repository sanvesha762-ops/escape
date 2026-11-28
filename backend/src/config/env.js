const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const candidateEnvPaths = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../.env'),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5001,
  clientOrigins: [...new Set([
    ...(process.env.CLIENT_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean),
    ...(process.env.NODE_ENV === 'production'
      ? []
      : ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174']),
  ])],
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/escape_bookclub',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'escape-dev-access-secret-key',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'escape-dev-refresh-secret-key',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  uploads: {
    maxBytes: Number(process.env.MAX_UPLOAD_BYTES) || 5 * 1024 * 1024,
    dir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
  },
  ai: {
    provider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
};

module.exports = config;
