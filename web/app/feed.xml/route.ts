import { notePubblicate } from "@/lib/note";

// Feed RSS 2.0 delle note, generato alla build: out/feed.xml
export const dynamic = "force-static";

const SITO = "https://parimetro.it";
const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rfc822 = (iso: string) => new Date(`${iso}T08:00:00Z`).toUTCString();

export function GET() {
  const note = [...notePubblicate()].sort((a, b) => b.data.localeCompare(a.data));
  const voci = note
    .map(
      (n) => `    <item>
      <title>${x(n.titolo)}</title>
      <link>${SITO}/note/${n.slug}</link>
      <guid isPermaLink="true">${SITO}/note/${n.slug}</guid>
      <pubDate>${rfc822(n.data)}</pubDate>
      <description>${x(n.sommario)}</description>
    </item>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Parimetro · Note sui conti dei comuni</title>
    <link>${SITO}/note</link>
    <atom:link href="${SITO}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Analisi mensili sui bilanci dei comuni italiani, dai dati SIOPE.</description>
    <language>it</language>
${note.length ? `    <lastBuildDate>${rfc822(note[0].data)}</lastBuildDate>\n` : ""}${voci}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
