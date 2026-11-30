-- Additive initialization. Never remove user records to resolve duplicates.
CREATE SEQUENCE IF NOT EXISTS repair_request_code_seq START WITH 10000;
SELECT setval('repair_request_code_seq', GREATEST(
    (SELECT last_value FROM repair_request_code_seq),
    COALESCE((SELECT MAX(substring(request_code from '[0-9]+$')::bigint) FROM repair_requests), 10000)
));
CREATE UNIQUE INDEX IF NOT EXISTS uq_device_open_request ON repair_requests(device_id)
    WHERE status IN ('PENDING','QUOTED','IN_PROGRESS','COMPLETED');
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_normalized ON users(lower(trim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_devices_serial_normalized ON customer_devices(upper(trim(serial_number)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_brands_name_normalized ON brands(lower(trim(name)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_name_normalized ON device_categories(lower(trim(name)));
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at ON revoked_tokens(expires_at);
