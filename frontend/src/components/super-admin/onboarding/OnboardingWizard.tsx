"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  UserCheck,
  Store,
  CreditCard,
  Sliders,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Save,
  Send,
  Mail,
  Sparkles,
  Lock,
  ExternalLink,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import {
  BillingCycle,
  ClientBusinessType,
  FeatureKey,
  OnboardingDraft,
  OnboardingVenueDraft,
  IndianState,
} from "@/super-admin/types";
import {
  calculateSubscriptionPricing,
  CompleteOnboardingInput,
  CompleteOnboardingResult,
} from "@/super-admin/services/superAdminService";
import {
  addDaysISO,
  addMonthsISO,
  formatINRExact,
  slugify,
} from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  SASelect,
  SASwitch,
} from "../ui/Primitives";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, title: "Business Info", icon: Building2 },
  { id: 2, title: "Primary Admin", icon: UserCheck },
  { id: 3, title: "Venues", icon: Store },
  { id: 4, title: "Subscription Plan", icon: CreditCard },
  { id: 5, title: "Features", icon: Sliders },
  { id: 6, title: "Review & Create", icon: CheckCircle2 },
];

const BUSINESS_TYPES: ClientBusinessType[] = [
  "Restaurant",
  "Canteen",
  "Cafe",
  "Hotel",
  "Cloud Kitchen",
  "Other",
];

const INDIAN_STATES: IndianState[] = [
  "Maharashtra",
  "Delhi",
  "Karnataka",
  "Tamil Nadu",
  "Gujarat",
  "Telangana",
  "West Bengal",
  "Rajasthan",
  "Uttar Pradesh",
  "Kerala",
  "Goa",
  "Madhya Pradesh",
];

function createEmptyVenue(businessType: ClientBusinessType = "Restaurant"): OnboardingVenueDraft {
  return {
    name: "",
    venueType: businessType,
    slug: "",
    address: "",
    city: "Pune",
    postcode: "",
    phone: "",
    email: "",
    googleBusinessUrl: "",
    logoUrl: "",
    heroImageUrl: "",
  };
}

