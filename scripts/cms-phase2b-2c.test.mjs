import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = resolve(".");
const jiti = createJiti(import.meta.url, {
  alias: {
    "@": join(root, "src"),
    "server-only": fileURLToPath(import.meta.resolve("server-only")),
  },
});

const { extractTranslatableEntries, applyLocaleOverlay } = await jiti.import(
  "../src/lib/cms/locales.ts",
);
const { aiTranslateEntries, aiPolishCopy, aiGeneratePressDraft } =
  await jiti.import("../src/lib/cms/ai-assistant.ts");
const { listAvailableCatalogueSkus } = await jiti.import(
  "../src/lib/cms/pim-bridge.ts",
);
const {
  listCmsDocuments,
  getCmsDocument,
  createCmsDocument,
  executeCmsCommand,
  publishDueScheduledDocuments,
  upsertLocaleOverlay,
  getLocaleCoverageSummary,
} = await jiti.import("../src/lib/cms/store.ts");
const {
  getPublishedHomeData,
  getPublishedIndustryDirectory,
  getPublishedProductLine,
  getPublishedPartners,
  getPublishedCampaignData,
} = await jiti.import("../src/lib/cms/loader.ts");
const { getCmsDatabase } = await jiti.import("../src/lib/cms/database.ts");

test("MSM locale extractor skips URLs/hex/model codes and overlay preserves Blueprint fallback", () => {
  const blueprint = {
    id: "home-1",
    accent: "#0062ff",
    hero: {
      headline: "HELPING INDUSTRIES OUTRUN",
      subtitle: "Precision sensing with IP69K and RS485 telemetry",
      imageSrc: "/api/cms/media/abc",
      code: "RS485",
      rating: "IP69K",
    },
  };
  const entries = extractTranslatableEntries(blueprint);
  const paths = entries.map((e) => e.path);
  assert.ok(paths.includes("hero.headline"));
  assert.ok(paths.includes("hero.subtitle"));
  assert.ok(!paths.includes("id"));
  assert.ok(!paths.includes("accent"));
  assert.ok(!paths.includes("hero.imageSrc"));
  assert.ok(!paths.includes("hero.code"));
  assert.ok(!paths.includes("hero.rating"));

  const merged = applyLocaleOverlay(blueprint, {
    "hero.headline": "助力工业领跑未来",
  });
  assert.equal(merged.hero.headline, "助力工业领跑未来");
  assert.equal(merged.hero.subtitle, blueprint.hero.subtitle);
  assert.equal(merged.hero.imageSrc, "/api/cms/media/abc");
});

test("AI editorial & localization assistant works deterministically without external keys", async () => {
  const prevAiKey = process.env.CMS_AI_API_KEY;
  const prevAntKey = process.env.ANTHROPIC_API_KEY;
  const prevOpenAiKey = process.env.OPENAI_API_KEY;
  delete process.env.CMS_AI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
  const tr = await aiTranslateEntries({
    locale: "zh",
    entries: [
      { path: "hero.eyebrow", sourceText: "ENGINEERED TO OUTRUN" },
      { path: "hero.cta.label", sourceText: "Learn more" },
    ],
  });
  assert.equal(tr.translations["hero.eyebrow"], "精工致远 · 领跑工业");
  assert.equal(tr.translations["hero.cta.label"], "了解更多");

  const polished = await aiPolishCopy({
    text: "This is a very long marketing headline that exceeds the strict ABB Swiss industrial typography limit",
    maxChars: 40,
  });
  assert.ok(polished.polished.length <= 40);

  const press = await aiGeneratePressDraft({
    channel: "press_group",
    brief:
      "HSM Introduces Ultra-High-Temp Magnetic Level Switch\nRated up to 450C for petrochemical boilers\nDirect 4-20mA + HART diagnostics",
  });
  assert.equal(press.article.channel, "press_group");
  assert.match(press.article.slug, /^[a-z0-9-]+$/);
  assert.ok(press.article.highlights.length >= 2);
  } finally {
    if (prevAiKey !== undefined) process.env.CMS_AI_API_KEY = prevAiKey;
    if (prevAntKey !== undefined) process.env.ANTHROPIC_API_KEY = prevAntKey;
    if (prevOpenAiKey !== undefined) process.env.OPENAI_API_KEY = prevOpenAiKey;
  }
});

