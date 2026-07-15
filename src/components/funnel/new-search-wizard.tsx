import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  Globe,
  Layers,
  ListChecks,
  Loader2,
  MapPin,
  MessageCircleQuestion,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { GuidedChat } from "@/components/chat/guided-chat";
import { EMPTY_ICP_DRAFT, ICP_CHAT_GREETING, IcpDraftPanel } from "@/components/icp/add-icp-chat";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/lib/demo-store";
import { CURRENT_USER_ID, useIcps, type ICP } from "@/lib/icp-store";
import { useFunnel } from "@/lib/funnel-store";
import {
  anglesSystem,
  icpDiscoverySystem,
  parseAnglesState,
  parseIcpState,
  stripAnglesState,
  stripIcpState,
  type IcpDraft,
} from "@/lib/mateos";
import { cn } from "@/lib/utils";

/* ────────────────────────────────────────────────────────────
   New search wizard:
   1. pick an ICP (or build a temporary one with Mateos)
   2. sharpen with angles (skippable; skipped entirely for temp ICPs)
   3. fake multi-step search, then leads land in the funnel
   ──────────────────────────────────────────────────────────── */

type Step = "pick" | "temp-icp" | "angles" | "searching";

// What the search runs against - either a saved ICP or a temporary draft.
type SearchTarget = {
  name: string;
  industry: string;
  size: string;
  locations: string[];
  titles: string[];
  summaryForPrompt: string;
};

