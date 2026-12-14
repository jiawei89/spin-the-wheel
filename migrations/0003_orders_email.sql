-- Guest checkout: the order records the email the provider charged, so a
-- signed-in Google account can later claim (restore) the entitlement by
-- matching that email server-side.
ALTER TABLE orders ADD COLUMN email TEXT;
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders (email);
