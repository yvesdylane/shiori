/// <reference types="jest" />
jest.mock('@react-native-async-storage/async-storage', () => ({}));
import { chunkText, cleanForSpeech } from '../src/lib/text';
import { formatAuthors, invertedToText, mergeResults, parseArxiv, parseOpenAlex, searchTopic } from '../src/lib/search';
import { moodFor } from '../src/lib/mood';
import { dayKey, streak } from '../src/lib/store';

const arxivXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>http://arxiv.org/abs/1706.03762v7</id>
    <published>2017-06-12T17:57:34Z</published>
    <title>Attention Is All You
      Need</title>
    <summary>  The dominant sequence transduction models &amp; more.  </summary>
    <author><name>Ashish Vaswani</name></author>
    <author><name>Noam Shazeer</name></author>
    <author><name>Niki Parmar</name></author>
    <link href="http://arxiv.org/abs/1706.03762v7" rel="alternate" type="text/html"/>
    <link title="pdf" href="http://arxiv.org/pdf/1706.03762v7" rel="related" type="application/pdf"/>
  </entry>
</feed>`;

const openalex = {
  results: [
    {
      id: 'https://openalex.org/W2963403868',
      title: 'Attention is All you Need',
      publication_year: 2017,
      type: 'article',
      cited_by_count: 100000,
      authorships: [{ author: { display_name: 'Ashish Vaswani' } }],
      abstract_inverted_index: { The: [0], models: [2], dominant: [1] },
      best_oa_location: { pdf_url: null, landing_page_url: 'https://papers.nips.cc/x' },
    },
    {
      id: 'https://openalex.org/W1',
      display_name: 'Sleep and memory',
      publication_year: 2020,
      type: 'review',
      authorships: [{ author: { display_name: 'A B' } }, { author: { display_name: 'C D' } }],
      best_oa_location: { pdf_url: 'https://example.org/s.pdf', landing_page_url: 'https://example.org/s' },
    },
  ],
};

describe('search', () => {
  test('parses arXiv Atom', () => {
    const [r] = parseArxiv(arxivXml);
    expect(r.title).toBe('Attention Is All You Need');
    expect(r.authors).toBe('Vaswani et al.');
    expect(r.year).toBe(2017);
    expect(r.pdfUrl).toBe('https://arxiv.org/pdf/1706.03762v7');
    expect(r.abstract).toBe('The dominant sequence transduction models & more.');
    expect(r.id).toBe('arxiv:1706.03762v7');
  });
  test('parses OpenAlex and rebuilds abstracts', () => {
    const r = parseOpenAlex(openalex);
    expect(r[0].abstract).toBe('The dominant models');
    expect(r[0].pdfUrl).toBeUndefined();
    expect(r[1].title).toBe('Sleep and memory');
    expect(r[1].authors).toBe('B & D');
    expect(invertedToText(null)).toBeUndefined();
  });
  test('merges duplicates and keeps the PDF link', () => {
    const merged = mergeResults([parseOpenAlex(openalex), parseArxiv(arxivXml)]);
    expect(merged).toHaveLength(2);
    expect(merged[0].pdfUrl).toBe('https://arxiv.org/pdf/1706.03762v7');
  });
  test('formats authors', () => {
    expect(formatAuthors([])).toBe('Unknown authors');
    expect(formatAuthors(['Ada Lovelace'])).toBe('Ada Lovelace');
  });
  test('searchTopic survives a failing source', async () => {
    const fake = (async (url: string) => {
      if (url.includes('arxiv')) throw new Error('offline');
      return { ok: true, json: async () => openalex } as Response;
    }) as unknown as typeof fetch;
    const r = await searchTopic('attention', 'all', fake);
    expect(r.results).toHaveLength(2);
    expect(r.errors[0]).toMatch(/arXiv/);
  });
  test('articles filter skips arXiv', async () => {
    const urls: string[] = [];
    const fake = (async (url: string) => { urls.push(url); return { ok: true, json: async () => ({ results: [] }) } as Response; }) as unknown as typeof fetch;
    await searchTopic('x', 'articles', fake);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('type:article');
  });
});

describe('text', () => {
  test('cleans PDF text for speech', () => {
    expect(cleanForSpeech('trans-\nformer models [12, 13] see\nhttps://a.b/c')).toBe('transformer models see link');
  });
  test('chunks by sentence under the limit', () => {
    const text = Array.from({ length: 50 }, (_, i) => `Sentence number ${i} is here.`).join(' ');
    const chunks = chunkText(text, 120);
    expect(chunks.every((c) => c.length <= 120)).toBe(true);
    expect(chunks.join(' ').replace(/\s+/g, ' ')).toBe(text);
  });
  test('hard-splits one huge sentence', () => {
    const chunks = chunkText('word '.repeat(1000), 100);
    expect(chunks.every((c) => c.length <= 100)).toBe(true);
  });
});

describe('mood and streak', () => {
  test('moods follow the moment', () => {
    expect(moodFor({ screen: 'reading', locked: true, strict: true })).toBe('angry');
    expect(moodFor({ screen: 'discover' })).toBe('mysterious');
    expect(moodFor({ screen: 'home', minutesToday: 0, goal: 45, missedYesterday: true, hour: 10 })).toBe('crying');
    expect(moodFor({ screen: 'home', minutesToday: 5, goal: 45, missedYesterday: false, hour: 23 })).toBe('tired');
    expect(moodFor({ screen: 'home', minutesToday: 50, goal: 45, missedYesterday: true, hour: 23 })).toBe('calm');
  });
  test('streak counts back from yesterday until today is met', () => {
    const today = new Date(2026, 11, 16);
    const d = (n: number) => { const x = new Date(today); x.setDate(x.getDate() - n); return dayKey(x); };
    const days = { [d(1)]: { readSec: 45 * 60, listenSec: 0 }, [d(2)]: { readSec: 30 * 60, listenSec: 20 * 60 }, [d(3)]: { readSec: 0, listenSec: 0 } };
    expect(streak(days, 45, true, today)).toBe(2);
    expect(streak(days, 45, false, today)).toBe(1);
    days[d(0)] = { readSec: 46 * 60, listenSec: 0 };
    expect(streak(days, 45, true, today)).toBe(3);
  });
});
