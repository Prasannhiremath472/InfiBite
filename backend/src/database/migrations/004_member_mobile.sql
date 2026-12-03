-- Loyalty members sign up with their mobile number (India); email becomes optional.
ALTER TABLE guest_members MODIFY email VARCHAR(190) NULL;

UPDATE guest_members SET email = NULL WHERE email = '';
UPDATE guest_members SET phone = NULL WHERE phone = '';

ALTER TABLE guest_members ADD UNIQUE KEY uq_members_venue_phone (venue_id, phone);
