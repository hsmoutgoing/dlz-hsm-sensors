-- Catalogue P0 database setup (run only against the intended catalogue database).
-- Local development applies this same schema automatically to .catalogue-p0/.
-- Use a single development process per data directory; give parallel test or dev
-- instances separate HSM_CATALOGUE_LOCAL_DIR paths. Use PostgreSQL for shared access.
-- Before applying in production, as the database owner, create a dedicated login:
--   CREATE ROLE hsm_catalogue_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
-- Set its password securely (for example, with psql's \password hsm_catalogue_app).
-- If the database revokes CONNECT from PUBLIC, also grant this role CONNECT to it.
-- Apply this file as a migration owner separate from the app login. Configure the
-- server-only CATALOGUE_DATABASE_URL with the app login, using an SSL URL in production
-- (e.g. ?sslmode=require). Supabase transaction pooler URLs use
-- hsm_catalogue_app.<project-ref> as the user; the app disables prepared statements.
-- Do not add catalogue_p0 to Supabase's exposed schemas or grant app-role membership
-- to PostgREST roles. Do not use the database owner, service role or anon credentials
-- in the app. The app imports the bundled product library on first use; it never
-- applies schema migrations via CATALOGUE_DATABASE_URL. Back up before migrations.

BEGIN;

CREATE SCHEMA IF NOT EXISTS catalogue_p0;

CREATE TABLE IF NOT EXISTS catalogue_p0.products (
    sku text PRIMARY KEY,
    model text NOT NULL,
    editable boolean NOT NULL DEFAULT false,
    head uuid NOT NULL,
    published_id uuid,
    draft_id uuid,
    submitted_id uuid,
    CHECK (draft_id IS NULL OR submitted_id IS NULL)
);

-- A nullable category identifies legacy rows until the bundled catalogue import
-- backfills them. Do not infer visibility from a revision after that backfill.
ALTER TABLE catalogue_p0.products ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE catalogue_p0.products ADD COLUMN IF NOT EXISTS listed boolean NOT NULL DEFAULT false;
ALTER TABLE catalogue_p0.products ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS products_model_key ON catalogue_p0.products (lower(model));
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_constraint
        WHERE conrelid = 'catalogue_p0.products'::regclass AND conname = 'products_listing_state') THEN
        ALTER TABLE catalogue_p0.products ADD CONSTRAINT products_listing_state CHECK (
            NOT listed OR (NOT archived AND published_id IS NOT NULL));
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS catalogue_p0.assets (
    sku text NOT NULL REFERENCES catalogue_p0.products (sku),
    id uuid NOT NULL UNIQUE,
    content_type text NOT NULL CHECK (content_type = 'image/webp'),
    bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 2097152),
    PRIMARY KEY (sku, id)
);

CREATE TABLE IF NOT EXISTS catalogue_p0.revisions (
    sku text NOT NULL REFERENCES catalogue_p0.products (sku),
    id uuid NOT NULL UNIQUE,
    content jsonb NOT NULL CHECK (jsonb_typeof(content) = 'object'),
    asset_id uuid,
    actor jsonb NOT NULL CHECK (jsonb_typeof(actor) = 'object'),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (sku, id),
    FOREIGN KEY (sku, asset_id) REFERENCES catalogue_p0.assets (sku, id)
);

-- Legacy P0 combined its upgrade marker with a ban on unpublished drafts.
-- Keep the composite foreign keys; allow an incomplete, image-less draft.
ALTER TABLE catalogue_p0.products DROP CONSTRAINT IF EXISTS products_revision_pointers;
ALTER TABLE catalogue_p0.revisions DROP CONSTRAINT IF EXISTS revisions_check;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_constraint
        WHERE conrelid = 'catalogue_p0.products'::regclass AND conname = 'products_sku_published_id_fkey') THEN
        ALTER TABLE catalogue_p0.products
            ADD FOREIGN KEY (sku, published_id) REFERENCES catalogue_p0.revisions (sku, id),
            ADD FOREIGN KEY (sku, draft_id) REFERENCES catalogue_p0.revisions (sku, id),
            ADD FOREIGN KEY (sku, submitted_id) REFERENCES catalogue_p0.revisions (sku, id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_constraint
        WHERE conrelid = 'catalogue_p0.revisions'::regclass AND conname = 'revisions_image_reference') THEN
        ALTER TABLE catalogue_p0.revisions ADD CONSTRAINT revisions_image_reference CHECK (
            content->>'image' IS NOT NULL AND (
                asset_id IS NOT NULL AND content->>'image' = '/catalogue-image/' || asset_id::text
                OR asset_id IS NULL AND (content->>'image' = '' OR content->>'image' LIKE '/images/products/%')));
    END IF;
END $$;

