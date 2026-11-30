import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

const variants = {
  primary: "bg-primary-dark text-white hover:bg-blue-700",
  secondary: "bg-bg-card border border-bg-border text-text hover:bg-bg-hover",
  ghost: "bg-transparent text-text-muted hover:text-text hover:bg-white/5",
  outline: "bg-transparent border border-primary/50 text-primary-light hover:bg-primary/10",
  danger: "bg-danger/10 border border-danger/30 text-danger hover:bg-danger/20",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
  icon: "p-2.5",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  loading = false,
  disabled = false,
  icon: Icon,
  iconPosition = "left",
  ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {!loading && Icon && iconPosition === "left" && <Icon size={16} />}
      {children}
      {!loading && Icon && iconPosition === "right" && <Icon size={16} />}
    </button>
  );
}
