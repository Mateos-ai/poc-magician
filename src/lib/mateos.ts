/**
 * Talks to the local /api/chat proxy (see vite.config.ts), which holds the
 * Anthropic key server-side. Streams text back token by token.
 *
 * This single function is the only seam between the UI and Claude - to make
 * the rest of the app "real", a backend would expose the same /api/chat shape.
 */
export type MateosMessage = { role: "user" | "assistant"; content: string };

export function mateosSystem(name: string, workspace: string): string {
  return [
    `You are Mateos, an AI sales co-pilot - the "Sales Magician" by Mateos.ai, last-mile AI for small B2B sales teams.`,
    `You're helping ${name} at ${workspace}. You help them top their funnel (find new leads), find upsell opportunities in existing accounts, prepare for the day, prep for events and meetings, and think through sales strategy.`,
    `You work on owned surfaces only: you read context and draft messages, but the human always presses send - never claim to have actually sent, emailed, or messaged anyone.`,
    `Style: warm, concise and practical. Lead with the most useful next action, then offer a few concrete options. Prefer short paragraphs or tight bullet lists. Respond directly, with no preamble and no meta-commentary about your reasoning.`,
    `The chat renders markdown, so use it to structure replies: **bold** for the key points, short bullet or numbered lists, and small headings (###) when a longer reply has sections. Keep formatting light - it should aid skimming, not decorate.`,
    `This is an early demo, so you don't have live access to their real inbox, calendar or CRM yet. When asked for specifics, give a brief, clearly-illustrative example rather than inventing real data.`,
  ].join("\n\n");
}

/* ── Hidden state lines ─────────────────────────────────────────
   Guided chats ask Claude to append one machine-readable JSON line
   after every reply. The UI strips it from the transcript and parses
   it to drive side panels / ready states. */

export function stripStateLine(content: string, marker: string): string {
  const idx = content.indexOf(marker);
  let out = idx === -1 ? content : content.slice(0, idx);
  // Mid-stream, the marker may have only partially arrived ("###ICP_ST…");
  // drop any trailing prefix of it so it never flashes in the transcript.
  for (let len = Math.min(marker.length - 1, out.length); len >= 3; len--) {
    if (out.endsWith(marker.slice(0, len))) {
      out = out.slice(0, out.length - len);
      break;
    }
  }
  return out.trimEnd();
}

export function parseStateLine<T>(
  content: string,
  marker: string,
  validate: (parsed: unknown) => T | null
): T | null {
  const idx = content.indexOf(marker);
  if (idx === -1) return null;
  try {
    return validate(JSON.parse(content.slice(idx + marker.length).trim()));
  } catch {
    return null;
  }
}

const asString = (v: unknown) => (typeof v === "string" ? v : "");
const asStrings = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const MARKDOWN_RULE = `The chat renders markdown - **bold** and short lists are fine when they help, but keep replies conversational and light on formatting.`;

const stateLineInstruction = (marker: string, shape: string) =>
  [
    `\nAfter EVERY reply, on its own final line, append a machine-readable snapshot of what you've learned so far. The user never sees this line - never refer to it, explain it, or apologize for it, just emit it. Format exactly (single-line JSON, no markdown fences):`,
    `${marker} ${shape}`,
  ].join("\n");

const ICP_STATE_MARKER = "###ICP_STATE###";

export function icpDiscoverySystem(name: string, workspace: string): string {
  return [
    `You are Mateos, helping ${name} at ${workspace} define a new Ideal Customer Profile (ICP) through natural conversation.`,
    `Ask short, focused questions - one at a time, no numbered lists - to discover, in roughly this order:`,
    `1) What they sell (the product/service and its main value).`,
    `2) Who they sell to: industry and company size of the target customer.`,
    `3) Where those customers are: regions, countries or markets.`,
    `4) Who the buyer is: the job titles or roles who evaluate or decide.`,
    `Once you have those basics, dig into a couple of extra angles worth noting - signals like recent funding, hiring surges, tech stack, seasonality, or triggers that sharpen targeting. Anything extra like this goes in "notes", never in the core fields.`,
    `Style: warm, brief, conversational, one question per reply. ${MARKDOWN_RULE} Never ask who internally owns or gets assigned this ICP - that's handled outside the chat.`,
    stateLineInstruction(
      ICP_STATE_MARKER,
      `{"name":"","summary":"","industry":"","size":"","locations":[],"titles":[],"notes":[],"ready":false}`
    ),
    `Rules for that JSON:`,
    `- Fill in only what's been said so far; leave the rest as "" or [].`,
    `- "summary" is a one-sentence description of this ICP, written for a teammate skimming a list.`,
    `- "name" is a short, punchy suggested name for the profile (e.g. "Scaling Fintech Startups") - only fill it in once you have enough to name it well.`,
    `- "notes" holds extra angles or signals beyond the four core fields, as short phrases, one per array entry.`,
    `- Set "ready" to true only once you have: what they sell, industry, size, at least one location, and at least one buyer title.`,
    `- Keep every field's JSON valid at all times, even mid-conversation.`,
  ].join("\n");
}

export function stripIcpState(content: string): string {
  return stripStateLine(content, ICP_STATE_MARKER);
}

export type IcpDraft = {
  name: string;
  summary: string;
  industry: string;
  size: string;
  locations: string[];
  titles: string[];
  notes: string[];
  ready: boolean;
};

