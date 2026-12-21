-- Newsletter delle note mensili: solo l'email e lo stato. Iscrizione con doppia conferma (il link arriva all'indirizzo).
-- Non serve un account: chi si iscrive alla newsletter non entra nella tabella utenti.

CREATE TABLE iscritti_newsletter (
  email TEXT PRIMARY KEY,              -- minuscola, senza spazi
  stato TEXT NOT NULL CHECK (stato IN ('in_attesa', 'attivo')),
  creato_il INTEGER NOT NULL,          -- secondi unix
  confermato_il INTEGER
);
CREATE INDEX iscritti_stato ON iscritti_newsletter (stato);

-- Ogni nota parte una volta sola: l'invio ripetuto per errore non arriva due volte.
CREATE TABLE newsletter_invii (
  slug TEXT NOT NULL,
  email TEXT NOT NULL,
  inviata_il INTEGER NOT NULL,
  PRIMARY KEY (slug, email)
);
