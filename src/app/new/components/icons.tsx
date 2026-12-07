import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function ArrowRightIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowLeftIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M20 12H5m0 0 5.5-5.5M5 12l5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronRightIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronLeftIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="m15 6-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuBarsIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M3.5 7h17M3.5 12h17M3.5 17h17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GlobeIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="12" cy="12" rx="4" ry="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 9h17M3.5 15h17" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SearchIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="10.5" cy="10.5" r="6.75" stroke="currentColor" strokeWidth="1.5" />
      <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function UserIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="8.25" r="3.75" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5 19.75c.6-3.45 3.35-5.5 7-5.5s6.4 2.05 7 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PauseIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <rect x="7" y="5.5" width="3" height="13" rx="0.8" />
      <rect x="14" y="5.5" width="3" height="13" rx="0.8" />
    </svg>
  );
}

export function PlayIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M8 5.8v12.4c0 .65.72 1.04 1.27.69l9.7-6.2a.82.82 0 0 0 0-1.38l-9.7-6.2A.81.81 0 0 0 8 5.8Z" />
    </svg>
  );
}

export function ShareIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="18" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="6" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="18" cy="18.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function DownloadIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12 4v11m0 0-4-4m4 4 4-4M4.5 18.5h15"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExternalLinkIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M14 5h5v5M19 5l-8.5 8.5M18 14v4a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V7.5A1.5 1.5 0 0 1 6 6h4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlusIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function MinusIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M5 12h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function CrosshairIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IndustrySectorIcon({ slug, size = 52 }: { slug: string; size?: number }) {
  const stroke = { stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {(() => {
        switch (slug) {
          case "automotive":
            return (
              <>
                <path d="M8 34h8M12 34V22l7-8 4 4" {...stroke} />
                <circle cx="12" cy="22" r="2.2" {...stroke} />
                <path d="M23 30h17l-2.5-6.5h-12L23 30Zm0 0v5h17v-5" {...stroke} />
                <circle cx="27" cy="36" r="2.2" {...stroke} />
                <circle cx="36" cy="36" r="2.2" {...stroke} />
              </>
            );
          case "battery":
            return (
              <>
                <path d="M8 34h8M12 34V22l6-7" {...stroke} />
                <rect x="25" y="13" width="13" height="23" rx="1.5" {...stroke} />
                <path d="M29 10h5v3h-5zM32 19l-3.5 6H33l-2.5 6" {...stroke} />
              </>
            );
          case "buildings":
            return (
              <>
                <rect x="9" y="18" width="14" height="20" {...stroke} />
                <rect x="23" y="10" width="15" height="28" {...stroke} />
                <path d="M13 23h2M18 23h2M13 28h2M18 28h2M13 33h2M18 33h2M27 15h3M33 15h2M27 20h3M33 20h2M27 25h3M33 25h2M27 30h3M33 30h2" {...stroke} />
              </>
            );
          case "cement":
            return (
              <>
                <path d="M10 24 24 14l7 9-12 9-9-8Z" {...stroke} />
                <path d="M28 24h9l3 6v5H10v-5" {...stroke} />
                <circle cx="16" cy="36" r="3" {...stroke} />
                <circle cx="34" cy="36" r="3" {...stroke} />
              </>
            );
          case "chemical":
            return (
              <>
                <path d="M20 11h8M22 11v8l-9 15a2.5 2.5 0 0 0 2.1 3.8h17.8a2.5 2.5 0 0 0 2.1-3.8l-9-15v-8" {...stroke} />
                <path d="M16 29h16" {...stroke} />
                <circle cx="24" cy="6.5" r="1.2" fill="currentColor" />
                <circle cx="28" cy="9" r="1" fill="currentColor" />
              </>
            );
          case "data-centers":
            return (
              <>
                <path d="M10 14l6-3 6 3v5c0 4.5-2.6 7.5-6 9-3.4-1.5-6-4.5-6-9v-5Z" {...stroke} />
                <path d="m13.5 18 1.8 1.8 3.2-3.5" {...stroke} />
                <ellipse cx="31" cy="17" rx="8" ry="3.2" {...stroke} />
                <path d="M23 17v15c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V17" {...stroke} />
                <path d="M23 24.5c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2" {...stroke} />
              </>
            );
          case "food-beverage":
            return (
              <>
                <path d="M24 9v6M18 17l6-2 6 2M19 24c-3.2 0-5.5 3-5.5 6.8 0 4.2 3 7.7 6 7.7 1.8 0 3-.8 4.5-.8s2.7.8 4.5.8c3 0 6-3.5 6-7.7 0-3.8-2.3-6.8-5.5-6.8-2 0-3.2 1-5 1s-3-1-5-1Z" {...stroke} />
                <path d="M24 25c0-2.5 1.8-4.5 4.2-4.5" {...stroke} />
              </>
            );
          case "life-sciences":
            return (
              <>
                <circle cx="17" cy="17" r="6" {...stroke} />
                <path d="M14 14c3 3 3 3 6 6M20 14c-3 3-3 3-6 6" {...stroke} />
                <path d="M25 14v12h-5v5h13M14 37h21" {...stroke} />
                <path d="M29 18c4 1 6 5 5 10s-4 9-9 9" {...stroke} />
              </>
            );
          case "marine":
            return (
              <>
                <path d="M12 24h24l-3 12H15l-3-12Z" {...stroke} />
                <path d="M16 24v-7h16v7M20 17v-5h8v5M24 12V9" {...stroke} />
                <path d="M10 38c3 0 4-2 7-2s4 2 7 2 4-2 7-2 4 2 7 2" {...stroke} />
              </>
            );
          case "metals":
            return (
              <>
                <path d="M15 13h14l-2 15H17l-2-15Z" {...stroke} />
                <path d="M29 19l9 10v7h-7v-5l-4-4" {...stroke} />
                <path d="M12 36h25" {...stroke} />
              </>
            );
          case "mining":
            return (
              <>
                <path d="M10 22h28l-3 10H13l-3-10Z" {...stroke} />
                <path d="M14 22l4-6 6 3 6-4 4 7" {...stroke} />
                <circle cx="17" cy="36" r="3" {...stroke} />
                <circle cx="31" cy="36" r="3" {...stroke} />
              </>
            );
          case "oil-gas":
            return (
              <>
                <path d="M15 35 20 12h4l5 23M10 35h28M16 24h12M18 18h8M31 20h7v15" {...stroke} />
              </>
            );
          case "ports":
            return (
              <>
                <path d="M11 36V13l24 6M11 19h21M28 17v9M24 26h8v7h-8zM8 36h32" {...stroke} />
              </>
            );
          case "power-generation":
            return (
              <>
                <path d="M26 10 14 26h10l-2 12 12-16H24l2-12Z" {...stroke} />
              </>
            );
          case "printing":
            return (
              <>
                <rect x="14" y="11" width="20" height="8" {...stroke} />
                <rect x="10" y="19" width="28" height="12" rx="1.5" {...stroke} />
                <rect x="15" y="27" width="18" height="10" {...stroke} />
              </>
            );
          case "pulp-paper":
            return (
              <>
                <circle cx="17" cy="24" r="7" {...stroke} />
                <circle cx="17" cy="24" r="2" {...stroke} />
                <path d="M17 17h18v14H17M24 31v6h13v-6" {...stroke} />
              </>
            );
          case "railway":
            return (
              <>
                <rect x="13" y="10" width="22" height="22" rx="4" {...stroke} />
                <path d="M13 21h22M18 27h2M28 27h2M16 32l-3 5M32 32l3 5M14 35h20" {...stroke} />
              </>
            );
          default:
            return (
              <>
                <circle cx="24" cy="24" r="11" {...stroke} />
                <path d="M24 9v4M24 35v4M9 24h4M35 24h4M13.5 13.5l2.8 2.8M31.7 31.7l2.8 2.8M34.5 13.5l-2.8 2.8M16.3 31.7l-2.8 2.8" {...stroke} />
              </>
            );
        }
      })()}
    </svg>
  );
}

