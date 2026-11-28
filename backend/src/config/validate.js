function validateProductionConfig(config, env = process.env) {
  if (config.nodeEnv !== 'production') return;
  const missing = [];
  const accessSecret = String(env.JWT_ACCESS_SECRET || '');
  const refreshSecret = String(env.JWT_REFRESH_SECRET || '');
  if (accessSecret.length < 32 || /replace|change-me|dev-access/i.test(accessSecret)) missing.push('JWT_ACCESS_SECRET (at least 32 random characters)');
  if (refreshSecret.length < 32 || /replace|change-me|dev-refresh/i.test(refreshSecret)) missing.push('JWT_REFRESH_SECRET (at least 32 random characters)');
  if (accessSecret.length >= 32 && accessSecret === refreshSecret) missing.push('distinct access and refresh secrets');
  if (!env.MONGODB_URI) missing.push('MONGODB_URI');
  if (!String(env.CLIENT_ORIGIN || '').split(',').some((value) => /^https:\/\//i.test(value.trim()))) {
    missing.push('CLIENT_ORIGIN (one or more HTTPS frontend origins)');
  }
  if (missing.length) {
    throw new Error(`Production configuration is incomplete: ${missing.join(', ')}.`);
  }
}

module.exports = { validateProductionConfig };
