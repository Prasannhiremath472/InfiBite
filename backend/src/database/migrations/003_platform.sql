-- Platform (super-admin) console: clients, plans, subscriptions, SaaS invoicing, support, staff.

-- A client is an organization; add the business profile the console manages.
ALTER TABLE organizations
  ADD COLUMN business_type       VARCHAR(40)  NOT NULL DEFAULT 'Restaurant',
  ADD COLUMN business_email      VARCHAR(190) NOT NULL DEFAULT '',
  ADD COLUMN business_phone      VARCHAR(40)  NOT NULL DEFAULT '',
  ADD COLUMN billing_contact     VARCHAR(160) NOT NULL DEFAULT '',
  ADD COLUMN company_reg_number  VARCHAR(40)  NOT NULL DEFAULT '',
  ADD COLUMN website             VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN city                VARCHAR(80)  NOT NULL DEFAULT '',
  ADD COLUMN region              VARCHAR(60)  NOT NULL DEFAULT '',
  ADD COLUMN country             VARCHAR(60)  NOT NULL DEFAULT 'India',
  ADD COLUMN notes               VARCHAR(1000) NOT NULL DEFAULT '',
  ADD COLUMN onboarding_status   ENUM('Completed','In Setup') NOT NULL DEFAULT 'Completed',
  ADD COLUMN feature_overrides   JSON NULL,
  ADD COLUMN suspended_reason    VARCHAR(300) NULL;

-- Platform staff can suspend a single venue
ALTER TABLE venues MODIFY status ENUM('Active','Maintenance','Draft','Suspended') NOT NULL DEFAULT 'Draft';

