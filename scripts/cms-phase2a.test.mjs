import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import sharp from "sharp";

const root = resolve(".");
const jiti = createJiti(import.meta.url, {
  alias: {
    "@": join(root, "src"),
    "server-only": fileURLToPath(import.meta.resolve("server-only")),
  },
});

const { validateCmsPayload } = await jiti.import("../src/lib/cms/schemas.ts");
const { diffCmsPayloads } = await jiti.import("../src/lib/cms/diff.ts");
const {
  computeFocalCropRegion,
  renderSmartCropWebp,
  buildAssetDeliveryUrls,
  getOrCreateRendition,
} = await jiti.import("../src/lib/cms/media.ts");
const { createR2PresignedPutUrl, putR2Object, getR2Object } = await jiti.import(
  "../src/lib/cms/cloudflare-r2.ts",
);
const {
  listCmsDocuments,
  getCmsDocument,
  executeCmsCommand,
  createCmsArticle,
  createCmsAssetRecord,
  updateCmsAsset,
} = await jiti.import("../src/lib/cms/store.ts");
const { getPublishedHomeData, getPublishedPressReleases } = await jiti.import(
  "../src/lib/cms/loader.ts",
);
const { getCmsDatabase } = await jiti.import("../src/lib/cms/database.ts");

test("Zod schemas validate CMS payloads and block unsafe URLs / bad hex colors", () => {
  const okTheme = validateCmsPayload("chrome_theme", {
    brandName: "HSM Global",
    logoSrc: "/brand/logo.png",
    accent: "#0062ff",
    accentHover: "#004ecc",
    accentSoft: "#eaf2ff",
    gradientStart: "#00b8e6",
    gradientEnd: "#0062ff",
    heroDarkBg: "#0a0e14",
  });
  assert.equal(okTheme.ok, true);

  const badHex = validateCmsPayload("chrome_theme", {
    brandName: "HSM Global",
    logoSrc: "/brand/logo.png",
    accent: "not-a-hex",
    accentHover: "#004ecc",
    accentSoft: "#eaf2ff",
    gradientStart: "#00b8e6",
    gradientEnd: "#0062ff",
    heroDarkBg: "#0a0e14",
  });
  assert.equal(badHex.ok, false);

  const xssUrl = validateCmsPayload("chrome_theme", {
    brandName: "HSM Global",
    logoSrc: "javascript:alert(1)",
    accent: "#0062ff",
    accentHover: "#004ecc",
    accentSoft: "#eaf2ff",
    gradientStart: "#00b8e6",
    gradientEnd: "#0062ff",
    heroDarkBg: "#0a0e14",
  });
  assert.equal(xssUrl.ok, false);
});

test("diffCmsPayloads reports changed paths accurately and omits unchanged fields", () => {
  const before = { hero: { headline: "Old", eyebrow: "Same" }, tags: ["a", "b"] };
  const after = { hero: { headline: "New", eyebrow: "Same" }, tags: ["a", "b", "c"] };
  const diffs = diffCmsPayloads(before, after);
  assert.deepEqual(
    diffs.map((d) => [d.path, d.change, d.before, d.after]),
    [
      ["hero.headline", "modified", "Old", "New"],
      ["tags[2]", "added", "—", "c"],
    ],
  );
  assert.deepEqual(diffCmsPayloads(before, structuredClone(before)), []);
});

test("focal-point crop solver and sharp WebP smart-crop produce exact target dimensions", async () => {
  // Wide 2000x1000 source cropped to 3:4 portrait anchored at far-right (0.9, 0.5)
  const region = computeFocalCropRegion(2000, 1000, 900, 1200, 0.9, 0.5);
  assert.equal(region.width, 750);
  assert.equal(region.height, 1000);
  assert.equal(region.left, 1250); // clamped to 2000 - 750
  assert.equal(region.top, 0);

  const samplePng = await sharp({
    create: {
      width: 800,
      height: 600,
      channels: 3,
      background: { r: 0, g: 98, b: 255 },
    },
  })
    .png()
    .toBuffer();

  const crop16x9 = await renderSmartCropWebp(samplePng, "16x9-L", 0.25, 0.75);
  const meta16 = await sharp(crop16x9).metadata();
  assert.equal(meta16.format, "webp");
  assert.equal(meta16.width, 1600);
  assert.equal(meta16.height, 900);

  const crop3x4 = await renderSmartCropWebp(samplePng, "3x4-L", 0.8, 0.2);
  const meta34 = await sharp(crop3x4).metadata();
  assert.equal(meta34.format, "webp");
  assert.equal(meta34.width, 900);
  assert.equal(meta34.height, 1200);
});

