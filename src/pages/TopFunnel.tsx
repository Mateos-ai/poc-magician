import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GalleryHorizontal,
  List,
  Loader2,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Target,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from "lucide-react";

import { ApolloLogo, HubSpotLogo, LinkedinLogo } from "@/components/brand/integration-logos";
import { NewSearchWizard } from "@/components/funnel/new-search-wizard";
import { WhyNotChat } from "@/components/funnel/why-not-chat";
import { Button } from "@/components/ui/button";
import {
  CONTACT_REJECT_REASONS,
  useFunnel,
  type Contact,
  type Lead,
  type LeadStatus,
} from "@/lib/funnel-store";
import { initials, personName } from "@/lib/icp-store";
import { cn } from "@/lib/utils";

/* ────────────────────────────────────────────────────────────
   Top Your Funnel - review leads found by searches: decide fit,
   work the contacts, and let Mateos learn from every rejection.
   ──────────────────────────────────────────────────────────── */

type TabKey = "in_progress" | "done" | "rejected";

const TABS: { key: TabKey; label: string }[] = [
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" },
  { key: "rejected", label: "Rejected" },
];

const statusTab = (status: LeadStatus): TabKey =>
  status === "done" ? "done" : status === "rejected" ? "rejected" : "in_progress";

export default function TopFunnel() {
  const { leads, markNotFit } = useFunnel();

  const [tab, setTab] = useState<TabKey>("in_progress");
  const [assignee, setAssignee] = useState("all");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [whyNotLead, setWhyNotLead] = useState<Lead | null>(null);
  const [singleView, setSingleView] = useState(false);
  const [cursor, setCursor] = useState(0);

  const assignees = [...new Set(leads.map((l) => l.assignee))];
  const byAssignee = leads.filter((l) => assignee === "all" || l.assignee === assignee);
  const counts = Object.fromEntries(
    TABS.map((t) => [t.key, byAssignee.filter((l) => statusTab(l.status) === t.key).length])
  ) as Record<TabKey, number>;
  const visible = byAssignee.filter((l) => statusTab(l.status) === tab);

  // Keep the single-view cursor valid as leads move between tabs.
  const idx = Math.min(cursor, Math.max(0, visible.length - 1));
  const current = visible[idx];

  function rejectLead(lead: Lead) {
    markNotFit(lead.id);
    setWhyNotLead(lead);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Top Your Funnel
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Mateos hunts companies that match your ideal customers - with the
            why-now spelled out on every lead.
          </p>
        </div>
        {leads.length > 0 && (
          <Button onClick={() => setWizardOpen(true)}>
            <Plus className="h-4 w-4" />
            New search
          </Button>
        )}
      </header>

      {leads.length === 0 ? (
        <EmptyState onStart={() => setWizardOpen(true)} />
      ) : (
        <>
          {/* tabs + assignee filter */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-b pb-px">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setCursor(0);
                }}
                className={cn(
                  "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition-colors",
                  tab === t.key
                    ? "border-primary text-amber-800"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 font-mono text-[10px]",
                    tab === t.key ? "bg-amber-100 text-amber-800" : "bg-muted text-muted-foreground"
                  )}
                >
                  {counts[t.key]}
                </span>
              </button>
            ))}

            <div className="ml-auto flex items-center gap-2">
              <select
                value={assignee}
                onChange={(e) => {
                  setAssignee(e.target.value);
                  setCursor(0);
                }}
                className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium focus-visible:border-primary focus-visible:outline-none"
              >
                <option value="all">All assignees</option>
                {assignees.map((a) => (
                  <option key={a} value={a}>
                    {personName(a)}
                  </option>
                ))}
              </select>

              {/* list ↔ one-at-a-time view toggle */}
              <div className="flex rounded-md border border-input bg-background p-0.5">
                <button
                  title="List view"
                  onClick={() => setSingleView(false)}
                  className={cn(
                    "flex h-6 w-7 items-center justify-center rounded",
                    !singleView ? "bg-amber-100 text-amber-800" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  title="One lead at a time"
                  onClick={() => {
                    setSingleView(true);
                    setCursor(0);
                  }}
                  className={cn(
                    "flex h-6 w-7 items-center justify-center rounded",
                    singleView ? "bg-amber-100 text-amber-800" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <GalleryHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* leads: list, or one at a time */}
          {singleView && current ? (
            <div className="mt-5">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSingleView(false)}
                  className="text-muted-foreground"
                >
                  <List className="h-4 w-4" />
                  Back to list
                </Button>
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    title="Previous lead"
                    disabled={idx === 0}
                    onClick={() => setCursor(idx - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {idx + 1} of {visible.length}
                  </span>
                  <button
                    title="Next lead"
                    disabled={idx >= visible.length - 1}
                    onClick={() => setCursor(idx + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3">
                <LeadCard key={current.id} lead={current} onReject={() => rejectLead(current)} />
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-4">
              {visible.map((lead) => (
                <LeadCard key={lead.id} lead={lead} onReject={() => rejectLead(lead)} />
              ))}
              {visible.length === 0 && (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {tab === "in_progress" && "Nothing in progress - start a new search or check the other tabs."}
                  {tab === "done" && "Nothing finished yet - leads land here once every contact is handled."}
                  {tab === "rejected" && "No rejected leads. Anything you turn down shows up here."}
                </p>
              )}
            </div>
          )}
        </>
      )}

      {wizardOpen && <NewSearchWizard onClose={() => setWizardOpen(false)} />}
      {whyNotLead && <WhyNotChat lead={whyNotLead} onClose={() => setWhyNotLead(null)} />}
    </div>
  );
}

/* ── First-time empty state ────────────────────────────────── */

function EmptyState({ onStart }: { onStart: () => void }) {
  return (
    <div className="mt-16 flex flex-col items-center text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border bg-card shadow-sm">
        <Target className="h-6 w-6 text-amber-700" />
      </span>
      <h2 className="mt-5 font-display text-xl font-extrabold tracking-tight">
        No leads yet
      </h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Point Mateos at one of your ideal customer profiles and it'll come back
        with companies showing real buying signals - and why now is the moment.
      </p>
      <Button className="mt-6" onClick={onStart}>
        <Plus className="h-4 w-4" />
        Start your first search
      </Button>
    </div>
  );
}

/* ── Lead card ─────────────────────────────────────────────── */

function LeadCard({ lead, onReject }: { lead: Lead; onReject: () => void }) {
  const { markGoodFit, revealContacts, revertLead, resolveContact } = useFunnel();
  const [view, setView] = useState<"summary" | "resources">("summary");

  const showContacts =
    lead.status === "contacts" || lead.status === "done" || lead.status === "finding_contacts";

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="p-5">
        {/* header */}
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-brand font-display text-sm font-bold text-white">
            {lead.company.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="font-display text-base font-bold tracking-tight">{lead.company}</h2>
              <a
                href={`https://${lead.domain}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-muted-foreground hover:text-amber-700"
              >
                {lead.domain}
              </a>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {lead.industry} · {lead.size} · {lead.location}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold",
                lead.score >= 85
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-teal-200 bg-teal-50 text-teal-800"
              )}
            >
              {lead.score} match
            </span>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-secondary text-[8px] font-bold text-secondary-foreground">
                {initials(personName(lead.assignee))}
              </span>
              {personName(lead.assignee)}
            </span>
          </div>
        </div>

        {/* ICP tag */}
        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            <Target className="h-2.5 w-2.5" />
            {lead.icpName}
          </span>
        </div>

        {/* summary / resources tabs */}
        <div className="mt-4 flex gap-1 rounded-lg bg-muted/60 p-0.5">
          {(["summary", "resources"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                view === v ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v}
            </button>
          ))}
        </div>

        {view === "summary" ? (
          <div className="mt-4">
            <p className="text-sm leading-relaxed">{lead.summary}</p>
            <p className="mt-4 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
              <Zap className="h-3 w-3" />
              Why now
            </p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {lead.whyNow.map((w) => (
                <li key={w} className="flex items-start gap-2 text-sm">
                  <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span className="flex-1">{w}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            <ResourceList
              label="Why they're a good fit"
              icon={<Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />}
              items={lead.goodFit}
            />
            <ResourceList
              label="Possible downsides"
              icon={<AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />}
              items={lead.downsides}
            />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
                Signals &amp; links
              </p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {lead.links.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center gap-2 text-sm"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-amber-700" />
                      <span className="flex-1 truncate group-hover:text-amber-800 group-hover:underline">
                        {link.label}
                      </span>
                      <span className="shrink-0 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {link.source}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* footer - action area by status */}
      <div className="border-t bg-muted/20 px-5 py-3.5">
        {lead.status === "reviewing" && (
          <div className="flex items-center gap-2">
            <p className="mr-auto text-xs text-muted-foreground">Worth pursuing?</p>
            <Button variant="outline" size="sm" onClick={onReject}>
              <ThumbsDown className="h-3.5 w-3.5" />
              Not a good fit
            </Button>
            <Button size="sm" onClick={() => markGoodFit(lead.id)}>
              <ThumbsUp className="h-3.5 w-3.5" />
              Good fit - find contacts
            </Button>
          </div>
        )}

        {lead.status === "rejected" && (
          <div className="flex items-center gap-2">
            <p className="mr-auto text-xs text-muted-foreground">
              Marked not a good fit. Changed your mind?
            </p>
            <Button variant="outline" size="sm" onClick={() => revertLead(lead.id)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Move back to In progress
            </Button>
          </div>
        )}

        {lead.status === "finding_contacts" && (
          <FindingContacts onDone={() => revealContacts(lead.id)} />
        )}

        {showContacts && lead.status !== "finding_contacts" && (
          <div>
            <div className="flex items-center gap-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
                Contacts · {lead.contacts.length}
              </p>
              {lead.status === "done" && (
                <span className="ml-auto flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-800">
                  <Check className="h-2.5 w-2.5" />
                  All contacts handled
                </span>
              )}
            </div>
            <div className="mt-2.5 flex flex-col gap-2.5">
              {lead.contacts.map((c) => (
                <ContactCard
                  key={c.id}
                  contact={c}
                  onResolve={(status, reason) => resolveContact(lead.id, c.id, status, reason)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResourceList({
  label,
  icon,
  items,
}: {
  label: string;
  icon: React.ReactNode;
  items: string[];
}) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60">
        {label}
      </p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-2 text-sm">
            {icon}
            <span className="flex-1">{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Contact-finding loader ────────────────────────────────── */

const CONTACT_STEPS = [
  { label: "Scanning LinkedIn for the buying committee", node: <LinkedinLogo className="h-4 w-4" />, ms: 1700 },
  { label: "Enriching emails & phone numbers", node: <ApolloLogo className="h-4 w-4" />, ms: 2100 },
  { label: "Verifying contact details", node: <ShieldCheck className="h-4 w-4 text-teal-600" />, ms: 1400 },
];

function FindingContacts({ onDone }: { onDone: () => void }) {
  const [completed, setCompleted] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (completed >= CONTACT_STEPS.length) {
      const t = window.setTimeout(() => doneRef.current(), 350);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(
      () => setCompleted((c) => c + 1),
      CONTACT_STEPS[completed]?.ms ?? 1200
    );
    return () => window.clearTimeout(t);
  }, [completed]);

  return (
    <ul className="flex flex-col gap-2 py-1">
      {CONTACT_STEPS.map((s, idx) => {
        const stepDone = idx < completed;
        const active = idx === completed;
        return (
          <li
            key={s.label}
            className={cn(
              "flex items-center gap-2.5 transition-opacity",
              !stepDone && !active && "opacity-40"
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border bg-card shadow-xs">
              {s.node}
            </span>
            <span
              className={cn(
                "flex-1 text-sm",
                active ? "font-semibold text-foreground" : "text-muted-foreground"
              )}
            >
              {s.label}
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
    </ul>
  );
}

/* ── Contact card ──────────────────────────────────────────── */

function ContactCard({
  contact,
  onResolve,
}: {
  contact: Contact;
  onResolve: (status: "crm" | "rejected", reason?: string) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState(CONTACT_REJECT_REASONS[0]);
  const [other, setOther] = useState("");

  const isOther = reason === "Other";
  const finalReason = isOther ? other.trim() : reason;

  return (
    <div className="rounded-lg border bg-card p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
          {initials(contact.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{contact.name}</p>
          <p className="truncate text-xs text-muted-foreground">{contact.title}</p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-0.5 text-xs">
          <a
            href={contact.linkedin}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-muted-foreground hover:text-amber-700"
          >
            <LinkedinLogo className="h-3.5 w-3.5" />
            LinkedIn profile
          </a>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Mail className="h-3 w-3" />
            {contact.email}
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Phone className="h-3 w-3" />
            {contact.phone}
          </span>
        </div>
      </div>

      {/* action row by status */}
      {contact.status === "pending" && !rejecting && (
        <div className="mt-3 flex items-center justify-end gap-2 border-t pt-3">
          <Button variant="ghost" size="sm" onClick={() => setRejecting(true)}>
            <ThumbsDown className="h-3.5 w-3.5" />
            Not a good fit
          </Button>
          <Button size="sm" onClick={() => onResolve("crm")}>
            <ThumbsUp className="h-3.5 w-3.5" />
            Good fit - add to
            <HubSpotLogo className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {contact.status === "pending" && rejecting && (
        <div className="mt-3 border-t pt-3">
          <p className="text-xs font-semibold text-muted-foreground">Why not this contact?</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm focus-visible:border-primary focus-visible:outline-none"
            >
              {CONTACT_REJECT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              <option value="Other">Other…</option>
            </select>
            {isOther && (
              <input
                autoFocus
                value={other}
                onChange={(e) => setOther(e.target.value)}
                placeholder="Tell Mateos why"
                className="h-9 min-w-[180px] flex-1 rounded-md border border-input bg-background px-2.5 text-sm focus-visible:border-primary focus-visible:outline-none"
              />
            )}
            <div className="ml-auto flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setRejecting(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={!finalReason}
                onClick={() => onResolve("rejected", finalReason)}
              >
                Reject contact
              </Button>
            </div>
          </div>
        </div>
      )}

      {contact.status === "crm" && (
        <div className="mt-3 flex items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
            <Check className="h-3 w-3" />
            Moved to
            <HubSpotLogo className="h-3.5 w-3.5" />
            HubSpot
          </span>
        </div>
      )}

      {contact.status === "rejected" && (
        <div className="mt-3 flex items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
            <ThumbsDown className="h-3 w-3" />
            Rejected · {contact.rejectReason}
          </span>
        </div>
      )}
    </div>
  );
}
