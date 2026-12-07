/**
 * Verifies real file-signature uploads and authorized retrieval for every
 * supported document format.
 */
const assert = require('node:assert/strict');
const db = require('../backend/db/connection');
const app = require('../backend/server');

const TEST_PORT = 5077;
const baseURL = `http://localhost:${TEST_PORT}/api`;
let server;

const formats = [
  { name: 'JPG', filename: 'format-check.jpg', mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01] },
  { name: 'JPEG', filename: 'format-check.jpeg', mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01] },
  { name: 'PNG', filename: 'format-check.png', mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { name: 'PDF', filename: 'format-check.pdf', mime: 'application/pdf', bytes: Array.from(new TextEncoder().encode('%PDF-1.4 format check')) }
];

async function request(method, path, body, token, isFormData = false) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  if (!isFormData) headers['Content-Type'] = 'application/json';
  const options = { method, headers };
  if (body !== null && body !== undefined) {
    options.body = isFormData ? body : JSON.stringify(body);
  }
  const response = await fetch(`${baseURL}${path}`, options);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.arrayBuffer();
  return { response, data };
}

async function login(email) {
  const { response, data } = await request('POST', '/auth/login', { email, password: 'password123' });
  assert.equal(response.status, 200, `login failed for ${email}`);
  return data.token;
}

async function run() {
  server = app.listen(TEST_PORT);
  try {
    const citizenToken = await login('ramesh.k@example.com');
    const uploaded = [];

    for (const format of formats) {
      const form = new FormData();
      form.append('document_file', new Blob([new Uint8Array(format.bytes)], { type: format.mime }), format.filename);
      form.append('document_type', `Format verification ${format.name}`);
      form.append('description', `Upload format verification for ${format.name}`);

      const result = await request('POST', '/documents/upload', form, citizenToken, true);
      assert.equal(result.response.status, 201, `${format.name} upload should return 201`);
      assert.ok(result.data.document_id, `${format.name} upload should return a document id`);
      uploaded.push({ ...format, documentId: result.data.document_id });
    }

    for (const format of uploaded) {
      const detail = await request('GET', `/documents/${format.documentId}`, null, citizenToken);
      assert.equal(detail.response.status, 200, `${format.name} citizen detail should be authorized`);
      const version = detail.data.versions.find((item) => item.original_filename === format.filename);
      assert.ok(version, `${format.name} version should be returned to the citizen`);

      const citizenFile = await request('GET', `/documents/${format.documentId}/versions/${version.version_id}/file`, null, citizenToken);
      assert.equal(citizenFile.response.status, 200, `${format.name} citizen retrieval should be authorized`);
      assert.equal(citizenFile.response.headers.get('content-type'), format.mime);

      const assignments = await db.query(
        'SELECT volunteer_id FROM Volunteer_Assignment WHERE document_id = ? AND status = \'Active\' LIMIT 1',
        [format.documentId]
      );
      assert.ok(assignments.length > 0, `${format.name} should be assigned to a volunteer for retrieval testing`);
      const volunteers = await db.query('SELECT email FROM Volunteer WHERE volunteer_id = ?', [assignments[0].volunteer_id]);
      const volunteerToken = await login(volunteers[0].email);
      const volunteerFile = await request('GET', `/documents/${format.documentId}/versions/${version.version_id}/file`, null, volunteerToken);
      assert.equal(volunteerFile.response.status, 200, `${format.name} volunteer retrieval should be authorized`);
      assert.equal(volunteerFile.response.headers.get('content-type'), format.mime);

      console.log(`PASS ${format.name}: upload, citizen detail/retrieval, volunteer retrieval`);
    }
  } finally {
    if (server) server.close();
  }
}

run().then(() => {
  process.exit(0);
}).catch((error) => {
  console.error(error);
  if (server) server.close();
  process.exit(1);
});
