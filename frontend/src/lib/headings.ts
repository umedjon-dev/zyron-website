export const headingId = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

/** Заголовки второго уровня для оглавления, без тех, что внутри блоков кода. */
export function headings(markdown: string) {
  return [...markdown.replace(/^```[\s\S]*?^```/gm, "").matchAll(/^## (.+)$/gm)].map(([, raw]) => {
    const text = raw.replace(/`/g, "");
    return { text, id: headingId(text) };
  });
}
