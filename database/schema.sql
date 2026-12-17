-- =============================================================================
-- Đề 16: Hệ thống Quản lý Bảo hành và Sửa chữa Thiết bị Điện tử
-- PostgreSQL 16 Schema (Chuẩn hóa 3NF - 6 bảng)
-- =============================================================================

CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    full_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    phone           VARCHAR(20)  NOT NULL,
    address         TEXT,
    role            VARCHAR(20)  NOT NULL DEFAULT 'CUSTOMER'
                    CHECK (role IN ('CUSTOMER', 'TECHNICIAN')),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS brands (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL UNIQUE,
    description     TEXT,
    version         BIGINT         NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS device_categories (
    id                      BIGSERIAL PRIMARY KEY,
    name                    VARCHAR(100) NOT NULL UNIQUE,
    description             TEXT,
    default_warranty_months INT          NOT NULL DEFAULT 12 CHECK (default_warranty_months >= 0),
    warranty_policy_note    TEXT,
    version                 BIGINT       NOT NULL DEFAULT 0,
    created_at              TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customer_devices (
    id                  BIGSERIAL PRIMARY KEY,
    customer_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    brand_id            BIGINT       NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
    category_id         BIGINT       NOT NULL REFERENCES device_categories(id) ON DELETE RESTRICT,
    device_name         VARCHAR(150) NOT NULL,
    model               VARCHAR(100) NOT NULL,
    serial_number       VARCHAR(100) NOT NULL UNIQUE,
    purchase_date       DATE         NOT NULL,
    warranty_end_date   DATE         NOT NULL,
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_warranty_dates CHECK (warranty_end_date >= purchase_date)
);

CREATE TABLE IF NOT EXISTS repair_requests (
    id                  BIGSERIAL PRIMARY KEY,
    request_code        VARCHAR(30)  NOT NULL UNIQUE,
    customer_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    device_id           BIGINT       NOT NULL REFERENCES customer_devices(id) ON DELETE RESTRICT,
    technician_id       BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    issue_description   TEXT         NOT NULL,
    severity            VARCHAR(20)  NOT NULL DEFAULT 'MEDIUM'
                        CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    inspection_result   TEXT,
    root_cause          TEXT,
    warranty_status     VARCHAR(20)  CHECK (warranty_status IN ('IN_WARRANTY', 'OUT_OF_WARRANTY')),
    estimated_cost      NUMERIC(12, 2) CHECK (estimated_cost >= 0),
    labor_cost          NUMERIC(12, 2) CHECK (labor_cost >= 0),
    cost_version        BIGINT NOT NULL DEFAULT 0,
    extra_decision      VARCHAR(30) CHECK (extra_decision IN ('ACCEPTED','REJECTED')),
    quote_status        VARCHAR(20)  NOT NULL DEFAULT 'NOT_QUOTED'
                        CHECK (quote_status IN ('NOT_QUOTED', 'PENDING_APPROVAL', 'ACCEPTED', 'REJECTED')),
    status              VARCHAR(30)  NOT NULL DEFAULT 'PENDING'
                        CHECK (status IN ('PENDING', 'QUOTED', 'IN_PROGRESS', 'COMPLETED', 'DELIVERED', 'CANCELLED')),
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at        TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS repair_status_logs (
    id                  BIGSERIAL PRIMARY KEY,
    request_id          BIGINT       NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
    updated_by          BIGINT       NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status              VARCHAR(30)  NOT NULL,
    note                TEXT,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes phục vụ Tra cứu đa điều kiện & Thống kê
CREATE TABLE IF NOT EXISTS repair_attachments (
    id BIGSERIAL PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
    original_name VARCHAR(200) NOT NULL,
    storage_key VARCHAR(36) NOT NULL UNIQUE,
    content_type VARCHAR(30) NOT NULL,
    size_bytes BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_attachments_request_id ON repair_attachments(request_id);

CREATE INDEX IF NOT EXISTS idx_devices_customer_id ON customer_devices(customer_id);
CREATE INDEX IF NOT EXISTS idx_devices_category_id ON customer_devices(category_id);
CREATE TABLE IF NOT EXISTS repair_parts (
    id BIGSERIAL PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 9999),
    unit_price NUMERIC(10,0) NOT NULL CHECK (unit_price >= 0)
);
CREATE INDEX IF NOT EXISTS idx_parts_request ON repair_parts(request_id);

CREATE INDEX IF NOT EXISTS idx_requests_status     ON repair_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON repair_requests(created_at);
CREATE INDEX IF NOT EXISTS idx_logs_request_id     ON repair_status_logs(request_id);

-- Thu hồi JWT bền vững qua lần khởi động lại; chỉ lưu SHA-256 của token.
CREATE TABLE IF NOT EXISTS revoked_tokens (
    token_hash VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at ON revoked_tokens(expires_at);

-- Ràng buộc chống trùng khi nhiều request chạy đồng thời.
CREATE SEQUENCE IF NOT EXISTS repair_request_code_seq START WITH 1;
CREATE UNIQUE INDEX IF NOT EXISTS uq_device_open_request ON repair_requests(device_id)
    WHERE status IN ('PENDING','QUOTED','IN_PROGRESS','COMPLETED');
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_normalized ON users(lower(trim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_devices_serial_normalized ON customer_devices(upper(trim(serial_number)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_brands_name_normalized ON brands(lower(trim(name)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_name_normalized ON device_categories(lower(trim(name)));

-- Thông báo In-App theo vòng đời phiếu sửa chữa
CREATE TABLE IF NOT EXISTS notifications (
    id           BIGSERIAL PRIMARY KEY,
    recipient_id BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_id   BIGINT      REFERENCES repair_requests(id) ON DELETE CASCADE,
    type         VARCHAR(40) NOT NULL
                 CHECK (type IN ('NEW_REQUEST','QUOTE_SENT','QUOTE_ACCEPTED','QUOTE_REJECTED','REPAIR_COMPLETED','DEVICE_DELIVERED')),
    title        VARCHAR(160) NOT NULL,
    message      TEXT         NOT NULL,
    is_read      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created ON notifications(recipient_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread ON notifications(recipient_id) WHERE is_read = FALSE;
