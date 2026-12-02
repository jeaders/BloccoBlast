# BloccoBlast

Puzzle a blocchi in stile Block Blast, versione neon. Trascina i pezzi dal vassoio sulla griglia, completa righe e colonne per farle esplodere e fai il punteggio più alto. Giocabile su PC, smartphone e tablet, anche offline dopo la prima visita.

[![Licenza MIT](https://img.shields.io/badge/licenza-MIT-blue.svg)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-Sì-080b22?logo=google-chrome)](https://jeaders.github.io/BloccoBlast/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](index.html)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](app.js)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](styles.css)

## Caratteristiche

- 4 modalità: Classica (senza limiti di tempo), Sprint (5 minuti), Inferno (le righe salgono mentre giochi), Sfida del giorno (stesso puzzle per tutti)
- 6 skin dei blocchi: Neon, Gel, Gemme, Pixel, Metallo, Doodle
- 3 temi colori: Neon, Candy, Sunset
- Power-up: rotazioni (3 a partita) e bombe (area 3×3)
- Annulla: 1 volta per partita per tornare indietro dopo un piazzamento, una rotazione o una bomba; ogni combo te ne restituisce uno (max 3)
- Mescola pezzi: 1 volta per partita per cambiare i pezzi nel vassoio
- Classifiche locali per modalità con punteggi, linee e combo
- Livelli e streaks basati sulle linee totali completate
- Tutorial rapido accessibile dalle impostazioni
- PWA installabile: aggiungilo alla schermata home, funziona offline
- Audio sintetizzato in tempo reale (Web Audio, nessun file esterno)
- Vibrazione aptica sui dispositivi che la supportano

## Come si gioca

1. Scegli una modalità dalla schermata home e premi **GIOCA**.
2. Trascina un pezzo dal vassoio in basso sulla griglia 8×8.
3. Completa una riga o una colonna intera per farla esplodere e ottenere punti.
4. Più linee completi insieme, maggiore sarà il combo e il punteggio bonus.
5. Usa le rotazioni per ruotare un pezzo nel vassoio e la bomba per distruggere un'area 3×3.
6. Se non entra più nessun pezzo l'app chiede come salvarsi: puoi usare una bomba, mescolare i pezzi o ruotarne uno, oppure chiudere la partita.
7. La partita finisce quando nessun pezzo entra e non hai più power-up: il punteggio viene salvato in classifica.
8. **Annulla** (1 all'inizio, poi ne guadagni uno per ogni combo, max 3) riporta indietro solo l'ultima mossa fatta: un piazzamento, una rotazione o una bomba.

## Installazione PWA

BloccoBlast è una Progressive Web App:

1. Apri il sito sul browser del telefono.
2. All'avvio l'app propone **INSTALLA**: conferma per aggiungerla alla schermata home.
   Su iPhone e iPad Safari non ha un prompt automatico: il pannello mostra i passaggi, ovvero **Condividi → "Aggiungi alla schermata Home"** (funziona solo da Safari, non da Chrome su iOS).
3. Se hai scelto **NON ORA**, puoi installarla dal menu del browser alla voce "Aggiungi alla schermata home".
4. L'icona appare nella home: avviala come un'app nativa.
5. Dopo la prima visita funziona completamente offline grazie al service worker.

## SEO

- `robots.txt` apre la scansione e indica la sitemap
- `sitemap.xml` elenca la pagina pubblicata su Netlify
- `index.html` contiene canonical, Open Graph, Twitter Card, dati strutturati `VideoGame` e il tag di verifica di Google Search Console
- Se cambi dominio aggiorna `robots.txt`, `sitemap.xml`, `canonical`, `og:url`, `og:image` e il `homepage` di `package.json`

## Iniziare in locale

```bash
git clone https://github.com/jeaders/BloccoBlast.git
cd BloccoBlast
```

Apri semplicemente `index.html` nel browser. Non sono richieste dipendenze, build o server: è puro HTML, CSS e JavaScript statico.

## Pubblicazione su itch.io

Tutti i file pronti per itch.io sono nella cartella `itch/`:

| File | Uso |
|------|-----|
| `itch-cover.png` | Copertina del progetto (850×510) |
| `itch-icon.png` | Icona del gioco (512×512) |
| `itch-screenshot.png` | Screenshot gameplay (1280×720) |
| `itch.toml` | Configurazione per il deploy con butler CLI |
| `itch_description.md` | Descrizione da incollare sulla pagina itch.io |

Carica lo zip della cartella del gioco su itch.io come progetto HTML5 e imposta `index.html` come file di avvio.

## Licenza

Distribuito sotto licenza [MIT](LICENSE). Puoi usarlo, modificarlo e distribuirlo liberamente, anche a fini commerciali, purché includa l'avviso di copyright e la licenza originale.

© 2026 Alex Mirici Web Developer.

## Struttura del progetto

```
BloccoBlast/
├── index.html        # Pagina principale (solo markup)
├── styles.css        # Tutto il CSS (temi, skin, layout, animazioni)
├── app.js            # Tutto il JavaScript (logica di gioco, audio, PWA)
├── sw.js             # Service worker per offline completo
├── manifest.json     # Manifest PWA
├── icon.svg          # Icona PWA (512×512)
├── icon-192.png      # Icona PWA 192×192 (richiesta da Chrome per l'installazione)
├── icon-512.png      # Icona PWA 512×512
├── icon-512-maskable.png  # Icona 512×512 con margine di sicurezza per Android
├── apple-touch-icon.png   # Icona 180×180 per la schermata home di iPhone/iPad
├── robots.txt        # Regole per i crawler
├── sitemap.xml       # Sitemap XML del sito pubblicato
├── banner.svg        # Banner professionale (1280×400)
├── netlify.toml      # Configurazione deploy automatico su Netlify
├── LICENSE           # Licenza MIT
├── README.md         # Questo file
├── .gitignore        # File ignorati da git
├── package.json
├── package-lock.json
├── screenshot-gameplay.js
└── itch/
    ├── itch-cover.png            # Copertina per itch.io (PNG, 850×510)
    ├── itch-icon.png             # Icona per itch.io (PNG, 512×512)
    ├── itch-screenshot.png      # Screenshot di una sessione di gioco (PNG, 1280×720)
    ├── itch.toml                # Configurazione butler CLI per itch.io
    └── itch_description.md       # Descrizione da incollare sulla pagina itch.io
```
