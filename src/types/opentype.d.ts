declare module "opentype.js" {
  export class Font {
    constructor(options: Record<string, unknown>);
    toArrayBuffer(): ArrayBuffer;
    getEnglishName?(key: string): string;
    stringToGlyphs(s: string): unknown[];
    glyphs: { get(index: number): unknown };
    unitsPerEm: number;
    ascender: number;
    descender: number;
  }

  export function parse(buffer: ArrayBuffer): Font;
  const opentype: {
    Font: typeof Font;
    parse: typeof parse;
  };
  export default opentype;
}

declare module "woff2-encoder" {
  export function compress(
    buffer: ArrayBuffer | Uint8Array
  ): Promise<ArrayBuffer>;
}
