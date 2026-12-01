import { asyncHandler } from '../utils/asyncHandler.js';
import { created, noContent, ok } from '../utils/response.js';
import * as venueService from '../services/venue.service.js';
import * as integrationService from '../services/integration.service.js';
import * as auditService from '../services/audit.service.js';
import { paginate, pageMeta } from '../utils/pagination.js';

const actorOf = (req) => ({ user: req.user, ip: req.ip });

export const list = asyncHandler(async (req, res) => ok(res, await venueService.list(req.user)));

export const get = asyncHandler(async (req, res) => ok(res, venueService.get(req.venue)));

export const create = asyncHandler(async (req, res) =>
  created(res, await venueService.create(actorOf(req), req.body), 'Venue created'));

export const update = asyncHandler(async (req, res) =>
  ok(res, await venueService.update(actorOf(req), req.venue, req.body), 'Venue updated'));

export const remove = asyncHandler(async (req, res) => {
  await venueService.remove(actorOf(req), req.venue, req.query.confirm);
  noContent(res);
});

export const listIntegrations = asyncHandler(async (req, res) =>
  ok(res, await integrationService.list(req.venue)));

export const setIntegration = asyncHandler(async (req, res) =>
  ok(res, await integrationService.setConnected(actorOf(req), req.venue, req.params.integration, req.body.connected), 'Integration updated'));

export const auditLogs = asyncHandler(async (req, res) => {
  const result = await auditService.listLogs(req.user.organizationId, paginate(req.query));
  ok(res, result.items, 'OK', { pagination: pageMeta(req.query, result.total) });
});
