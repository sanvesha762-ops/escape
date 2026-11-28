require('../config/env');
const config = require('../config/env');
console.log(JSON.stringify({
  nodeEnv: config.nodeEnv,
  port: config.port,
  clientOrigins: config.clientOrigins,
  mongodbConfigured: Boolean(config.mongodbUri),
  aiProvider: config.ai.provider,
  aiConfigured: config.ai.provider === 'openai' ? Boolean(config.ai.openaiApiKey) : Boolean(config.ai.geminiApiKey),
}, null, 2));
