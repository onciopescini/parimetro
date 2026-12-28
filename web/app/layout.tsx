import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { TOKEN_MISURA } from "@/lib/misura";

// I caratteri di Parimetro: IBM Plex Sans Condensed per titoli e marchio, Plex Sans per il testo, Plex Mono per codici
// e colonne di cifre. Stanno sul nostro sito (public/fonts, licenza OFL): nessuna richiesta a terzi, nemmeno nella
// build. Il canvas delle card legge le famiglie da queste variabili.
const display = localFont({ src: "../public/fonts/ibm-plex-sans-condensed-latin-600.woff2", variable: "--f-display", weight: "500 800", style: "normal", display: "swap" });
const testo = localFont({
  src: [
    { path: "../public/fonts/ibm-plex-sans-latin-400.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/ibm-plex-sans-latin-500.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/ibm-plex-sans-latin-600.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/ibm-plex-sans-latin-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--f-testo",
  display: "swap",
});
const codice = localFont({
  src: [
    { path: "../public/fonts/ibm-plex-mono-latin-400.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/ibm-plex-mono-latin-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--f-codice",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  // Base degli indirizzi assoluti (canonical, og:url): le pagine dichiarano solo il percorso
  metadataBase: new URL("https://parimetro.it"),
  title: "Parimetro · i bilanci dei comuni italiani",
  description:
    "Entrate e spese di quasi 8.000 comuni italiani, 2020-2024: in cosa spende ogni comune e dove si colloca fra i comuni simili. Dati aperti, con la fonte accanto a ogni numero.",
  openGraph: {
    title: "Parimetro · i bilanci dei comuni italiani",
    description: "In cosa spende il tuo comune, e come si colloca rispetto ai comuni simili.",
    type: "website",
    locale: "it_IT",
    images: [{ url: "https://parimetro.it/og/parimetro.png", width: 1200, height: 630, alt: "Parimetro, i bilanci dei comuni italiani" }],
  },
  twitter: { card: "summary_large_image", images: ["https://parimetro.it/og/parimetro.png"] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="it"
      className={`${display.variable} ${testo.variable} ${codice.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <script async type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={`{"token": "${TOKEN_MISURA}"}`} />
      </body>
    </html>
  );
}
