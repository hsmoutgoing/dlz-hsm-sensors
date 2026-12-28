import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const mode = process.argv[2];
function showReport(report, applied) {
  const conflict = report.changes.some(item => item.action === '冲突');
  console.log(applied ? '执行后' : '只读预检', '目录总数', report.total, '在售', report.listed);
  console.table(report.changes.map(item => ({
    型号: item.model, SKU: item.sku, 原状态: item.before, 操作: item.action,
    [applied ? '执行后' : '预计状态']: item.after, 复核与恢复: item.recovery,
  })));
  if (conflict) {
    console.error('发现冲突，整批停止，请按清单核实。');
    process.exitCode = 1;
  }
}

if (process.argv.length !== 3 || !['--check', '--apply'].includes(mode) || !process.env.CATALOGUE_DATABASE_URL?.trim()) {
  console.error('请配置目标 CATALOGUE_DATABASE_URL，使用 --check 只读预检或 --apply 执行目录调整。');
  process.exitCode = 1;
} else {
  const loader = createJiti(import.meta.url, { alias: { 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
  const { runCatalogueRollout } = await loader.import('../src/lib/catalogue/database.ts');
  const { RangeConflict } = await loader.import('../src/lib/catalogue/rollout.ts');
  try {
    showReport(await runCatalogueRollout(mode === '--apply'), mode === '--apply');
  } catch (error) {
    if (error instanceof RangeConflict) showReport(error.report, false);
    else console.error('目录操作失败，请核对连接、权限和目标库状态，再运行 --check。');
    process.exitCode = 1;
  }
}
