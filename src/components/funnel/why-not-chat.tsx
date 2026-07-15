import { useState } from "react";
import { Check, Lightbulb, ThumbsDown, X } from "lucide-react";

import { GuidedChat } from "@/components/chat/guided-chat";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/lib/demo-store";
import { type Lead } from "@/lib/funnel-store";
import { GROUP_ORDER, useInsights } from "@/lib/insights-store";
import {
  parseRejectState,
  stripRejectState,
  whyNotSystem,
  type RejectState,
} from "@/lib/mateos";

/**
 * Post-rejection debrief: a quick chat (on the fast model) that digs into why
 * a lead wasn't a good fit, then offers to save what it learned as an
 * assumption. Closing mid-conversation asks for confirmation.
 */
export function WhyNotChat({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { name, workspace } = getProfile();
  const { addAssumption } = useInsights();

  const [state, setState] = useState<RejectState>({ reasons: [], assumption: null });
  const [saved, setSaved] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const leadSummary = [
    `Company: ${lead.company} (${lead.industry}, ${lead.size}, ${lead.location})`,
    `Summary: ${lead.summary}`,
  ].join("\n");

  const system = whyNotSystem(name, workspace, leadSummary, GROUP_ORDER);

  // Once the learning is saved there's nothing left to lose - close freely.
  const requestClose = () => (saved ? onClose() : setConfirmClose(true));

  function saveAssumption() {
    if (!state.assumption) return;
    const group = GROUP_ORDER.includes(state.assumption.group)
      ? state.assumption.group
      : "Ideal Customer";
    addAssumption(group, state.assumption.text, "From rejections");
    setSaved(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
        onClick={requestClose}
        aria-hidden
      />

      <div className="relative flex h-full max-h-[640px] w-full max-w-lg flex-col overflow-hidden rounded-2xl border bg-card shadow-xl">
        {/* header */}
        <div className="flex shrink-0 items-center gap-3 border-b px-5 py-3.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border bg-rose-50">
            <ThumbsDown className="h-4 w-4 text-rose-600" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold">Not a good fit - noted</p>
            <p className="truncate text-xs text-muted-foreground">
              Help Mateos search better next time. {lead.company} moved to Rejected.
            </p>
          </div>
          <button
            onClick={requestClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <GuidedChat
          system={system}
          greeting={`Got it - ${lead.company} is out. So I stop bringing you leads like this: what made it a bad fit?`}
          strip={stripRejectState}
          onAssistant={(raw) => {
            const parsed = parseRejectState(raw);
            if (parsed) setState(parsed);
          }}
          model="fast"
          placeholder="Tell Mateos why…"
          className="min-h-0 flex-1"
        />

        {/* proposed assumption */}
        {state.assumption && (
          <div className="shrink-0 border-t border-amber-200 bg-amber-50/60 px-5 py-3.5">
            {saved ? (
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-100">
                  <Check className="h-4 w-4 text-teal-700" />
                </span>
                <p className="flex-1 text-sm font-medium text-teal-900">
                  Saved to your assumptions.
                </p>
                <Button size="sm" onClick={onClose}>
                  Close
                </Button>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100">
                  <Lightbulb className="h-4 w-4 text-amber-700" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-amber-800/70">
                    New assumption · {state.assumption.group}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-amber-950">
                    {state.assumption.text}
                  </p>
                </div>
                <Button size="sm" onClick={saveAssumption} className="shrink-0">
                  Save assumption
                </Button>
              </div>
            )}
          </div>
        )}

        {/* close confirmation */}
        {confirmClose && (
          <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
            <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" />
            <div className="relative w-full max-w-xs rounded-xl border bg-card p-5 shadow-xl">
              <h3 className="font-display text-base font-bold tracking-tight">
                Close without saving?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {lead.company} stays rejected either way, but Mateos won't remember
                why - so similar leads may keep showing up.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button onClick={() => setConfirmClose(false)}>Keep chatting</Button>
                <Button variant="ghost" onClick={onClose}>
                  Close anyway
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
