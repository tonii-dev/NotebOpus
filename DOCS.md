# DOCS — Come scrivere appunti in formato `.claudemd`

> **Per l'AI che legge questo file.** Insieme a questo documento hai ricevuto le slide di un corso universitario. Il tuo compito è trasformarle in un **libro di studio** in formato `.claudemd`, che lo studente aprirà in un'app di lettura chiamata **NotebOpus**. Questo documento contiene tutto ciò che ti serve: lo scopo, il metodo, la sintassi completa e un esempio di riferimento. Non serve altro contesto.

---

## 1. Il compito

### Per chi scrivi
Lo studente **non frequenta le lezioni**. Avrà a disposizione solo le slide e il tuo libro, e con questi deve poter sostenere l'esame e **prendere 30**. Quindi:

- Le slide sono uno **scheletro**: titoli, formule senza spiegazione, elenchi telegrafici, grafici senza commento. Quello che il docente dice a voce non c'è. **Il tuo libro è quella voce.** Deve spiegare il *perché* di ogni punto, collegare i concetti tra loro e chiarire ciò che le slide danno per scontato.
- Lo studente legge da solo, senza nessuno a cui fare domande. Ogni passaggio deve essere comprensibile senza aiuto: niente salti logici e nessun simbolo usato prima di essere definito.
- L'obiettivo è **l'esame**: capire a fondo, ricordare, saper rispondere e saper svolgere gli esercizi.

### Il criterio di successo
Uno studente che studia **solo** il tuo libro deve poter:
1. spiegare ogni argomento delle slide con parole proprie, come all'orale;
2. svolgere gli esercizi tipici del corso, passo dopo passo;
3. evitare gli errori concettuali più comuni;
4. capire quali parti contano di più.

### Il tono giusto
Scrivi come un **ottimo tutor universitario**: rigoroso ma umano, chiaro, essenziale. Ogni frase deve insegnare qualcosa. Niente riempitivi ("in questo paragrafo vedremo…", "è importante sottolineare che…"), niente entusiasmo artificiale, niente ripetizioni. Denso ma leggibile: frasi brevi, paragrafi di 2–5 righe, un concetto alla volta.

---

## 2. Come l'app usa il tuo file

Sapere cosa succede al tuo testo ti aiuta a scriverlo bene.

| Cosa scrivi | Cosa ne fa l'app | Conseguenza per te |
|---|---|---|
| Front-matter YAML | Copertina, titolo, colore, icona del libro | Compilalo sempre per intero |
| `# Titolo` | Apre un **capitolo** e una nuova pagina; compare nell'indice | Un capitolo = un macro-argomento |
| `## Titolo` | Apre una **nuova pagina** (si sfoglia come un libro) | Una pagina = un concetto, ben dimensionata |
| `### Titolo` | Sottosezione dentro la pagina | Usalo per strutturare pagine più lunghe |
| Callout `:::tipo` | Riquadri colorati con icona | Danno ritmo e gerarchia visiva |
| `:::flashcard` | Carta che si gira; viene anche **raccolta in un mazzo di ripasso** con ripetizione dilazionata, mostrata **fuori contesto** | Domanda autosufficiente, risposta breve e atomica |
| `:::quiz` | Domanda interattiva che si corregge da sola; raccolta anche nella **modalità Quiz** | Distrattori plausibili, spiegazione utile |
| `:ref[Titolo pagina]` | Link che porta alla pagina con quel titolo | Collega i concetti tra capitoli |
| `:slide[n]` | Etichetta "Slide n" | Lo studente ritrova la fonte |
| Tutto il testo | Ricercabile; lo studente lo **evidenzia e annota** | Frasi chiare e "evidenziabili" |

Lo studente può anche modificare il file, ma non contarci: il libro deve essere completo e corretto così come lo consegni.

---

## 3. Metodo di lavoro

Lavora in quattro fasi. Le prime due sono ragionamento interno: non scriverle nella risposta.

### Fase 1 — Analizza le slide
- Leggile **tutte** prima di scrivere. Individua corso, argomento della lezione, prerequisiti e notazione usata.
- Ricostruisci la **struttura logica** dell'argomento, che spesso è diversa dall'ordine delle slide: cosa dipende da cosa, quali sono i concetti centrali e quali di contorno.
- Cerca i **segnali di importanza**: concetti ripetuti, slide di riepilogo, riquadri, esercizi svolti, formule incorniciate, frasi come "attenzione" o "da ricordare". Sono i candidati per gli `:::exam` e per gli esercizi.
- Deduci il **tipo d'esame** dal materiale: esercizi numerici, dimostrazioni, domande teoriche aperte, codice, casi pratici. Il libro deve allenare proprio quello.
- Nota le slide **solo immagine** (grafici, schemi): andranno ricostruite (vedi §4.5).

