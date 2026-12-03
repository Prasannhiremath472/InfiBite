import type {
  BillingCycle, Client, ClientAdmin, FeatureKey, OnboardingAdminDraft, OnboardingBusinessDraft, OnboardingSubscriptionDraft,
  OnboardingVenueDraft, SubscriptionPlan, SubscriptionRecord, VenueRecord,
} from "../types";

const DEFAULT_GST = 0.18;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Same arithmetic as the API (which is authoritative): custom price wins, otherwise list price less discount. */
export function calculateSubscriptionPricing(input: {
  plan: Pick<SubscriptionPlan, "monthlyPriceINR" | "annualPriceINR">;
  billingCycle: BillingCycle;
  customPriceINR?: number | null;
  discountPercent?: number;
}) {
  const { plan, billingCycle } = input;
  const discount = Math.min(Math.max(input.discountPercent ?? 0, 0), 100);
  const base = billingCycle === "Annual" ? plan.annualPriceINR : plan.monthlyPriceINR;
  const perCycle = input.customPriceINR && input.customPriceINR > 0 ? input.customPriceINR : round2(base * (1 - discount / 100));
  return {
    listPrice: base,
    discountPercent: discount,
    perCycle,
    effectiveAnnual: billingCycle === "Annual" ? perCycle : round2(perCycle * 12),
    effectiveMonthly: billingCycle === "Annual" ? round2(perCycle / 12) : perCycle,
  };
}

/** What the next invoice would look like if a subscription moved to another plan / cycle / price. */
export function previewPlanChange(input: {
  subscription: SubscriptionRecord;
  targetPlan: SubscriptionPlan;
  targetCycle: BillingCycle;
  discountPercent?: number;
  customPriceINR?: number;
  gstRate?: number;
}) {
  const current = input.subscription.billingCycle === "Annual" ? input.subscription.effectiveAnnualINR : input.subscription.effectiveMonthlyINR;
  const next = calculateSubscriptionPricing({
    plan: input.targetPlan,
    billingCycle: input.targetCycle,
    customPriceINR: input.customPriceINR,
    discountPercent: input.discountPercent ?? input.subscription.discountPercent,
  });
  const nextCharge = next.perCycle;
  return {
    currentCharge: current,
    nextCharge,
    deltaPerCycle: round2(nextCharge - current),
    totalWithGst: round2(nextCharge * (1 + (input.gstRate ?? DEFAULT_GST))),
  };
}

/** Everything the onboarding wizard collects, sent to the API in one request. */
export interface CompleteOnboardingInput {
  draftId?: string;
  sendInvitation: boolean;
  business: OnboardingBusinessDraft;
  admin: OnboardingAdminDraft;
  venues: OnboardingVenueDraft[];
  subscription: OnboardingSubscriptionDraft;
  features: Partial<Record<FeatureKey, boolean>>;
}

export interface CompleteOnboardingResult {
  client: Client;
  admin: ClientAdmin;
  venues: VenueRecord[];
  subscription: SubscriptionRecord;
  /** One-time link for the invited administrator (no email provider is connected yet). */
  inviteUrl?: string;
}