export const OnboardingWizard: React.FC<{ initialDraft?: OnboardingDraft | null }> = ({
  initialDraft,
}) => {
  const { db, submitOnboarding, saveOnboardingDraft, pushToast } = useSuperAdmin();

  const [step, setStep] = useState<number>(initialDraft?.step ?? 1);
  const [draftId, setDraftId] = useState<string | undefined>(initialDraft?.id);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1: Business Information
  const [business, setBusiness] = useState<OnboardingDraft["business"]>(
    initialDraft?.business ?? {
      businessName: "",
      businessType: "Restaurant",
      companyRegNumber: "",
      businessEmail: "",
      businessPhone: "",
      website: "",
      country: "India",
      currency: "INR",
      billingContact: "",
      city: "Pune",
      region: "Maharashtra",
    }
  );

  // Step 2: Primary Client Admin
  const [admin, setAdmin] = useState<OnboardingDraft["admin"]>(
    initialDraft?.admin ?? {
      fullName: "",
      email: "",
      phone: "",
      designation: "Owner / Managing Director",
      loginEmail: "",
      authMode: "invite",
    }
  );

  // Step 3: Venues (multiple allowed)
  const [venues, setVenues] = useState<OnboardingVenueDraft[]>(
    initialDraft?.venues?.length
      ? initialDraft.venues
      : [createEmptyVenue(business.businessType)]
  );

  // Step 4: Subscription Plan
  const defaultPlan = db.plans.find((p) => p.internalId === "growth") ?? db.plans[0];
  const [subscription, setSubscription] = useState<OnboardingDraft["subscription"]>(
    initialDraft?.subscription ?? {
      planId: defaultPlan?.id ?? "",
      billingCycle: "Monthly",
      customPriceINR: null,
      discountPercent: 0,
      trialDays: db.settings.defaultTrialDays ?? defaultPlan?.trialDays ?? 0,
      startDate: new Date().toISOString().split("T")[0],
    }
  );

  // Step 5: Feature Configuration
  const [features, setFeatures] = useState<Partial<Record<FeatureKey, boolean>>>(() => {
    if (initialDraft?.features) return initialDraft.features;
    const init: Partial<Record<FeatureKey, boolean>> = {};
    for (const f of db.features) {
      init[f.key] =
        f.globalEnabled && Boolean(defaultPlan?.includedFeatures.includes(f.key));
    }
    return init;
  });

  // Confirmation state
  const [createdResult, setCreatedResult] = useState<CompleteOnboardingResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedPlan =
    db.plans.find((p) => p.id === subscription.planId) ?? db.plans[0];

  const pricingPreview = useMemo(
    () =>
      calculateSubscriptionPricing({
        plan: selectedPlan,
        billingCycle: subscription.billingCycle,
        customPriceINR: subscription.customPriceINR,
        discountPercent: subscription.discountPercent,
      }),
    [selectedPlan, subscription]
  );

  const nextBillingDatePreview = useMemo(() => {
    if (subscription.trialDays > 0) {
      return addDaysISO(subscription.startDate, subscription.trialDays);
    }
    return subscription.billingCycle === "Annual"
      ? addMonthsISO(subscription.startDate, 12)
      : addMonthsISO(subscription.startDate, 1);
  }, [subscription]);

  const handleSelectPlan = (planId: string) => {
    const plan = db.plans.find((p) => p.id === planId);
    if (!plan) return;
    setSubscription((prev) => ({
      ...prev,
      planId,
      trialDays: plan.trialDays,
      customPriceINR: null,
    }));
    // Sync default features to selected plan entitlements
    const nextFeatures: Partial<Record<FeatureKey, boolean>> = {};
    for (const flag of db.features) {
      nextFeatures[flag.key] =
        flag.globalEnabled && plan.includedFeatures.includes(flag.key);
    }
    setFeatures(nextFeatures);
  };

  const validateStep = (currentStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!business.businessName.trim())
        nextErrors.businessName = "Business name is required.";
      if (!business.businessEmail.includes("@"))
        nextErrors.businessEmail = "Valid business email required.";
      if (!business.businessPhone.trim())
        nextErrors.businessPhone = "Business phone is required.";
      if (!business.billingContact.trim())
        nextErrors.billingContact = "Billing contact name is required.";
      if (!business.city.trim()) nextErrors.city = "City is required.";
    }

    if (currentStep === 2) {
      if (!admin.fullName.trim())
        nextErrors.adminName = "Primary admin full name is required.";
      if (!admin.email.includes("@"))
        nextErrors.adminEmail = "Valid admin email is required.";
      if (!admin.phone.trim())
        nextErrors.adminPhone = "Admin phone number is required.";
    }

    if (currentStep === 3) {
      if (venues.length === 0) {
        nextErrors.venues = "At least one venue is required.";
      }
      venues.forEach((v, idx) => {
        if (!v.name.trim())
          nextErrors[`venue_${idx}_name`] = "Venue name is required.";
        if (!v.address.trim())
          nextErrors[`venue_${idx}_address`] = "Street address is required.";
        if (!v.postcode.trim())
          nextErrors[`venue_${idx}_postcode`] = "PIN code is required.";
      });
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) {
      pushToast({
        title: "Please complete required fields",
        description: "Check highlighted inputs before advancing.",
        variant: "warning",
      });
      return;
    }
    // Prefill venue 1 city/email/name politely if blank when entering step 3
    if (step === 2 && venues.length === 1 && !venues[0].name) {
      setVenues((prev) => [
        {
          ...prev[0],
          name: `${business.businessName} — ${business.city}`,
          slug: slugify(`${business.businessName} ${business.city}`),
          venueType: business.businessType,
          city: business.city,
          phone: business.businessPhone,
          email: business.businessEmail,
        },
      ]);
    }
    setStep((s) => Math.min(6, s + 1));
  };

  const handleSaveDraft = () => {
    const id = draftId ?? `draft_${Date.now()}`;
    setDraftId(id);
    saveOnboardingDraft({
      id,
      savedAt: new Date().toISOString(),
      step,
      business,
      admin,
      venues,
      subscription,
      features,
    });
  };

  const handleFinish = async (sendInvitation: boolean) => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      pushToast({
        title: "Missing onboarding details",
        description: "Ensure Steps 1–3 are completed cleanly.",
        variant: "error",
      });
      return;
    }
    const payload: CompleteOnboardingInput = {
      draftId,
      sendInvitation,
      business,
      admin,
      venues,
      subscription,
      features,
    };
    setSubmitting(true);
    const res = await submitOnboarding(payload);
    setSubmitting(false);
    if (res) setCreatedResult(res);
  };

  if (createdResult) {
    const enabledList = db.features.filter(
      (f) => features[f.key] && f.globalEnabled
    );
    return (
      <SACard className="max-w-3xl mx-auto p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#064E3B] shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-semibold text-zinc-950">
                {createdResult.client.businessName} Onboarded
              </h2>
              <SABadge variant="emerald" dot>
                {createdResult.client.onboardingStatus}
              </SABadge>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Client ID <span className="font-mono font-medium">{createdResult.client.id}</span> ·{" "}
              {createdResult.venues.length} venue(s) provisioned · Subscription{" "}
              <span className="font-mono">{createdResult.subscription.id}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200">
            <p className="text-zinc-500">Assigned Plan</p>
            <p className="text-sm font-semibold text-zinc-950 mt-0.5">
              {createdResult.subscription.planNameSnapshot} (
              {createdResult.subscription.billingCycle})
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
              {formatINRExact(
                createdResult.subscription.billingCycle === "Annual"
                  ? createdResult.subscription.effectiveAnnualINR
                  : createdResult.subscription.effectiveMonthlyINR
              )}{" "}
              / {createdResult.subscription.billingCycle === "Annual" ? "yr" : "mo"}
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200">
            <p className="text-zinc-500">Primary Administrator</p>
            <p className="text-sm font-semibold text-zinc-950 mt-0.5">
              {createdResult.admin.fullName}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
              {createdResult.admin.email}
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200">
            <p className="text-zinc-500">Enabled Modules</p>
            <p className="text-sm font-semibold text-zinc-950 mt-0.5">
              {enabledList.length} Active Features
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Status: {createdResult.subscription.status}
            </p>
          </div>
        </div>

        {createdResult.inviteUrl && (
          <div className="p-3.5 rounded-lg bg-emerald-50/50 border border-emerald-200 text-xs space-y-1">
            <p className="font-semibold text-[#064E3B] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              Invitation link for {createdResult.admin.fullName}
            </p>
            <p className="text-zinc-600 font-mono break-all select-all">{createdResult.inviteUrl}</p>
            <p className="text-zinc-500">Shown once and valid for a limited time. Send it to the owner yourself; no email is sent automatically.</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-zinc-100">
          <Link href={`/super-admin/clients/${createdResult.client.id}`}>
            <SAButton variant="primary" size="md">
              <span>Open Client Profile</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </SAButton>
          </Link>
          <Link href="/super-admin/clients">
            <SAButton variant="outline" size="md">
              View All Clients
            </SAButton>
          </Link>
          <SAButton
            variant="ghost"
            size="md"
            onClick={() => {
              setCreatedResult(null);
              setStep(1);
              setBusiness({
                businessName: "",
                businessType: "Restaurant",
                companyRegNumber: "",
                businessEmail: "",
                businessPhone: "",
                website: "",
                country: "India",
                currency: "INR",
                billingContact: "",
                city: "Pune",
                region: "Maharashtra",
              });
              setVenues([createEmptyVenue("Restaurant")]);
            }}
          >
            Onboard Another Business
          </SAButton>
        </div>
      </SACard>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stepper Header */}
      <SACard className="p-3.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) setStep(s.id);
                }}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-md border text-left transition-colors",
                  active
                    ? "bg-emerald-50/70 border-[#064E3B] text-[#064E3B]"
                    : completed
                      ? "bg-zinc-50 border-zinc-200 text-zinc-800 hover:bg-zinc-100"
                      : "bg-white border-zinc-200/70 text-zinc-400"
                )}
              >
                <div
                  className={cn(
                    "w-6 h-6 rounded flex items-center justify-center text-[11px] font-semibold shrink-0",
                    active
                      ? "bg-[#064E3B] text-white"
                      : completed
                        ? "bg-emerald-100 text-[#064E3B]"
                        : "bg-zinc-100 text-zinc-400"
                  )}
                >
                  {completed ? "✓" : s.id}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium truncate">{s.title}</p>
                  <Icon className="w-3 h-3 opacity-60 hidden" />
                </div>
              </button>
            );
          })}
        </div>
      </SACard>

      {/* Step Content */}
      <SACard className="p-6">
        {/* STEP 1: BUSINESS INFORMATION */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-100 pb-3">
              <h2 className="text-sm font-semibold text-zinc-950">
                Step 1 — Business Information
              </h2>
              <p className="text-xs text-zinc-500">
                Register the hospitality legal entity and billing contact.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Business / Company Name *
                </label>
                <SAInput
                  value={business.businessName}
                  onChange={(e) =>
                    setBusiness({ ...business, businessName: e.target.value })
                  }
                  placeholder="e.g. The Rose & Crown Dining Ltd"
                />
                {errors.businessName && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.businessName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Business Type *
                </label>
                <SASelect
                  value={business.businessType}
                  onChange={(e) =>
                    setBusiness({
                      ...business,
                      businessType: e.target.value as ClientBusinessType,
                    })
                  }
                >
                  {BUSINESS_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </SASelect>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  GSTIN / CIN (Optional)
                </label>
                <SAInput
                  value={business.companyRegNumber}
                  onChange={(e) =>
                    setBusiness({ ...business, companyRegNumber: e.target.value })
                  }
                  placeholder="e.g. 14291045"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Billing Contact Name *
                </label>
                <SAInput
                  value={business.billingContact}
                  onChange={(e) =>
                    setBusiness({ ...business, billingContact: e.target.value })
                  }
                  placeholder="e.g. Alistair Finch"
                />
                {errors.billingContact && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.billingContact}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Business Email *
                </label>
                <SAInput
                  type="email"
                  value={business.businessEmail}
                  onChange={(e) =>
                    setBusiness({ ...business, businessEmail: e.target.value })
                  }
                  placeholder="accounts@example.in"
                />
                {errors.businessEmail && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.businessEmail}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Business Phone *
                </label>
                <SAInput
                  value={business.businessPhone}
                  onChange={(e) =>
                    setBusiness({ ...business, businessPhone: e.target.value })
                  }
                  placeholder="+91 20 2567 0900"
                />
                {errors.businessPhone && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.businessPhone}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Website
                </label>
                <SAInput
                  value={business.website}
                  onChange={(e) =>
                    setBusiness({ ...business, website: e.target.value })
                  }
                  placeholder="https://example.in"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    City *
                  </label>
                  <SAInput
                    value={business.city}
                    onChange={(e) =>
                      setBusiness({ ...business, city: e.target.value })
                    }
                    placeholder="Pune"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    State
                  </label>
                  <SASelect
                    value={business.region}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        region: e.target.value as IndianState,
                      })
                    }
                  >
                    {INDIAN_STATES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </SASelect>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Country
                  </label>
                  <SAInput
                    value={business.country}
                    onChange={(e) =>
                      setBusiness({ ...business, country: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Currency
                  </label>
                  <SAInput value="INR (₹)" disabled />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: PRIMARY CLIENT ADMIN */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-100 pb-3">
              <h2 className="text-sm font-semibold text-zinc-950">
                Step 2 — Primary Client Administrator
              </h2>
              <p className="text-xs text-zinc-500">
                Create the owner account who will manage the hospitality business.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Full Name *
                </label>
                <SAInput
                  value={admin.fullName}
                  onChange={(e) =>
                    setAdmin({ ...admin, fullName: e.target.value })
                  }
                  placeholder="e.g. Alistair Finch"
                />
                {errors.adminName && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.adminName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Designation / Title
                </label>
                <SAInput
                  value={admin.designation}
                  onChange={(e) =>
                    setAdmin({ ...admin, designation: e.target.value })
                  }
                  placeholder="Owner / General Manager"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Email Address *
                </label>
                <SAInput
                  type="email"
                  value={admin.email}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAdmin({ ...admin, email: val, loginEmail: val });
                  }}
                  placeholder="owner@example.in"
                />
                {errors.adminEmail && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.adminEmail}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Phone Number *
                </label>
                <SAInput
                  value={admin.phone}
                  onChange={(e) =>
                    setAdmin({ ...admin, phone: e.target.value })
                  }
                  placeholder="+91 98765 00112"
                />
                {errors.adminPhone && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    {errors.adminPhone}
                  </p>
                )}
              </div>

            </div>

            {/* Invitation Preview */}
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#064E3B]" />
                  Client Admin Invitation Preview
                </span>
                <SABadge variant="emerald">One-time link</SABadge>
              </div>
              <div className="bg-white border border-zinc-200 rounded-md p-3.5 text-xs space-y-1.5 text-zinc-600">
                <p>
                  <span className="text-zinc-400">To:</span>{" "}
                  <span className="font-medium text-zinc-900">
                    {admin.fullName || "Primary Owner"} &lt;
                    {admin.email || "owner@example.in"}&gt;
                  </span>
                </p>
                <p>
                  <span className="text-zinc-400">Subject:</span> Welcome to
                  HOSPITALIA — Activate your{" "}
                  {business.businessName || "Hospitality"} Admin Portal
                </p>
                <p className="pt-1 text-zinc-500 leading-relaxed">
                  When you create the client, a one-time link is generated for {admin.fullName || "the owner"} to set a password and open the{" "}
                  <strong>{business.businessName || "business"}</strong> workspace. The link is shown on the next screen so you can send it by WhatsApp or email;
                  nothing is sent automatically.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: VENUE CONFIGURATION */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  Step 3 — Venue Configuration
                </h2>
                <p className="text-xs text-zinc-500">
                  Add one or multiple venues for this hospitality tenant.
                </p>
              </div>
              <SAButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setVenues((prev) => [
                    ...prev,
                    createEmptyVenue(business.businessType),
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Venue</span>
              </SAButton>
            </div>

            <div className="space-y-4">
              {venues.map((v, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg border border-zinc-200 bg-zinc-50/50 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-900">
                      Venue #{idx + 1}
                    </span>
                    {venues.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setVenues((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Venue Name *
                      </label>
                      <SAInput
                        value={v.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    name: val,
                                    slug: item.slug || slugify(val),
                                  }
                                : item
                            )
                          );
                        }}
                        placeholder="e.g. Soho Brasserie"
                      />
                      {errors[`venue_${idx}_name`] && (
                        <p className="text-[11px] text-rose-600 mt-1">
                          {errors[`venue_${idx}_name`]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Venue Type
                      </label>
                      <SASelect
                        value={v.venueType}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    venueType: e.target.value as ClientBusinessType,
                                  }
                                : item
                            )
                          )
                        }
                      >
                        {BUSINESS_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </SASelect>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Venue Slug (Guest URL)
                      </label>
                      <SAInput
                        value={v.slug}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, slug: slugify(e.target.value) }
                                : item
                            )
                          )
                        }
                        placeholder="soho-brasserie"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Street Address *
                      </label>
                      <SAInput
                        value={v.address}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, address: e.target.value } : item
                            )
                          )
                        }
                        placeholder="24 Greek Street, Soho"
                      />
                      {errors[`venue_${idx}_address`] && (
                        <p className="text-[11px] text-rose-600 mt-1">
                          {errors[`venue_${idx}_address`]}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          City
                        </label>
                        <SAInput
                          value={v.city}
                          onChange={(e) =>
                            setVenues((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, city: e.target.value } : item
                              )
                            )
                          }
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          PIN code *
                        </label>
                        <SAInput
                          value={v.postcode}
                          onChange={(e) =>
                            setVenues((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, postcode: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="W1D 4DZ"
                        />
                        {errors[`venue_${idx}_postcode`] && (
                          <p className="text-[11px] text-rose-600 mt-1">
                            {errors[`venue_${idx}_postcode`]}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Venue Phone
                      </label>
                      <SAInput
                        value={v.phone}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, phone: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Venue Email
                      </label>
                      <SAInput
                        value={v.email}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, email: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Google Business Profile URL
                      </label>
                      <SAInput
                        value={v.googleBusinessUrl}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, googleBusinessUrl: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="https://g.page/r/..."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Venue Logo URL (Optional)
                      </label>
                      <SAInput
                        value={v.logoUrl}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, logoUrl: e.target.value } : item
                            )
                          )
                        }
                        placeholder="https://..."
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Hero Image URL (Optional)
                      </label>
                      <SAInput
                        value={v.heroImageUrl}
                        onChange={(e) =>
                          setVenues((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, heroImageUrl: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="https://images.unsplash.com/..."
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: SUBSCRIPTION PLAN */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  Step 4 — Subscription Plan & Commercial Terms
                </h2>
                <p className="text-xs text-zinc-500">
                  Choose a plan tier, billing cycle, trial duration, or custom pricing.
                </p>
              </div>
              <div className="inline-flex bg-zinc-100 p-0.5 rounded-md text-xs">
                {(["Monthly", "Annual"] as BillingCycle[]).map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() =>
                      setSubscription({ ...subscription, billingCycle: cycle })
                    }
                    className={cn(
                      "px-3 py-1 rounded font-medium transition-colors",
                      subscription.billingCycle === cycle
                        ? "bg-white text-zinc-950 shadow-2xs"
                        : "text-zinc-500"
                    )}
                  >
                    {cycle}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {db.plans
                .filter((p) => p.status === "Active")
                .map((plan) => {
                  const selected = subscription.planId === plan.id;
                  const price =
                    subscription.billingCycle === "Annual"
                      ? plan.annualPriceINR
                      : plan.monthlyPriceINR;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => handleSelectPlan(plan.id)}
                      className={cn(
                        "text-left p-4 rounded-lg border transition-all flex flex-col justify-between",
                        selected
                          ? "border-[#064E3B] bg-emerald-50/40 ring-1 ring-[#064E3B]"
                          : "border-zinc-200 hover:border-zinc-300 bg-white"
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-zinc-950">
                            {plan.name}
                          </span>
                          {plan.highlightBadge && (
                            <SABadge variant="emerald">{plan.highlightBadge}</SABadge>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                          {plan.description}
                        </p>
                        <div className="mt-3">
                          <span className="text-2xl font-semibold text-zinc-950 tabular-nums">
                            {formatINRExact(price)}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {" "}
                            / {subscription.billingCycle === "Annual" ? "year" : "month"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-zinc-100 text-[11px] text-zinc-600 space-y-1">
                        <p>• Up to {plan.maxVenues} venues · {plan.maxAdmins} admins</p>
                        <p>• {plan.trialDays}-day default trial</p>
                        <p>• {plan.includedFeatures.length} included features</p>
                      </div>
                    </button>
                  );
                })}
            </div>

            {/* Commercial Overrides */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Custom Price Override (₹, optional)
                </label>
                <SAInput
                  type="number"
                  min={0}
                  step="0.01"
                  value={subscription.customPriceINR ?? ""}
                  onChange={(e) =>
                    setSubscription({
                      ...subscription,
                      customPriceINR:
                        e.target.value === ""
                          ? null
                          : Number(e.target.value),
                    })
                  }
                  placeholder={`Default ₹${
                    subscription.billingCycle === "Annual"
                      ? selectedPlan.annualPriceINR
                      : selectedPlan.monthlyPriceINR
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Discount (%)
                </label>
                <SAInput
                  type="number"
                  min={0}
                  max={100}
                  value={subscription.discountPercent}
                  onChange={(e) =>
                    setSubscription({
                      ...subscription,
                      discountPercent: Math.min(
                        100,
                        Math.max(0, Number(e.target.value) || 0)
                      ),
                    })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Trial Duration (Days)
                </label>
                <SAInput
                  type="number"
                  min={0}
                  max={90}
                  value={subscription.trialDays}
                  onChange={(e) =>
                    setSubscription({
                      ...subscription,
                      trialDays: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Subscription Start Date
                </label>
                <SAInput
                  type="date"
                  value={subscription.startDate}
                  onChange={(e) =>
                    setSubscription({
                      ...subscription,
                      startDate: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-zinc-500">Next Billing Date: </span>
                <span className="font-semibold text-zinc-900">
                  {nextBillingDatePreview}
                </span>
                {subscription.trialDays > 0 && (
                  <span className="text-amber-700 ml-2">
                    (After {subscription.trialDays}-day free trial)
                  </span>
                )}
              </div>
              <div className="font-semibold text-zinc-950 tabular-nums">
                Effective Charge:{" "}
                {formatINRExact(
                  subscription.billingCycle === "Annual"
                    ? pricingPreview.effectiveAnnual
                    : pricingPreview.effectiveMonthly
                )}{" "}
                + GST
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: FEATURE CONFIGURATION */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  Step 5 — Feature Entitlements & Custom Overrides
                </h2>
                <p className="text-xs text-zinc-500">
                  Plan defaults for <strong>{selectedPlan.name}</strong> are pre-selected. Authorised overrides can unlock or restrict individual modules.
                </p>
              </div>
              <SAButton
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleSelectPlan(selectedPlan.id)}
              >
                Reset to {selectedPlan.name} Defaults
              </SAButton>
            </div>

            {(["GUEST_HUB", "OPERATIONS_OS"] as const).map((cat) => (
              <div key={cat} className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {cat === "GUEST_HUB"
                    ? "Guest Hub Modules"
                    : "Operations OS & Enterprise Capabilities"}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {db.features
                    .filter((f) => f.category === cat)
                    .map((flag) => {
                      const inPlan = selectedPlan.includedFeatures.includes(flag.key);
                      const checked = Boolean(features[flag.key]) && flag.globalEnabled;
                      const isOverride = checked !== inPlan;
                      const disabled = !flag.globalEnabled || (!inPlan && !flag.allowClientOverride);

                      return (
                        <div
                          key={flag.key}
                          className={cn(
                            "p-3.5 rounded-lg border flex items-start justify-between gap-3",
                            checked
                              ? "border-emerald-200 bg-emerald-50/25"
                              : "border-zinc-200 bg-white"
                          )}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13px] font-medium text-zinc-900">
                                {flag.name}
                              </span>
                              {!flag.globalEnabled ? (
                                <SABadge variant="rose">
                                  <Lock className="w-2.5 h-2.5" /> Global Off
                                </SABadge>
                              ) : isOverride ? (
                                <SABadge variant="amber">
                                  <Sparkles className="w-2.5 h-2.5" /> Override
                                </SABadge>
                              ) : inPlan ? (
                                <SABadge variant="emerald">In Plan</SABadge>
                              ) : (
                                <SABadge variant="neutral">Add-on / Locked</SABadge>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-500 mt-1">
                              {flag.description}
                            </p>
                          </div>

                          <SASwitch
                            checked={checked}
                            disabled={disabled}
                            label={flag.name}
                            onChange={(val) =>
                              setFeatures((prev) => ({
                                ...prev,
                                [flag.key]: val,
                              }))
                            }
                          />
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* STEP 6: REVIEW & CREATE */}
        {step === 6 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-100 pb-3">
              <h2 className="text-sm font-semibold text-zinc-950">
                Step 6 — Review & Create Client Tenant
              </h2>
              <p className="text-xs text-zinc-500">
                Verify all business, venue, subscription, and feature settings before provisioning.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg border border-zinc-200 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Business Information
                </p>
                <p className="text-sm font-semibold text-zinc-950">
                  {business.businessName}
                </p>
                <p className="text-zinc-600">
                  {business.businessType} · {business.city}, {business.region}
                </p>
                <p className="text-zinc-500">{business.businessEmail}</p>
                <p className="text-zinc-500">
                  Billing Contact: {business.billingContact}
                </p>
              </div>

              <div className="p-4 rounded-lg border border-zinc-200 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Primary Client Administrator
                </p>
                <p className="text-sm font-semibold text-zinc-950">
                  {admin.fullName}
                </p>
                <p className="text-zinc-600">{admin.designation} (Owner)</p>
                <p className="text-zinc-500">Login: {admin.email}</p>
                <p className="text-zinc-500">Phone: {admin.phone}</p>
              </div>

              <div className="p-4 rounded-lg border border-zinc-200 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Venues ({venues.length})
                </p>
                {venues.map((v, idx) => (
                  <div key={idx} className="pb-1.5 border-b border-zinc-100 last:border-0">
                    <p className="font-medium text-zinc-900">{v.name}</p>
                    <p className="text-zinc-500">
                      {v.address}, {v.city} {v.postcode} · /{v.slug}
                    </p>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-lg border border-zinc-200 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Subscription & Billing
                </p>
                <p className="text-sm font-semibold text-zinc-950">
                  {selectedPlan.name} ({subscription.billingCycle})
                </p>
                <p className="text-zinc-600 tabular-nums">
                  Net:{" "}
                  {formatINRExact(
                    subscription.billingCycle === "Annual"
                      ? pricingPreview.effectiveAnnual
                      : pricingPreview.effectiveMonthly
                  )}{" "}
                  · GST:{" "}
                  {formatINRExact(
                    (subscription.billingCycle === "Annual"
                      ? pricingPreview.effectiveAnnual
                      : pricingPreview.effectiveMonthly) *
                      (db.settings.applyGstAutomatically ? db.settings.defaultGstRate / 100 : 0)
                  )}
                </p>
                <p className="text-zinc-500">
                  Start: {subscription.startDate} · Next Billing:{" "}
                  {nextBillingDatePreview}
                </p>
                <p className="text-zinc-500">
                  Trial: {subscription.trialDays} days · Discount:{" "}
                  {subscription.discountPercent}%
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-zinc-200 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Enabled Features
              </p>
              <div className="flex flex-wrap gap-1.5">
                {db.features
                  .filter((f) => features[f.key] && f.globalEnabled)
                  .map((f) => (
                    <SABadge key={f.key} variant="emerald">
                      {f.name}
                    </SABadge>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* Wizard Footer Controls */}
        <div className="mt-6 pt-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <SAButton
                type="button"
                variant="outline"
                size="md"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </SAButton>
            )}
            <SAButton
              type="button"
              variant="ghost"
              size="md"
              onClick={handleSaveDraft}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save as Draft</span>
            </SAButton>
          </div>

          <div className="flex items-center gap-2">
            {step < 6 ? (
              <SAButton type="button" variant="primary" size="md" onClick={goNext}>
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </SAButton>
            ) : (
              <>
                <SAButton
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={submitting}
                  onClick={() => handleFinish(false)}
                >
                  Create Client
                </SAButton>
                <SAButton
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={submitting}
                  onClick={() => handleFinish(true)}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Create &amp; Get Invitation Link</span>
                </SAButton>
              </>
            )}
          </div>
        </div>
      </SACard>
    </div>
  );
};
