#!/usr/bin/env bash
# Esporta i dati dal database, controlla, costruisce il sito statico e lo pubblica.
#
#   ./pubblica.sh                esporta + controlli + build + deploy + tag
#   ./pubblica.sh --solo-build   salta l'export (i JSON ci sono gia')
#   OFFICINA=officina ./pubblica.sh   l'export gira sul server (alias SSH) e i JSON arrivano qui
#
# Prerequisiti (una volta sola):
#   npm install -g wrangler && wrangler login
#   wrangler pages project create <nome-progetto>
# Il nome del progetto si passa con PROGETTO=... (predefinito: parimetro).
#
# Ogni passo che fallisce ferma tutto PRIMA del deploy: tipi, lint, test, controllo dei dati, build.
# Il codice deve essere tutto in un commit (il tag deve dire esattamente cosa e' online); per pubblicare
# comunque modifiche non salvate: FORZA=1 ./pubblica.sh (senza tag).
#
# Tornare indietro: ogni deploy resta nel pannello di Cloudflare Pages (Deployments → "Rollback"), oppure
#   git checkout rilascio-AAAAMMGG-HHMM && ./pubblica.sh --solo-build
# (i dati sono quelli in web/public/dati: per i dati di allora serve il dump di quel giorno, vedi backup.sh).
set -euo pipefail
RADICE="$(cd "$(dirname "$0")/.." && pwd)"
PROGETTO="${PROGETTO:-parimetro}"

sporco="$(git -C "$RADICE" status --porcelain)"
if [ -n "$sporco" ] && [ "${FORZA:-}" != "1" ]; then
  echo "✗ ci sono modifiche non salvate in un commit:"; echo "$sporco" | head -10
  echo "  Fai il commit, oppure FORZA=1 ./pubblica.sh per pubblicare senza tag."
  exit 1
fi

if [ "${1:-}" != "--solo-build" ]; then
  echo "=== export dei dati ==="
  if [ -n "${OFFICINA:-}" ]; then
    # Sul server deve girare lo stesso codice che si pubblica
    git -C "$RADICE" push -q "ssh://$OFFICINA/~/parimetro" HEAD:main
    ssh "$OFFICINA" 'cd ~/parimetro/etl && ~/venv/bin/python -u 05_esporta_statico.py --dest ~/export/public/dati --connessioni 4'
    # Si scarica accanto (fuori da public/) e si scambia solo se e' arrivato tutto
    rm -rf "$RADICE/web/.dati-scaricati" && mkdir -p "$RADICE/web/.dati-scaricati"
    ssh "$OFFICINA" 'tar -C ~/export/public -czf - dati' | tar -C "$RADICE/web/.dati-scaricati" -xzf -
    rm -rf "$RADICE/web/public/dati" && mv "$RADICE/web/.dati-scaricati/dati" "$RADICE/web/public/dati"
    rmdir "$RADICE/web/.dati-scaricati"
  else
    ( cd "$RADICE/etl" && PYTHONUTF8=1 python 05_esporta_statico.py --dest "$RADICE/web/public/dati" )
  fi
fi

cd "$RADICE/web"
echo "=== controllo dei dati ==="
node -e '
  const fs = require("fs"), path = require("path");
  const d = "public/dati";
  const leggi = (f) => JSON.parse(fs.readFileSync(path.join(d, f), "utf8"));
  const indice = leggi("indice.json"), anni = leggi("anni.json"), metodo = leggi("metodo.json");
  const errori = [];
  if (indice.length < 7800) errori.push(`indice.json ha ${indice.length} comuni (attesi almeno 7.800)`);
  if (!anni.length) errori.push("anni.json e vuoto");
  if (!metodo.versione) errori.push("metodo.json senza versione");
  for (const istat of ["015146", "058091", "070006"]) {
    const c = leggi(`comune/${istat}.json`);
    if (c.metodo !== metodo.versione) errori.push(`comune/${istat}.json ha metodo ${c.metodo}, non ${metodo.versione}`);
    if (!c.sagoma) errori.push(`comune/${istat}.json: manca la sagoma`);
    const p = c.peers?.[String(anni[anni.length - 1])];
    if (!p || p.gruppo_percentile == null) errori.push(`comune/${istat}.json: manca il gruppo del percentile`);
  }
  let n = 0;
  const conta = (x) => { for (const e of fs.readdirSync(x, { withFileTypes: true })) e.isDirectory() ? conta(path.join(x, e.name)) : n++; };
  conta(d);
  if (n > 19000) errori.push(`${n} file di dati: oltre il limite di Cloudflare Pages`);
  if (errori.length) { console.error("✗ " + errori.join("\n✗ ")); process.exit(1); }
  console.log(`✔ ${indice.length} comuni, anni ${anni[0]}-${anni[anni.length - 1]}, metodo ${metodo.versione}, ${n} file`);
'

echo "=== tipi, lint, test ==="
npx tsc --noEmit
npm run lint
npm test

echo "=== build statica ==="
npm run build

echo "=== deploy su Cloudflare Pages ==="
npx wrangler pages deploy out --project-name "$PROGETTO" --branch main

if [ -z "$sporco" ]; then
  TAG="rilascio-$(date +%Y%m%d-%H%M)"
  git -C "$RADICE" tag -a "$TAG" -m "Pubblicato su Cloudflare Pages ($PROGETTO)"
  echo "✔ tag $TAG (locale: git push origin $TAG per pubblicarlo)"
else
  echo "⚠ pubblicato con modifiche non salvate: nessun tag"
fi
