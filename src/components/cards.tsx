import { useState } from "react";
import { ArrowUpRight, BadgeCheck, Eye, Heart, Users } from "lucide-react";
import type { Creator } from "../data/sample";
import { navigate } from "../store";
import { Badge, cx } from "./ui";
import { themeById } from "../data/themes";

export const CATEGORY_TONE: Record<string, string> = {
  Technology: "#477BFF",
  Design: "#7257F5",
  Photography: "#FF7B73",
  Gaming: "#FF4FA3",
  Business: "#191827",
  Education: "#22C79A",
  Lifestyle: "#FFB938",
  Music: "#9146FF",
};

export function ProfileCard({ c }: { c: Creator }) {
  const [liked, setLiked] = useState(false);
  const t = themeById(c.themeId);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[24px] border border-line bg-white transition duration-300 hover:border-[#d6d4cd]">
      <button
        onClick={() => navigate(`/${c.handle}`)}
        className="relative block h-36 overflow-hidden bg-line"
        aria-label={`View ${c.name}'s page`}
      >
        <img
          src={c.cover}
          alt=""
          className="size-full object-cover transition duration-700 group-hover:scale-105"
        />
      </button>
      <button
        aria-label={liked ? "Unfollow" : "Follow"}
        aria-pressed={liked}
        onClick={() => setLiked((l) => !l)}
        className={cx(
          "absolute top-3 right-3 grid size-8 place-items-center rounded-full transition",
          liked ? "bg-coral text-white" : "bg-white/90 text-ink hover:bg-white",
        )}
      >
        <Heart className={cx("size-3.5", liked && "fill-current")} />
      </button>
      <div className="relative flex flex-1 flex-col px-5 pb-5">
        <div className="-mt-8 flex items-end justify-between">
          <img
            src={c.avatar}
            alt=""
            className="size-16 rounded-full bg-line object-cover ring-4 ring-white"
          />
          <span className="mb-1 flex items-center gap-1.5 font-mono text-[10px] text-ink-3 uppercase">
            <span
              className="size-3 rounded-full ring-1 ring-black/10"
              style={{ background: t.bg }}
            />
            {c.category}
          </span>
        </div>
        <h3 className="mt-3 flex items-center gap-1.5 text-[17px] font-semibold tracking-tight text-ink">
          {c.name}
          {c.verified && <BadgeCheck className="size-4 fill-brand-500 text-white" />}
        </h3>
        <p className="font-mono text-[11px] text-ink-3">/{c.handle}</p>
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-2">{c.bio}</p>
        <div className="mt-auto flex items-center gap-4 border-t border-line pt-4 text-[13px] text-ink-2">
          <span className="flex items-center gap-1.5 tabular-nums">
            <Users className="size-3.5 text-ink-4" />
            {c.followers}
          </span>
          <span className="flex items-center gap-1.5 tabular-nums">
            <Eye className="size-3.5 text-ink-4" />
            {c.views}
          </span>
          <button
            onClick={() => navigate(`/${c.handle}`)}
            className="ml-auto flex items-center gap-1 font-medium text-ink transition hover:text-brand-500"
          >
            View <ArrowUpRight className="size-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function StatPill({
  label,
  value,
  tone = "brand",
}: {
  label: string;
  value: string;
  tone?: "brand" | "mint";
}) {
  return (
    <div className="flex items-center gap-2">
      <Badge tone={tone}>{value}</Badge>
      <span className="text-xs text-ink-3">{label}</span>
    </div>
  );
}
