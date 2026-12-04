import { HttpError } from '../utils/httpError.js';

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new HttpError(401, 'No autenticado'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new HttpError(403, 'Acceso prohibido'));
  }
  next();
};
