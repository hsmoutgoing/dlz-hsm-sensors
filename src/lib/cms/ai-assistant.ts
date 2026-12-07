import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import type { TranslatableEntry } from "./locales";
import type { CmsArticlePayload, CmsOverlayLocale } from "./types";

const LOCALE_LABELS: Record<CmsOverlayLocale, string> = {
  zh: "Simplified Chinese (简体中文)",
  de: "German (Deutsch)",
  es: "Spanish (Español)",
  fr: "French (Français)",
  ja: "Japanese (日本語)",
};

/** Built-in industrial glossary fallback when no LLM API key is configured. */
const INDUSTRIAL_GLOSSARY: Record<CmsOverlayLocale, Record<string, string>> = {
  zh: {
    "ENGINEERED TO OUTRUN": "精工致远 · 领跑工业",
    "HELPING INDUSTRIES OUTRUN LEANER AND CLEANER": "助力工业更精益、更清洁地领跑未来",
    "with our technologies in electrification and automation": "依托电气化、精密传感与自动化前沿技术",
    "Learn more": "了解更多",
    "Explore HSM": "探索 HSM",
    "Close": "关闭",
    "TRANSFORMING INDUSTRIES": "赋能全球工业升级",
    "Explore all industries": "探索全部 18 大行业",
    "A GLOBAL TECHNOLOGY LEADER IN ELECTRIFICATION AND AUTOMATION": "电气化、精密传感与自动化领域的技术引领者",
    "OUR LATEST STORIES": "最新深度案例与故事",
    "View all stories": "查看全部故事",
    "LATEST NEWS": "最新新闻动态",
    "View all news": "进入新闻中心",
    "LEADING WITH TECHNOLOGY": "以硬核科技引领变革",
    "HOW CAN WE HELP YOU?": "我们可以如何为您提供支持？",
    "Electrification": "电气化",
    "Automation": "自动化与传感",
    "Motors and Drives": "电机与传动",
    "Power Conversion and Control": "电能变换与控制",
    "Renewable Power": "新能源电力",
    "Robotics": "工业协作机器人",
    "Data centers": "数据中心",
    "Marine": "船舶与海工",
    "Food and beverage": "食品与饮料",
    "Power generation": "发电与电网",
    "Buildings and infrastructures": "楼宇与基础设施",
    "Chemical": "化工与过程控制",
    "Oil and gas": "石油与天然气",
    "Contact us": "联系我们",
    "Where to buy": "渠道与代理商查询",
  },
  de: {
    "ENGINEERED TO OUTRUN": "ENTWICKELT FÜR SPITZENLEISTUNG",
    "HELPING INDUSTRIES OUTRUN LEANER AND CLEANER": "INDUSTRIEN EFFIZIENTER UND NACHHALTIGER VORANBRINGEN",
    "with our technologies in electrification and automation": "mit unseren Technologien für Elektrifizierung und Automation",
    "Learn more": "Mehr erfahren",
    "Explore HSM": "HSM entdecken",
    "TRANSFORMING INDUSTRIES": "INDUSTRIEN TRANSFORMIEREN",
    "OUR LATEST STORIES": "AKTUELLE STORYS",
    "LATEST NEWS": "AKTUELLE NACHRICHTEN",
    "LEADING WITH TECHNOLOGY": "FÜHREND DURCH TECHNOLOGIE",
    "HOW CAN WE HELP YOU?": "WIE KÖNNEN WIR HELFEN?",
    "Electrification": "Elektrifizierung",
    "Automation": "Automation",
    "Robotics": "Robotik",
    "Data centers": "Rechenzentren",
    "Contact us": "Kontakt",
  },
  es: {
    "ENGINEERED TO OUTRUN": "INGENIERÍA PARA SUPERAR",
    "HELPING INDUSTRIES OUTRUN LEANER AND CLEANER": "IMPULSANDO INDUSTRIAS MÁS EFICIENTES Y LIMPIAS",
    "Learn more": "Más información",
    "Explore HSM": "Explorar HSM",
    "TRANSFORMING INDUSTRIES": "TRANSFORMANDO INDUSTRIAS",
    "OUR LATEST STORIES": "ÚLTIMAS HISTORIAS",
    "LATEST NEWS": "ÚLTIMAS NOTICIAS",
    "LEADING WITH TECHNOLOGY": "LIDERANDO CON TECNOLOGÍA",
    "HOW CAN WE HELP YOU?": "¿CÓMO PODEMOS AYUDARLE?",
    "Contact us": "Contáctenos",
  },
  fr: {
    "ENGINEERED TO OUTRUN": "CONÇU POUR DEVANCER",
    "HELPING INDUSTRIES OUTRUN LEANER AND CLEANER": "AIDER LES INDUSTRIES À PERFORMER PLUS PROPREMENT",
    "Learn more": "En savoir plus",
    "Explore HSM": "Explorer HSM",
    "TRANSFORMING INDUSTRIES": "TRANSFORMER LES INDUSTRIES",
    "OUR LATEST STORIES": "NOS DERNIÈRES HISTOIRES",
    "LATEST NEWS": "DERNIÈRES ACTUALITÉS",
    "LEADING WITH TECHNOLOGY": "INNOVER PAR LA TECHNOLOGIE",
    "HOW CAN WE HELP YOU?": "COMMENT POUVONS-NOUS VOUS AIDER ?",
    "Contact us": "Nous contacter",
  },
  ja: {
    "ENGINEERED TO OUTRUN": "限界を超えるエンジニアリング",
    "HELPING INDUSTRIES OUTRUN LEANER AND CLEANER": "より高効率でクリーンな産業の未来を牽引",
    "Learn more": "詳しく見る",
    "Explore HSM": "HSM を探す",
    "TRANSFORMING INDUSTRIES": "産業の変革を推進",
    "OUR LATEST STORIES": "最新ストーリー",
    "LATEST NEWS": "最新ニュース",
    "LEADING WITH TECHNOLOGY": "最先端テクノロジーで先導",
    "HOW CAN WE HELP YOU?": "お問い合わせ・サポート",
    "Contact us": "お問い合わせ",
  },
};

