import { memo, useEffect, useRef, useState } from "react";

export type MascotMood = "idle" | "typing" | "password" | "away" | "error";

interface AuthMascotsProps {
  mood: MascotMood;
  typedLength?: number;
  compact?: boolean;
  formDirection?: "right" | "down";
}

/**
 * High-expressiveness 60fps pure-SVG interactive mascots.
 * Uses a lightweight spring-lerp rAF loop directly on SVG <g> refs (zero React re-renders,
 * zero CSS-calc SVG quirks, auto-sleeps when settled for 0% idle CPU).
 */
export const AuthMascots = memo(function AuthMascots({
  mood,
  typedLength = 0,
  compact = false,
  formDirection = "right",
}: AuthMascotsProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const bodyRefs = useRef<(SVGGElement | null)[]>([]);
  const pupilRefs = useRef<(SVGGElement | null)[]>([]);
  const pointerRef = useRef({ x: 0, y: 0 });
  const curRef = useRef({ x: 0, y: 0 });
  const sourceRef = useRef<"pointer" | "typing">("pointer");
  const kickRef = useRef<() => void>(() => {});
  const moodRef = useRef({ mood, typedLength, formDirection });
  moodRef.current = { mood, typedLength, formDirection };

  const [boop, setBoop] = useState(false);

  // Switch gaze to typing smoothly whenever the user focuses/types, WITHOUT resetting curRef!
  useEffect(() => {
    if (mood === "typing" || mood === "password") {
      sourceRef.current = "typing";
    }
    kickRef.current();
  }, [mood, typedLength, formDirection]);

  useEffect(() => {
    let raf = 0;

    // Depth factors for the 4 characters: [coral, pink, mint, blue]
    const bodyDepth = [1.0, 0.85, 1.15, 1.35];

    const getTarget = () => {
      const { mood: m, typedLength: len, formDirection: dir } = moodRef.current;
      const scan = Math.min(1, len / 20);

      if (m === "away") {
        // Dramatic whip away to the far left & slightly up (always refuses to peek)
        return { x: -1.35, y: -0.55 };
      }
      if ((m === "typing" || m === "password") && sourceRef.current === "typing") {
        if (dir === "down") {
          return { x: -0.9 + scan * 1.8, y: 1.05 };
        }
        return { x: 1.15, y: m === "password" ? 0.45 : -0.15 + scan * 0.55 };
      }
      return pointerRef.current;
    };

    const tick = () => {
      raf = 0;
      const target = getTarget();
      const cur = curRef.current;
      cur.x += (target.x - cur.x) * 0.16;
      cur.y += (target.y - cur.y) * 0.16;

      // Apply unmistakable pupil motion (±9.2px X, ±6.8px Y)
      const px = (cur.x * 9.2).toFixed(2);
      const py = (cur.y * 6.8).toFixed(2);
      const pupilT = `translate(${px}px, ${py}px)`;
      for (let i = 0; i < pupilRefs.current.length; i++) {
        const el = pupilRefs.current[i];
        if (el) el.style.transform = pupilT;
      }

      // Apply rich parallax body lean + head tilt per character
      for (let i = 0; i < bodyRefs.current.length; i++) {
        const el = bodyRefs.current[i];
        if (!el) continue;
        const d = bodyDepth[i] ?? 1;
        const bx = (cur.x * 17 * d).toFixed(2);
        const by = (cur.y * 8 * d).toFixed(2);
        const rot = (cur.x * 8.5 * d).toFixed(2);
        el.style.transform = `translate(${bx}px, ${by}px) rotate(${rot}deg)`;
      }

      if (Math.abs(target.x - cur.x) > 0.004 || Math.abs(target.y - cur.y) > 0.004) {
        raf = requestAnimationFrame(tick);
      }
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    kickRef.current = kick;

    const updateFromPoint = (clientX: number, clientY: number) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      pointerRef.current = {
        x: Math.max(-1.1, Math.min(1.1, (clientX - cx) / Math.max(160, window.innerWidth * 0.32))),
        y: Math.max(-1.0, Math.min(1.0, (clientY - cy) / Math.max(140, window.innerHeight * 0.32))),
      };
      sourceRef.current = "pointer";
      kick();
    };

    const onPointer = (e: PointerEvent) => updateFromPoint(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updateFromPoint(t.clientX, t.clientY);
    };

    kick();

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const isAway = mood === "away";
  const isPassword = mood === "password";
  const isError = mood === "error";

  const triggerBoop = () => {
    setBoop(true);
    window.setTimeout(() => setBoop(false), 380);
  };

  const setBody = (idx: number) => (el: SVGGElement | null) => {
    bodyRefs.current[idx] = el;
  };
  const setPupil = (idx: number) => (el: SVGGElement | null) => {
    pupilRefs.current[idx] = el;
  };

  return (
    <div
      ref={wrapRef}
      onClick={triggerBoop}
      className={`relative cursor-pointer select-none ${isError ? "mascot-shake" : ""} ${boop ? "mascot-boop" : ""}`}
    >
      <style>{`
        @keyframes mascotPop {
          0% { transform: translateY(34px) scale(0.92); opacity: 0; }
          65% { transform: translateY(-6px) scale(1.02); opacity: 1; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes mascotShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-11px); }
          40% { transform: translateX(11px); }
          60% { transform: translateX(-7px); }
          80% { transform: translateX(7px); }
        }
        @keyframes mascotBoop {
          0%, 100% { transform: translateY(0) scale(1); }
          40% { transform: translateY(-12px) scale(1.05); }
          75% { transform: translateY(2px) scale(0.97); }
        }
        @keyframes mascotBlink {
          0%, 93%, 100% { transform: scaleY(1); }
          96.5% { transform: scaleY(0.08); }
        }
        .mascot-enter-1 { animation: mascotPop 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.03s both; }
        .mascot-enter-2 { animation: mascotPop 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both; }
        .mascot-enter-3 { animation: mascotPop 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.17s both; }
        .mascot-enter-4 { animation: mascotPop 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.24s both; }
        .mascot-shake { animation: mascotShake 0.42s ease-in-out; }
        .mascot-boop { animation: mascotBoop 0.36s cubic-bezier(0.22, 1, 0.36, 1); }
        .mascot-eye-blink { transform-box: fill-box; transform-origin: center; animation: mascotBlink 4.8s infinite; }
        .mascot-eye-blink-2 { transform-box: fill-box; transform-origin: center; animation: mascotBlink 5.9s 1.4s infinite; }
      `}</style>

      <svg
        viewBox={compact ? "25 50 365 280" : "10 46 395 326"}
        className={compact ? "mx-auto block h-36 w-full max-w-[300px]" : "mx-auto block w-full max-w-[360px]"}
        aria-hidden
      >
        {/* Soft ground shadow */}
        <ellipse cx="210" cy="364" rx="152" ry="8" fill="rgba(15, 23, 42, 0.07)" />

        {/* 1. Tall Coral Pill Character (Back Left) */}
        <g className="mascot-enter-4">
          <g ref={setBody(0)} style={{ transformOrigin: "130px 362px", willChange: "transform" }}>
            <rect x="112" y="138" width="12" height="226" rx="6" fill="#FB7185" />
            <rect x="148" y="138" width="12" height="226" rx="6" fill="#FB7185" />
            <rect x="52" y="88" width="150" height="58" rx="29" fill="#FB7185" />

            {isAway && (
              <>
                <ellipse cx="78" cy="122" rx="10" ry="5.5" fill="#FFE4E6" opacity="0.7" />
                <ellipse cx="176" cy="122" rx="10" ry="5.5" fill="#FFE4E6" opacity="0.7" />
              </>
            )}

            {/* Two big perched eyes */}
            <g className={isAway ? "" : "mascot-eye-blink"}>
              <circle cx="113" cy="84" r="16.5" fill="#FFFFFF" />
              {isAway ? (
                <path d="M103 85 Q113 76 123 85" fill="none" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
              ) : (
                <g ref={setPupil(0)}>
                  <circle cx="113" cy="84" r="7" fill="#0F172A" />
                  <circle cx="115.5" cy="81.5" r="2.2" fill="#FFFFFF" />
                </g>
              )}
            </g>
            <g className={isAway ? "" : "mascot-eye-blink"}>
              <circle cx="145" cy="84" r="16.5" fill="#FFFFFF" />
              {isAway ? (
                <path d="M135 85 Q145 76 155 85" fill="none" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
              ) : (
                <g ref={setPupil(1)}>
                  <circle cx="145" cy="84" r="7" fill="#0F172A" />
                  <circle cx="147.5" cy="81.5" r="2.2" fill="#FFFFFF" />
                </g>
              )}
            </g>

            {/* Expressive Mouth */}
            {isAway ? (
              <path d="M112 120 Q127 112 142 120" fill="none" stroke="#881337" strokeWidth="4" strokeLinecap="round" />
            ) : isError ? (
              <ellipse cx="127" cy="119" rx="13" ry="10" fill="#881337" />
            ) : isPassword ? (
              <rect x="80" y="107" width="94" height="21" rx="10.5" fill="#FFFFFF" />
            ) : (
              <g>
                <rect x="86" y="109" width="82" height="19" rx="9.5" fill="#FFFFFF" />
                <line x1="106" y1="109" x2="106" y2="128" stroke="#FB7185" strokeWidth="2.5" />
                <line x1="127" y1="109" x2="127" y2="128" stroke="#FB7185" strokeWidth="2.5" />
                <line x1="148" y1="109" x2="148" y2="128" stroke="#FB7185" strokeWidth="2.5" />
              </g>
            )}
          </g>
        </g>

        {/* 2. Tall Soft-Pink Dome Blob (Back Right) */}
        <g className="mascot-enter-2">
          <g ref={setBody(1)} style={{ transformOrigin: "268px 366px", willChange: "transform" }}>
            <path d="M192 366 L192 215 C192 145 344 145 344 215 L344 366 Z" fill="#F9A8D4" />

            {isAway && (
              <>
                <ellipse cx="222" cy="238" rx="12" ry="6.5" fill="#F472B6" opacity="0.6" />
                <ellipse cx="310" cy="238" rx="12" ry="6.5" fill="#F472B6" opacity="0.6" />
              </>
            )}

            <g className={isAway ? "" : "mascot-eye-blink-2"}>
              <circle cx="244" cy="210" r="18.5" fill="#FFFFFF" />
              <g ref={setPupil(2)}>
                <circle cx="244" cy="210" r="8" fill="#0F172A" />
                <circle cx="246.5" cy="207.5" r="2.5" fill="#FFFFFF" />
              </g>
            </g>
            <g className={isAway ? "" : "mascot-eye-blink-2"}>
              <circle cx="288" cy="210" r="18.5" fill="#FFFFFF" />
              <g ref={setPupil(3)}>
                <circle cx="288" cy="210" r="8" fill="#0F172A" />
                <circle cx="290.5" cy="207.5" r="2.5" fill="#FFFFFF" />
              </g>
            </g>

            {isAway ? (
              <circle cx="258" cy="249" r="5.5" fill="#9D174D" />
            ) : isError ? (
              <ellipse cx="266" cy="252" rx="12" ry="15" fill="#9D174D" />
            ) : (
              <g>
                <path d="M250 242 Q266 266 282 242 Z" fill="#9D174D" />
                <ellipse cx="266" cy="255" rx="8" ry="5" fill="#F472B6" />
              </g>
            )}
          </g>
        </g>

        {/* 3. Mint Fluffy Cloud Monster (Front Left) */}
        <g className="mascot-enter-1">
          <g ref={setBody(2)} style={{ transformOrigin: "126px 366px", willChange: "transform" }}>
            <rect x="104" y="294" width="13" height="72" rx="6.5" fill="#5EEAD4" />
            <rect x="136" y="294" width="13" height="72" rx="6.5" fill="#5EEAD4" />
            <g fill="#5EEAD4">
              <circle cx="126" cy="252" r="46" />
              <circle cx="84" cy="242" r="20" />
              <circle cx="96" cy="212" r="20" />
              <circle cx="126" cy="200" r="21" />
              <circle cx="156" cy="212" r="20" />
              <circle cx="168" cy="242" r="20" />
              <circle cx="158" cy="276" r="20" />
              <circle cx="126" cy="292" r="21" />
              <circle cx="94" cy="276" r="20" />
            </g>

            <g className={isAway ? "" : "mascot-eye-blink"}>
              <circle cx="109" cy="239" r="15" fill="#FFFFFF" />
              <g ref={setPupil(4)}>
                <circle cx="109" cy="239" r="6.5" fill="#0F172A" />
                <circle cx="111.5" cy="236.5" r="2" fill="#FFFFFF" />
              </g>
            </g>
            <g className={isAway ? "" : "mascot-eye-blink"}>
              <circle cx="143" cy="239" r="15" fill="#FFFFFF" />
              <g ref={setPupil(5)}>
                <circle cx="143" cy="239" r="6.5" fill="#0F172A" />
                <circle cx="145.5" cy="236.5" r="2" fill="#FFFFFF" />
              </g>
            </g>

            {/* Little mint hands covering eyes when password is shown */}
            {isAway && (
              <g fill="#14B8A6">
                <ellipse cx="106" cy="246" rx="14" ry="11" transform="rotate(-15 106 246)" />
                <ellipse cx="146" cy="246" rx="14" ry="11" transform="rotate(15 146 246)" />
              </g>
            )}

            {isAway ? (
              <line x1="118" y1="270" x2="134" y2="270" stroke="#0F766E" strokeWidth="4" strokeLinecap="round" />
            ) : isError ? (
              <circle cx="126" cy="270" r="8" fill="#0F766E" />
            ) : (
              <path d="M116 264 Q126 276 136 264" fill="none" stroke="#0F766E" strokeWidth="4" strokeLinecap="round" />
            )}
          </g>
        </g>

        {/* 4. Sky-Blue Round Little Buddy (Front Center) */}
        <g className="mascot-enter-3">
          <g ref={setBody(3)} style={{ transformOrigin: "213px 366px", willChange: "transform" }}>
            <rect x="195" y="324" width="12" height="42" rx="6" fill="#2563EB" />
            <rect x="219" y="324" width="12" height="42" rx="6" fill="#2563EB" />
            <circle cx="213" cy="296" r="44" fill="#3B82F6" />

            <g className={isAway ? "" : "mascot-eye-blink-2"}>
              <circle cx="196" cy="286" r="16" fill="#FFFFFF" />
              <g ref={setPupil(6)}>
                <circle cx="196" cy="286" r="7" fill="#0F172A" />
                <circle cx="198.5" cy="283.5" r="2.2" fill="#FFFFFF" />
              </g>
            </g>
            <g className={isAway ? "" : "mascot-eye-blink-2"}>
              <circle cx="230" cy="286" r="16" fill="#FFFFFF" />
              <g ref={setPupil(7)}>
                <circle cx="230" cy="286" r="7" fill="#0F172A" />
                <circle cx="232.5" cy="283.5" r="2.2" fill="#FFFFFF" />
              </g>
            </g>

            {/* Little blue hands shielding eyes when password is shown */}
            {isAway && (
              <g fill="#1D4ED8">
                <ellipse cx="194" cy="292" rx="13" ry="10" transform="rotate(-12 194 292)" />
                <ellipse cx="232" cy="292" rx="13" ry="10" transform="rotate(12 232 292)" />
              </g>
            )}

            {isAway ? (
              <path d="M206 314 Q213 310 220 314" fill="none" stroke="#1E3A8A" strokeWidth="3.5" strokeLinecap="round" />
            ) : isError ? (
              <circle cx="213" cy="314" r="6.5" fill="#1E3A8A" />
            ) : (
              <path d="M204 310 Q213 321 222 310" fill="none" stroke="#1E3A8A" strokeWidth="3.5" strokeLinecap="round" />
            )}
          </g>
        </g>
      </svg>
    </div>
  );
});
