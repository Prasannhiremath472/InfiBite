import { Router } from 'express';
import { authenticate, requirePermission as can } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as team from '../controllers/team.controller.js';
import * as venue from '../controllers/venue.controller.js';
import {
  auditQuery, createTeamMemberBody, teamParams, updateTeamMemberBody,
} from '../validators/operations.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', can('team:read'), team.list);
router.post('/', can('team:write'), validate({ body: createTeamMemberBody }), team.create);
router.patch('/:userId', can('team:write'), validate({ params: teamParams, body: updateTeamMemberBody }), team.update);
router.delete('/:userId', can('team:write'), validate({ params: teamParams }), team.remove);
router.post('/:userId/resend-invite', can('team:write'), validate({ params: teamParams }), team.resendInvite);

export const auditRouter = Router();
auditRouter.get('/', authenticate, can('audit:read'), validate({ query: auditQuery }), venue.auditLogs);

export default router;
