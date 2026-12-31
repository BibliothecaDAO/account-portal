/**
 * The title face (`--font-title`) and Cinzel (the veLORDS panel's labels) are capitals faces:
 * mixed-case text in either shows a capital, then small capitals. Every use of either shows in
 * full capitals. Returns each visible element with its own text in one of them whose computed
 * text-transform is not uppercase. The "ve" of veLORDS is the one exception: it stays lowercase.
 */
const firstFamily = (stack: string) =>
  stack.split(",")[0].replace(/["']/g, "").trim();

export function missingCapitals(root: ParentNode = document.body): string[] {
  const capitalsFaces = [
    firstFamily(
      getComputedStyle(document.documentElement).getPropertyValue(
        "--font-title",
      ),
    ),
    "Cinzel",
  ];
  return [...root.querySelectorAll<HTMLElement>("*")].flatMap((element) => {
    const text = [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join(" ")
      .trim();
    if (!text) return [];
    const style = getComputedStyle(element);
    const family = style.fontFamily.replace(/["']/g, "").trimStart();
    if (!capitalsFaces.some((face) => family.startsWith(face))) return [];
    if (style.textTransform === "uppercase") return [];
    if (text === "ve" && /^lords\b/i.test(element.nextSibling?.textContent ?? ""))
      return [];
    if (
      !element.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      })
    )
      return [];
    return [
      `<${element.tagName.toLowerCase()} class="${element.className}"> ${text.slice(0, 60)} (${style.textTransform})`,
    ];
  });
}