test("Phase 2B/2C end-to-end: 61 seeded docs, 66-SKU PIM bridge, new entities, 6-locale MSM publish & scheduled publish", async () => {
  const workDir = await mkdtemp(join(tmpdir(), "hsm-cms-2bc-"));
  const prevCmsUrl = process.env.CMS_DATABASE_URL;
  const prevCatUrl = process.env.CATALOGUE_DATABASE_URL;
  const prevCmsDir = process.env.HSM_CMS_LOCAL_DIR;

  delete process.env.CMS_DATABASE_URL;
  delete process.env.CATALOGUE_DATABASE_URL;
  process.env.HSM_CMS_LOCAL_DIR = join(workDir, "db");

  const editor = { id: "ed-2", label: "Editor", role: "editor" };
  const publisher = { id: "pub-2", label: "Publisher", role: "publisher" };

  try {
    // 1. Verify all 68 structured CMS documents seeded automatically
    const allDocs = await listCmsDocuments();
    assert.equal(allDocs.length, 68);
    const byType = (t) => allDocs.filter((d) => d.docType === t).length;
    assert.equal(byType("page_home"), 1);
    assert.equal(byType("page_campaign"), 1);
    assert.equal(byType("area"), 6);
    assert.equal(byType("industry"), 18);
    assert.equal(byType("product_line"), 5);
    assert.equal(byType("article"), 21);
    assert.equal(byType("partner"), 13);

    // 2. Verify 66-SKU PIM Bridge hydrates live HSM sensors onto GoFa product line
    const skus = await listAvailableCatalogueSkus("en");
    assert.equal(skus.length, 66);
    const gofa = await getPublishedProductLine("gofa", "en");
    assert.equal(gofa.linkedModels.length, 3);
    assert.equal(gofa.linkedModels[0].sku, "mps10-rod-displacement-transducer");
    assert.ok(gofa.linkedModels[0].specGroups.length > 0);

    // 3. Create & publish a new Industry + new Channel Partner
    const newInd = await createCmsDocument({
      docType: "industry",
      actor: editor,
      payload: {
        slug: "semiconductors",
        name: "Semiconductors",
        heroSubtitle: "Ultra-pure flow and pressure sensing for wafer fabs",
        heroImage:
          "https://media-d.global.abb/is/image/abbc/Data%20center%20Industries%20section:16x9-L",
        introHeading: "SUB-MICRON CLEANROOM PRECISION",
        introBody: "Zero-contamination instrumentation for fab utilities.",
        stats: [{ value: "99.999%", label: "Fab uptime target" }],
        solutionTabs: [
          {
            id: "cleanroom",
            label: "Cleanroom sensing",
            title: "Ultra-pure chemical flow control",
            body: "Corrosion-resistant PTFE and 316L sensors.",
            imageSrc:
              "https://media-d.global.abb/is/image/abbc/genix-1:16x9-L",
            ctaLabel: "Contact experts",
            ctaHref: "/new/contact",
          },
        ],
        linkedCatalogueSkus: ["hsm30-thermal-flow-switch-digital"],
      },
    });
    await executeCmsCommand({
      docKey: newInd.docKey,
      actor: publisher,
      command: { action: "publish", expectedHead: newInd.head, directFromDraft: true },
    });
    const dir = await getPublishedIndustryDirectory("en");
    assert.ok(dir.some((d) => d.slug === "semiconductors"));

    const newPartner = await createCmsDocument({
      docType: "partner",
      actor: editor,
      payload: {
        id: "cp-sz-demo",
        name: "Shenzhen HSM Precision Controls Co Ltd",
        country: "China",
        city: "Shenzhen",
        addressLines: ["Nanshan High-Tech Park", "Shenzhen", "China"],
        products: ["Measurement and Analytics"],
        channelTypes: ["Authorized Distributor"],
        productLine: "Industrial Sensors & Flow",
        expertise: "Authorized Distributor",
        valueProvider: true,
      },
    });
    await executeCmsCommand({
      docKey: newPartner.docKey,
      actor: publisher,
      command: {
        action: "publish",
        expectedHead: newPartner.head,
        directFromDraft: true,
      },
    });
    const partners = await getPublishedPartners();
    assert.ok(partners.some((p) => p.id === "cp-sz-demo"));

    // 4. 6-Locale MSM overlay draft isolation & live publish
    await upsertLocaleOverlay({
      docKey: "page:home",
      locale: "zh",
      translatedFields: {
        "hero.headline": "中文草稿不应泄漏至线上",
      },
      status: "draft",
      actor: editor,
    });
    const zhBefore = await getPublishedHomeData("zh");
    assert.notEqual(zhBefore.hero.headline, "中文草稿不应泄漏至线上");

    await upsertLocaleOverlay({
      docKey: "page:home",
      locale: "zh",
      translatedFields: {
        "hero.headline": "助力工业更精益、更清洁地领跑未来",
      },
      status: "published",
      actor: publisher,
    });
    const zhAfter = await getPublishedHomeData("zh");
    assert.equal(zhAfter.hero.headline, "助力工业更精益、更清洁地领跑未来");
    // English Blueprint remains untouched
    const enAfter = await getPublishedHomeData("en");
    assert.notEqual(enAfter.hero.headline, "助力工业更精益、更清洁地领跑未来");

    const cov = await getLocaleCoverageSummary();
    assert.equal(cov["page:home"].zh, "published");

    // 5. Scheduled publishing promotion
    const camp = await getCmsDocument("page:campaign:engineered-to-outrun");
    const campDraftPayload = structuredClone(camp.published.payload);
    campDraftPayload.headline = "SCHEDULED CAMPAIGN LAUNCH";
    const campSaved = await executeCmsCommand({
      docKey: camp.docKey,
      actor: editor,
      command: {
        action: "save",
        expectedHead: camp.head,
        payload: campDraftPayload,
      },
    });
    await executeCmsCommand({
      docKey: camp.docKey,
      actor: publisher,
      command: {
        action: "schedule",
        expectedHead: campSaved.document.head,
        scheduledAt: new Date(Date.now() - 5000).toISOString(),
      },
    });
    const cronRes = await publishDueScheduledDocuments(publisher);
    assert.ok(cronRes.publishedDocKeys.includes("page:campaign:engineered-to-outrun"));

    const liveCamp = await getPublishedCampaignData("en");
    assert.equal(liveCamp.headline, "SCHEDULED CAMPAIGN LAUNCH");
  } finally {
    const db = await getCmsDatabase();
    if (db) await db.close();
    if (prevCmsUrl === undefined) delete process.env.CMS_DATABASE_URL;
    else process.env.CMS_DATABASE_URL = prevCmsUrl;
    if (prevCatUrl === undefined) delete process.env.CATALOGUE_DATABASE_URL;
    else process.env.CATALOGUE_DATABASE_URL = prevCatUrl;
    if (prevCmsDir === undefined) delete process.env.HSM_CMS_LOCAL_DIR;
    else process.env.HSM_CMS_LOCAL_DIR = prevCmsDir;
    await rm(workDir, { recursive: true, force: true });
  }
});
