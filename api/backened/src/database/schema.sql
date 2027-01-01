
CREATE TABLE IF NOT EXISTS sessions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    token_hash CHAR(64) NOT NULL UNIQUE,

    discord_user_id VARCHAR(20) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    revoked_at TIMESTAMPTZ,

    last_used_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT valid_expiration
        CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_sessions_user
ON sessions (discord_user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expiration
ON sessions (expires_at);

CREATE INDEX IF NOT EXISTS idx_sessions_active
ON sessions (token_hash)
WHERE revoked_at IS NULL;
