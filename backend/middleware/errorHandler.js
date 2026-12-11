export function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  if (err.message === 'NETWORK_TIMEOUT') {
    return res.status(504).json({
      success: false,
      error: { code: 'GATEWAY_TIMEOUT', message: 'Upstream timeout' },
      statusCode: 504
    });
  }

  if (err.status && err.status >= 500) {
    return res.status(err.status).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Internal server error' },
      statusCode: err.status
    });
  }

  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      error: { code: 'UPLOAD_ERROR', message: err.message },
      statusCode: 400
    });
  }

  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
    statusCode: 500
  });
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
    statusCode: 404
  });
}