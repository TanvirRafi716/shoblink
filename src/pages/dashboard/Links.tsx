import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Crown,
  Download,
  Eye,
  GripVertical,
  Image as ImageIcon,
  Lock,
  Mail,
  Pencil,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { navigate, useApp } from "../../store";
import { api } from "../../lib/api";
import { compressImageFile } from "../../lib/image";
import type { LinkItem, Platform } from "../../types";
import { PLATFORMS, PlatformIcon } from "../../components/icons";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  IconButton,
  Input,
  Modal,
  Tabs,
  Toggle,
  Tooltip,
  cx,
} from "../../components/ui";
import { PageHeader } from "./Dashboard";
import {
  ProfilePhone,
  buttonCss,
  profileBg as profileBgFor,
  radius,
} from "../../components/profile";
import { COVERS } from "../../data/images";

function extractYoutubeThumb(url: string): string {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  );
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : "";
}

const THUMBS = [
  COVERS.desk2,
  COVERS.desk,
  COVERS.gradientWarm,
  COVERS.cafe,
  COVERS.mountains,
  COVERS.stage,
  COVERS.code,
  COVERS.gaming,
];
const QUICK: Platform[] = ["instagram", "youtube", "tiktok", "spotify", "github", "shop", "email"];

export function fmtSchedule(s: string) {
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

type Filter = "all" | "active" | "hidden" | "scheduled";

export default function Links() {
  const { links, setLinks, profile, updateProfile, showBranding, isPro, toast } = useApp();
  const [editing, setEditing] = useState<LinkItem | null>(null);
  const [creating, setCreating] = useState<Platform | null>(null);
  const [deleting, setDeleting] = useState<LinkItem | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [dragId, setDragId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState(profile.featuredVideo?.url ?? "");
  const [videoTitle, setVideoTitle] = useState(profile.featuredVideo?.title ?? "");
  const [feedInput, setFeedInput] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodImg, setProdImg] = useState("");
  const [prodUrl, setProdUrl] = useState("");
  const [uploadingFeed, setUploadingFeed] = useState(false);
  const [uploadingProd, setUploadingProd] = useState(false);
  const feedFileRef = useRef<HTMLInputElement>(null);
  const prodFileRef = useRef<HTMLInputElement>(null);
  const [emailTitle, setEmailTitle] = useState(profile.emailBlock?.title ?? "Join my newsletter");
  const [emailSubtitle, setEmailSubtitle] = useState(
    profile.emailBlock?.subtitle ?? "Get updates straight to your inbox.",
  );
  const [subscribers, setSubscribers] = useState<Array<{ id: string; email: string; subscribedAt: string }>>(
    () => api.getCachedSubscribers() ?? [],
  );
  const [loadingSubs, setLoadingSubs] = useState(() => !api.getCachedSubscribers());
  const [mobilePreview, setMobilePreview] = useState(false);

  useEffect(() => {
    setVideoUrl(profile.featuredVideo?.url ?? "");
    setVideoTitle(profile.featuredVideo?.title ?? "");
  }, [profile.featuredVideo]);

  useEffect(() => {
    if (profile.emailBlock) {
      setEmailTitle(profile.emailBlock.title || "Join my newsletter");
      setEmailSubtitle(profile.emailBlock.subtitle || "Get updates straight to your inbox.");
    }
  }, [profile.emailBlock]);

  useEffect(() => {
    let active = true;
    setLoadingSubs(true);
    api
      .getSubscribers()
      .then((res) => {
        if (active) setSubscribers(res.subscribers);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSubs(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const feedGallery = profile.feedGallery ?? [];
  const products = profile.products ?? [];

  useEffect(() => {
    if (window.location.search.includes("add=1")) {
      setCreating("link");
      history.replaceState(null, "", "/dashboard/links");
    }
  }, []);

  const counts = {
    all: links.length,
    active: links.filter((l) => l.enabled).length,
    hidden: links.filter((l) => !l.enabled).length,
    scheduled: links.filter((l) => l.schedule).length,
  };
  const visible = useMemo(
    () =>
      links.filter((l) =>
        filter === "all"
          ? true
          : filter === "active"
            ? l.enabled
            : filter === "hidden"
              ? !l.enabled
              : !!l.schedule,
      ),
    [links, filter],
  );
  const totalClicks = links.reduce((a, l) => a + l.clicks, 0);

  const update = (id: string, patch: Partial<LinkItem>) =>
    setLinks((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const setFeatured = (id: string) =>
    setLinks((ls) => {
      const was = ls.find((l) => l.id === id)?.featured;
      return ls.map((l) => ({ ...l, featured: l.id === id ? !was : false }));
    });
  const move = (id: string, dir: -1 | 1) =>
    setLinks((ls) => {
      const i = ls.findIndex((l) => l.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ls.length) return ls;
      const next = [...ls];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const dragOver = (overId: string) => {
    if (!dragId || dragId === overId) return;
    setLinks((ls) => {
      const from = ls.findIndex((l) => l.id === dragId);
      const to = ls.findIndex((l) => l.id === overId);
      const next = [...ls];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const openCreate = (p: Platform) => {
    if (!isPro && links.length >= 1) {
      toast("Free plan allows 1 link — redeem a Pro coupon for unlimited links");
      navigate("/dashboard/upgrade");
      return;
    }
    setCreating(p);
  };

  return (
    <div>
      <PageHeader
        title="Links"
        sub={`${counts.active} live on your page · ${totalClicks.toLocaleString()} clicks`}
        actions={
          <Button variant="dark" onClick={() => openCreate("link")}>
            {!isPro && links.length >= 1 ? <Lock className="size-4" /> : <Plus className="size-4" />} Add link
          </Button>
        }
      />
      {!isPro && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5F1] bg-white/90 px-4 py-3 text-sm">
          <p className="flex items-center gap-2 text-ink-2">
            <Crown className="size-4 text-[#14B8A6]" />
            <span>
              <strong>Free plan:</strong> {Math.min(links.length, 1)}/1 link used. Redeem a Pro coupon for unlimited links, video, feed &amp; shop blocks.
            </span>
          </p>
          <Button size="sm" variant="dark" onClick={() => navigate("/dashboard/upgrade")}>
            Redeem coupon
          </Button>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-[#d6d4cd] p-2">
            <span className="px-3 font-mono text-[11px] text-ink-3 uppercase">Quick add</span>
            {QUICK.map((p) => (
              <Tooltip key={p} label={PLATFORMS[p].label}>
                <button
                  aria-label={`Add ${PLATFORMS[p].label} link`}
                  onClick={() => openCreate(p)}
                  className="grid size-10 place-items-center rounded-xl text-ink-2 transition hover:bg-black/[.05]"
                  style={{ color: PLATFORMS[p].color }}
                >
                  <PlatformIcon platform={p} className="size-[18px]" />
                </button>
              </Tooltip>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={filter}
              onChange={setFilter}
              items={(["all", "active", "hidden", "scheduled"] as Filter[]).map((f) => ({
                value: f,
                label: (
                  <span className="capitalize">
                    {f} <span className="ml-0.5 text-ink-3">{counts[f]}</span>
                  </span>
                ),
              }))}
            />
            <p className="hidden items-center gap-1.5 font-mono text-[11px] text-ink-4 uppercase sm:flex">
              <GripVertical className="size-3.5" /> Drag to reorder
            </p>
          </div>

          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {visible.map((l) => (
              <li
                key={l.id}
                draggable
                onDragStart={(e) => {
                  setDragId(l.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  dragOver(l.id);
                }}
                onDragEnd={() => setDragId(null)}
                className={cx(
                  "transition-all duration-150",
                  dragId === l.id && "bg-paper opacity-50",
                )}
              >
                <LinkCard
                  link={l}
                  onToggle={(v) => update(l.id, { enabled: v })}
                  onFeature={() => setFeatured(l.id)}
                  onEdit={() => setEditing(l)}
                  onDelete={() => setDeleting(l)}
                  onMove={(d) => move(l.id, d)}
                />
              </li>
            ))}
          </ul>
          {visible.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
              <p className="text-lg font-semibold">No {filter} links</p>
              <p className="mt-1 text-sm text-ink-3">Links you add will appear here.</p>
            </div>
          )}

          {/* Featured YouTube Video Block */}
          <Card className="p-5 sm:p-6">
            <CardHeader
              title="Featured YouTube video"
              icon={
                <span className="grid size-10 place-items-center rounded-xl bg-coral-50 text-coral">
                  <Video className="size-4" />
                </span>
              }
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="YouTube URL">
                <Input
                  placeholder="https://youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
              </Field>
              <Field label="Video title">
                <Input
                  placeholder="Watch my latest video"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              {profile.featuredVideo?.url && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-coral hover:text-coral"
                  onClick={() => {
                    updateProfile({ featuredVideo: null });
                    setVideoUrl("");
                    setVideoTitle("");
                    toast("Featured video removed");
                  }}
                >
                  <Trash2 className="size-3.5" /> Remove video
                </Button>
              )}
              <Button
                size="sm"
                variant="dark"
                onClick={() => {
                  if (!isPro) {
                    toast("Featured video requires Pro — redeem a coupon to unlock");
                    navigate("/dashboard/upgrade");
                    return;
                  }
                  const clean = videoUrl.trim();
                  if (!clean) {
                    updateProfile({ featuredVideo: null });
                    toast("Featured video removed");
                    return;
                  }
                  const thumb = extractYoutubeThumb(clean);
                  updateProfile({
                    featuredVideo: {
                      url: clean,
                      title: videoTitle.trim() || "Watch on YouTube",
                      thumb,
                    },
                  });
                  toast("Featured video saved");
                }}
              >
                {!isPro && <Lock className="size-3.5" />} Save video
              </Button>
            </div>
          </Card>

          {/* From My Feed (Photo Gallery) Block */}
          <Card className="p-5 sm:p-6">
            <CardHeader
              title="From my feed"
              icon={
                <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <ImageIcon className="size-4" />
                </span>
              }
            />
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                ref={feedFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  if (!isPro) {
                    toast("From my feed requires Pro — redeem a coupon to unlock");
                    navigate("/dashboard/upgrade");
                    return;
                  }
                  if (feedGallery.length >= 9) return toast("Maximum 9 feed photos allowed");
                  setUploadingFeed(true);
                  try {
                    const dataUrl = await compressImageFile(file, 800, 0.8);
                    updateProfile({ feedGallery: [...feedGallery, dataUrl] });
                    toast("Photo uploaded to feed");
                  } catch (err) {
                    toast(err instanceof Error ? err.message : "Could not upload photo");
                  } finally {
                    setUploadingFeed(false);
                  }
                }}
              />
              <Input
                placeholder="Paste image URL (https://...) or upload"
                value={feedInput}
                onChange={(e) => setFeedInput(e.target.value)}
                className="flex-1"
              />
              <Button
                size="md"
                variant="secondary"
                disabled={uploadingFeed}
                onClick={() => {
                  if (!isPro) {
                    toast("From my feed requires Pro — redeem a coupon to unlock");
                    navigate("/dashboard/upgrade");
                    return;
                  }
                  feedFileRef.current?.click();
                }}
              >
                <Upload className="size-4" /> {uploadingFeed ? "Uploading..." : "Upload"}
              </Button>
              <Button
                size="md"
                variant="dark"
                onClick={() => {
                  if (!isPro) {
                    toast("From my feed requires Pro — redeem a coupon to unlock");
                    navigate("/dashboard/upgrade");
                    return;
                  }
                  const clean = feedInput.trim();
                  if (!clean) return toast("Paste an image URL or upload a photo");
                  if (feedGallery.length >= 9) return toast("Maximum 9 feed photos allowed");
                  updateProfile({ feedGallery: [...feedGallery, clean] });
                  setFeedInput("");
                  toast("Photo added to feed");
                }}
              >
                {!isPro ? <Lock className="size-4" /> : <Plus className="size-4" />} Add URL
              </Button>
            </div>
            {feedGallery.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {feedGallery.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-paper"
                  >
                    <img src={imgUrl} alt="" className="size-full object-cover" />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => {
                        updateProfile({
                          feedGallery: feedGallery.filter((_, i) => i !== idx),
                        });
                        toast("Photo removed");
                      }}
                      className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/70 text-white opacity-90 transition hover:bg-coral cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Shop My Products Block */}
          <Card className="p-5 sm:p-6">
            <CardHeader
              title="Shop my products"
              icon={
                <span className="grid size-10 place-items-center rounded-xl bg-mint-50 text-mint">
                  <ShoppingBag className="size-4" />
                </span>
              }
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Product name">
                <Input
                  placeholder="e.g. Lightroom Preset Pack"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                />
              </Field>
              <Field label="Price">
                <Input
                  placeholder="e.g. $19 or ৳500"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                />
              </Field>
              <Field label="Product image">
                <div className="flex gap-2">
                  <input
                    ref={prodFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      setUploadingProd(true);
                      try {
                        const dataUrl = await compressImageFile(file, 600, 0.82);
                        setProdImg(dataUrl);
                        toast("Product photo ready");
                      } catch (err) {
                        toast(err instanceof Error ? err.message : "Could not process image");
                      } finally {
                        setUploadingProd(false);
                      }
                    }}
                  />
                  <Input
                    placeholder="https://... or upload"
                    value={prodImg.startsWith("data:") ? "Uploaded photo ready" : prodImg}
                    readOnly={prodImg.startsWith("data:")}
                    onChange={(e) => setProdImg(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={uploadingProd}
                    onClick={() => prodFileRef.current?.click()}
                  >
                    <Upload className="size-4" /> {uploadingProd ? "..." : "Upload"}
                  </Button>
                  {prodImg.startsWith("data:") && (
                    <IconButton label="Clear uploaded photo" onClick={() => setProdImg("")}>
                      <X className="size-4 text-ink-3" />
                    </IconButton>
                  )}
                </div>
              </Field>
              <Field label="Buy / Checkout link">
                <Input
                  placeholder="https://..."
                  value={prodUrl}
                  onChange={(e) => setProdUrl(e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-4 flex justify-end">
              <Button
                size="sm"
                variant="dark"
                onClick={() => {
                  if (!isPro) {
                    toast("Shop products require Pro — redeem a coupon to unlock");
                    navigate("/dashboard/upgrade");
                    return;
                  }
                  if (!prodName.trim()) return toast("Enter a product name");
                  const next = [
                    ...products,
                    {
                      id: `prd_${Date.now()}`,
                      name: prodName.trim(),
                      price: prodPrice.trim() || "Free",
                      img: prodImg.trim() || COVERS.desk2,
                      url: prodUrl.trim(),
                    },
                  ];
                  updateProfile({ products: next });
                  setProdName("");
                  setProdPrice("");
                  setProdImg("");
                  setProdUrl("");
                  toast("Product added");
                }}
              >
                {!isPro ? <Lock className="size-4" /> : <Plus className="size-4" />} Add product
              </Button>
            </div>

            {products.length > 0 && (
              <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
                {products.map((pr, idx) => (
                  <li
                    key={pr.id || `${pr.name}-${idx}`}
                    className="flex items-center gap-3 px-3.5 py-2.5"
                  >
                    <img
                      src={pr.img || COVERS.desk2}
                      alt={pr.name}
                      className="size-11 shrink-0 rounded-xl object-cover bg-paper"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{pr.name}</p>
                      <p className="truncate text-xs text-ink-3">
                        {pr.price} {pr.url ? `· ${pr.url}` : ""}
                      </p>
                    </div>
                    <IconButton
                      label="Delete product"
                      onClick={() => {
                        updateProfile({
                          products: products.filter((_, i) => i !== idx),
                        });
                        toast("Product removed");
                      }}
                    >
                      <Trash2 className="size-4 text-coral" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Email Subscriber Collector Block */}
          <Card className="p-5 sm:p-6">
            <CardHeader
              title="Email sign-up"
              subtitle="Collect newsletter subscribers directly on your public page"
              icon={
                <span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Mail className="size-4" />
                </span>
              }
              action={
                <Toggle
                  checked={Boolean(profile.emailBlock?.enabled)}
                  onChange={(checked) => {
                    if (!isPro && checked) {
                      toast("Email collector requires Pro — redeem a coupon to unlock");
                      navigate("/dashboard/upgrade");
                      return;
                    }
                    updateProfile({
                      emailBlock: checked
                        ? {
                            enabled: true,
                            title: emailTitle.trim() || "Join my newsletter",
                            subtitle: emailSubtitle.trim() || "Get updates straight to your inbox.",
                          }
                        : null,
                    });
                    toast(checked ? "Email sign-up enabled" : "Email sign-up hidden");
                  }}
                  label="Enable email sign-up block"
                />
              }
            />

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Heading">
                <Input
                  placeholder="Join my newsletter"
                  value={emailTitle}
                  onChange={(e) => setEmailTitle(e.target.value)}
                />
              </Field>
              <Field label="Subtitle">
                <Input
                  placeholder="Get updates straight to your inbox."
                  value={emailSubtitle}
                  onChange={(e) => setEmailSubtitle(e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-ink-3">
                {loadingSubs
                  ? "Loading subscribers..."
                  : `${subscribers.length} subscriber${subscribers.length === 1 ? "" : "s"} collected`}
              </span>
              <div className="flex items-center gap-2">
                {subscribers.length > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const csv = [
                        "email,subscribed_at",
                        ...subscribers.map(
                          (s) => `"${s.email.replace(/"/g, '""')}","${s.subscribedAt}"`,
                        ),
                      ].join("\n");
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `shoblink-${profile.username || "subscribers"}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast("Subscribers exported as CSV");
                    }}
                  >
                    <Download className="size-3.5" /> Export CSV
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="dark"
                  onClick={() => {
                    if (!isPro) {
                      toast("Email collector requires Pro — redeem a coupon to unlock");
                      navigate("/dashboard/upgrade");
                      return;
                    }
                    updateProfile({
                      emailBlock: {
                        enabled: true,
                        title: emailTitle.trim() || "Join my newsletter",
                        subtitle: emailSubtitle.trim() || "Get updates straight to your inbox.",
                      },
                    });
                    toast("Email sign-up block saved");
                  }}
                >
                  {!isPro && <Lock className="size-3.5" />} Save block
                </Button>
              </div>
            </div>

            {subscribers.length > 0 && (
              <ul className="mt-4 max-h-52 divide-y divide-line overflow-y-auto rounded-2xl border border-line">
                {subscribers.map((sub) => (
                  <li key={sub.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{sub.email}</p>
                      <p className="text-[11px] text-ink-3">
                        {new Date(sub.subscribedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <IconButton
                      label="Remove subscriber"
                      onClick={async () => {
                        try {
                          await api.deleteSubscriber(sub.id);
                          setSubscribers((prev) => prev.filter((s) => s.id !== sub.id));
                          toast("Subscriber removed");
                        } catch {
                          toast("Could not remove subscriber");
                        }
                      }}
                    >
                      <Trash2 className="size-3.5 text-coral" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="hidden xl:block">
          <Card className="sticky top-20 overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <CardHeader title="Preview" />
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3 uppercase">
                <span className="size-1.5 animate-pulse rounded-full bg-mint" /> Live
              </span>
            </div>
            <div className="flex justify-center bg-lilac px-5 py-7">
              <ProfilePhone
                profile={profile}
                links={links}
                width={256}
                showBranding={showBranding}
                onLinkClick={(t) => toast(`Preview: “${t}”`)}
              />
            </div>
          </Card>
        </div>

        {/* Floating Live Preview button & modal for mobile/tablet */}
        <button
          type="button"
          onClick={() => setMobilePreview(true)}
          className="fixed right-4 bottom-20 z-30 inline-flex h-11 items-center gap-2 rounded-full bg-[#0A1424] px-4 text-xs font-semibold text-white shadow-[0_12px_30px_-8px_rgba(10,20,36,0.6)] active:scale-95 transition xl:hidden cursor-pointer"
        >
          <Eye className="size-4 text-[#2DD4BF]" /> Live preview
        </button>

        <Modal
          open={mobilePreview}
          onClose={() => setMobilePreview(false)}
          title="Live preview"
          width="max-w-sm"
        >
          <div className="flex justify-center py-2">
            <ProfilePhone
              profile={profile}
              links={links}
              width={260}
              showBranding={showBranding}
              onLinkClick={(t) => toast(`Preview: “${t}”`)}
            />
          </div>
        </Modal>

        <LinkEditor
          key={editing?.id ?? creating ?? "closed"}
          open={!!editing || !!creating}
          initial={editing}
          platform={creating ?? undefined}
          onClose={() => {
            setEditing(null);
            setCreating(null);
          }}
          onSave={(item) => {
            if (editing) {
              setLinks((ls) =>
                ls.map((l) =>
                  l.id === item.id ? item : item.featured ? { ...l, featured: false } : l,
                ),
              );
              toast("Link updated");
            } else {
              setLinks((ls) => [
                item,
                ...ls.map((l) => (item.featured ? { ...l, featured: false } : l)),
              ]);
              toast("Link added to your page");
            }
            setEditing(null);
            setCreating(null);
          }}
        />

        <Modal
          open={!!deleting}
          onClose={() => setDeleting(null)}
          title="Delete this link?"
          description="It will be removed from your page immediately."
          width="max-w-md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeleting(null)}>
                Cancel
              </Button>
              <Button
                variant="coral"
                onClick={() => {
                  setLinks((ls) => ls.filter((l) => l.id !== deleting?.id));
                  toast("Link deleted");
                  setDeleting(null);
                }}
              >
                <Trash2 className="size-4" /> Delete link
              </Button>
            </>
          }
        >
          {deleting && (
            <div className="flex items-center gap-3 rounded-2xl bg-paper p-3">
              <span
                className="grid size-10 place-items-center rounded-xl text-white"
                style={{ background: PLATFORMS[deleting.platform].color }}
              >
                <PlatformIcon platform={deleting.platform} className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{deleting.title}</p>
                <p className="truncate text-xs text-ink-3">{deleting.url}</p>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
}

export function LinkCard({
  link: l,
  onToggle,
  onFeature,
  onEdit,
  onDelete,
  onMove,
}: {
  link: LinkItem;
  onToggle: (v: boolean) => void;
  onFeature: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMove?: (d: -1 | 1) => void;
}) {
  const meta = PLATFORMS[l.platform];
  return (
    <div className="group flex items-center gap-2 bg-white py-3 pr-4 pl-1.5 transition hover:bg-[#fcfcfb]">
      <button
        aria-label={`Reorder ${l.title}. Use arrow keys to move.`}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            onMove?.(-1);
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            onMove?.(1);
          }
        }}
        className="grid h-10 w-6 shrink-0 cursor-grab place-items-center rounded-md text-ink-4 opacity-60 transition group-hover:opacity-100 hover:bg-black/[.04] active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <div
        className={cx(
          "flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center",
          !l.enabled && "opacity-50",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span
            className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl text-white"
            style={{ background: meta.color }}
          >
            {l.thumbnail ? (
              <img src={l.thumbnail} alt="" className="size-full bg-line object-cover" />
            ) : (
              <PlatformIcon platform={l.platform} className="size-5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 truncate text-[14.5px] font-medium text-ink">
              <span className="truncate">{l.title}</span>
              {l.featured && (
                <span className="shrink-0 rounded-md bg-lime px-1.5 py-px font-mono text-[10px] text-ink uppercase">
                  Featured
                </span>
              )}
            </p>
            <p className="mt-0.5 flex items-center gap-2 truncate text-[12.5px] text-ink-3">
              <span className="truncate">{l.url}</span>
              <span className="text-ink-4">·</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums">
                {l.clicks.toLocaleString()} clicks
              </span>
            </p>
            {(l.schedule || !l.enabled) && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {l.schedule && (
                  <Badge tone="blue">
                    <CalendarClock className="size-3" /> {fmtSchedule(l.schedule.start)}
                  </Badge>
                )}
                {!l.enabled && <Badge tone="gray">Hidden</Badge>}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-1 sm:justify-end">
          <div className="flex items-center opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            {onMove && (
              <div className="mr-1 flex items-center sm:hidden">
                <IconButton label="Move up" onClick={() => onMove(-1)}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton label="Move down" onClick={() => onMove(1)}>
                  <ArrowDown className="size-4" />
                </IconButton>
              </div>
            )}
            <IconButton
              label={l.featured ? "Unfeature" : "Feature this link"}
              onClick={onFeature}
              className={l.featured ? "text-ink" : ""}
            >
              <Star className={cx("size-4", l.featured && "fill-current")} />
            </IconButton>
            <IconButton label="Edit" onClick={onEdit}>
              <Pencil className="size-4" />
            </IconButton>
            <IconButton
              label="Delete"
              onClick={onDelete}
              className="hover:bg-coral-50 hover:text-coral"
            >
              <Trash2 className="size-4" />
            </IconButton>
          </div>
          <div className="ml-2 flex items-center gap-2">
            <span className="text-xs text-ink-3 sm:hidden">{l.enabled ? "Visible" : "Hidden"}</span>
            <Toggle checked={l.enabled} onChange={onToggle} label={`Show ${l.title}`} />
          </div>
        </div>
      </div>
    </div>
  );
}

const PICKABLE: Platform[] = [
  "link",
  "instagram",
  "youtube",
  "tiktok",
  "facebook",
  "x",
  "github",
  "linkedin",
  "spotify",
  "twitch",
  "dribbble",
  "website",
  "portfolio",
  "shop",
  "email",
];

function LinkEditor({
  open,
  initial,
  platform,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: LinkItem | null;
  platform?: Platform;
  onClose: () => void;
  onSave: (l: LinkItem) => void;
}) {
  const { profile, toast } = useApp();
  const [form, setForm] = useState<LinkItem>(
    () =>
      initial ?? {
        id: `l${Date.now()}`,
        title: platform && platform !== "link" ? `Follow me on ${PLATFORMS[platform].label}` : "",
        url: platform && platform !== "link" ? PLATFORMS[platform].domain + profile.username : "",
        platform: platform ?? "link",
        enabled: true,
        featured: false,
        schedule: null,
        clicks: 0,
      },
  );
  const [touched, setTouched] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<LinkItem>) => setForm((f) => ({ ...f, ...patch }));
  const valid = form.title.trim() && form.url.trim();
  const preview = buttonCss(profile);

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="max-w-2xl"
      title={initial ? "Edit link" : "Add a new link"}
      description="Everything updates on your page the moment you save."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setTouched(true);
              if (valid) onSave({ ...form, title: form.title.trim(), url: form.url.trim() });
            }}
          >
            {initial ? "Save changes" : "Add link"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-2">Platform icon</p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
            {PICKABLE.map((p) => (
              <Tooltip key={p} label={PLATFORMS[p].label}>
                <button
                  aria-label={PLATFORMS[p].label}
                  aria-pressed={form.platform === p}
                  onClick={() => set({ platform: p })}
                  className={cx(
                    "grid aspect-square w-full place-items-center rounded-xl transition",
                    form.platform === p
                      ? "text-white ring-2 ring-ink ring-offset-2"
                      : "bg-black/[.04] text-ink-2 hover:bg-black/[.07]",
                  )}
                  style={form.platform === p ? { background: PLATFORMS[p].color } : undefined}
                >
                  <PlatformIcon platform={p} className="size-5" />
                </button>
              </Tooltip>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Link title" hint={`${form.title.length}/60`}>
            <Input
              value={form.title}
              maxLength={60}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. Watch my latest video"
              className={cx(touched && !form.title.trim() && "border-coral ring-4 ring-coral-50")}
            />
          </Field>
          <Field label="Destination URL">
            <Input
              value={form.url}
              onChange={(e) => set({ url: e.target.value })}
              placeholder="yourwebsite.com"
              prefix="https://"
              className={cx(touched && !form.url.trim() && "border-coral ring-4 ring-coral-50")}
            />
          </Field>
        </div>
        {touched && !valid && (
          <p className="-mt-2 text-xs font-semibold text-coral">
            Add a title and a destination URL to continue.
          </p>
        )}

        <div>
          <p className="mb-2 flex items-center justify-between text-[13px] font-medium text-ink-2">
            Thumbnail{" "}
            <span className="text-xs font-medium text-ink-3">
              Optional · shows on featured links
            </span>
          </p>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => set({ thumbnail: undefined })}
              aria-pressed={!form.thumbnail}
              className={cx(
                "grid size-16 shrink-0 place-items-center rounded-xl text-ink-3 transition",
                !form.thumbnail
                  ? "bg-black/[.05] text-ink ring-2 ring-ink"
                  : "bg-black/[.04] hover:bg-black/[.07]",
              )}
            >
              <ImageIcon className="size-5" />
            </button>
            {THUMBS.map((t) => (
              <button
                key={t}
                onClick={() => set({ thumbnail: t })}
                aria-pressed={form.thumbnail === t}
                className={cx(
                  "size-16 shrink-0 overflow-hidden rounded-xl transition",
                  form.thumbnail === t
                    ? "ring-2 ring-ink ring-offset-2"
                    : "opacity-85 hover:opacity-100",
                )}
              >
                <img src={t} alt="" className="size-full object-cover" />
              </button>
            ))}
            <button
              onClick={() => fileRef.current?.click()}
              className="grid size-16 shrink-0 place-items-center rounded-xl border border-dashed border-ink-4 text-ink-3 transition hover:bg-black/[.04]"
            >
              <Upload className="size-5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const dataUrl = await compressImageFile(f, 600, 0.82);
                  set({ thumbnail: dataUrl });
                  toast("Thumbnail added");
                } catch {
                  toast("Could not process image — try a JPG or PNG");
                }
              }}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-2xl border border-line p-3.5">
            <span className="grid size-9 place-items-center rounded-xl bg-lime text-ink">
              <Star className="size-[18px]" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-medium">Featured link</p>
              <p className="text-xs text-ink-3">Big card at the top</p>
            </div>
            <Toggle
              checked={form.featured}
              onChange={(v) => set({ featured: v })}
              label="Featured link"
            />
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-line p-3.5">
            <span className="grid size-9 place-items-center rounded-xl bg-sky text-ink">
              <CalendarClock className="size-[18px]" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-medium">Schedule</p>
              <p className="text-xs text-ink-3">Go live & expire</p>
            </div>
            <Toggle
              checked={!!form.schedule}
              onChange={(v) =>
                set({ schedule: v ? { start: "2025-06-20T09:00", end: "2025-06-27T21:00" } : null })
              }
              label="Schedule link"
            />
          </div>
        </div>
        {form.schedule && (
          <div className="animate-fade-up grid gap-3 rounded-2xl bg-paper p-4 sm:grid-cols-2">
            <Field label="Goes live">
              <Input
                type="datetime-local"
                value={form.schedule.start}
                onChange={(e) => set({ schedule: { ...form.schedule!, start: e.target.value } })}
              />
            </Field>
            <Field label="Expires">
              <Input
                type="datetime-local"
                value={form.schedule.end}
                onChange={(e) => set({ schedule: { ...form.schedule!, end: e.target.value } })}
              />
            </Field>
          </div>
        )}

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
            <Eye className="size-4" /> Preview on your page
          </p>
          <div className="rounded-2xl p-5" style={{ background: profileBgFor(profile) }}>
            <div
              className="mx-auto flex min-h-[54px] max-w-sm items-center gap-2 px-2"
              style={{ ...preview, borderRadius: radius(profile) }}
            >
              <span
                className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full"
                style={{ background: "color-mix(in srgb, currentColor 12%, transparent)" }}
              >
                {form.thumbnail ? (
                  <img src={form.thumbnail} alt="" className="size-full object-cover" />
                ) : (
                  <PlatformIcon platform={form.platform} className="size-5" />
                )}
              </span>
              <span className="flex-1 truncate text-center text-[15px] font-semibold">
                {form.title || "Your link title"}
              </span>
              <span className="size-10" />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