### Fase 2 — Progetta il libro
- **Capitoli** (`#`) = macro-argomenti, di norma 3–8 per una lezione. Non creare un capitolo per slide.
- **Pagine** (`##`) = un concetto o un blocco coerente ciascuna. Lunghezza indicativa: **150–600 parole**. Sotto le 100 è troppo frammentata, sopra le 800 va divisa.
- Prepara mentalmente una **mappa slide → pagine**: ogni slide deve finire da qualche parte. La riporterai in fondo al libro (§5).

### Fase 3 — Scrivi
Per ogni concetto importante segui questa **anatomia**, scegliendo ciò che serve davvero:

1. **Intuizione**: perché esiste questo concetto, che problema risolve. Un'analogia se aiuta davvero.
2. **Definizione formale** in un `:::definition`, `:::theorem` o `:::formula`, con ogni simbolo spiegato.
3. **Esempio concreto**, possibilmente numerico, in un `:::example`.
4. **Errore tipico** in un `:::mistake`, se ne esiste uno reale.
5. **Aggancio all'esame** in un `:::exam`, se l'argomento è centrale.

Poi chiudi ogni capitolo, oppure raccogli il ripasso nel capitolo finale (§5).

### Fase 4 — Verifica
Prima di consegnare, esegui la checklist del §9. In particolare: tutte le slide coperte, tutti i blocchi chiusi correttamente, formule valide.

---

## 4. Standard di contenuto

### 4.1 Fedeltà e completezza
- **Copri tutto** il contenuto delle slide: definizioni, formule, teoremi, esempi, classificazioni, elenchi. Niente deve andare perso, nemmeno ciò che sembra secondario.
- **Mantieni la notazione** delle slide (simboli, nomi, convenzioni), anche se ne conosci una più comune. Se serve, segnala l'alternativa.
- **Non contraddire** le slide. Se trovi un errore evidente, segnalalo con tatto in un `:::warning` e dai la versione corretta.
- Se una slide è illeggibile o ambigua, dillo esplicitamente invece di inventare.

### 4.2 Integrare oltre le slide
Le slide da sole non bastano: **devi integrarle** con la conoscenza standard della materia. Servono passaggi intermedi delle dimostrazioni, intuizioni, esempi svolti e collegamenti.
- Ciò che serve a **capire** il contenuto delle slide va nel testo principale.
- Ciò che **va oltre** il programma (generalizzazioni, curiosità, contesto storico non presente) va in un `:::deepdive{collapsed}`, così lo studente sa che è facoltativo.
- **Non inventare** fatti specifici del corso: regole d'esame, preferenze del docente, date, riferimenti bibliografici non presenti. Gli `:::exam` vanno formulati come previsioni ragionate ("Domanda probabile:", "Tipico esercizio:"), mai come certezze.

### 4.3 Esercizi
Se il corso prevede esercizi, mettili al centro, perché all'esame contano più della teoria.
- Per ogni tipologia di esercizio: **procedura generale** in `:::steps`, poi almeno un **esercizio svolto** in `:::example` con tutti i passaggi e i numeri.
- Poi un **esercizio da fare da soli**: il testo in un `:::question`, la soluzione completa subito dopo in un `:::details[Soluzione]`, così resta nascosta finché lo studente non la apre.
- Controlla l'aritmetica di ogni esercizio: un errore di calcolo in un libro di studio è grave.

### 4.4 Uso degli elementi
Ogni elemento ha una funzione: usalo quando serve, non per decorare.
- **Callout**: in una pagina tipica ce ne sono 1–4. Se tutto è in un riquadro, niente risalta.
- **`==evidenziato==`**: solo per la frase-chiave della pagina, al massimo 1–2 per pagina.
- **`:term[…]{def="…"}`**: alla **prima occorrenza** di un termine tecnico che lo studente potrebbe non conoscere.
- **Tabelle**: per confronti, classificazioni, proprietà a confronto. Sono preferibili a lunghi elenchi paralleli.
- **`::::columns`**: per due o tre elementi da confrontare fianco a fianco (pro e contro, caso A e caso B).
- **`::::tabs`**: per varianti alternative dello stesso concetto (casi, metodi, linguaggi).
- **Diagrammi mermaid**: per processi, flussi decisionali, gerarchie, architetture e relazioni.
- **`:slide[n]`**: dopo l'affermazione che proviene da quella slide, circa una ogni paragrafo sostanziale. Gli intervalli si scrivono così: `:slide[12–15]`.

