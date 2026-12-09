import { ApiError } from '../utils/ApiError.js';

export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  
  if (err.name === 'CastError') {
    const message = `Resource not found with id of ${err.value}`;
    error = new ApiError(404, message);
  }
  
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = new ApiError(400, message);
  }
  
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = new ApiError(400, message);
  }
  
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token is invalid';
    error = new ApiError(401, message);
  }
  
  if (err.name === 'TokenExpiredError') {
    const message = 'Token has expired';
    error = new ApiError(401, message);
  }
  
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[ErrorHandler]', err);
  }

  res.status(statusCode).json({
    success: false,
    message: error.message || 'Server Error',
    data: null
  });
};
