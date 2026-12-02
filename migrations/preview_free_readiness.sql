-- Protected isolated preview DB only. Never point at production or the legacy product store.
DO $$ BEGIN
  IF current_database() <> 'sorp_flagship_pr94' THEN RAISE EXCEPTION 'preview database only'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS sorp_auth.pilot_free_readiness (
 user_id text PRIMARY KEY REFERENCES sorp_auth."user"(id) ON DELETE CASCADE,
 data jsonb NOT NULL,
 revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
