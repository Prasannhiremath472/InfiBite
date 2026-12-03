import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { inviteLimiter, loginLimiter, refreshLimiter } from '../middleware/rateLimiters.js';
import * as ctrl from '../controllers/auth.controller.js';
import {
  acceptInviteBody, changePasswordBody, loginBody, updateProfileBody,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/login', loginLimiter, validate({ body: loginBody }), ctrl.login);
router.post('/refresh', refreshLimiter, ctrl.refresh);
router.post('/logout', ctrl.logout);
router.post('/accept-invite', inviteLimiter, validate({ body: acceptInviteBody }), ctrl.acceptInvite);

router.get('/me', authenticate, ctrl.me);
router.patch('/me', authenticate, validate({ body: updateProfileBody }), ctrl.updateMe);
router.post('/change-password', authenticate, loginLimiter, validate({ body: changePasswordBody }), ctrl.changePassword);

export default router;