CREATE TABLE platform_users (
  id                 CHAR(36)     NOT NULL,
  name               VARCHAR(120) NOT NULL,
  email              VARCHAR(190) NOT NULL,
  password_hash      VARCHAR(100) NULL,
  role               ENUM('Super Owner','Super Admin','Finance Admin','Support Admin') NOT NULL,
  status             ENUM('Active','Invited','Deactivated') NOT NULL DEFAULT 'Invited',
  two_factor_enabled TINYINT(1)   NOT NULL DEFAULT 0,
  invite_token_hash  CHAR(64)     NULL,
  invite_expires_at  DATETIME(3)  NULL,
  last_active_at     DATETIME(3)  NULL,
  created_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_platform_users_email (email),
  KEY idx_platform_users_invite (invite_token_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE platform_refresh_tokens (
  id          CHAR(36)    NOT NULL,
  user_id     CHAR(36)    NOT NULL,
  family_id   CHAR(36)    NOT NULL,
  token_hash  CHAR(64)    NOT NULL,
  expires_at  DATETIME(3) NOT NULL,
  revoked_at  DATETIME(3) NULL,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_platform_refresh_hash (token_hash),
  KEY idx_platform_refresh_user (user_id),
  KEY idx_platform_refresh_family (family_id),
  CONSTRAINT fk_platform_refresh_user FOREIGN KEY (user_id) REFERENCES platform_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE platform_role_permissions (
  role        ENUM('Super Owner','Super Admin','Finance Admin','Support Admin') NOT NULL,
  permission  VARCHAR(60) NOT NULL,
  PRIMARY KEY (role, permission)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE feature_flags (
  feature_key           VARCHAR(40)  NOT NULL,
  name                  VARCHAR(120) NOT NULL,
  description           VARCHAR(300) NOT NULL DEFAULT '',
  category              VARCHAR(60)  NOT NULL DEFAULT 'Core',
  global_enabled        TINYINT(1)   NOT NULL DEFAULT 1,
  allow_client_override TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (feature_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE plans (
  id                 CHAR(36)      NOT NULL,
  internal_id        VARCHAR(40)   NOT NULL,
  name               VARCHAR(80)   NOT NULL,
  description        VARCHAR(400)  NOT NULL DEFAULT '',
  highlight_badge    VARCHAR(40)   NOT NULL DEFAULT '',
  monthly_price_inr  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  annual_price_inr   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  trial_days         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  max_venues         SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  max_admins         SMALLINT UNSIGNED NOT NULL DEFAULT 3,
  status             ENUM('Active','Draft','Archived') NOT NULL DEFAULT 'Draft',
  created_at         DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_plans_internal (internal_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE plan_features (
  plan_id      CHAR(36)    NOT NULL,
  feature_key  VARCHAR(40) NOT NULL,
  PRIMARY KEY (plan_id, feature_key),
  CONSTRAINT fk_plan_features_plan    FOREIGN KEY (plan_id)     REFERENCES plans (id) ON DELETE CASCADE,
  CONSTRAINT fk_plan_features_feature FOREIGN KEY (feature_key) REFERENCES feature_flags (feature_key) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE subscriptions (
  id                     CHAR(36)      NOT NULL,
  organization_id        CHAR(36)      NOT NULL,
  plan_id                CHAR(36)      NULL,
  plan_name_snapshot     VARCHAR(80)   NOT NULL,
  terms_snapshot         JSON          NULL,
  billing_cycle          ENUM('Monthly','Annual') NOT NULL DEFAULT 'Monthly',
  status                 ENUM('Trialing','Active','Past Due','Cancelled','Suspended') NOT NULL DEFAULT 'Active',
  start_date             DATE          NOT NULL,
  trial_ends_at          DATE          NULL,
  next_billing_date      DATE          NOT NULL,
  discount_percent       DECIMAL(5,2)  NOT NULL DEFAULT 0.00,
  custom_price_inr       DECIMAL(10,2) NULL,
  effective_monthly_inr  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  effective_annual_inr   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  created_at             DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at             DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_subscriptions_org (organization_id),
  KEY idx_subscriptions_plan (plan_id),
  CONSTRAINT fk_subscriptions_org  FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
  CONSTRAINT fk_subscriptions_plan FOREIGN KEY (plan_id) REFERENCES plans (id) ON DELETE SET NULL,
  CONSTRAINT chk_subscriptions_discount CHECK (discount_percent >= 0 AND discount_percent <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE subscription_events (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  subscription_id  CHAR(36)     NOT NULL,
  event            VARCHAR(80)  NOT NULL,
  detail           VARCHAR(300) NOT NULL DEFAULT '',
  created_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_subscription_events_sub (subscription_id, created_at),
  CONSTRAINT fk_subscription_events_sub FOREIGN KEY (subscription_id) REFERENCES subscriptions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE platform_counters (
  name   VARCHAR(40)     NOT NULL,
  value  BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE saas_invoices (
  id               CHAR(36)      NOT NULL,
  organization_id  CHAR(36)      NOT NULL,
  subscription_id  CHAR(36)      NULL,
  invoice_number   VARCHAR(40)   NOT NULL,
  issue_date       DATE          NOT NULL,
  due_date         DATE          NOT NULL,
  billing_period   VARCHAR(80)   NOT NULL DEFAULT '',
  subtotal_inr     DECIMAL(10,2) NOT NULL,
  gst_rate         DECIMAL(5,4)  NOT NULL DEFAULT 0.1800,
  gst_inr          DECIMAL(10,2) NOT NULL,
  total_inr        DECIMAL(10,2) NOT NULL,
  status           ENUM('Draft','Pending','Paid','Overdue','Failed','Refunded','Partially Refunded') NOT NULL DEFAULT 'Pending',
  created_at       DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_saas_invoices_number (invoice_number),
  KEY idx_saas_invoices_org (organization_id, issue_date),
  CONSTRAINT fk_saas_invoices_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
  CONSTRAINT fk_saas_invoices_sub FOREIGN KEY (subscription_id) REFERENCES subscriptions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE saas_invoice_items (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_id      CHAR(36)      NOT NULL,
  description     VARCHAR(300)  NOT NULL,
  quantity        SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  unit_price_inr  DECIMAL(10,2) NOT NULL,
  total_inr       DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_saas_invoice_items_invoice (invoice_id),
  CONSTRAINT fk_saas_invoice_items_invoice FOREIGN KEY (invoice_id) REFERENCES saas_invoices (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE saas_transactions (
  id               CHAR(36)      NOT NULL,
  invoice_id       CHAR(36)      NOT NULL,
  organization_id  CHAR(36)      NOT NULL,
  amount_inr       DECIMAL(10,2) NOT NULL,
  payment_method   ENUM('Card','UPI','Net Banking','Bank Transfer','Cash','Other') NOT NULL DEFAULT 'Other',
  status           ENUM('Success','Failed','Refunded') NOT NULL DEFAULT 'Success',
  created_at       DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_saas_transactions_org (organization_id, created_at),
  KEY idx_saas_transactions_invoice (invoice_id),
  CONSTRAINT fk_saas_transactions_invoice FOREIGN KEY (invoice_id) REFERENCES saas_invoices (id) ON DELETE CASCADE,
  CONSTRAINT fk_saas_transactions_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE platform_audit_logs (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_id         CHAR(36)     NULL,
  actor_name       VARCHAR(120) NOT NULL,
  actor_role       VARCHAR(40)  NOT NULL,
  category         VARCHAR(40)  NOT NULL,
  event            VARCHAR(120) NOT NULL,
  details          VARCHAR(500) NOT NULL DEFAULT '',
  organization_id  CHAR(36)     NULL,
  client_name      VARCHAR(160) NULL,
  entity_type      VARCHAR(40)  NOT NULL DEFAULT '',
  entity_id        VARCHAR(64)  NOT NULL DEFAULT '',
  ip_address       VARCHAR(64)  NOT NULL DEFAULT '',
  created_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_platform_audit_time (created_at),
  KEY idx_platform_audit_org (organization_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE support_tickets (
  id                 CHAR(36)     NOT NULL,
  organization_id    CHAR(36)     NOT NULL,
  subject            VARCHAR(200) NOT NULL,
  category           VARCHAR(60)  NOT NULL DEFAULT 'General',
  priority           ENUM('Low','Medium','High','Urgent') NOT NULL DEFAULT 'Medium',
  status             ENUM('Open','In Progress','Resolved') NOT NULL DEFAULT 'Open',
  assigned_agent_id  CHAR(36)     NULL,
  created_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_support_tickets_status (status, created_at),
  KEY idx_support_tickets_org (organization_id),
  CONSTRAINT fk_support_tickets_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ticket_messages (
  id           CHAR(36)     NOT NULL,
  ticket_id    CHAR(36)     NOT NULL,
  sender_name  VARCHAR(120) NOT NULL,
  sender_type  ENUM('Client','Agent','System') NOT NULL,
  body         VARCHAR(4000) NOT NULL,
  created_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_ticket_messages_ticket (ticket_id, created_at),
  CONSTRAINT fk_ticket_messages_ticket FOREIGN KEY (ticket_id) REFERENCES support_tickets (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE platform_notifications (
  id          CHAR(36)     NOT NULL,
  type        ENUM('failed_payment','trial_expiry','new_registration','subscription_change','system_alert') NOT NULL,
  title       VARCHAR(160) NOT NULL,
  message     VARCHAR(400) NOT NULL DEFAULT '',
  is_read     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_platform_notifications_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE platform_settings (
  id        TINYINT UNSIGNED NOT NULL,
  settings  JSON NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE platform_integrations (
  id                VARCHAR(40)  NOT NULL,
  name              VARCHAR(120) NOT NULL,
  category          VARCHAR(60)  NOT NULL,
  description       VARCHAR(300) NOT NULL DEFAULT '',
  environment       VARCHAR(40)  NOT NULL DEFAULT 'Production',
  status            VARCHAR(40)  NOT NULL DEFAULT 'Not connected',
  last_synced_at    DATETIME(3)  NULL,
  webhook_endpoint  VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE onboarding_drafts (
  id          CHAR(36)    NOT NULL,
  created_by  CHAR(36)    NULL,
  step        TINYINT UNSIGNED NOT NULL DEFAULT 1,
  data        JSON        NOT NULL,
  saved_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contact details the console shows for each client administrator
ALTER TABLE users
  ADD COLUMN phone       VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN designation VARCHAR(80) NOT NULL DEFAULT '';
