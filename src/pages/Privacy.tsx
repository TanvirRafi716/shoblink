import { useEffect } from "react";
import { Aurora, HomeFooter } from "./home/Home";
import "./home/home.css";

export default function Privacy() {
  useEffect(() => {
    document.body.classList.add("shob-home-active");
    document.title = "Privacy Policy | Shob Link";
    return () => {
      document.body.classList.remove("shob-home-active");
      document.title = "Shob Link — One link for everything you make";
    };
  }, []);

  const sections = [
    {
      title: "1. Information We Collect",
      body: "When you create a Shob Link account, we store your email address, an encrypted password hash, and the public profile details you choose to publish (display name, username, bio, profile photo, links, social links, featured video, feed photos, and product cards).",
    },
    {
      title: "2. How We Use Your Information",
      body: "We use your account data solely to authenticate you, render your public shoblink.me page, and show you real-time page view and link click counts inside your dashboard. We never sell, rent, or trade your personal information to third parties.",
    },
    {
      title: "3. Public Profile & Analytics",
      body: "Anything you publish on your Shob Link page is publicly visible at shoblink.me/yourname unless you toggle your page to Unpublished in Dashboard → My Page. For analytics, we record aggregate page views, link clicks, device type (Mobile/Desktop/Tablet), and high-level referrer source without storing personal visitor identities.",
    },
    {
      title: "4. Cookies & Account Security",
      body: "We use a single HttpOnly, SameSite=Lax, Secure session cookie strictly to keep you signed in safely. Passwords are never stored in plain text — they are salted and hashed with cryptographic scrypt, and all traffic is served over HTTPS.",
    },
    {
      title: "5. Your Control & Data Deletion",
      body: "You can edit or remove any link, social icon, image, or bio detail from your dashboard at any time, or unpublish your page with one tap. To request permanent deletion of your account and all associated data, contact us at tanvirrafi990@gmail.com.",
    },
    {
      title: "6. Contact",
      body: "If you have any questions about this Privacy Policy or how Shob Link protects your data, email us anytime at tanvirrafi990@gmail.com.",
    },
  ];

  return (
    <div className="shob-home">
      <section className="h-hero" style={{ paddingBottom: 56 }}>
        <Aurora />
        <div className="h-wrap h-hero-copy">
          <h1>
            Your data stays <span className="h-grad-text">yours.</span>
          </h1>
          <p className="h-lede">
            Clear, transparent privacy practices for every creator on shoblink.me. Last updated
            November 2026.
          </p>
        </div>
      </section>

      <section className="h-section" style={{ paddingTop: 24, paddingBottom: 88 }}>
        <div className="h-wrap" style={{ maxWidth: 860 }}>
          <div className="h-glass rounded-[30px] p-6 sm:p-10">
            <div className="space-y-7">
              {sections.map((s) => (
                <section
                  key={s.title}
                  className="border-t border-[rgba(10,20,36,0.08)] pt-6 first:border-t-0 first:pt-0"
                >
                  <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-ink sm:text-[21px]">
                    {s.title}
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)] sm:text-[16px]">
                    {s.body}
                  </p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>

      <HomeFooter />
    </div>
  );
}