export function SocialIcon({
  id,
  size = 16,
}: {
  id: "facebook" | "instagram" | "linkedin" | "x" | "youtube";
  size?: number;
}) {
  switch (id) {
    case "facebook":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M13.5 21v-7.5h2.55l.4-3h-2.95V8.6c0-.87.25-1.46 1.5-1.46h1.6V4.45c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4v2.17H7.8v3h2.56V21h3.14Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="17.2" cy="6.8" r="1.15" fill="currentColor" />
        </svg>
      );
    case "linkedin":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M6.94 8.5H4.1V19h2.84V8.5ZM5.52 4.2a1.65 1.65 0 1 0 0 3.3 1.65 1.65 0 0 0 0-3.3ZM19.9 19h-2.84v-5.3c0-1.26-.02-2.89-1.76-2.89-1.76 0-2.03 1.37-2.03 2.8V19h-2.84V8.5h2.72v1.43h.04c.38-.72 1.31-1.48 2.7-1.48 2.88 0 3.41 1.9 3.41 4.37V19Z" />
        </svg>
      );
    case "x":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M17.53 4h2.76l-6.03 6.9L21.35 20h-5.56l-4.35-5.7L6.46 20H3.7l6.45-7.38L3.35 4h5.7l3.94 5.2L17.53 4Zm-.97 14.34h1.53L8.2 5.57H6.56l10 12.77Z" />
        </svg>
      );
    case "youtube":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M21.2 7.5a2.7 2.7 0 0 0-1.9-1.92C17.6 5.1 12 5.1 12 5.1s-5.6 0-7.3.48A2.7 2.7 0 0 0 2.8 7.5 28.4 28.4 0 0 0 2.35 12c0 1.54.15 3.04.45 4.5a2.7 2.7 0 0 0 1.9 1.92c1.7.48 7.3.48 7.3.48s5.6 0 7.3-.48a2.7 2.7 0 0 0 1.9-1.92c.3-1.46.45-2.96.45-4.5s-.15-3.04-.45-4.5ZM10.1 15V9l5.2 3-5.2 3Z" />
        </svg>
      );
  }
}
