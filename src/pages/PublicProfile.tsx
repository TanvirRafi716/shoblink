import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Copy, LayoutDashboard, Share2 } from "lucide-react";
import { CREATORS, creatorPage } from "../data/sample";
import { navigate, useApp } from "../store";
import { api, safeHref } from "../lib/api";
import { validateHandle } from "../lib/handles";
import { ProfileView, isLightColor } from "../components/profile";
import { Logo, LogoMark } from "../components/icons";
import { Button, Modal, cx } from "../components/ui";
import { RealQr } from "../components/QrCode";
import type { LinkItem, ProfileConfig, ProfileContent } from "../types";

export default function PublicProfile({ handle }: { handle: string }) {
  const app = useApp();
  const normalizedHandle = handle.trim().toLowerCase();
  const handleError = validateHandle(handle);
  const invalidHandle = handleError !== null;

  const own = Boolean(!invalidHandle && app.user && normalizedHandle === app.profile.username);
  const localBase = useMemo(() => {
    if (invalidHandle) return null;
    if (own) return { profile: app.profile, links: app.links, content: undefined as ProfileContent | undefined };
    const c = CREATORS.find((x) => x.handle === normalizedHandle);
    return c ? creatorPage(c) : null;
  }, [invalidHandle, own, normalizedHandle, app.profile, app.links]);

  const [remoteBase, setRemoteBase] = useState<{
    profile: ProfileConfig;
    links: LinkItem[];
    content?: ProfileContent;
  } | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(!localBase && !invalidHandle);

  useEffect(() => {
    if (localBase || invalidHandle) {
      setRemoteBase(null);
      setLoadingRemote(false);
      return;
    }
    let active = true;
    setLoadingRemote(true);
    api
      .getPublicProfile(normalizedHandle)
      .then((res) => {
        if (active) {
          setRemoteBase({ profile: res.profile, links: res.links });
        }
      })
      .catch(() => {
        if (active) setRemoteBase(null);
      })
      .finally(() => {
        if (active) setLoadingRemote(false);
      });
    return () => {
      active = false;
    };
  }, [normalizedHandle, localBase, invalidHandle]);

  const base = localBase ?? remoteBase;
  const trackedHandleRef = useRef<string | null>(null);

  // Track every public profile view (both visitors and owner) exactly once per handle
  useEffect(() => {
    if (invalidHandle || !base) return;
    if (trackedHandleRef.current === normalizedHandle) return;
    trackedHandleRef.current = normalizedHandle;
    api.trackView(normalizedHandle);
  }, [invalidHandle, base, normalizedHandle]);

  // Dynamic SEO title & meta for proper indexing of shoblink.me/{handle}
  useEffect(() => {
    if (invalidHandle) {
      document.title = "Page not found | Shob Link";
      return () => {
        document.title = "Shob Link — One link for everything you make";
      };
    }
    if (!base) {
      document.title = `@${normalizedHandle} | Shob Link`;
      return () => {
        document.title = "Shob Link — One link for everything you make";
      };
    }
    document.title = `${base.profile.name} (@${base.profile.username}) | Shob Link`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && base.profile.bio) {
      metaDesc.setAttribute("content", base.profile.bio);
    }
    return () => {
      document.title = "Shob Link — One link for everything you make";
    };
  }, [base, normalizedHandle, invalidHandle]);

  const [share, setShare] = useState(false);

  if (loadingRemote)
    return (
      <div className="grid min-h-screen place-items-center bg-lavender px-6 text-center">
        <p className="text-sm text-ink-3">Loading shoblink.me/{normalizedHandle}...</p>
      </div>
    );

  if (invalidHandle)
    return (
      <div className="grid min-h-screen place-items-center bg-lavender px-6 text-center">
        <div className="max-w-md">
          <LogoMark className="mx-auto size-14" />
          <h1 className="mt-6 text-4xl font-semibold tracking-display sm:text-5xl">
            Page not found
          </h1>
          <p className="mt-3 text-ink-3">
            That URL isn&apos;t a valid Shob Link username. Usernames must be 2–30 characters using letters, numbers, hyphens, underscores, or dots.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={() => navigate("/")}>Back to home</Button>
            <Button variant="secondary" onClick={() => navigate("/signup")}>
              Create your Shob Link
            </Button>
          </div>
        </div>
      </div>
    );

  if (!base)
    return (
      <div className="grid min-h-screen place-items-center bg-lavender px-6 text-center">
        <div className="max-w-md">
          <LogoMark className="mx-auto size-14" />
          <h1 className="mt-6 text-4xl font-semibold tracking-display sm:text-5xl">
            This page doesn&apos;t exist… yet
          </h1>
          <p className="mt-2 break-words text-ink-3">
            shoblink.me/{normalizedHandle} is available. Claim it before someone else does.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={() => navigate(`/signup?handle=${encodeURIComponent(normalizedHandle)}`)}>
              Claim this link
            </Button>
            <Button variant="secondary" onClick={() => navigate("/")}>
              Back to home
            </Button>
          </div>
        </div>
      </div>
    );

  const profile = base.profile;
  const light = profile.bgMode === "image" || isLightColor(profile.textColor);
  const chrome = light
    ? "bg-white/15 text-white ring-white/25 hover:bg-white/25"
    : "bg-white/70 text-ink ring-black/5 hover:bg-white";
  const url = `shoblink.me/${profile.username}`;

  return (
    <div className="relative min-h-screen" style={{ background: "#0d0b14" }}>
      {/* Top chrome */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 p-3 sm:p-5">
        {own ? (
          <button
            onClick={() => navigate("/dashboard/my-page")}
            className={cx(
              "flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold ring-1 transition active:scale-95 sm:px-4 cursor-pointer",
              chrome,
            )}
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Back to dashboard</span>
          </button>
        ) : (
          <div />
        )}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShare(true)}
            aria-label="Share"
            className={cx(
              "grid size-11 place-items-center rounded-full ring-1 transition active:scale-95 cursor-pointer",
              chrome,
            )}
          >
            <Share2 className="size-4" />
          </button>
          {own && (
            <button
              onClick={() => navigate("/dashboard/appearance")}
              className="hidden h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white sm:flex cursor-pointer"
            >
              <LayoutDashboard className="size-4" /> Edit page
            </button>
          )}
        </div>
      </div>

      {own && !app.published && (
        <div className="fixed top-20 left-1/2 z-40 -translate-x-1/2 rounded-full bg-sun px-4 py-1.5 font-mono text-[11px] text-ink uppercase">
          Unpublished preview — only you can see this
        </div>
      )}

      <ProfileView
        profile={profile}
        links={base.links}
        content={base.content}
        showBranding={own ? app.showBranding : true}
        className="min-h-screen"
        topInset={40}
        onLinkClick={(label, link) => {
          if (link) {
            api.trackClick(link.id);
            if (own) {
              app.setLinks((prev) =>
                prev.map((item) =>
                  item.id === link.id ? { ...item, clicks: (item.clicks || 0) + 1 } : item,
                ),
              );
            }
            const href = safeHref(link.url);
            if (href) {
              window.open(href, "_blank", "noopener,noreferrer");
              return;
            }
          }
          app.toast(`Opening “${label}”`);
        }}
      />

      {!own && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-4">
          <button
            onClick={() => navigate("/signup")}
            className="pointer-events-auto flex items-center gap-2 rounded-full bg-white py-2 pr-4 pl-2 text-sm font-medium text-ink shadow-[0_20px_50px_-15px_rgba(0,0,0,.5)] transition hover:-translate-y-0.5 cursor-pointer"
          >
            <LogoMark className="size-7" /> Create your own Shob Link
          </button>
        </div>
      )}

      <Modal
        open={share}
        onClose={() => setShare(false)}
        title="Share this page"
        description={url}
        width="max-w-md"
      >
        <div className="flex flex-col items-center rounded-2xl bg-paper p-6">
          <div className="rounded-2xl bg-white p-3 shadow-soft">
            <RealQr url={`https://${url}`} size={160} />
          </div>
          <Logo className="mt-4 scale-90" />
        </div>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(`https://${url}`).catch(() => {});
            app.toast("Link copied to clipboard");
          }}
          className="mt-4 flex h-12 w-full items-center justify-between rounded-full border border-line px-5 text-sm text-ink transition hover:border-ink/30 cursor-pointer"
        >
          {url} <Copy className="size-4 text-ink-3" />
        </button>
      </Modal>
    </div>
  );
}
