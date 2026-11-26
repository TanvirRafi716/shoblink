import { useEffect, useState } from "react";
import { Copy, KeyRound, Lock, Plus, ShieldCheck, Ticket, Trash2, Users } from "lucide-react";
import { api, type AdminPayload } from "../../lib/api";
import { useApp } from "../../store";
import { Badge, Button, Card, CardHeader, Field, IconButton, Input, Select, Toggle } from "../../components/ui";
import { PageHeader } from "./Dashboard";

export default function Admin() {
  const { toast } = useApp();
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [pin, setPin] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [pinError, setPinError] = useState("");

  const [customCode, setCustomCode] = useState("");
  const [duration, setDuration] = useState<"30" | "90" | "365" | "0">("30");
  const [maxUses, setMaxUses] = useState("1");
  const [note, setNote] = useState("");
  const [creating, setCreating] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .getAdminData()
      .then((res) => {
        setData(res);
        setLocked(false);
      })
      .catch(() => {
        setData(null);
        setLocked(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setUnlocking(true);
    setPinError("");
    try {
      await api.unlockAdmin(pin.trim());
      setPin("");
      toast("Admin vault unlocked");
      load();
    } catch (err: any) {
      setPinError(err?.message || "Invalid admin passcode");
    } finally {
      setUnlocking(false);
    }
  };

  const handleLock = async () => {
    await api.lockAdmin().catch(() => {});
    setData(null);
    setLocked(true);
    toast("Admin vault locked");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.createCoupon({
        code: customCode.trim() || undefined,
        durationDays: duration === "0" ? null : Number(duration),
        maxUses: Math.max(1, Number(maxUses) || 1),
        note: note.trim(),
      });
      navigator.clipboard?.writeText(res.coupon.code).catch(() => {});
      toast(`Coupon ${res.coupon.code} created & copied`);
      setCustomCode("");
      setNote("");
      setMaxUses("1");
      load();
    } catch (err: any) {
      toast(err?.message || "Failed to create coupon");
    } finally {
      setCreating(false);
    }
  };

  if (locked) {
    return (
      <div className="mx-auto max-w-md py-12">
        <Card className="p-7 text-center sm:p-8">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#0A1424] text-[#2DD4BF] shadow-md">
            <Lock className="size-6" />
          </span>
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-ink">Admin Vault Locked</h2>
          <p className="mt-1.5 text-sm text-ink-3">
            Enter your separate Admin Secret Passcode to manage coupons.
          </p>
          <form onSubmit={handleUnlock} className="mt-6 space-y-3 text-left">
            <Input
              type="password"
              icon={<KeyRound className="size-4" />}
              placeholder="Admin secret passcode"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoFocus
            />
            {pinError && <p className="text-xs font-medium text-coral">{pinError}</p>}
            <Button
              type="submit"
              variant="dark"
              size="lg"
              className="w-full"
              disabled={unlocking || !pin.trim()}
            >
              {unlocking ? "Verifying..." : "Unlock Admin Vault"}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Admin · Coupons"
        actions={
          <Button size="sm" variant="secondary" onClick={handleLock}>
            <Lock className="size-3.5" /> Lock vault
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-3">Total users</p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-bold tabular-nums">
            <Users className="size-5 text-brand-500" />
            {data?.stats.totalUsers ?? 0}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-3">Active Pro users</p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-bold tabular-nums">
            <ShieldCheck className="size-5 text-[#14B8A6]" />
            {data?.stats.proUsers ?? 0}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-3">Total coupons</p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-bold tabular-nums">
            <Ticket className="size-5 text-coral" />
            {data?.coupons.length ?? 0}
          </p>
        </Card>
      </div>

      {/* Create Coupon */}
      <Card className="p-5 sm:p-6">
        <CardHeader title="Generate Pro coupon" />
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Code (blank = auto)">
            <Input
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
              placeholder="SHOB-XXXX-XXXX"
              className="font-mono uppercase"
            />
          </Field>
          <Field label="Duration">
            <Select<"30" | "90" | "365" | "0">
              value={duration}
              onChange={setDuration}
              options={[
                { value: "30", label: "30 days (1 month)" },
                { value: "90", label: "90 days (3 months)" },
                { value: "365", label: "365 days (1 year)" },
                { value: "0", label: "Lifetime" },
              ]}
            />
          </Field>
          <Field label="Max uses">
            <Input
              type="number"
              min={1}
              max={1000}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
            />
          </Field>
          <Field label="Note (buyer / bKash)">
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Rafi bKash"
            />
          </Field>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <Button type="submit" variant="dark" disabled={creating}>
              <Plus className="size-4" /> {creating ? "Generating..." : "Generate coupon"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Coupon List */}
      <Card className="p-5 sm:p-6">
        <CardHeader title="All coupons" />
        {loading ? (
          <p className="py-8 text-center text-sm text-ink-3">Loading coupons...</p>
        ) : !data?.coupons.length ? (
          <p className="py-8 text-center text-sm text-ink-3">No coupons created yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-line font-mono text-[11px] text-ink-3 uppercase">
                  <th className="pb-2.5">Code</th>
                  <th className="pb-2.5">Duration</th>
                  <th className="pb-2.5">Uses</th>
                  <th className="pb-2.5">Note</th>
                  <th className="pb-2.5">Active</th>
                  <th className="pb-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.coupons.map((c) => (
                  <tr key={c.code}>
                    <td className="py-3 font-mono font-semibold text-ink">{c.code}</td>
                    <td className="py-3">
                      <Badge tone="gray">
                        {c.durationDays ? `${c.durationDays}d` : "Lifetime"}
                      </Badge>
                    </td>
                    <td className="py-3 font-mono tabular-nums">
                      {c.usedCount}/{c.maxUses}
                    </td>
                    <td className="py-3 text-ink-3">{c.note || "—"}</td>
                    <td className="py-3">
                      <Toggle
                        checked={c.active}
                        label={`Toggle ${c.code}`}
                        onChange={async (v) => {
                          await api.toggleCoupon(c.code, v).catch(() => {});
                          load();
                        }}
                      />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <IconButton
                          label="Copy code"
                          onClick={() => {
                            navigator.clipboard?.writeText(c.code).catch(() => {});
                            toast(`Copied ${c.code}`);
                          }}
                        >
                          <Copy className="size-4" />
                        </IconButton>
                        <IconButton
                          label="Delete coupon"
                          onClick={async () => {
                            await api.deleteCoupon(c.code).catch(() => {});
                            toast(`Deleted ${c.code}`);
                            load();
                          }}
                        >
                          <Trash2 className="size-4 text-coral" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Recent Redemptions */}
      {data && data.redemptions.length > 0 && (
        <Card className="p-5 sm:p-6">
          <CardHeader title="Recent redemptions" />
          <ul className="mt-4 divide-y divide-line">
            {data.redemptions.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <span className="font-mono font-semibold text-ink">{r.code}</span>
                  <span className="mx-2 text-ink-4">·</span>
                  <span className="text-ink-2">{r.email}</span>
                  {r.username && <span className="ml-1.5 text-ink-3">(@{r.username})</span>}
                </div>
                <span className="font-mono text-xs text-ink-3">
                  {new Date(r.redeemedAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