test("Cloudflare R2 S3v4 presigned PUT URL & Edge Image Transform URL builder follow Cloudflare spec", () => {
  const prev = {
    acc: process.env.CLOUDFLARE_R2_ACCOUNT_ID,
    bucket: process.env.CLOUDFLARE_R2_BUCKET,
    key: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
    sec: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
    pub: process.env.CLOUDFLARE_R2_PUBLIC_URL,
    img: process.env.CLOUDFLARE_IMAGE_TRANSFORMS_ENABLED,
  };
  try {
    process.env.CLOUDFLARE_R2_ACCOUNT_ID = "0123456789abcdef0123456789abcdef";
    process.env.CLOUDFLARE_R2_BUCKET = "hsm-cms-media";
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID = "TEST_ACCESS_KEY";
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY = "TEST_SECRET_KEY";
    process.env.CLOUDFLARE_R2_PUBLIC_URL = "https://media.caraicrm.com";
    process.env.CLOUDFLARE_IMAGE_TRANSFORMS_ENABLED = "true";

    const signed = createR2PresignedPutUrl({
      key: "cms/originals/video/hero.mp4",
      contentType: "video/mp4",
      expiresInSeconds: 600,
    });
    assert.equal(signed.provider, "cloudflare-r2");
    assert.equal(signed.method, "PUT");
    assert.equal(
      signed.publicUrl,
      "https://media.caraicrm.com/cms/originals/video/hero.mp4",
    );
    const parsed = new URL(signed.uploadUrl);
    assert.equal(
      parsed.host,
      "0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com",
    );
    assert.equal(parsed.pathname, "/hsm-cms-media/cms/originals/video/hero.mp4");
    assert.equal(parsed.searchParams.get("X-Amz-Algorithm"), "AWS4-HMAC-SHA256");
    assert.match(
      parsed.searchParams.get("X-Amz-Credential") || "",
      /^TEST_ACCESS_KEY\/\d{8}\/auto\/s3\/aws4_request$/,
    );
    assert.equal(
      parsed.searchParams.get("X-Amz-SignedHeaders"),
      "content-type;host",
    );
    assert.match(parsed.searchParams.get("X-Amz-Signature") || "", /^[0-9a-f]{64}$/);

    const urls = buildAssetDeliveryUrls({
      id: "11111111-1111-4111-8111-111111111111",
      kind: "image",
      focalX: 0.25,
      focalY: 0.75,
      publicUrl: "https://media.caraicrm.com/cms/originals/image/test.png",
    });
    assert.equal(
      urls["16x9-L"],
      "https://media.caraicrm.com/cdn-cgi/image/width=1600,height=900,fit=cover,gravity=(x=0.25,y=0.75),format=auto/https://media.caraicrm.com/cms/originals/image/test.png",
    );
  } finally {
    for (const [k, v] of [
      ["CLOUDFLARE_R2_ACCOUNT_ID", prev.acc],
      ["CLOUDFLARE_R2_BUCKET", prev.bucket],
      ["CLOUDFLARE_R2_ACCESS_KEY_ID", prev.key],
      ["CLOUDFLARE_R2_SECRET_ACCESS_KEY", prev.sec],
      ["CLOUDFLARE_R2_PUBLIC_URL", prev.pub],
      ["CLOUDFLARE_IMAGE_TRANSFORMS_ENABLED", prev.img],
    ]) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("cms_p0 full lifecycle: seed, CAS lock, RBAC submit/reject/publish/rollback, auto-feed & R2 local mirror", async () => {
  const workDir = await mkdtemp(join(tmpdir(), "hsm-cms-test-"));
  const prevDbUrl = process.env.CMS_DATABASE_URL;
  const prevCatUrl = process.env.CATALOGUE_DATABASE_URL;
  const prevCmsDir = process.env.HSM_CMS_LOCAL_DIR;
  const prevR2Dir = process.env.HSM_CMS_R2_LOCAL_DIR;

  delete process.env.CMS_DATABASE_URL;
  delete process.env.CATALOGUE_DATABASE_URL;
  process.env.HSM_CMS_LOCAL_DIR = join(workDir, "db");
  process.env.HSM_CMS_R2_LOCAL_DIR = join(workDir, "r2");

  const editor = { id: "ed-1", label: "Test Editor", role: "editor" };
  const publisher = { id: "pub-1", label: "Test Publisher", role: "publisher" };

  try {
    const docs = await listCmsDocuments();
    assert.ok(docs.some((d) => d.docKey === "page:home"));
    assert.ok(docs.some((d) => d.docKey === "chrome:theme"));
    assert.ok(docs.some((d) => d.docKey === "chrome:header"));
    assert.ok(docs.some((d) => d.docKey === "chrome:footer"));

    const home0 = await getCmsDocument("page:home");
    assert.ok(home0?.published);
    const seedRevId = home0.published.id;
    const origHeadline = home0.published.payload.hero.headline;

    // 1. Editor saves a draft
    const draftPayload = structuredClone(home0.published.payload);
    draftPayload.hero.headline = "ENGINEERED FOR PRECISION SENSING";
    draftPayload.news.feedMode = "auto";
    const saved = await executeCmsCommand({
      docKey: "page:home",
      actor: editor,
      command: {
        action: "save",
        expectedHead: home0.head,
        payload: draftPayload,
        note: "Headline update",
      },
    });
    assert.ok(saved.document.draft);

    // 2. Stale CAS head must fail with 409
    await assert.rejects(
      () =>
        executeCmsCommand({
          docKey: "page:home",
          actor: editor,
          command: {
            action: "save",
            expectedHead: home0.head,
            payload: draftPayload,
          },
        }),
      (err) => err.status === 409,
    );

    // 3. Editor submits for review; locked from further edits while pending review
    const submitted = await executeCmsCommand({
      docKey: "page:home",
      actor: editor,
      command: { action: "submit", expectedHead: saved.document.head },
    });
    assert.ok(submitted.document.submitted);

    await assert.rejects(
      () =>
        executeCmsCommand({
          docKey: "page:home",
          actor: editor,
          command: {
            action: "publish",
            expectedHead: submitted.document.head,
            expectedSubmission: submitted.document.submitted.id,
          },
        }),
      (err) => err.status === 403,
    );

    // 4. Publisher rejects with reason -> moves back to draft
    const rejected = await executeCmsCommand({
      docKey: "page:home",
      actor: publisher,
      command: {
        action: "reject",
        expectedHead: submitted.document.head,
        expectedSubmission: submitted.document.submitted.id,
        reason: "Keep headline concise",
      },
    });
    assert.ok(rejected.document.draft);
    assert.equal(rejected.document.submitted, undefined);

    // 5. Resubmit and publish
    const resubmitted = await executeCmsCommand({
      docKey: "page:home",
      actor: editor,
      command: { action: "submit", expectedHead: rejected.document.head },
    });
    const published = await executeCmsCommand({
      docKey: "page:home",
      actor: publisher,
      command: {
        action: "publish",
        expectedHead: resubmitted.document.head,
        expectedSubmission: resubmitted.document.submitted.id,
      },
    });
    assert.equal(
      published.document.published.payload.hero.headline,
      "ENGINEERED FOR PRECISION SENSING",
    );

    // 6. Create & publish a brand-new Press Release -> appears in Media Hub & Home auto-feed
    const createdArticle = await createCmsArticle({
      actor: editor,
      payload: {
        channel: "press_group",
        slug: "hsm-cloudflare-cms-launch",
        categoryLabel: "GROUP PRESS RELEASE",
        title: "HSM launches Cloudflare-backed enterprise CMS",
        dateLabel: "2026-12-05",
        dateIso: "2026-12-05",
        location: "Shanghai, China",
        excerpt: "Instant R2 smart-crop publishing goes live.",
        imageSrc:
          "https://media-d.global.abb/is/image/abbc/AdobeStock_487014222:16x9-L",
        imageAlt: "HSM CMS Launch",
        highlights: ["Zero-egress R2 storage", "Focal-point WebP crops"],
        paragraphs: ["Full press release content."],
        downloads: [{ label: "Fact Sheet (PDF)", size: "310 KB" }],
        featuredOnHome: true,
        featuredRank: 1,
      },
    });
    await executeCmsCommand({
      docKey: createdArticle.docKey,
      actor: publisher,
      command: {
        action: "publish",
        expectedHead: createdArticle.head,
        directFromDraft: true,
      },
    });

    const livePress = await getPublishedPressReleases();
    assert.equal(livePress[0].slug, "hsm-cloudflare-cms-launch");

    const liveHome = await getPublishedHomeData();
    assert.equal(liveHome.hero.headline, "ENGINEERED FOR PRECISION SENSING");
    assert.equal(liveHome.news.items[0].id, "hsm-cloudflare-cms-launch");

    // 7. Rollback Home to original seed revision
    const rolledBack = await executeCmsCommand({
      docKey: "page:home",
      actor: publisher,
      command: {
        action: "rollback",
        expectedHead: published.document.head,
        revisionId: seedRevId,
      },
    });
    assert.equal(rolledBack.document.published.payload.hero.headline, origHeadline);

    // 8. Local R2 Mirror + Smart-Crop Rendition Cache + Focal Update
    const pngBuf = await sharp({
      create: {
        width: 640,
        height: 480,
        channels: 3,
        background: { r: 0, g: 184, b: 230 },
      },
    })
      .png()
      .toBuffer();
    const objKey = "cms/originals/image/test-sensor.png";
    const stored = await putR2Object(objKey, pngBuf, "image/png");
    assert.equal(stored.provider, "local-r2");

    const fetchedRange = await getR2Object(objKey, "bytes=0-15");
    assert.equal(fetchedRange.status, 206);
    assert.equal(fetchedRange.body.length, 16);

    const asset = await createCmsAssetRecord({
      kind: "image",
      filename: "test-sensor.png",
      contentType: "image/png",
      bytes: pngBuf.length,
      width: 640,
      height: 480,
      focalX: 0.3,
      focalY: 0.4,
      storageProvider: stored.provider,
      objectKey: objKey,
      publicUrl: stored.publicUrl,
      actor: publisher,
    });
    const updatedAsset = await updateCmsAsset({
      id: asset.id,
      focalX: 0.7,
      focalY: 0.2,
      actor: publisher,
    });
    assert.equal(updatedAsset.focalX, 0.7);
    assert.match(updatedAsset.urls["3x4-L"], /preset=3x4-L&fx=0\.7&fy=0\.2/);

    const rendition = await getOrCreateRendition({
      assetId: asset.id,
      objectKey: objKey,
      preset: "3x4-L",
      focalX: 0.7,
      focalY: 0.2,
    });
    assert.ok(rendition && rendition.length > 0);
    const meta = await sharp(rendition).metadata();
    assert.equal(meta.width, 900);
    assert.equal(meta.height, 1200);
  } finally {
    const db = await getCmsDatabase();
    if (db) await db.close();
    if (prevDbUrl === undefined) delete process.env.CMS_DATABASE_URL;
    else process.env.CMS_DATABASE_URL = prevDbUrl;
    if (prevCatUrl === undefined) delete process.env.CATALOGUE_DATABASE_URL;
    else process.env.CATALOGUE_DATABASE_URL = prevCatUrl;
    if (prevCmsDir === undefined) delete process.env.HSM_CMS_LOCAL_DIR;
    else process.env.HSM_CMS_LOCAL_DIR = prevCmsDir;
    if (prevR2Dir === undefined) delete process.env.HSM_CMS_R2_LOCAL_DIR;
    else process.env.HSM_CMS_R2_LOCAL_DIR = prevR2Dir;
    await rm(workDir, { recursive: true, force: true });
  }
});
