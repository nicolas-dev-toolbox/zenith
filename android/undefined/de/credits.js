/* Crédits, licences et vie privée (Réglages). Une ligne = [nom, à quoi ça sert, licence ou condition, adresse]. Toute nouvelle source doit être ajoutée ici. */
var Credits=(function(){
var L=[['Flugzeuge live',[
['adsb.fi','Flugpositionen','Privat, nicht kommerziell','https://adsb.fi'],
['FlyItalyADSB','Flugpositionen, mit deinem Schlüssel','CC BY-SA 4.0','https://flyitalyadsb.com'],
['adsb.lol','Flugpositionen','ODbL 1.0','https://adsb.lol'],
['OpenSky Network','Flugpositionen','Forschung und nicht kommerzielle Nutzung','https://opensky-network.org'],
['AvioADSB','Flugpositionen','CC BY-NC 4.0','https://avioadsb.org'],
['Open Glider Network','Segelflugzeuge und Ballons','ODbL 1.0','https://www.glidernet.org'],
['SondeHub','Wetterballons','CC BY-SA 2.0','https://sondehub.org']]],
['Erkennung und Routen',[
['adsbdb','Modell, Airline und Route','Freier Zugang','https://www.adsbdb.com'],
['hexdb.io','Modell, als Ersatz','Freier Zugang','https://hexdb.io'],
['VRS Standing Data','Routen, Typen und Airlines','Freier Zugang','https://github.com/vradarserver/standing-data'],
['OpenFlights','Frühere Namen der Fluggesellschaften','Open Database License','https://openflights.org/data'],
['tar1090-db, Mictronics','Anzahl der Flugzeuge, für die Seltenheit','Öffentliche Community-Datenbank','https://github.com/wiedehopf/tar1090-db']]],
['Weltraum, Wetter und Karte',[
['CelesTrak','Bahnen und Satellitenregister','Freier Zugang','https://celestrak.org'],
['SatNOGS DB','Betreiber der Satelliten','CC BY-SA 4.0','https://db.satnogs.org'],
['Open-Meteo','Wetter','CC BY 4.0, nicht kommerziell','https://open-meteo.com'],
['Esri, Vantor, Earthstar Geographics','Satellitenbilder und Ortsnamen','Mit der GIS-Community','https://www.esri.com'],
['IGN Géoplateforme','Satellitenbilder, als Ersatz','Licence Ouverte 2.0','https://geoservices.ign.fr']]],
['Freunde',[
['Nostr-Relays','Transport der verschlüsselten Profile','damus.io, primal.net, ditto.pub, coinos.io, nos.lol, offchain.pub','https://nostr.com']]],
['Fotos und Texte',[
['Planespotters.net','Foto genau dieses Flugzeugs','Foto des Urhebers, unter dem Bild genannt','https://www.planespotters.net'],
['Wikimedia Commons','Fotos','Lizenz jedes Fotos, Urheber genannt','https://commons.wikimedia.org'],
['Wikipedia','Fotos und Artikel','CC BY-SA 4.0','https://www.wikipedia.org']]],
['3D-Modelle und Lackierungen',[
['FlightGear und Mitwirkende','Flugzeuge, Hubschrauber und Lackierungen','GPL v2 oder neuer','https://www.flightgear.org','LICENSE-modeles-GPL2.txt'],
['NASA','Raumstation und Satelliten','Frei nutzbar, mit Quellenangabe','https://nasa3d.arc.nasa.gov'],
['Zénith','Für die App gezeichnete Raketen, Satelliten und Flugzeuge','GPL v2 oder neuer','https://github.com/nicolas-dev-toolbox/zenith'],
['Urheber jedes Modells','Vollständige Liste, Modell für Modell','GPL','https://github.com/nicolas-dev-toolbox/zenith/blob/main/CREDITS.md']]],
['Software',[
['three.js','3D-Darstellung','MIT','https://threejs.org','LICENSE-three.txt'],
['noble-curves','Signatur der Profile','MIT','https://github.com/paulmillr/noble-curves','LICENSE-noble.txt'],
['qrcode-generator','QR-Code','MIT','https://github.com/kazuhikoarase/qrcode-generator','LICENSE-qrcode.txt'],
['satellite.js','Bahnberechnung','MIT','https://github.com/shashwatak/satellite-js','LICENSE-satellite.js.txt']]],
['Schriften',[
['Anybody','Überschriften','OFL 1.1','https://github.com/Etcetera-Type-Co/Anybody','LICENSE-Anybody.txt'],
['B612','Design Radar','OFL 1.1','https://github.com/polarsys/b612','LICENSE-B612.txt'],
['Schibsted Grotesk','Design Ticket','OFL 1.1','https://github.com/schibsted/schibsted-grotesk','LICENSE-schibsted-grotesk.txt'],
['League Spartan','Design Plakat','OFL 1.1','https://github.com/theleagueof/league-spartan','LICENSE-league-spartan.txt'],
['Mona Sans','Design Himmel','OFL 1.1','https://github.com/github/mona-sans','LICENSE-mona-sans.txt'],
['Archivo','Design Fenster','OFL 1.1','https://github.com/Omnibus-Type/Archivo','LICENSE-archivo.txt'],
['Hanken Grotesk','Design Fenster','OFL 1.1','https://github.com/marcologous/hanken-grotesk','LICENSE-hanken-grotesk.txt']]]];
var CO=[['Kostenlos, ohne Werbung','Zénith wird nicht verkauft, zeigt keine Werbung und enthält keine Käufe. Mehrere Dienste sind nur deshalb kostenlos: Verkaufe die App nicht weiter und nutze sie nicht kommerziell.'],
['Zum Vergnügen, niemals zum Fliegen','Die Positionen kommen von Freiwilligen, die die Signale der Flugzeuge empfangen. Sie können falsch oder verspätet sein oder fehlen. Nutze Zénith nie zum Fliegen oder für Sicherheitsfragen.'],
['Was das Telefon verlässt','Dein auf etwa einen Kilometer gerundeter Standort geht an die Dienste für Flugzeuge, Ballons und Wetter, um zu erfahren, was vorbeifliegt. Die Karte lädt die Bilder des gezeigten Orts. Jeder Dienst sieht auch deine Internetadresse, wie jede Website.'],
['Was auf dem Telefon bleibt','Deine Sammlung, dein Logbuch, deine Einstellungen und deine Schlüssel. Zénith hat kein Konto, keinen Server und keine Nutzungsmessung.'],
['Wenn du ein Profil für deine Freunde anlegst','Dein Name, deine Karten, der Tag, an dem du sie bekommen hast, und deine Vitrine gehen verschlüsselt an öffentliche Relays. Nur wer deinen Link hat, kann sie lesen. Nie dein Standort, nie Uhrzeit oder Entfernung eines Durchflugs. „Mein Profil löschen“ bittet die Relays, es zu leeren, aber ein Relay kann eine Kopie behalten, ohne deinen Link unlesbar.'],
['Alles löschen','Deinstalliere Zénith oder lösche die Daten in den Android-Einstellungen.'],
['Marken','Namen und Farben der Airlines und Hersteller gehören ihnen. Zénith ist mit keinem von ihnen verbunden.']];
function e(s){return ZENITH.esc(s)}
function page(){return'<p class="txt0">Zénith gibt es dank dieser Dienste und Urheber. Tippe auf eine Zeile, um die Quelle zu sehen.</p>'+L.map(function(g,i){return'<h3>'+g[0]+'</h3><div class="bx grl">'+g[1].map(function(x,j){return'<button class="ln" data-cr="'+i+'.'+j+'"><span><b>'+e(x[0])+'</b><small>'+x[1]+'</small><small class="lc">'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}).join('')+'<h3>Lizenztexte</h3><div class="bx grl">'+[].concat.apply([],L.map(function(g){return g[1]})).filter(function(x){return x[4]}).map(function(x){return'<button class="ln" data-lic="'+x[4]+'"><span><b>'+e(x[0])+'</b><small>'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}
var CHV='<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function vie(){return CO.map(function(c){return'<h3>'+c[0]+'</h3><p class="txt0">'+c[1]+'</p>'}).join('')}
function clic(ev,va){var b=ev.target.closest('[data-cr],[data-lic]');if(!b)return false;if(b.dataset.cr){var i=b.dataset.cr.split('.');N.open(L[i[0]][1][i[1]][3]);return true}
 fetch(b.dataset.lic).then(function(r){return r.text()}).then(function(t){va('licence');var p=document.getElementById('lict');if(p)p.textContent=t});return true}
return{page:page,vie:vie,clic:clic}})();
