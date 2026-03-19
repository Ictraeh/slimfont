/** Character set definitions for font subsetting (Unicode blocks / common sets) */

function range(start: number, end: number): string {
  let s = "";
  for (let i = start; i <= end; i++) s += String.fromCodePoint(i);
  return s;
}

export const CHARACTER_SETS = [
  {
    id: "basic-latin",
    label: "Basic Latin",
    description: "A–Z, a–z, space",
    getChars: () => " " + range(0x41, 0x5a) + range(0x61, 0x7a),
  },
  {
    id: "extended-latin",
    label: "Extended Latin",
    description: "À–ÿ, accented letters",
    getChars: () => range(0xc0, 0xff) + range(0x0100, 0x017f), // Latin-1 + Latin Extended-A subset
  },
  {
    id: "numbers-symbols",
    label: "Numbers & Symbols",
    description: "0–9, punctuation",
    getChars: () =>
      range(0x30, 0x39) + // 0-9
      "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~¡¢£¤¥¦§¨©ª«¬®¯°±²³´µ¶·¸¹º»¼½¾¿",
  },
] as const;

export type CharacterSetId = (typeof CHARACTER_SETS)[number]["id"];

export function collectSelectedChars(
  selected: Set<CharacterSetId>,
  customText: string
): string {
  const chars = new Set<string>();
  for (const set of CHARACTER_SETS) {
    if (selected.has(set.id as CharacterSetId)) {
      for (const c of set.getChars()) chars.add(c);
    }
  }
  for (const c of customText) chars.add(c);
  return [...chars].join("");
}
