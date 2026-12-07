const { translateMessage } = require('../services/translationService');

async function translate(req, res) {
  const original = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const language = typeof req.body?.language === 'string' ? req.body.language : 'en';
  if (!original || original.length > 2000) return res.status(400).json({ error: 'Message is required and must be 2000 characters or fewer.' });
  const result = await translateMessage(original, language);
  res.json({ original, ...result, language, machineTranslated: result.source !== 'original' && result.source !== 'original_fallback' });
}

module.exports = { translate };
