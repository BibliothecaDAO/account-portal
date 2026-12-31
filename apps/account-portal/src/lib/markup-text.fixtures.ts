/**
 * The text a reader gets from server-rendered markup: what follows each tag's closing ">".
 * The renderer escapes "<" and ">" in text and attributes, so every "<" starts a tag.
 */
export const textOf = (markup: string) =>
  markup
    .split("<")
    .map((piece) => piece.slice(piece.indexOf(">") + 1))
    .join("");
