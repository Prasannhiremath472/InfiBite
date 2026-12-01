import { asyncHandler } from '../utils/asyncHandler.js';
import { created, ok } from '../utils/response.js';
import * as bills from '../services/bill.service.js';

const actorOf = (req) => ({ user: req.user, ip: req.ip });

export const listTables = asyncHandler(async (req, res) => ok(res, await bills.listTables(req.venue)));

export const generate = asyncHandler(async (req, res) =>
  created(res, await bills.generate(actorOf(req), req.venue, req.params.table, req.body), 'Bill generated'));

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await bills.list(req.venue, req.query);
  ok(res, items, 'OK', { pagination });
});

export const get = asyncHandler(async (req, res) => ok(res, await bills.get(req.venue, req.params.billId)));

export const pay = asyncHandler(async (req, res) =>
  ok(res, await bills.pay(actorOf(req), req.venue, req.params.billId, req.body), 'Payment confirmed. Table cleared.'));

export const voidBill = asyncHandler(async (req, res) =>
  ok(res, await bills.voidBill(actorOf(req), req.venue, req.params.billId, req.body.reason), 'Bill voided'));
