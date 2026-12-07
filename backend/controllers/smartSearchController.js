const { searchNaturalLanguage } = require('../services/nlpSearchService');

async function search(req, res, next) {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query || query.length > 500) return res.status(400).json({ error: 'Search query is required and must be 500 characters or fewer.' });
    const result = await searchNaturalLanguage(query, req.user);
    res.json({ originalQuery: query, ...result, queryExecutionStatus: 'executed' });
  } catch (error) {
    next(error);
  }
}

module.exports = { search };
