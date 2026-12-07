const db = require('../db/connection');

const STATUS_ALIASES = {
  pending: ['SUBMITTED', 'DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED', 'UNDER_REVIEW'],
  approved: ['RESOLVED'],
  resolved: ['RESOLVED'],
  cancelled: ['CANCELLED'],
  लंबित: ['SUBMITTED', 'DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED', 'UNDER_REVIEW'],
  ಬಾಕಿ: ['SUBMITTED', 'DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED', 'UNDER_REVIEW'],
  పెండింగ్: ['SUBMITTED', 'DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED', 'UNDER_REVIEW'],
  நிலுவை: ['SUBMITTED', 'DOCUMENTS_PENDING', 'DOCUMENTS_SUBMITTED', 'UNDER_REVIEW']
};

function detectLanguage(query) {
  if (/[ಀ-೿]/.test(query)) return 'kn';
  if (/[ऀ-ॿ]/.test(query)) return 'hi';
  if (/[ఀ-౿]/.test(query)) return 'te';
  if (/[஀-௿]/.test(query)) return 'ta';
  return 'en';
}

async function findEntity(query, table, column) {
  const rows = await db.query(`SELECT DISTINCT ${column} AS value FROM ${table} WHERE ${column} IS NOT NULL`);
  const normalized = query.toLowerCase();
  const match = rows.find((row) => normalized.includes(String(row.value).toLowerCase()));
  if (match) return match.value;
  if (/bengaluru|bangalore/i.test(query)) {
    const alias = rows.find((row) => /bengaluru|bangalore/i.test(String(row.value)));
    return alias?.value || null;
  }
  if (/ಬೆಂಗಳೂರು|ಬೆಂಗಳೂರ|बेंगलुरु|బెంగళూరు|பெங்களூர/.test(query)) {
    const alias = rows.find((row) => /bengaluru|bangalore/i.test(String(row.value)));
    return alias?.value || null;
  }
  return null;
}

async function classifyQuery(query) {
  const normalized = query.toLowerCase();
  let intent = 'search_verification_requests';
  if (/how many|count|number of|कितने|ಎಷ್ಟು|ఎన్ని|எத்தனை/.test(normalized)) intent = 'count_verification_requests';
  else if (/volunteer|ಸ್ವಯಂಸೇವಕ|स्वयंसेवक|వాలంటీర్|தன்னார்வலர்/.test(normalized)) intent = 'search_volunteers';
  else if (/document|दस्तावेज|ದಾಖಲೆ|పత్ర|ஆவண/.test(normalized)) intent = 'search_documents';

  const statusToken = Object.keys(STATUS_ALIASES).find((token) => normalized.includes(token));
  const district = await findEntity(query, 'Constituency', 'district');
  const constituency = await findEntity(query, 'Constituency', 'name');
  const entities = {
    district,
    constituency,
    status: statusToken ? statusToken : null,
    requestType: /correction|सुधार|ತಿದ್ದು|సవరణ|திருத்த/.test(normalized) ? 'Correction Assistance' : null
  };
  const filters = {
    district: entities.district,
    constituency: entities.constituency,
    statuses: entities.status ? STATUS_ALIASES[entities.status] : null,
    requestType: entities.requestType
  };
  return { detectedLanguage: detectLanguage(query), intent, entities, filters };
}

function assertRoleAccess(role, intent) {
  const allowed = {
    search_verification_requests: ['CITIZEN', 'VOLUNTEER', 'ADMIN'],
    count_verification_requests: ['CITIZEN', 'VOLUNTEER', 'ADMIN'],
    search_documents: ['CITIZEN', 'VOLUNTEER', 'ADMIN'],
    search_volunteers: ['VOLUNTEER', 'ADMIN']
  };
  if (!allowed[intent]?.includes(role)) {
    const error = new Error('Your role is not authorized for this smart search.');
    error.status = 403;
    throw error;
  }
}

async function executeSearch(parsed, user) {
  assertRoleAccess(user.role, parsed.intent);
  const params = [];
  let sql;
  const conditions = [];
  const addStatus = (alias) => {
    if (parsed.filters.statuses) {
      conditions.push(`${alias}.current_status IN (${parsed.filters.statuses.map(() => '?').join(',')})`);
      params.push(...parsed.filters.statuses);
    }
  };
  if (parsed.intent === 'search_volunteers') {
    sql = 'SELECT v.volunteer_id, v.name, v.email, v.availability, v.skills, v.verification_status, a.name AS area, a.district FROM Volunteer v LEFT JOIN Area a ON a.area_id = v.area_id WHERE v.verification_status = ?';
    params.push('Approved');
    if (parsed.filters.district) { sql += ' AND a.district = ?'; params.push(parsed.filters.district); }
    sql += ' ORDER BY v.name ASC LIMIT 100';
  } else if (parsed.intent === 'search_documents') {
    sql = 'SELECT d.document_id, d.document_type, d.file_review_status, d.verification_status, c.name AS citizen_name, c.email AS citizen_email FROM Document d JOIN Citizen c ON c.citizen_id = d.citizen_id';
    if (user.role === 'CITIZEN') { conditions.push('d.citizen_id = ?'); params.push(user.citizen_id); }
    if (user.role === 'VOLUNTEER') { sql += ' JOIN Volunteer_Assignment va ON va.document_id = d.document_id'; conditions.push('va.volunteer_id = ? AND va.status IN (\'Active\', \'Completed\')'); params.push(user.volunteer_id); }
    if (parsed.filters.district) { sql += ' JOIN Address addr ON addr.address_id = c.address_id'; conditions.push('addr.district = ?'); params.push(parsed.filters.district); }
    if (parsed.filters.requestType) { conditions.push('d.document_type LIKE ?'); params.push(`%${parsed.filters.requestType}%`); }
    sql += conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    sql += ' ORDER BY d.document_id DESC LIMIT 100';
  } else {
    sql = 'SELECT vr.request_id, vr.request_type, vr.current_status, vr.submission_date, c.name AS citizen_name, co.name AS constituency, co.district FROM Verification_Request vr JOIN Citizen c ON c.citizen_id = vr.citizen_id LEFT JOIN Voter_Record voter ON voter.voter_id = vr.voter_id LEFT JOIN Constituency co ON co.constituency_id = voter.constituency_id';
    if (user.role === 'CITIZEN') { conditions.push('vr.citizen_id = ?'); params.push(user.citizen_id); }
    if (parsed.filters.district) { conditions.push('co.district = ?'); params.push(parsed.filters.district); }
    if (parsed.filters.constituency) { conditions.push('co.name = ?'); params.push(parsed.filters.constituency); }
    addStatus('vr');
    if (parsed.filters.requestType) { conditions.push('vr.request_type = ?'); params.push(parsed.filters.requestType); }
    sql += conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    if (parsed.intent === 'count_verification_requests') {
      sql = `SELECT COUNT(*) AS result_count FROM (${sql}) scoped_requests`;
      // LIMIT/order are not present in this branch.
    } else {
      sql += ' ORDER BY vr.submission_date DESC LIMIT 100';
    }
  }
  const rows = await db.query(sql, params);
  return { rows, count: parsed.intent === 'count_verification_requests' ? Number(rows[0]?.result_count || 0) : rows.length };
}

async function searchNaturalLanguage(query, user) {
  const parsed = await classifyQuery(query);
  const startedAt = Date.now();
  const result = await executeSearch(parsed, user);
  return { ...parsed, result, processingTimeMs: Date.now() - startedAt };
}

module.exports = { detectLanguage, classifyQuery, searchNaturalLanguage };
