import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

/**
 * Renders assistant replies as markdown (headings, bold, lists, tables…)
 * with spacing tuned for chat bubbles.
 */
export function ChatMarkdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn("min-w-0 [overflow-wrap:anywhere]", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h3 className="mb-1.5 mt-3 font-display text-base font-extrabold first:mt-0">{children}</h3>
          ),
          h2: ({ children }) => (
            <h4 className="mb-1.5 mt-3 font-display text-[15px] font-bold first:mt-0">{children}</h4>
          ),
          h3: ({ children }) => (
            <h5 className="mb-1 mt-2.5 font-display text-sm font-bold first:mt-0">{children}</h5>
          ),
          h4: ({ children }) => (
            <h6 className="mb-1 mt-2.5 text-sm font-bold first:mt-0">{children}</h6>
          ),
          p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="my-1.5 list-disc space-y-1 pl-5 first:mt-0 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-1.5 list-decimal space-y-1 pl-5 first:mt-0 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => <li className="[&>p]:my-0">{children}</li>,
          strong: ({ children }) => <strong className="font-bold">{children}</strong>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-amber-700 underline underline-offset-2 hover:text-amber-800"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-1.5 border-l-2 border-amber-300 pl-3 text-muted-foreground first:mt-0 last:mb-0">
              {children}
            </blockquote>
          ),
          code: ({ className: codeClass, children }) =>
            codeClass?.includes("language-") ? (
              <code className="font-mono text-xs">{children}</code>
            ) : (
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">{children}</code>
            ),
          pre: ({ children }) => (
            <pre className="my-1.5 overflow-x-auto rounded-lg bg-muted p-3 first:mt-0 last:mb-0">
              {children}
            </pre>
          ),
          hr: () => <hr className="my-2 border-border" />,
          table: ({ children }) => (
            <div className="my-1.5 overflow-x-auto first:mt-0 last:mb-0">
              <table className="w-full border-collapse text-xs">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-border px-2 py-1 text-left font-bold">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-b border-border/60 px-2 py-1 align-top">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
