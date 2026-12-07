const { generateText } = require('./aiProvider');
const { supportedLanguages } = require('./knowledgeBase');

const cache = new Map();
const fallbackTranslations = {
  kn: { 'Please upload a clearer copy.': 'ದಯವಿಟ್ಟು ಹೆಚ್ಚು ಸ್ಪಷ್ಟವಾದ ಪ್ರತಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.', 'Please upload a clear copy of your address proof.': 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ವಿಳಾಸ ಪುರಾವೆಯ ಸ್ಪಷ್ಟ ಪ್ರತಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.' },
  hi: { 'Please upload a clearer copy.': 'कृपया अधिक स्पष्ट प्रति अपलोड करें।', 'Please upload a clear copy of your address proof.': 'कृपया अपने पते के प्रमाण की स्पष्ट प्रति अपलोड करें।' },
  te: { 'Please upload a clearer copy.': 'దయచేసి మరింత స్పష్టమైన ప్రతిని అప్‌లోడ్ చేయండి.', 'Please upload a clear copy of your address proof.': 'దయచేసి మీ చిరునామా రుజువు యొక్క స్పష్టమైన ప్రతిని అప్‌లోడ్ చేయండి.' },
  ta: { 'Please upload a clearer copy.': 'தயவுசெய்து தெளிவான பிரதியைப் பதிவேற்றவும்.', 'Please upload a clear copy of your address proof.': 'தயவுசெய்து உங்கள் முகவரி சான்றின் தெளிவான பிரதியைப் பதிவேற்றவும்.' }
};

function redactSensitive(text) {
  return text.replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[EMAIL]').replace(/\b\d{10}\b/g, '[PHONE]').replace(/\b(?:EPIC|VOL|DOC|REQUEST)[#:/-]?\s*[A-Z0-9-]+\b/gi, '[REFERENCE]');
}

async function translateMessage(original, language) {
  const target = supportedLanguages.includes(language) ? language : 'en';
  if (!original || target === 'en') return { translated: original, source: 'original' };
  const key = `${target}:${original}`;
  if (cache.has(key)) return { translated: cache.get(key), source: 'cache' };
  const fallback = fallbackTranslations[target]?.[original];
  if (fallback) { cache.set(key, fallback); return { translated: fallback, source: 'local_fallback' }; }

  const safeText = redactSensitive(original).slice(0, 1000);
  const result = await generateText({
    systemInstruction: `Translate the supplied SIRAssist volunteer feedback into language code ${target}. Preserve [EMAIL], [PHONE], and [REFERENCE] tokens exactly. Return only the translation. Do not add policy or advice.`,
    prompt: safeText
  });
  if (result.available) {
    cache.set(key, result.text);
    return { translated: result.text, source: 'ai' };
  }
  return { translated: original, source: 'original_fallback' };
}

module.exports = { translateMessage, redactSensitive };
