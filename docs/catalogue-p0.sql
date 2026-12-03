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
-- in the app. The app populates any unseeded Level products on first use; it never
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
    FOREIGN KEY (sku, asset_id) REFERENCES catalogue_p0.assets (sku, id),
    CHECK (content->>'image' IS NOT NULL AND (
        asset_id IS NOT NULL AND content->>'image' = '/catalogue-image/' || asset_id::text
        OR asset_id IS NULL AND content->>'image' LIKE '/images/products/%'))
);

-- Composite foreign keys prevent one SKU from pointing at another SKU's data.
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_constraint
        WHERE conrelid = 'catalogue_p0.products'::regclass AND conname = 'products_revision_pointers') THEN
        ALTER TABLE catalogue_p0.products
            ADD CONSTRAINT products_revision_pointers CHECK (
                published_id IS NOT NULL OR (draft_id IS NULL AND submitted_id IS NULL)),
            ADD FOREIGN KEY (sku, published_id) REFERENCES catalogue_p0.revisions (sku, id),
            ADD FOREIGN KEY (sku, draft_id) REFERENCES catalogue_p0.revisions (sku, id),
            ADD FOREIGN KEY (sku, submitted_id) REFERENCES catalogue_p0.revisions (sku, id);
    END IF;
END $$;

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
        GRANT UPDATE (head, published_id, draft_id, submitted_id)
            ON catalogue_p0.products TO hsm_catalogue_app;
        GRANT USAGE ON SEQUENCE catalogue_p0.events_id_seq TO hsm_catalogue_app;
    END IF;
END $$;

COMMIT;
