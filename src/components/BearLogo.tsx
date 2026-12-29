import { useState } from "react";
import bearLogoSrc from "../assets/images/nutri_ours_logo_1798556912988.jpg";
import { cn } from "../lib/utils";

interface BearLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BearLogoProps["size"]>, string> = {
  sm: "w-8 h-8 rounded-xl",
  md: "w-10 h-10 rounded-xl",
  lg: "w-12 h-12 rounded-2xl",
  xl: "w-16 h-16 rounded-2xl",
};

/** Happy smiling bear logo mark for Nutri-Ours with inline SVG fallback. */
export function BearLogo({ size = "md", className }: BearLogoProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden bg-accent-soft border border-line shrink-0 select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {!hasError ? (
        <img
          src={bearLogoSrc}
          alt="Logo Nutri-Ours"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover scale-[1.32]"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="w-[82%] h-[82%]"
          aria-label="Logo Nutri-Ours"
          role="img"
        >
          <circle cx="18" cy="19" r="9" fill="#7B4B2A" />
          <circle cx="18" cy="19" r="5" fill="#D99A4E" />
          <circle cx="46" cy="19" r="9" fill="#7B4B2A" />
          <circle cx="46" cy="19" r="5" fill="#D99A4E" />
          <ellipse cx="26" cy="13" rx="3.2" ry="5" transform="rotate(28 26 13)" fill="#4D6B53" />
          <circle cx="32" cy="34" r="19" fill="#7B4B2A" />
          <ellipse cx="32" cy="40" rx="9" ry="7.5" fill="#F7EFE2" />
          <circle cx="24.5" cy="32.5" r="2.2" fill="#261A12" />
          <circle cx="39.5" cy="32.5" r="2.2" fill="#261A12" />
          <ellipse cx="20.5" cy="38" rx="3" ry="1.8" fill="#C97455" opacity="0.7" />
          <ellipse cx="43.5" cy="38" rx="3" ry="1.8" fill="#C97455" opacity="0.7" />
          <path d="M29 37.5 Q32 35.5 35 37.5 Q32 41 29 37.5 Z" fill="#261A12" />
          <path
            d="M27.5 42.5 Q32 46.5 36.5 42.5"
            fill="none"
            stroke="#261A12"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}

interface BearPawIconProps {
  className?: string;
}

/** Subtle bear paw motif used sparingly as a brand accent. */
export function BearPawIcon({ className }: BearPawIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("w-4 h-4 shrink-0", className)}
    >
      <ellipse cx="7.2" cy="8.2" rx="1.9" ry="2.5" transform="rotate(-18 7.2 8.2)" />
      <ellipse cx="11.2" cy="5.8" rx="1.8" ry="2.4" transform="rotate(-6 11.2 5.8)" />
      <ellipse cx="15.4" cy="6.2" rx="1.8" ry="2.4" transform="rotate(10 15.4 6.2)" />
      <ellipse cx="18.6" cy="9.4" rx="1.8" ry="2.3" transform="rotate(24 18.6 9.4)" />
      <path d="M12.2 10.6c-3.1 0-5.7 2.4-5.7 5.2 0 1.8 1.4 3.1 3 3.1 1 0 1.7-.4 2.7-.4s1.7.4 2.7.4c1.6 0 3-1.3 3-3.1 0-2.8-2.6-5.2-5.7-5.2Z" />
    </svg>
  );
}
