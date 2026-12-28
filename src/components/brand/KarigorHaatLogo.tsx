import React from "react";
import { cn } from "@/lib/utils";

export interface KarigorHaatLogoProps {
  iconOnly?: boolean;
  variant?: "auto" | "light" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: { icon: 30, text: "text-base" },
  md: { icon: 38, text: "text-xl" },
  lg: { icon: 44, text: "text-2xl" },
} as const;

export function KarigorHaatLogoMark({
  size = 38,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <clipPath id="khBodyClip">
          <rect x="216" y="316" width="592" height="552" />
        </clipPath>
        <clipPath id="khGoldCenterClip">
          <polygon points="536,480 656,600 536,720 416,600" />
        </clipPath>
      </defs>

      {/* Warm cream badge so the indigo & terracotta loom mark pops on both light and dark bars */}
      <rect width="1024" height="1024" rx="220" fill="#FAF7F2" />

      {/* Crossed-eave Haat roof */}
      <g strokeWidth="36" strokeLinecap="butt" fill="none">
        <line x1="128" y1="340" x2="584" y2="106" stroke="#1E1B4B" />
        <line x1="896" y1="340" x2="440" y2="106" stroke="#C2410C" />
      </g>

      {/* Woven K-Loom Monogram */}
      <g
        clipPath="url(#khBodyClip)"
        fill="none"
        strokeWidth="36"
        strokeLinejoin="miter"
        strokeLinecap="butt"
      >
        <path d="M324 304 V434 L760 868" stroke="#C2410C" />
        <path d="M236 850 H324 V754 L766 316" stroke="#C2410C" />
        <line x1="340" y1="868" x2="896" y2="316" stroke="#C2410C" />
        <line x1="372" y1="428" x2="812" y2="868" stroke="#C2410C" />

        {/* Prominent K spine + diagonal arms */}
        <line x1="234" y1="316" x2="234" y2="868" stroke="#1E1B4B" />
        <line x1="234" y1="592" x2="512" y2="316" stroke="#1E1B4B" />
        <line x1="234" y1="592" x2="512" y2="868" stroke="#1E1B4B" />

        {/* Interwoven indigo lattice */}
        <line x1="396" y1="316" x2="846" y2="766" stroke="#1E1B4B" />
        <line x1="536" y1="316" x2="846" y2="626" stroke="#1E1B4B" />
        <line x1="414" y1="868" x2="846" y2="436" stroke="#1E1B4B" />

        {/* Warm gold Jamdani center diamond */}
        <g clipPath="url(#khGoldCenterClip)" stroke="#F59E0B" strokeWidth="36">
          <line x1="316" y1="762" x2="766" y2="316" />
          <line x1="340" y1="868" x2="896" y2="316" />
          <line x1="316" y1="426" x2="760" y2="868" />
          <line x1="372" y1="428" x2="812" y2="868" />
        </g>
      </g>
    </svg>
  );
}

export default function KarigorHaatLogo({
  iconOnly = false,
  variant = "auto",
  size = "md",
  className,
}: KarigorHaatLogoProps) {
  const { icon, text } = SIZE_CLASSES[size];

  const primaryText =
    variant === "light"
      ? "text-white"
      : variant === "dark"
        ? "text-[#1E1B4B]"
        : "text-[#1E1B4B] dark:text-white";

  const accentText =
    variant === "light"
      ? "text-[#F59E0B]"
      : variant === "dark"
        ? "text-[#C2410C]"
        : "text-[#C2410C] dark:text-[#F59E0B]";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <KarigorHaatLogoMark size={icon} />
      {!iconOnly && (
        <span className={cn("font-bold tracking-tight leading-none", text, primaryText)}>
          Karigor<span className={accentText}>Haat</span>
        </span>
      )}
    </span>
  );
}
