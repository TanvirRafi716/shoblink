import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------- Button ----------
type Variant = "primary" | "dark" | "secondary" | "ghost" | "soft" | "coral" | "white" | "lime";
type Size = "sm" | "md" | "lg" | "xl";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-r from-[#0FB5A4] via-[#1F9BF0] to-[#2F6BFF] text-white shadow-[0_10px_24px_-10px_rgba(31,155,240,0.65)] hover:brightness-105 hover:-translate-y-0.5",
  dark: "btn-dark bg-[#0A1424] text-white shadow-[0_10px_24px_-12px_rgba(10,20,36,0.6)] hover:bg-[#162338] hover:-translate-y-0.5",
  secondary:
    "btn-secondary bg-white/90 text-ink ring-1 ring-inset ring-white/95 shadow-[0_4px_14px_-8px_rgba(16,48,90,0.22),inset_0_1px_0_#fff] hover:bg-white hover:-translate-y-0.5",
  ghost: "text-ink-2 hover:bg-white/70 hover:text-ink",
  soft: "btn-soft bg-[#0A1424]/[.05] text-ink hover:bg-[#0A1424]/[.09]",
  coral: "bg-coral text-white shadow-[0_10px_22px_-10px_rgba(244,63,94,0.55)] hover:bg-[#e11d48]",
  white: "bg-white text-[#0a1424] shadow-[0_10px_28px_-12px_rgba(10,20,36,0.3)] hover:bg-white/95 hover:-translate-y-0.5",
  lime: "bg-lime text-[#0a1424] hover:bg-[#2dd4bf]",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[13px] gap-1.5",
  md: "h-10 px-4.5 text-sm gap-2",
  lg: "h-12 px-6 text-[15px] gap-2",
  xl: "h-14 px-7 text-base gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold whitespace-nowrap transition-[transform,background-color,color,border-color,box-shadow,filter] duration-150 active:scale-[.97] disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
export function IconButton({
  className,
  label,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <Tooltip label={label}>
      <button
        aria-label={label}
        className={cx(
          "grid size-8 place-items-center rounded-lg text-ink-3 transition hover:bg-black/[.05] hover:text-ink",
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    </Tooltip>
  );
}

// ---------- Toggle ----------
export function Toggle({
  checked,
  onChange,
  label,
  size = "md",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  size?: "sm" | "md";
}) {
  const s =
    size === "sm"
      ? { w: "w-8 h-[18px]", k: "size-3.5", on: "translate-x-[14px]" }
      : { w: "w-11 h-6", k: "size-5", on: "translate-x-5" };
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cx(
        "relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-all duration-200",
        s.w,
        checked ? "bg-gradient-to-r from-[#14B8A6] to-[#2F7BFF]" : "bg-[#D5DFEB]",
      )}
    >
      <span
        className={cx(
          "rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.2)] transition-transform duration-200",
          s.k,
          checked && s.on,
        )}
      />
    </button>
  );
}

// ---------- Tabs ----------
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  className,
  size = "md",
  variant = "segmented",
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: ReactNode; icon?: ReactNode }[];
  className?: string;
  size?: "sm" | "md";
  variant?: "segmented" | "underline";
}) {
  if (variant === "underline")
    return (
      <div
        role="tablist"
        className={cx(
          "flex flex-wrap items-center gap-1 rounded-2xl border border-white/95 bg-white/82 p-1.5 shadow-[inset_0_1px_0_#fff,0_10px_28px_-18px_rgba(16,48,90,0.2)]",
          className,
        )}
      >
        {items.map((it) => (
          <button
            key={it.value}
            role="tab"
            aria-selected={value === it.value}
            onClick={() => onChange(it.value)}
            className={cx(
              "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer",
              value === it.value
                ? "bg-[#0A1424] text-white shadow-[0_8px_20px_-8px_rgba(10,20,36,0.55)]"
                : "text-ink-3 hover:bg-white hover:text-ink",
            )}
          >
            {it.icon}
            {it.label}
          </button>
        ))}
      </div>
    );
  return (
    <div
      role="tablist"
      className={cx(
        "dash-tabs inline-flex items-center gap-0.5 rounded-full border border-white/90 bg-white/75 p-1 shadow-[inset_0_1px_0_#fff]",
        className,
      )}
    >
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cx(
            "inline-flex items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-all cursor-pointer",
            size === "sm" ? "h-7 px-3 text-xs" : "h-8 px-3.5 text-[13px]",
            value === it.value
              ? "bg-white text-ink shadow-[0_4px_12px_-4px_rgba(16,48,90,0.22)]"
              : "text-ink-3 hover:text-ink",
          )}
        >
          {it.icon}
          {it.label}
        </button>
      ))}
    </div>
  );
}

