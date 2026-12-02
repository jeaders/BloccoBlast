# BloccoBlast

Puzzle a blocchi in stile Block Blast, in versione neon. Trascina i pezzi dal vassoio sulla griglia, completa righe e colonne per farle esplodere e fai il punteggio più alto. Giocabile su PC, smartphone e tablet, anche offline dopo la prima visita.

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-Sì-080b22?logo=google-chrome)](https://jeaders.github.io/BloccoBlast/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](index.html)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](app.js)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](styles.css)

<img src="banner.svg" alt="BloccoBlast — banner" width="100%"/>

## Anteprima in gioco

<img src="screenshot.svg" alt="BloccoBlast — schermata di gioco" width="320"/>

---

## Caratteristiche

- 4 modalita: Classica (senza limiti di tempo), Sprint (5 minuti), Inferno (righe che salgono), Sfida del giorno (stesso puzzle per tutti)
- 6 skin dei blocchi: Neon, Gel, Gemme, Pixel, Metallo, Doodle
- 3 temi colori: Neon, Candy, Sunset
- Power-up: rotazioni (3 a partita) e bombe (area 3x3)
- Annulla: 1 volta per partita per tornare indietro dopo una mossa sbagliata
- Mescola pezzi: 1 volta per partita quando sei bloccato senza mosse
- Classifiche locali per modalita con punteggi, linee e combo
- Livelli e streaks basati sulle linee totali completate
- Tutorial rapido accessibile dalle impostazioni
- PWA installabile: aggiungilo alla schermata home, funziona offline
- Audio sintetizzato in tempo reale (Web Audio, nessun file esterno)
- Vibrazione aptica sui dispositivi che la supportano

---

## Come si gioca

1. Scegli una modalita dalla schermata home e premi GIOCA.
2. Trascina un pezzo dal vassoio in basso sulla griglia 8x8.
3. Completa una riga o una colonna intera per farla esplodere e ottenere punti.
4. Piu linee completi insieme, maggiore sara il combo e il punteggio bonus.
5. Usa le rotazioni per ruotare un pezzo nel vassoio e la bomba per distruggere un'area 3x3.
6. Se non hai piu mosse, puoi usare Annulla (1 volta/partita) o Mescola pezzi (1 volta/partita).
7. La partita finisce quando nessun pezzo entra piu nella griglia.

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

Apri semplicemente `index.html` nel browser. Non sono richieste dipendenze, build o server: è puro HTML/CSS/JS statico.

---

## Struttura del progetto

```
BloccoBlast/
├── index.html        # Pagina principale (solo markup)
├── styles.css        # Tutto il CSS (temi, skin, layout, animazioni)
├── app.js            # Tutto il JavaScript (logica di gioco, audio, PWA)
├── sw.js             # Service worker per offline completo
├── manifest.json     # Manifest PWA
├── icon.svg          # Icona PWA (512x512)
├── banner.svg        # Banner per README e pagine di distribuzione
├── screenshot.svg    # Screenshot rappresentativo della schermata di gioco
├── og-image.svg      # Immagine Open Graph (1200x630)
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
- Salva solo mode, score, lines, nickname (opzionale), data.
- Nickname anonimo di default, nessun dato personale richiesto.
- Rate-limit lato database (es. 1 invio ogni 30 secondi per IP/utente).
- Valida che i punteggi siano plausibili per partita (anti-cheat base).
- Tieni la classifica locale come fallback quando si è offline.

---

## Pubblicazione su itch.io

Il progetto è pronto per itch.io come gioco HTML5. I file pronti per il caricamento sono nella radice del repository: `index.html` è il punto di ingresso. Nella cartella dedicata trovi cover, screenshot e icona ottimizzati per la pagina itch.io:

- `itch-cover.svg` — immagine di copertina (consigliata 16:9)
- `itch-screenshot.svg` — screenshot per la galleria itch.io
- `itch-icon.svg` — icona del gioco
- `itch_description.md` — descrizione da incollare sulla pagina itch.io

Carica tutti i file del progetto (o collega il repository GitHub) nella sezione HTML5 di itch.io e imposta `index.html` come file di avvio.

---

## Licenza

Distribuito sotto licenza MIT. Puoi usarlo, modificarlo e distribuirlo liberamente, anche a fini commerciali, purché includa l'avviso di copyright e la licenza originale.

---

## Contribuire

Le contributi sono benvenuti. Apri una issue per suggerimenti o bug, o invia una pull request con le tue modifiche.
