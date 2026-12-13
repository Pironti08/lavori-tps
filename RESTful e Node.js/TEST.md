# TEST.md - Esiti dei test manuali

**Autore:** Christian Pironti

Test eseguiti con richieste HTTP reali sul server avviato con `node server.js` (porta 3000).
Il server parte ogni volta con i 2 libri iniziali (id 1 e 2) e i test sono eseguiti **in sequenza**: l'ordine conta, perché ogni richiesta modifica lo stato in memoria.

| # | Richiesta | Atteso | Ottenuto | Esito |
|---|-----------|--------|----------|-------|
| 1 | GET /libri | 200, array di 2 libri | 200, array di 2 libri | OK |
| 2 | GET /libri?autore=eco (bonus) | 200, array di 1 libro (Umberto Eco) | 200, array di 1 libro | OK |
| 3 | GET /libri/1 | 200, libro con id 1 | 200, {"id":1,"titolo":"Il nome della rosa","autore":"Umberto Eco","anno":1980,"disponibile":true} | OK |
| 4 | GET /libri/999 | 404, {"errore":"Libro non trovato"} | 404, {"errore":"Libro non trovato"} | OK |
| 5 | POST /libri `{"titolo":"I promessi sposi","autore":"A. Manzoni","anno":1827,"disponibile":true}` | 201, libro creato con id 3, Location: /libri/3 | 201, {"id":3,"titolo":"I promessi sposi","autore":"A. Manzoni","anno":1827,"disponibile":true}, Location: /libri/3 | OK |
| 6 | POST /libri `{"titolo":""}` | 400, messaggio esplicativo | 400, {"errore":"Dati non validi","dettagli":["\"titolo\" deve essere una stringa non vuota","\"autore\" deve essere una stringa non vuota","\"anno\" deve essere un numero intero compreso tra 1000 e 2026"]} | OK |
| 7 | POST /libri con anno 3000 (nel futuro) | 400, anno non plausibile | 400, {"errore":"Dati non validi","dettagli":["\"anno\" deve essere un numero intero compreso tra 1000 e 2026"]} | OK |
| 8 | POST /libri con JSON malformato `{"titolo": ` | 400, JSON non valido | 400, {"errore":"JSON non valido nel body della richiesta"} | OK |
| 9 | PUT /libri/1 `{"titolo":"Il nome della rosa","autore":"U. Eco","anno":1980,"disponibile":false}` | 200, libro 1 sostituito (autore "U. Eco", disponibile false) | 200, {"id":1,"titolo":"Il nome della rosa","autore":"U. Eco","anno":1980,"disponibile":false} | OK |
| 10 | PUT /libri/1 con anno non numerico `"abc"` | 400 | 400, {"errore":"Dati non validi","dettagli":["\"anno\" deve essere un numero intero compreso tra 1000 e 2026"]} | OK |
| 11 | PUT /libri/999 con body valido | 404 | 404, {"errore":"Libro non trovato"} | OK |
| 12 | PATCH /libri/1 `{"disponibile":true}` | 200, cambia solo "disponibile" (autore resta "U. Eco") | 200, {"id":1,"titolo":"Il nome della rosa","autore":"U. Eco","anno":1980,"disponibile":true} | OK |
| 13 | PATCH /libri/1 `{"anno":"x"}` | 400 | 400, {"errore":"Dati non validi","dettagli":["\"anno\" deve essere un numero intero compreso tra 1000 e 2026"]} | OK |
| 14 | PATCH /libri/1 `{}` (nessun campo) | 400 | 400, {"errore":"Dati non validi","dettagli":["Nessun campo da aggiornare: indicare almeno uno tra titolo, autore, anno, disponibile"]} | OK |
| 15 | PATCH /libri/999 `{"disponibile":true}` | 404 | 404, {"errore":"Libro non trovato"} | OK |
| 16 | DELETE /libri/2 | 204, nessun body | 204, nessun body | OK |
| 17 | DELETE /libri/2 (già eliminato) | 404 | 404, {"errore":"Libro non trovato"} | OK |
| 18 | GET /libri/2 (dopo la DELETE) | 404 | 404, {"errore":"Libro non trovato"} | OK |
| 19 | GET /libri (stato finale) | 200, array di 2 libri (id 1 e 3) | 200, array di 2 libri | OK |

**Riepilogo:** 19 test su 19 superati.
