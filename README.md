## Struttura del progetto

```
BloccoBlast/
├── index.html                # Pagina principale (solo markup)
├── styles.css                # Tutto il CSS (temi, skin, layout, animazioni)
├── app.js                    # Tutto il JavaScript (logica di gioco, audio, PWA)
├── sw.js                     # Service worker per offline completo
├── manifest.json             # Manifest PWA
├── icon.svg                  # Icona PWA (512×512)
├── og-image.svg              # Immagine Open Graph (1200×630)
├── netlify.toml              # Configurazione deploy automatico su Netlify
├── LICENSE                   # Licenza MIT
├── README.md                 # Questo file
├── .gitignore                # File ignorati da git
├── package.json
├── package-lock.json
├── screenshot-gameplay.js

itch/
├── itch-cover.png            # Copertina per itch.io (PNG, 1200×630)
├── itch-icon.png             # Icona per itch.io (PNG, 512×512)
├── itch-screenshot.png      # Screenshot di una sessione di gioco (PNG, 1280×720)
├── itch.toml                # Configurazione butler CLI per itch.io
└── itch_description.md       # Descrizione da incollare sulla pagina itch.io
```