export function NewSearchWizard({ onClose }: { onClose: () => void }) {
  const { name, workspace } = getProfile();
  const { icps } = useIcps();
  const { addLeadsFromSearch } = useFunnel();

  const [step, setStep] = useState<Step>("pick");
  const [target, setTarget] = useState<SearchTarget | null>(null);

  // temp ICP chat state
  const [tempDraft, setTempDraft] = useState<IcpDraft>(EMPTY_ICP_DRAFT);
  const [tempName, setTempName] = useState<string | null>(null);

  // angles chat state
  const [angles, setAngles] = useState<string[]>([]);

  const searching = step === "searching";

  function pickIcp(icp: ICP) {
    setTarget({
      name: icp.name,
      industry: icp.industry,
      size: icp.size,
      locations: icp.locations,
      titles: icp.titles,
      summaryForPrompt: [
        `Name: ${icp.name}`,
        icp.description && `Description: ${icp.description}`,
        icp.industry && `Industry: ${icp.industry}`,
        icp.size && `Company size: ${icp.size}`,
        icp.locations.length > 0 && `Locations: ${icp.locations.join(", ")}`,
        icp.titles.length > 0 && `Buyer titles: ${icp.titles.join(", ")}`,
        icp.notes.length > 0 && `Notes: ${icp.notes.join("; ")}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });
    setAngles([]);
    setStep("angles");
  }

  function startSearchFromTemp() {
    const finalName = (tempName ?? tempDraft.name).trim() || "Temporary profile";
    setTarget({
      name: finalName,
      industry: tempDraft.industry,
      size: tempDraft.size,
      locations: tempDraft.locations,
      titles: tempDraft.titles,
      summaryForPrompt: "",
    });
    setStep("searching");
  }

  const stepNumber = step === "pick" ? 1 : searching ? 3 : 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
        onClick={searching ? undefined : onClose}
        aria-hidden
      />

      <div className="relative flex h-full max-h-[720px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border bg-card shadow-xl">
        {/* header */}
        <div className="flex shrink-0 items-center gap-3 border-b px-5 py-3.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border bg-card shadow-xs">
            <Target className="h-4 w-4 text-amber-700" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold">New lead search</p>
            <p className="text-xs text-muted-foreground">
              {step === "pick" && "Pick the ideal customer profile to hunt for."}
              {step === "temp-icp" && "Describe a one-off profile for this search only."}
              {step === "angles" && `Sharpening the search for ${target?.name}.`}
              {searching && `Searching for ${target?.name}…`}
            </p>
          </div>
          <span className="mr-1 shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
            Step {stepNumber} of 3
          </span>
          {!searching && (
            <button
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* body */}
        {step === "pick" && (
          <PickStep icps={icps} onPick={pickIcp} onTemp={() => setStep("temp-icp")} />
        )}

        {step === "temp-icp" && (
          <>
            <div className="flex min-h-0 flex-1">
              <GuidedChat
                system={icpDiscoverySystem(name, workspace)}
                greeting={ICP_CHAT_GREETING}
                strip={stripIcpState}
                onAssistant={(raw) => {
                  const parsed = parseIcpState(raw);
                  if (parsed) setTempDraft(parsed);
                }}
                className="w-full sm:w-1/2"
              />
              <IcpDraftPanel draft={tempDraft} className="hidden sm:flex sm:w-1/2" />
            </div>
            <WizardFooter onBack={() => setStep("pick")}>
              {tempDraft.ready && (
                <>
                  <input
                    value={tempName ?? tempDraft.name}
                    onChange={(e) => setTempName(e.target.value)}
                    className="h-9 w-56 rounded-md border border-input bg-background px-2.5 text-sm font-semibold focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100"
                  />
                  <Button onClick={startSearchFromTemp}>
                    <Sparkles className="h-4 w-4" />
                    Start search
                  </Button>
                </>
              )}
              {!tempDraft.ready && (
                <p className="text-xs text-muted-foreground">
                  Keep chatting - the search starts once the profile has enough shape.
                </p>
              )}
            </WizardFooter>
          </>
        )}

        {step === "angles" && target && (
          <>
            <div className="flex min-h-0 flex-1">
              <GuidedChat
                system={anglesSystem(name, workspace, target.summaryForPrompt)}
                greeting={`Before I go hunting for ${target.name}, want to sharpen the search? Tell me any fresh angles - recent funding, hiring spikes, a sub-segment to prioritise - or ask me to suggest a few. You can also just start the search.`}
                strip={stripAnglesState}
                onAssistant={(raw) => {
                  const parsed = parseAnglesState(raw);
                  if (parsed) setAngles(parsed.angles);
                }}
                placeholder="Add an angle, or ask for suggestions…"
                className="w-full sm:w-1/2"
              />
              <AnglesPanel target={target} angles={angles} className="hidden sm:flex sm:w-1/2" />
            </div>
            <WizardFooter onBack={() => setStep("pick")}>
              <Button variant="ghost" onClick={() => setStep("searching")}>
                Skip
              </Button>
              <Button onClick={() => setStep("searching")}>
                <Sparkles className="h-4 w-4" />
                Start search
                {angles.length > 0 && (
                  <span className="rounded-full bg-white/25 px-1.5 text-xs">
                    {angles.length} angle{angles.length === 1 ? "" : "s"}
                  </span>
                )}
              </Button>
            </WizardFooter>
          </>
        )}

        {searching && target && (
          <SearchingStep
            targetName={target.name}
            onLeadsReady={() => addLeadsFromSearch(target.name, CURRENT_USER_ID)}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
}

/* ── Step 1: pick an ICP ───────────────────────────────────── */

function PickStep({
  icps,
  onPick,
  onTemp,
}: {
  icps: ICP[];
  onPick: (icp: ICP) => void;
  onTemp: () => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto px-5 py-5">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-2.5">
        {icps.map((icp) => (
          <button
            key={icp.id}
            onClick={() => onPick(icp)}
            className="rounded-xl border bg-card p-4 text-left shadow-xs transition-colors hover:border-primary hover:bg-amber-50/40"
          >
            <p className="font-display text-sm font-bold">{icp.name}</p>
            {icp.description && (
              <p className="mt-0.5 text-xs text-muted-foreground">{icp.description}</p>
            )}
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {icp.industry && (
                <span className="flex items-center gap-1">
                  <Briefcase className="h-3 w-3" />
                  {icp.industry}
                </span>
              )}
              {icp.size && (
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {icp.size}
                </span>
              )}
              {icp.locations.length > 0 && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {icp.locations.join(", ")}
                </span>
              )}
            </div>
          </button>
        ))}

        <button
          onClick={onTemp}
          className="flex items-center gap-3 rounded-xl border border-dashed bg-card p-4 text-left transition-colors hover:border-primary hover:bg-amber-50/40"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-card shadow-xs">
            <Logo className="h-4 w-4" />
          </span>
          <div>
            <p className="flex items-center gap-1.5 font-display text-sm font-bold">
              Create a temporary profile with Mateos
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              A one-off ICP for this search only - it won't be saved to your list.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

/* ── Step 2 side panel: target + collected angles ──────────── */

function AnglesPanel({
  target,
  angles,
  className,
}: {
  target: SearchTarget;
  angles: string[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "shrink-0 flex-col overflow-y-auto border-l bg-muted/20 px-4 py-5",
        className
      )}
    >
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
        Searching for
      </p>
      <div className="mt-2 rounded-lg border bg-card p-3 shadow-xs">
        <p className="font-display text-sm font-bold">{target.name}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {target.industry && (
            <span className="flex items-center gap-1">
              <Briefcase className="h-3 w-3" />
              {target.industry}
            </span>
          )}
          {target.size && (
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {target.size}
            </span>
          )}
          {target.locations.length > 0 && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {target.locations.join(", ")}
            </span>
          )}
        </div>
      </div>

      <p className="mt-5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
        <MessageCircleQuestion className="h-3 w-3" />
        New angles for this search
      </p>
      {angles.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted-foreground/60">
          Nothing yet - they'll appear as you chat.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {angles.map((a) => (
            <li key={a} className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-1.5 text-xs text-amber-950">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
              <span className="flex-1">{a}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Shared footer ─────────────────────────────────────────── */

function WizardFooter({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-t bg-muted/20 px-5 py-3">
      <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground">
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </div>
  );
}

/* ── Step 3: the fake search run ───────────────────────────── */

const SEARCH_STEPS: { label: string; detail: string; icon: typeof Globe; ms: number }[] = [
  { label: "Searching for signals", detail: "Job posts, funding news, hiring data, tech stacks", icon: Globe, ms: 3200 },
  { label: "Scoring signals", detail: "Weighing each signal against what converts for you", icon: BarChart3, ms: 2500 },
  { label: "Clustering signals", detail: "Grouping related signals by company", icon: Layers, ms: 2200 },
  { label: "Learning about the companies", detail: "Websites, LinkedIn, news and reviews", icon: Building2, ms: 3400 },
  { label: "Scoring opportunities", detail: "Ranking against your ICP and closed-won deals", icon: Sparkles, ms: 2600 },
  { label: "Preparing leads", detail: "Writing the why-now story for each one", icon: ListChecks, ms: 2100 },
];

function SearchingStep({
  targetName,
  onLeadsReady,
  onClose,
}: {
  targetName: string;
  onLeadsReady: () => void;
  onClose: () => void;
}) {
  const [completed, setCompleted] = useState(0);
  const finishedRef = useRef(false);

  const allDone = completed >= SEARCH_STEPS.length;

  // State-driven scheduler (StrictMode-safe, same pattern as ThinkingTrace).
  useEffect(() => {
    if (allDone) {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onLeadsReady();
      }
      return;
    }
    const t = window.setTimeout(
      () => setCompleted((c) => c + 1),
      SEARCH_STEPS[completed]?.ms ?? 1500
    );
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completed, allDone]);

  return (
    <div className="flex flex-1 flex-col items-center overflow-y-auto px-5 py-8">
      <div className="w-full max-w-md">
        <ul className="flex flex-col gap-3.5">
          {SEARCH_STEPS.map((s, idx) => {
            const stepDone = idx < completed;
            const active = idx === completed;
            return (
              <li
                key={s.label}
                className={cn(
                  "flex items-center gap-3 transition-opacity",
                  !stepDone && !active && "opacity-40"
                )}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-card shadow-xs">
                  <s.icon
                    className={cn(
                      "h-4 w-4",
                      stepDone ? "text-teal-600" : active ? "text-amber-600" : "text-muted-foreground"
                    )}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block text-sm",
                      active ? "font-semibold text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {s.label}
                  </span>
                  {active && (
                    <span className="block truncate text-xs text-muted-foreground">{s.detail}</span>
                  )}
                </span>
                {stepDone ? (
                  <Check className="h-4 w-4 shrink-0 text-teal-600" />
                ) : active ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-600" />
                ) : (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/30" />
                )}
              </li>
            );
          })}

          {/* Done row */}
          <li className={cn("flex items-center gap-3 transition-opacity", !allDone && "opacity-40")}>
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-xs",
                allDone ? "border-teal-200 bg-teal-50" : "bg-card"
              )}
            >
              <Check className={cn("h-4 w-4", allDone ? "text-teal-600" : "text-muted-foreground")} />
            </span>
            <span
              className={cn(
                "flex-1 text-sm",
                allDone ? "font-semibold text-foreground" : "text-muted-foreground"
              )}
            >
              Done
            </span>
          </li>
        </ul>

        {allDone && (
          <div className="mt-7 rounded-xl border border-teal-200 bg-teal-50/60 p-4 text-center">
            <p className="font-display text-sm font-bold text-teal-900">
              Found 3 new leads for {targetName}
            </p>
            <p className="mt-1 text-xs text-teal-800/80">
              They've been added to your funnel, assigned to you.
            </p>
            <Button className="mt-3" onClick={onClose}>
              View leads
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
