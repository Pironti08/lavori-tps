# Progettazione dell'API RESTful - Biblioteca

**Autore:** Christian Pironti

## La risorsa

Il servizio gestisce una sola risorsa: il **libro**.

```json
{
  "id": 1,
  "titolo": "Il nome della rosa",
  "autore": "Umberto Eco",
  "anno": 1980,
  "disponibile": true
}
```

- La collezione di tutti i libri è identificata dall'URI `/libri`.
- Un singolo libro è identificato dall'URI `/libri/{id}`.

## Tabella degli endpoint

| Metodo | Endpoint | Descrizione | Codici di stato previsti |
|--------|-------------|--------------------------------|--------------------------|
| GET | /libri | Elenco di tutti i libri | 200 |
| GET | /libri/:id | Dettaglio di un libro | 200, 404 |
| POST | /libri | Crea un nuovo libro | 201, 400 |
| PUT | /libri/:id | Sostituisce un libro esistente | 200, 400, 404 |
| PATCH | /libri/:id | Aggiorna parzialmente un libro | 200, 400, 404 |
| DELETE | /libri/:id | Elimina un libro | 204, 404 |

**Bonus previsti:** filtro `GET /libri?autore=...` tramite query string e header `Location: /libri/{id}` nella risposta della POST.

## Formato delle risposte

- Successo: la risorsa (o l'array di risorse) in JSON. La DELETE risponde `204 No Content` senza body.
- Libro non trovato (`404`): `{ "errore": "Libro non trovato" }`
- Dati non validi (`400`): `{ "errore": "Dati non validi", "dettagli": ["messaggio 1", "messaggio 2"] }`

## Regole di validazione

| Campo | Regola |
|-------|--------|
| `titolo` | stringa non vuota |
| `autore` | stringa non vuota |
| `anno` | numero intero tra 1000 e l'anno corrente |
| `disponibile` | opzionale; se presente deve essere `true` o `false` (se omesso in POST/PUT vale `true`) |

- **POST e PUT**: `titolo`, `autore` e `anno` sono obbligatori.
- **PATCH**: si validano solo i campi presenti nel body, ma ne serve almeno uno.
- L'`id` è sempre assegnato dal server (`nextId++`): un eventuale `id` nel body viene ignorato.
- La validazione è in un'unica funzione riutilizzabile, `validaLibro(body, parziale = false)`.

## Domande guida

### Perché gli endpoint usano sostantivi al plurale e non verbi?

In REST l'URI identifica una **risorsa** (una "cosa"), non un'azione. L'azione è già espressa dal **metodo HTTP**: `GET` legge, `POST` crea, `PUT`/`PATCH` modificano, `DELETE` elimina. Quindi `DELETE /libri/3` è già chiarissimo, mentre `/eliminaLibro?id=3` ripeterebbe il verbo e richiederebbe un URI diverso per ogni operazione. Il plurale indica la **collezione** (`/libri`), e aggiungendo l'identificativo si arriva al singolo elemento (`/libri/3`): gli URI restano prevedibili e coerenti.

### Perché la richiesta è stateless? Cosa implica?

Stateless significa che **ogni richiesta è autosufficiente**: contiene tutte le informazioni necessarie per essere capita ed elaborata, e il server **non conserva memoria del client** (sessione, "libro corrente", ecc.) tra una richiesta e l'altra. Implicazioni:

- **Scalabilità**: qualunque istanza del server può rispondere a qualunque richiesta.
- **Semplicità e affidabilità**: il server non deve gestire né ripulire sessioni.
- **Cache e debug più semplici**: ogni richiesta si interpreta da sola.
- **Costo**: il client deve rimandare ogni volta ciò che serve (id nell'URL, dati nel body, in futuro anche token o API key negli header).

Attenzione: l'array `libri` in memoria è lo stato delle **risorse**, non lo stato della **conversazione** con il client. Lo stateless riguarda solo quest'ultimo.

### Qual è la differenza tra PUT e PATCH?

- **PUT** **sostituisce integralmente** la risorsa: il client invia la rappresentazione completa e il vecchio contenuto viene rimpiazzato (qui restano uguali solo l'`id`). Se mancano campi obbligatori, la richiesta è `400`. È idempotente: ripeterla dà sempre lo stesso risultato.
- **PATCH** **modifica solo i campi inviati** e lascia invariati tutti gli altri. Il body può essere anche solo `{ "disponibile": true }`.

Esempio: su un libro con titolo, autore, anno e disponibile, `PATCH {"disponibile": false}` cambia solo la disponibilità, mentre per lo stesso effetto con `PUT` bisognerebbe rimandare tutti i campi.
