const config = require('../config/env');
const { AppError } = require('../utils/errors');

function getAiStatus() {
  if (config.ai.provider === 'openai' && config.ai.openaiApiKey) {
    return {
      configured: true,
      provider: 'openai',
      model: config.ai.openaiModel,
    };
  }
  if (config.ai.geminiApiKey) {
    return {
      configured: true,
      provider: 'gemini',
      model: config.ai.geminiModel,
    };
  }
  if (config.ai.openaiApiKey) {
    return {
      configured: true,
      provider: 'openai',
      model: config.ai.openaiModel,
    };
  }
  return {
    configured: false,
    provider: null,
    model: null,
    message:
      'AI discussion prompts are disabled because no GEMINI_API_KEY or OPENAI_API_KEY is configured on the server.',
  };
}

async function callGemini({ prompt }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.ai.geminiModel
  )}:generateContent?key=${encodeURIComponent(config.ai.geminiApiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new AppError(
      `Gemini AI service returned ${response.status}: ${errText.slice(0, 200)}`,
      502,
      'AI_PROVIDER_ERROR'
    );
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return rawText;
}

async function callOpenAI({ prompt }) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.ai.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.ai.openaiModel,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a warm, thoughtful book-club host for ESCAPE. Always return valid JSON with a "prompts" array of 5 concise, insightful discussion questions.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new AppError(
      `OpenAI service returned ${response.status}: ${errText.slice(0, 200)}`,
      502,
      'AI_PROVIDER_ERROR'
    );
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '';
}

async function generateDiscussionPrompts({ title, author, genre, description }) {
  const status = getAiStatus();
  if (!status.configured) {
    throw new AppError(status.message, 503, 'AI_NOT_CONFIGURED');
  }

  const prompt = [
    `Generate 5 cozy, spoiler-safe book club discussion questions for the book:`,
    `Title: ${title}`,
    `Author: ${author}`,
    `Genre: ${genre}`,
    `Description: ${description || 'No description provided.'}`,
    `Return JSON strictly in the format: {"prompts": ["question 1", "question 2", "question 3", "question 4", "question 5"]}.`,
  ].join('\n');

  const rawText =
    status.provider === 'openai'
      ? await callOpenAI({ prompt })
      : await callGemini({ prompt });

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (_) {
    throw new AppError('AI provider returned an unreadable response.', 502, 'AI_PARSE_ERROR');
  }

  const prompts = Array.isArray(parsed?.prompts)
    ? parsed.prompts.map((q) => String(q).trim()).filter(Boolean).slice(0, 6)
    : [];

  if (!prompts.length) {
    throw new AppError('AI provider returned no discussion prompts.', 502, 'AI_EMPTY_RESPONSE');
  }

  return {
    provider: status.provider,
    model: status.model,
    prompts,
  };
}

module.exports = { getAiStatus, generateDiscussionPrompts };
