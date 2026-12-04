import { Router } from 'express';
import { authenticate } from '../config/passport.config.js';
import { admin, current, login, logout, register } from '../controllers/sessions.controller.js';
import { authorize } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/register', authenticate('register'), register);
router.post('/login', authenticate('login'), login);
router.get('/current', authenticate('current'), current);
router.get('/admin', authenticate('current'), authorize('admin'), admin);
router.post('/logout', logout);

export default router;