export interface AiProviderStatus {
  mode: "tokenrouter-responses" | "anthropic" | "openai" | "local-glossary";
  model: string;
  reviewModel?: string;
  baseUrl?: string;
  label: string;
}

export function getCmsAiStatus(): AiProviderStatus {
  const customKey = process.env.CMS_AI_API_KEY?.trim();
  const customBase = process.env.CMS_AI_BASE_URL?.trim();
  const customModel = process.env.CMS_AI_MODEL?.trim();
  const customReviewModel =
    process.env.CMS_AI_REVIEW_MODEL?.trim() || customModel;
  const providerName = process.env.CMS_AI_PROVIDER?.trim() || "TokenRouter";

  if (customKey && customBase && customModel) {
    return {
      mode: "tokenrouter-responses",
      model: customModel,
      reviewModel: customReviewModel,
      baseUrl: customBase.replace(/\/+$/, ""),
      label: `${providerName} · ${customModel} (Responses API, store=false)`,
    };
  }

  if (process.env.ANTHROPIC_API_KEY?.trim()) {
    const model =
      process.env.CMS_AI_ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-20250514";
    return {
      mode: "anthropic",
      model,
      label: `Claude API (${model})`,
    };
  }
  if (process.env.OPENAI_API_KEY?.trim()) {
    const model = process.env.CMS_AI_OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return {
      mode: "openai",
      model,
      label: `OpenAI API (${model})`,
    };
  }
  return {
    mode: "local-glossary",
    model: "industrial-glossary-v1",
    label: "本地工业词库引擎（配置 CMS_AI_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY 自动升级 LLM）",
  };
}

/**
 * Extracts assistant message text from an OpenAI Responses API payload,
 * ignoring reasoning/summary blocks so JSON parsing only reads final output_text.
 */
function extractResponsesOutputText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const obj = data as {
    output_text?: unknown;
    output?: Array<{
      type?: string;
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };
  if (typeof obj.output_text === "string" && obj.output_text.trim()) {
    return obj.output_text.trim();
  }
  if (Array.isArray(obj.output)) {
    const parts: string[] = [];
    for (const item of obj.output) {
      if (item.type === "message" && Array.isArray(item.content)) {
        for (const c of item.content) {
          if (
            (c.type === "output_text" || c.type === "text") &&
            typeof c.text === "string"
          ) {
            parts.push(c.text);
          }
        }
      }
    }
    if (parts.length > 0) return parts.join("\n").trim();
  }
  return "";
}

