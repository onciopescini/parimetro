import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";
import { CifreChiave, PIE, TabellaParti } from "@/components/pagina/Territorio";
import { aggiornato, anni, provinceDi, regioniDi, stessiComuni, ultimoAnno } from "@/lib/dati-build";
import { totali } from "@/lib/territori";

// Pagine generate alla build: un indirizzo che non e' una regione e' un 404, non una pagina vuota
export const dynamicParams = false;

export function generateStaticParams() {
  return regioniDi(ultimoAnno()).map((r) => ({ slug: r.slug }));
}

const trova = (s: string) => regioniDi(ultimoAnno()).find((r) => r.slug === s);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = trova((await params).slug);
  if (!r) return {};
  const anno = ultimoAnno();
  return {
    title: `${r.nome}: entrate e spese dei comuni, ${anno} · Parimetro`,
    description: `Spesa ed entrate di cassa per abitante dei ${r.righe.length} comuni della regione ${r.nome} nel ${anno}, provincia per provincia, con i dati ufficiali SIOPE.`,
    alternates: { canonical: `/regione/${r.slug}` },
  };
}

export default async function PaginaRegione({ params }: { params: Promise<{ slug: string }> }) {
  const r = trova((await params).slug);
  if (!r) notFound();
  const anno = ultimoAnno();
  const precedente = anni().includes(anno - 1) ? totali(stessiComuni(r, anno - 1)) : null;
  const parti = provinceDi(anno)
    .filter((p) => p.regione === r.nome)
    .map((p) => ({ nome: p.nome, href: `/provincia/${p.slug}`, t: totali(p.righe) }));
  const data = aggiornato();

  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Testata />
        <nav aria-label="Percorso" className="mt-8 text-base text-grigio">
          <Link href="/territori" className="underline underline-offset-2">Regioni e province</Link> › {r.nome}
        </nav>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight">{r.nome}: i conti dei comuni nel {anno}</h1>
        <p className="mt-4 max-w-3xl text-xl">
          Quanto pagano e quanto incassano, per abitante, i comuni della regione, provincia per provincia. Per ogni comune c&apos;è la scheda completa.
        </p>

        <CifreChiave t={totali(r.righe)} prima={precedente} anno={anno} />

        <h2 className="mt-12 font-display text-2xl font-semibold">Le province</h2>
        <TabellaParti parti={parti} didascalia={`Province della regione ${r.nome}, ${anno}`} />

        <h2 className="mt-12 font-display text-2xl font-semibold">Approfondire</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>
            <Link href={`/tabella?anno=${anno}&regione=${encodeURIComponent(r.nome)}`} className="underline underline-offset-2">Tutti i comuni della regione in tabella</Link>, ordinabili e scaricabili in CSV
          </li>
          <li>
            <Link href={`/mappa?anno=${anno}`} className="underline underline-offset-2">La mappa</Link> e le classifiche regionali
          </li>
          <li>
            <Link href="/metodo" className="underline underline-offset-2">Come sono calcolati i numeri</Link>
          </li>
        </ul>

        <p className="mt-10 max-w-3xl text-base text-grigio">
          {PIE} {data ? `Dati aggiornati al ${new Date(data).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}.` : ""}
        </p>
        <PiePagina />
      </div>
    </main>
  );
}
