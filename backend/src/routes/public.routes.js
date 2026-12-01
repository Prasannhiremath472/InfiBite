import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { publicEventLimiter, publicWriteLimiter } from '../middleware/rateLimiters.js';
import * as ctrl from '../controllers/public.controller.js';
import {
  enrollBody, eventBody, feedbackBody, orderLookupParams, orderLookupQuery, placeOrderBody, slugParams, staffCallBody,
  tableSessionParams,
} from '../validators/public.validator.js';

/** Unauthenticated endpoints used by the customer table app. Venue is addressed by public slug. */
const router = Router();
const bySlug = validate({ params: slugParams });

router.get('/venues/:slug', bySlug, ctrl.getVenue);
router.get('/venues/:slug/menu', bySlug, (req, res, next) => {
  res.set('Cache-Control', 'public, max-age=30');
  next();
}, ctrl.getMenu);

router.post('/venues/:slug/events', publicEventLimiter, bySlug, validate({ body: eventBody }), ctrl.trackEvent);
router.post('/venues/:slug/members', publicWriteLimiter, bySlug, validate({ body: enrollBody }), ctrl.enroll);
router.post('/venues/:slug/feedback', publicWriteLimiter, bySlug, validate({ body: feedbackBody }), ctrl.submitFeedback);
router.post('/venues/:slug/orders', publicWriteLimiter, bySlug, validate({ body: placeOrderBody }), ctrl.placeOrder);
router.get(
  '/venues/:slug/orders/:orderNumber',
  validate({ params: orderLookupParams, query: orderLookupQuery }),
  ctrl.getOrder
);
router.get('/venues/:slug/tables/:table/session', publicEventLimiter, validate({ params: tableSessionParams }), ctrl.tableSession);
router.post('/venues/:slug/staff-calls', publicWriteLimiter, bySlug, validate({ body: staffCallBody }), ctrl.callStaff);

export default router;