function parseJsonObjectFromText<T>(raw: string): T | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function runJsonPrompt<T>(
  system: string,
  user: string,
  useReviewModel = false,
): Promise<T | null> {
  const status = getCmsAiStatus();

  if (status.mode === "tokenrouter-responses") {
    const baseUrl = status.baseUrl!;
    const apiKey = process.env.CMS_AI_API_KEY!.trim();
    const disableStorage =
      process.env.CMS_AI_DISABLE_RESPONSE_STORAGE?.trim().toLowerCase() !== "false";
    const model =
      useReviewModel && status.reviewModel ? status.reviewModel : status.model;

    const res = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        store: !disableStorage,
        instructions: system,
        input: user,
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`TokenRouter HTTP ${res.status}: ${errText.slice(0, 180)}`);
    }
    const json = (await res.json()) as unknown;
    const outputText = extractResponsesOutputText(json);
    return outputText ? parseJsonObjectFromText<T>(outputText) : null;
  }

  if (status.mode === "anthropic") {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
    const msg = await client.messages.create({
      model: status.model,
      max_tokens: 4096,
      system,
      messages: [{ role: "user", content: user }],
    });
    const text = msg.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    return parseJsonObjectFromText<T>(text);
  }

  if (status.mode === "openai") {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
    const resp = await client.chat.completions.create({
      model: status.model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
    const text = resp.choices[0]?.message?.content;
    return text ? parseJsonObjectFromText<T>(text) : null;
  }

  return null;
}

export async function aiTranslateEntries(input: {
  entries: TranslatableEntry[];
  locale: CmsOverlayLocale;
}): Promise<{
  provider: AiProviderStatus;
  translations: Record<string, string>;
}> {
  const provider = getCmsAiStatus();
  const subset = input.entries.slice(0, 45);

  if (provider.mode !== "local-glossary") {
    try {
      const payloadObj = Object.fromEntries(
        subset.map((e) => [e.path, e.sourceText]),
      );
      const result = await runJsonPrompt<Record<string, string>>(
        `You are a senior industrial engineering technical translator for HSM Sensors & Automation (Swiss precision B2B tone like ABB). Translate each JSON value into ${LOCALE_LABELS[input.locale]}. Preserve all product model codes (GoFa, SACE Emax 3, Genix, Azipod, HWS10, MPS10, RS485, IP69K, IE5, 316L) and numeric units verbatim. Keep headlines crisp and concise. Return ONLY a valid JSON object with identical keys and no markdown fences.`,
        JSON.stringify(payloadObj),
      );
      if (result && typeof result === "object") {
        const clean: Record<string, string> = {};
        for (const entry of subset) {
          const val = result[entry.path];
          if (typeof val === "string" && val.trim()) {
            clean[entry.path] = val.trim();
          }
        }
        if (Object.keys(clean).length > 0) {
          return { provider, translations: clean };
        }
      }
    } catch (err) {
      console.error("[cms-ai] translate fallback:", err);
    }
  }

  const dict = INDUSTRIAL_GLOSSARY[input.locale];
  const translations: Record<string, string> = {};
  for (const entry of subset) {
    const exact = dict[entry.sourceText.trim()];
    if (exact) {
      translations[entry.path] = exact;
      continue;
    }
    const lowerHit = Object.entries(dict).find(
      ([k]) => k.toLowerCase() === entry.sourceText.trim().toLowerCase(),
    );
    if (lowerHit) {
      translations[entry.path] = lowerHit[1];
    }
  }
  return { provider, translations };
}

export async function aiPolishCopy(input: {
  text: string;
  maxChars: number;
  tone?: string;
}): Promise<{ provider: AiProviderStatus; polished: string; rationale: string }> {
  const provider = getCmsAiStatus();
  if (provider.mode !== "local-glossary") {
    try {
      const res = await runJsonPrompt<{ polished: string; rationale: string }>(
        `You are an editorial copy director for an ABB-grade industrial engineering brand (HSM Sensors). Rewrite the given copy to be ultra-crisp, executive, and strictly <= ${input.maxChars} characters. Return ONLY valid JSON: {"polished": "...", "rationale": "..."} (rationale in Simplified Chinese).`,
        JSON.stringify({
          text: input.text,
          tone: input.tone || "Swiss industrial precision",
        }),
        true,
      );
      if (res?.polished) {
        return {
          provider,
          polished: res.polished.trim(),
          rationale: res.rationale || "已按精密工业风格精炼字数",
        };
      }
    } catch (err) {
      console.error("[cms-ai] polish fallback:", err);
    }
  }

  const trimmed = input.text.replace(/\s+/g, " ").trim();
  const polished =
    trimmed.length <= input.maxChars
      ? trimmed
      : `${trimmed.slice(0, Math.max(12, input.maxChars - 1)).trim()}…`;
  return {
    provider,
    polished,
    rationale:
      trimmed.length <= input.maxChars
        ? `当前 ${trimmed.length} 字符符合设计护栏（≤ ${input.maxChars}）`
        : `已压缩至 ${polished.length} 字符以契合 ABB 排版护栏（≤ ${input.maxChars}）`,
  };
}

export async function aiGeneratePressDraft(input: {
  brief: string;
  channel: CmsArticlePayload["channel"];
}): Promise<{ provider: AiProviderStatus; article: CmsArticlePayload }> {
  const provider = getCmsAiStatus();
  const today = new Date().toISOString().slice(0, 10);

  if (provider.mode !== "local-glossary") {
    try {
      const res = await runJsonPrompt<{
        slug: string;
        categoryLabel: string;
        title: string;
        excerpt: string;
        highlights: string[];
        paragraphs: string[];
      }>(
        `Convert the raw engineering/marketing brief into an ABB-style industrial press release or web story JSON with fields: slug (lowercase kebab-case ASCII), categoryLabel (uppercase), title (<=110 chars), excerpt (<=220 chars), highlights (array of 3 concise bullet strings), paragraphs (array of 3-4 crisp editorial paragraphs; for stories start sections with "## SECTION HEADING"). Return ONLY valid JSON with no markdown fences.`,
        JSON.stringify({ channel: input.channel, brief: input.brief }),
      );
      if (res?.title && res?.slug) {
        const cleanSlug = res.slug
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 80);
        return {
          provider,
          article: {
            channel: input.channel,
            slug: cleanSlug || `hsm-update-${Date.now().toString(36)}`,
            categoryLabel:
              res.categoryLabel ||
              (input.channel === "story" ? "INNOVATION" : "GROUP PRESS RELEASE"),
            title: res.title,
            dateLabel: today,
            dateIso: today,
            location: "Zurich / Xiamen",
            readTime: input.channel === "story" ? "4min" : undefined,
            excerpt: res.excerpt || res.title,
            imageSrc:
              "https://media-d.global.abb/is/image/abbc/AdobeStock_487014222:16x9-L",
            imageAlt: res.title,
            highlights:
              res.highlights?.length > 0
                ? res.highlights.slice(0, 5)
                : [res.excerpt],
            paragraphs:
              res.paragraphs?.length > 0 ? res.paragraphs : [input.brief.trim()],
            downloads: [{ label: "Official Press Release (PDF)", size: "460 KB" }],
            featuredOnHome: true,
            featuredRank: 1,
          },
        };
      }
    } catch (err) {
      console.error("[cms-ai] generate-press fallback:", err);
    }
  }

  const lines = input.brief
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const firstLine = (
    lines[0] || "HSM Announces Next-Generation Industrial Sensor Breakthrough"
  ).slice(0, 140);
  const asciiWords = firstLine
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const slug =
    asciiWords.length >= 4
      ? asciiWords
      : `hsm-announcement-${today.replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6)}`;

  const bodyLines = lines.length > 1 ? lines.slice(1) : [firstLine];
  const highlights = bodyLines
    .slice(0, 3)
    .map((l) => l.replace(/^[-•*]\s*/, "").slice(0, 260));
  const paragraphs =
    input.channel === "story"
      ? [
          "## ENGINEERING FOR HIGHER INDUSTRIAL PERFORMANCE",
          ...bodyLines,
          "By combining rugged industrial sensing hardware with real-time digital telemetry, HSM enables continuous process facilities to operate leaner, safer, and cleaner.",
        ]
      : [
          ...bodyLines,
          "The solution is engineered for rapid integration across demanding process automation, energy, marine, and hyperscale data center environments.",
        ];

  return {
    provider,
    article: {
      channel: input.channel,
      slug,
      categoryLabel:
        input.channel === "story"
          ? "TECHNOLOGY & INNOVATION"
          : input.channel === "press_trade"
            ? "TRADE PRESS RELEASE"
            : input.channel === "press_adhoc"
              ? "AD-HOC ANNOUNCEMENT"
              : "GROUP PRESS RELEASE",
      title: firstLine,
      dateLabel: today,
      dateIso: today,
      location: "Xiamen / Zurich",
      readTime: input.channel === "story" ? "4min" : undefined,
      excerpt: (bodyLines[0] || firstLine).slice(0, 260),
      imageSrc:
        "https://media-d.global.abb/is/image/abbc/AdobeStock_487014222:16x9-L",
      imageAlt: firstLine,
      highlights,
      paragraphs,
      downloads: [{ label: "Press Release Package (PDF)", size: "480 KB" }],
      featuredOnHome: true,
      featuredRank: 1,
    },
  };
}
