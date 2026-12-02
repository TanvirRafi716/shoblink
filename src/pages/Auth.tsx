import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, User } from "lucide-react";
import { navigate, useApp } from "../store";
import { api } from "../lib/api";
import { cleanHandleInput, validateHandle } from "../lib/handles";
import { Logo } from "../components/icons";
import { ProfilePhone } from "../components/profile";
import { DEFAULT_LINKS, DEFAULT_PROFILE } from "../data/sample";
import { Button, Field, Input } from "../components/ui";

function getInitialHandle() {
  const params = new URLSearchParams(window.location.search);
  return (params.get("handle") || "").toLowerCase().replace(/[^a-z0-9_.]/g, "");
}

function getInitialError() {
  const params = new URLSearchParams(window.location.search);
  const err = params.get("error");
  if (!err) return "";
  if (err === "google_not_configured") return "Google Sign-In is not configured yet.";
  if (err === "google_unverified") return "Your Google account email is not verified.";
  if (err.startsWith("google_")) return "Google Sign-In was cancelled or failed. Please try again.";
  return "";
}

export default function Auth({ initialMode = "login" }: { initialMode?: "login" | "signup" }) {
  const { login, signup, toast } = useApp();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [forgotStep, setForgotStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [username, setUsername] = useState(getInitialHandle);
  const [name, setName] = useState("");
  const [error, setError] = useState(getInitialError);
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const previewProfile = useMemo(
    () => ({
      ...DEFAULT_PROFILE,
      name: name.trim() || (username ? `@${username}` : DEFAULT_PROFILE.name),
      username: username || DEFAULT_PROFILE.username,
    }),
    [name, username],
  );

  const handleError = mode === "signup" && username ? validateHandle(username) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (mode === "signup") {
      const hErr = validateHandle(username);
      if (hErr) {
        setError(hErr);
        return;
      }
    }
    setLoading(true);
    try {
      if (mode === "forgot") {
        if (forgotStep === "email") {
          const res = await api.forgotPassword(email);
          setInfo(res.message || "Check your inbox for the 6-digit reset code.");
          setForgotStep("code");
        } else {
          await api.resetPassword({ email, code: resetCode, newPassword: password });
          toast("Password reset! You can log in now");
          setPassword("");
          setResetCode("");
          setForgotStep("email");
          setMode("login");
        }
        return;
      }
      if (mode === "signup") {
        await signup(email, password, username, name || username);
        toast("Account created! Welcome to Shob Link");
      } else {
        await login(email, password);
        toast("Welcome back!");
      }
      navigate("/dashboard/overview");
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell min-h-screen bg-paper text-ink grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* Left: Form Column */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate("/")} aria-label="Shob Link home" className="cursor-pointer">
            <Logo />
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3 hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            Back to home
          </button>
        </div>

        <div className="mx-auto w-full max-w-[420px] py-10">
          {/* Segmented Mode Switch */}
          <div className="auth-tabs mb-8 inline-flex rounded-full border border-line bg-white p-1 shadow-soft">
            {(
              [
                { id: "signup", label: "Create account" },
                { id: "login", label: "Log in" },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setError("");
                    setMode(tab.id);
                  }}
                  className={`rounded-full px-5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    active ? "bg-ink text-white shadow-xs" : "text-ink-3 hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <h1 className="text-3xl sm:text-[34px] font-semibold tracking-[-0.03em] text-ink leading-tight">
            {mode === "signup"
              ? "Claim your Shob Link"
              : mode === "forgot"
                ? "Reset your password"
                : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-ink-3 leading-relaxed">
            {mode === "signup"
              ? "Set up your creator page in seconds and share it everywhere."
              : mode === "forgot"
                ? forgotStep === "email"
                  ? "Enter your account email and we’ll send a 6-digit reset code."
                  : "Enter the 6-digit code sent to your email and choose a new password."
                : "Log in to manage your links, appearance, and audience analytics."}
          </p>

          {/* Compact live handle preview for mobile & tablet */}
          {mode === "signup" && (
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-white px-3.5 py-2.5 lg:hidden">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={previewProfile.avatar}
                  alt={previewProfile.name}
                  className="size-8 rounded-full object-cover shrink-0 ring-1 ring-black/10"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{previewProfile.name}</p>
                  <p className="truncate font-mono text-[11px] text-ink-3">
                    shoblink.me/{previewProfile.username}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-lime px-2.5 py-0.5 text-[10px] font-semibold text-ink">
                Live
              </span>
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl border border-coral/30 bg-coral-50 px-4 py-3 text-xs font-medium text-coral">
              {error}
            </div>
          )}
          {info && (
            <div className="mt-5 rounded-xl border border-mint/30 bg-mint-50 px-4 py-3 text-xs font-medium text-[#0F766E]">
              {info}
            </div>
          )}

          {mode !== "forgot" && (
            <div className="mt-6">
              <a
                href={
                  mode === "signup" && username && !handleError
                    ? `/api/auth?action=google-start&handle=${encodeURIComponent(username)}`
                    : "/api/auth?action=google-start"
                }
                className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-[#DCE5F1] bg-white px-5 text-sm font-semibold text-ink shadow-[0_4px_14px_-8px_rgba(16,48,90,0.22)] transition hover:bg-[#F8FAFC] active:scale-[.98]"
              >
                <svg className="size-[18px]" viewBox="0 0 24 24" aria-hidden>
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google
              </a>
              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-line" />
                <span className="text-[11px] font-medium text-ink-4 uppercase">or with email</span>
                <span className="h-px flex-1 bg-line" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className={mode === "forgot" ? "mt-6 space-y-4" : "space-y-4"}>
            {mode === "signup" && (
              <>
                <Field label="Username">
                  <Input
                    prefix="shoblink.me/"
                    required
                    placeholder="yourname"
                    value={username}
                    onChange={(e) => setUsername(cleanHandleInput(e.target.value))}
                  />
                  {handleError && (
                    <p className="mt-1.5 text-xs font-medium text-coral">{handleError}</p>
                  )}
                </Field>

                <Field label="Display Name">
                  <Input
                    icon={<User className="size-4" />}
                    placeholder="Maya Rahman"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
              </>
            )}

            <Field label="Email">
              <Input
                icon={<Mail className="size-4" />}
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            {mode === "forgot" && forgotStep === "code" && (
              <Field label="6-Digit Reset Code">
                <Input
                  icon={<KeyRound className="size-4" />}
                  inputMode="numeric"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="font-mono tracking-widest"
                />
              </Field>
            )}

            {(mode !== "forgot" || forgotStep === "code") && (
              <Field
                label={mode === "forgot" ? "New Password" : "Password"}
                hint={
                  mode === "login" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setInfo("");
                        setForgotStep("email");
                        setPassword("");
                        setMode("forgot");
                      }}
                      className="font-semibold text-ink hover:text-brand-500 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  ) : undefined
                }
              >
                <div className="relative">
                  <Input
                    icon={<Lock className="size-4" />}
                    type={showPass ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink cursor-pointer"
                  >
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>
            )}

            <Button type="submit" variant="dark" size="lg" className="w-full mt-2" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "signup"
                  ? "Create free account"
                  : mode === "forgot"
                    ? forgotStep === "email"
                      ? "Send 6-digit code"
                      : "Reset password"
                    : "Log in"}
              {!loading && <ArrowRight className="size-4" />}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-3">
            {mode === "forgot"
              ? "Remembered your password?"
              : mode === "signup"
                ? "Already have an account?"
                : "Don’t have a page yet?"}{" "}
            <button
              type="button"
              onClick={() => {
                setError("");
                setInfo("");
                setForgotStep("email");
                setMode(mode === "login" ? "signup" : "login");
              }}
              className="font-semibold text-ink hover:text-brand-500 cursor-pointer"
            >
              {mode === "login" ? "Claim your link" : "Log in"}
            </button>
          </p>
        </div>

        <div className="text-xs text-ink-4">
          © {new Date().getFullYear()} Shob Link
        </div>
      </div>

      {/* Right: Visual Showcase Column */}
      <div className="relative hidden lg:flex flex-col items-center justify-center overflow-hidden bg-ink p-12 text-white">
        {/* Soft Aurora Glows matching Home.tsx */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-24 size-[420px] rounded-full bg-brand-500/35 blur-[110px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-24 size-[380px] rounded-full bg-mint/25 blur-[110px]"
        />

        <div className="relative z-10 flex flex-col items-center">
          <div className="mb-6 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 font-mono text-xs text-white/85 backdrop-blur-md">
            shoblink.me/{previewProfile.username}
          </div>

          <div className="scale-[0.92] drop-shadow-[0_35px_65px_rgba(0,0,0,0.55)]">
            <ProfilePhone
              profile={previewProfile}
              links={DEFAULT_LINKS.slice(0, 4)}
              showBranding
              width={300}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
