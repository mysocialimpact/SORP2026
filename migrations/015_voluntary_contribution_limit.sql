BEGIN;
CREATE TABLE IF NOT EXISTS research_console.voluntary_rate_limit (
    stage text NOT NULL CHECK (stage IN ('checkout','status')),
    visitor_key text NOT NULL CHECK (length(visitor_key)=43),
    slot bigint NOT NULL,
    hits integer NOT NULL CHECK (hits > 0),
    PRIMARY KEY (stage, visitor_key, slot)
);
CREATE INDEX IF NOT EXISTS voluntary_rate_limit_slot ON research_console.voluntary_rate_limit (slot);
GRANT SELECT, INSERT, UPDATE, DELETE ON research_console.voluntary_rate_limit TO sorp_console_runtime;
COMMIT;
