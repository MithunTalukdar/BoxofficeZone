import DOMPurify from "dompurify";

// Preserve the formatting produced by the editor. Exclude active content,
// forms and remote images from pasted text and previously saved templates.
export function emailPreview(html: string): string {
  if (typeof window === "undefined") return "";
  const fragment = DOMPurify.sanitize(html, {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: ["p", "br", "b", "i", "u", "strong", "em", "s", "strike", "ul", "ol", "li", "a",
      "div", "span", "font", "h1", "h2", "h3", "blockquote", "hr", "sub", "sup"],
    ALLOWED_ATTR: ["href", "color", "face", "size", "align", "style"],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
  for (const element of fragment.querySelectorAll<HTMLElement>("[style]")) {
    const style = element.style;
    const allowed = ["color", "background-color", "text-align", "text-decoration", "font-weight", "font-size", "font-style", "font-family"];
    const formatting = allowed.map(key => [key, style.getPropertyValue(key)]);
    element.removeAttribute("style");
    for (const [key, value] of formatting) {
      if (value && !/url\s*\(/i.test(value)) style.setProperty(key, value);
    }
  }
  const container = document.createElement("div");
  container.append(fragment);
  return container.innerHTML;
}
