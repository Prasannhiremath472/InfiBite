/** Operational error that is safe to show to API clients. */
export class ApiError extends Error {
  constructor(status, errorCode, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
  }

  static badRequest(message = 'Bad request', errorCode = 'BAD_REQUEST', details) {
    return new ApiError(400, errorCode, message, details);
  }
  static unauthorized(message = 'Authentication required', errorCode = 'UNAUTHORIZED') {
    return new ApiError(401, errorCode, message);
  }
  static forbidden(message = 'You do not have permission to perform this action', errorCode = 'FORBIDDEN') {
    return new ApiError(403, errorCode, message);
  }
  static notFound(message = 'Resource not found', errorCode = 'NOT_FOUND') {
    return new ApiError(404, errorCode, message);
  }
  static conflict(message = 'Conflict', errorCode = 'CONFLICT') {
    return new ApiError(409, errorCode, message);
  }
  static unprocessable(message = 'Unprocessable request', errorCode = 'UNPROCESSABLE', details) {
    return new ApiError(422, errorCode, message, details);
  }
}
