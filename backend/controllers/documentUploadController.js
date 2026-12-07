/**
 * SIRAssist – Document Upload Controller
 * Handles: citizen upload, listing, file streaming, resubmission.
 * All file access is gated behind authentication + ownership checks.
 * Uses MySQL transactions and row-level locking (FOR UPDATE) to prevent concurrency anomalies.
 */
const path = require('path');
const fs   = require('fs');
const db   = require('../db/connection');
const { UPLOAD_DIR } = require('../middleware/uploadMiddleware');
const { autoAssignDocument } = require('../services/regionAssignmentService');

function removeUploadedFile(file) {
  if (!file) return;
  try { fs.unlinkSync(path.join(UPLOAD_DIR, file.filename)); } catch {}
}

function validateStoredFile(file) {
  const signatures = {
    'application/pdf': Buffer.from('%PDF-'),
    'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]),
    'image/jpg': Buffer.from([0xff, 0xd8, 0xff]),
    'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  };
  const signature = signatures[file.mimetype];
  const storedPath = path.resolve(UPLOAD_DIR, file.filename);
  if (!signature || !fs.existsSync(storedPath)) return false;
  const actual = Buffer.alloc(signature.length);
  const fd = fs.openSync(storedPath, 'r');
  try { fs.readSync(fd, actual, 0, signature.length, 0); } finally { fs.closeSync(fd); }
  return actual.equals(signature);
}

function resolveStoredFile(storageKey) {
  if (!storageKey || path.basename(storageKey) !== storageKey) return null;
  const root = path.resolve(UPLOAD_DIR);
  const resolved = path.resolve(root, storageKey);
  const relative = path.relative(root, resolved);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative) ? resolved : null;
}

