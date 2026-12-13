// Biblioteca API - 
const express = require('express');
const app = express();
const PORT = 3000;

// Middleware: interpreta il body delle richieste come JSON
app.use(express.json());

// ---------------------------------------------------------------
// Dati in memoria (array JavaScript)
// ---------------------------------------------------------------
let libri = [
  { id: 1, titolo: "Il nome della rosa", autore: "Umberto Eco",
    anno: 1980, disponibile: true },
  { id: 2, titolo: "Se questo è un uomo", autore: "Primo Levi",
    anno: 1947, disponibile: false }
];
let nextId = 3;

// ---------------------------------------------------------------
// Funzioni di utilità
// ---------------------------------------------------------------

/**
 * Valida il body di una richiesta POST / PUT / PATCH.
 *  - parziale = false (POST, PUT): titolo, autore e anno sono obbligatori
 *  - parziale = true  (PATCH): si validano solo i campi presenti nel body
 * Restituisce { errori, dati }: "errori" è un array di messaggi (vuoto se
 * tutto è valido), "dati" contiene solo i campi validati (id e campi
 * sconosciuti inviati dal client vengono ignorati).
 */
function validaLibro(body, parziale = false) {
  const errori = [];
  const dati = {};

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errori: ['Il body deve essere un oggetto JSON'], dati };
  }

  const annoCorrente = new Date().getFullYear();

  if (!parziale || 'titolo' in body) {
    if (typeof body.titolo !== 'string' || body.titolo.trim() === '') {
      errori.push('"titolo" deve essere una stringa non vuota');
    } else {
      dati.titolo = body.titolo.trim();
    }
  }

  if (!parziale || 'autore' in body) {
    if (typeof body.autore !== 'string' || body.autore.trim() === '') {
      errori.push('"autore" deve essere una stringa non vuota');
    } else {
      dati.autore = body.autore.trim();
    }
  }

  if (!parziale || 'anno' in body) {
    if (!Number.isInteger(body.anno) || body.anno < 1000 || body.anno > annoCorrente) {
      errori.push(`"anno" deve essere un numero intero compreso tra 1000 e ${annoCorrente}`);
    } else {
      dati.anno = body.anno;
    }
  }

  // "disponibile" è sempre opzionale, ma se presente deve essere un booleano
  if ('disponibile' in body) {
    if (typeof body.disponibile !== 'boolean') {
      errori.push('"disponibile" deve essere un booleano (true o false)');
    } else {
      dati.disponibile = body.disponibile;
    }
  }

  // PATCH senza nessun campo utile: non c'è nulla da aggiornare
  if (parziale && errori.length === 0 && Object.keys(dati).length === 0) {
    errori.push('Nessun campo da aggiornare: indicare almeno uno tra titolo, autore, anno, disponibile');
  }

  return { errori, dati };
}

/** Restituisce la posizione del libro nell'array, oppure -1 se non esiste. */
function trovaIndice(idParam) {
  const id = Number(idParam);
  if (!Number.isInteger(id)) return -1;
  return libri.findIndex((libro) => libro.id === id);
}

function rispostaNonValido(res, errori) {
  return res.status(400).json({ errore: 'Dati non validi', dettagli: errori });
}

function rispostaNonTrovato(res) {
  return res.status(404).json({ errore: 'Libro non trovato' });
}

// ---------------------------------------------------------------
// ENDPOINT
// ---------------------------------------------------------------

// 3.1 GET /libri - elenco di tutti i libri (bonus: filtro ?autore=...)
app.get('/libri', (req, res) => {
  const { autore } = req.query;
  if (typeof autore === 'string' && autore.trim() !== '') {
    const cercato = autore.trim().toLowerCase();
    const filtrati = libri.filter((libro) => libro.autore.toLowerCase().includes(cercato));
    return res.status(200).json(filtrati);
  }
  res.status(200).json(libri);
});

// 3.2 GET /libri/:id - dettaglio di un libro
app.get('/libri/:id', (req, res) => {
  const i = trovaIndice(req.params.id);
  if (i === -1) return rispostaNonTrovato(res);
  res.status(200).json(libri[i]);
});

// 3.3 POST /libri - crea un nuovo libro (l'id lo assegna il server)
app.post('/libri', (req, res) => {
  const { errori, dati } = validaLibro(req.body);
  if (errori.length > 0) return rispostaNonValido(res, errori);

  const nuovo = {
    id: nextId++,
    titolo: dati.titolo,
    autore: dati.autore,
    anno: dati.anno,
    disponibile: dati.disponibile ?? true
  };
  libri.push(nuovo);

  // Bonus: header Location con l'URL della risorsa appena creata
  res.status(201).location(`/libri/${nuovo.id}`).json(nuovo);
});

// 3.4 PUT /libri/:id - sostituisce integralmente il libro (stesso id)
app.put('/libri/:id', (req, res) => {
  const i = trovaIndice(req.params.id);
  if (i === -1) return rispostaNonTrovato(res);

  const { errori, dati } = validaLibro(req.body);
  if (errori.length > 0) return rispostaNonValido(res, errori);

  // La risorsa viene davvero rimpiazzata nell'array, mantenendo lo stesso id
  libri[i] = {
    id: libri[i].id,
    titolo: dati.titolo,
    autore: dati.autore,
    anno: dati.anno,
    disponibile: dati.disponibile ?? true
  };
  res.status(200).json(libri[i]);
});

// 3.5 PATCH /libri/:id - aggiorna solo i campi presenti nel body
app.patch('/libri/:id', (req, res) => {
  const i = trovaIndice(req.params.id);
  if (i === -1) return rispostaNonTrovato(res);

  const { errori, dati } = validaLibro(req.body, true);
  if (errori.length > 0) return rispostaNonValido(res, errori);

  libri[i] = { ...libri[i], ...dati };
  res.status(200).json(libri[i]);
});

// 3.6 DELETE /libri/:id - elimina un libro (204 senza body)
app.delete('/libri/:id', (req, res) => {
  const i = trovaIndice(req.params.id);
  if (i === -1) return rispostaNonTrovato(res);

  libri.splice(i, 1);
  res.status(204).end();
});

// ---------------------------------------------------------------
// Gestione di route inesistenti ed errori (sempre risposte JSON)
// ---------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ errore: 'Risorsa non trovata' });
});

app.use((err, req, res, next) => {
  // JSON malformato nel body della richiesta
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ errore: 'JSON non valido nel body della richiesta' });
  }
  console.error(err);
  res.status(500).json({ errore: 'Errore interno del server' });
});

app.listen(PORT, () => {
  console.log(`Server in ascolto su http://localhost:${PORT}`);
});
