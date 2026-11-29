/*
  MiniMarket - e-commerce con prodotti food (JSON) e non food (XML).
  JavaScript "vecchio stile": solo var, function, for, DOM livello 0/1.
  Niente let/const, arrow function, template string, fetch, forEach, map...
  I file remoti sono letti esclusivamente con XMLHttpRequest.
*/

var FILE_FOOD = "prodotti_food.json";
var FILE_NONFOOD = "prodotti_nonfood.xml";

var catalogo = [];          /* tutti i prodotti, food e non food */
var carrello = [];          /* elementi del tipo { id: "F01", qta: 1.5 } */

var caricatoFood = false;
var caricatoNonFood = false;
var erroreFood = "";
var erroreNonFood = "";

var filtroTipo = "tutti";   /* "tutti", "food" oppure "nonfood" */
var filtroCategoria = "";
var filtroTesto = "";
var ordine = "nome";

/* ------------------------------------------------------------------ */
/* Funzioni di utilita                                                 */
/* ------------------------------------------------------------------ */

function trim(s) {
  return s.replace(/^\s+|\s+$/g, "");
}

function el(tag, classe, testo) {
  var e = document.createElement(tag);
  if (classe) { e.className = classe; }
  if (testo !== undefined && testo !== null) {
    e.appendChild(document.createTextNode(testo));
  }
  return e;
}

function svuotaNodo(nodo) {
  while (nodo.firstChild) { nodo.removeChild(nodo.firstChild); }
}

function arrotonda(n) {
  return Math.round(n * 100) / 100;
}

function euro(n) {
  var s = n.toFixed(2);
  var parti = s.split(".");
  var intero = parti[0].replace(/(\d)(?=(\d{3})+$)/g, "$1.");
  return intero + "," + parti[1] + " \u20AC";
}

function qtaTesto(n) {
  return String(n).replace(".", ",");
}

function riempi(numero, lunghezza) {
  var s = String(numero);
  while (s.length < lunghezza) { s = "0" + s; }
  return s;
}

function trovaProdotto(id) {
  var i;
  for (i = 0; i < catalogo.length; i++) {
    if (catalogo[i].id == id) { return catalogo[i]; }
  }
  return null;
}

function testoDelNodo(nodo) {
  /* concatena i nodi di testo (3) e CDATA (4) figli di un elemento XML */
  var s = "";
  var i;
  for (i = 0; i < nodo.childNodes.length; i++) {
    if (nodo.childNodes[i].nodeType == 3 || nodo.childNodes[i].nodeType == 4) {
      s += nodo.childNodes[i].nodeValue;
    }
  }
  return trim(s);
}

function testoDi(nodo, nomeTag) {
  var lista = nodo.getElementsByTagName(nomeTag);
  if (lista.length > 0) { return testoDelNodo(lista[0]); }
  return "";
}

/* ------------------------------------------------------------------ */
/* Lettura dei file remoti con XMLHttpRequest                          */
/* ------------------------------------------------------------------ */

function leggiFile(url, tipo, callback) {
  var xhr = new XMLHttpRequest();
  xhr.onreadystatechange = function () {
    var messaggio;
    if (xhr.readyState == 4) {
      if (xhr.status == 200) {
        callback(xhr, "");
      } else {
        messaggio = "Impossibile leggere " + url + " (stato " + xhr.status + ").";
        if (xhr.status == 0) {
          messaggio += " Apri la pagina da un server web, non da file.";
        }
        callback(xhr, messaggio);
      }
    }
  };
  /* il parametro finale evita che il browser usi una copia vecchia del file */
  xhr.open("GET", url + "?r=" + new Date().getTime(), true);
  if (tipo == "xml" && xhr.overrideMimeType) {
    xhr.overrideMimeType("text/xml");
  }
  xhr.send(null);
}

