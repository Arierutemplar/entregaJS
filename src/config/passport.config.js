import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy } from 'passport-strategy';
import { authenticateUser, registerUser } from '../services/sessions.service.js';
import { HttpError } from '../utils/httpError.js';
import { verifyToken } from '../utils/jwt.js';

// Futuras estrategias externas (sin tocar app.js):
// import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
// import { Strategy as GitHubStrategy } from 'passport-github2';

passport.use('register', new LocalStrategy(
  {
    usernameField: 'email',
    passwordField: 'password',
    passReqToCallback: true
  },
  async (req, email, password, done) => {
    try {
      const user = await registerUser({
        ...req.body,
        email,
        password
      });
      done(null, user);
    } catch (error) {
      done(error);
    }
  }
));

passport.use('login', new LocalStrategy(
  {
    usernameField: 'email',
    passwordField: 'password',
    passReqToCallback: true
  },
  async (req, email, password, done) => {
    try {
      // Solo valida credenciales. El JWT y la cookie los setea el controller.
      const user = await authenticateUser({
        ...req.body,
        email,
        password
      });
      done(null, user);
    } catch (error) {
      done(error);
    }
  }
));

class CurrentJwtStrategy extends Strategy {
  authenticate(req) {
    try {
      const token = req.cookies?.currentUser;
      if (typeof token !== 'string' || !token) {
        return this.error(new HttpError(401, 'No autenticado'));
      }
      this.success(verifyToken(token));
    } catch (error) {
      this.error(error instanceof HttpError ? error : new HttpError(401, 'No autenticado'));
    }
  }
}

passport.use('current', new CurrentJwtStrategy());

// Extensión futura (descomentar e instalar el provider; no requiere cambios en app.js):
// passport.use('google', new GoogleStrategy({ ... }, verifyCallback));
// passport.use('github', new GitHubStrategy({ ... }, verifyCallback));

export const authenticate = strategy => (req, res, next) => {
  passport.authenticate(strategy, { session: false }, (err, user, info) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      if (strategy === 'current') {
        return next(new HttpError(401, 'No autenticado'));
      }
      if (info?.message === 'Missing credentials') {
        return next(new HttpError(400, 'Faltan campos obligatorios'));
      }
      return next(new HttpError(401, info?.message || 'Credenciales inválidas'));
    }
    req.user = user;
    next();
  })(req, res, next);
};

export default passport;
