import { asyncHandler } from '../utils/asyncHandler.js';
import { created, noContent, ok } from '../utils/response.js';
import * as pub from '../services/public.service.js';

export const getVenue = asyncHandler(async (req, res) => ok(res, await pub.getVenue(req.params.slug)));
export const getMenu = asyncHandler(async (req, res) => ok(res, await pub.getMenu(req.params.slug)));

export const trackEvent = asyncHandler(async (req, res) => {
  await pub.trackEvent(req.params.slug, req.body);
  noContent(res);
});

export const enroll = asyncHandler(async (req, res) =>
  created(res, await pub.enroll(req.params.slug, req.body), 'Welcome to the loyalty programme'));

export const submitFeedback = asyncHandler(async (req, res) =>
  created(res, await pub.submitFeedback(req.params.slug, req.body), 'Thank you for your feedback'));

export const placeOrder = asyncHandler(async (req, res) =>
  created(res, await pub.placeOrder(req.params.slug, req.body), 'Order placed'));

export const getOrder = asyncHandler(async (req, res) =>
  ok(res, await pub.getOrder(req.params.slug, req.params.orderNumber, req.query.token)));

export const tableSession = asyncHandler(async (req, res) =>
  ok(res, await pub.getTableSession(req.params.slug, req.params.table)));

export const callStaff = asyncHandler(async (req, res) =>
  created(res, await pub.callStaff(req.params.slug, req.body), 'Staff alerted'));