function leggiFoodJSON(testo) {
  var dati;
  var lista;
  var i;
  var nomeCar;
  var p;
  var car;

  if (window.JSON && window.JSON.parse) {
    dati = window.JSON.parse(testo);
  } else {
    dati = eval("(" + testo + ")");
  }
  lista = dati.prodotti;

  for (i = 0; i < lista.length; i++) {
    p = lista[i];
    car = [];
    for (nomeCar in p.caratteristiche) {
      car.push({ nome: nomeCar, valore: p.caratteristiche[nomeCar] });
    }
    catalogo.push({
      id: p.id,
      tipo: "food",
      nome: p.nome,
      categoria: p.categoria,
      prezzo: parseFloat(p.prezzo),
      unita: p.unita,
      passo: parseFloat(p.passo),
      iva: parseFloat(p.iva),
      icona: p.icona,
      immagine: p.immagine || "",
      descrizione: p.descrizione,
      caratteristiche: car
    });
  }
}

function leggiNonFoodXML(documento) {
  var lista;
  var righe;
  var i;
  var j;
  var n;
  var car;

  if (!documento || !documento.documentElement ||
      documento.getElementsByTagName("parsererror").length > 0) {
    throw new Error("il file XML non e' valido");
  }
  lista = documento.getElementsByTagName("prodotto");

  for (i = 0; i < lista.length; i++) {
    n = lista[i];
    car = [];
    righe = n.getElementsByTagName("caratteristica");
    for (j = 0; j < righe.length; j++) {
      car.push({ nome: righe[j].getAttribute("nome"), valore: testoDelNodo(righe[j]) });
    }
    catalogo.push({
      id: n.getAttribute("id"),
      tipo: "nonfood",
      nome: testoDi(n, "nome"),
      categoria: testoDi(n, "categoria"),
      prezzo: parseFloat(testoDi(n, "prezzo")),
      unita: testoDi(n, "unita"),
      passo: parseFloat(testoDi(n, "passo")),
      iva: parseFloat(testoDi(n, "iva")),
      icona: testoDi(n, "icona"),
      immagine: testoDi(n, "immagine"),
      descrizione: testoDi(n, "descrizione"),
      caratteristiche: car
    });
  }
}

function avviaCaricamento() {
  if (!window.XMLHttpRequest) {
    erroreFood = "Il browser non supporta XMLHttpRequest.";
    erroreNonFood = "";
    caricatoFood = true;
    caricatoNonFood = true;
    aggiornaVetrina();
    return;
  }

  leggiFile(FILE_FOOD, "json", function (xhr, errore) {
    if (errore != "") {
      erroreFood = errore;
    } else {
      try {
        leggiFoodJSON(xhr.responseText);
      } catch (e) {
        erroreFood = "Il file " + FILE_FOOD + " non e' valido: " + e.message;
      }
    }
    caricatoFood = true;
    aggiornaVetrina();
  });

  leggiFile(FILE_NONFOOD, "xml", function (xhr, errore) {
    if (errore != "") {
      erroreNonFood = errore;
    } else {
      try {
        leggiNonFoodXML(xhr.responseXML);
      } catch (e) {
        erroreNonFood = "Il file " + FILE_NONFOOD + " non e' valido: " + e.message;
      }
    }
    caricatoNonFood = true;
    aggiornaVetrina();
  });
}

/* ------------------------------------------------------------------ */
/* Vetrina: filtri, ordinamento, schede prodotto                       */
/* ------------------------------------------------------------------ */

function prodottiPerTipo() {
  var risultato = [];
  var i;
  for (i = 0; i < catalogo.length; i++) {
    if (filtroTipo == "tutti" || catalogo[i].tipo == filtroTipo) {
      risultato.push(catalogo[i]);
    }
  }
  return risultato;
}

