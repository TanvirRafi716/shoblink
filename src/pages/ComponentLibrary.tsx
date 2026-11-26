import { useState, type ReactNode } from "react";
import { ArrowRight, Heart, Info, Plus, Search, Settings } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Eyebrow,
  Field,
  IconButton,
  Input,
  Modal,
  Select,
  Tabs,
  Textarea,
  Toggle,
  Tooltip,
} from "../components/ui";
import { ProfileCard } from "../components/cards";
import { LinkCard } from "./dashboard/Links";
import { STATS, StatCard, ProgressRing } from "./dashboard/Overview";
import { AreaTrend, BarTrend, Donut } from "../components/charts";
import { ProfilePhone, ThemeSwatchPreview } from "../components/profile";
import { Logo, LogoMark, PLATFORMS, PlatformIcon } from "../components/icons";
import { CREATORS, DEFAULT_LINKS, DEVICES, makeSeries } from "../data/sample";
import { THEMES } from "../data/themes";
import { templatePage } from "./Landing";
import type { Platform } from "../types";

const PALETTE = [
  ["Vibrant Violet", "#7257F5", "Primary"],
  ["Electric Blue", "#477BFF", "Secondary"],
  ["Coral", "#FF7B73", "Accent"],
  ["Mint", "#1FB985", "Success"],
  ["Lilac", "#E7E2FF", "Tint"],
  ["Deep Charcoal", "#191827", "Text"],
  ["Paper", "#F7F7F4", "Background"],
];

