import React from "react";
import { Spinner } from "./spinner";

export function Badge({
  className = "",
  variant = "default",
  children,
  ...props
}) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#2c7eff]/40 focus:ring-offset-2 px-3 py-1 text-xs rounded-[var(--radius,1.2rem)] border select-none";

  const variants = {
    default:
      "bg-[#2c7eff] text-white border-transparent shadow-sm hover:bg-[#206ee8]",
    secondary:
      "bg-[#242626] text-gray-200 border-[#333] hover:bg-[#2B2D2D]",
    outline:
      "border-[#2D2F2F] text-gray-300 bg-transparent hover:bg-white/[0.04] hover:text-white",
    destructive:
      "bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20",
    success:
      "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20",
    blue:
      "bg-[#2c7eff]/10 text-[#2c7eff] border-[#2c7eff]/30 hover:bg-[#2c7eff]/20",
  };

  const variantStyle = variants[variant] || variants.default;

  return (
    <span className={`${baseStyles} ${variantStyle} ${className}`} {...props}>
      {children}
    </span>
  );
}

export function SpinnerBadge({
  variant = "default",
  children,
  className = "",
  ...props
}) {
  return (
    <Badge variant={variant} className={className} {...props}>
      <Spinner data-icon="inline-start" />
      {children}
    </Badge>
  );
}

export default Badge;