function prodottiVisibili() {
  var base = prodottiPerTipo();
  var risultato = [];
  var i;
  var p;
  var pagliaio;

  for (i = 0; i < base.length; i++) {
    p = base[i];
    if (filtroCategoria == "" || p.categoria == filtroCategoria) {
      pagliaio = (p.nome + " " + p.categoria + " " + p.descrizione).toLowerCase();
      if (filtroTesto == "" || pagliaio.indexOf(filtroTesto) >= 0) {
        risultato.push(p);
      }
    }
  }

  risultato.sort(function (a, b) {
    var na;
    var nb;
    if (ordine == "prezzoAsc") { return a.prezzo - b.prezzo; }
    if (ordine == "prezzoDesc") { return b.prezzo - a.prezzo; }
    na = a.nome.toLowerCase();
    nb = b.nome.toLowerCase();
    if (na < nb) { return -1; }
    if (na > nb) { return 1; }
    return 0;
  });
  return risultato;
}

function creaClickAggiungi(id) {
  return function () { aggiungi(id); };
}

function creaClickDettagli(id) {
  return function () { apriDettagli(id); };
}

function creaFoto(p, classe) {
  var foto = el("div", classe);
  var img;
  if (p.immagine != "") {
    img = document.createElement("img");
    img.src = p.immagine;
    img.alt = p.nome;
    foto.appendChild(img);
  } else {
    foto.appendChild(document.createTextNode(p.icona));
  }
  return foto;
}

function creaScheda(p) {
  var scheda = el("div", "card " + p.tipo);
  var testo = el("div", "testo");
  var prezzo = el("div", "prezzo", euro(p.prezzo));
  var bottoneDettagli = el("input", "bottone");
  var bottoneAggiungi = el("input", "principale");

  prezzo.appendChild(el("span", "unita", " / " + p.unita));

  bottoneDettagli.type = "button";
  bottoneDettagli.value = "Dettagli";
  bottoneDettagli.onclick = creaClickDettagli(p.id);

  bottoneAggiungi.type = "button";
  bottoneAggiungi.value = "Aggiungi al carrello";
  bottoneAggiungi.onclick = creaClickAggiungi(p.id);

  scheda.appendChild(creaFoto(p, "foto"));
  testo.appendChild(el("div", "tipo", (p.tipo == "food" ? "Alimentare" : "Non alimentare") + " - " + p.categoria));
  testo.appendChild(el("h3", "", p.nome));
  testo.appendChild(prezzo);
  testo.appendChild(el("div", "descrizione", p.descrizione));
  testo.appendChild(bottoneDettagli);
  testo.appendChild(bottoneAggiungi);
  scheda.appendChild(testo);
  return scheda;
}

function aggiornaStato(numero) {
  var stato = document.getElementById("stato");
  var messaggi = [];
  svuotaNodo(stato);
  stato.className = "";

  if (erroreFood != "") { messaggi.push(erroreFood); }
  if (erroreNonFood != "") { messaggi.push(erroreNonFood); }

  if (messaggi.length > 0) {
    stato.className = "errore";
    stato.appendChild(document.createTextNode(messaggi.join(" ")));
  } else if (!caricatoFood || !caricatoNonFood) {
    stato.appendChild(document.createTextNode("Caricamento del catalogo in corso..."));
  } else if (numero == 1) {
    stato.appendChild(document.createTextNode("1 prodotto trovato"));
  } else {
    stato.appendChild(document.createTextNode(numero + " prodotti trovati"));
  }
}

function creaClickCategoria(nome) {
  return function () {
    filtroCategoria = nome;
    aggiornaVetrina();
  };
}

