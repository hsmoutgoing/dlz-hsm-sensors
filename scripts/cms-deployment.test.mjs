import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {
  alias: { "@": resolve("src"), "server-only": fileURLToPath(import.meta.resolve("server-only")) },
});
const { resolveSiteUrl } = await jiti.import("../src/lib/site.ts");
const { getCloudflareStackStatus } = await jiti.import("../src/lib/cms/cloudflare-edge.ts");
const { createR2PresignedPutUrl } = await jiti.import("../src/lib/cms/cloudflare-r2.ts");

test("production uses the public domain and normalizes historical aliases", (context) => {
  context.mock.property(process, "env", { NODE_ENV: "production" });
  assert.equal(resolveSiteUrl(), "https://www.hsmsensor.com");
  for (const host of ["hsm.caraicrm.com", "hsm-sensors.vercel.app", "hsmsensor.com"]) {
    process.env.NEXT_PUBLIC_SITE_URL = "https://" + host + "/";
    assert.equal(resolveSiteUrl(), "https://www.hsmsensor.com");
  }
  process.env.NEXT_PUBLIC_SITE_URL = "not an origin";
  assert.equal(resolveSiteUrl(), "https://www.hsmsensor.com");
  process.env.VERCEL_ENV = "preview";
  process.env.VERCEL_URL = "dedicated-preview.example.test";
  assert.equal(resolveSiteUrl(), "https://dedicated-preview.example.test");
  process.env.NEXT_PUBLIC_SITE_URL = "https://review.example.test/ignore-path";
  assert.equal(resolveSiteUrl(), "https://review.example.test");
});

test("production never uses local media and PDFs require a separate bucket", (context) => {
  context.mock.property(process, "env", { NODE_ENV: "production" });
  const pdf = { key: "cms/uploads/document/test.pdf", contentType: "application/pdf" };
  const image = { key: "cms/originals/image/test.png", contentType: "image/png" };
  assert.throws(() => createR2PresignedPutUrl(image), /媒体存储桶/);
  assert.throws(() => createR2PresignedPutUrl(pdf), /文档存储桶/);
  assert.equal(getCloudflareStackStatus("cloud-postgres", false).databaseReady, false);
  assert.equal(getCloudflareStackStatus("disabled", false).localMedia, false);

  Object.assign(process.env, {
    CLOUDFLARE_R2_ACCOUNT_ID: "test-account",
    CLOUDFLARE_R2_ACCESS_KEY_ID: "test-access",
    CLOUDFLARE_R2_SECRET_ACCESS_KEY: "test-only",
    CLOUDFLARE_R2_BUCKET: "test-media",
    CLOUDFLARE_R2_PUBLIC_URL: "https://media.example.test",
    CLOUDFLARE_R2_DOCUMENT_BUCKET: "test-media",
  });
  assert.equal(getCloudflareStackStatus("cloud-postgres", true).documentBucketConfigured, false);
  assert.throws(() => createR2PresignedPutUrl(pdf), /文档存储桶/);
  process.env.CLOUDFLARE_R2_DOCUMENT_BUCKET = "test-private-pdf";
  const target = createR2PresignedPutUrl(pdf);
  assert.equal(target.publicUrl, null);
  assert.equal(new URL(target.uploadUrl).pathname, "/test-private-pdf/" + pdf.key);
  assert.equal(createR2PresignedPutUrl(image).publicUrl, "https://media.example.test/" + image.key);
  assert.equal(getCloudflareStackStatus("cloud-postgres", true).documentBucketConfigured, true);
});
