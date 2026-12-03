import { Router } from 'express';
import authRoutes from './auth.routes.js';
import venueRoutes from './venue.routes.js';
import teamRoutes, { auditRouter } from './team.routes.js';
import publicRoutes from './public.routes.js';
import platformRoutes from './platform.routes.js';

/** Mounted at /api/v1 */
const router = Router();

router.use('/auth', authRoutes);
router.use('/venues', venueRoutes);
router.use('/team', teamRoutes);
router.use('/audit-logs', auditRouter);
router.use('/public', publicRoutes);
router.use('/platform', platformRoutes);

export default router;
