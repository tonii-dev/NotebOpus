# NotebOpus

Il lettore di appunti per il formato **`.claudemd`**: importa i file, leggili come un libro, evidenzia, annota e ripassa con flashcard e quiz.

## Provarla subito

Apri **`NotebOpus.html`** con Chrome, Edge, Safari o Firefox (doppio clic). È l'app completa in un unico file e funziona anche offline. I dati restano salvati nel browser che usi.

## Pubblicarla come app installabile (PWA)

NotebOpus è una PWA: una volta online all'indirizzo HTTPS si installa come app su PC e telefono, funziona offline e apre i file `.claudemd`. Il file `NotebOpus-web.zip` contiene la versione pronta da pubblicare. Ci sono tre modi, tutti gratuiti:

- **Netlify** (il più semplice): accedi a [app.netlify.com/drop](https://app.netlify.com/drop) e trascina la cartella estratta dallo zip.
- **Cloudflare Pages**: crea un progetto Pages con caricamento diretto (*direct upload*) e carica lo zip.
- **GitHub Pages**: sposta `github-pages-deploy.yml` in `.github/workflows/deploy.yml`, metti il progetto in un repository e in *Settings → Pages → Source* scegli **GitHub Actions**. Da quel momento l'app si pubblica da sola a ogni modifica.

Una volta online:

| Dispositivo | Come si installa | Cosa ottieni |
|---|---|---|
| Windows, macOS, Linux (Chrome o Edge) | Pulsante **Installa app** nella libreria, o l'icona nella barra degli indirizzi | App con la sua finestra; **doppio clic su un `.claudemd`** lo apre in NotebOpus (dopo il primo uso, Windows chiede di consentirlo) |
| Android (Chrome) | Pulsante **Installa app** | Icona nella Home; da Download o dal browser, **Condividi → NotebOpus** importa il file |
| iPhone e iPad (Safari) | Pulsante **Installa app** → istruzioni: Condividi → *Aggiungi alla schermata Home* | Icona nella Home; i file si importano con il pulsante **Importa** |

Quando pubblichi una versione nuova, l'app mostra "Nuova versione disponibile" con il pulsante **Aggiorna**.

> I dati restano sul dispositivo. Al primo import l'app chiede al browser di non cancellarli mai, ma ogni dispositivo ha i suoi notebook. Per passarli da uno all'altro usa **Esporta backup** e **Importa** dal menu impostazioni.

## Esportare in PDF

Nel lettore premi l'icona **Esporta in PDF**, oppure scegli *Esporta in PDF* dal menu del documento nel notebook. L'app impagina il libro in A4, con copertina, indice con i numeri di pagina, titolo del capitolo in testa a ogni pagina, numeri di pagina, glossario dei termini e, se attive, le soluzioni in fondo. Con gli interruttori scegli se stampare quiz, flashcard e risposte. Poi **Salva PDF** apre la finestra di stampa del browser: come destinazione scegli *Salva come PDF*. Le tue evidenziazioni e note non vengono incluse.

## Sviluppo

Serve Node.js 20 o successivo.

```bash
npm install
npm run dev            # server di sviluppo su http://localhost:5173
npm run build          # PWA in dist/
npm run preview        # prova la build su http://localhost:4173 (installabile anche da qui)
npm run build:single   # app in un unico file HTML in dist-single/ (senza funzioni PWA)
```

## Struttura

```
src/
  lib/format.js           ← elenco ufficiale dei blocchi del formato .claudemd
  lib/parser.js           ← front-matter, divisione in pagine, validazione, estrazione di flashcard e quiz
  lib/remarkClaudemd.js   ← trasforma le direttive in componenti
  lib/highlights.js       ← evidenziazioni ancorate al testo (CSS Custom Highlight API)
  components/ClaudeMD.jsx ← renderer di una pagina
  components/blocks/      ← callout, quiz, flashcard, schede, colonne, diagrammi…
  views/                  ← Libreria, Notebook, Lettore, Editor, Ripasso, Esporta PDF
  print/                  ← stile e impaginazione del PDF (Paged.js)
  sample/esempio.claudemd ← libro di esempio con tutte le funzionalità
  sw.js                   ← service worker: offline e condivisione dal telefono
  lib/pwa.js              ← installazione, aggiornamenti, file aperti dal sistema
public/                   ← icone dell'app
```

## Scorciatoie da tastiera nel lettore

| Tasto | Azione |
|---|---|
| ← → | pagina precedente o successiva |
| Ctrl/⌘ + K | cerca in tutti gli appunti |
| B | aggiunge o toglie un segnalibro |
| H | apre il pannello delle evidenziazioni |
| T | mostra o nasconde l'indice |
| F | modalità concentrazione |
