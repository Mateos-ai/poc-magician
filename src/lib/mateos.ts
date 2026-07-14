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
    `This is an early demo, so you don't have live access to their real inbox, calendar or CRM yet. When asked for specifics, give a brief, clearly-illustrative example rather than inventing real data.`,
  ].join("\n\n");
}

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
    `Style: warm, brief, conversational, one question per reply. Never ask who internally owns or gets assigned this ICP - that's handled outside the chat.`,
    `\nAfter EVERY reply, on its own final line, append a machine-readable snapshot of what you've learned so far. The user never sees this line - never refer to it, explain it, or apologize for it, just emit it. Format exactly (single-line JSON, no markdown fences):`,
    `${ICP_STATE_MARKER} {"name":"","summary":"","industry":"","size":"","locations":[],"titles":[],"notes":[],"ready":false}`,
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
  const idx = content.indexOf(ICP_STATE_MARKER);
  return (idx === -1 ? content : content.slice(0, idx)).trimEnd();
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
  const idx = content.indexOf(ICP_STATE_MARKER);
  if (idx === -1) return null;
  const jsonPart = content.slice(idx + ICP_STATE_MARKER.length).trim();
  try {
    const parsed = JSON.parse(jsonPart);
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      summary: typeof parsed.summary === "string" ? parsed.summary : "",
      industry: typeof parsed.industry === "string" ? parsed.industry : "",
      size: typeof parsed.size === "string" ? parsed.size : "",
      locations: Array.isArray(parsed.locations) ? parsed.locations.filter((x: unknown) => typeof x === "string") : [],
      titles: Array.isArray(parsed.titles) ? parsed.titles.filter((x: unknown) => typeof x === "string") : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes.filter((x: unknown) => typeof x === "string") : [],
      ready: parsed.ready === true,
    };
  } catch {
    return null;
  }
}

export async function streamMateos(
  messages: MateosMessage[],
  system: string,
  onText: (chunk: string) => void,
  signal?: AbortSignal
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
    body: JSON.stringify({ messages, system }),
    signal,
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