function disegnaCategorie() {
  var contenitore = document.getElementById("categorie");
  var base = prodottiPerTipo();
  var nomi = [];
  var conteggi = [];
  var i;
  var j;
  var trovato;
  var voce;

  for (i = 0; i < base.length; i++) {
    trovato = -1;
    for (j = 0; j < nomi.length; j++) {
      if (nomi[j] == base[i].categoria) { trovato = j; }
    }
    if (trovato < 0) {
      nomi.push(base[i].categoria);
      conteggi.push(1);
    } else {
      conteggi[trovato] = conteggi[trovato] + 1;
    }
  }
  nomi.sort();

  svuotaNodo(contenitore);
  contenitore.appendChild(el("h3", "", "Categorie"));

  voce = el("div", filtroCategoria == "" ? "voce attiva" : "voce", "Tutte le categorie (" + base.length + ")");
  voce.onclick = creaClickCategoria("");
  contenitore.appendChild(voce);

  for (i = 0; i < nomi.length; i++) {
    trovato = 0;
    for (j = 0; j < base.length; j++) {
      if (base[j].categoria == nomi[i]) { trovato++; }
    }
    voce = el("div", filtroCategoria == nomi[i] ? "voce attiva" : "voce", nomi[i] + " (" + trovato + ")");
    voce.onclick = creaClickCategoria(nomi[i]);
    contenitore.appendChild(voce);
  }
}

function aggiornaSchede() {
  document.getElementById("schedaTutti").className = filtroTipo == "tutti" ? "scheda attiva" : "scheda";
  document.getElementById("schedaFood").className = filtroTipo == "food" ? "scheda attiva" : "scheda";
  document.getElementById("schedaNonFood").className = filtroTipo == "nonfood" ? "scheda attiva" : "scheda";
}

function aggiornaVetrina() {
  var contenitore = document.getElementById("prodotti");
  var lista = prodottiVisibili();
  var i;

  aggiornaSchede();
  disegnaCategorie();
  svuotaNodo(contenitore);
  for (i = 0; i < lista.length; i++) {
    contenitore.appendChild(creaScheda(lista[i]));
  }
  aggiornaStato(lista.length);
}

function impostaTipo(tipo) {
  filtroTipo = tipo;
  filtroCategoria = "";
  aggiornaVetrina();
}

/* ------------------------------------------------------------------ */
/* Dettagli prodotto                                                   */
/* ------------------------------------------------------------------ */

function apriDettagli(id) {
  var p = trovaProdotto(id);
  var corpo = document.getElementById("corpoDettagli");
  var tabella = document.createElement("table");
  var corpoTabella = document.createElement("tbody");
  var righe = [];
  var prezzo;
  var bottone;
  var i;
  var tr;

  if (p == null) { return; }

  document.getElementById("titoloDettagli").innerHTML = "";
  document.getElementById("titoloDettagli").appendChild(document.createTextNode(p.nome));

  righe.push({ nome: "Categoria", valore: p.categoria });
  righe.push({ nome: "Reparto", valore: p.tipo == "food" ? "Alimentare" : "Non alimentare" });
  righe.push({ nome: "Venduto a", valore: p.unita });
  righe.push({ nome: "IVA inclusa", valore: p.iva + "%" });
  for (i = 0; i < p.caratteristiche.length; i++) {
    righe.push(p.caratteristiche[i]);
  }

  for (i = 0; i < righe.length; i++) {
    tr = document.createElement("tr");
    tr.appendChild(el("th", "", righe[i].nome));
    tr.appendChild(el("td", "", righe[i].valore));
    corpoTabella.appendChild(tr);
  }
  tabella.appendChild(corpoTabella);

  prezzo = el("div", "prezzo", euro(p.prezzo) + " / " + p.unita);

  bottone = el("input", "principale");
  bottone.type = "button";
  bottone.value = "Aggiungi al carrello";
  bottone.onclick = creaClickAggiungi(p.id);

  svuotaNodo(corpo);
  corpo.appendChild(creaFoto(p, "grande"));
  corpo.appendChild(prezzo);
  corpo.appendChild(el("p", "", p.descrizione));
  corpo.appendChild(tabella);
  corpo.appendChild(bottone);

  document.getElementById("velo").style.display = "block";
  document.getElementById("pannelloDettagli").style.display = "block";
}

/* ------------------------------------------------------------------ */
/* Carrello (basket)                                                   */
/* ------------------------------------------------------------------ */

function cercaNelCarrello(id) {
  var i;
  for (i = 0; i < carrello.length; i++) {
    if (carrello[i].id == id) { return i; }
  }
  return -1;
}