// ─── CITIZEN: Upload a new document file ────────────────────────────────────
async function uploadDocument(req, res, next) {
  try {
    const citizenId = req.user?.citizen_id;
    const userId    = req.user?.user_id;
    if (!citizenId) {
      removeUploadedFile(req.file);
      return res.status(403).json({ error: 'Only citizens can upload documents.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please select a valid document file (PDF, JPG, JPEG, PNG).' });
    }
    if (!validateStoredFile(req.file)) {
      removeUploadedFile(req.file);
      return res.status(400).json({ error: 'The uploaded file content does not match an allowed PDF or image.' });
    }

    const { document_type, description, request_id } = req.body;
    if (!document_type || !document_type.trim()) {
      removeUploadedFile(req.file);
      return res.status(400).json({ error: 'Document type is required.' });
    }

    // Validate request_id if supplied
    let validRequestId = null;
    if (request_id && request_id !== '' && request_id !== 'null') {
      const rid = parseInt(request_id);
      if (!isNaN(rid)) {
        const rows = await db.query(
          'SELECT request_id FROM Verification_Request WHERE request_id = ? AND citizen_id = ?',
          [rid, citizenId]
        );
        if (!rows || rows.length === 0) {
          removeUploadedFile(req.file);
          return res.status(400).json({ error: 'Selected verification request does not belong to your account.' });
        }
        validRequestId = rid;
      }
    }

    // Atomic transaction: Insert Document and Document_Version
    const result = await db.executeTransaction(async (conn) => {
      const docRefMasked = `UP-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const [docRes] = await conn.query(
        `INSERT INTO Document
           (citizen_id, request_id, document_type, document_reference_masked, issue_date,
            current_version, file_review_status, description, verification_status)
         VALUES (?, ?, ?, ?, CURDATE(), 1, 'Pending Assignment', ?, 'Pending')`,
        [citizenId, validRequestId, document_type.trim(), docRefMasked, description?.trim() || null]
      );
      const documentId = docRes.insertId;

      await conn.query(
        `INSERT INTO Document_Version
           (document_id, version_number, storage_key, original_filename, mime_type, file_size_bytes, uploaded_by)
         VALUES (?, 1, ?, ?, ?, ?, ?)`,
        [documentId, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, userId]
      );

      // Automated Region-Based Volunteer Assignment (Priority 2)
      // Upload must NOT fail if regional volunteer assignment fails or if no volunteer is available
      let assignment = null;
      try {
        assignment = await autoAssignDocument(documentId, citizenId, conn);
      } catch (assignErr) {
        console.error('Regional auto-assignment warning (fallback to Pending Assignment):', assignErr);
      }

      return { documentId, assignment };
    });

    res.status(201).json({
      message: result.assignment
        ? `Document uploaded successfully and assigned to ${result.assignment.volunteer_name}.`
        : 'Document uploaded successfully. It is queued for volunteer assignment.',
      document_id: result.documentId,
      version_number: 1,
      status: result.assignment ? 'Pending Review' : 'Pending Assignment',
      assigned_volunteer: result.assignment ? {
        volunteer_id: result.assignment.volunteer_id,
        volunteer_name: result.assignment.volunteer_name,
        match_level: result.assignment.match_level
      } : null
    });
  } catch (err) {
    if (req.file) {
      removeUploadedFile(req.file);
    }
    next(err);
  }
}

// ─── CITIZEN: List my uploaded documents ────────────────────────────────────
async function getMyDocuments(req, res, next) {
  try {
    const citizenId = req.user?.citizen_id;
    if (!citizenId) return res.status(403).json({ error: 'Citizen session required.' });

    const rows = await db.query(
      `SELECT
         d.document_id, d.document_type, d.description, d.current_version,
         d.file_review_status, d.created_at AS uploaded_at, d.request_id,
         v.version_id, v.original_filename, v.file_size_bytes, v.mime_type, v.uploaded_at AS file_uploaded_at,
         r.review_id, r.review_decision, r.issue_category, r.feedback_message,
         r.additional_document_request, r.reviewed_at,
         vol.name AS reviewer_name,
         va_latest.volunteer_id AS assigned_volunteer_id,
         va_latest.status AS assignment_status,
         va_latest.assigned_at AS assignment_date,
         asgn_vol.name AS assigned_volunteer_name,
         asgn_vol.email AS assigned_volunteer_email,
         asgn_vol.mobile AS assigned_volunteer_mobile
       FROM Document d
       LEFT JOIN Document_Version v
         ON v.document_id = d.document_id AND v.version_number = d.current_version
       LEFT JOIN Document_Review r ON r.version_id = v.version_id
       LEFT JOIN Volunteer vol ON vol.volunteer_id = r.volunteer_id
       LEFT JOIN Volunteer_Assignment va_latest
         ON va_latest.assignment_id = (
           SELECT MAX(va2.assignment_id)
           FROM Volunteer_Assignment va2
           WHERE va2.document_id = d.document_id
             AND va2.status IN ('Active', 'Completed')
         )
       LEFT JOIN Volunteer asgn_vol ON asgn_vol.volunteer_id = va_latest.volunteer_id
       WHERE d.citizen_id = ?
       ORDER BY d.document_id DESC`,
      [citizenId]
    );

    res.json(rows || []);
  } catch (err) {
    next(err);
  }
}

// ─── CITIZEN / AUTHENTICATED: Get document details & version history ────────
async function getDocumentDetail(req, res, next) {
  try {
    const citizenId   = req.user?.citizen_id;
    const volunteerId = req.user?.volunteer_id;
    const role        = req.user?.role;
    const documentId  = parseInt(req.params.id);

    if (isNaN(documentId)) return res.status(400).json({ error: 'Invalid document ID.' });

    // Authorization check
    let authorized = false;
    if (role === 'CITIZEN' && citizenId) {
      const docs = await db.query(
        'SELECT document_id FROM Document WHERE document_id = ? AND citizen_id = ?',
        [documentId, citizenId]
      );
      authorized = docs.length > 0;
    } else if (role === 'VOLUNTEER' && volunteerId) {
      // Check active or completed assignment, or previous review on record
      const assigned = await db.query(
        `SELECT assignment_id FROM Volunteer_Assignment
         WHERE document_id = ? AND volunteer_id = ? AND status IN ('Active', 'Completed')
         LIMIT 1`,
        [documentId, volunteerId]
      );
      if (assigned && assigned.length > 0) {
        authorized = true;
      } else {
        const rev = await db.query(
          `SELECT r.review_id FROM Document_Review r
           JOIN Document_Version v ON v.version_id = r.version_id
           WHERE v.document_id = ? AND r.volunteer_id = ?
           LIMIT 1`,
          [documentId, volunteerId]
        );
        authorized = rev && rev.length > 0;
      }
    } else if (role === 'ADMIN') {
      authorized = true;
    }

    if (!authorized) {
      return res.status(403).json({ error: 'Access denied. You do not have permission to view this document.' });
    }

    const docRows = await db.query(
      `SELECT d.*, c.name AS citizen_name, c.email AS citizen_email,
              va_latest.volunteer_id AS assigned_volunteer_id,
              va_latest.status AS assignment_status,
              va_latest.assigned_at AS assignment_date,
              asgn_vol.name AS assigned_volunteer_name,
              asgn_vol.email AS assigned_volunteer_email,
              asgn_vol.mobile AS assigned_volunteer_mobile
       FROM Document d
       JOIN Citizen c ON c.citizen_id = d.citizen_id
       LEFT JOIN Volunteer_Assignment va_latest
         ON va_latest.assignment_id = (
           SELECT MAX(va2.assignment_id)
           FROM Volunteer_Assignment va2
           WHERE va2.document_id = d.document_id
             AND va2.status IN ('Active', 'Completed')
         )
       LEFT JOIN Volunteer asgn_vol ON asgn_vol.volunteer_id = va_latest.volunteer_id
       WHERE d.document_id = ?`,
      [documentId]
    );
    if (!docRows || docRows.length === 0) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    const versions = await db.query(
      `SELECT v.version_id, v.version_number, v.original_filename, v.mime_type,
              v.file_size_bytes, v.uploaded_at,
              r.review_id, r.review_decision, r.issue_category,
              r.feedback_message, r.additional_document_request, r.reviewed_at,
              vol.name AS reviewer_name
       FROM Document_Version v
       LEFT JOIN Document_Review r ON r.version_id = v.version_id
       LEFT JOIN Volunteer vol ON vol.volunteer_id = r.volunteer_id
       WHERE v.document_id = ?
       ORDER BY v.version_number DESC`,
      [documentId]
    );

    res.json({ document: docRows[0], versions });
  } catch (err) {
    next(err);
  }
}

// ─── CITIZEN: Resubmit a corrected version ──────────────────────────────────
// Uses row-level locking (SELECT ... FOR UPDATE) to eliminate version race conditions.
// Automatically reactivates the volunteer assignment so the new version returns to the queue.
async function resubmitDocument(req, res, next) {
  try {
    const citizenId  = req.user?.citizen_id;
    const userId     = req.user?.user_id;
    const documentId = parseInt(req.params.id);

    if (!citizenId) {
      removeUploadedFile(req.file);
      return res.status(403).json({ error: 'Citizen session required.' });
    }
    if (isNaN(documentId)) {
      removeUploadedFile(req.file);
      return res.status(400).json({ error: 'Invalid document ID.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No corrected file uploaded.' });
    }
    if (!validateStoredFile(req.file)) {
      removeUploadedFile(req.file);
      return res.status(400).json({ error: 'The uploaded file content does not match an allowed PDF or image.' });
    }

    const result = await db.executeTransaction(async (conn) => {
      // 1. Lock Document row
      const [docs] = await conn.query(
        `SELECT document_id, citizen_id, file_review_status, current_version
         FROM Document WHERE document_id = ? FOR UPDATE`,
        [documentId]
      );
      if (!docs || docs.length === 0) {
        const err = new Error('Document not found.');
        err.status = 404;
        throw err;
      }
      const doc = docs[0];

      if (doc.citizen_id !== citizenId) {
        const err = new Error('Access denied. You do not own this document.');
        err.status = 403;
        throw err;
      }

      const allowedStatuses = ['Correction Required', 'Additional Document Requested', 'Unable to Review'];
      if (!allowedStatuses.includes(doc.file_review_status)) {
        const err = new Error(`Resubmission not permitted for current review status: ${doc.file_review_status}`);
        err.status = 400;
        throw err;
      }

      // 2. Lock latest version number to prevent concurrent race condition (Task 4)
      const [verRows] = await conn.query(
        `SELECT COALESCE(MAX(version_number), 0) AS max_v
         FROM Document_Version WHERE document_id = ? FOR UPDATE`,
        [documentId]
      );
      const latestVer = verRows[0]?.max_v || doc.current_version;
      const newVersion = Math.max(doc.current_version, latestVer) + 1;

      // 3. Insert new Document_Version
      await conn.query(
        `INSERT INTO Document_Version
           (document_id, version_number, storage_key, original_filename, mime_type, file_size_bytes, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [documentId, newVersion, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, userId]
      );

      // 4. Update Document status to 'Pending Review' and increment current_version
      await conn.query(
        `UPDATE Document
         SET current_version = ?, file_review_status = 'Pending Review', updated_at = NOW()
         WHERE document_id = ?`,
        [newVersion, documentId]
      );

      // 5. TASK 3 FIX: Reactivate or preserve volunteer assignment
      // Locate the most recent assignment for this document
      const [assignments] = await conn.query(
        `SELECT assignment_id, volunteer_id, status
         FROM Volunteer_Assignment
         WHERE document_id = ?
         ORDER BY assignment_id DESC LIMIT 1 FOR UPDATE`,
        [documentId]
      );

      let reactivatedVolunteerId = null;
      if (assignments && assignments.length > 0) {
        const lastAssign = assignments[0];
        reactivatedVolunteerId = lastAssign.volunteer_id;

        // Ensure this assignment is marked Active so it appears in the volunteer's Pending queue
        await conn.query(
          `UPDATE Volunteer_Assignment
           SET status = 'Active', assigned_at = NOW()
           WHERE assignment_id = ?`,
          [lastAssign.assignment_id]
        );

        // Cancel any other conflicting assignments for this document
        await conn.query(
          `UPDATE Volunteer_Assignment
           SET status = 'Cancelled'
           WHERE document_id = ? AND assignment_id != ? AND status = 'Active'`,
          [documentId, lastAssign.assignment_id]
        );
      }

      return { newVersion, reactivatedVolunteerId };
    });

    res.json({
      message: `Corrected document resubmitted successfully as Version ${result.newVersion}. Status reset to Pending Review.`,
      version_number: result.newVersion,
      status: 'Pending Review',
      assigned_volunteer_id: result.reactivatedVolunteerId
    });
  } catch (err) {
    if (req.file) {
      removeUploadedFile(req.file);
    }
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A version conflict occurred due to concurrent uploads. Please try again.' });
    }
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
}

