-- Migración 017: Dueños verificados de restaurantes (place_owners) y sincronización de columnas de planes/bóveda

CREATE TABLE IF NOT EXISTS app_private.place_owners (
    id VARCHAR(64) PRIMARY KEY,
    place_id VARCHAR(64) NOT NULL REFERENCES app_private.places(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL REFERENCES app_private.users(id) ON DELETE CASCADE,
    business_email VARCHAR(160),
    business_phone VARCHAR(40),
    verification_method VARCHAR(48) NOT NULL DEFAULT 'manual_review', -- 'domain_email' | 'municipal_patent' | 'phone_callback' | 'manual_review'
    evidence_notes TEXT,
    status VARCHAR(24) NOT NULL DEFAULT 'pending', -- 'pending' | 'verified' | 'revoked'
    verified_by VARCHAR(64),
    verified_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (place_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_place_owners_place_status ON app_private.place_owners (place_id, status);
CREATE INDEX IF NOT EXISTS idx_place_owners_user_status ON app_private.place_owners (user_id, status);

-- Sincronización idempotente de columnas en planes y bóveda
ALTER TABLE app_private.plans ADD COLUMN IF NOT EXISTS budget_crc INT DEFAULT 0;
ALTER TABLE app_private.plans ADD COLUMN IF NOT EXISTS revision INT NOT NULL DEFAULT 1;
ALTER TABLE app_private.plans ADD COLUMN IF NOT EXISTS selected_option_id VARCHAR(64);
ALTER TABLE app_private.plan_options ADD COLUMN IF NOT EXISTS option_order INT NOT NULL DEFAULT 1;
ALTER TABLE app_private.plan_options ADD COLUMN IF NOT EXISTS estimated_cost_crc INT DEFAULT 0;
ALTER TABLE app_private.plan_options ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'active';
ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS stop_order INT NOT NULL DEFAULT 1;
ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS event_id VARCHAR(64);
ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS start_time VARCHAR(32);
ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS end_time VARCHAR(32);
ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS confirmed_snapshot JSONB;
ALTER TABLE app_private.plan_stops ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS name VARCHAR(120);
ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS guest_token VARCHAR(128);
ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS email VARCHAR(160);
ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS phone VARCHAR(40);
ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS attendance_status VARCHAR(32) DEFAULT 'confirmed';
ALTER TABLE app_private.plan_guests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE app_private.plan_votes ADD COLUMN IF NOT EXISTS vote_type VARCHAR(32);
ALTER TABLE app_private.plan_votes ADD COLUMN IF NOT EXISTS option_id VARCHAR(64);
ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'pending';
ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS plan_revision INT DEFAULT 1;
ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS alternative_data JSONB;
ALTER TABLE app_private.plan_proposals ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE app_private.user_vaults ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
