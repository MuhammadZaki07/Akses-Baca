import React from "react";
import { cn } from "../../utils/cn";

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div
    className={cn(
      "rounded-xl border border-slate-200 bg-white text-slate-900 p-5 sm:p-6",
      className
    )}
    {...props}
  >
    {children}
  </div>
);

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "success" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-indigo-600 hover:bg-indigo-700 text-white border border-transparent",
  secondary: "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200",
  outline: "bg-white hover:bg-slate-50 text-slate-800 border border-slate-200",
  ghost: "bg-transparent hover:bg-slate-100 text-slate-700 border border-transparent",
  success: "bg-emerald-600 hover:bg-emerald-700 text-white border border-transparent",
  danger: "bg-red-600 hover:bg-red-700 text-white border border-transparent",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-[38px] px-3 py-1.5 text-sm",
  md: "min-h-[44px] px-4 py-2 text-sm sm:text-base",
  lg: "min-h-[54px] px-5 py-3 text-base sm:text-lg",
};

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  children,
  ...props
}) => (
  <button
    type={type}
    className={cn(
      "rounded-lg font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap",
      BUTTON_VARIANTS[variant],
      BUTTON_SIZES[size],
      className
    )}
    {...props}
  >
    {children}
  </button>
);

type BadgeVariant = "neutral" | "indigo" | "emerald" | "amber" | "red";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "neutral",
  className,
  children,
  ...props
}) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold",
      BADGE_VARIANTS[variant],
      className
    )}
    {...props}
  >
    {children}
  </span>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className,
  ...props
}) => (
  <input
    className={cn(
      "w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600",
      className
    )}
    {...props}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className,
  ...props
}) => (
  <textarea
    className={cn(
      "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-600",
      className
    )}
    {...props}
  />
);