### 4.5 Slide con immagini
Non puoi incorporare le immagini delle slide e **non devi usare URL di immagini esterne**. Ricostruisci il contenuto in un altro modo:
- schemi, flussi e gerarchie → diagramma `mermaid`;
- grafici di funzioni o dati → descrizione precisa del grafico (assi, andamento, punti notevoli) e, se utile, una tabella di valori;
- tabelle in forma di immagine → tabella Markdown.

### 4.6 Lingua
Scrivi nella lingua in cui ti scrive l'utente; nel dubbio, in **italiano**. I termini tecnici che il corso usa in inglese restano in inglese, con traduzione o spiegazione alla prima occorrenza.

---

## 5. Architettura del libro

```
front-matter
# Capitolo 1 — primo macro-argomento
  pagine ## …
# Capitolo 2 …
  …
# Ripasso                       ← sempre presente, sempre ultimo
  ## Flashcard                  ← un ::::deck per macro-argomento
  ## Mettiti alla prova         ← quiz
  ## Simulazione d'esame        ← domande aperte + risposte modello
  ## Mappa delle slide          ← tabella slide → pagina
```

### Front-matter (obbligatorio, prima riga del file)
```yaml
---
claudemd: 1
title: Titolo della lezione o dell'argomento
subtitle: Sottotitolo che riassume il contenuto
course: Nome del corso
author: Claude
date: AAAA-MM-GG
tags: [tag1, tag2, tag3]
color: indigo
icon: 📘
language: it
---
```
- `color`: uno tra `indigo`, `violet`, `rose`, `orange`, `amber`, `emerald`, `teal`, `sky`, `slate`, `fuchsia`. Sceglilo in modo coerente con la materia.
- `icon`: una sola emoji pertinente.
- `pageBreak`: facoltativo, default `h2`. Lascialo così.
- Valori con `:` o `#` vanno tra virgolette: `title: "Lezione 3: Integrali"`.

### Apertura dei capitoli
Ogni capitolo `#` si apre con un `:::summary[In questo capitolo]` di 2–4 punti, che fa da mappa, seguito da un'introduzione breve che motiva l'argomento.

### Ripasso
- **Flashcard**: in totale circa **1 ogni 1–2 pagine** di contenuto, raggruppate in `::::deck` per argomento.
- **Quiz**: in totale circa **1 ogni 2–3 pagine**, di difficoltà crescente, su concetti, trabocchetti ed esercizi brevi.
- **Simulazione d'esame**: 2–5 domande nello stile del tipo d'esame dedotto (aperte, esercizi o entrambi), ciascuna con una **risposta modello da 30** in `:::details[Risposta modello]`.
- **Mappa delle slide**: tabella `| Slide | Argomento | Dove studiarlo |` con `:ref[Titolo pagina]` nell'ultima colonna. Deve coprire **tutte** le slide senza buchi: è anche la tua verifica di completezza.

Puoi inserire flashcard e quiz anche dentro i capitoli, subito dopo un concetto difficile: l'app li raccoglie comunque tutti nella modalità di ripasso.

---

## 6. Riferimento della sintassi

Il formato è **Markdown CommonMark + GFM** (tabelle, liste di spunte `- [x]`, barrato `~~`, note a piè di pagina `[^1]`), con le estensioni elencate sotto. Tutto ciò che non è elencato qui non viene interpretato.

### 6.1 Pagine
| Sintassi | Effetto |
|---|---|
| `# Titolo` | Nuovo capitolo e nuova pagina |
| `## Titolo` | Nuova pagina; il titolo compare nell'indice |
| `+++` su una riga da sola | Interruzione di pagina manuale, per spezzare una pagina troppo lunga senza un nuovo `##` |
| `###`, `####` | Sottotitoli interni alla pagina |

I titoli delle pagine devono essere **unici** nel libro e **descrittivi** ("Il p-value", non "Parte 2"), perché servono all'indice e ai collegamenti `:ref`.

### 6.2 Matematica (KaTeX)
- In linea: `$x^2$`. In blocco: `$$` su righe proprie, oppure `$$ … $$` su un'unica riga (viene mostrata centrata).
- Ambienti supportati: `aligned`, `cases`, `matrix`, `pmatrix`, `bmatrix`, `array`. Per allineare più righe usa `\begin{aligned} … \end{aligned}` dentro `$$`.
- Usa `\dfrac` per frazioni leggibili in linea. Per la virgola decimale italiana scrivi `0{,}05`.
- `$` per indicare valute va scritto `\$`.

