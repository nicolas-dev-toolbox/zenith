/* Crédits, licences et vie privée (Réglages). Une ligne = [nom, à quoi ça sert, licence ou condition, adresse]. Toute nouvelle source doit être ajoutée ici. */
var Credits=(function(){
var L=[['Aerei in diretta',[
['adsb.fi','Posizione degli aerei','Uso personale, non commerciale','https://adsb.fi'],
['FlyItalyADSB','Posizione degli aerei, con la tua chiave','CC BY-SA 4.0','https://flyitalyadsb.com'],
['adsb.lol','Posizione degli aerei','ODbL 1.0','https://adsb.lol'],
['OpenSky Network','Posizione degli aerei','Ricerca e uso non commerciale','https://opensky-network.org'],
['AvioADSB','Posizione degli aerei','CC BY-NC 4.0','https://avioadsb.org'],
['Open Glider Network','Alianti e palloni','ODbL 1.0','https://www.glidernet.org'],
['SondeHub','Palloni sonda','CC BY-SA 2.0','https://sondehub.org']]],
['Identificazione e rotte',[
['adsbdb','Modello, compagnia e rotta','Accesso libero','https://www.adsbdb.com'],
['hexdb.io','Modello, di riserva','Accesso libero','https://hexdb.io'],
['VRS Standing Data','Rotte, tipi e compagnie','Accesso libero','https://github.com/vradarserver/standing-data'],
['OpenFlights','Vecchi nomi delle compagnie','Open Database License','https://openflights.org/data'],
['tar1090-db, Mictronics','Numero di velivoli, per la rarità','Banca dati pubblica della comunità','https://github.com/wiedehopf/tar1090-db']]],
['Spazio, meteo e mappa',[
['CelesTrak','Orbite e registro dei satelliti','Accesso libero','https://celestrak.org'],
['SatNOGS DB','Operatore dei satelliti','CC BY-SA 4.0','https://db.satnogs.org'],
['Open-Meteo','Meteo','CC BY 4.0, uso non commerciale','https://open-meteo.com'],
['Esri, Vantor, Earthstar Geographics','Immagini satellitari e nomi dei luoghi','Con la comunità GIS','https://www.esri.com'],
['IGN Géoplateforme','Immagini satellitari, di riserva','Licence Ouverte 2.0','https://geoservices.ign.fr']]],
['Amici',[
['Relay Nostr','Trasporto dei profili, cifrati','damus.io, primal.net, ditto.pub, coinos.io, nos.lol, offchain.pub','https://nostr.com']]],
['Foto e testi',[
['Planespotters.net','Foto del velivolo esatto','Foto del suo autore, citato sotto l’immagine','https://www.planespotters.net'],
['Wikimedia Commons','Foto','Licenza di ogni foto, autore citato','https://commons.wikimedia.org'],
['Wikipedia','Foto e articoli','CC BY-SA 4.0','https://www.wikipedia.org']]],
['Modelli 3D e livree',[
['FlightGear e i suoi collaboratori','Aerei, elicotteri e livree','GPL v2 o successiva','https://www.flightgear.org','LICENSE-modeles-GPL2.txt'],
['NASA','Stazione spaziale e satelliti','Uso libero, citando la fonte','https://nasa3d.arc.nasa.gov'],
['Zénith','Razzi, satelliti e aerei disegnati per l’app','GPL v2 o successiva','https://github.com/nicolas-dev-toolbox/zenith'],
['Autore di ogni modello','Elenco completo, modello per modello','GPL','https://github.com/nicolas-dev-toolbox/zenith/blob/main/CREDITS.md']]],
['Software',[
['three.js','Rendering 3D','MIT','https://threejs.org','LICENSE-three.txt'],
['noble-curves','Firma dei profili','MIT','https://github.com/paulmillr/noble-curves','LICENSE-noble.txt'],
['qrcode-generator','Codice QR','MIT','https://github.com/kazuhikoarase/qrcode-generator','LICENSE-qrcode.txt'],
['satellite.js','Calcolo delle orbite','MIT','https://github.com/shashwatak/satellite-js','LICENSE-satellite.js.txt']]],
['Caratteri',[
['Anybody','Titoli','OFL 1.1','https://github.com/Etcetera-Type-Co/Anybody','LICENSE-Anybody.txt'],
['B612','Tema Radar','OFL 1.1','https://github.com/polarsys/b612','LICENSE-B612.txt'],
['Schibsted Grotesk','Tema Biglietto','OFL 1.1','https://github.com/schibsted/schibsted-grotesk','LICENSE-schibsted-grotesk.txt'],
['League Spartan','Tema Poster','OFL 1.1','https://github.com/theleagueof/league-spartan','LICENSE-league-spartan.txt'],
['Mona Sans','Tema Cielo','OFL 1.1','https://github.com/github/mona-sans','LICENSE-mona-sans.txt'],
['Archivo','Tema Oblò','OFL 1.1','https://github.com/Omnibus-Type/Archivo','LICENSE-archivo.txt'],
['Hanken Grotesk','Tema Oblò','OFL 1.1','https://github.com/marcologous/hanken-grotesk','LICENSE-hanken-grotesk.txt']]]];
var CO=[['Gratuita, senza pubblicità','Zénith non si vende, non mostra pubblicità e non contiene acquisti. Diversi servizi sono gratuiti a questa condizione: non rivendere l’app e non farne un uso commerciale.'],
['Per piacere, mai per volare','Le posizioni arrivano da volontari che captano i segnali degli aerei. Possono essere errate, in ritardo o mancare. Non usare mai Zénith per pilotare o per questioni di sicurezza.'],
['Cosa esce dal telefono','La tua posizione arrotondata a circa un chilometro, inviata ai servizi di aerei, palloni e meteo per sapere cosa passa. La mappa richiede le immagini del luogo mostrato. Ogni servizio vede anche il tuo indirizzo internet, come qualsiasi sito.'],
['Cosa resta sul telefono','La tua collezione, il tuo diario, le tue impostazioni e le tue chiavi. Zénith non ha account, né server, né statistiche d’uso.'],
['Se crei un profilo per i tuoi amici','Il tuo nome, le tue carte, il giorno in cui le hai avute e la tua vetrina partono cifrati verso relay pubblici. Può leggerli solo chi ha il tuo link. Mai la tua posizione, né l’ora o la distanza di un passaggio. «Elimina il mio profilo» chiede ai relay di svuotarlo, ma un relay può conservarne una copia, illeggibile senza il tuo link.'],
['Cancella tutto','Disinstalla Zénith o cancella i suoi dati nelle impostazioni Android.'],
['Marchi','I nomi e i colori di compagnie e costruttori appartengono a loro. Zénith non è legata a nessuno di loro.']];
function e(s){return ZENITH.esc(s)}
function page(){return'<p class="txt0">Zénith esiste grazie a questi servizi e autori. Tocca una riga per vedere la fonte.</p>'+L.map(function(g,i){return'<h3>'+g[0]+'</h3><div class="bx grl">'+g[1].map(function(x,j){return'<button class="ln" data-cr="'+i+'.'+j+'"><span><b>'+e(x[0])+'</b><small>'+x[1]+'</small><small class="lc">'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}).join('')+'<h3>Testi delle licenze</h3><div class="bx grl">'+[].concat.apply([],L.map(function(g){return g[1]})).filter(function(x){return x[4]}).map(function(x){return'<button class="ln" data-lic="'+x[4]+'"><span><b>'+e(x[0])+'</b><small>'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}
var CHV='<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function vie(){return CO.map(function(c){return'<h3>'+c[0]+'</h3><p class="txt0">'+c[1]+'</p>'}).join('')}
function clic(ev,va){var b=ev.target.closest('[data-cr],[data-lic]');if(!b)return false;if(b.dataset.cr){var i=b.dataset.cr.split('.');N.open(L[i[0]][1][i[1]][3]);return true}
 fetch(b.dataset.lic).then(function(r){return r.text()}).then(function(t){va('licence');var p=document.getElementById('lict');if(p)p.textContent=t});return true}
return{page:page,vie:vie,clic:clic}})();
