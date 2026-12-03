import React from "react";

interface BrandLogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showMarkOnly?: boolean;
  subtitle?: string;
}

/**
 * Custom architectural folio emblem and typographic lockup for E-KİTABXANA.
 * Designed specifically for institutional educational identity.
 */
export function BrandLogo({
  variant = "dark",
  size = "md",
  showMarkOnly = false,
  subtitle,
}: BrandLogoProps) {
  const isLight = variant === "light";

  const boxSize =
    size === "sm"
      ? "w-9 h-9"
      : size === "lg"
      ? "w-12 h-12"
      : "w-10 h-10";

  const titleClass =
    size === "sm"
      ? "text-sm tracking-[0.14em]"
      : size === "lg"
      ? "text-xl sm:text-2xl tracking-[0.16em]"
      : "text-base tracking-[0.15em]";

  return (
    <div className="inline-flex items-center gap-3 select-none">
      {/* Bespoke Folio & Arch Mark */}
      <div
        className={`${boxSize} flex-shrink-0 flex items-center justify-center rounded-sm border transition-colors ${
          isLight
            ? "bg-[#38205C] border-[#A88BD7]/40 text-[#FFFFFF]"
            : "bg-[#24123F] border-[#59358C]/30 text-[#FFFFFF]"
        }`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5"
          aria-hidden="true"
        >
          {/* Architectural outer frame */}
          <path
            d="M6 7.5C6 6.67157 6.67157 6 7.5 6H15.5V25.5H8.5C7.11929 25.5 6 24.3807 6 23V7.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M26 7.5C26 6.67157 25.3284 6 24.5 6H16.5V25.5H23.5C24.8807 25.5 26 24.3807 26 23V7.5Z"
            stroke="#D8C9EF"
            strokeWidth="1.6"
          />
          {/* Inner folio page lines */}
          <path
            d="M9.5 11H12.5M9.5 14.5H12.5M19.5 11H22.5M19.5 14.5H22.5"
            stroke="#A88BD7"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Spine accent */}
          <path
            d="M16 4.5V27.5"
            stroke="#D8C9EF"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!showMarkOnly && (
        <div className="flex flex-col text-left">
          <span
            className={`font-display font-bold uppercase leading-none ${titleClass} ${
              isLight ? "text-[#FFFFFF]" : "text-[#24123F]"
            }`}
          >
            E-KİTABXANA
          </span>
          {subtitle && (
            <span
              className={`mt-1 text-[11px] font-medium leading-tight tracking-normal ${
                isLight ? "text-[#D8C9EF]" : "text-[#756B82]"
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