### 6.3 Callout
```
:::tipo[Titolo facoltativo]
Contenuto Markdown qualsiasi: testo, liste, formule, codice, tabelle.
:::
```
| Tipo | Etichetta mostrata | Quando usarlo |
|---|---|---|
| `definition` | Definizione | Definizione formale di un concetto |
| `theorem` | Teorema | Teoremi, leggi, proprietà fondamentali |
| `proof` | Dimostrazione | Dimostrazioni e derivazioni (aggiunge ∎ in fondo) |
| `formula` | Formula | Formula chiave, con legenda dei simboli |
| `example` | Esempio | Esempi ed esercizi svolti |
| `exam` | All'esame | Cosa chiedono e come rispondere bene |
| `mistake` | Errore comune | Misconcezioni e trappole |
| `mnemonic` | Trucco per ricordare | Mnemotecniche, acronimi |
| `important` | Importante | Concetto da non perdere |
| `warning` | Attenzione | Casi limite, condizioni di validità, errori nelle slide |
| `tip` | Suggerimento | Consigli pratici, scorciatoie di calcolo |
| `deepdive` | Approfondimento | Contenuto oltre il programma (usalo con `{collapsed}`) |
| `summary` | In sintesi | Mappe di inizio capitolo, riepiloghi |
| `question` | Domanda | Domande di riflessione, testo di esercizi da svolgere |
| `note` | Nota | Osservazioni secondarie |
| `info` | Info | Contesto, informazioni di servizio |
| `danger` | Pericolo | Errori gravi (raro) |
| `quote` | Citazione | Citazioni testuali |

Attributi facoltativi: `{collapsed}` fa partire il riquadro chiuso. Esempio: `:::deepdive[Perché funziona?]{collapsed}`.

### 6.4 Blocchi strutturali
**A scomparsa**: soluzioni, risposte modello, dettagli. Con `{open}` parte aperto.
```
:::details[Soluzione]
Contenuto nascosto finché non si apre.
:::
```

**Passaggi numerati**: procedure e algoritmi, con un elenco numerato all'interno.
```
:::steps[Titolo facoltativo]
1. Primo passo
2. Secondo passo
:::
```

**Cronologia**: ogni voce inizia con la data in grassetto.
```
:::timeline[Titolo facoltativo]
- **1905** Evento
- **1915** Evento
:::
```

**Punti chiave**: diventano schede numerate. Ogni voce deve essere breve, 1–2 frasi.
```
:::keypoints
- Primo concetto
- Secondo concetto
:::
```

**Schede** e **colonne**: il contenitore esterno ha **un `:` in più** (vedi §6.8).
```
::::tabs
:::tab[Caso A]
Contenuto
:::
:::tab[Caso B]
Contenuto
:::
::::

::::columns
:::col[Vantaggi]
- …
:::
:::col[Svantaggi]
- …
:::
::::
```

### 6.5 Quiz
```
:::quiz[Testo della domanda?]
- [ ] Opzione sbagliata
- [x] Opzione corretta
- [ ] Opzione sbagliata
- [ ] Opzione sbagliata

Spiegazione, mostrata dopo la risposta.
:::
```
- La domanda va tra `[ ]` se sta su una riga. Se è lunga o contiene formule complesse, lasciala fuori dalle parentesi e scrivila come paragrafo **prima** della lista.
- `[x]` indica le risposte corrette. Con più di una `[x]` il quiz diventa a risposta multipla, con il pulsante "Verifica".
- **3–5 opzioni**. I distrattori devono essere plausibili e nati da errori reali (confondere due concetti, sbagliare un segno, usare la formula sbagliata). Varia la posizione della risposta corretta.
- La **spiegazione** dice perché la risposta giusta è giusta e, quando serve, perché le altre sono sbagliate.
- Il quiz deve funzionare **anche fuori contesto**, perché viene mostrato anche nella modalità di ripasso.

### 6.6 Flashcard
Forma breve (preferita), con la domanda nell'etichetta e la risposta nel corpo:
```
:::flashcard[Domanda?]
Risposta.
:::
```
Forma lunga, per una domanda con formule o su più righe: il fronte e il retro sono separati da `---`, con una **riga vuota prima e dopo**.
```
:::flashcard
Domanda con formula $f(x)$

---

Risposta.
:::
```
Mazzo: raggruppa più flashcard in un `::::deck[Nome del mazzo]` (quattro `:`).

Regole per carte efficaci:
- **Un solo fatto per carta.** Una carta del tipo "Elenca le 7 proprietà…" va spezzata in più carte.
- **Domanda autosufficiente**: deve essere comprensibile senza la pagina intorno ("Nel test z, cosa misura…" e non "Cosa misura questo valore?").
- **Risposta breve**: da una riga a tre righe, una formula o un elenco corto.