// ---------- Inputs ----------
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-ink-2">
        {label}
        {hint && <span className="text-xs font-medium text-ink-3">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-2xl border border-[#DCE5F1] bg-white/85 px-3.5 text-sm text-ink placeholder:text-ink-4 shadow-[inset_0_1px_2px_rgba(16,48,90,0.03)] transition outline-none focus:border-[#38BDF8] focus:bg-white focus:ring-4 focus:ring-[#38BDF8]/15";

export function Input({
  className,
  icon,
  prefix,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode; prefix?: string }) {
  if (icon || prefix)
    return (
      <div
        className={cx(
          "flex h-11 items-center rounded-2xl border border-[#DCE5F1] bg-white/85 shadow-[inset_0_1px_2px_rgba(16,48,90,0.03)] transition focus-within:border-[#38BDF8] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#38BDF8]/15",
          className,
        )}
      >
        {icon && <span className="pl-3.5 text-ink-3">{icon}</span>}
        {prefix && <span className="pl-3.5 text-sm text-ink-3">{prefix}</span>}
        <input
          className={cx(
            "h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-4",
            prefix ? "pr-2.5 pl-0.5" : "px-2.5",
          )}
          {...rest}
        />
      </div>
    );
  return <input className={cx(inputCls, "h-11", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea className={cx(inputCls, "resize-none py-3 leading-relaxed", className)} {...rest} />
  );
}

// ---------- Dropdown / Select ----------
export function Select<T extends string>({
  value,
  onChange,
  options,
  className,
  icon,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
  className?: string;
  icon?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const current = options.find((o) => o.value === value);
  return (
    <div ref={ref} className={cx("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 w-full items-center gap-2 rounded-full border border-line bg-white px-3.5 text-[13px] font-medium text-ink transition hover:border-[#d6d4cd]"
      >
        {icon && <span className="text-ink-3">{icon}</span>}
        {current?.icon}
        <span className="flex-1 truncate text-left whitespace-nowrap">{current?.label}</span>
        <ChevronDown className={cx("size-4 text-ink-3 transition", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          role="listbox"
          className="animate-pop absolute right-0 z-40 mt-1.5 min-w-full overflow-hidden rounded-xl border border-line bg-white p-1 shadow-[0_12px_32px_-12px_rgba(20,20,30,.22)]"
        >
          {options.map((o) => (
            <li key={o.value}>
              <button
                role="option"
                aria-selected={o.value === value}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] whitespace-nowrap transition hover:bg-black/[.04]",
                  o.value === value ? "font-medium text-ink" : "text-ink-2",
                )}
              >
                {o.icon}
                <span className="flex-1">{o.label}</span>
                {o.value === value && <Check className="size-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------- Modal ----------
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="animate-fade-up absolute inset-0 bg-[#0A1424]/50"
        style={{ animationDuration: ".15s" }}
        onClick={onClose}
      />
      <div
        className={cx(
          "animate-pop relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/90 bg-white shadow-[0_32px_90px_-24px_rgba(10,20,36,0.45)] sm:rounded-[28px]",
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
          </div>
          <button
            aria-label="Close"
            onClick={onClose}
            className="grid size-8 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-black/[.05] hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-line px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

// ---------- Tooltip ----------
export function Tooltip({
  label,
  children,
  side = "top",
}: {
  label: string;
  children: ReactNode;
  side?: "top" | "bottom";
}) {
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={cx(
          "pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-[11px] font-medium whitespace-nowrap text-white opacity-0 transition duration-150 group-hover/tt:opacity-100 group-focus-within/tt:opacity-100",
          side === "top"
            ? "bottom-full mb-2 translate-y-1 group-hover/tt:translate-y-0"
            : "top-full mt-2 -translate-y-1 group-hover/tt:translate-y-0",
        )}
      >
        {label}
      </span>
    </span>
  );
}

// ---------- Badge ----------
const badgeTones = {
  brand: "bg-brand-50 text-brand-700",
  blue: "bg-electric-50 text-[#2d5fe0]",
  coral: "bg-coral-50 text-[#d9483f]",
  mint: "bg-mint-50 text-[#0e8a60]",
  sun: "bg-sun-50 text-[#9a6a00]",
  dark: "bg-ink text-white",
  gray: "bg-black/[.05] text-ink-3",
  lime: "bg-lime text-ink",
};
export function Badge({
  tone = "brand",
  children,
  className,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

// ---------- Card ----------
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cx(
        "dash-card rounded-[24px] border border-white/95 bg-white/94 shadow-[inset_0_1px_0_rgba(255,255,255,0.98),0_2px_6px_-2px_rgba(16,48,90,0.06),0_14px_34px_-22px_rgba(16,48,90,0.18)] [contain:layout_style]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] text-ink-3">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/** Small mono section label, e.g. "01 / Features". */
export function Eyebrow({
  children,
  className,
  tone = "brand",
  index,
}: {
  children: ReactNode;
  className?: string;
  tone?: "brand" | "light";
  index?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 font-mono text-[12px] tracking-[.08em] uppercase",
        tone === "brand" ? "text-ink-3" : "text-white/60",
        className,
      )}
    >
      {index && <span className={tone === "brand" ? "text-brand-500" : "text-lime"}>{index}</span>}
      {index && <span className="opacity-40">/</span>}
      {children}
    </span>
  );
}

export function MonoLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("font-mono text-[11px] tracking-[.06em] text-ink-3 uppercase", className)}>
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid h-5 min-w-5 place-items-center rounded border border-line bg-white px-1 font-mono text-[10px] text-ink-3">
      {children}
    </kbd>
  );
}

export function Avatar({
  src,
  size = 40,
  ring,
  className,
  alt = "",
}: {
  src: string;
  size?: number;
  ring?: boolean;
  className?: string;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials =
    (alt || "SL")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "S";

  if (!src || failed) {
    return (
      <span
        aria-label={alt}
        style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
        className={cx(
          "inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#14b8a6] font-semibold text-white",
          ring && "ring-2 ring-white",
          className,
        )}
      >
        {initials}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={cx(
        "shrink-0 rounded-full bg-line object-cover",
        ring && "ring-2 ring-white",
        className,
      )}
    />
  );
}
