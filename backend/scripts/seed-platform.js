/**
 * Seeds the platform (super-admin) console. Safe to re-run: it only fills what is missing.
 *
 *   npm run seed:platform
 *
 * Platform owner: SEED_PLATFORM_EMAIL / SEED_PLATFORM_PASSWORD (a password is generated and printed once when not set).
 * Also gives the demo client ("Sunanda Canteen Group", from `npm run seed`) a subscription, invoices and a support ticket.
 */
import crypto from 'node:crypto';
import { pool, withTransaction, closePool } from '../src/config/database.js';
import { hashPassword } from '../src/services/auth.service.js';
import { newId } from '../src/utils/security.js';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/constants/platformPermissions.js';
import * as repo from '../src/repositories/platform.repository.js';

const FEATURES = [
  ['digital_menu', 'Digital menu', 'QR menu with categories, dietary tags and availability', 'Core'],
  ['qr_nfc_plaques', 'QR & NFC plaques', 'Table plaques with scan tracking', 'Core'],
  ['table_billing', 'Table billing (GST)', 'Per-table GST bills, payments and printing', 'Core'],
  ['allergen_matrix', 'Allergen matrix', '14 major allergens declared per dish', 'Core'],
  ['loyalty', 'Loyalty & rewards', 'Stamp cards and rewards', 'Engagement'],
  ['feedback', 'Private feedback', 'Delayed anonymous guest feedback inbox', 'Engagement'],
  ['google_reviews', 'Google reviews', 'Review link generator and tracking', 'Engagement'],
  ['mini_games', 'Mini games', 'Sudoku while guests wait', 'Engagement'],
  ['wallet_passes', 'Wallet passes', 'Apple / Google Wallet loyalty passes', 'Engagement'],
  ['analytics', 'Analytics', 'Scans, visitors and engagement dashboards', 'Insights'],
  ['reports', 'Reports & exports', 'CSV exports for members, feedback and bills', 'Insights'],
  ['team_roles', 'Team & roles', 'Invite staff with role-based access', 'Platform'],
  ['integrations', 'Integrations', 'POS, accounting and messaging connectors', 'Platform'],
  ['multi_venue', 'Multi-venue', 'Manage several venues in one account', 'Platform'],
];

const CORE = ['digital_menu', 'qr_nfc_plaques', 'table_billing', 'allergen_matrix', 'feedback', 'google_reviews'];
const GROWTH = [...CORE, 'loyalty', 'mini_games', 'analytics', 'reports', 'team_roles'];
const ALL = FEATURES.map((f) => f[0]);

const PLANS = [
  { internalId: 'starter', name: 'Starter', description: 'One venue with digital menu, QR plaques and GST table billing.', highlightBadge: '', monthlyPriceINR: 1499, annualPriceINR: 14990, trialDays: 14, maxVenues: 1, maxAdmins: 2, includedFeatures: CORE, status: 'Active' },
  { internalId: 'growth', name: 'Growth', description: 'Up to 3 venues with loyalty, analytics and reports.', highlightBadge: 'Popular', monthlyPriceINR: 3499, annualPriceINR: 34990, trialDays: 14, maxVenues: 3, maxAdmins: 5, includedFeatures: GROWTH, status: 'Active' },
  { internalId: 'pro', name: 'Hospitalia Pro', description: 'Up to 5 venues with every feature including wallet passes and integrations.', highlightBadge: 'Best value', monthlyPriceINR: 6499, annualPriceINR: 64990, trialDays: 14, maxVenues: 5, maxAdmins: 10, includedFeatures: ALL, status: 'Active' },
  { internalId: 'enterprise', name: 'Enterprise', description: 'Large groups with custom limits and priority support.', highlightBadge: 'Custom', monthlyPriceINR: 14999, annualPriceINR: 149990, trialDays: 30, maxVenues: 25, maxAdmins: 50, includedFeatures: ALL, status: 'Active' },
];

const INTEGRATIONS = [
  ['razorpay', 'Razorpay', 'Payments', 'Collect subscription payments by UPI, cards and net banking.'],
  ['whatsapp', 'WhatsApp Business', 'Messaging', 'Send invoices, reminders and guest notifications on WhatsApp.'],
  ['smtp', 'Transactional email', 'Email', 'Send invitations, receipts and password links by email.'],
  ['apple_wallet', 'Apple Wallet', 'Wallet passes', 'Sign and distribute loyalty passes to iPhone.'],
  ['google_wallet', 'Google Wallet', 'Wallet passes', 'Issue loyalty passes to Android.'],
  ['tally', 'Tally / Zoho Books', 'Accounting', 'Export GST invoices to your accounting package.'],
];

const SETTINGS = {
  legalEntity: 'Hospitalia', defaultGstRate: 18, gstin: '', applyGstAutomatically: true, invoicePrefix: 'HSP', defaultTrialDays: 14, paymentTermsDays: 14,
  supportEmail: '', deletedClientRetentionDays: 30, auditRetentionDays: 365, sessionTimeoutMinutes: 60, enforceTwoFactor: false,
  ipAllowlistEnabled: false, maintenanceMode: false, maintenanceBannerMessage: '',
};

