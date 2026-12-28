import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";
import { CifreChiave, PIE, TabellaComuni } from "@/components/pagina/Territorio";
import { aggiornato, anni, provinceDi, stessiComuni, ultimoAnno } from "@/lib/dati-build";
import { slug } from "@/lib/dati";
import { totali } from "@/lib/territori";

export const dynamicParams = false;

export function generateStaticParams() {
  return provinceDi(ultimoAnno()).map((p) => ({ slug: p.slug }));
}

const trova = (s: string) => provinceDi(ultimoAnno()).find((p) => p.slug === s);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = trova((await params).slug);
  if (!p) return {};
  const anno = ultimoAnno();
  return {
    title: `Provincia di ${p.nome}: entrate e spese dei comuni, ${anno} · Parimetro`,
    description: `Spesa ed entrate di cassa per abitante dei ${p.righe.length} comuni della provincia di ${p.nome} (${p.regione}) nel ${anno}, comune per comune.`,
    alternates: { canonical: `/provincia/${p.slug}` },
  };
}

export default async function PaginaProvincia({ params }: { params: Promise<{ slug: string }> }) {
  const p = trova((await params).slug);
  if (!p) notFound();
  const anno = ultimoAnno();
  const precedente = anni().includes(anno - 1) ? totali(stessiComuni(p, anno - 1)) : null;
  const data = aggiornato();

  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Testata />
        <nav aria-label="Percorso" className="mt-8 text-base text-grigio">
          <Link href="/territori" className="underline underline-offset-2">Regioni e province</Link> ›{" "}
          <Link href={`/regione/${slug(p.regione!)}`} className="underline underline-offset-2">{p.regione}</Link> › {p.nome}
        </nav>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight">Provincia di {p.nome}: i conti dei comuni nel {anno}</h1>
        <p className="mt-4 max-w-3xl text-xl">
          Quanto pagano e quanto incassano, per abitante, i {p.righe.length} comuni della provincia. Il nome apre la scheda completa del comune.
        </p>

        <CifreChiave t={totali(p.righe)} prima={precedente} anno={anno} />

        <h2 className="mt-12 font-display text-2xl font-semibold">I comuni</h2>
        <p className="mt-2 max-w-3xl text-base text-grigio">
          Nei comuni piccoli la spesa per abitante è più alta per natura: i costi fissi si dividono per pochi residenti. Per confronti fra comuni
          simili usate il percentile o la <Link href="/confronta" className="underline underline-offset-2">pagina di confronto</Link>.
        </p>
        <TabellaComuni righe={p.righe} didascalia={`Comuni della provincia di ${p.nome}, ${anno}, in ordine alfabetico`} />

        <p className="mt-6">
          <Link href={`/tabella?anno=${anno}&q=${encodeURIComponent(p.nome)}`} className="underline underline-offset-2">Gli stessi comuni nella tabella ordinabile, con CSV</Link>
        </p>

        <p className="mt-10 max-w-3xl text-base text-grigio">
          {PIE} {data ? `Dati aggiornati al ${new Date(data).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}.` : ""}
        </p>
        <PiePagina />
      </div>
    </main>
  );
}
