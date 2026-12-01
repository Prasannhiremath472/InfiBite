-- India-only platform: INR currency, GST billing per table.

-- The demo data used to include a UK venue (GBP, Manchester). Remove it and keep only INR venues.
DELETE FROM venues WHERE slug = 'the-oak-and-ember';

UPDATE venues SET currency = '₹', timezone = 'Asia/Kolkata' WHERE currency <> '₹';

ALTER TABLE venues
  MODIFY currency ENUM('₹') NOT NULL DEFAULT '₹',
  ADD COLUMN gstin        VARCHAR(15)  NOT NULL DEFAULT '' AFTER postcode,
  ADD COLUMN fssai_number VARCHAR(14)  NOT NULL DEFAULT '' AFTER gstin,
  ADD COLUMN bill_seq     INT UNSIGNED NOT NULL DEFAULT 0 AFTER order_seq;

-- Tax rate captured when the item was ordered (menu prices are GST-inclusive)
ALTER TABLE order_items
  ADD COLUMN gst_rate DECIMAL(5,4) NOT NULL DEFAULT 0.0000 AFTER unit_price;

UPDATE order_items oi JOIN menu_items mi ON mi.id = oi.menu_item_id SET oi.gst_rate = mi.vat_rate;

CREATE TABLE bills (
  id                 CHAR(36)      NOT NULL,
  venue_id           CHAR(36)      NOT NULL,
  bill_number        VARCHAR(30)   NOT NULL,
  table_number       VARCHAR(20)   NOT NULL,
  status             ENUM('pending','paid','void') NOT NULL DEFAULT 'pending',
  subtotal           DECIMAL(10,2) NOT NULL,
  discount           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  taxable_value      DECIMAL(10,2) NOT NULL,
  cgst               DECIMAL(10,2) NOT NULL,
  sgst               DECIMAL(10,2) NOT NULL,
  round_off          DECIMAL(5,2)  NOT NULL DEFAULT 0.00,
  total              DECIMAL(10,2) NOT NULL,
  payment_method     ENUM('cash','upi','card','other') NULL,
  payment_reference  VARCHAR(60)   NULL,
  notes              VARCHAR(300)  NOT NULL DEFAULT '',
  created_by         CHAR(36)      NULL,
  paid_by            CHAR(36)      NULL,
  created_at         DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  paid_at            DATETIME(3)   NULL,
  voided_at          DATETIME(3)   NULL,
  -- At most one pending bill per table (NULL for paid/void rows, and NULLs never collide in a unique key)
  pending_key        TINYINT GENERATED ALWAYS AS (IF(status = 'pending', 1, NULL)) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bills_venue_number (venue_id, bill_number),
  UNIQUE KEY uq_bills_one_pending_per_table (venue_id, table_number, pending_key),
  KEY idx_bills_venue_status_created (venue_id, status, created_at),
  KEY idx_bills_venue_table (venue_id, table_number),
  CONSTRAINT fk_bills_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE,
  CONSTRAINT chk_bills_amounts CHECK (subtotal >= 0 AND discount >= 0 AND total >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE bill_items (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  bill_id     CHAR(36)      NOT NULL,
  name        VARCHAR(160)  NOT NULL,
  name_mr     VARCHAR(160)  NULL,
  unit_price  DECIMAL(10,2) NOT NULL,
  gst_rate    DECIMAL(5,4)  NOT NULL DEFAULT 0.0000,
  quantity    SMALLINT UNSIGNED NOT NULL,
  line_total  DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_bill_items_bill (bill_id),
  CONSTRAINT fk_bill_items_bill FOREIGN KEY (bill_id) REFERENCES bills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- An order belongs to at most one bill; a NULL bill_id means the order is still open on its table
ALTER TABLE orders
  ADD COLUMN bill_id CHAR(36) NULL AFTER status,
  ADD KEY idx_orders_venue_table_open (venue_id, table_number, bill_id),
  ADD KEY idx_orders_bill (bill_id),
  ADD CONSTRAINT fk_orders_bill FOREIGN KEY (bill_id) REFERENCES bills (id) ON DELETE SET NULL;
