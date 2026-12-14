# 📚 Biblioteca API

**Autore:** Christian Pironti

API RESTful per gestire il catalogo dei libri della biblioteca scolastica. Ogni libro è una risorsa che si può **creare, leggere, aggiornare ed eliminare** (CRUD). I dati sono tenuti in memoria in un array JavaScript, quindi si azzerano a ogni riavvio del server.

Progetto realizzato per l'esercitazione di laboratorio TPS "RESTful API con Node.js/Express".

## Prova subito online

**Demo:** https://<utente>.github.io/biblioteca-api/

Basta cliccare il link, senza installare nulla. La pagina permette di cercare, aggiungere, modificare ed eliminare libri e mostra, per ogni operazione, la richiesta HTTP e la risposta con il codice di stato (200, 201, 204, 400, 404). I pulsanti "Prova un errore" mostrano i casi 404 e 400.

> **Come funziona la demo.** GitHub Pages ospita solo pagine statiche e non può eseguire un server Node.js, quindi la demo gira interamente nel browser: la pagina applica le stesse regole di validazione e gli stessi codici di stato di `server.js`, ma i dati restano nella pagina e si azzerano ricaricandola. Il server Express vero, richiesto dalla consegna, si avvia in locale come spiegato in "Installazione e avvio". La demo è pubblicata con GitHub Pages dalla cartella `docs/`.

## Tecnologie usate

- [Node.js](https://nodejs.org/)
- [Express](https://expressjs.com/)
- Formato dati: JSON

## Installazione e avvio

```bash
git clone https://github.com/<utente>/biblioteca-api.git
cd biblioteca-api
npm install
node server.js
```

Il server resta in ascolto su **http://localhost:3000**. In alternativa a `node server.js` si può usare `npm start`.

## Il modello dati

```json
{
  "id": 1,
  "titolo": "Il nome della rosa",
  "autore": "Umberto Eco",
  "anno": 1980,
  "disponibile": true
}
```

| Campo | Regola |
|-------|--------|
| `id` | assegnato dal server, non modificabile |
| `titolo`, `autore` | stringhe non vuote |
| `anno` | intero tra 1000 e l'anno corrente |
| `disponibile` | booleano, opzionale (default `true`) |

## Endpoint

| Metodo | Endpoint | Descrizione | Codici di stato previsti |
|--------|-------------|--------------------------------|--------------------------|
| GET | /libri | Elenco di tutti i libri | 200 |
| GET | /libri/:id | Dettaglio di un libro | 200, 404 |
| POST | /libri | Crea un nuovo libro | 201, 400 |
| PUT | /libri/:id | Sostituisce un libro esistente | 200, 400, 404 |
| PATCH | /libri/:id | Aggiorna parzialmente un libro | 200, 400, 404 |
| DELETE | /libri/:id | Elimina un libro | 204, 404 |

Le risposte di errore sono sempre in JSON:

- `404` → `{ "errore": "Libro non trovato" }`
- `400` → `{ "errore": "Dati non validi", "dettagli": ["..."] }`

## Esempi di richiesta/risposta

### Esempio 1 - `GET /libri/1`

```bash
curl -i http://localhost:3000/libri/1
```

Risposta `200 OK`:

```json
{
  "id": 1,
  "titolo": "Il nome della rosa",
  "autore": "Umberto Eco",
  "anno": 1980,
  "disponibile": true
}
```

Se l'id non esiste (`curl -i http://localhost:3000/libri/999`) la risposta è `404 Not Found`:

```json
{ "errore": "Libro non trovato" }
```

### Esempio 2 - `POST /libri`

```bash
curl -i -X POST http://localhost:3000/libri \
  -H "Content-Type: application/json" \
  -d '{"titolo":"I promessi sposi","autore":"A. Manzoni","anno":1827,"disponibile":true}'
```

Risposta `201 Created` con header `Location: /libri/3`:

```json
{
  "id": 3,
  "titolo": "I promessi sposi",
  "autore": "A. Manzoni",
  "anno": 1827,
  "disponibile": true
}
```

Con un body non valido (`-d '{"titolo":""}'`) la risposta è `400 Bad Request`:

```json
{
  "errore": "Dati non validi",
  "dettagli": [
    "\"titolo\" deve essere una stringa non vuota",
    "\"autore\" deve essere una stringa non vuota",
    "\"anno\" deve essere un numero intero compreso tra 1000 e 2026"
  ]
}
```

### Altri comandi utili

```bash
# Elenco filtrato per autore (bonus)
curl "http://localhost:3000/libri?autore=eco"

# Sostituzione completa
curl -X PUT http://localhost:3000/libri/1 \
  -H "Content-Type: application/json" \
  -d '{"titolo":"Il nome della rosa","autore":"U. Eco","anno":1980,"disponibile":false}'

# Aggiornamento parziale
curl -X PATCH http://localhost:3000/libri/1 \
  -H "Content-Type: application/json" \
  -d '{"disponibile":true}'

# Eliminazione (204 senza body)
curl -i -X DELETE http://localhost:3000/libri/2
```

## Estensioni/bonus realizzati

- ✅ Filtro opzionale `GET /libri?autore=...` (ricerca parziale, senza distinzione tra maiuscole e minuscole)
- ✅ Header `Location: /libri/{id}` nella risposta della `POST`
- ✅ Funzione di validazione riutilizzabile `validaLibro(body, parziale)` per POST/PUT/PATCH
- ✅ Risposte JSON anche per route inesistenti (`404`) e JSON malformato nel body (`400`)
- ✅ Demo online cliccabile con GitHub Pages (cartella `docs/`)

## Documentazione e test

- [PROGETTAZIONE.md](PROGETTAZIONE.md): tabella degli endpoint, regole di validazione e risposte alle domande guida su REST
- [TEST.md](TEST.md): esiti dei test manuali, casi di errore compresi

## Struttura del progetto

```
biblioteca-api/
├── server.js          # server Express con tutti gli endpoint
├── docs/
│   └── index.html     # demo online (GitHub Pages)
├── package.json
├── PROGETTAZIONE.md
├── TEST.md
├── README.md
└── .gitignore         # esclude node_modules/
```
