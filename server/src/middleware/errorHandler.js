const BODY_ERRORS = {
  'entity.parse.failed': 'The request is not valid JSON',
  'entity.too.large': 'The secret is too large',
};

export function errorHandler(error, req, res, next) {
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);

  const message = status >= 500 ? 'Something went wrong on our side' : error.message;
  res.status(status).json({ message: BODY_ERRORS[error.type] ?? message });
}