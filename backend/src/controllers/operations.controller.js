import { asyncHandler } from '../utils/asyncHandler.js';
import { created, noContent, ok } from '../utils/response.js';
import * as plaques from '../services/plaque.service.js';
import * as members from '../services/member.service.js';
import * as feedback from '../services/feedback.service.js';
import * as orders from '../services/order.service.js';
import * as analytics from '../services/analytics.service.js';
import * as reports from '../services/report.service.js';

const actorOf = (req) => ({ user: req.user, ip: req.ip });
const paged = (res, { items, pagination }) => ok(res, items, 'OK', { pagination });

// ---- plaques ----
export const listPlaques = asyncHandler(async (req, res) => ok(res, await plaques.list(req.venue)));
export const getPlaque = asyncHandler(async (req, res) => ok(res, await plaques.get(req.venue, req.params.plaqueId)));
export const createPlaque = asyncHandler(async (req, res) =>
  created(res, await plaques.create(actorOf(req), req.venue, req.body), 'Plaque created'));
export const updatePlaque = asyncHandler(async (req, res) =>
  ok(res, await plaques.update(actorOf(req), req.venue, req.params.plaqueId, req.body), 'Plaque updated'));
export const deletePlaque = asyncHandler(async (req, res) => {
  await plaques.remove(actorOf(req), req.venue, req.params.plaqueId);
  noContent(res);
});

// ---- members ----
export const listMembers = asyncHandler(async (req, res) => paged(res, await members.list(req.venue, req.query)));
export const getMember = asyncHandler(async (req, res) => ok(res, await members.get(req.venue, req.params.memberId)));
export const createMember = asyncHandler(async (req, res) =>
  created(res, await members.create(actorOf(req), req.venue, req.body), 'Member created'));
export const updateMember = asyncHandler(async (req, res) =>
  ok(res, await members.update(actorOf(req), req.venue, req.params.memberId, req.body), 'Member updated'));
export const addStamp = asyncHandler(async (req, res) => {
  const { member, rewardEarned } = await members.addStamp(actorOf(req), req.venue, req.params.memberId);
  ok(res, { member, rewardEarned }, rewardEarned ? 'Reward earned' : 'Stamp added');
});
export const deleteMember = asyncHandler(async (req, res) => {
  await members.remove(actorOf(req), req.venue, req.params.memberId);
  noContent(res);
});

// ---- feedback ----
export const listFeedback = asyncHandler(async (req, res) => paged(res, await feedback.list(req.venue, req.query)));
export const getFeedback = asyncHandler(async (req, res) => ok(res, await feedback.get(req.venue, req.params.feedbackId)));
export const updateFeedback = asyncHandler(async (req, res) =>
  ok(res, await feedback.setSentiment(actorOf(req), req.venue, req.params.feedbackId, req.body.sentiment), 'Feedback updated'));
export const deleteFeedback = asyncHandler(async (req, res) => {
  await feedback.remove(actorOf(req), req.venue, req.params.feedbackId);
  noContent(res);
});

// ---- orders & staff calls ----
export const listOrders = asyncHandler(async (req, res) => paged(res, await orders.list(req.venue, req.query)));
export const getOrder = asyncHandler(async (req, res) => ok(res, await orders.get(req.venue, req.params.orderId)));
export const updateOrderStatus = asyncHandler(async (req, res) =>
  ok(res, await orders.updateStatus(actorOf(req), req.venue, req.params.orderId, req.body.status), 'Order updated'));

export const listStaffCalls = asyncHandler(async (req, res) => paged(res, await orders.listStaffCalls(req.venue, req.query)));
export const updateStaffCall = asyncHandler(async (req, res) =>
  ok(res, await orders.updateStaffCall(actorOf(req), req.venue, req.params.callId, req.body.status), 'Staff call updated'));

// ---- analytics & reports ----
export const analyticsSummary = asyncHandler(async (req, res) => ok(res, await analytics.getSummary(req.venue, req.query.period)));
export const analyticsHourly = asyncHandler(async (req, res) => ok(res, await analytics.getHourly(req.venue)));
export const analyticsDaily = asyncHandler(async (req, res) => ok(res, await analytics.getDaily(req.venue)));
export const analyticsTopItems = asyncHandler(async (req, res) => ok(res, await analytics.getTopItems(req.venue)));

export const downloadReport = asyncHandler(async (req, res) => {
  const { filename, csv } = await reports.build(req.venue, req.params.report);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(`﻿${csv}`); // BOM so Excel opens UTF-8 (₹, Marathi) correctly
});
