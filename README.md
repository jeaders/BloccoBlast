# BloccoBlast

Puzzle a blocchi in stile Block Blast, in versione neon. Trascina i pezzi dal vassoio sulla griglia, completa righe e colonne per farle esplodere e fai il punteggio più alto. Giocabile su PC, smartphone e tablet, anche offline dopo la prima visita.

[![Licenza MIT](https://img.shields.io/badge/licenza-MIT-blue.svg)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-Sì-080b22?logo=google-chrome)](https://jeaders.github.io/BloccoBlast/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](index.html)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](app.js)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](styles.css)

<img src="banner.png" alt="BloccoBlast — banner" width="100%"/>

## Anteprima in gioco

![BloccoBlast — sessione di gioco](gameplay.png){width="400"}

---

## Caratteristiche

- 4 modalità: Classica (senza limiti di tempo), Sprint (5 minuti), Inferno (le righe salgono mentre giochi), Sfida del giorno (stesso puzzle per tutti, obiettivo giornaliero)
- 6 skin dei blocchi: Neon, Gel, Gemme, Pixel, Metallo, Doodle
- 3 temi colori: Neon, Candy, Sunset
- Power-up: rotazioni (3 a partita) e bombe (area 3×3)
- Annulla: 1 volta per partita per tornare indietro dopo una mossa sbagliata
- Mescola pezzi: 1 volta per partita quando sei bloccato senza mosse
- Classifiche locali per modalità con punteggi, linee e combo
- Livelli e streaks basati sulle linee totali completate
- Tutorial rapido accessibile dalle impostazioni
- PWA installabile: aggiungilo alla schermata home, funziona offline
- Audio sintetizzato in tempo reale (Web Audio, nessun file esterno)
- Vibrazione aptica sui dispositivi che la supportano

---

## Come si gioca

1. Scegli una modalità dalla schermata home e premi GIOCA.
2. Trascina un pezzo dal vassoio in basso sulla griglia 8×8.
3. Completa una riga o una colonna intera per farla esplodere e ottenere punti.
4. Più linee completi insieme, maggiore sarà il combo e il punteggio bonus.
5. Usa le rotazioni per ruotare un pezzo nel vassoio e la bomba per distruggere un'area 3×3.
6. Se non hai più mosse, puoi usare Annulla (1 volta/partita) o Mescola pezzi (1 volta/partita).
7. La partita finisce quando nessun pezzo entra più nella griglia.

---

## Installazione PWA

BloccoBlast è una Progressive Web App:

1. Apri il sito sul browser del telefono.
2. Scegli "Aggiungi alla schermata home" dal menu del browser.
3. L'icona appare nella home: avviala come un'app nativa.
4. Dopo la prima visita funziona completamente offline grazie al service worker.

---

## Iniziare in locale

```bash
git clone https://github.com/jeaders/BloccoBlast.git
cd BloccoBlast
```

Apri semplicemente `index.html` nel browser. Non sono richieste dipendenze, build o server: è puro HTML, CSS e JavaScript statico.

---

## Struttura del progetto

```
BloccoBlast/
├── index.html        # Pagina principale (solo markup)
├── styles.css        # Tutto il CSS (temi, skin, layout, animazioni)
├── app.js            # Tutto il JavaScript (logica di gioco, audio, PWA)
├── sw.js             # Service worker per offline completo
├── manifest.json     # Manifest PWA
├── icon.svg          # Icona PWA (512×512)
├── banner.png        # Banner per README e pagine di distribuzione
├── gameplay.png     # Screenshot di una sessione di gioco reale
├── og-image.svg      # Immagine Open Graph (1200×630)
├── itch-cover.svg    # Copertina per itch.io (1600×900)
├── itch-screenshot.svg # Screenshot per galleria itch.io (1280×720)
├── itch-icon.svg     # Icona per itch.io (512×512)
├── itch.toml         # Configurazione butler CLI per itch.io
├── itch_description.md # Descrizione da incollare sulla pagina itch.io
├── netlify.toml      # Configurazione deploy automatico su Netlify
├── LICENSE           # Licenza MIT
└── README.md         # Questo file
```

---

## Classifica online (gratis e senza server tuo)

Le classifiche attuali sono locali (salvate nel browser tramite localStorage). Per pubblicare una classifica online condivisa, gratis e senza gestire un server proprio, le opzioni migliori sono:

| Opzione | Costo | Note |
|---------|-------|------|
| Supabase Free Tier | Gratis (fino a circa 500 MB DB) | Postgres + Row Level Security, client JS, scrittura pubblica rate-limitata. Consigliata. |
| Firebase Spark | Gratis (tier iniziale) | Realtime Database / Firestore, SDK web, regole di sicurezza pubbliche. |
| Statico JSON | Gratis | File JSON ospitato su Netlify/GitHub Pages, aggiornabile solo dall'autore. Meno adatto a classifiche live multi-utente. |

Consigli di implementazione:
- Salva solo modalità, punteggio, linee, nickname (opzionale), data.
- Nickname anonimo di default, nessun dato personale richiesto.
- Rate-limit lato database (es. 1 invio ogni 30 secondi per IP/utente).
- Valida che i punteggi siano plausibili per partita (anti-cheat base).
- Tieni la classifica locale come fallback quando si è offline.

---

## Pubblicazione su itch.io

Il progetto è pronto per itch.io come gioco HTML5. I file pronti per il caricamento sono nella radice del repository: `index.html` è il punto di ingresso. I file dedicati a itch.io sono:

- `itch-cover.svg` — immagine di copertina (16:9)
- `itch-screenshot.svg` — screenshot per la galleria itch.io
- `itch-icon.svg` — icona del gioco
- `itch_description.md` — descrizione da incollare sulla pagina itch.io
- `itch.toml` — configurazione per il deploy con butler CLI

Carica tutti i file del progetto (o collega il repository GitHub) nella sezione HTML5 di itch.io e imposta `index.html` come file di avvio.

---

## Licenza

Distribuito sotto licenza [MIT](LICENSE). Puoi usarlo, modificarlo e distribuirlo liberamente, anche a fini commerciali, purché includa l'avviso di copyright e la licenza originale.

---

## Contribuire

Le contribuzioni sono benvenute. Apri una issue per suggerimenti o bug, o invia una pull request con le tue modifiche.

---

© 2026 Alex Mirici Web Developer. Tutti i diritti riservati secondo i termini della licenza MIT.
