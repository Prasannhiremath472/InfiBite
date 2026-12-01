import { asyncHandler } from '../utils/asyncHandler.js';
import { created, noContent, ok } from '../utils/response.js';
import * as team from '../services/team.service.js';

const actorOf = (req) => ({ user: req.user, ip: req.ip });

export const list = asyncHandler(async (req, res) => ok(res, await team.list(req.user)));

export const create = asyncHandler(async (req, res) =>
  created(res, await team.create(actorOf(req), req.body), 'Invitation created'));

export const update = asyncHandler(async (req, res) =>
  ok(res, await team.update(actorOf(req), req.params.userId, req.body), 'Team member updated'));

export const remove = asyncHandler(async (req, res) => {
  await team.remove(actorOf(req), req.params.userId);
  noContent(res);
});

export const resendInvite = asyncHandler(async (req, res) =>
  ok(res, await team.resendInvite(actorOf(req), req.params.userId), 'Invitation renewed'));
