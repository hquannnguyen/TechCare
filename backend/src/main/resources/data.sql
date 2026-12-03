-- Additive initialization. Never remove user records to resolve duplicates.
-- Legacy timestamp columns contain Vietnamese local wall time. Only convert once.
DO 'DECLARE col record;
BEGIN
    FOR col IN SELECT table_name, column_name FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name IN (''brands'', ''device_categories'', ''users'', ''customer_devices'',
                             ''repair_requests'', ''repair_status_logs'', ''repair_attachments'')
          AND column_name IN (''created_at'', ''updated_at'', ''completed_at'')
          AND data_type = ''timestamp without time zone''
    LOOP
        EXECUTE format(''ALTER TABLE %I ALTER COLUMN %I TYPE timestamptz USING %I AT TIME ZONE %L'',
                       col.table_name, col.column_name, col.column_name, ''Asia/Ho_Chi_Minh'');
    END LOOP;
END';
CREATE SEQUENCE IF NOT EXISTS repair_request_code_seq START WITH 1;
-- Preserve previously issued numbers, including gaps, across restarts.
SELECT setval('repair_request_code_seq', high.suffix, true)
FROM (SELECT MAX(substring(request_code from '[0-9]+$')::bigint) AS suffix FROM repair_requests) high,
     repair_request_code_seq seq
WHERE high.suffix > seq.last_value OR (high.suffix = seq.last_value AND NOT seq.is_called);
-- Repair only identifiable fixtures from the original five-row seeder.
UPDATE repair_requests r
SET request_code = 'REQ-' || to_char(r.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMM') || '-' ||
    (SELECT CASE WHEN length(num) < 4 THEN lpad(num, 4, '0') ELSE num END
     FROM (SELECT nextval('repair_request_code_seq')::text AS num WHERE r.id IS NOT NULL) allocated)
FROM customer_devices d
WHERE d.id = r.device_id AND (r.request_code, d.serial_number) IN (
    ('REQ-202609-0001','SN-DELL-9320042'), ('REQ-202610-0001','SN-CN-2900-7721'),
    ('REQ-202611-0001','SN-IP15PM-2026001'), ('REQ-202611-0002','SN-SS-S24U-8812'),
    ('REQ-202611-0003','SN-DELL-9320042'))
  AND split_part(r.request_code, '-', 2) <> to_char(r.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYYMM');
CREATE UNIQUE INDEX IF NOT EXISTS uq_device_open_request ON repair_requests(device_id)
    WHERE status IN ('PENDING','QUOTED','IN_PROGRESS','COMPLETED');
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_normalized ON users(lower(trim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_devices_serial_normalized ON customer_devices(upper(trim(serial_number)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_brands_name_normalized ON brands(lower(trim(name)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_name_normalized ON device_categories(lower(trim(name)));
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at ON revoked_tokens(expires_at);
