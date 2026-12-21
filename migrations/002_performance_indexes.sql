CREATE INDEX IF NOT EXISTS products_public_category_price_idx ON products(category_id,price_cents,id) WHERE status='published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS orders_buyer_recent_idx ON orders(buyer_id,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS reviews_product_recent_idx ON reviews(product_id,created_at DESC);
CREATE INDEX IF NOT EXISTS products_public_newest_idx ON products(created_at DESC,id DESC) WHERE status='published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS products_public_price_idx ON products(price_cents,id) WHERE status='published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS vendors_status_idx ON vendors(status);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