function aggiungi(id) {
  var p = trovaProdotto(id);
  var posizione = cercaNelCarrello(id);
  if (p == null) { return; }
  if (posizione < 0) {
    carrello.push({ id: id, qta: p.passo });
  } else if (carrello[posizione].qta + p.passo <= 99) {
    carrello[posizione].qta = arrotonda(carrello[posizione].qta + p.passo);
  }
  disegnaCarrello();
  apriCarrello();
}

function cambiaQuantita(id, segno) {
  var p = trovaProdotto(id);
  var posizione = cercaNelCarrello(id);
  var nuova;
  if (p == null || posizione < 0) { return; }
  nuova = arrotonda(carrello[posizione].qta + segno * p.passo);
  if (nuova <= 0) {
    carrello.splice(posizione, 1);
  } else if (nuova <= 99) {
    carrello[posizione].qta = nuova;
  }
  disegnaCarrello();
}

function rimuovi(id) {
  var posizione = cercaNelCarrello(id);
  if (posizione >= 0) { carrello.splice(posizione, 1); }
  disegnaCarrello();
}

function svuotaCarrello() {
  carrello = [];
  disegnaCarrello();
}

function creaClickQuantita(id, segno) {
  return function () { cambiaQuantita(id, segno); };
}

function creaClickRimuovi(id) {
  return function () { rimuovi(id); };
}

function calcolaTotali() {
  var totale = 0;
  var iva = 0;
  var i;
  var p;
  var sub;
  for (i = 0; i < carrello.length; i++) {
    p = trovaProdotto(carrello[i].id);
    sub = arrotonda(p.prezzo * carrello[i].qta);
    totale += sub;
    iva += sub - sub / (1 + p.iva / 100);
  }
  return { totale: arrotonda(totale), iva: arrotonda(iva) };
}

function disegnaCarrello() {
  var elenco = document.getElementById("elencoCarrello");
  var totaliDiv = document.getElementById("totaliCarrello");
  var i;
  var p;
  var riga;
  var comandi;
  var quantita;
  var meno;
  var piu;
  var togli;
  var totali;
  var svuota;

  svuotaNodo(elenco);
  svuotaNodo(totaliDiv);
  document.getElementById("bottoneCarrello").value = "Carrello (" + carrello.length + ")";

  if (carrello.length == 0) {
    elenco.appendChild(el("div", "vuoto", "Il carrello è vuoto. Aggiungi qualche prodotto dalla vetrina."));
    document.getElementById("moduloDati").style.display = "none";
    return;
  }

  document.getElementById("moduloDati").style.display = "block";

  for (i = 0; i < carrello.length; i++) {
    p = trovaProdotto(carrello[i].id);

    riga = el("div", "rigaCarrello");
    riga.appendChild(el("div", "nome", p.nome));
    riga.appendChild(el("div", "info", euro(p.prezzo) + " / " + p.unita));

    comandi = el("div", "comandi");
    quantita = el("div", "quantita");

    meno = el("input");
    meno.type = "button";
    meno.value = "-";
    meno.onclick = creaClickQuantita(p.id, -1);

    piu = el("input");
    piu.type = "button";
    piu.value = "+";
    piu.onclick = creaClickQuantita(p.id, 1);

    quantita.appendChild(meno);
    quantita.appendChild(el("span", "", qtaTesto(carrello[i].qta) + " " + p.unita));
    quantita.appendChild(piu);

    togli = el("input", "togli");
    togli.type = "button";
    togli.value = "Rimuovi";
    togli.onclick = creaClickRimuovi(p.id);

    comandi.appendChild(quantita);
    comandi.appendChild(togli);
    comandi.appendChild(el("div", "importo", euro(arrotonda(p.prezzo * carrello[i].qta))));
    riga.appendChild(comandi);
    elenco.appendChild(riga);
  }

  totali = calcolaTotali();
  totaliDiv.appendChild(el("div", "totale", "Totale: " + euro(totali.totale)));
  totaliDiv.appendChild(el("div", "iva", "di cui IVA: " + euro(totali.iva)));

  svuota = el("input", "bottone");
  svuota.type = "button";
  svuota.value = "Svuota il carrello";
  svuota.onclick = svuotaCarrello;
  totaliDiv.appendChild(svuota);
}

