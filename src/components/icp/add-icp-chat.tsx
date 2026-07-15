import { useState } from "react";
import {
  Briefcase,
  Check,
  MapPin,
  Sparkles,
  StickyNote,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { GuidedChat } from "@/components/chat/guided-chat";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/lib/demo-store";
import { initials, type Person } from "@/lib/icp-store";
import {
  icpDiscoverySystem,
  parseIcpState,
  stripIcpState,
  type IcpDraft,
} from "@/lib/mateos";
import { cn } from "@/lib/utils";

type NewIcp = {
  name: string;
  description: string;
  industry: string;
  size: string;
  locations: string[];
  titles: string[];
  notes: string[];
  assigned: string[];
};

export const EMPTY_ICP_DRAFT: IcpDraft = {
  name: "",
  summary: "",
  industry: "",
  size: "",
  locations: [],
  titles: [],
  notes: [],
  ready: false,
};

export const ICP_CHAT_GREETING =
  "Let's build a new Ideal Customer Profile. First - what are you selling, and who's it a great fit for?";

export function AddIcpChat({
  team,
  currentUserId,
  onClose,
  onCreate,
}: {
  team: Person[];
  currentUserId: string;
  onClose: () => void;
  onCreate: (icp: NewIcp) => void;
}) {
  const { name, workspace } = getProfile();
  const system = icpDiscoverySystem(name, workspace);

  const [draft, setDraft] = useState<IcpDraft>(EMPTY_ICP_DRAFT);
  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [assigned, setAssigned] = useState<string[]>([currentUserId]);
  const [assignOpen, setAssignOpen] = useState(false);

  const suggestedName = nameOverride ?? draft.name;
  const unassigned = team.filter((p) => !assigned.includes(p.id));

  function create() {
    const finalName = suggestedName.trim() || "New ideal customer";
    onCreate({
      name: finalName,
      description: draft.summary,
      industry: draft.industry,
      size: draft.size,
      locations: draft.locations,
      titles: draft.titles,
      notes: draft.notes,
      assigned,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={onClose} aria-hidden />

      <div className="relative flex h-full max-h-[720px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border bg-card shadow-xl">
        {/* header */}
        <div className="flex shrink-0 items-center gap-3 border-b px-5 py-3.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border bg-card shadow-xs">
            <Logo className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold">New Ideal Customer Profile</p>
            <p className="text-xs text-muted-foreground">
              Chat with Mateos to shape it - I'll fill in the details as we go.
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <GuidedChat
            system={system}
            greeting={ICP_CHAT_GREETING}
            strip={stripIcpState}
            onAssistant={(raw) => {
              const parsed = parseIcpState(raw);
              if (parsed) setDraft(parsed);
            }}
            className="w-full sm:w-1/2"
          />
          <IcpDraftPanel draft={draft} className="hidden sm:flex sm:w-1/2" />
        </div>

        {/* ready-to-save footer */}
        {draft.ready && (
          <div className="shrink-0 border-t border-amber-200 bg-amber-50/60 px-5 py-4">
            <div className="flex items-center gap-2 text-amber-900">
              <Sparkles className="h-4 w-4 text-amber-700" />
              <p className="font-display text-sm font-bold">Ready to save</p>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-4">
              <div className="min-w-[220px] flex-1">
                <label className="font-mono text-[10px] uppercase tracking-wider text-amber-800/70">
                  Name
                </label>
                <input
                  value={suggestedName}
                  onChange={(e) => setNameOverride(e.target.value)}
                  className="mt-1 w-full rounded-md border border-amber-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-amber-950 focus-visible:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                />
              </div>

              <div className="relative">
                <label className="font-mono text-[10px] uppercase tracking-wider text-amber-800/70">
                  Assigned to
                </label>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {assigned.map((pid) => {
                    const person = team.find((p) => p.id === pid);
                    if (!person) return null;
                    return (
                      <span
                        key={pid}
                        className="flex items-center gap-1.5 rounded-full border border-amber-300 bg-white py-0.5 pl-0.5 pr-2 text-xs font-semibold text-amber-950"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-200 text-[9px] font-bold text-amber-900">
                          {initials(person.name)}
                        </span>
                        {person.name}
                        <button
                          onClick={() => setAssigned((a) => a.filter((p) => p !== pid))}
                          className="text-amber-700/70 hover:text-destructive"
                          title="Remove"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}

                  <button
                    onClick={() => setAssignOpen((o) => !o)}
                    disabled={unassigned.length === 0}
                    className="flex items-center gap-1 rounded-full border border-dashed border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-800/80 transition-colors hover:border-amber-500 disabled:opacity-50"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Assign
                  </button>

                  {assignOpen && unassigned.length > 0 && (
                    <>
                      <button
                        className="fixed inset-0 z-40 cursor-default"
                        onClick={() => setAssignOpen(false)}
                        aria-hidden
                      />
                      <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-lg border bg-popover p-1 shadow-lg">
                        {unassigned.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => {
                              setAssigned((a) => [...a, p.id]);
                              setAssignOpen(false);
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-medium transition-colors hover:bg-muted"
                          >
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-secondary-foreground">
                              {initials(p.name)}
                            </span>
                            {p.name}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <Button variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button onClick={create}>
                  <Check className="h-4 w-4" />
                  Create ICP
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Live "Draft ICP" side panel - also used by the Top Funnel search wizard. */
export function IcpDraftPanel({ draft, className }: { draft: IcpDraft; className?: string }) {
  return (
    <div
      className={cn(
        "shrink-0 flex-col overflow-y-auto border-l bg-muted/20 px-4 py-5",
        className
      )}
    >
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
        Draft ICP
      </p>
      <div className="mt-3 flex flex-col gap-3.5">
        <DraftField icon={Briefcase} label="Industry" value={draft.industry} />
        <DraftField icon={Users} label="Company size" value={draft.size} />
        <DraftChips icon={MapPin} label="Locations" items={draft.locations} />
        <DraftChips icon={Briefcase} label="Buyer titles" items={draft.titles} />
        <DraftChips icon={StickyNote} label="Notes" items={draft.notes} stacked />
      </div>
    </div>
  );
}

function DraftField({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Briefcase;
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
        <Icon className="h-3 w-3" />
        {label}
      </p>
      <p className={cn("mt-1 text-sm font-medium", !value && "text-muted-foreground/60")}>
        {value || "Not yet mentioned"}
      </p>
    </div>
  );
}

function DraftChips({
  icon: Icon,
  label,
  items,
  stacked,
}: {
  icon: typeof Briefcase;
  label: string;
  items: string[];
  stacked?: boolean;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
        <Icon className="h-3 w-3" />
        {label}
      </p>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground/60">Not yet mentioned</p>
      ) : stacked ? (
        <ul className="mt-1.5 flex flex-col gap-1">
          {items.map((it) => (
            <li key={it} className="flex items-start gap-1.5 text-xs">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
              <span className="flex-1">{it}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {items.map((it) => (
            <span
              key={it}
              className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium"
            >
              {it}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
