import type { ReactNode } from "react";
import { cloneElement, createElement, Fragment, isValidElement } from "react";

// The portal sets titles in capitals through CSS. "veLORDS" and "veLords" keep their
// lowercase "ve": in the heading face an untransformed "ve" would draw as small capitals
// beside full-capital LORDS. The wrapped letters stay in the text, so the word is read as written.
const VE_BEFORE_LORDS = /(\bve(?=(?:LORDS|Lords)\b))/;

/**
 * Splits text around the brand word: even indexes are plain text, odd indexes are the "ve"
 * that keeps its case. Returns null when the text holds no brand word.
 */
export function splitVeLords(text: string): string[] | null {
  const parts = text.split(VE_BEFORE_LORDS);
  return parts.length === 1 ? null : parts;
}

// One wrapping span holds the whole run, so "ve" and "LORDS" stay a single flex item
// where the parent is a flex container with a gap.
function exempt(text: string, key?: string): ReactNode {
  const parts = splitVeLords(text);
  if (!parts) return text;
  const pieces: ReactNode[] = [];
  parts.forEach((part, index) => {
    if (part === "") return;
    pieces.push(
      index % 2 === 1 ? (
        <span key={index} className="normal-case">
          {part}
        </span>
      ) : (
        part
      ),
    );
  });
  return createElement("span", { key }, ...pieces);
}

function walk(node: ReactNode, key?: string): ReactNode {
  if (typeof node === "string") return exempt(node, key);
  if (Array.isArray(node)) {
    let changed = false;
    const next = node.map((child: ReactNode, index) => {
      const result = walk(child, `ve-case-${index}`);
      if (result !== child) changed = true;
      return result;
    });
    return changed ? next : node;
  }
  if (
    isValidElement<{ children?: ReactNode }>(node) &&
    (node.type === Fragment || typeof node.type === "string")
  ) {
    const inner = node.props.children;
    if (inner === undefined) return node;
    const next = walk(inner);
    return next === inner ? node : cloneElement(node, { children: next });
  }
  return node;
}

/**
 * Call this on the children of every component that applies `text-transform: uppercase`
 * to a title or label, so the exemption lives in the component and not at each call site.
 * It walks strings, arrays, fragments and plain DOM elements and returns every child it does
 * not change as the same value; component elements are left alone.
 */
export function keepVeLordsCase(children: ReactNode): ReactNode {
  return walk(children);
}