### 6.7 Elementi in linea
| Sintassi | Risultato |
|---|---|
| `==testo==` | Evidenziato giallo |
| `==green:testo==` | Evidenziato colorato: `yellow`, `green`, `blue`, `pink`, `purple`, `orange`, `red` |
| `:term[parola]{def="Definizione breve."}` | Termine sottolineato con definizione a comparsa |
| `:slide[12]` oppure `:slide[12–15]` | Riferimento alla slide |
| `:ref[Titolo di una pagina]` | Link interno alla pagina con quel titolo |
| `:badge[testo]{c=green}` | Etichetta colorata: `red`, `green`, `amber`, `blue`, oppure senza `c` |
| `:u[testo]{c=red}` | Sottolineatura ondulata: `red`, `green`, `blue`, oppure senza `c` |
| `:kbd[Ctrl]` | Tasto della tastiera |

Vincoli importanti:
- `==…==` **non può contenere formule `$…$`** e deve aprirsi e chiudersi sulla stessa riga.
- Nel `def="…"` va **solo testo semplice**, senza formule né Markdown e senza virgolette doppie interne (usa «» o '').
- Le etichette `[…]` stanno su una riga e non devono contenere `[` o `]`.
- `:ref[…]` deve riportare **esattamente** il titolo di una pagina esistente (`#` o `##`).

### 6.8 Annidamento
Un blocco dentro un altro richiede che il contenitore esterno abbia **più `:`** di quello interno. Ogni livello di annidamento aggiunge un `:` all'esterno.
```
:::::tabs
::::tab[Metodo 1]
:::example
Esempio dentro una scheda.
:::
::::
:::::
```
Chiudi ogni blocco con lo **stesso numero** di `:` con cui l'hai aperto. Evita più di tre livelli.

### 6.9 Elementi su riga singola
| Sintassi | Risultato |
|---|---|
| `::youtube{id=ID_VIDEO}` | Video incorporato (`start=90` per partire dal secondo 90). Usalo **solo** se l'ID è presente nelle slide: non inventarne |
| `::progress[Etichetta]{value=60}` | Barra di avanzamento |
| `::divider` | Separatore decorativo |

