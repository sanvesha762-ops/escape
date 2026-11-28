const bcrypt = require('bcrypt');
const User = require('../models/User');
const Membership = require('../models/Membership');
const {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  parseDurationMs,
} = require('../services/tokenService');
const config = require('../config/env');
const { AppError, asyncHandler } = require('../utils/errors');

function setRefreshCookie(res, refreshToken) {
  res.cookie('escape_refresh_token', refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: parseDurationMs(config.jwt.refreshExpiresIn),
    path: '/api/auth',
  });
}

async function issueTokenPair(user, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + parseDurationMs(config.jwt.refreshExpiresIn));

  const userWithTokens = await User.findById(user._id).select('+refreshTokens');
  const activeTokens = (userWithTokens.refreshTokens || []).filter(
    (t) => t.expiresAt > new Date()
  );
  activeTokens.push({ tokenHash, expiresAt });
  // Keep at most 5 active sessions per account
  userWithTokens.refreshTokens = activeTokens.slice(-5);
  await userWithTokens.save();

  setRefreshCookie(res, refreshToken);
  return { accessToken, refreshToken };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, bio } = req.body;
  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400, 'MISSING_FIELDS');
  }
  if (String(password).length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400, 'WEAK_PASSWORD');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with that email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(String(password), 10);

  // Security rule: all public signups start as 'reader' regardless of body.role
  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'reader',
    ...(bio ? { bio: String(bio).trim() } : {}),
  });

  const tokens = await issueTokenPair(user, res);
  res.status(201).json({
    message: 'Welcome to ESCAPE, dear escaper!',
    user: user.toSafeObject(),
    ...tokens,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required.', 400, 'MISSING_CREDENTIALS');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const matches = await bcrypt.compare(String(password), user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const tokens = await issueTokenPair(user, res);
  res.json({
    message: `Welcome back, ${user.name}.`,
    user: user.toSafeObject(),
    ...tokens,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.body?.refreshToken || req.cookies?.escape_refresh_token;
  if (!incomingToken) {
    throw new AppError('Refresh token is required.', 401, 'MISSING_REFRESH_TOKEN');
  }

  let payload;
  try {
    payload = verifyRefreshToken(incomingToken);
  } catch (_) {
    throw new AppError('Refresh token is invalid or expired.', 401, 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(payload.sub).select('+refreshTokens');
  if (!user) {
    throw new AppError('Account not found.', 401, 'UNAUTHORIZED');
  }

  const incomingHash = hashToken(incomingToken);
  const matchingIndex = (user.refreshTokens || []).findIndex(
    (item) => item.tokenHash === incomingHash && item.expiresAt > new Date()
  );
  if (matchingIndex === -1) {
    throw new AppError('Refresh token has been revoked or expired.', 401, 'REVOKED_REFRESH_TOKEN');
  }

  // Rotate token: remove the used refresh token and issue a fresh pair
  user.refreshTokens.splice(matchingIndex, 1);
  await user.save();

  const tokens = await issueTokenPair(user, res);
  res.json({
    user: user.toSafeObject(),
    ...tokens,
  });
});

const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.body?.refreshToken || req.cookies?.escape_refresh_token;
  if (incomingToken) {
    try {
      const payload = verifyRefreshToken(incomingToken);
      const user = await User.findById(payload.sub).select('+refreshTokens');
      if (user) {
        const incomingHash = hashToken(incomingToken);
        user.refreshTokens = (user.refreshTokens || []).filter(
          (item) => item.tokenHash !== incomingHash
        );
        await user.save();
      }
    } catch (_) {
      // Clear cookie even if token was already expired
    }
  }
  res.clearCookie('escape_refresh_token', { path: '/api/auth' });
  res.json({ message: 'Signed out cleanly.' });
});

const me = asyncHandler(async (req, res) => {
  const memberships = await Membership.find({ userId: req.user._id })
    .populate('clubId', 'name slug genre coverClass glyph hostId')
    .lean();

  res.json({
    user: req.user.toSafeObject(),
    memberships: memberships.map((m) => ({
      id: m._id,
      clubId: m.clubId?._id,
      club: m.clubId,
      role: m.role,
      status: m.status,
    })),
  });
});

module.exports = { register, login, refresh, logout, me };
