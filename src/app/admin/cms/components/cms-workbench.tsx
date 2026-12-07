"use client";

import { App, Button, Dropdown, Popover, Segmented, message } from "antd";
import type { MenuProps } from "antd";
import Link from "next/link";
import { useState } from "react";
import type { CmsFieldDiff } from "@/lib/cms/diff";
import type {
  CloudflareStackStatus,
  CmsActor,
  CmsDocumentDetail,
  CmsRole,
} from "@/lib/cms/types";
import styles from "../cms.module.css";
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
  sandboxMode: boolean;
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
    label: "外观与导航",
    subtitle: "修改一次，全站顶栏、配色与页脚同步更新",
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
    subtitle: "编排旗舰系列，直接关联 66 款传感器型号",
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
  sandboxMode,
  initialCloudflare,
  initialHomeDoc,
  initialHomeDiff,
}: CmsWorkbenchProps) {
  const [actor, setActor] = useState<CmsActor>(initialActor);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [activeTab, setActiveTab] = useState<NavSectionId>("home");
  const [aiOpen, setAiOpen] = useState(false);
  const [runningCron, setRunningCron] = useState(false);

  async function switchSandboxRole(role: CmsRole) {
    setSwitchingRole(true);
    try {
      const res = await fetch("/admin/cms/api/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        message.error("切换角色失败");
        return;
      }
      setActor({
        id: role === "editor" ? "local-cms-editor" : "local-cms-publisher",
        label: role === "editor" ? "编辑员" : "发布员",
        role,
        source: "human",
      });
      message.success(
        role === "editor" ? "已切换为编辑员（需提交审核）" : "已切换为发布员（可直接发布）",
      );
    } finally {
      setSwitchingRole(false);
    }
  }

  async function triggerScheduledPublish() {
    setRunningCron(true);
    try {
      const res = await fetch("/api/cms/cron/publish", { method: "POST" });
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

  const allCloudLive =
    initialCloudflare.databaseMode === "cloud-postgres" &&
    initialCloudflare.r2Configured &&
    initialCloudflare.turnstileConfigured;

  const systemHealthContent = (
    <div className={styles.healthList}>
      <div className={styles.healthRow}>
        <span>云端数据库</span>
        <span className={styles.healthValue}>
          <span
            className={`${styles.statusDot} ${
              initialCloudflare.databaseMode === "cloud-postgres"
                ? styles.statusDotOk
                : styles.statusDotBlue
            }`}
          />
          {initialCloudflare.databaseMode === "cloud-postgres" ? "Supabase 在线" : "本地镜像"}
        </span>
      </div>
      <div className={styles.healthRow}>
        <span>媒体存储</span>
        <span className={styles.healthValue}>
          <span
            className={`${styles.statusDot} ${
              initialCloudflare.r2Configured ? styles.statusDotOk : styles.statusDotBlue
            }`}
          />
          {initialCloudflare.r2Configured ? "Cloudflare R2" : "本地镜像"}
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
          {initialCloudflare.cachePurgeConfigured ? "已连接" : "未配置"}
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
          {initialCloudflare.turnstileConfigured ? "Turnstile 已开启" : "未开启"}
        </span>
      </div>

      {sandboxMode && (
        <div style={{ paddingTop: 10, borderTop: "1px solid #eef0f4" }}>
          <div style={{ fontSize: 12, color: "#8590a2", marginBottom: 6 }}>
            当前操作权限
          </div>
          <Segmented
            block
            size="small"
            disabled={switchingRole}
            value={actor.role}
            onChange={(v) => void switchSandboxRole(v as CmsRole)}
            options={[
              { label: "编辑员", value: "editor" },
              { label: "发布员", value: "publisher" },
            ]}
          />
        </div>
      )}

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
              <Link href="/admin/inquiries" className={styles.railQuickLink}>
                询盘
              </Link>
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
                      allCloudLive ? styles.statusDotOk : styles.statusDotBlue
                    }`}
                  />
                  <span>{allCloudLive ? "云端正常" : "系统状态"}</span>
                </span>
                <span style={{ fontSize: 11.5, color: "#8590a2" }}>
                  {actor.role === "publisher" ? "发布员" : "编辑员"}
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
            {activeTab === "media" && <MediaDam cloudflare={initialCloudflare} />}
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
