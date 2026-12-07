function errorHandler(err, req, res, next) {
  console.error('[Error Handler Log]:', err.stack || err.message);

  const statusCode = err.status || (err.code && err.code.startsWith('LIMIT_') ? 400 : (err.name === 'MulterError' || err.message?.startsWith('Unsupported file type') ? 400 : 500));
  const message = err.code === 'LIMIT_FILE_SIZE'
    ? 'File is too large. The maximum allowed size is 5 MB.'
    : statusCode >= 500
      ? 'An unexpected server error occurred.'
      : (err.userFacingMessage || err.message || 'Request failed.');

  res.status(statusCode).json({
    error: message,
    code: err.code || 'INTERNAL_ERROR'
  });
}

module.exports = errorHandler;
