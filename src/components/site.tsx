import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { goToSection, navigate, useApp } from "../store";
import { Logo, InstagramIcon, TiktokIcon, XIcon, YoutubeIcon, LinkedinIcon } from "./icons";
import { Button, cx } from "./ui";

const NAV = [
  { label: "Features", action: () => goToSection("features"), path: undefined as string | undefined },
  { label: "Templates", action: () => goToSection("templates"), path: undefined as string | undefined },
];

export function SiteNav({ current }: { current: string }) {
  const { user } = useApp();
  const home = current === "/" || current === "/about" || current === "/privacy";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header
      className={cx(
        "sticky top-0 z-50 transition-colors duration-200",
        home
          ? "home-nav border-b-0 bg-transparent pointer-events-none"
          : scrolled || open
            ? "border-b border-line bg-paper/95 shadow-[0_4px_20px_-14px_rgba(10,20,36,0.16)]"
            : "border-b border-transparent",
      )}
    >
      <nav className="pointer-events-auto mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-10">
          <button onClick={() => navigate("/")} aria-label="Shob Link home">
            {home ? <Logo tone="ink" dot="#14B8A6" /> : <Logo />}
          </button>
          <div className="hidden items-center gap-7 md:flex">
            {NAV.map((n) => (
              <button
                key={n.label}
                onClick={n.action}
                className={cx(
                  "text-[14px] transition hover:text-ink",
                  n.path === current ? "font-medium text-ink" : "text-ink-3",
                )}
              >
                {n.label}
              </button>
            ))}
          </div>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Button
              variant="dark"
              className={home ? "home-nav-cta" : undefined}
              onClick={() => navigate("/dashboard/overview")}
            >
              Dashboard
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="md" onClick={() => navigate("/login")}>
                Log in
              </Button>
              <Button
                variant="dark"
                className={home ? "home-nav-cta" : undefined}
                onClick={() => navigate("/signup")}
              >
                Get started free
              </Button>
            </>
          )}
        </div>
        <button
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="-mr-2 grid size-11 place-items-center rounded-full text-ink md:hidden"
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </nav>

      {open && (
        <div className="pointer-events-auto fixed inset-x-0 top-16 bottom-0 z-50 flex flex-col overflow-y-auto bg-paper px-5 pt-4 pb-6 md:hidden">
          {NAV.map((n, i) => (
            <button
              key={n.label}
              onClick={() => {
                setOpen(false);
                n.action();
              }}
              className="animate-fade-up flex items-center justify-between border-b border-line py-5 text-left text-[34px] font-semibold tracking-display text-ink"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              {n.label}
              <ArrowUpRight className="size-6 text-ink-4" />
            </button>
          ))}
          <div className="mt-auto grid gap-2 pt-8">
            {user ? (
              <Button
                size="xl"
                variant="dark"
                onClick={() => {
                  setOpen(false);
                  navigate("/dashboard/overview");
                }}
              >
                Dashboard
              </Button>
            ) : (
              <>
                <Button
                  size="xl"
                  variant="dark"
                  onClick={() => {
                    setOpen(false);
                    navigate("/signup");
                  }}
                >
                  Get started free
                </Button>
                <Button
                  size="xl"
                  variant="secondary"
                  onClick={() => {
                    setOpen(false);
                    navigate("/login");
                  }}
                >
                  Log in
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const { toast } = useApp();
  const cols = [
    {
      title: "Product",
      items: [
        ["Features", () => goToSection("features")],
        ["Templates", () => goToSection("templates")],
        ["Analytics", () => goToSection("analytics")],
      ],
    },
    {
      title: "Company",
      items: [
        ["About", () => navigate("/about")],
        ["Privacy", () => navigate("/privacy")],
        [
          "Contact",
          () =>
            window.open(
              "https://mail.google.com/mail/?view=cm&fs=1&to=tanvirrafi990@gmail.com&su=Shob%20Link%20Inquiry",
              "_blank",
              "noopener,noreferrer",
            ),
        ],
      ],
    },
  ] as const;
  return (
    <footer className="overflow-hidden bg-ink text-white">
      <div className="mx-auto max-w-[1320px] px-5 pt-20 sm:px-8">
        <div className="grid gap-14 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-white/55">
              The link-in-bio for creators who care how things look.
            </p>
            <form
              className="mt-8 flex max-w-sm items-center gap-2 border-b border-white/20 pb-2 focus-within:border-white/60"
              onSubmit={(e) => {
                e.preventDefault();
                toast("Thanks! You’re on the creator newsletter.");
                (e.currentTarget as HTMLFormElement).reset();
              }}
            >
              <input
                aria-label="Email address"
                type="email"
                required
                placeholder="Your email for the monthly letter"
                className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-white outline-none placeholder:text-white/35"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="grid size-9 place-items-center rounded-full bg-white text-ink transition hover:bg-lime"
              >
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>
          <div className="grid grid-cols-2 gap-10">
            {cols.map((c) => (
              <div key={c.title}>
                <p className="font-mono text-[11px] tracking-[.08em] text-white/40 uppercase">
                  {c.title}
                </p>
                <ul className="mt-5 space-y-3">
                  {c.items.map(([label, fn]) => (
                    <li key={label}>
                      <button
                        onClick={() => (fn ? fn() : toast(`${label} is coming soon`))}
                        className="text-[15px] text-white/75 transition hover:text-white"
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-20 flex flex-col-reverse items-start justify-between gap-6 border-t border-white/10 py-7 sm:flex-row sm:items-center">
          <p className="font-mono text-xs text-white/40">
            © 2025 Shob Link Inc. — Made in Dhaka & everywhere
          </p>
          <div className="flex gap-1">
            {[InstagramIcon, TiktokIcon, YoutubeIcon, XIcon, LinkedinIcon].map((I, i) => (
              <button
                key={i}
                aria-label="Shob Link social"
                onClick={() => toast("Follow us @shoblink")}
                className="grid size-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <I className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div
        className="pointer-events-none mx-auto -mb-[0.2em] max-w-[1320px] px-3 select-none"
        aria-hidden
      >
        <p className="text-[24vw] leading-[.78] font-semibold tracking-[-0.07em] text-brand-500 xl:text-[310px]">
          shoblink
        </p>
      </div>
    </footer>
  );
}
