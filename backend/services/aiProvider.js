const DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

function getConfig() {
  return {
    enabled: String(process.env.AI_ENABLED || 'false').toLowerCase() === 'true',
    provider: process.env.AI_PROVIDER || 'gemini',
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    baseUrl: process.env.GEMINI_API_URL || DEFAULT_GEMINI_BASE_URL,
    timeoutMs: Number(process.env.AI_TIMEOUT_MS || 15000)
  };
}

async function generateText({ systemInstruction, prompt, history = [] }) {
  const config = getConfig();
  if (!config.enabled || config.provider !== 'gemini' || !config.apiKey) {
    return { available: false, reason: 'AI provider is not configured.' };
  }

  const contents = [
    ...history.slice(-8).map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(message.content).slice(0, 2000) }] })),
    { role: 'user', parts: [{ text: prompt }] }
  ];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const response = await fetch(`${config.baseUrl.replace(/\/$/, '')}/models/${encodeURIComponent(config.model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.apiKey },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: systemInstruction }] }, contents, generationConfig: { temperature: 0.2, maxOutputTokens: 500 } }),
      signal: controller.signal
    });
    if (!response.ok) return { available: false, reason: `AI provider returned HTTP ${response.status}.` };
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    return text ? { available: true, text } : { available: false, reason: 'AI provider returned an empty response.' };
  } catch (error) {
    return { available: false, reason: error.name === 'AbortError' ? 'AI provider timed out.' : 'AI provider is unavailable.' };
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { getConfig, generateText };
