import { Router } from 'express';
import { authenticatePlatform, requirePlatformPermission as can } from '../middleware/platformAuth.js';
import { validate } from '../middleware/validate.js';
import { inviteLimiter, loginLimiter, refreshLimiter } from '../middleware/rateLimiters.js';
import * as c from '../controllers/platform.controller.js';
import { acceptInviteBody, loginBody } from '../validators/auth.validator.js';
import * as v from '../validators/platform.validator.js';

/** Platform (super-admin) API, mounted at /api/v1/platform. Separate identities, tokens and cookie from venue staff. */
const router = Router();

// ---- auth
router.post('/auth/login', loginLimiter, validate({ body: loginBody }), c.login);
router.post('/auth/refresh', refreshLimiter, c.refresh);
router.post('/auth/logout', c.logout);
router.post('/auth/accept-invite', inviteLimiter, validate({ body: acceptInviteBody }), c.acceptInvite);

// ---- everything below needs a platform session
router.use(authenticatePlatform);
router.get('/auth/me', c.me);
router.get('/bootstrap', c.bootstrap);

// clients & their administrators / venues
router.patch('/clients/:id', can('clients:edit'), validate({ params: v.idParam, body: v.clientPatchBody }), c.updateClient);
router.post('/clients/:id/suspend', can('clients:suspend'), validate({ params: v.idParam, body: v.suspendBody }), c.suspendClient);
router.post('/clients/:id/reactivate', can('clients:suspend'), validate({ params: v.idParam }), c.reactivateClient);
router.delete('/clients/:id', can('clients:delete'), validate({ params: v.idParam, query: v.deleteClientQuery }), c.deleteClient);
router.put('/clients/:id/feature-overrides/:key', can('clients:edit'), validate({ params: v.clientFeatureParams, body: v.overrideBody }), c.setFeatureOverride);
router.post('/clients/:id/admins', can('clients:edit'), validate({ params: v.idParam, body: v.inviteAdminBody }), c.inviteClientAdmin);
router.post('/clients/:id/venues', can('clients:edit'), validate({ params: v.idParam, body: v.venueCreateBody }), c.createVenue);
router.patch('/admins/:id', can('clients:edit'), validate({ params: v.clientAdminParams, body: v.adminPatchBody }), c.updateClientAdmin);
router.post('/admins/:id/reset-access', can('clients:edit'), validate({ params: v.clientAdminParams }), c.resetClientAdminAccess);
router.patch('/venues/:id', can('clients:edit'), validate({ params: v.idParam, body: v.venuePatchBody }), c.updateVenue);

// plans & feature flags
router.post('/plans', can('plans:manage'), validate({ body: v.planCreateBody }), c.createPlan);
router.patch('/plans/:id', can('plans:manage'), validate({ params: v.idParam, body: v.planPatchBody }), c.updatePlan);
router.post('/plans/:id/duplicate', can('plans:manage'), validate({ params: v.idParam }), c.duplicatePlan);
router.put('/plans/:id/features/:key', can('plans:manage'), validate({ params: v.planFeatureParams, body: v.planFeatureBody }), c.setPlanFeature);
router.patch('/features/:key', can('plans:manage'), validate({ params: v.featureParams, body: v.featurePatchBody }), c.updateFeature);

// subscriptions
router.patch('/subscriptions/:id/status', can('subscriptions:manage'), validate({ params: v.idParam, body: v.subscriptionStatusBody }), c.setSubscriptionStatus);
router.post('/subscriptions/:id/change-plan', can('subscriptions:manage'), validate({ params: v.idParam, body: v.changePlanBody }), c.changePlan);
router.post('/subscriptions/:id/discount', can('subscriptions:manage'), validate({ params: v.idParam, body: v.discountBody }), c.applyDiscount);
router.post('/subscriptions/:id/extend-trial', can('subscriptions:manage'), validate({ params: v.idParam, body: v.extendTrialBody }), c.extendTrial);

// invoices
router.post('/invoices', can('billing:manage'), validate({ body: v.invoiceCreateBody }), c.createInvoice);
router.post('/invoices/:id/pay', can('billing:manage'), validate({ params: v.idParam, body: v.invoicePayBody }), c.payInvoice);
router.post('/invoices/:id/reminder', can('billing:manage'), validate({ params: v.idParam }), c.remindInvoice);
router.post('/invoices/:id/refund', can('billing:manage'), validate({ params: v.idParam, body: v.refundBody }), c.refundInvoice);

// support & notifications
router.post('/tickets/:id/reply', can('support:manage'), validate({ params: v.idParam, body: v.ticketReplyBody }), c.replyTicket);
router.patch('/tickets/:id', can('support:manage'), validate({ params: v.idParam, body: v.ticketPatchBody }), c.updateTicket);
router.post('/notifications/read-all', c.readAllNotifications);
router.post('/notifications/:id/read', validate({ params: v.idParam }), c.readNotification);

// platform team, roles, settings, integrations
router.post('/users', can('system:users'), validate({ body: v.userCreateBody }), c.addUser);
router.patch('/users/:id', can('system:users'), validate({ params: v.idParam, body: v.userPatchBody }), c.updateUser);
router.put('/roles/:role/permissions/:permission', can('system:users'), validate({ params: v.rolePermissionParams, body: v.rolePermissionBody }), c.setRolePermission);
router.patch('/settings', can('system:settings'), validate({ body: v.settingsPatchBody }), c.updateSettings);
router.patch('/integrations/:id', can('system:settings'), validate({ params: v.integrationParams, body: v.integrationPatchBody }), c.setIntegration);

// onboarding
router.put('/onboarding-drafts/:id', can('clients:create'), validate({ params: v.draftParams, body: v.draftBody }), c.saveDraft);
router.delete('/onboarding-drafts/:id', can('clients:create'), validate({ params: v.draftParams }), c.deleteDraft);
router.post('/onboarding', can('clients:create'), validate({ body: v.onboardingBody }), c.submitOnboarding);

export default router;
