/**
 * Subset a font to selected characters and return TTF as ArrayBuffer.
 * Uses opentype.js in the browser.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Font = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Glyph = any;

function getUniqueGlyphs(font: Font, chars: string): Glyph[] {
  const notdef = font.glyphs.get(0);
  if (!notdef) throw new Error("Font has no .notdef glyph");
  const notdefGlyph = notdef;
  notdefGlyph.name = ".notdef";

  const seen = new Set<number>([0]);
  const glyphs: Glyph[] = [notdefGlyph];

  const glyphList = font.stringToGlyphs(chars);
  for (let i = 0; i < glyphList.length; i++) {
    const g = glyphList[i];
    const idx = g.index ?? g;
    if (seen.has(idx)) continue;
    seen.add(idx);
    glyphs.push(g);
  }

  return glyphs;
}

export async function subsetFontToArrayBuffer(
  fontArrayBuffer: ArrayBuffer,
  chars: string
): Promise<ArrayBuffer> {
  const opentype = await import("opentype.js");
  const font = opentype.parse(fontArrayBuffer);

  const postScriptName =
    font.getEnglishName?.("postScriptName") ||
    font.getEnglishName?.("fontFamily") ||
    "Subset";
  const parts = postScriptName.split("-");
  const familyName = parts[0] || "Subset";
  const styleName = parts.slice(1).join("-") || "Regular";

  const subGlyphs = getUniqueGlyphs(font, chars);

  const SubsetFont = opentype.Font;
  const subset = new SubsetFont({
    familyName,
    styleName,
    unitsPerEm: font.unitsPerEm,
    ascender: font.ascender,
    descender: font.descender,
    designer: font.getEnglishName?.("designer") ?? " ",
    designerURL: font.getEnglishName?.("designerURL") ?? " ",
    manufacturer: font.getEnglishName?.("manufacturer") ?? " ",
    manufacturerURL: font.getEnglishName?.("manufacturerURL") ?? " ",
    license: font.getEnglishName?.("license") ?? " ",
    licenseURL: font.getEnglishName?.("licenseURL") ?? " ",
    version: font.getEnglishName?.("version") ?? "1.0",
    description: font.getEnglishName?.("description") ?? " ",
    copyright:
      "Subset of " + postScriptName + ". " + (font.getEnglishName?.("copyright") ?? ""),
    trademark: font.getEnglishName?.("trademark") ?? " ",
    glyphs: subGlyphs,
  });

  return subset.toArrayBuffer();
}

export async function ttfToWoff2(ttfArrayBuffer: ArrayBuffer): Promise<ArrayBuffer> {
  const { compress } = await import("woff2-encoder");
  return compress(ttfArrayBuffer);
}
