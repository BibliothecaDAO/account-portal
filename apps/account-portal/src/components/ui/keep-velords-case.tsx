import type { ReactNode } from "react";
import { Children, cloneElement, isValidElement } from "react";

// The portal sets titles in capitals through CSS. "veLORDS" and "veLords" keep their
// lowercase "ve": in the heading face an untransformed "ve" would draw as small capitals
// beside full-capital LORDS. The wrapped letters stay in the text, so the word is read as written.
const VE_BEFORE_LORDS = /\bve(?=LORDS|Lords)/;

/**
 * Call this on the children of every component that applies `text-transform: uppercase`
 * to a title or label, so the exemption lives in the component and not at each call site.
 */
export function keepVeLordsCase(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === "string") {
      const parts = child.split(new RegExp(`(${VE_BEFORE_LORDS.source})`));
      if (parts.length === 1) return child;
      return parts.map((part, index) =>
        index % 2 === 1 ? (
          <span key={index} className="normal-case">
            {part}
          </span>
        ) : (
          part
        ),
      );
    }
    if (
      isValidElement<{ children?: ReactNode }>(child) &&
      typeof child.type === "string"
    ) {
      const inner = child.props.children;
      return inner === undefined
        ? child
        : cloneElement(child, undefined, keepVeLordsCase(inner));
    }
    return child;
  });
}
