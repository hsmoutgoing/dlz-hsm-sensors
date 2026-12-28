import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

if (process.argv[2] !== '--apply' || !process.env.CATALOGUE_DATABASE_URL?.trim()) {
  console.error('请配置目标 CATALOGUE_DATABASE_URL 并使用 --apply 执行目录调整。');
  process.exitCode = 1;
} else {
  const loader = createJiti(import.meta.url, { alias: { 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
  const { openCatalogueRollout } = await loader.import('../src/lib/catalogue/database.ts');
  let database;
  try {
    database = await openCatalogueRollout();
    const counts = await database.query(
      `SELECT count(*) AS total, count(*) FILTER (WHERE listed) AS listed,
              count(*) FILTER (WHERE category = 'vibration' AND draft_id IS NOT NULL) AS vibration_drafts
       FROM catalogue_p0.products`,
    );
    console.table(counts);
  } catch {
    console.error('目录调整或结果查询失败，请核对连接、权限和已有型号。');
    process.exitCode = 1;
  } finally {
    await database?.close();
  }
}