function apriCarrello() {
  document.getElementById("pannelloDettagli").style.display = "none";
  document.getElementById("velo").style.display = "block";
  document.getElementById("pannelloCarrello").style.display = "block";
}

function chiudiPannelli() {
  document.getElementById("velo").style.display = "none";
  document.getElementById("pannelloCarrello").style.display = "none";
  document.getElementById("pannelloDettagli").style.display = "none";
}

/* ------------------------------------------------------------------ */
/* Dati personali e controlli                                          */
/* ------------------------------------------------------------------ */

function leggiModulo() {
  var d = {};
  d.nome = trim(document.getElementById("cNome").value);
  d.cognome = trim(document.getElementById("cCognome").value);
  d.email = trim(document.getElementById("cEmail").value);
  d.telefono = trim(document.getElementById("cTelefono").value);
  d.indirizzo = trim(document.getElementById("cIndirizzo").value);
  d.cap = trim(document.getElementById("cCap").value);
  d.citta = trim(document.getElementById("cCitta").value);
  return d;
}

function controllaDati(d) {
  var errori = [];
  if (d.nome == "") { errori.push("Inserisci il nome."); }
  if (d.cognome == "") { errori.push("Inserisci il cognome."); }
  if (!/^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$/.test(d.email)) {
    errori.push("Inserisci un indirizzo email valido.");
  }
  if (!/^[0-9 +]{6,15}$/.test(d.telefono)) {
    errori.push("Inserisci un numero di telefono valido (solo cifre).");
  }
  if (d.indirizzo == "") { errori.push("Inserisci l'indirizzo."); }
  if (!/^[0-9]{5}$/.test(d.cap)) { errori.push("Il CAP deve avere 5 cifre."); }
  if (d.citta == "") { errori.push("Inserisci la città."); }
  return errori;
}

/* ------------------------------------------------------------------ */
/* Scontrino in PDF (generato a mano, senza librerie)                  */
/* ------------------------------------------------------------------ */

function pdfTesto(s) {
  /* codifica una stringa per un PDF: tutto in ASCII, accenti come codici ottali */
  var out = "";
  var i;
  var c;
  s = String(s);
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    if (c == 8364) { c = 128; }                 /* simbolo dell'euro in WinAnsi */
    if (c > 255) {
      out += "?";
    } else if (c < 32) {
      out += " ";
    } else if (c == 40 || c == 41 || c == 92) {
      out += "\\" + s.charAt(i);                /* ( ) \ vanno protetti */
    } else if (c > 126) {
      out += "\\" + c.toString(8);
    } else {
      out += s.charAt(i);
    }
  }
  return out;
}

function larghezza(s, corpo) {
  /* stima della larghezza in punti (Helvetica), per allineare a destra */
  var w = 0;
  var i;
  var ch;
  for (i = 0; i < s.length; i++) {
    ch = s.charAt(i);
    if (ch == " " || ch == "." || ch == "," || ch == "-") { w += 278; } else { w += 556; }
  }
  return w * corpo / 1000;
}

