-- Hospitalia core schema (MySQL 8+, utf8mb4, all timestamps stored in UTC)
-- Tenant hierarchy: organization -> venue -> resources

CREATE TABLE organizations (
  id            CHAR(36)     NOT NULL,
  name          VARCHAR(160) NOT NULL,
  slug          VARCHAR(80)  NOT NULL,
  status        ENUM('active','suspended') NOT NULL DEFAULT 'active',
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_organizations_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id                 CHAR(36)     NOT NULL,
  organization_id    CHAR(36)     NOT NULL,
  name               VARCHAR(120) NOT NULL,
  email              VARCHAR(190) NOT NULL,
  password_hash      VARCHAR(100) NULL,
  role               ENUM('Owner','Admin','Manager','Staff') NOT NULL DEFAULT 'Staff',
  status             ENUM('Active','Invited','Disabled') NOT NULL DEFAULT 'Invited',
  avatar_url         VARCHAR(500) NULL,
  preferences        JSON         NULL,
  invite_token_hash  CHAR(64)     NULL,
  invite_expires_at  DATETIME(3)  NULL,
  last_active_at     DATETIME(3)  NULL,
  created_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_org (organization_id),
  KEY idx_users_invite (invite_token_hash),
  CONSTRAINT fk_users_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE refresh_tokens (
  id          CHAR(36)    NOT NULL,
  user_id     CHAR(36)    NOT NULL,
  family_id   CHAR(36)    NOT NULL,
  token_hash  CHAR(64)    NOT NULL,
  expires_at  DATETIME(3) NOT NULL,
  revoked_at  DATETIME(3) NULL,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_refresh_token_hash (token_hash),
  KEY idx_refresh_user (user_id),
  KEY idx_refresh_family (family_id),
  CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE venues (
  id                  CHAR(36)      NOT NULL,
  organization_id     CHAR(36)      NOT NULL,
  slug                VARCHAR(80)   NOT NULL,
  name                VARCHAR(160)  NOT NULL,
  name_mr             VARCHAR(160)  NULL,
  tagline             VARCHAR(255)  NOT NULL DEFAULT '',
  tagline_mr          VARCHAR(255)  NULL,
  venue_type          VARCHAR(60)   NOT NULL,
  city                VARCHAR(80)   NOT NULL,
  location            VARCHAR(255)  NOT NULL DEFAULT '',
  location_mr         VARCHAR(255)  NULL,
  postcode            VARCHAR(20)   NOT NULL DEFAULT '',
  phone               VARCHAR(40)   NOT NULL DEFAULT '',
  phone_numbers       JSON          NULL,
  email               VARCHAR(190)  NOT NULL DEFAULT '',
  currency            ENUM('₹','£') NOT NULL DEFAULT '₹',
  timezone            VARCHAR(60)   NOT NULL DEFAULT 'Asia/Kolkata',
  hero_image          VARCHAR(500)  NOT NULL DEFAULT '',
  logo                VARCHAR(500)  NOT NULL DEFAULT '',
  status              ENUM('Active','Maintenance','Draft') NOT NULL DEFAULT 'Draft',
  rating              DECIMAL(2,1)  NOT NULL DEFAULT 0.0,
  review_count        INT UNSIGNED  NOT NULL DEFAULT 0,
  google_review_url   VARCHAR(500)  NOT NULL DEFAULT '',
  timings             JSON          NULL,
  wifi_ssid           VARCHAR(64)   NOT NULL DEFAULT '',
  wifi_password       VARCHAR(128)  NOT NULL DEFAULT '',
  wifi_security       ENUM('WPA2/WPA3','WPA2-Personal','Open') NOT NULL DEFAULT 'WPA2/WPA3',
  wifi_enabled        TINYINT(1)    NOT NULL DEFAULT 0,
  social_links        JSON          NULL,
  games_config        JSON          NULL,
  order_prefix        VARCHAR(8)    NOT NULL DEFAULT 'ORD',
  order_seq           INT UNSIGNED  NOT NULL DEFAULT 0,
  created_at          DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at          DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_venues_slug (slug),
  KEY idx_venues_org (organization_id),
  CONSTRAINT fk_venues_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_venues (
  user_id   CHAR(36) NOT NULL,
  venue_id  CHAR(36) NOT NULL,
  PRIMARY KEY (user_id, venue_id),
  KEY idx_user_venues_venue (venue_id),
  CONSTRAINT fk_user_venues_user  FOREIGN KEY (user_id)  REFERENCES users (id)  ON DELETE CASCADE,
  CONSTRAINT fk_user_venues_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE venue_loyalty_programs (
  venue_id                    CHAR(36)     NOT NULL,
  name                        VARCHAR(160) NOT NULL,
  name_mr                     VARCHAR(160) NULL,
  target_stamps               SMALLINT UNSIGNED NOT NULL DEFAULT 9,
  reward_text                 VARCHAR(255) NOT NULL DEFAULT '',
  reward_text_mr              VARCHAR(255) NULL,
  reward_description          VARCHAR(500) NOT NULL DEFAULT '',
  reward_description_mr       VARCHAR(500) NULL,
  expiry_days                 SMALLINT UNSIGNED NOT NULL DEFAULT 180,
  welcome_message             VARCHAR(255) NOT NULL DEFAULT '',
  welcome_message_mr          VARCHAR(255) NULL,
  apple_wallet_enabled        TINYINT(1)   NOT NULL DEFAULT 0,
  google_wallet_enabled       TINYINT(1)   NOT NULL DEFAULT 0,
  updated_at                  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (venue_id),
  CONSTRAINT fk_loyalty_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE menu_categories (
  id                   CHAR(36)     NOT NULL,
  venue_id             CHAR(36)     NOT NULL,
  name                 VARCHAR(120) NOT NULL,
  name_mr              VARCHAR(120) NULL,
  slug                 VARCHAR(120) NOT NULL,
  group_code           ENUM('HOT','FOOD','COLD') NOT NULL DEFAULT 'FOOD',
  sub_categories       JSON         NULL,
  sub_categories_mr    JSON         NULL,
  description          VARCHAR(500) NOT NULL DEFAULT '',
  description_mr       VARCHAR(500) NULL,
  sort_order           INT          NOT NULL DEFAULT 0,
  is_active            TINYINT(1)   NOT NULL DEFAULT 1,
  created_at           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_venue_slug (venue_id, slug),
  KEY idx_categories_venue_order (venue_id, sort_order),
  CONSTRAINT fk_categories_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE menu_items (
  id                      CHAR(36)      NOT NULL,
  venue_id                CHAR(36)      NOT NULL,
  category_id             CHAR(36)      NOT NULL,
  name                    VARCHAR(160)  NOT NULL,
  name_mr                 VARCHAR(160)  NULL,
  description             VARCHAR(1000) NOT NULL DEFAULT '',
  description_mr          VARCHAR(1000) NULL,
  sub_category            VARCHAR(120)  NULL,
  sub_category_mr         VARCHAR(120)  NULL,
  price                   DECIMAL(10,2) NOT NULL,
  vat_rate                DECIMAL(5,4)  NOT NULL DEFAULT 0.0000,
  image_url               VARCHAR(500)  NOT NULL DEFAULT '',
  dietary_tags            JSON          NULL,
  allergens               JSON          NULL,
  may_contain_allergens   JSON          NULL,
  spice_level             TINYINT UNSIGNED NULL,
  portion_size            VARCHAR(80)   NULL,
  is_available            TINYINT(1)    NOT NULL DEFAULT 1,
  views_count             INT UNSIGNED  NOT NULL DEFAULT 0,
  created_at              DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at              DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_items_venue_category (venue_id, category_id),
  KEY idx_items_venue_available (venue_id, is_available),
  CONSTRAINT fk_items_venue    FOREIGN KEY (venue_id)    REFERENCES venues (id) ON DELETE CASCADE,
  CONSTRAINT fk_items_category FOREIGN KEY (category_id) REFERENCES menu_categories (id) ON DELETE RESTRICT,
  CONSTRAINT chk_items_price CHECK (price >= 0),
  CONSTRAINT chk_items_spice CHECK (spice_level IS NULL OR spice_level BETWEEN 0 AND 3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE plaques (
  id               CHAR(36)     NOT NULL,
  venue_id         CHAR(36)     NOT NULL,
  code             VARCHAR(40)  NOT NULL,
  label            VARCHAR(160) NOT NULL,
  type             ENUM('Table','Counter','Room','Entrance','Bar') NOT NULL DEFAULT 'Table',
  style            ENUM('coffee','brass','obsidian','ceramic') NOT NULL DEFAULT 'coffee',
  table_number     VARCHAR(20)  NULL,
  is_active        TINYINT(1)   NOT NULL DEFAULT 1,
  total_scans      INT UNSIGNED NOT NULL DEFAULT 0,
  nfc_taps         INT UNSIGNED NOT NULL DEFAULT 0,
  qr_scans         INT UNSIGNED NOT NULL DEFAULT 0,
  last_scanned_at  DATETIME(3)  NULL,
  created_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_plaques_venue_code (venue_id, code),
  CONSTRAINT fk_plaques_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Raw engagement events that feed the analytics dashboard
CREATE TABLE venue_events (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  venue_id      CHAR(36)    NOT NULL,
  event_type    ENUM('scan_qr','scan_nfc','menu_view','review_click') NOT NULL,
  plaque_id     CHAR(36)    NULL,
  menu_item_id  CHAR(36)    NULL,
  visitor_id    VARCHAR(64) NULL,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_events_venue_type_time (venue_id, event_type, created_at),
  CONSTRAINT fk_events_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE guest_members (
  id                   CHAR(36)     NOT NULL,
  venue_id             CHAR(36)     NOT NULL,
  name                 VARCHAR(120) NOT NULL,
  email                VARCHAR(190) NOT NULL,
  phone                VARCHAR(40)  NULL,
  current_stamps       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  target_stamps        SMALLINT UNSIGNED NOT NULL DEFAULT 9,
  rewards_redeemed     INT UNSIGNED NOT NULL DEFAULT 0,
  status               ENUM('Active','Inactive','VIP') NOT NULL DEFAULT 'Active',
  apple_wallet_added   TINYINT(1)   NOT NULL DEFAULT 0,
  registered_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_visit_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_members_venue_email (venue_id, email),
  KEY idx_members_venue_registered (venue_id, registered_at),
  CONSTRAINT fk_members_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE loyalty_transactions (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  member_id   CHAR(36)    NOT NULL,
  venue_id    CHAR(36)    NOT NULL,
  type        ENUM('signup_stamp','stamp','reward') NOT NULL,
  user_id     CHAR(36)    NULL,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_loyalty_member (member_id, created_at),
  CONSTRAINT fk_loyalty_tx_member FOREIGN KEY (member_id) REFERENCES guest_members (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE feedback (
  id                     CHAR(36)     NOT NULL,
  venue_id               CHAR(36)     NOT NULL,
  message                VARCHAR(2000) NOT NULL,
  has_photo              TINYINT(1)   NOT NULL DEFAULT 0,
  photo_url              VARCHAR(500) NULL,
  sentiment              ENUM('positive','neutral','constructive') NOT NULL DEFAULT 'neutral',
  delay_hours            DECIMAL(4,1) NOT NULL DEFAULT 0,
  submitted_at           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  scheduled_delivery_at  DATETIME(3)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_feedback_venue_submitted (venue_id, submitted_at),
  CONSTRAINT fk_feedback_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE orders (
  id                    CHAR(36)      NOT NULL,
  venue_id              CHAR(36)      NOT NULL,
  order_number          VARCHAR(24)   NOT NULL,
  access_token_hash     CHAR(64)      NOT NULL,
  table_number          VARCHAR(20)   NOT NULL,
  status                ENUM('received','preparing','ready','served','cancelled') NOT NULL DEFAULT 'received',
  cooking_note          VARCHAR(500)  NOT NULL DEFAULT '',
  total_amount          DECIMAL(10,2) NOT NULL,
  estimated_minutes     SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  placed_at             DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at            DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_venue_number (venue_id, order_number),
  KEY idx_orders_venue_status_placed (venue_id, status, placed_at),
  CONSTRAINT fk_orders_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_items (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id      CHAR(36)      NOT NULL,
  menu_item_id  CHAR(36)      NULL,
  name          VARCHAR(160)  NOT NULL,
  name_mr       VARCHAR(160)  NULL,
  unit_price    DECIMAL(10,2) NOT NULL,
  quantity      SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_item  FOREIGN KEY (menu_item_id) REFERENCES menu_items (id) ON DELETE SET NULL,
  CONSTRAINT chk_order_items_qty CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE staff_calls (
  id             CHAR(36)    NOT NULL,
  venue_id       CHAR(36)    NOT NULL,
  table_number   VARCHAR(20) NOT NULL,
  reason         ENUM('general','water','bill','cutlery','clean') NOT NULL DEFAULT 'general',
  note           VARCHAR(300) NOT NULL DEFAULT '',
  status         ENUM('open','acknowledged','resolved') NOT NULL DEFAULT 'open',
  created_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  resolved_at    DATETIME(3) NULL,
  resolved_by    CHAR(36)    NULL,
  PRIMARY KEY (id),
  KEY idx_staff_calls_venue_status (venue_id, status, created_at),
  CONSTRAINT fk_staff_calls_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE venue_integrations (
  venue_id      CHAR(36)    NOT NULL,
  integration   VARCHAR(40) NOT NULL,
  connected     TINYINT(1)  NOT NULL DEFAULT 0,
  updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (venue_id, integration),
  CONSTRAINT fk_integrations_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  organization_id  CHAR(36)    NOT NULL,
  user_id          CHAR(36)    NULL,
  action           VARCHAR(80) NOT NULL,
  entity_type      VARCHAR(40) NOT NULL,
  entity_id        VARCHAR(64) NULL,
  metadata         JSON        NULL,
  ip_address       VARCHAR(64) NULL,
  created_at       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_audit_org_time (organization_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
