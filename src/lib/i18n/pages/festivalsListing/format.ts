/**
 * Tiny `{placeholder}` interpolator used by the Festivals listing page
 * dictionaries. Keeps translated strings free of JSX/template-literal
 * concerns while still allowing dynamic values (counts, discounts, etc).
 */
export function formatDict(
  template: string,
  vars: Record<string, string | number>,
): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.split(`{${key}}`).join(String(value)),
    template,
  );
}
