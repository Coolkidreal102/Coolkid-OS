"use client";

import { Globe } from "lucide-react";
import { ICONS } from "@/lib/webapps";

/**
 * Renders the lucide icon for a store package.
 * Module-level component so hooks lint rules stay happy.
 */
export function PkgGlyph({
  pkg,
  size,
  className,
}: {
  pkg: { icon: string };
  size: number;
  className?: string;
}) {
  const Icon = ICONS[pkg.icon] ?? Globe;
  return <Icon size={size} className={className} />;
}
