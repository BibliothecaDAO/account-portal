import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { StatusState } from "@/components/layout/status-state";
import { AlertDialog, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog, DialogTitle } from "@/components/ui/dialog";
import { keepVeLordsCase } from "@/components/ui/keep-velords-case";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";
import { SectionCard } from "@/components/ui/section-card";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { SidebarGroupLabel } from "@/components/ui/sidebar";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

const html = (node: ReactNode) => renderToStaticMarkup(<>{node}</>);

// The text a reader gets from server-rendered markup: what follows each tag's closing ">".
// The renderer escapes "<" and ">" in text and attributes, so every "<" starts a tag.
const textOf = (markup: string) =>
  markup
    .split("<")
    .map((piece) => piece.slice(piece.indexOf(">") + 1))
    .join("");

const ARRAY_TITLE = "PageHeader, array title with a null and a number";

// Each case renders a title and says how many times the title appears in the markup.
const cases: Record<string, [(t: string) => ReactNode, number]> = {
  CardTitle: [
    (t) => (
      <Card>
        <CardTitle>{t}</CardTitle>
      </Card>
    ),
    1,
  ],
  SectionCard: [(t) => <SectionCard title={t} />, 1],
  PageHeader: [(t) => <PageHeader title={t} />, 1],
  StatusState: [(t) => <StatusState eyebrow={t} title={t} />, 2],
  "PageHeader, fragment title": [(t) => <PageHeader title={<>{t}</>} />, 1],
  [ARRAY_TITLE]: [(t) => <PageHeader title={[t, null, 0]} />, 1],
  DialogTitle: [
    (t) => (
      <Dialog>
        <DialogTitle>{t}</DialogTitle>
      </Dialog>
    ),
    1,
  ],
  "DialogTitle asChild": [
    (t) => (
      <Dialog>
        <DialogTitle asChild>
          <h3 id="own">{t}</h3>
        </DialogTitle>
      </Dialog>
    ),
    1,
  ],
  SheetTitle: [
    (t) => (
      <Sheet>
        <SheetTitle>{t}</SheetTitle>
      </Sheet>
    ),
    1,
  ],
  AlertDialogTitle: [
    (t) => (
      <AlertDialog>
        <AlertDialogTitle>{t}</AlertDialogTitle>
      </AlertDialog>
    ),
    1,
  ],
  Badge: [(t) => <Badge>{t}</Badge>, 1],
  "Badge asChild": [
    (t) => (
      <Badge asChild>
        <a href="/velords">{t}</a>
      </Badge>
    ),
    1,
  ],
  SidebarGroupLabel: [(t) => <SidebarGroupLabel>{t}</SidebarGroupLabel>, 1],
};

// The same heading at every level the renderer styles in capitals.
const markdown = (
  heading: (t: string) => string,
): [(t: string) => ReactNode, number] => [
  (t) => (
    <MarkdownRenderer
      content={["#", "##", "###", "####"]
        .map((hashes) => `${hashes} ${heading(t)}`)
        .join("\n\n")}
    />
  ),
  4,
];
const markdownCases: Record<string, [(t: string) => ReactNode, number]> = {
  MarkdownRenderer: markdown((t) => t),
  "MarkdownRenderer, heading with a link": markdown((t) => {
    const [word, ...rest] = t.split(" ");
    return `[${word}](https://example.org) ${rest.join(" ")}`;
  }),
  "MarkdownRenderer, heading with inline code": markdown((t) => {
    const [word, ...rest] = t.split(" ");
    return `\`${word}\` ${rest.join(" ")}`;
  }),
};
Object.assign(cases, markdownCases);

describe("components that set capitals keep the lowercase ve of veLORDS and veLords", () => {
  const rows = Object.entries(cases).flatMap(([name, [render, copies]]) =>
    ["veLORDS rewards", "veLords rewards"].map(
      (title) => [name, title, render, copies] as const,
    ),
  );

  it.each(rows)("%s: %s", (name, title, render, copies) => {
    const markup = html(render(title));
    const word = title.slice(2, 7);
    const wrapped = `<span class="normal-case">ve</span>${word}`;
    // The "ve" sits in an element with capitals off, in one wrapper with the word
    // so a flex gap cannot come between them.
    expect(markup.split(`<span>${wrapped}`).length - 1).toBe(copies);
    expect(markup.replaceAll(wrapped, "")).not.toContain(`ve${word}`);
    // What a reader gets is the text as written, exactly: no letter or word added or lost.
    // Markdown puts a newline between headings; spaces stay.
    const text = textOf(markup).replaceAll("\n", "");
    const extra = name === ARRAY_TITLE ? "0" : "";
    expect(text).toBe(title.repeat(copies) + extra);
  });

  it("wraps only the brand word", () => {
    const markup = html(
      <PageHeader title="veLordsman veLORDSXYZ eve Lords level LORDS" />,
    );
    expect(markup).not.toContain("normal-case");
    expect(markup).toContain("veLordsman veLORDSXYZ eve Lords level LORDS");
  });

  it("returns the children it does not change as the same values", () => {
    const keyed = <b key="k">label</b>;
    const children = [keyed, null, 3, "plain text"];
    expect(keepVeLordsCase(children)).toBe(children);
    expect(keepVeLordsCase(keyed)).toBe(keyed);
    expect(keepVeLordsCase(null)).toBeNull();
    expect(keepVeLordsCase(3)).toBe(3);
    const wrapped = keepVeLordsCase([keyed, "veLORDS"]) as ReactNode[];
    expect(wrapped[0]).toBe(keyed);
  });
});
