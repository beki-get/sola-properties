import React from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Shared Sola Properties logo image so the navbar, dashboard, auth pages,
 * and footer stay visually aligned without duplicating inline SVGs.
 */
export function BrandLogo({ size = 34, className }: BrandLogoProps) {
  return (
    <img
      src="/sola-logo.png"
      alt="Sola Properties logo"
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "block",
        flexShrink: 0,
      }}
    />
  );
}