// ─── SECURE FILE STREAMING ──────────────────────────────────────────────────
async function streamDocumentFile(req, res, next) {
  try {
    const citizenId   = req.user?.citizen_id;
    const volunteerId = req.user?.volunteer_id;
    const role        = req.user?.role;

    const documentId = parseInt(req.params.id);
    const versionId  = parseInt(req.params.versionId);
    if (isNaN(documentId) || isNaN(versionId)) {
      return res.status(400).json({ error: 'Invalid document or version ID.' });
    }

    // Strict Authorization check
    let allowed = false;
    if (role === 'CITIZEN' && citizenId) {
      const rows = await db.query(
        'SELECT document_id FROM Document WHERE document_id = ? AND citizen_id = ?',
        [documentId, citizenId]
      );
      allowed = rows.length > 0;
    } else if (role === 'VOLUNTEER' && volunteerId) {
      // Volunteer is allowed if they have an Active OR Completed assignment for this document,
      // or if they have reviewed any version of this document.
      const rows = await db.query(
        `SELECT va.assignment_id FROM Volunteer_Assignment va
         WHERE va.document_id = ? AND va.volunteer_id = ? AND va.status IN ('Active', 'Completed')
         LIMIT 1`,
        [documentId, volunteerId]
      );
      if (rows && rows.length > 0) {
        allowed = true;
      } else {
        const revRows = await db.query(
          `SELECT r.review_id FROM Document_Review r
           JOIN Document_Version v ON v.version_id = r.version_id
           WHERE v.document_id = ? AND r.volunteer_id = ?
           LIMIT 1`,
          [documentId, volunteerId]
        );
        allowed = revRows && revRows.length > 0;
      }
    } else if (role === 'ADMIN') {
      allowed = true;
    }

    if (!allowed) {
      return res.status(403).json({ error: 'Access denied. You are not authorized to view or download this document.' });
    }

    const versions = await db.query(
      'SELECT storage_key, original_filename, mime_type FROM Document_Version WHERE version_id = ? AND document_id = ?',
      [versionId, documentId]
    );
    if (!versions || versions.length === 0) {
      return res.status(404).json({ error: 'Document version not found.' });
    }

    const { storage_key, original_filename, mime_type } = versions[0];
    const filePath = resolveStoredFile(storage_key);
    if (!filePath) return res.status(404).json({ error: 'Document file is unavailable.' });

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Document file not found on storage server.' });
    }

    res.set({
      'Content-Type': mime_type,
      'Content-Disposition': `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${encodeURIComponent(original_filename)}"`,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    });

    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    next(err);
  }
}

async function downloadDocumentFile(req, res, next) {
  req.query.download = '1';
  return streamDocumentFile(req, res, next);
}

module.exports = {
  uploadDocument,
  getMyDocuments,
  getDocumentDetail,
  resubmitDocument,
  streamDocumentFile,
  downloadDocumentFile,
};
