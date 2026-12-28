# L'identità di Parimetro

Direzione scelta il 28 dicembre 2026: **il metro, con le sagome**. Il righello è il segno di Parimetro, la sagoma è
l'immagine di ogni comune. Frase: «Ogni comune, misurato fra i suoi pari».

Il codice sta in [`web/lib/marchio.ts`](../web/lib/marchio.ts) (colori, segno, righello, sagoma, menu) e nei token di
[`web/app/globals.css`](../web/app/globals.css). `web/tests/marchio.test.ts` controlla che i due coincidano e che i
testi superino il contrasto AA. Non scrivere altrove un colore o un disegno del marchio.

## Segno

Un righello con cinque tacche; una, più lunga e arancio, è fuori scala. Si usa da solo sotto i 24 px, altrimenti con il
nome accanto. Componenti: `Marchio`, `Segno`. Non si ruota, non si mette in un cerchio, non si cambia colore alla tacca.
Lo spazio libero intorno è almeno la larghezza di due tacche.

## Colori

| Nome | Valore | Uso |
| --- | --- | --- |
| petrolio | `#00576B` | azioni, link, il comune che si guarda, fondo della home e delle immagini social |
| inchiostro | `#10222B` | testo |
| segnale | `#E4501B` | la tacca: una posizione da indicare, o un errore |
| segnale chiaro | `#FF8A5C` | la tacca sui fondi scuri |
| nebbia | `#EDF2F4` | fondo delle pagine |
| carta | `#FFFFFF` | riquadri, tabelle |
| grigio | `#4C616B` | testo secondario |
| bordo | `#D3DDE1` | linee |

Un dato non ha un colore di giudizio. Niente verde per «bene» e rosso per «male»: la tacca dice dove sta un comune, non
se va bene. La mappa usa una rampa sola, dal petrolio scuro (basso) all'arancio chiaro (alto), con luminosità crescente:
si legge anche senza distinguere i colori. L'arancio pieno non si usa per testi piccoli.

## Caratteri

IBM Plex, licenza OFL, servito dal nostro sito: **Sans Condensed 600** per titoli e numeri in evidenza, **Sans** per il
testo, **Mono** per codici e indirizzi. I `.ttf` servono solo a chi disegna le immagini social.

## Righello e sagoma

- Il righello va da 0 a 100 e mostra solo una posizione vera fra i comuni simili, con la frase che la spiega accanto.
  Non si usa come decorazione con un valore inventato.
- La sagoma viene dai confini ISTAT semplificati (`sagoma` nei file `dati/comune/*.json`, riquadro 0 0 1000 1000).
  Ogni comune riempie lo stesso riquadro: le sagome non sono in scala fra loro. I pezzi sotto il 2% dell'area sono omessi.

## Forme e tono

Angoli piccoli (4-8 px), linee piatte, nessuna ombra sui pulsanti. Frasi brevi e concrete, fonte accanto al numero,
nessun aggettivo sulle amministrazioni.