-- Original source documents are never served by the public image route.
CREATE TABLE IF NOT EXISTS catalogue_p0.sources (
    id uuid PRIMARY KEY,
    sku text NOT NULL,
    revision_id uuid NOT NULL,
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 180),
    content_type text NOT NULL CHECK (content_type IN ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
    bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 2097152),
    FOREIGN KEY (sku, revision_id) REFERENCES catalogue_p0.revisions (sku, id)
);
CREATE INDEX IF NOT EXISTS sources_sku ON catalogue_p0.sources (sku);

CREATE TABLE IF NOT EXISTS catalogue_p0.events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku text NOT NULL REFERENCES catalogue_p0.products (sku),
    action text NOT NULL CHECK (action IN ('seed','save','submit','publish','reject','rollback','upload')),
    revision_id uuid,
    asset_id uuid,
    actor jsonb NOT NULL CHECK (jsonb_typeof(actor) = 'object'),
    reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (sku, revision_id) REFERENCES catalogue_p0.revisions (sku, id),
    FOREIGN KEY (sku, asset_id) REFERENCES catalogue_p0.assets (sku, id),
    CHECK ((action = 'upload') = (asset_id IS NOT NULL) AND (action = 'upload') = (revision_id IS NULL)),
    CHECK ((action = 'reject') = (reason IS NOT NULL)),
    CHECK (reason IS NULL OR char_length(reason) BETWEEN 1 AND 500)
);

ALTER TABLE catalogue_p0.events DROP CONSTRAINT IF EXISTS events_action_check;
ALTER TABLE catalogue_p0.events DROP CONSTRAINT IF EXISTS events_check;
-- Replace the allowlist and revision rule together so existing libraries can record draft removals.
ALTER TABLE catalogue_p0.events
    DROP CONSTRAINT IF EXISTS events_allowed_action,
    DROP CONSTRAINT IF EXISTS events_expected_reference,
    ADD CONSTRAINT events_allowed_action CHECK (action IN
        ('seed','create','save','discard-draft','submit','publish','reject','rollback','upload','list','unlist','archive','restore')),
    ADD CONSTRAINT events_expected_reference CHECK (
        (action = 'upload') = (asset_id IS NOT NULL) AND
        (action IN ('seed','create','save','discard-draft','submit','publish','reject','rollback')) = (revision_id IS NOT NULL));

CREATE TABLE IF NOT EXISTS catalogue_p0.assistant_connection (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    version uuid NOT NULL,
    base_url text NOT NULL,
    model text NOT NULL,
    encrypted_key text NOT NULL
);

-- Existing encrypted Claude settings keep their existing key and version.
ALTER TABLE catalogue_p0.assistant_connection ADD COLUMN IF NOT EXISTS protocol text
    NOT NULL DEFAULT 'anthropic-messages' CHECK (protocol IN ('anthropic-messages', 'openai-responses', 'openai-chat'));

CREATE INDEX IF NOT EXISTS events_sku_order ON catalogue_p0.events (sku, id DESC);
CREATE INDEX IF NOT EXISTS events_publication ON catalogue_p0.events (sku, revision_id, id DESC)
    WHERE action IN ('seed','publish','rollback');

REVOKE ALL ON SCHEMA catalogue_p0 FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA catalogue_p0 FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA catalogue_p0 FROM PUBLIC;

DO $$ DECLARE restricted_role text; BEGIN
    FOREACH restricted_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role', 'hsm_catalogue_app'] LOOP
        IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = restricted_role) THEN
            EXECUTE format('REVOKE ALL ON SCHEMA catalogue_p0 FROM %I', restricted_role);
            EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA catalogue_p0 FROM %I', restricted_role);
            EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA catalogue_p0 FROM %I', restricted_role);
        END IF;
    END LOOP;
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'hsm_catalogue_app') THEN
        GRANT USAGE ON SCHEMA catalogue_p0 TO hsm_catalogue_app;
        GRANT SELECT, INSERT ON catalogue_p0.products, catalogue_p0.assets,
            catalogue_p0.revisions, catalogue_p0.events TO hsm_catalogue_app;
        GRANT UPDATE (head, published_id, draft_id, submitted_id, category, editable, listed, archived)
            ON catalogue_p0.products TO hsm_catalogue_app;
        GRANT SELECT, INSERT ON catalogue_p0.sources TO hsm_catalogue_app;
        GRANT SELECT, INSERT ON catalogue_p0.assistant_connection TO hsm_catalogue_app;
        GRANT UPDATE (version, base_url, model, encrypted_key, protocol) ON catalogue_p0.assistant_connection TO hsm_catalogue_app;
        GRANT USAGE ON SEQUENCE catalogue_p0.events_id_seq TO hsm_catalogue_app;
    END IF;
END $$;

COMMIT;
