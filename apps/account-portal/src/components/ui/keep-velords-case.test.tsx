import { PageHeader } from "@/components/layout/page-header";
import { StatusState } from "@/components/layout/status-state";
import { Card, CardTitle } from "@/components/ui/card";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";
import { SectionCard } from "@/components/ui/section-card";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

// Each renderer returns the markup and how many times it prints the title.
const renderers: Record<string, (title: string) => [string, number]> = {
  CardTitle: (t) => [
    renderToStaticMarkup(
      <Card>
        <CardTitle>{t}</CardTitle>
      </Card>,
    ),
    1,
  ],
  SectionCard: (t) => [renderToStaticMarkup(<SectionCard title={t} />), 1],
  PageHeader: (t) => [renderToStaticMarkup(<PageHeader title={t} />), 1],
  StatusState: (t) => [
    renderToStaticMarkup(<StatusState eyebrow={t} title={t} />),
    2,
  ],
  MarkdownRenderer: (t) => [
    renderToStaticMarkup(
      <MarkdownRenderer
        content={`# ${t}\n\n## ${t}\n\n### ${t}\n\n#### ${t}`}
      />,
    ),
    4,
  ],
};

describe("components that set capitals keep the lowercase ve of veLORDS and veLords", () => {
  it("wraps the ve in an element with capitals off and leaves the text unchanged", () => {
    for (const [name, render] of Object.entries(renderers)) {
      for (const title of ["veLORDS rewards", "veLords rewards"]) {
        const [html, copies] = render(title);
        const word = title.slice(2, 7);
        const wrapped = `<span class="normal-case">ve</span>${word} rewards`;
        expect(html.split(wrapped).length - 1, `${name}: ${title}`).toBe(
          copies,
        );
        const text = html.replace(/<[^>]+>/g, "").replace(/\s+/g, "");
        expect(text, `${name}: ${title}`).toBe(
          title.replace(/\s+/g, "").repeat(copies),
        );
      }
    }
  });
});
