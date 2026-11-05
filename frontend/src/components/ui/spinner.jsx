import React from "react";
import { Badge } from "./badge";

export function Spinner({
  className = "",
  size = "default",
  "data-icon": dataIcon,
  style = {},
  ...props
}) {
  const sizeClass =
    size === "xs"
      ? "size-3"
      : size === "sm"
      ? "size-3.5"
      : size === "lg"
      ? "size-6"
      : size === "xl"
      ? "size-8"
      : dataIcon === "inline-start"
      ? "size-3.5 mr-1.5"
      : "size-4";

  return (
    <svg
      className={`animate-spin shrink-0 inline-block text-current ${sizeClass} ${className}`}
      style={{
        animation: "spin 1s linear infinite",
        ...style,
      }}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      data-icon={dataIcon}
      aria-hidden="true"
      {...props}
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3.5"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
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

export default Spinner;
