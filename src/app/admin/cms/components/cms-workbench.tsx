"use client";

import { App, Button, Dropdown, Popover, message } from "antd";
import type { MenuProps } from "antd";
import Link from "next/link";
import { useState } from "react";
import type { CmsFieldDiff } from "@/lib/cms/diff";
import type {
  CloudflareStackStatus,
  CmsActor,
  CmsDocumentDetail,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
import { signOutCatalogueAction } from "../../catalogue/account/actions";
import { AiStudioDrawer } from "./ai-studio-drawer";
import { AreasIndustriesStudio } from "./areas-industries-studio";
import { CampaignPartnersStudio } from "./campaign-partners-studio";
import { ChromeEditor } from "./chrome-editor";
import {
  BoxIcon,
  BuildingIcon,
  ChevronDownIcon,
  ClockIcon,
  CompassIcon,
  ExternalIcon,
  GlobeIcon,
  HomeIcon,
  ImageIcon,
  NewsIcon,
  PaletteIcon,
  SparklesIcon,
} from "./cms-icons";
import { HomeComposer } from "./home-composer";
import { LocalesStudio } from "./locales-studio";
import { MediaDam } from "./media-dam";
import { NewsroomManager } from "./newsroom-manager";
import { ProductLinesStudio } from "./product-lines-studio";

interface CmsWorkbenchProps {
  initialActor: CmsActor;
  initialCloudflare: CloudflareStackStatus;
  initialHomeDoc?: CmsDocumentDetail | null;
  initialHomeDiff?: CmsFieldDiff[];
}

type NavSectionId =
  | "home"
  | "chrome"
  | "newsroom"
  | "sectors"
  | "products"
  | "campaign"
  | "media"
  | "locales";

const NAV_META: Record<
  NavSectionId,
  { label: string; subtitle: string; group: "content" | "tools" }
> = {
  home: {
    label: "首页",
    subtitle: "点选区块修改图文，右侧实时预览",
    group: "content",
  },
  chrome: {
    label: "网站设置",
    subtitle: "管理品牌、联系方式、导航和页脚",
    group: "content",
  },
  newsroom: {
    label: "新闻动态",
    subtitle: "发布新闻稿与客户故事，支持自动推荐到首页",
    group: "content",
  },
  sectors: {
    label: "行业与业务",
    subtitle: "管理行业解决方案与核心业务部介绍",
    group: "content",
  },
  products: {
    label: "产品系列",
    subtitle: "编排旗舰系列，关联在售型号与下载资料",
    group: "content",
  },
  campaign: {
    label: "活动与渠道",
    subtitle: "维护品牌专题页与全球渠道合作伙伴",
    group: "content",
  },
  media: {
    label: "媒体库",
    subtitle: "上传图片、视频与 PDF，点选画面定锚智能裁切",
    group: "tools",
  },
  locales: {
    label: "多语言",
    subtitle: "AI 一键预译中德日法西五国版本，未译项自动继承英文",
    group: "tools",
  },
};

function renderNavIcon(id: NavSectionId) {
  switch (id) {
    case "home":
      return <HomeIcon size={16} />;
    case "chrome":
      return <PaletteIcon size={16} />;
    case "newsroom":
      return <NewsIcon size={16} />;
    case "sectors":
      return <BuildingIcon size={16} />;
    case "products":
      return <BoxIcon size={16} />;
    case "campaign":
      return <CompassIcon size={16} />;
    case "media":
      return <ImageIcon size={16} />;
    case "locales":
      return <GlobeIcon size={16} />;
  }
}

export function CmsWorkbench({
  initialActor,
  initialCloudflare,
  initialHomeDoc,
  initialHomeDiff,
}: CmsWorkbenchProps) {
  const actor = initialActor;
  const [activeTab, setActiveTab] = useState<NavSectionId>("home");
  const [aiOpen, setAiOpen] = useState(false);
  const [runningCron, setRunningCron] = useState(false);

  async function triggerScheduledPublish() {
    setRunningCron(true);
    try {
      const res = await fetch("/admin/cms/api/publish-due", { method: "POST" });
      const json = (await res.json()) as {
        ok?: boolean;
        publishedCount?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        message.error(json.error || "执行失败");
        return;
      }
      if ((json.publishedCount ?? 0) > 0) {
        message.success(`已自动上线 ${json.publishedCount} 项定时内容`);
      } else {
        message.info("当前没有到期的定时发布任务");
      }
    } finally {
      setRunningCron(false);
    }
  }

  const { databaseMode, databaseReady, r2Configured, documentBucketConfigured, localMedia } = initialCloudflare;
  const databaseLabel = databaseMode === "disabled" ? "未配置"
    : !databaseReady ? "未就绪"
    : databaseMode === "cloud-postgres" ? "云数据库可读" : "本地数据库可读";

  const systemHealthContent = (
    <div className={styles.healthList}>
      <div className={styles.healthRow}>
        <span>CMS 数据库</span>
        <span className={styles.healthValue}>
          <span
            className={`${styles.statusDot} ${
              databaseReady
                ? styles.statusDotOk
                : ""
            }`}
          />
          {databaseLabel}
        </span>
      </div>
      <div className={styles.healthRow}>
        <span>媒体存储</span>
        <span className={styles.healthValue}>
          <span
            className={`${styles.statusDot} ${
              r2Configured || localMedia ? styles.statusDotBlue : ""
            }`}
          />
          {r2Configured ? "R2 已配置" : localMedia ? "本地镜像" : "未配置"}
        </span>
      </div>
      <div className={styles.healthRow}>
        <span>私有 PDF 存储</span>
        <span className={styles.healthValue}>
          <span className={`${styles.statusDot} ${documentBucketConfigured || localMedia ? styles.statusDotBlue : ""}`} />
          {documentBucketConfigured ? "独立桶已配置" : localMedia ? "本地镜像" : "未配置"}
        </span>
      </div>
      <div className={styles.healthRow}>
        <span>CDN 缓存刷新</span>
        <span className={styles.healthValue}>
          <span
            className={`${styles.statusDot} ${
              initialCloudflare.cachePurgeConfigured ? styles.statusDotOk : ""
            }`}
          />
          {initialCloudflare.cachePurgeConfigured ? "已配置" : "未配置"}
        </span>
      </div>
      <div className={styles.healthRow}>
        <span>表单防护</span>
        <span className={styles.healthValue}>
          <span
            className={`${styles.statusDot} ${
              initialCloudflare.turnstileConfigured ? styles.statusDotOk : ""
            }`}
          />
          {initialCloudflare.turnstileConfigured ? "Turnstile 已配置" : "未配置"}
        </span>
      </div>

      {actor.role === "publisher" && (
        <Button
          size="small"
          block
          loading={runningCron}
          onClick={() => void triggerScheduledPublish()}
          icon={<ClockIcon size={13} />}
        >
          立即检查定时发布任务
        </Button>
      )}
    </div>
  );

  const previewMenuItems: MenuProps["items"] = [
    {
      key: "en",
      label: (
        <a href="/new" target="_blank" rel="noreferrer">
          打开新版官网 (/new)
        </a>
      ),
    },
    {
      key: "zh",
      label: (
        <a href="/new?lang=zh" target="_blank" rel="noreferrer">
          打开中文预览 (/new?lang=zh)
        </a>
      ),
    },
  ];

  const contentIds: NavSectionId[] = [
    "home",
    "chrome",
    "newsroom",
    "sectors",
    "products",
    "campaign",
  ];
  const toolIds: NavSectionId[] = ["media", "locales"];
  const currentMeta = NAV_META[activeTab];

  return (
    <App>
      <div className={styles.shell}>
        {/* Left Navigation Rail */}
        <aside className={styles.rail} aria-label="内容工作台导航">
          <div className={styles.railBrand}>
            <span className={styles.railMark}>H</span>
            <span className={styles.railTitle}>HSM 内容台</span>
          </div>

          <div className={styles.railNavScroll}>
            <nav className={styles.railNavGroup} aria-label="页面内容">
              <div className={styles.railGroupLabel}>页面内容</div>
              {contentIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.railItem} ${
                    activeTab === id ? styles.railItemActive : ""
                  }`}
                  onClick={() => setActiveTab(id)}
                >
                  {renderNavIcon(id)}
                  <span>{NAV_META[id].label}</span>
                </button>
              ))}
            </nav>

            <nav className={styles.railNavGroup} aria-label="资源工具">
              <div className={styles.railGroupLabel}>资源与语言</div>
              {toolIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.railItem} ${
                    activeTab === id ? styles.railItemActive : ""
                  }`}
                  onClick={() => setActiveTab(id)}
                >
                  {renderNavIcon(id)}
                  <span>{NAV_META[id].label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className={styles.railFooter}>
            <div className={styles.railQuickLinks}>
              {actor.role === "publisher" && <Link href="/admin/inquiries" className={styles.railQuickLink}>询盘</Link>}
              <Link href="/admin/catalogue" className={styles.railQuickLink}>
                传感器库
              </Link>
            </div>

            <Popover
              content={systemHealthContent}
              trigger="click"
              placement="topLeft"
              title="云端状态与权限"
            >
              <button type="button" className={styles.healthBtn}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <span
                    className={`${styles.statusDot} ${
                      databaseReady ? styles.statusDotOk : styles.statusDotBlue
                    }`}
                  />
                  <span>系统状态</span>
                </span>
                <span style={{ fontSize: 11.5, color: "#8590a2" }}>
                  {actor.role === "publisher" ? "管理员" : "内容编辑"}
                </span>
              </button>
            </Popover>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className={styles.workspace}>
          <header className={styles.topBar}>
            <div className={styles.topHeadingWrap}>
              <h1 className={styles.pageTitle}>{currentMeta.label}</h1>
              <span className={styles.pageSubtitle}>{currentMeta.subtitle}</span>
            </div>

            <div className={styles.topActions}>
              <button
                type="button"
                className={`${styles.topActionBtn} ${styles.topActionBtnAccent}`}
                onClick={() => setAiOpen(true)}
              >
                <SparklesIcon size={15} />
                <span>AI 写作</span>
              </button>

              <Dropdown menu={{ items: previewMenuItems }} placement="bottomRight">
                <a
                  href="/new"
                  target="_blank"
                  rel="noreferrer"
                  className={styles.topActionBtn}
                >
                  <ExternalIcon size={14} />
                  <span>查看新版官网</span>
                  <ChevronDownIcon size={13} />
                </a>
              </Dropdown>
              <form action={signOutCatalogueAction}>
                <button className={styles.topActionBtn} type="submit">退出登录</button>
              </form>
            </div>
          </header>

          <main className={styles.main}>
            {activeTab === "home" && (
              <HomeComposer
                actor={actor}
                initialDoc={initialHomeDoc}
                initialDiff={initialHomeDiff}
              />
            )}
            {activeTab === "chrome" && <ChromeEditor actor={actor} />}
            {activeTab === "newsroom" && <NewsroomManager actor={actor} />}
            {activeTab === "sectors" && <AreasIndustriesStudio actor={actor} />}
            {activeTab === "products" && <ProductLinesStudio actor={actor} />}
            {activeTab === "campaign" && <CampaignPartnersStudio actor={actor} />}
            {activeTab === "media" && <MediaDam canPublish={actor.role === "publisher"} cloudflare={initialCloudflare} />}
            {activeTab === "locales" && <LocalesStudio actor={actor} />}
          </main>
        </div>

        <AiStudioDrawer
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          onArticleCreated={() => {
            setAiOpen(false);
            setActiveTab("newsroom");
          }}
        />
      </div>
    </App>
  );
}