const addDays = (iso, d) => { const x = new Date(`${iso}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
const addMonths = (iso, m) => { const x = new Date(`${iso}T00:00:00Z`); x.setUTCMonth(x.getUTCMonth() + m); return x.toISOString().slice(0, 10); };
const today = new Date().toISOString().slice(0, 10);

try {
  const created = [];

  await withTransaction(async (conn) => {
    for (const [key, name, description, category] of FEATURES) {
      await conn.query('INSERT IGNORE INTO feature_flags (feature_key, name, description, category) VALUES (?, ?, ?, ?)', [key, name, description, category]);
    }
    for (const [role, perms] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
      for (const p of perms) await conn.query('INSERT IGNORE INTO platform_role_permissions (role, permission) VALUES (?, ?)', [role, p]);
    }
    for (const [id, name, category, description] of INTEGRATIONS) {
      await conn.query('INSERT IGNORE INTO platform_integrations (id, name, category, description, webhook_endpoint) VALUES (?, ?, ?, ?, ?)', [id, name, category, description, '']);
    }
    await conn.query('INSERT IGNORE INTO platform_settings (id, settings) VALUES (1, ?)', [JSON.stringify(SETTINGS)]);
    for (const p of PLANS) {
      if (!(await repo.internalIdExists(p.internalId, conn))) await repo.insertPlan(conn, { ...p, id: newId() });
    }
  });
  created.push('feature flags, role permissions, integrations, settings and plans');

  // First platform owner
  const email = (process.env.SEED_PLATFORM_EMAIL || 'superadmin@hospitalia.local').toLowerCase();
  let password = process.env.SEED_PLATFORM_PASSWORD;
  let generated = false;
  if (!(await repo.findUserByEmail(email))) {
    if (!password) { password = `${crypto.randomBytes(9).toString('base64url')}aA1`; generated = true; }
    await withTransaction(async (conn) =>
      repo.insertUser(conn, { id: newId(), name: 'Platform Owner', email, passwordHash: await hashPassword(password), role: 'Super Owner', status: 'Active' }));
    created.push(`platform owner ${email}`);
  } else {
    password = null;
  }

  // Demo client from `npm run seed`: subscription, invoices, ticket
  const [orgs] = await pool.query("SELECT id, name FROM organizations WHERE slug = 'sunanda-canteen' LIMIT 1");
  if (orgs[0] && !(await repo.subscriptionForClient(orgs[0].id))) {
    const org = orgs[0];
    const plan = (await repo.listPlans()).find((p) => p.internalId === 'pro');
    await withTransaction(async (conn) => {
      await conn.query(
        `UPDATE organizations SET business_type = 'Canteen', business_email = 'contact@sunandacanteen.in', business_phone = '+91 8007990401',
           billing_contact = 'Accounts, Sunanda Canteen', city = 'Pune', region = 'Maharashtra', website = 'https://sunandacanteen.in' WHERE id = ?`, [org.id]);
      const subId = newId();
      const start = addMonths(today, -2);
      await repo.insertSubscription(conn, {
        id: subId, organizationId: org.id, planId: plan.id, planNameSnapshot: plan.name,
        termsSnapshot: { maxVenues: plan.maxVenues, maxAdmins: plan.maxAdmins, includedFeatures: plan.includedFeatures },
        billingCycle: 'Monthly', status: 'Active', startDate: start, trialEndsAt: null, nextBillingDate: addMonths(today, 1), discountPercent: 0,
        customPriceINR: null, effectiveMonthlyINR: plan.monthlyPriceINR, effectiveAnnualINR: plan.monthlyPriceINR * 12,
      });
      await repo.addSubscriptionEvent(conn, subId, 'Subscription created', `${plan.name} (Monthly)`);

      for (const [i, status] of [[2, 'Paid'], [1, 'Paid'], [0, 'Pending']]) {
        const seq = await repo.nextCounter(conn, 'saas_invoice');
        const issue = addMonths(today, -i);
        const subtotal = plan.monthlyPriceINR;
        const gst = Math.round(subtotal * 0.18 * 100) / 100;
        const invId = newId();
        await repo.insertInvoice(conn, {
          id: invId, organizationId: org.id, subscriptionId: subId, invoiceNumber: `HSP-${issue.slice(0, 4)}-${String(seq).padStart(5, '0')}`, issueDate: issue,
          dueDate: addDays(issue, 14), billingPeriod: `${issue} to ${addMonths(issue, 1)}`, subtotalINR: subtotal, gstRate: 0.18, gstINR: gst,
          totalINR: subtotal + gst, status,
          lineItems: [{ description: `${plan.name} plan — Monthly`, quantity: 1, unitPriceINR: subtotal, totalINR: subtotal }],
        });
        if (status === 'Paid') {
          await repo.insertTransaction(conn, { id: newId(), invoiceId: invId, organizationId: org.id, amountINR: subtotal + gst, paymentMethod: 'UPI', status: 'Success' });
        }
      }

      const ticketId = newId();
      await repo.insertTicket(conn, { id: ticketId, organizationId: org.id, subject: 'Help setting up NFC plaques on tables', category: 'Onboarding', priority: 'Medium' });
      await repo.insertTicketMessage(conn, { id: newId(), ticketId, senderName: 'Sunanda Canteen', senderType: 'Client', body: 'We received the plaques. How do we program the NFC tags with our table links?' });
      await repo.insertNotification({ id: newId(), type: 'new_registration', title: 'New client onboarded', message: `${org.name} joined on the ${plan.name} plan` }, conn);
      await repo.insertNotification({ id: newId(), type: 'system_alert', title: 'Payment gateway not connected', message: 'Connect Razorpay under Integrations to collect subscription payments online.' }, conn);
    });
    created.push('demo subscription, invoices, ticket and notifications for Sunanda Canteen Group');
  }

  console.log('Platform seed complete:');
  for (const c of created) console.log(`  - ${c}`);
  if (password || generated) {
    console.log(`\nPlatform owner login:  ${email}`);
    console.log(generated ? `Password:              ${password}   (generated - shown once, store it safely)` : 'Password:              (from SEED_PLATFORM_PASSWORD)');
  }
} catch (err) {
  console.error('Platform seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await closePool();
}
