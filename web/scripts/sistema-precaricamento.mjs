// ============================================================
// Rimette a posto i file di precaricamento dei link dopo `next build` (postbuild).
//
// Con output: "export" Next scrive per ogni pagina dei file che il router chiede in anticipo, con i segmenti
// separati da punti: metodo/__next.metodo.__PAGE__.txt. Il nome nasce sostituendo "/" con ".", ma su Windows
// path.relative() usa "\": la sostituzione non trova nulla e il file finisce in una sottocartella
// (metodo/__next.metodo/__PAGE__.txt). Online ogni precaricamento risponde 404: i link funzionano, ma piu' lenti.
//
// Qui si spostano i file al nome che il router chiede. Su Linux non c'e' niente da spostare.
// Se una versione futura di Next corregge l'errore, questo script non fa piu' nulla e si puo' togliere.
// ============================================================
import { existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** Tutti i file sotto una cartella. */
function file(cartella) {
  return readdirSync(cartella, { withFileTypes: true }).flatMap((e) => {
    const p = join(cartella, e.name);
    return e.isDirectory() ? file(p) : [p];
  });
}

/** Sposta i file delle cartelle "__next.*" al nome con i punti. Restituisce quanti ne ha spostati. */
export function sistemaPrecaricamento(cartella) {
  let spostati = 0;
  for (const e of readdirSync(cartella, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === "_next") continue;
    const p = join(cartella, e.name);
    if (!e.name.startsWith("__next.")) {
      spostati += sistemaPrecaricamento(p);
      continue;
    }
    for (const da of file(p)) {
      const a = `${p}.${relative(p, da).split(sep).join(".")}`;
      if (existsSync(a)) throw new Error(`${a} esiste gia': non lo sovrascrivo`);
      renameSync(da, a);
      spostati++;
    }
    rmSync(p, { recursive: true });
  }
  return spostati;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = join(dirname(fileURLToPath(import.meta.url)), "..", "out");
  console.log(`file di precaricamento rinominati: ${sistemaPrecaricamento(out)}`);
}
