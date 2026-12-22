import Link from "next/link";
import { resolveNewFreshLocale } from "@/lib/cms/loader";
import { searchPublished } from "@/lib/new-fresh/public-search";
import { NewFreshShell } from "../components/page-shell";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";

export default async function SearchPage({ searchParams }: {
  searchParams: Promise<{ q?: string; lang?: string; kind?: string }>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const locale = await resolveNewFreshLocale(typeof params.lang === "string" ? params.lang : undefined);
  const zh = locale === "zh";
  const title = zh ? "站内搜索" : "Site search";
  const all = await searchPublished(query, locale).catch(() => null);
  const kinds = { model: zh ? "型号" : "Models", series: zh ? "系列" : "Series", industry: zh ? "行业" : "Industries", article: zh ? "文章" : "Articles", document: zh ? "资料" : "Documents" };
  const results = all?.filter(hit => !Object.hasOwn(kinds, params.kind ?? "") || hit.kind === params.kind);
  return <NewFreshShell breadcrumbs={[{ label: zh ? "首页" : "Home", href: "/new" }, { label: title }]}>
    <section className={subStyles.contactPageSection}>
      <div className={styles.container}>
        <h1 className={styles.sectionH2}>{title}</h1>
        <form action="/new/search" className={subStyles.selectionTools}>
          <input type="hidden" name="lang" value={locale} />
          <input name="q" type="search" maxLength={100} defaultValue={query} className={subStyles.wtbInput} aria-label={title} />
          <select name="kind" defaultValue={params.kind ?? ""} className={subStyles.wtbSelect} aria-label={zh ? "结果类型" : "Result type"}>
            <option value="">{zh ? "全部类型" : "All types"}</option>
            {Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <button className={styles.pillPrimary}>{zh ? "搜索" : "Search"}</button>
        </form>
        <p role="status">{!all ? (zh ? "搜索暂不可用，请稍后再试。" : "Search is temporarily unavailable.")
          : !query ? (zh ? "输入型号或关键词。" : "Enter a model or keyword.")
          : (results?.length ?? 0) + (zh ? " 条结果" : " results")}</p>
        <ul className={subStyles.searchResults}>
          {results?.map(hit => <li key={hit.href}>
            <span className={subStyles.skuCatTag}>{kinds[hit.kind]}</span>
            <h2><Link href={hit.href.startsWith("/new/") ? hit.href + "?lang=" + locale : hit.href}>{hit.title}</Link></h2>
            {hit.description && <p>{hit.description}</p>}
          </li>)}
        </ul>
      </div>
    </section>
  </NewFreshShell>;
}
