import { useState } from "react";
import { Copy, Download, ExternalLink, Globe, Lock, Monitor, Smartphone } from "lucide-react";
import { navigate, useApp } from "../../store";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Tabs,
  Textarea,
  Toggle,
} from "../../components/ui";
import { ProfilePhone, ProfileView } from "../../components/profile";
import { PLATFORMS, PlatformIcon, LogoMark } from "../../components/icons";
import { RealQr, downloadQrPng } from "../../components/QrCode";
import { PageHeader } from "./Dashboard";
import type { Platform } from "../../types";

export default function MyPage() {
  const { profile, links, published, setPublished, showBranding, toast } = useApp();
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [seoTitle, setSeoTitle] = useState(`${profile.name} | Links`);
  const [seoDesc, setSeoDesc] = useState(profile.bio);
  const url = `shoblink.me/${profile.username}`;
  const copy = () => {
    navigator.clipboard?.writeText(`https://${url}`).catch(() => {});
    toast("Profile link copied");
  };

  return (
    <div>
      <PageHeader title="My Page" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-6">
          <div className="overflow-hidden rounded-2xl bg-ink p-6 text-white sm:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Badge tone={published ? "lime" : "sun"}>{published ? "Live" : "Draft"}</Badge>
                </div>
                <p className="mt-5 text-[32px] leading-tight font-semibold tracking-[-0.035em] break-all sm:text-[40px]">
                  <span className="text-white/40">shoblink.me/</span>
                  {profile.username}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <Button variant="white" onClick={copy}>
                    <Copy className="size-4" /> Copy link
                  </Button>
                  <Button
                    variant="ghost"
                    className="bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20 hover:text-white"
                    onClick={() => navigate(`/${profile.username}`)}
                  >
                    <ExternalLink className="size-4" /> Preview page
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-4 rounded-2xl bg-white p-4 text-ink">
                <RealQr url={`https://${url}`} size={112} />
                <div className="space-y-2">
                  <p className="text-sm font-medium">QR code</p>
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={async () => {
                      await downloadQrPng(`https://${url}`, `shoblink-${profile.username}-qr.png`).catch(
                        () => {},
                      );
                      toast("QR code PNG downloaded");
                    }}
                  >
                    <Download className="size-3.5" /> Download PNG
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <Card className="p-5 sm:p-6">
            <CardHeader title="Share your page" />
            <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {(["instagram", "tiktok", "youtube", "x", "facebook", "linkedin"] as Platform[]).map(
                (p) => (
                  <button
                    key={p}
                    onClick={() => {
                      const fullUrl = `https://${url}`;
                      if (p === "x") {
                        window.open(`https://x.com/intent/tweet?url=${encodeURIComponent(fullUrl)}`, "_blank", "noopener,noreferrer");
                      } else if (p === "facebook") {
                        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullUrl)}`, "_blank", "noopener,noreferrer");
                      } else if (p === "linkedin") {
                        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(fullUrl)}`, "_blank", "noopener,noreferrer");
                      } else {
                        navigator.clipboard?.writeText(fullUrl).catch(() => {});
                        toast(`Link copied — paste in your ${PLATFORMS[p].label} bio`);
                      }
                    }}
                    className="group flex flex-col items-center gap-3 rounded-2xl border border-line py-4 transition hover:border-[#d6d4cd] hover:bg-paper cursor-pointer"
                  >
                    <PlatformIcon
                      platform={p}
                      className="size-5"
                      style={{ color: PLATFORMS[p].color }}
                    />
                    <span className="text-xs text-ink-2">{PLATFORMS[p].label}</span>
                  </button>
                ),
              )}
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 sm:p-6">
              <CardHeader title="Visibility" subtitle="Control who can see your page" />
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-3 rounded-2xl border border-line p-4">
                  <span className="grid size-10 place-items-center rounded-xl bg-paper text-ink">
                    {published ? (
                      <Globe className="size-[18px]" />
                    ) : (
                      <Lock className="size-[18px]" />
                    )}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{published ? "Published" : "Unpublished"}</p>
                    <p className="text-xs text-ink-3">
                      {published
                        ? "Anyone with your link can view it"
                        : "Only you can preview your page"}
                    </p>
                  </div>
                  <Toggle
                    checked={published}
                    onChange={(v) => {
                      setPublished(v);
                      toast(v ? "Your page is live" : "Your page is now private");
                    }}
                    label="Publish page"
                  />
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-line p-4">
                  <span className="grid size-10 place-items-center rounded-xl bg-paper">
                    <LogoMark className="size-6" />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Shob Link branding</p>
                    <p className="text-xs text-ink-3">
                      {showBranding ? "Shown in footer" : "Hidden"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate("/dashboard/settings")}
                  >
                    Manage
                  </Button>
                </div>
              </div>
            </Card>
            <Card className="p-5 sm:p-6">
              <CardHeader title="SEO & social preview" subtitle="How your page appears in search" />
              <div className="mt-5 space-y-3">
                <Field label="Page title" hint={`${seoTitle.length}/60`}>
                  <Input
                    value={seoTitle}
                    maxLength={60}
                    onChange={(e) => setSeoTitle(e.target.value)}
                  />
                </Field>
                <Field label="Description">
                  <Textarea
                    rows={2}
                    value={seoDesc}
                    maxLength={160}
                    onChange={(e) => setSeoDesc(e.target.value)}
                  />
                </Field>
                <div className="rounded-xl border border-line p-4">
                  <p className="text-xs text-[#1a7f37]">{url}</p>
                  <p className="mt-0.5 truncate text-[15px] font-semibold text-[#1a0dab]">
                    {seoTitle || "Untitled"}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-3">{seoDesc}</p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        <Card className="overflow-hidden xl:sticky xl:top-22 xl:self-start">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h3 className="text-[15px] font-semibold tracking-tight">Preview</h3>
            <Tabs
              size="sm"
              value={device}
              onChange={setDevice}
              items={[
                { value: "mobile", label: "Mobile", icon: <Smartphone className="size-3.5" /> },
                { value: "desktop", label: "Desktop", icon: <Monitor className="size-3.5" /> },
              ]}
            />
          </div>
          <div className="flex min-h-[620px] items-center justify-center bg-paper p-5">
            {device === "mobile" ? (
              <ProfilePhone
                profile={profile}
                links={links}
                content={undefined}
                width={268}
                showBranding={showBranding}
                onLinkClick={(l) => toast(`Preview: “${l}”`)}
              />
            ) : (
              <div className="w-full overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-line">
                <div className="flex items-center gap-1.5 border-b border-line bg-paper px-3 py-2.5">
                  <span className="size-2.5 rounded-full bg-[#FF5F57]" />
                  <span className="size-2.5 rounded-full bg-[#FEBC2E]" />
                  <span className="size-2.5 rounded-full bg-[#28C840]" />
                  <span className="ml-2 flex-1 truncate rounded-md bg-white px-2 py-1 text-center text-[11px] font-medium text-ink-3 ring-1 ring-line">
                    {url}
                  </span>
                </div>
                <div className="no-scrollbar h-[540px] overflow-y-auto">
                  <div className="origin-top-left scale-[.62]" style={{ width: "161%" }}>
                    <ProfileView
                      profile={profile}
                      links={links}
                      showBranding={showBranding}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
