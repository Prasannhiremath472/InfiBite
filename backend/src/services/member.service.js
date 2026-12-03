import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId } from '../utils/security.js';
import { pageMeta, paginate } from '../utils/pagination.js';
import * as memberRepo from '../repositories/member.repository.js';
import * as audit from './audit.service.js';

/** Create a loyalty member with the venue's configured target; the first stamp is free on sign-up. */
export async function enroll(venue, { name, email, phone }, userId = null) {
  if (await memberRepo.phoneExists(venue.id, phone)) {
    throw ApiError.conflict('This mobile number is already enrolled in the loyalty programme', 'PHONE_ALREADY_ENROLLED');
  }
  if (email && (await memberRepo.emailExists(venue.id, email))) {
    throw ApiError.conflict('This email is already enrolled in the loyalty programme', 'EMAIL_ALREADY_ENROLLED');
  }
  const id = newId();
  await withTransaction(async (conn) => {
    await memberRepo.insert(conn, {
      id, venueId: venue.id, name, email, phone,
      currentStamps: 1,
      targetStamps: venue.loyaltyProgram.targetStamps || 9,
    });
    await memberRepo.logTransaction(conn, { memberId: id, venueId: venue.id, type: 'signup_stamp', userId });
  });
  return memberRepo.findById(venue.id, id);
}

export async function list(venue, query) {
  const { items, total } = await memberRepo.list(venue.id, { ...query, ...paginate(query) });
  return { items, pagination: pageMeta(query, total) };
}

async function load(venue, id, conn, opts) {
  const member = await memberRepo.findById(venue.id, id, conn, opts);
  if (!member) throw ApiError.notFound('Member not found', 'MEMBER_NOT_FOUND');
  return member;
}

export const get = (venue, id) => load(venue, id);

export async function create(actor, venue, body) {
  const member = await enroll(venue, body, actor.user.id);
  await audit.record(actor, 'member.create', 'member', member.id, { venueId: venue.id });
  return member;
}

export async function update(actor, venue, id, patch) {
  await load(venue, id);
  if (patch.phone && (await memberRepo.phoneExists(venue.id, patch.phone, id))) {
    throw ApiError.conflict('Another member already uses this mobile number', 'PHONE_ALREADY_ENROLLED');
  }
  if (patch.email && (await memberRepo.emailExists(venue.id, patch.email, id))) {
    throw ApiError.conflict('Another member already uses this email', 'EMAIL_ALREADY_ENROLLED');
  }
  await memberRepo.update(undefined, venue.id, id, patch);
  await audit.record(actor, 'member.update', 'member', id, { fields: Object.keys(patch) });
  return load(venue, id);
}

/**
 * Add one stamp. Reaching the target resets the card and counts a redeemed reward.
 * Row-locked so two staff tapping at once can't lose a stamp.
 */
export async function addStamp(actor, venue, id) {
  const result = await withTransaction(async (conn) => {
    const member = await load(venue, id, conn, { forUpdate: true });
    const next = member.currentStamps + 1;
    const rewardEarned = next >= member.targetStamps;
    await memberRepo.setStamps(conn, id, {
      currentStamps: rewardEarned ? 0 : next,
      rewardsRedeemed: member.rewardsRedeemed + (rewardEarned ? 1 : 0),
    });
    await memberRepo.logTransaction(conn, {
      memberId: id, venueId: venue.id, type: rewardEarned ? 'reward' : 'stamp', userId: actor.user.id,
    });
    return rewardEarned;
  });
  await audit.record(actor, result ? 'member.reward' : 'member.stamp', 'member', id);
  return { member: await load(venue, id), rewardEarned: result };
}

export async function remove(actor, venue, id) {
  await load(venue, id);
  await memberRepo.remove(venue.id, id);
  await audit.record(actor, 'member.delete', 'member', id);
}
