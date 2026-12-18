/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Icon } from "@iconify/react";
import * as LucideSymbols from "lucide-react";

interface CmsIconProps {
  name: string;
  className?: string;
  size?: number;
}

export const CmsIcon: React.FC<CmsIconProps> = ({ name, className = "", size = 20 }) => {
  if (!name) return null;

  // Render text emojis directly
  const trimmed = name.trim();
  if (trimmed.length <= 2 && /\p{Emoji}/u.test(trimmed)) {
    return <span className={`inline-flex items-center justify-center ${className}`} style={{ fontSize: `${size}px` }}>{trimmed}</span>;
  }

  // Check if it has an Iconify library prefix
  const hasPrefix = trimmed.includes(":");
  if (hasPrefix) {
    return (
      <Icon
        icon={trimmed}
        className={className}
        width={size}
        height={size}
        style={{ width: size, height: size }}
      />
    );
  }

  // Fallback to local Lucide icons if it's just a capital/camelCase name like "Home" or "User"
  const lucideKey = (trimmed.charAt(0).toUpperCase() + trimmed.slice(1)) as keyof typeof LucideSymbols;
  const LucideIconComponent = LucideSymbols[lucideKey] as any;

  if (LucideIconComponent) {
    return <LucideIconComponent className={className} size={size} />;
  }

  // Absolute fallback: try standard lucide prefix
  return (
    <Icon
      icon={`lucide:${trimmed.toLowerCase()}`}
      className={className}
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  );
};