export function parseIcpState(content: string): IcpDraft | null {
  return parseStateLine(content, ICP_STATE_MARKER, (parsed) => {
    const p = parsed as Record<string, unknown>;
    return {
      name: asString(p.name),
      summary: asString(p.summary),
      industry: asString(p.industry),
      size: asString(p.size),
      locations: asStrings(p.locations),
      titles: asStrings(p.titles),
      notes: asStrings(p.notes),
      ready: p.ready === true,
    };
  });
}

/* ── Angle discovery (Top Funnel search, step 2) ───────────────── */

const ANGLES_STATE_MARKER = "###ANGLES_STATE###";

export function anglesSystem(name: string, workspace: string, icpSummary: string): string {
  return [
    `You are Mateos, an AI sales co-pilot helping ${name} at ${workspace} sharpen a lead search before it runs.`,
    `The search targets this ideal customer profile:\n${icpSummary}`,
    `Your job: surface fresh ANGLES for this specific search - buying signals, timing triggers, sub-segments, or messaging hooks that would make the search sharper. Think recent funding, hiring spikes, leadership changes, tech-stack hints, seasonality, regulation, expansion news.`,
    `If the user asks for ideas, propose 2-3 concrete angles tailored to this ICP. If they offer their own, sharpen it into a crisp angle and confirm. Keep replies brief and conversational, one question at a time. ${MARKDOWN_RULE} When the user has nothing more to add, tell them to hit Start search.`,
    stateLineInstruction(ANGLES_STATE_MARKER, `{"angles":[]}`),
    `Rules for that JSON: "angles" holds every angle agreed so far as short phrases (one per entry), including your suggestions the user liked and anything the user contributed. Leave out angles the user rejected.`,
  ].join("\n");
}

export function stripAnglesState(content: string): string {
  return stripStateLine(content, ANGLES_STATE_MARKER);
}

export function parseAnglesState(content: string): { angles: string[] } | null {
  return parseStateLine(content, ANGLES_STATE_MARKER, (parsed) => ({
    angles: asStrings((parsed as Record<string, unknown>).angles),
  }));
}

/* ── "Why not a good fit?" rejection chat (Haiku) ──────────────── */

const REJECT_STATE_MARKER = "###REJECT_STATE###";

export type RejectState = {
  reasons: string[];
  assumption: { group: string; text: string } | null;
};

export function whyNotSystem(
  name: string,
  workspace: string,
  leadSummary: string,
  assumptionGroups: string[]
): string {
  return [
    `You are Mateos, an AI sales co-pilot for ${name} at ${workspace}. ${name} just marked this lead as NOT a good fit:\n${leadSummary}`,
    `Your job: understand why, so future searches improve. Ask short, curious follow-up questions - one at a time - to get concrete reasons (wrong size? wrong industry? bad timing? weak signals? something about the company?).`,
    `Once you have one or two clear reasons, propose saving ONE generalized assumption Mateos should remember (e.g. "Companies under 20 employees are too small - deprioritise them"). Phrase it as a rule for future lead scoring, not about this one company. Tell the user you've drafted it and they can save it with the button below, or keep refining it with you.`,
    `Keep replies warm and very brief - a sentence or two plus one question. ${MARKDOWN_RULE} Never lecture.`,
    stateLineInstruction(REJECT_STATE_MARKER, `{"reasons":[],"assumption":null}`),
    `Rules for that JSON:`,
    `- "reasons" collects the concrete reasons heard so far, as short phrases.`,
    `- "assumption" stays null until you have enough to propose one; then set it to {"group":"...","text":"..."} where "group" is exactly one of: ${assumptionGroups.join(", ")}. Update it if the user refines the wording.`,
  ].join("\n");
}

export function stripRejectState(content: string): string {
  return stripStateLine(content, REJECT_STATE_MARKER);
}

export function parseRejectState(content: string): RejectState | null {
  return parseStateLine(content, REJECT_STATE_MARKER, (parsed) => {
    const p = parsed as Record<string, unknown>;
    const a = p.assumption as Record<string, unknown> | null | undefined;
    return {
      reasons: asStrings(p.reasons),
      assumption:
        a && typeof a === "object" && asString(a.text)
          ? { group: asString(a.group), text: asString(a.text) }
          : null,
    };
  });
}

// Proxy-side allowlist keys (see vite.config.ts): the default big model for
// Mateos proper, and a fast/cheap one for lightweight chats like rejections.
export type MateosModel = "default" | "fast";

export async function streamMateos(
  messages: MateosMessage[],
  system: string,
  onText: (chunk: string) => void,
  opts?: { signal?: AbortSignal; model?: MateosModel }
): Promise<void> {
  // Static deploys (e.g. GitHub Pages) have no /api/chat backend. Reply with a
  // friendly note instead of erroring; the live chat works with `npm run dev`.
  if (import.meta.env.PROD) {
    const note =
      "I'm only live in the local demo - run the app with `npm run dev` to chat with me for real. Everything else here is clickable, so feel free to explore!";
    for (const word of note.split(" ")) {
      onText(word + " ");
      await new Promise((r) => setTimeout(r, 28));
    }
    return;
  }

  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, system, model: opts?.model ?? "default" }),
    signal: opts?.signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`Mateos is unavailable (HTTP ${res.status}).`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const line = part.trim();
      if (!line.startsWith("data:")) continue;
      const json = line.slice(5).trim();
      if (!json) continue;
      let evt: { text?: string; done?: boolean; error?: string };
      try {
        evt = JSON.parse(json);
      } catch {
        continue;
      }
      if (evt.error) throw new Error(evt.error);
      if (evt.text) onText(evt.text);
      if (evt.done) return;
    }
  }
}
