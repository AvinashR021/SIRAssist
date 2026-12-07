const fs = require('node:fs');
const path = require('node:path');
const { classifyQuery, searchNaturalLanguage } = require('../backend/services/nlpSearchService');

const dataset = JSON.parse(fs.readFileSync(path.join(__dirname, 'ai_nlp_evaluation_dataset.json'), 'utf8'));
const admin = { role: 'ADMIN', user_id: 1 };
const metrics = { total: dataset.length, languageCorrect: 0, intentCorrect: 0, districtCorrect: 0, statusCorrect: 0, executionSuccess: 0, totalMs: 0, byLanguage: {} };

(async () => {
  for (const item of dataset) {
    const started = Date.now();
    const parsed = await classifyQuery(item.query);
    const elapsed = Date.now() - started;
    const languageCorrect = parsed.detectedLanguage === item.language;
    const intentCorrect = parsed.intent === item.intent;
    const districtCorrect = parsed.entities.district === item.district;
    const statusCorrect = parsed.entities.status === item.status || (!item.status && parsed.entities.status === null);
    let executionSuccess = false;
    try {
      await searchNaturalLanguage(item.query, admin);
      executionSuccess = true;
    } catch {}
    metrics.languageCorrect += Number(languageCorrect);
    metrics.intentCorrect += Number(intentCorrect);
    metrics.districtCorrect += Number(districtCorrect);
    metrics.statusCorrect += Number(statusCorrect);
    metrics.executionSuccess += Number(executionSuccess);
    metrics.totalMs += elapsed;
    const bucket = metrics.byLanguage[item.language] || { total: 0, languageCorrect: 0, intentCorrect: 0, entityCorrect: 0 };
    bucket.total += 1;
    bucket.languageCorrect += Number(languageCorrect);
    bucket.intentCorrect += Number(intentCorrect);
    bucket.entityCorrect += Number(districtCorrect && statusCorrect);
    metrics.byLanguage[item.language] = bucket;
  }
  const percentage = (value) => Number(((value / metrics.total) * 100).toFixed(2));
  const report = {
    generatedAt: new Date().toISOString(),
    dataset: 'tests/ai_nlp_evaluation_dataset.json',
    note: 'Metrics are measured from the deterministic NLP parser and live database execution. No external AI API was required for this run. Record-level search accuracy requires a frozen gold-record snapshot and is not claimed here.',
    metrics: {
      languageAccuracyPercent: percentage(metrics.languageCorrect),
      intentAccuracyPercent: percentage(metrics.intentCorrect),
      districtEntityAccuracyPercent: percentage(metrics.districtCorrect),
      statusEntityAccuracyPercent: percentage(metrics.statusCorrect),
      parameterizedQueryExecutionSuccessPercent: percentage(metrics.executionSuccess),
      averageParserTimeMs: Number((metrics.totalMs / metrics.total).toFixed(2))
    },
    byLanguage: metrics.byLanguage
  };
  fs.writeFileSync(path.join(__dirname, 'ai_nlp_evaluation_results.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
