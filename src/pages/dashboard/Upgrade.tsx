import { useState } from "react";
import { Check, Copy, Crown, Lock, Mail, MessageCircleHeart, Sparkles, Ticket } from "lucide-react";
import { useApp } from "../../store";
import { Badge, Button, Card, Input } from "../../components/ui";
import { PageHeader } from "./Dashboard";

export default function Upgrade() {
  const { isPro, planExpiresAt, redeemCoupon, toast } = useApp();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim();
    if (!clean) return;
    setLoading(true);
    setError("");
    try {
      await redeemCoupon(clean);
      setCode("");
      toast("Pro subscription activated!");
    } catch (err: any) {
      setError(err?.message || "Invalid or already used coupon code");
    } finally {
      setLoading(false);
    }
  };

  const freeFeatures = [
    "1 active link on your page",
    "1 default theme (Aurora)",
    "Up to 2 social icons",
    "Basic page analytics",
  ];

  const proFeatures = [
    "Unlimited links & scheduling",
    "All themes, custom gradients, images & layouts",
    "Unlimited social icons & links",
    "Featured YouTube video, Feed gallery & Shop products",
    "Verified badge & hide Shob Link footer branding",
    "Full analytics & CSV export",
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Subscription" />

      {/* Current Plan + Coupon Redemption */}
      <div
        className="relative overflow-hidden rounded-[26px] p-6 text-white shadow-[0_22px_50px_-24px_rgba(10,20,36,0.55)] sm:p-8"
        style={{
          background:
            "radial-gradient(520px 260px at 88% 12%, rgba(20, 184, 166, 0.42), transparent 65%), radial-gradient(460px 260px at 12% 100%, rgba(56, 189, 248, 0.34), transparent 65%), #0A1424",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone={isPro ? "lime" : "gray"}>{isPro ? "PRO ACTIVE" : "FREE PLAN"}</Badge>
              {isPro && (
                <span className="text-xs text-white/70">
                  {planExpiresAt
                    ? `Expires ${new Date(planExpiresAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}`
                    : "Lifetime access"}
                </span>
              )}
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {isPro ? "You have full Pro access" : "Redeem a Pro coupon code"}
            </h2>
            <p className="mt-1 text-sm text-white/70">
              {isPro
                ? "All themes, unlimited links, video, feed, shop, and verified badge are unlocked."
                : "Enter your Shob Link coupon code below to unlock unlimited links, all themes, and Pro blocks."}
            </p>
          </div>
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#2DD4BF]">
            {isPro ? <Crown className="size-6" /> : <Ticket className="size-6" />}
          </span>
        </div>

        <form onSubmit={handleRedeem} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <div className="flex-1">
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter coupon code (e.g. SHOB-7K9P-2M4X)"
              className="h-12 bg-white text-ink font-mono uppercase tracking-wider"
              maxLength={40}
            />
          </div>
          <Button
            type="submit"
            variant="white"
            size="lg"
            disabled={loading || !code.trim()}
            className="h-12 shrink-0 px-6"
          >
            <Sparkles className="size-4" />
            {loading ? "Activating..." : isPro ? "Extend with coupon" : "Activate Pro"}
          </Button>
        </form>
        {error && <p className="mt-2.5 text-sm font-medium text-[#FCA5A5]">{error}</p>}
      </div>

      {/* Honest Indie Dev Note — Contact Developer for Pro Coupon */}
      <Card className="border border-[#CBE7E4] bg-gradient-to-br from-white via-[#F4FBF9] to-[#EEF6FF] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#0A1424] text-[#FBBF24] shadow-sm">
              <MessageCircleHeart className="size-5" />
            </span>
            <div>
              <h3 className="text-[16px] font-semibold text-ink">
                Want to get Pro? Contact the developer!
              </h3>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-3">
                Developer doesn’t have enough budget to integrate a payment gateway yet. To get a
                Pro coupon code, simply contact the developer directly and get your activation code
                right away!
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <a
              href="https://mail.google.com/mail/?view=cm&fs=1&to=tanvirrafi990@gmail.com&su=Shob%20Link%20Pro%20Coupon%20Request"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0A1424] px-4 text-xs font-semibold text-white transition hover:bg-[#1B2638] active:scale-95"
            >
              <Mail className="size-3.5 text-[#2DD4BF]" /> Contact Developer
            </a>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText("tanvirrafi990@gmail.com").catch(() => {});
                toast("Developer email copied");
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DCE5F1] bg-white px-3.5 text-xs font-semibold text-ink transition hover:bg-paper active:scale-95 cursor-pointer"
            >
              <Copy className="size-3.5 text-ink-3" /> Copy email
            </button>
          </div>
        </div>
      </Card>

      {/* Free vs Pro Comparison */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-ink">Free</h3>
            {!isPro && <Badge tone="gray">Current</Badge>}
          </div>
          <p className="mt-1 text-sm text-ink-3">Basic starter page</p>
          <ul className="mt-5 space-y-3">
            {freeFeatures.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-ink-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-paper text-ink-3">
                  <Lock className="size-3" />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="border-2 border-[#0A1424] p-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-lg font-semibold text-ink">
              <Crown className="size-4 text-[#14B8A6]" /> Pro
            </h3>
            <Badge tone="lime">{isPro ? "Active" : "Coupon unlock"}</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-3">Everything unlocked, no limits</p>
          <ul className="mt-5 space-y-3">
            {proFeatures.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-ink">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#0A1424] text-[#2DD4BF]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
