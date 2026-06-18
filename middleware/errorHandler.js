const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.code === '23505') {
    statusCode = 409;
    message = 'Duplicate entry: ' + err.detail;
  } else if (err.code === '23503') {
    statusCode = 404;
    message = 'Referenced resource not found';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid input parameter';
  }

  res.status(statusCode).json({
    statusCode,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
