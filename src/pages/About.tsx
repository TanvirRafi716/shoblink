import { useEffect } from "react";
import { Globe2, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Aurora, ClaimForm, HomeFooter } from "./home/Home";
import "./home/home.css";

export default function About() {
  useEffect(() => {
    document.body.classList.add("shob-home-active");
    document.title = "About | Shob Link";
    return () => {
      document.body.classList.remove("shob-home-active");
      document.title = "Shob Link — One link for everything you make";
    };
  }, []);

  const pillars = [
    {
      icon: Sparkles,
      title: "100% Free Forever",
      body: "Every theme, custom background, layout, video block, gallery, shop block, and real-time analytics tool is free for every creator.",
    },
    {
      icon: Zap,
      title: "Fast & Clean by Design",
      body: "Your shoblink.me page loads in milliseconds on any phone or browser, putting your links and content front and center.",
    },
    {
      icon: ShieldCheck,
      title: "Privacy-First Security",
      body: "Passwords are protected with scrypt hashing, sessions use secure HttpOnly cookies, and we never sell your data.",
    },
    {
      icon: Globe2,
      title: "Built for Every Creator",
      body: "Whether you are a YouTuber, musician, designer, developer, or business owner, one short shoblink.me/yourname link connects everything.",
    },
  ];

  return (
    <div className="shob-home">
      <section className="h-hero" style={{ paddingBottom: 72 }}>
        <Aurora />
        <div className="h-wrap h-hero-copy">
          <h1>
            One link for <span className="h-grad-text">everything.</span>
          </h1>
          <p className="h-lede">
            Shob Link helps creators, builders, and businesses share all their social profiles,
            videos, photos, and products from one fast, customizable page — free forever.
          </p>
        </div>
      </section>

      <section className="h-section" style={{ paddingTop: 32, paddingBottom: 72 }}>
        <div className="h-wrap">
          <div className="grid gap-4 sm:grid-cols-2">
            {pillars.map((item, i) => (
              <div key={item.title} className="h-glass rounded-[30px] p-7 transition hover:-translate-y-1">
                <div className="h-step-top">
                  <span
                    className="h-step-icon"
                    style={
                      i === 1
                        ? {
                            background: "linear-gradient(135deg, #ffc857, #ff7a45)",
                            boxShadow: "0 10px 22px -10px rgba(255, 122, 69, 0.7)",
                          }
                        : i === 2
                          ? {
                              background: "linear-gradient(135deg, #5eead4, #10b981)",
                              boxShadow: "0 10px 22px -10px rgba(16, 185, 129, 0.7)",
                            }
                          : undefined
                    }
                  >
                    <item.icon size={20} />
                  </span>
                  <span className="h-step-num">0{i + 1}</span>
                </div>
                <h3 className="mt-7 text-[22px] font-semibold tracking-[-0.03em] text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--muted)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="h-final">
        <div className="h-wrap">
          <div className="h-final-card">
            <Aurora variant="cta" />
            <div className="h-final-copy">
              <h2>Claim your link before someone else does.</h2>
              <p>Free forever. No subscriptions.</p>
            </div>
            <ClaimForm id="about-username" onColor />
          </div>
        </div>
      </section>

      <HomeFooter />
    </div>
  );
}
