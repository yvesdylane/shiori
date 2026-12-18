// Topic search over free scholarly sources: arXiv and OpenAlex.

export type SearchResult = {
  id: string;
  title: string;
  authors: string;
  year?: number;
  source: 'arXiv' | 'OpenAlex';
  kind: string; // paper, preprint, article, review...
  abstract?: string;
  pdfUrl?: string;
  pageUrl?: string;
  citations?: number;
};

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : '';
};

export function parseArxiv(xml: string): SearchResult[] {
  const entries = xml.split(/<entry>/).slice(1).map((e) => e.split('</entry>')[0]);
  return entries.map((e) => {
    const absUrl = tag(e, 'id');
    const authors = [...e.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)].map((m) => decode(m[1]));
    const pdfMatch = e.match(/<link[^>]*title="pdf"[^>]*href="([^"]+)"/) || e.match(/<link[^>]*href="([^"]+)"[^>]*title="pdf"/);
    const published = tag(e, 'published');
    let pdfUrl = pdfMatch ? pdfMatch[1] : absUrl.replace('/abs/', '/pdf/');
    pdfUrl = pdfUrl.replace(/^http:/, 'https:');
    return {
      id: 'arxiv:' + absUrl.split('/abs/')[1],
      title: tag(e, 'title'),
      authors: formatAuthors(authors),
      year: published ? Number(published.slice(0, 4)) : undefined,
      source: 'arXiv' as const,
      kind: 'preprint',
      abstract: tag(e, 'summary'),
      pdfUrl,
      pageUrl: absUrl.replace(/^http:/, 'https:'),
    };
  });
}

type OpenAlexWork = {
  id: string;
  title?: string | null;
  display_name?: string | null;
  publication_year?: number | null;
  type?: string | null;
  cited_by_count?: number;
  authorships?: { author?: { display_name?: string } }[];
  abstract_inverted_index?: Record<string, number[]> | null;
  best_oa_location?: { pdf_url?: string | null; landing_page_url?: string | null } | null;
  primary_location?: { pdf_url?: string | null; landing_page_url?: string | null } | null;
  open_access?: { oa_url?: string | null } | null;
};

export function invertedToText(idx?: Record<string, number[]> | null): string | undefined {
  if (!idx) return undefined;
  const words: string[] = [];
  for (const [w, positions] of Object.entries(idx)) for (const p of positions) words[p] = w;
  return words.filter(Boolean).join(' ');
}

export function parseOpenAlex(json: { results?: OpenAlexWork[] }): SearchResult[] {
  return (json.results ?? []).map((w) => {
    const pdf = w.best_oa_location?.pdf_url || w.primary_location?.pdf_url || undefined;
    const page = w.best_oa_location?.landing_page_url || w.primary_location?.landing_page_url || w.open_access?.oa_url || undefined;
    return {
      id: 'openalex:' + w.id.split('/').pop(),
      title: decode(w.title || w.display_name || 'Untitled'),
      authors: formatAuthors((w.authorships ?? []).map((a) => a.author?.display_name ?? '').filter(Boolean)),
      year: w.publication_year ?? undefined,
      source: 'OpenAlex' as const,
      kind: w.type || 'article',
      abstract: invertedToText(w.abstract_inverted_index),
      pdfUrl: pdf ?? undefined,
      pageUrl: page ?? undefined,
      citations: w.cited_by_count,
    };
  });
}

export function formatAuthors(names: string[]): string {
  if (names.length === 0) return 'Unknown authors';
  const last = (n: string) => n.trim().split(/\s+/).pop() ?? n;
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${last(names[0])} & ${last(names[1])}`;
  return `${last(names[0])} et al.`;
}

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Interleaves sources and drops duplicates (same title), preferring entries with a PDF. */
export function mergeResults(lists: SearchResult[][]): SearchResult[] {
  const out: SearchResult[] = [];
  const seen = new Map<string, number>();
  const max = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < max; i++) {
    for (const l of lists) {
      const r = l[i];
      if (!r || !r.title) continue;
      const k = norm(r.title);
      const at = seen.get(k);
      if (at === undefined) {
        seen.set(k, out.length);
        out.push(r);
      } else if (!out[at].pdfUrl && r.pdfUrl) {
        out[at] = { ...out[at], pdfUrl: r.pdfUrl };
      }
    }
  }
  return out;
}

export type SearchFilter = 'all' | 'papers' | 'articles';

export async function searchTopic(topic: string, filter: SearchFilter = 'all', fetcher: typeof fetch = fetch): Promise<{ results: SearchResult[]; errors: string[] }> {
  const q = topic.trim();
  if (!q) return { results: [], errors: [] };
  const errors: string[] = [];
  const arxivUrl = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(`all:"${q}"`)}&start=0&max_results=15&sortBy=relevance`;
  const oaFilter = filter === 'articles' ? 'is_oa:true,type:article' : 'is_oa:true';
  const oaUrl = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&filter=${oaFilter}&per_page=15`;
  const tasks: Promise<SearchResult[]>[] = [];
  if (filter !== 'articles') {
    tasks.push(
      fetcher(arxivUrl)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('arXiv ' + r.status))))
        .then(parseArxiv)
        .catch((e) => { errors.push(`arXiv: ${e.message}`); return []; }),
    );
  }
  tasks.push(
    fetcher(oaUrl)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('OpenAlex ' + r.status))))
      .then(parseOpenAlex)
      .catch((e) => { errors.push(`OpenAlex: ${e.message}`); return []; }),
  );
  const lists = await Promise.all(tasks);
  return { results: mergeResults(lists), errors };
}