function assemblaPdf(pagine) {
  var oggetti = [];
  var offset = [];
  var n = pagine.length;
  var figli = "";
  var i;
  var pdf;
  var posXref;

  for (i = 0; i < n; i++) { figli += (5 + i * 2) + " 0 R "; }

  oggetti.push("<< /Type /Catalog /Pages 2 0 R >>");
  oggetti.push("<< /Type /Pages /Kids [ " + figli + "] /Count " + n + " >>");
  oggetti.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  oggetti.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  for (i = 0; i < n; i++) {
    oggetti.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
                 "/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> " +
                 "/Contents " + (6 + i * 2) + " 0 R >>");
    oggetti.push("<< /Length " + pagine[i].length + " >>\nstream\n" + pagine[i] + "\nendstream");
  }

  pdf = "%PDF-1.4\n";
  for (i = 0; i < oggetti.length; i++) {
    offset.push(pdf.length);
    pdf += (i + 1) + " 0 obj\n" + oggetti[i] + "\nendobj\n";
  }

  posXref = pdf.length;
  pdf += "xref\n0 " + (oggetti.length + 1) + "\n";
  pdf += "0000000000 65535 f \n";
  for (i = 0; i < offset.length; i++) {
    pdf += riempi(offset[i], 10) + " 00000 n \n";
  }
  pdf += "trailer\n<< /Size " + (oggetti.length + 1) + " /Root 1 0 R >>\n";
  pdf += "startxref\n" + posXref + "\n%%EOF\n";
  return pdf;
}

function creaScontrinoPdf(cliente, adesso, numeroScontrino) {
  var pagine = [];
  var pag = "";
  var y = 0;
  var i;
  var p;
  var sub;
  var nome;
  var totali = calcolaTotali();
  var dataTesto = riempi(adesso.getDate(), 2) + "/" + riempi(adesso.getMonth() + 1, 2) + "/" +
                  adesso.getFullYear() + " " + riempi(adesso.getHours(), 2) + ":" + riempi(adesso.getMinutes(), 2);

  function testo(x, yy, corpo, grassetto, s, adestra) {
    var xx = x;
    if (adestra) { xx = x - larghezza(s, corpo); }
    return "BT /" + (grassetto ? "F2" : "F1") + " " + corpo + " Tf " +
           xx.toFixed(2) + " " + yy + " Td (" + pdfTesto(s) + ") Tj ET\n";
  }

  function intestazioneTabella() {
    pag += "0.88 g 40 " + (y - 5) + " 515 18 re f\n0 g\n";
    pag += testo(45, y, 10, true, "Prodotto", false);
    pag += testo(340, y, 10, true, "Qtà", true);
    pag += testo(450, y, 10, true, "Prezzo unit.", true);
    pag += testo(550, y, 10, true, "Importo", true);
    y -= 22;
  }

  /* fascia del titolo */
  pag += "0.12 0.18 0.24 rg 0 772 595 70 re f\n";
  pag += "1 1 1 rg\n";
  pag += testo(40, 806, 22, true, "MiniMarket", false);
  pag += testo(40, 786, 10, false, "Scontrino di acquisto", false);
  pag += testo(555, 806, 10, false, "Scontrino n. " + numeroScontrino, true);
  pag += testo(555, 790, 10, false, dataTesto, true);
  pag += "0 g\n";

  /* dati del cliente */
  y = 745;
  pag += testo(40, y, 12, true, "Dati del cliente", false);
  y -= 18;
  pag += testo(40, y, 10, false, "Nome e cognome: " + cliente.nome + " " + cliente.cognome, false);
  y -= 14;
  pag += testo(40, y, 10, false, "Email: " + cliente.email, false);
  y -= 14;
  pag += testo(40, y, 10, false, "Telefono: " + cliente.telefono, false);
  y -= 14;
  pag += testo(40, y, 10, false, "Indirizzo: " + cliente.indirizzo + ", " + cliente.cap + " " + cliente.citta, false);
  y -= 34;

  /* tabella dei prodotti */
  intestazioneTabella();
  for (i = 0; i < carrello.length; i++) {
    if (y < 110) {
      pagine.push(pag);
      pag = "";
      y = 800;
      intestazioneTabella();
    }
    p = trovaProdotto(carrello[i].id);
    sub = arrotonda(p.prezzo * carrello[i].qta);
    nome = p.nome;
    if (nome.length > 36) { nome = nome.substring(0, 33) + "..."; }
    pag += testo(45, y, 10, false, nome, false);
    pag += testo(340, y, 10, false, qtaTesto(carrello[i].qta) + " " + p.unita, true);
    pag += testo(450, y, 10, false, euro(p.prezzo), true);
    pag += testo(550, y, 10, false, euro(sub), true);
    y -= 16;
  }

  /* totali */
  if (y < 150) {
    pagine.push(pag);
    pag = "";
    y = 800;
  }
  pag += "0.5 w 40 " + (y + 8) + " m 555 " + (y + 8) + " l S\n";
  y -= 12;
  pag += testo(340, y, 13, true, "TOTALE", true);
  pag += testo(550, y, 13, true, euro(totali.totale), true);
  y -= 18;
  pag += testo(340, y, 10, false, "di cui IVA", true);
  pag += testo(550, y, 10, false, euro(totali.iva), true);
  y -= 40;
  pag += testo(40, y, 10, false, "Grazie per aver acquistato da MiniMarket.", false);
  y -= 14;
  pag += testo(40, y, 9, false, "Documento generato a scopo didattico, senza valore fiscale.", false);
  pagine.push(pag);

  /* numero di pagina */
  for (i = 0; i < pagine.length; i++) {
    pagine[i] += testo(40, 30, 8, false, "Pagina " + (i + 1) + " di " + pagine.length, false);
  }

  return assemblaPdf(pagine);
}

