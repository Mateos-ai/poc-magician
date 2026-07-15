import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { ChatMarkdown } from "@/components/chat/markdown";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/lib/demo-store";
import { streamMateos, type MateosMessage, type MateosModel } from "@/lib/mateos";
import { cn } from "@/lib/utils";

/**
 * Reusable guided chat: a scrolling transcript + composer wired to Claude.
 * Guided flows hide a machine-readable state line in each reply - `strip`
 * removes it from what the user sees, `onAssistant` gets the raw content so
 * the parent can parse it.
 */

type ChatMsg = { id: number; role: "user" | "assistant"; content: string };

export function GuidedChat({
  system,
  greeting,
  strip,
  onAssistant,
  model,
  placeholder = "Type your answer…",
  className,
}: {
  system: string;
  greeting: string;
  strip: (content: string) => string;
  onAssistant?: (rawContent: string) => void;
  model?: MateosModel;
  placeholder?: string;
  className?: string;
}) {
  const { name } = getProfile();

  const [messages, setMessages] = useState<ChatMsg[]>([
    { id: 0, role: "assistant", content: greeting },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);

  const idRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  async function submit(raw: string) {
    const text = raw.trim();
    if (!text || streaming) return;

    const userMsg: ChatMsg = { id: idRef.current++, role: "user", content: text };
    const assistantMsg: ChatMsg = { id: idRef.current++, role: "assistant", content: "" };
    const history = [...messages, userMsg];

    setMessages([...history, assistantMsg]);
    setInput("");
    setStreaming(true);

    const apiMessages: MateosMessage[] = history.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    let full = "";
    try {
      await streamMateos(
        apiMessages,
        system,
        (chunk) => {
          full += chunk;
          setMessages((msgs) =>
            msgs.map((m) => (m.id === assistantMsg.id ? { ...m, content: m.content + chunk } : m))
          );
        },
        { model }
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setMessages((msgs) =>
        msgs.map((m) => (m.id === assistantMsg.id ? { ...m, content: `⚠️ ${message}` } : m))
      );
      return;
    } finally {
      setStreaming(false);
    }

    if (onAssistant) onAssistant(full);
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 px-5 py-5">
          {messages.map((m, i) => {
            const isLast = i === messages.length - 1;
            const pending = m.role === "assistant" && m.content === "" && streaming && isLast;
            return (
              <MessageRow key={m.id} message={m} name={name} pending={pending} strip={strip} />
            );
          })}
        </div>
      </div>

      <div className="border-t px-5 py-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={streaming}
            autoFocus
            placeholder={placeholder}
            className="h-11 flex-1 rounded-xl border border-input bg-background px-4 text-sm transition-colors placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100 disabled:opacity-60"
          />
          <Button
            type="submit"
            size="icon"
            className="h-11 w-11 shrink-0 rounded-xl"
            disabled={streaming || !input.trim()}
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

function MessageRow({
  message,
  name,
  pending,
  strip,
}: {
  message: ChatMsg;
  name: string;
  pending: boolean;
  strip: (content: string) => string;
}) {
  const isMateos = message.role === "assistant";
  const display = isMateos ? strip(message.content) : message.content;
  return (
    <div className={cn("flex gap-2.5", isMateos ? "justify-start" : "justify-end")}>
      {isMateos && (
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border bg-card shadow-xs">
          <Logo className="h-3.5 w-3.5" />
        </span>
      )}

      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
          isMateos
            ? "rounded-tl-sm bg-muted/60 text-foreground"
            : "rounded-tr-sm bg-secondary text-secondary-foreground"
        )}
      >
        {pending ? (
          <span className="flex items-center gap-1 py-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        ) : isMateos ? (
          <ChatMarkdown content={display} />
        ) : (
          <span className="whitespace-pre-wrap">{display}</span>
        )}
      </div>

      {!isMateos && (
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-[11px] font-bold text-secondary-foreground">
          {name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}
