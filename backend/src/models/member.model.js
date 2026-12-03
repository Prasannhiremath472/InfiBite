import { bool, iso } from '../utils/mappers.js';

export function mapMember(row) {
  return {
    id: row.id,
    venueId: row.venue_id,
    name: row.name,
    email: row.email ?? '',
    phone: row.phone ?? '',
    registeredAt: iso(row.registered_at),
    currentStamps: row.current_stamps,
    targetStamps: row.target_stamps,
    rewardsRedeemed: row.rewards_redeemed,
    lastVisitAt: iso(row.last_visit_at),
    status: row.status,
    appleWalletAdded: bool(row.apple_wallet_added),
  };
}

/** What an anonymous guest gets back after enrolling (no stored contact details beyond what they typed). */
export function toGuestEnrollment(member) {
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    phone: member.phone,
    currentStamps: member.currentStamps,
    targetStamps: member.targetStamps,
  };
}
