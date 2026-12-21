import 'server-only';

/**
 * Inquiry persistence.
 *
 * In-memory storage is explicitly limited to local development and tests.
 * A production deployment must have durable storage before accepting a request.
 *
 * Supabase is called through its PostgREST endpoint with `fetch` rather
 * than the client library: one table, three operations, no dependency.
 */

export interface InquiryRecord {
  readonly id: string;
  readonly createdAt: string;
  readonly name: string;
  readonly company: string;
  readonly email: string;
  readonly country: string;
  readonly phone: string;
  readonly intent: string;
  readonly model: string;
  readonly category: string;
  readonly quantity: string;
  readonly message: string;
  /** Best-effort, from proxy headers. Stored for spam triage only. */
  readonly sourceIp: string;
  readonly userAgent: string;
  readonly status: InquiryStatus;
}

export type InquiryStatus = "new" | "replied" | "quoted" | "closed" | "spam";

export interface InquiryStore {
  readonly name: string;
  /** False for an already persisted retry of the same submission. */
  create(record: InquiryRecord): Promise<boolean>;
  list(limit: number): Promise<readonly InquiryRecord[]>;
  setStatus(id: string, status: InquiryStatus): Promise<void>;
}

const TABLE = "inquiries";
const submissionFields = ["name", "company", "email", "country", "phone", "intent", "model", "category", "quantity", "message"] as const;

// Timestamps, network metadata and the admin's status may change between attempts.
function confirmRetry(existing: InquiryRecord, requested: InquiryRecord): false {
  if (existing.id !== requested.id || submissionFields.some(key => existing[key] !== requested[key])) {
    throw new Error("Cannot confirm matching submission");
  }
  return false;
}

function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

/**
 * Supabase / PostgREST implementation. Uses the service-role key, so this
 * module must only ever run on the server — importing it from a client
 * component would leak the key into the bundle.
 */
class SupabaseStore implements InquiryStore {
  readonly name = "supabase";
  private readonly url: string;
  private readonly key: string;

  constructor(url: string, key: string) {
    this.url = url;
    this.key = key;
  }

  private headers(): HeadersInit {
    return {
      apikey: this.key,
      Authorization: `Bearer ${this.key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    };
  }

  async create(record: InquiryRecord): Promise<boolean> {
    const body = {
      id: record.id,
      created_at: record.createdAt,
      name: record.name,
      company: record.company,
      email: record.email,
      country: record.country,
      phone: record.phone,
      intent: record.intent,
      model: record.model,
      category: record.category,
      quantity: record.quantity,
      message: record.message,
      source_ip: record.sourceIp,
      user_agent: record.userAgent,
      status: record.status,
    };

    // The existing UUID primary key makes concurrent retries atomic across workers.
    const res = await fetch(`${this.url}/rest/v1/${TABLE}?select=id`, {
      method: "POST",
      headers: { ...this.headers(), Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Supabase insert failed (${res.status})`);
    const inserted = await res.json();
    if (Array.isArray(inserted) && inserted.length === 0) {
      // An ignored insert alone cannot confirm what was stored under this ID.
      const params = new URLSearchParams({ id: `eq.${record.id}`, select: ["id", ...submissionFields].join(",") });
      const lookup = await fetch(`${this.url}/rest/v1/${TABLE}?${params}`, {
        headers: this.headers(), cache: "no-store", signal: AbortSignal.timeout(10_000),
      });
      if (!lookup.ok) throw new Error("Retry lookup failed");
      const rows = await lookup.json();
      if (!Array.isArray(rows) || rows.length !== 1) throw new Error("Cannot confirm retry");
      return confirmRetry(fromRow(rows[0]), record);
    }
    if (!Array.isArray(inserted) || inserted.length !== 1 || inserted[0]?.id !== record.id) throw new Error("Unexpected insert response");
    return true;
  }

  async list(limit: number): Promise<readonly InquiryRecord[]> {
    const params = new URLSearchParams({
      select: "*",
      order: "created_at.desc",
      limit: String(Math.min(Math.max(limit, 1), 500)),
    });

    const res = await fetch(`${this.url}/rest/v1/${TABLE}?${params}`, {
      headers: this.headers(),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`Supabase select failed (${res.status})`);
    }

    const rows = (await res.json()) as Record<string, unknown>[];
    return rows.map(fromRow);
  }

  async setStatus(id: string, status: InquiryStatus): Promise<void> {
    const params = new URLSearchParams({ id: `eq.${id}` });
    const res = await fetch(`${this.url}/rest/v1/${TABLE}?${params}`, {
      method: "PATCH",
      headers: this.headers(),
      body: JSON.stringify({ status }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`Supabase update failed (${res.status})`);
    }
  }
}

function fromRow(row: Record<string, unknown>): InquiryRecord {
  const str = (key: string): string => (typeof row[key] === "string" ? (row[key] as string) : "");
  return {
    id: str("id"),
    createdAt: str("created_at"),
    name: str("name"),
    company: str("company"),
    email: str("email"),
    country: str("country"),
    phone: str("phone"),
    intent: str("intent"),
    model: str("model"),
    category: str("category"),
    quantity: str("quantity"),
    message: str("message"),
    sourceIp: str("source_ip"),
    userAgent: str("user_agent"),
    status: (str("status") || "new") as InquiryStatus,
  };
}

/**
 * Development fallback: an in-memory ring buffer. Deliberately not a file —
 * a serverless deployment has no persistent disk, and writing submissions
 * to one would be a data-handling decision nobody asked for. This exists so
 * local demos work without Supabase credentials.
 */
class MemoryStore implements InquiryStore {
  readonly name = "memory";
  private readonly records: InquiryRecord[] = [];

  async create(record: InquiryRecord): Promise<boolean> {
    const existing = this.records.find(row => row.id === record.id);
    if (existing) return confirmRetry(existing, record);
    this.records.unshift(record);
    if (this.records.length > 200) this.records.length = 200;
    return true;
  }

  async list(limit: number): Promise<readonly InquiryRecord[]> {
    return this.records.slice(0, limit);
  }

  async setStatus(id: string, status: InquiryStatus): Promise<void> {
    const index = this.records.findIndex((r) => r.id === id);
    if (index >= 0) this.records[index] = { ...this.records[index], status };
  }
}

const unavailable = async (): Promise<never> => { throw new Error("Inquiry storage not configured"); };
const unavailableStore: InquiryStore = { name: "unavailable", create: unavailable, list: unavailable, setStatus: unavailable };
const local = globalThis as typeof globalThis & { __localInquiryStore?: MemoryStore };

export function getInquiryStore(): InquiryStore {
  const config = supabaseConfig();
  if (config) return new SupabaseStore(config.url, config.key);
  if (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") {
    return local.__localInquiryStore ??= new MemoryStore();
  }
  return unavailableStore;
}
