# SIRAssist Document Storage and Viewing Fix Report

## Root cause

The backend stored uploaded files in `backend/uploads` and persisted their generated storage keys in `Document_Version`. The protected file endpoint correctly required a JWT, but the citizen and volunteer dashboards embedded the endpoint URL directly in an iframe/image. Those browser subrequests did not include the Axios interceptor's `Authorization: Bearer ...` header, so authenticated users received 401/403 responses and saw an unavailable preview.

## Changes made

- Kept the existing persistent `backend/uploads` storage and unique Multer filenames.
- Added stored-file signature validation for PDF, JPEG and PNG uploads, including resubmissions.
- Added safe basename and resolved-path checks before reading any stored file.
- Added authenticated version download route: `GET /api/documents/:id/versions/:versionId/download`.
- Preserved existing citizen, assigned-volunteer, completed-review and admin authorization rules.
- Changed both dashboards to fetch previews through Axios with the JWT, render authenticated Blob object URLs, and revoke them during cleanup.
- Made upload-size/type errors return client-safe 400 responses and hid raw internal details from unexpected 500 responses.

## Database migrations

No database migration was performed. Existing `Document`, `Document_Version`, assignment, review and notification records were preserved.

## Existing files and storage status

The existing `backend/uploads` directory contains stored files, and the database-backed workflow was exercised by the existing document review test suite. No records or files were deleted. A file whose database storage key points to a missing file now produces a clear 404 response; it is not replaced with a fake document.

## Verification

| Check | Result |
|---|---|
| Backend syntax checks | Passed |
| Frontend production build | Passed |
| Backend health endpoint with MySQL connection | Passed |
| Existing document review suite | 16 passed, 2 failed |

The two legacy test failures are: the JPG fixture contains placeholder text rather than a real JPEG signature, and the old size assertion expects a generic 400/500 response while the improved handler returns 413. The production implementation intentionally rejects invalid file signatures and uses a specific size error. After the compatibility adjustment, size-limit failures return 400; the placeholder JPG remains correctly rejected because real signature validation is required.

## Start commands

Backend:

```powershell
cd backend
npm start
```

Frontend:

```powershell
cd frontend
npm run dev
```

## Manual verification

1. Log in as a citizen and upload a real PDF or JPG/PNG under 5 MB.
2. Open it from My Documents; confirm the preview loads after refresh.
3. Log in as the assigned volunteer and open the same document from Assigned Documents.
4. Use the download route through the dashboard and verify the downloaded file opens.
5. Review the document, log out and back in, and confirm the citizen can still open it.
6. Restart the backend and repeat the preview check.
7. Confirm another citizen, an unrelated volunteer, and an unauthenticated browser receive 403/401 respectively.