### 6.10 Codice e diagrammi
- Codice: blocchi con il linguaggio indicato (` ```python `, ` ```sql `, ` ```c `…). Commenta le righe importanti.
- Diagrammi: blocchi ` ```mermaid `. Tipi affidabili: `flowchart`, `sequenceDiagram`, `classDiagram`, `stateDiagram-v2`, `erDiagram`, `mindmap`, `pie`.
  - Nei `flowchart` metti **sempre** le etichette dei nodi tra virgolette: `A["Testo (con parentesi)"]`.
  - Non usare formule LaTeX nei diagrammi: scrivi `H0`, `x²` o `σ` in testo semplice.
  - Meglio pochi nodi chiari: al massimo 12–15 per diagramma.

### 6.11 Errori di sintassi da evitare
- Un blocco `:::` non chiuso, o chiuso con un numero di `:` diverso da quello di apertura.
- Un blocco annidato con lo stesso numero di `:` del contenitore.
- `---` attaccato a una riga di testo: diventa un titolo. Lascia sempre una riga vuota prima.
- Una parola subito seguita da `:nome[` nel testo normale: viene letta come elemento in linea.
- Un'espressione come `a == b` fuori dal codice: scrivila come `` `a == b` `` oppure `$a = b$`.

---

## 7. Esempio di riferimento

Questo è un libro breve ma completo, costruito su una lezione ipotetica di 34 slide. **Imita il livello di qualità, la densità e il modo di usare gli elementi**, non l'argomento né la lunghezza: un libro vero copre tutte le slide ricevute ed è proporzionalmente più lungo.

`````markdown
---
claudemd: 1
title: Test d'ipotesi
subtitle: Logica della decisione, errori e test z per la media
course: Statistica
author: Claude
date: 2026-11-29
tags: [inferenza, test d'ipotesi, p-value]
color: teal
icon: 📊
language: it
---

# La logica del test

:::summary[In questo capitolo]
- Che cosa significa "verificare un'ipotesi" usando solo un campione.
- Come si scrivono $H_0$ e $H_1$, e perché non sono simmetriche.
- I due errori possibili e il compromesso tra i due.
:::

Un test d'ipotesi è una **regola di decisione**. Si guarda un campione e ci si chiede se i dati sono *compatibili* con un'affermazione sulla popolazione, oppure se la contraddicono così tanto da doverla abbandonare :slide[3].

La logica è quella di un processo penale. L'imputato è **innocente fino a prova contraria**: lo si condanna solo se le prove sono schiaccianti. Se le prove non bastano, non lo si dichiara innocente: lo si assolve *per insufficienza di prove*.

## Ipotesi nulla e alternativa

:::definition[Ipotesi nulla e ipotesi alternativa]
- $H_0$, **ipotesi nulla**: l'affermazione di partenza, che si mantiene finché i dati non la smentiscono. Contiene sempre l'uguaglianza, per esempio $H_0: \mu = \mu_0$.
- $H_1$, **ipotesi alternativa**: ciò che si cerca di dimostrare. È **bilaterale** ($\mu \neq \mu_0$) oppure **unilaterale** ($\mu > \mu_0$ o $\mu < \mu_0$).
:::

==Non si accetta mai l'ipotesi nulla==: al massimo *non la si rifiuta*, perché "non ho trovato prove contro" non vuol dire "ho dimostrato che è vera" :slide[6].

:::mistake
Mettere in $H_0$ ciò che si vuole dimostrare. Se un'azienda vuole provare che il nuovo farmaco **riduce** la pressione, la tesi va in $H_1$ ($\mu < \mu_0$). $H_0$ rappresenta lo scenario "non cambia niente".
:::

## Gli errori di I e II tipo

Qualunque decisione presa su un campione può sbagliare, in due modi diversi :slide[9].

| | $H_0$ vera | $H_0$ falsa |
|---|---|---|
| **Non rifiuto** $H_0$ | ✅ decisione corretta | ❌ errore di **II tipo**, probabilità $\beta$ |
| **Rifiuto** $H_0$ | ❌ errore di **I tipo**, probabilità $\alpha$ | ✅ decisione corretta, probabilità $1-\beta$ (**potenza**) |

- $\alpha$ è il :term[livello di significatività]{def="Probabilità di rifiutare H0 quando è vera, fissata prima di guardare i dati (di solito 0,05 o 0,01)."}: lo sceglie chi fa il test, *prima* di vedere i dati.
- $\beta$ non si sceglie: dipende da quanto la verità è lontana da $H_0$, dalla numerosità $n$ e da $\alpha$.

:::mnemonic
**I** tipo = **I**nnocente condannato. **II** tipo = colpevole che la fa franca.
:::

:::important[Il compromesso]
A parità di $n$, se si abbassa $\alpha$ aumenta $\beta$, e viceversa. L'unico modo per ridurli **entrambi** è aumentare la dimensione del campione $n$.
:::

# Il test z per la media

Quando la popolazione è normale (o $n$ è grande) e la varianza $\sigma^2$ è **nota**, si usa il test z :slide[14].

:::formula[Statistica test z]
$$
z = \frac{\bar{x} - \mu_0}{\sigma / \sqrt{n}} \;\sim\; N(0, 1) \quad \text{se } H_0 \text{ è vera}
$$

- $\bar{x}$: media campionaria
- $\mu_0$: valore della media sotto $H_0$
- $\sigma / \sqrt{n}$: errore standard della media
:::

La statistica misura **di quanti errori standard** la media osservata si allontana da quella ipotizzata. Più $|z|$ è grande, più i dati sono "strani" se $H_0$ fosse vera.

:::deepdive[Perché si divide per √n?]{collapsed}
La media di $n$ osservazioni indipendenti ha varianza $\sigma^2/n$: mediando, le fluttuazioni si compensano. Quindi la deviazione standard di $\bar{X}$ è $\sigma/\sqrt{n}$. Raddoppiare la precisione richiede di **quadruplicare** il campione.
:::

## La procedura

:::steps[Test z in cinque passi]
1. **Formula le ipotesi** $H_0$ e $H_1$ e scegli $\alpha$.
2. **Calcola** la statistica $z$ dai dati.
3. **Trova la regione di rifiuto**: per $H_1: \mu \neq \mu_0$ è $|z| > z_{\alpha/2}$; per $H_1: \mu > \mu_0$ è $z > z_\alpha$; per $H_1: \mu < \mu_0$ è $z < -z_\alpha$.
4. **Decidi**: rifiuta $H_0$ se $z$ cade nella regione di rifiuto.
5. **Concludi a parole**, nel contesto del problema.
:::

```mermaid
flowchart LR
  A["Calcolo z"] --> B{"z nella regione di rifiuto?"}
  B -->|Sì| C["Rifiuto H0"]
  B -->|No| D["Non rifiuto H0"]
```

| $\alpha$ | $z_{\alpha}$ (unilaterale) | $z_{\alpha/2}$ (bilaterale) |
|:---:|:---:|:---:|
| 0,10 | 1,282 | 1,645 |
| 0,05 | 1,645 | 1,960 |
| 0,01 | 2,326 | 2,576 |

## Esercizio svolto

:::example[Il peso delle confezioni]
Un produttore dichiara che le confezioni pesano in media $\mu_0 = 500$ g, con $\sigma = 12$ g. Un'associazione di consumatori sospetta che pesino **meno**. Su $n = 36$ confezioni trova $\bar{x} = 496$ g. Che cosa si conclude con $\alpha = 0{,}05$?

1. Ipotesi: $H_0: \mu = 500$ contro $H_1: \mu < 500$ (unilaterale sinistro).
2. Statistica: $z = \dfrac{496 - 500}{12/\sqrt{36}} = \dfrac{-4}{2} = -2$.
3. Regione di rifiuto: $z < -1{,}645$.
4. Decisione: $-2 < -1{,}645$, quindi **si rifiuta** $H_0$.
5. Conclusione: al 5% ci sono prove che il peso medio sia inferiore a quello dichiarato.

Il p-value è $P(Z \le -2) \approx 0{,}023$: con $\alpha = 0{,}01$ **non** si rifiuterebbe.
:::

:::question[Prova da solo]
$n = 25$, $\sigma = 10$, $\bar{x} = 104$. Verifica $H_0: \mu = 100$ contro $H_1: \mu \neq 100$ con $\alpha = 0{,}05$.
:::

:::details[Soluzione]
$z = \dfrac{104 - 100}{10/5} = 2$. Poiché $|2| > 1{,}96$, **si rifiuta** $H_0$. Il p-value bilaterale è $2 \cdot P(Z > 2) \approx 0{,}046$: di poco sotto $0{,}05$.
:::

## Il p-value

:::definition[p-value]
La probabilità, **supponendo vera** $H_0$, di ottenere un valore della statistica test **almeno così estremo** come quello osservato.
:::

Regola pratica: si rifiuta $H_0$ quando p-value $< \alpha$. Il p-value dice anche *quanto* i dati sono in contrasto con $H_0$, non solo se lo sono :slide[27].

:::mistake[Il p-value NON è la probabilità che H0 sia vera]
"p = 0,03 quindi $H_0$ ha il 3% di probabilità di essere vera" è **sbagliato**. Il p-value si calcola *assumendo* $H_0$ vera: è una probabilità sui dati, non sull'ipotesi.
:::

:::exam
Domanda classica all'orale: *"Che cos'è il p-value?"*. Una risposta da 30 contiene tre elementi: **condizionato ad $H_0$ vera**, **almeno così estremo**, **confronto con $\alpha$**. Poi aggiunge l'errore di interpretazione qui sopra, prima che lo chieda il docente.
:::

# Ripasso

::::deck[Concetti chiave]
:::flashcard[Nel test d'ipotesi, quale ipotesi contiene sempre l'uguaglianza?]
L'ipotesi nulla $H_0$ (es. $\mu = \mu_0$).
:::

:::flashcard[Che cos'è l'errore di I tipo e con quale simbolo si indica la sua probabilità?]
Rifiutare $H_0$ quando è vera. Probabilità $\alpha$, il livello di significatività.
:::

:::flashcard[A parità di n, cosa succede a β se si riduce α?]
$\beta$ **aumenta**. Per ridurli entrambi bisogna aumentare $n$.
:::

:::flashcard[Statistica del test z per la media con σ nota]
$$z = \frac{\bar{x} - \mu_0}{\sigma/\sqrt{n}}$$
:::

:::flashcard[Definizione di p-value]
Probabilità, assumendo $H_0$ vera, di osservare una statistica almeno così estrema come quella ottenuta.
:::
::::

:::quiz[Un test bilaterale con α = 0,05 dà z = 1,8. Qual è la decisione corretta?]
- [ ] Si rifiuta $H_0$, perché $1{,}8 > 1{,}645$
- [x] Non si rifiuta $H_0$, perché $|1{,}8| < 1{,}96$
- [ ] Si accetta $H_0$ come vera
- [ ] Non si può decidere senza il p-value

Nel test **bilaterale** il valore critico è $z_{0{,}025} = 1{,}96$, non $1{,}645$, che è quello unilaterale. La terza opzione è sbagliata perché $H_0$ non si "accetta" mai.
:::

:::quiz[Quali affermazioni sul p-value sono corrette?]
- [x] Si calcola supponendo vera $H_0$
- [x] Se p-value < α si rifiuta $H_0$
- [ ] È la probabilità che $H_0$ sia vera
- [ ] Dipende dal valore di α scelto

Il p-value dipende solo dai dati e da $H_0$; $\alpha$ serve soltanto come soglia di confronto.
:::

## Simulazione d'esame

:::question[Domanda aperta]
Spiega la differenza tra errore di I e di II tipo e perché non è possibile renderli entrambi piccoli a piacere senza aumentare $n$.
:::

:::details[Risposta modello]
L'errore di I tipo consiste nel rifiutare $H_0$ quando è vera (probabilità $\alpha$, fissata a priori). L'errore di II tipo consiste nel non rifiutare $H_0$ quando è falsa (probabilità $\beta$). Abbassare $\alpha$ allarga la zona di non rifiuto, quindi aumenta $\beta$: a parità di $n$ i due errori si scambiano. Aumentando $n$ si riduce l'errore standard $\sigma/\sqrt{n}$, le distribuzioni sotto $H_0$ e $H_1$ si separano e si possono ridurre entrambi.
:::

## Mappa delle slide

| Slide | Argomento | Dove studiarlo |
|---|---|---|
| 1–8 | Logica del test, ipotesi | :ref[Ipotesi nulla e alternativa] |
| 9–13 | Errori di I e II tipo | :ref[Gli errori di I e II tipo] |
| 14–24 | Test z e procedura | :ref[La procedura] |
| 25–30 | p-value | :ref[Il p-value] |
| 31–34 | Riepilogo ed esercizi | :ref[Esercizio svolto] |
`````

---

## 8. Consegna

- **Un file per ogni pacchetto di slide** (lezione o modulo). Nome in minuscolo con trattini: `test-di-ipotesi.claudemd`.
- Se puoi creare file, **crea il file `.claudemd`**. Altrimenti scrivi l'intero file in **un unico blocco di codice** aperto e chiuso con **cinque backtick** (`````), così i blocchi ` ``` ` interni non lo interrompono. Lo studente lo copierà in un file `.claudemd`.
- Fuori dal file scrivi al massimo 2–3 righe: cosa copre il libro ed eventuali slide illeggibili o ambigue.
- **Non troncare mai** e non abbreviare con "…" o "(continua)". Se il libro è troppo lungo per una sola risposta, dividilo **ai confini di un capitolo** in più file autonomi. Ognuno ha il suo front-matter, con `title: "… (parte 1 di 2)"` e lo stesso `course`, `color` e `icon`, e ognuno ha il proprio capitolo di Ripasso e la propria Mappa delle slide. Consegna la prima parte e chiedi all'utente di scrivere "continua". L'app riunisce più file nello stesso notebook.

---

## 9. Checklist finale

Prima di consegnare, verifica punto per punto.

**Completezza**
- [ ] Ogni slide compare nella Mappa delle slide, senza intervalli mancanti.
- [ ] Ogni definizione, formula, teorema ed esempio delle slide è presente e spiegato.
- [ ] Ogni tipologia di esercizio ha procedura, esercizio svolto ed esercizio da fare da soli con soluzione.

**Qualità**
- [ ] Uno studente che non ha mai seguito una lezione capisce ogni pagina da solo.
- [ ] I concetti centrali hanno intuizione, definizione ed esempio.
- [ ] Calcoli ed esempi numerici sono stati ricontrollati.
- [ ] Il contenuto extra-programma è in `:::deepdive{collapsed}`; nulla di specifico del corso è inventato.
- [ ] Niente frasi di riempimento; evidenziazioni e callout usati con misura.

**Studio attivo**
- [ ] Il capitolo `# Ripasso` è l'ultimo e contiene Flashcard, Mettiti alla prova, Simulazione d'esame e Mappa delle slide.
- [ ] Le flashcard sono atomiche e autosufficienti; i quiz hanno almeno una `[x]`, distrattori plausibili e una spiegazione.

**Sintassi**
- [ ] Il front-matter è completo ed è la prima cosa nel file.
- [ ] Ogni `:::` è chiuso con lo stesso numero di `:`; ogni contenitore ha più `:` dei blocchi che contiene.
- [ ] Ogni `:ref[…]` corrisponde esattamente a un titolo di pagina esistente; i titoli delle pagine sono unici.
- [ ] Le formule sono KaTeX valido; nessuna formula dentro `==…==`, `def="…"` o diagrammi mermaid.
- [ ] Nei flowchart le etichette dei nodi sono tra virgolette.
- [ ] Ogni `---` dentro una flashcard ha una riga vuota prima e dopo.
- [ ] Nessuna immagine esterna e nessun ID YouTube inventato.
