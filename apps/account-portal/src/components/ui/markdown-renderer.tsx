import type { ReactNode } from "react";
import { DEFAULT_IPFS_GATEWAY } from "@/lib/media-url";
import { env } from "env";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

import Media from "../modules/realms/media";
import { splitVeLords } from "./keep-velords-case";

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const HEADINGS = new Set(["h1", "h2", "h3", "h4"]);

function keepVeLordsInHeading(node: HastNode): void {
  if (!node.children) return;
  node.children = node.children.map((child) => {
    if (child.type === "element") {
      keepVeLordsInHeading(child);
      return child;
    }
    const parts =
      child.type === "text" ? splitVeLords(child.value ?? "") : null;
    if (!parts) return child;
    return {
      type: "element",
      tagName: "span",
      properties: {},
      children: parts.flatMap((part, index): HastNode[] => {
        if (part === "") return [];
        const text: HastNode = { type: "text", value: part };
        return index % 2 === 1
          ? [
              {
                type: "element",
                tagName: "span",
                properties: { className: ["normal-case"] },
                children: [text],
              },
            ]
          : [text];
      }),
    };
  });
}

// Runs after sanitising, on the parsed tree, so a link or inline code inside a heading
// is covered too: the capitals components below never see the words as plain text.
function rehypeKeepVeLordsCase() {
  return (tree: HastNode) => {
    const visit = (node: HastNode) => {
      if (node.type === "element" && HEADINGS.has(node.tagName ?? "")) {
        keepVeLordsInHeading(node);
        return;
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({
  content,
  className,
}: MarkdownRendererProps) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize, rehypeKeepVeLordsCase]}
        urlTransform={(url) => {
          if (url.startsWith("ipfs://")) {
            return url.replace("ipfs://", env.VITE_PUBLIC_IPFS_GATEWAY ?? DEFAULT_IPFS_GATEWAY);
          }
          return url;
        }}
        components={{
          h1: ({ _node, ...props }) => (
            <h1 className="realm-prose-h1" {...props} />
          ),
          h2: ({ _node, ...props }) => (
            <h2 className="realm-prose-h2 first:mt-0" {...props} />
          ),
          h3: ({ _node, ...props }) => (
            <h3 className="realm-prose-h3" {...props} />
          ),
          h4: ({ _node, ...props }) => (
            <h4 className="realm-prose-h4" {...props} />
          ),
          p: ({ _node, ...props }) => (
            <p
              className="mb-4 leading-7 [&:not(:first-child)]:mt-6"
              {...props}
            />
          ),
          a: ({ _node, ...props }) => (
            <a
              className="text-primary hover:text-primary/80 font-medium underline underline-offset-4"
              {...props}
            />
          ),
          blockquote: ({ _node, ...props }) => (
            <blockquote
              className="border-muted mt-6 border-l-2 pl-6 italic"
              {...props}
            />
          ),
          ul: ({ _node, ...props }) => (
            <ul className="my-6 ml-6 list-disc [&>li]:mt-2" {...props} />
          ),
          ol: ({ _node, ...props }) => (
            <ol className="my-6 ml-6 list-decimal [&>li]:mt-2" {...props} />
          ),
          li: ({ _node, ...props }) => <li {...props} />,
          table: ({ _node, ...props }) => (
            <div className="my-6 w-full overflow-x-auto">
              <table className="w-full border-collapse text-sm" {...props} />
            </div>
          ),
          thead: ({ _node, ...props }) => <thead {...props} />,
          tbody: ({ _node, ...props }) => <tbody {...props} />,
          tr: ({ _node, ...props }) => (
            <tr className="even:bg-muted m-0 border-t p-0" {...props} />
          ),
          th: ({ _node, ...props }) => (
            <th
              className="border px-4 py-2 text-left font-bold [&[align=center]]:text-center [&[align=right]]:text-right"
              {...props}
            />
          ),
          td: ({ _node, ...props }) => (
            <td
              className="border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right"
              {...props}
            />
          ),
          hr: ({ _node, ...props }) => (
            <hr className="my-4 md:my-8" {...props} />
          ),
          img: ({ _node, alt, src, ...props }) => {
            if (!src) {
              return null;
            }
            return (
              <Media
                src={src}
                className="mx-auto rounded-md border"
                alt={alt ?? "Markdown image"}
                {...props}
              />
            );
          },
          code: ({
            _node,
            inline,
            _className,
            children,
            ...props
          }: {
            _node?: unknown;
            inline?: boolean;
            _className?: string;
            children?: ReactNode;
          }) => {
            if (inline) {
              return (
                <code
                  className="bg-muted relative rounded px-[0.3rem] py-[0.2rem] font-mono text-sm"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <pre className="mt-6 mb-4 overflow-x-auto rounded-lg border bg-black p-4">
                <code
                  className="relative font-mono text-sm text-white"
                  {...props}
                >
                  {children}
                </code>
              </pre>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