function Block({
  title,
  desc,
  children,
  className,
}: {
  title: string;
  desc?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <h2 className="border-b border-line pb-3 text-2xl font-semibold tracking-tight">{title}</h2>
      {desc && <p className="mt-1 text-sm text-ink-3">{desc}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function ComponentLibrary() {
  const [toggle, setToggle] = useState(true);
  const [tab, setTab] = useState<"one" | "two" | "three">("one");
  const [sel, setSel] = useState<"a" | "b" | "c">("a");
  const [modal, setModal] = useState(false);
  const [link, setLink] = useState(DEFAULT_LINKS[1]);
  const data = makeSeries(14);

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-28 pb-24 sm:px-8 sm:pt-36">
      <Eyebrow index="v2">Design system</Eyebrow>
      <h1 className="mt-6 text-[52px] leading-[.9] font-semibold tracking-[-0.05em] sm:text-[88px]">
        Shob Link <span className="accent-serif text-brand-500">components</span>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-3">
        The reusable building blocks behind every screen — color, type, controls, cards, charts,
        themes and device mockups.
      </p>

      <div className="mt-16 space-y-16">
        <Block
          title="Brand & color"
          desc="Bricolage Grotesque for display, Plus Jakarta Sans for UI."
        >
          <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
            <Card className="flex flex-col justify-between gap-6 p-6">
              <div className="flex items-center gap-4">
                <LogoMark className="size-16" />
                <Logo />
              </div>
              <div>
                <p className="text-7xl font-semibold tracking-display">
                  Aa <span className="accent-serif text-brand-500">Aa</span>
                </p>
                <p className="mt-3 text-2xl font-semibold tracking-tight">Geist — display & UI</p>
                <p className="text-ink-3">
                  Instrument Serif italic for accents · Geist Mono for labels
                </p>
              </div>
            </Card>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PALETTE.map(([n, c, r]) => (
                <div key={c} className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                  <div className="h-20" style={{ background: c }} />
                  <div className="p-3">
                    <p className="text-sm font-medium">{n}</p>
                    <p className="font-mono text-xs text-ink-3">
                      {c} · {r}
                    </p>
                  </div>
                </div>
              ))}
              <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                <div className="h-20 bg-lime" />
                <div className="p-3">
                  <p className="text-sm font-medium">Lime</p>
                  <p className="font-mono text-xs text-ink-3">#D4F56B · Highlight</p>
                </div>
              </div>
            </div>
          </div>
        </Block>

        <Block title="Buttons">
          <Card className="flex flex-wrap items-center gap-3 p-6">
            <Button>
              Primary <ArrowRight className="size-4" />
            </Button>
            <Button variant="dark">Dark</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="soft">Soft</Button>
            <Button variant="coral">Coral</Button>
            <Button variant="ghost">Ghost</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button size="xl">Extra large</Button>
            <Button disabled>Disabled</Button>
            <IconButton label="Settings">
              <Settings className="size-[18px]" />
            </IconButton>
            <IconButton label="Like">
              <Heart className="size-[18px]" />
            </IconButton>
          </Card>
        </Block>

        <div className="grid gap-8 lg:grid-cols-2">
          <Block title="Inputs & dropdowns">
            <Card className="space-y-4 p-6">
              <Field label="Text input">
                <Input placeholder="Your name" />
              </Field>
              <Field label="With icon">
                <Input icon={<Search className="size-4" />} placeholder="Search creators" />
              </Field>
              <Field label="With prefix">
                <Input prefix="shoblink.me/" defaultValue="mayarahman" />
              </Field>
              <Field label="Textarea" hint="0/160">
                <Textarea rows={2} placeholder="Short bio" />
              </Field>
              <Field label="Dropdown">
                <Select
                  value={sel}
                  onChange={setSel}
                  options={[
                    { value: "a", label: "Last 7 days" },
                    { value: "b", label: "Last 30 days" },
                    { value: "c", label: "Last 90 days" },
                  ]}
                />
              </Field>
            </Card>
          </Block>
          <Block title="Toggles, tabs, tooltips & badges">
            <Card className="space-y-6 p-6">
              <div className="flex items-center gap-4">
                <Toggle checked={toggle} onChange={setToggle} label="Demo toggle" />
                <Toggle
                  checked={!toggle}
                  onChange={(v) => setToggle(!v)}
                  size="sm"
                  label="Small toggle"
                />
                <span className="text-sm text-ink-3">{toggle ? "On" : "Off"}</span>
              </div>
              <Tabs
                value={tab}
                onChange={setTab}
                items={[
                  { value: "one", label: "Themes" },
                  { value: "two", label: "Buttons" },
                  { value: "three", label: "Fonts" },
                ]}
              />
              <div className="flex flex-wrap gap-2">
                <Badge>Brand</Badge>
                <Badge tone="blue">Blue</Badge>
                <Badge tone="coral">Coral</Badge>
                <Badge tone="mint">+24%</Badge>
                <Badge tone="sun">Pro</Badge>
                <Badge tone="dark">Dark</Badge>
                <Badge tone="gray">Hidden</Badge>
              </div>
              <div className="flex items-center gap-4">
                <Tooltip label="I'm a tooltip">
                  <Button variant="secondary" size="sm">
                    <Info className="size-4" /> Hover me
                  </Button>
                </Tooltip>
                <Button size="sm" onClick={() => setModal(true)}>
                  Open modal
                </Button>
                <ProgressRing pct={72} size={56} />
              </div>
              <div className="flex -space-x-3">
                {CREATORS.slice(0, 6).map((c) => (
                  <Avatar key={c.handle} src={c.avatar} size={40} ring />
                ))}
              </div>
            </Card>
          </Block>
        </div>

        <Block title="Cards" desc="Statistic cards, profile cards and link cards.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => (
              <StatCard key={s.key} s={s} series={data.map((d) => d.views)} />
            ))}
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr_1.4fr]">
            <ProfileCard c={CREATORS[2]} />
            <ProfileCard c={CREATORS[1]} />
            <div className="divide-y divide-line self-start overflow-hidden rounded-2xl border border-line">
              <LinkCard
                link={link}
                onToggle={(v) => setLink({ ...link, enabled: v })}
                onFeature={() => setLink({ ...link, featured: !link.featured })}
                onEdit={() => {}}
                onDelete={() => {}}
              />
              <LinkCard
                link={DEFAULT_LINKS[0]}
                onToggle={() => {}}
                onFeature={() => {}}
                onEdit={() => {}}
                onDelete={() => {}}
              />
              <LinkCard
                link={DEFAULT_LINKS[6]}
                onToggle={() => {}}
                onFeature={() => {}}
                onEdit={() => {}}
                onDelete={() => {}}
              />
            </div>
          </div>
        </Block>

        <Block title="Charts">
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr_.8fr]">
            <Card className="p-5">
              <AreaTrend
                data={data}
                series={[
                  { key: "views", color: "#7257F5", name: "Views" },
                  { key: "clicks", color: "#FF7B73", name: "Clicks" },
                ]}
                height={220}
              />
            </Card>
            <Card className="p-5">
              <BarTrend data={data} dataKey="clicks" name="Clicks" height={220} />
            </Card>
            <Card className="grid place-items-center p-5">
              <Donut
                data={DEVICES}
                size={180}
                center={<p className="text-2xl font-semibold tracking-tight">78%</p>}
              />
            </Card>
          </div>
        </Block>

        <Block title="Theme previews">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {THEMES.map((t) => (
              <div key={t.id} className="overflow-hidden rounded-2xl ring-1 ring-line">
                <ThemeSwatchPreview themeId={t.id} className="h-44" />
                <p className="bg-white px-3 py-2 text-xs font-medium">{t.name}</p>
              </div>
            ))}
          </div>
        </Block>

        <Block title="Social icons">
          <Card className="flex flex-wrap gap-3 p-6">
            {(Object.keys(PLATFORMS) as Platform[]).map((p) => (
              <Tooltip key={p} label={PLATFORMS[p].label}>
                <span
                  className="grid size-12 place-items-center rounded-2xl text-white"
                  style={{ background: PLATFORMS[p].color }}
                >
                  <PlatformIcon platform={p} className="size-5" />
                </span>
              </Tooltip>
            ))}
          </Card>
        </Block>

        <Block title="Mobile mockups">
          <div className="no-scrollbar -mx-5 flex gap-6 overflow-x-auto px-5 pb-6">
            {["aurora", "sunset", "neon", "elegant", "clean"].map((id) => {
              const pg = templatePage(id);
              return (
                <ProfilePhone
                  key={id}
                  profile={pg.profile}
                  links={pg.links}
                  content={pg.content}
                  width={240}
                />
              );
            })}
          </div>
        </Block>
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Example modal"
        description="Used for adding links, upgrades and confirmations."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button onClick={() => setModal(false)}>
              <Plus className="size-4" /> Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-2">
          Modals trap attention, close on Escape and on backdrop click, and slide up as a sheet on
          mobile.
        </p>
      </Modal>
    </div>
  );
}
