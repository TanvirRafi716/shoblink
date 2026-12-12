import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, User } from "lucide-react";
import { navigate, useApp } from "../store";
import { api } from "../lib/api";
import { cleanHandleInput, validateHandle } from "../lib/handles";
import { Logo } from "../components/icons";
import { AuthMascots, type MascotMood } from "../components/AuthMascots";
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
  const [signupStep, setSignupStep] = useState<"details" | "code">("details");
  const [forgotStep, setForgotStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [signupCode, setSignupCode] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [username, setUsername] = useState(getInitialHandle);
  const [name, setName] = useState("");
  const [error, setError] = useState(getInitialError);
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeField, setActiveField] = useState<"none" | "username" | "name" | "email" | "code" | "password">("none");

  // Warm up Dashboard chunk in the background while user is logging in so post-login is instant
  useEffect(() => {
    const t = window.setTimeout(() => {
      import("./dashboard/Dashboard").catch(() => {});
    }, 350);
    return () => window.clearTimeout(t);
  }, []);

  const typedLength =
    activeField === "username"
      ? username.length
      : activeField === "name"
        ? name.length
        : activeField === "email"
          ? email.length
          : activeField === "code"
            ? (mode === "signup" ? signupCode.length : resetCode.length)
            : activeField === "password"
              ? password.length
              : 0;

  const mascotMood: MascotMood = error
    ? "error"
    : showPass
      ? "away"
      : activeField === "password"
        ? "password"
        : activeField !== "none"
          ? "typing"
          : "idle";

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
        if (signupStep === "details") {
          const res = await api.sendSignupCode({ email, password, username, name: name || username });
          setInfo(res.message || `We sent a 6-digit verification code to ${email}`);
          setSignupCode("");
          setSignupStep("code");
          return;
        }
        await signup(email, password, username, signupCode, name || username);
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
    <div
      className="auth-shell flex min-h-screen flex-col justify-between px-4 py-5 text-ink sm:px-6 sm:py-7"
      style={{
        background:
          "radial-gradient(54vw 48vh at 10% 8%, rgba(143, 240, 224, 0.42), transparent 62%), radial-gradient(52vw 48vh at 92% 10%, rgba(156, 207, 255, 0.42), transparent 62%), radial-gradient(46vw 46vh at 86% 88%, rgba(255, 208, 176, 0.32), transparent 64%), #F3F6FA",
      }}
    >
      {/* Clean top bar */}
      <div className="mx-auto flex w-full max-w-[920px] items-center justify-between">
        <button onClick={() => navigate("/")} aria-label="Shob Link home" className="cursor-pointer">
          <Logo tone="ink" dot="#14B8A6" />
        </button>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-ink-2 shadow-[0_4px_14px_-8px_rgba(15,23,42,0.18)] transition hover:bg-white hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          Back to home
        </button>
      </div>

      {/* Centered compact two-column card */}
      <div className="mx-auto my-5 w-full max-w-[920px] overflow-hidden rounded-[28px] border border-white/90 bg-white shadow-[0_24px_70px_-28px_rgba(15,23,42,0.22)] lg:grid lg:grid-cols-[0.95fr_1.05fr]">
        {/* Left (Desktop): Clean Character Stage */}
        <div
          className="relative hidden flex-col justify-end overflow-hidden border-r border-[#EAEFF6] px-8 pt-10 pb-0 lg:flex"
          style={{
            background:
              "radial-gradient(380px 300px at 20% 15%, rgba(94, 234, 212, 0.2), transparent 70%), radial-gradient(360px 280px at 85% 80%, rgba(249, 168, 212, 0.2), transparent 70%), #EEF2F7",
          }}
        >
          <div className="mb-auto text-center">
            <p className="text-[13px] font-medium text-ink-3">
              {mascotMood === "away"
                ? "We’re not peeking at your password"
                : mascotMood === "error"
                  ? "Hmm, double-check those details"
                  : "Everything you make, in one link"}
            </p>
          </div>
          <div className="mt-6">
            <AuthMascots mood={mascotMood} typedLength={typedLength} formDirection="right" />
          </div>
        </div>

        {/* Right: Compact Form Panel */}
        <div className="px-6 py-7 sm:px-9 sm:py-8">
          <div className="mx-auto w-full max-w-[380px]">
            {/* Compact Mascots Peek for mobile & tablet */}
            <div className="mb-5 overflow-hidden rounded-2xl border border-[#E8EDF5] bg-[#EEF2F7] pt-2 lg:hidden">
              <AuthMascots mood={mascotMood} typedLength={typedLength} compact formDirection="down" />
            </div>

            {/* Segmented Mode Switch */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="auth-tabs inline-flex rounded-full border border-line bg-paper p-0.5">
                {(
                  [
                    { id: "login", label: "Log in" },
                    { id: "signup", label: "Sign up" },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setError("");
                        setInfo("");
                        setSignupStep("details");
                        setForgotStep("email");
                        setMode(tab.id);
                      }}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active ? "bg-ink text-white shadow-xs" : "text-ink-3 hover:text-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-ink leading-tight">
              {mode === "signup"
                ? signupStep === "code"
                  ? "Verify your email"
                  : "Create your Shob Link"
                : mode === "forgot"
                  ? "Reset your password"
                  : "Welcome back"}
            </h1>
            <p className="mt-1 text-[13px] text-ink-3 leading-relaxed">
              {mode === "signup"
                ? signupStep === "code"
                  ? "Enter the 6-digit code we sent to your inbox to activate your page."
                  : "Claim your handle and launch your page in seconds."
                : mode === "forgot"
                  ? forgotStep === "email"
                    ? "Enter your email to get a 6-digit reset code."
                    : "Enter the 6-digit code and set a new password."
                  : "Log in to manage your links and analytics."}
            </p>

            {error && (
              <div className="mt-3.5 rounded-xl border border-coral/30 bg-coral-50 px-3.5 py-2.5 text-xs font-medium text-coral">
                {error}
              </div>
            )}
            {info && (
              <div className="mt-3.5 rounded-xl border border-mint/30 bg-mint-50 px-3.5 py-2.5 text-xs font-medium text-[#0F766E]">
                {info}
              </div>
            )}

            {mode !== "forgot" && (
              <div className="mt-4">
                <a
                  href={
                    mode === "signup" && username && !handleError
                      ? `/api/auth?action=google-start&handle=${encodeURIComponent(username)}`
                      : "/api/auth?action=google-start"
                  }
                  className="flex h-10 w-full items-center justify-center gap-2.5 rounded-full border border-[#DCE5F1] bg-white px-4 text-[13px] font-semibold text-ink shadow-[0_2px_10px_-6px_rgba(16,48,90,0.2)] transition hover:bg-[#F8FAFC] active:scale-[.98]"
                >
                  <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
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
                <div className="my-3.5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-line" />
                  <span className="text-[10.5px] font-medium text-ink-4 uppercase">or with email</span>
                  <span className="h-px flex-1 bg-line" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className={mode === "forgot" || (mode === "signup" && signupStep === "code") ? "mt-4 space-y-3" : "space-y-3"}>
              {mode === "signup" && signupStep === "details" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Username">
                    <Input
                      prefix="shoblink.me/"
                      required
                      placeholder="yourname"
                      value={username}
                      onFocus={() => setActiveField("username")}
                      onBlur={() => setActiveField("none")}
                      onChange={(e) => setUsername(cleanHandleInput(e.target.value))}
                      className="h-10"
                    />
                    {handleError && (
                      <p className="mt-1 text-[11px] font-medium text-coral">{handleError}</p>
                    )}
                  </Field>

                  <Field label="Display name">
                    <Input
                      icon={<User className="size-3.5" />}
                      placeholder="Your name"
                      value={name}
                      onFocus={() => setActiveField("name")}
                      onBlur={() => setActiveField("none")}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10"
                    />
                  </Field>
                </div>
              )}

              {!(mode === "signup" && signupStep === "code") && (
                <Field label="Email">
                  <Input
                    icon={<Mail className="size-3.5" />}
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onFocus={() => setActiveField("email")}
                    onBlur={() => setActiveField("none")}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10"
                  />
                </Field>
              )}

              {mode === "signup" && signupStep === "code" && (
                <Field
                  label="6-Digit Verification Code"
                  hint={
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setInfo("");
                        setSignupStep("details");
                      }}
                      className="font-semibold text-ink hover:text-brand-500 cursor-pointer"
                    >
                      Change email
                    </button>
                  }
                >
                  <Input
                    icon={<KeyRound className="size-3.5" />}
                    inputMode="numeric"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={signupCode}
                    onFocus={() => setActiveField("code")}
                    onBlur={() => setActiveField("none")}
                    onChange={(e) => setSignupCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="h-10 font-mono tracking-widest"
                  />
                </Field>
              )}

              {mode === "forgot" && forgotStep === "code" && (
                <Field label="6-Digit Reset Code">
                  <Input
                    icon={<KeyRound className="size-3.5" />}
                    inputMode="numeric"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={resetCode}
                    onFocus={() => setActiveField("code")}
                    onBlur={() => setActiveField("none")}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="h-10 font-mono tracking-widest"
                  />
                </Field>
              )}

              {((mode === "login") || (mode === "signup" && signupStep === "details") || (mode === "forgot" && forgotStep === "code")) && (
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
                      icon={<Lock className="size-3.5" />}
                      type={showPass ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="At least 6 characters"
                      value={password}
                      onFocus={() => setActiveField("password")}
                      onBlur={() => setActiveField("none")}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 pr-10"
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

              <Button type="submit" variant="dark" size="md" className="mt-1 h-11 w-full" disabled={loading}>
                {loading
                  ? "Please wait..."
                  : mode === "signup"
                    ? signupStep === "code"
                      ? "Verify & create account"
                      : "Send verification code"
                    : mode === "forgot"
                      ? forgotStep === "email"
                        ? "Send 6-digit code"
                        : "Reset password"
                      : "Log in"}
                {!loading && <ArrowRight className="size-4" />}
              </Button>
              {mode === "signup" && signupStep === "code" && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setError("");
                    setLoading(true);
                    try {
                      const res = await api.sendSignupCode({ email, password, username, name: name || username });
                      setInfo(res.message || `New code sent to ${email}`);
                    } catch (err: any) {
                      setError(err?.message || "Could not resend code");
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="w-full pt-1 text-center text-xs font-medium text-ink-3 hover:text-ink disabled:opacity-50 cursor-pointer"
                >
                  Didn’t get the code? <span className="font-semibold text-ink">Resend code</span>
                </button>
              )}
            </form>

            <p className="mt-4 text-center text-xs text-ink-3">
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
                  setSignupStep("details");
                  setForgotStep("email");
                  setMode(mode === "login" ? "signup" : "login");
                }}
                className="font-semibold text-ink hover:text-brand-500 cursor-pointer"
              >
                {mode === "login" ? "Sign up free" : "Log in"}
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Subtle footer */}
      <div className="mx-auto w-full max-w-[920px] text-center text-xs text-ink-4">
        © {new Date().getFullYear()} Shob Link
      </div>
    </div>
  );
}
