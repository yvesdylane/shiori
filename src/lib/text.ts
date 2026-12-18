// Text cleanup and chunking for read-aloud.

/** Joins hyphenated line breaks, drops page furniture, collapses whitespace. */
export function cleanForSpeech(raw: string): string {
  return raw
    .replace(/(\w)-\n(\w)/g, '$1$2') // trans-\nformer -> transformer
    .replace(/\[\d+(?:[,–-]\s*\d+)*\]/g, '') // [12], [3, 4] citation markers
    .replace(/https?:\/\/\S+/g, 'link')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Splits text into sentence-aligned chunks no longer than max characters. */
export function chunkText(text: string, max = 2800): string[] {
  const sentences = text.match(/[^.!?]+(?:[.!?]+["')\]]*\s*|$)/g) ?? [text];
  const chunks: string[] = [];
  let cur = '';
  for (const s0 of sentences) {
    let s = s0;
    while (s.length > max) {
      // A single very long "sentence" (tables, equations): hard split on spaces.
      const cut = s.lastIndexOf(' ', max) > 0 ? s.lastIndexOf(' ', max) : max;
      if (cur) { chunks.push(cur.trim()); cur = ''; }
      chunks.push(s.slice(0, cut).trim());
      s = s.slice(cut);
    }
    if ((cur + s).length > max) {
      if (cur.trim()) chunks.push(cur.trim());
      cur = s;
    } else {
      cur += s;
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks.filter((c) => c.length > 0);
}

/** Rough reading time at ~230 words per minute. */
export function readingMinutes(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}