function generaScontrino() {
  var cliente = leggiModulo();
  var errori = controllaDati(cliente);
  var zonaErrori = document.getElementById("errori");
  var link = document.getElementById("linkPdf");
  var adesso = new Date();
  var numero;
  var pdf;

  svuotaNodo(zonaErrori);
  link.style.display = "none";

  if (carrello.length == 0) {
    errori.push("Il carrello è vuoto.");
  }
  if (errori.length > 0) {
    zonaErrori.appendChild(document.createTextNode(errori.join(" ")));
    return;
  }
  if (!window.btoa) {
    zonaErrori.appendChild(document.createTextNode("Questo browser non può creare il file PDF."));
    return;
  }

  numero = adesso.getFullYear() + riempi(adesso.getMonth() + 1, 2) + riempi(adesso.getDate(), 2) +
           "-" + riempi(adesso.getHours(), 2) + riempi(adesso.getMinutes(), 2) + riempi(adesso.getSeconds(), 2);

  pdf = creaScontrinoPdf(cliente, adesso, numero);

  link.href = "data:application/pdf;base64," + window.btoa(pdf);
  link.setAttribute("download", "scontrino_" + numero + ".pdf");
  link.style.display = "block";
  link.click();
}

/* ------------------------------------------------------------------ */
/* Collegamento degli eventi e avvio                                   */
/* ------------------------------------------------------------------ */

function eseguiRicerca() {
  filtroTesto = trim(document.getElementById("campoRicerca").value).toLowerCase();
  aggiornaVetrina();
}

window.onload = function () {
  document.getElementById("bottoneCerca").onclick = eseguiRicerca;
  document.getElementById("campoRicerca").onkeyup = eseguiRicerca;

  document.getElementById("schedaTutti").onclick = function () { impostaTipo("tutti"); };
  document.getElementById("schedaFood").onclick = function () { impostaTipo("food"); };
  document.getElementById("schedaNonFood").onclick = function () { impostaTipo("nonfood"); };

  document.getElementById("selezioneOrdine").onchange = function () {
    ordine = document.getElementById("selezioneOrdine").value;
    aggiornaVetrina();
  };

  document.getElementById("bottoneCarrello").onclick = function () {
    disegnaCarrello();
    apriCarrello();
  };
  document.getElementById("chiudiCarrello").onclick = chiudiPannelli;
  document.getElementById("chiudiDettagli").onclick = chiudiPannelli;
  document.getElementById("velo").onclick = chiudiPannelli;
  document.getElementById("bottoneScontrino").onclick = generaScontrino;

  disegnaCarrello();
  avviaCaricamento();
};