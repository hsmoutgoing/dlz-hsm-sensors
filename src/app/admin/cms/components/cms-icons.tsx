"use client";

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 16, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function HomeIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" />
    </Icon>
  );
}

export function PaletteIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="9.5" r="1.2" fill="currentColor" stroke="none" />
      <path d="M12 21c1.6 0 2.5-1 2.5-2.2 0-.9-.5-1.6-1.1-2.1-.6-.5-.4-1.7.6-1.7h2.2c2.6 0 4.8-1.6 4.8-3" />
    </Icon>
  );
}

export function NewsIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h11A1.5 1.5 0 0 1 18 5.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5.5Z" />
      <path d="M18 8h1.5A1.5 1.5 0 0 1 21 9.5V18a2 2 0 0 1-2 2h-3" />
      <path d="M8 8.5h6M8 12.5h6M8 16h3.5" />
    </Icon>
  );
}

export function BuildingIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M4 20V5.5A1.5 1.5 0 0 1 5.5 4h7A1.5 1.5 0 0 1 14 5.5V20" />
      <path d="M14 10h4.5A1.5 1.5 0 0 1 20 11.5V20" />
      <path d="M2 20h20M8 8h2M8 12h2M8 16h2M17 14h.01M17 17h.01" />
    </Icon>
  );
}

export function BoxIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M12 3l8.5 4.8v8.4L12 21l-8.5-4.8V7.8L12 3Z" />
      <path d="M12 12.2L20.5 7.8M12 12.2L3.5 7.8M12 12.2V21" />
    </Icon>
  );
}

export function CompassIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2" />
    </Icon>
  );
}

export function ImageIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M21 15.5l-4.5-4.5-5.5 5.5-2.5-2.5L3 19" />
    </Icon>
  );
}

export function VideoIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="3" y="5.5" width="13.5" height="13" rx="2.5" />
      <path d="M16.5 10l4.5-2.8v9.6L16.5 14" />
    </Icon>
  );
}

export function GlobeIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3.5 9h17M3.5 15h17" />
      <path d="M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
    </Icon>
  );
}

export function SparklesIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
      <path d="M18.5 3.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z" />
    </Icon>
  );
}

export function EyeIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </Icon>
  );
}

export function EyeOffIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2.5 2.5 0 0 0 2.8 2.8" />
      <path d="M6.4 6.7C4.1 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.9 0 3.6-.5 5-1.3" />
      <path d="M14.5 5.9A9.3 9.3 0 0 1 21.5 12s-1.1 2.1-3 3.8" />
    </Icon>
  );
}

export function ExternalIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M14 4h6v6" />
      <path d="M10 14L20 4" />
      <path d="M18 13v5.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H11" />
    </Icon>
  );
}

export function ClockIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </Icon>
  );
}

export function HistoryIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.4-6" />
      <path d="M3.5 4.5V9h4.5" />
      <path d="M12 8v4.2l2.8 1.6" />
    </Icon>
  );
}

export function DiffIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M6 6h6M9 3v6" />
      <path d="M6 17h6" />
      <path d="M15 7h3.5A1.5 1.5 0 0 1 20 8.5v7a1.5 1.5 0 0 1-1.5 1.5H15" />
    </Icon>
  );
}

export function MoreIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function PlusIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function UploadIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M12 15V4.5" />
      <path d="M7.5 9L12 4.5 16.5 9" />
      <path d="M4 15.5v2A2 2 0 0 0 6 19.5h12a2 2 0 0 0 2-2v-2" />
    </Icon>
  );
}

export function LinkIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M9.5 14.5l5-5" />
      <path d="M11 6.5l1.5-1.5a3.5 3.5 0 0 1 5 5L16 11.5" />
      <path d="M13 17.5L11.5 19a3.5 3.5 0 0 1-5-5L8 12.5" />
    </Icon>
  );
}

export function RefreshIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M20 11a8 8 0 1 0 1.4 5" />
      <path d="M20 4.5V11h-6.5" />
    </Icon>
  );
}

export function MonitorIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M8.5 20h7M12 16.5V20" />
    </Icon>
  );
}

export function TabletIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <circle cx="12" cy="17.5" r="0.8" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function PhoneIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
      <path d="M11 17.5h2" />
    </Icon>
  );
}

export function SlidersIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </Icon>
  );
}

export function CopyIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
    </Icon>
  );
}

export function SearchIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </Icon>
  );
}

export function ChevronDownIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M6 9l6 6 6-6" />
    </Icon>
  );
}

export function CheckIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  );
}

export function CloudIcon(p: IconProps) {
  return (
    <Icon {...p}>
      <path d="M7 18h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.5 8.5 4.2 4.2 0 0 0 7 18Z" />
    </Icon>
  );
}
