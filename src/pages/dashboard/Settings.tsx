import { useState } from "react";
import { AlertTriangle, BadgeCheck, KeyRound, Mail } from "lucide-react";
import { navigate, useApp } from "../../store";
import { api } from "../../lib/api";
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
    logout,
    toast,
  } = useApp();
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [notif, setNotif] = useState({ weekly: true, subs: true, sales: true, tips: false });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  return (
    <div className="w-full">
      <PageHeader title="Settings" sub="Account, security and preferences." />
      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav className="hidden lg:block">
          <ul className="sticky top-6 space-y-1">
            {[
              "Account",
              "Security",
              "Branding",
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
                  className="w-full rounded-xl px-3.5 py-2 text-left text-[13.5px] font-medium text-ink-3 transition hover:bg-white/80 hover:text-ink cursor-pointer"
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
                      username: e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 30),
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
            <div id="Security" className="scroll-mt-24" />
            <CardHeader
              title="Security"
              subtitle="Update your account password"
              icon={
                <span className="grid size-10 place-items-center rounded-xl bg-paper text-ink">
                  <KeyRound className="size-[18px]" />
                </span>
              }
            />
            <form
              className="mt-5 grid gap-4 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault();
                setPwError(null);
                if (!currentPassword || !newPassword) {
                  setPwError("Enter both your current and new password.");
                  return;
                }
                if (newPassword.length < 6) {
                  setPwError("New password must be at least 6 characters.");
                  return;
                }
                setPwSaving(true);
                try {
                  await api.changePassword({ currentPassword, newPassword });
                  setCurrentPassword("");
                  setNewPassword("");
                  toast("Password updated successfully");
                } catch (err) {
                  setPwError(err instanceof Error ? err.message : "Could not update password");
                } finally {
                  setPwSaving(false);
                }
              }}
            >
              <Field label="Current password">
                <Input
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </Field>
              <Field label="New password">
                <Input
                  type="password"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </Field>
              {pwError && (
                <p className="text-xs font-medium text-coral sm:col-span-2">{pwError}</p>
              )}
              <div className="flex justify-end sm:col-span-2">
                <Button type="submit" disabled={pwSaving}>
                  {pwSaving ? "Updating..." : "Update password"}
                </Button>
              </div>
            </form>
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
          onClose={() => {
            if (!deletingAccount) {
              setConfirmDelete(false);
              setDeleteText("");
            }
          }}
          title="Delete your account?"
          width="max-w-md"
          footer={
            <>
              <Button
                variant="ghost"
                disabled={deletingAccount}
                onClick={() => {
                  setConfirmDelete(false);
                  setDeleteText("");
                }}
              >
                Keep my account
              </Button>
              <Button
                variant="coral"
                disabled={deletingAccount || deleteText.trim().toUpperCase() !== "DELETE"}
                onClick={async () => {
                  setDeletingAccount(true);
                  try {
                    await api.deleteAccount("DELETE");
                    await logout();
                    setConfirmDelete(false);
                    toast("Your account has been permanently deleted");
                    navigate("/");
                  } catch (err) {
                    toast(err instanceof Error ? err.message : "Could not delete account");
                  } finally {
                    setDeletingAccount(false);
                  }
                }}
              >
                {deletingAccount ? "Deleting..." : "Delete permanently"}
              </Button>
            </>
          }
        >
          <p className="text-sm text-ink-2">
            Your page <span className="font-semibold text-ink">shoblink.me/{profile.username}</span>,
            all links, subscribers, and analytics will be permanently deleted. This cannot be undone.
          </p>
          <div className="mt-4">
            <Field label='Type "DELETE" to confirm'>
              <Input
                placeholder="DELETE"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
              />
            </Field>
          </div>
        </Modal>
      </div>
    </div>
  );
}
