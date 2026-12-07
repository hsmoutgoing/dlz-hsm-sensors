-- CMS P0 database setup (isolated cms_p0 schema alongside catalogue_p0).
-- Local development applies this same schema automatically to .cms-p0/.
-- In production PostgreSQL (Supabase / Neon), run this migration as DB owner
-- while the application connects via CMS_DATABASE_URL or CATALOGUE_DATABASE_URL
-- using the least-privilege hsm_catalogue_app role.

BEGIN;

CREATE SCHEMA IF NOT EXISTS cms_p0;

CREATE TABLE IF NOT EXISTS cms_p0.documents (
    doc_key text PRIMARY KEY,
    doc_type text NOT NULL CHECK (doc_type IN (
        'chrome_header',
        'chrome_footer',
        'chrome_theme',
        'page_home',
        'page_campaign',
        'article',
        'industry',
        'area',
        'product_line',
        'partner'
    )),
    slug text NOT NULL,
    title text NOT NULL DEFAULT '',
    head uuid NOT NULL,
    published_id uuid,
    draft_id uuid,
    submitted_id uuid,
    listed boolean NOT NULL DEFAULT true,
    archived boolean NOT NULL DEFAULT false,
    featured_rank integer,
    scheduled_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (draft_id IS NULL OR submitted_id IS NULL),
    CHECK (NOT archived OR NOT listed)
);

CREATE INDEX IF NOT EXISTS cms_documents_type_slug
    ON cms_p0.documents (doc_type, slug);
CREATE INDEX IF NOT EXISTS cms_documents_type_published
    ON cms_p0.documents (doc_type, listed, archived)
    WHERE published_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS cms_p0.revisions (
    doc_key text NOT NULL REFERENCES cms_p0.documents (doc_key),
    id uuid NOT NULL UNIQUE,
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
    actor jsonb NOT NULL CHECK (jsonb_typeof(actor) = 'object'),
    note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (doc_key, id)
);

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_constraint
        WHERE conrelid = 'cms_p0.documents'::regclass AND conname = 'documents_doc_key_published_id_fkey') THEN
        ALTER TABLE cms_p0.documents
            ADD CONSTRAINT documents_doc_key_published_id_fkey
                FOREIGN KEY (doc_key, published_id) REFERENCES cms_p0.revisions (doc_key, id),
            ADD CONSTRAINT documents_doc_key_draft_id_fkey
                FOREIGN KEY (doc_key, draft_id) REFERENCES cms_p0.revisions (doc_key, id),
            ADD CONSTRAINT documents_doc_key_submitted_id_fkey
                FOREIGN KEY (doc_key, submitted_id) REFERENCES cms_p0.revisions (doc_key, id);
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS cms_p0.assets (
    id uuid PRIMARY KEY,
    kind text NOT NULL CHECK (kind IN ('image', 'video', 'document')),
    filename text NOT NULL CHECK (char_length(filename) BETWEEN 1 AND 220),
    content_type text NOT NULL,
    bytes integer NOT NULL CHECK (bytes >= 0),
    width integer,
    height integer,
    focal_x real NOT NULL DEFAULT 0.5 CHECK (focal_x >= 0 AND focal_x <= 1),
    focal_y real NOT NULL DEFAULT 0.5 CHECK (focal_y >= 0 AND focal_y <= 1),
    alt_default text NOT NULL DEFAULT '',
    storage_provider text NOT NULL CHECK (storage_provider IN ('cloudflare-r2', 'local-r2')),
    object_key text NOT NULL UNIQUE,
    public_url text,
    visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('private', 'public')),
    actor jsonb NOT NULL CHECK (jsonb_typeof(actor) = 'object'),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cms_assets_kind_created
    ON cms_p0.assets (kind, created_at DESC);

CREATE TABLE IF NOT EXISTS cms_p0.events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    doc_key text REFERENCES cms_p0.documents (doc_key),
    asset_id uuid REFERENCES cms_p0.assets (id),
    action text NOT NULL CHECK (action IN (
        'seed', 'create', 'save', 'discard-draft', 'submit',
        'publish', 'reject', 'rollback', 'list', 'unlist',
        'archive', 'restore', 'upload', 'asset-update', 'cf-purge'
    )),
    revision_id uuid,
    actor jsonb NOT NULL CHECK (jsonb_typeof(actor) = 'object'),
    reason text,
    meta jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (reason IS NULL OR char_length(reason) BETWEEN 1 AND 500)
);

CREATE INDEX IF NOT EXISTS cms_events_doc_order
    ON cms_p0.events (doc_key, id DESC);

-- Phase 2C-ready sparse locale override table (Blueprint -> Live Copy MSM pattern)
CREATE TABLE IF NOT EXISTS cms_p0.locale_overlays (
    doc_key text NOT NULL REFERENCES cms_p0.documents (doc_key),
    locale text NOT NULL CHECK (locale IN ('zh', 'de', 'es', 'fr', 'ja')),
    base_revision_id uuid,
    translated_fields jsonb NOT NULL CHECK (jsonb_typeof(translated_fields) = 'object'),
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('machine_draft', 'draft', 'published')),
    actor jsonb NOT NULL CHECK (jsonb_typeof(actor) = 'object'),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (doc_key, locale)
);

REVOKE ALL ON SCHEMA cms_p0 FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA cms_p0 FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA cms_p0 FROM PUBLIC;

DO $$ DECLARE restricted_role text; BEGIN
    FOREACH restricted_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role', 'hsm_catalogue_app'] LOOP
        IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = restricted_role) THEN
            EXECUTE format('REVOKE ALL ON SCHEMA cms_p0 FROM %I', restricted_role);
            EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA cms_p0 FROM %I', restricted_role);
            EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA cms_p0 FROM %I', restricted_role);
        END IF;
    END LOOP;
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'hsm_catalogue_app') THEN
        GRANT USAGE ON SCHEMA cms_p0 TO hsm_catalogue_app;
        GRANT SELECT, INSERT ON cms_p0.documents, cms_p0.revisions, cms_p0.assets,
            cms_p0.events, cms_p0.locale_overlays TO hsm_catalogue_app;
        GRANT UPDATE (title, head, published_id, draft_id, submitted_id, listed, archived, featured_rank, scheduled_at, updated_at)
            ON cms_p0.documents TO hsm_catalogue_app;
        GRANT UPDATE (focal_x, focal_y, alt_default, visibility, public_url, width, height, bytes, updated_at)
            ON cms_p0.assets TO hsm_catalogue_app;
        GRANT UPDATE (base_revision_id, translated_fields, status, actor, updated_at)
            ON cms_p0.locale_overlays TO hsm_catalogue_app;
        GRANT USAGE ON SEQUENCE cms_p0.events_id_seq TO hsm_catalogue_app;
    END IF;
END $$;

COMMIT;
