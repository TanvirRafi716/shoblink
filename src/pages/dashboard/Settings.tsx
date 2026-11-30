import { useState } from "react";
import { AlertTriangle, BadgeCheck, Globe, Mail } from "lucide-react";
import { navigate, useApp } from "../../store";
import { validateHandle } from "../../lib/handles";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Modal,
  Toggle,
} from "../../components/ui";
import { PageHeader } from "./Dashboard";

export default function Settings() {
  const {
    user,
    profile,
    profileError,
    saveProfileNow,
    updateProfile,
    showBranding,
    setShowBranding,
    isPro,
    toast,
  } = useApp();
  const [domain, setDomain] = useState("");
  const [saving, setSaving] = useState(false);
  const [notif, setNotif] = useState({ weekly: true, subs: true, sales: true, tips: false });
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Settings" sub="Account and preferences." />
      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav className="hidden lg:block">
          <ul className="sticky top-20 space-y-0.5">
            {[
              "Account",
              "Branding",
              "Custom domain",
              "Notifications",
              "Danger zone",
            ].map((s) => (
              <li key={s}>
                <button
                  onClick={() =>
                    document
                      .getElementById(s)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  className="w-full rounded-lg px-3 py-1.5 text-left text-[13.5px] text-ink-3 transition hover:bg-black/[.04] hover:text-ink"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-6">
          <Card className="scroll-mt-24 p-5 sm:p-6">
            <div id="Account" className="scroll-mt-24" />
            <CardHeader title="Account" subtitle="Your personal details" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Display name">
                <Input
                  value={profile.name}
                  onChange={(e) => updateProfile({ name: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <Input
                  icon={<Mail className="size-4" />}
                  type="email"
                  value={user?.email ?? ""}
                  readOnly
                />
              </Field>
              <Field label="Username" className="sm:col-span-2">
                <Input
                  prefix="shoblink.me/"
                  value={profile.username}
                  onChange={(e) =>
                    updateProfile({
                      username: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ""),
                    })
                  }
                />
                {(validateHandle(profile.username) || profileError) && (
                  <p className="mt-1.5 text-xs font-medium text-coral">
                    {validateHandle(profile.username) || profileError}
                  </p>
                )}
              </Field>
            </div>
            <div className="mt-5 flex justify-end">
              <Button
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  const ok = await saveProfileNow();
                  setSaving(false);
                  if (ok) toast("Account details saved");
                }}
              >
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div id="Branding" className="scroll-mt-24" />
            <CardHeader
              title="Branding"
              subtitle="Control the Shob Link footer badge"
            />
            <div className="mt-5 flex items-center gap-4 rounded-2xl border border-line p-4">
              <span className="grid size-10 place-items-center rounded-xl bg-paper text-ink">
                <BadgeCheck className="size-[18px]" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium">Show "Made with Shob Link"</p>
                <p className="text-xs text-ink-3">
                  Visible at the bottom of your public page.
                </p>
              </div>
              <Toggle
                checked={showBranding}
                onChange={(v) => {
                  if (!isPro && !v) {
                    toast("Hiding Shob Link branding requires Pro — redeem a coupon");
                    navigate("/dashboard/upgrade");
                    return;
                  }
                  setShowBranding(v);
                }}
                label="Show Shob Link branding"
              />
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div id="Custom domain" className="scroll-mt-24" />
            <CardHeader
              title="Custom domain"
              subtitle="Use your own domain like links.yourname.com"
            />
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Input
                icon={<Globe className="size-4" />}
                placeholder="links.yourname.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="flex-1"
              />
              <Button
                variant="primary"
                onClick={() => {
                  if (!domain.trim()) return toast("Enter a domain first");
                  toast(`${domain} connected — DNS verification pending`);
                }}
              >
                Connect domain
              </Button>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div id="Notifications" className="scroll-mt-24" />
            <CardHeader title="Notifications" subtitle="Choose what we email you about" />
            <div className="mt-4 divide-y divide-line">
              {(
                [
                  [
                    "weekly",
                    "Weekly performance report",
                    "A summary of views, clicks and top links",
                  ],
                  ["subs", "New subscribers", "When someone joins your email list"],
                  ["sales", "Sales & payouts", "Every time you make a sale"],
                  ["tips", "Product tips", "Ideas to grow your page"],
                ] as const
              ).map(([k, t, d]) => (
                <div key={k} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium">{t}</p>
                    <p className="text-xs text-ink-3">{d}</p>
                  </div>
                  <Toggle
                    checked={notif[k]}
                    onChange={(v) => setNotif((n) => ({ ...n, [k]: v }))}
                    label={t}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div id="Danger zone" className="scroll-mt-24" />
            <CardHeader
              title="Danger zone"
              subtitle="Irreversible actions"
              icon={
                <span className="grid size-10 place-items-center rounded-xl bg-coral-50 text-coral">
                  <AlertTriangle className="size-[18px]" />
                </span>
              }
            />
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="coral" onClick={() => setConfirmDelete(true)}>
                Delete account
              </Button>
            </div>
          </Card>
        </div>

        <Modal
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          title="Delete your account?"
          width="max-w-md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Keep my account
              </Button>
              <Button
                variant="coral"
                onClick={() => {
                  setConfirmDelete(false);
                  toast("Contact support to permanently delete your account");
                }}
              >
                Confirm
              </Button>
            </>
          }
        >
          <p className="text-sm text-ink-2">
            Your page shoblink.me/{profile.username}, links and analytics will be permanently
            removed.
          </p>
        </Modal>
      </div>
    </div>
  );
}
