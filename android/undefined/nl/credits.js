/* Crédits, licences et vie privée (Réglages). Une ligne = [nom, à quoi ça sert, licence ou condition, adresse]. Toute nouvelle source doit être ajoutée ici. */
var Credits=(function(){
var L=[['Vliegtuigen live',[
['adsb.fi','Positie van de vliegtuigen','Persoonlijk, niet-commercieel gebruik','https://adsb.fi'],
['FlyItalyADSB','Positie van de vliegtuigen, met jouw sleutel','CC BY-SA 4.0','https://flyitalyadsb.com'],
['adsb.lol','Positie van de vliegtuigen','ODbL 1.0','https://adsb.lol'],
['OpenSky Network','Positie van de vliegtuigen','Onderzoek en niet-commercieel gebruik','https://opensky-network.org'],
['AvioADSB','Positie van de vliegtuigen','CC BY-NC 4.0','https://avioadsb.org'],
['Open Glider Network','Zweefvliegtuigen en ballonnen','ODbL 1.0','https://www.glidernet.org'],
['SondeHub','Weerballonnen','CC BY-SA 2.0','https://sondehub.org']]],
['Herkenning en routes',[
['adsbdb','Model, maatschappij en route','Vrije toegang','https://www.adsbdb.com'],
['hexdb.io','Model, als reserve','Vrije toegang','https://hexdb.io'],
['VRS Standing Data','Routes, types en maatschappijen','Vrije toegang','https://github.com/vradarserver/standing-data'],
['OpenFlights','Oude namen van maatschappijen','Open Database License','https://openflights.org/data'],
['tar1090-db, Mictronics','Aantal toestellen, voor de zeldzaamheid','Openbare database van de community','https://github.com/wiedehopf/tar1090-db']]],
['Ruimte, weer en kaart',[
['CelesTrak','Banen en register van satellieten','Vrije toegang','https://celestrak.org'],
['SatNOGS DB','Beheerder van satellieten','CC BY-SA 4.0','https://db.satnogs.org'],
['Open-Meteo','Weer','CC BY 4.0, niet-commercieel gebruik','https://open-meteo.com'],
['Esri, Vantor, Earthstar Geographics','Satellietbeelden en plaatsnamen','Met de GIS-gemeenschap','https://www.esri.com'],
['IGN Géoplateforme','Satellietbeelden, als reserve','Licence Ouverte 2.0','https://geoservices.ign.fr']]],
['Vrienden',[
['Nostr-relays','Vervoer van de versleutelde profielen','damus.io, primal.net, ditto.pub, coinos.io, nos.lol, offchain.pub','https://nostr.com']]],
['Foto’s en teksten',[
['Planespotters.net','Foto van precies dit toestel','Foto van de maker, genoemd onder het beeld','https://www.planespotters.net'],
['Wikimedia Commons','Foto’s','Licentie van elke foto, maker genoemd','https://commons.wikimedia.org'],
['Wikipedia','Foto’s en artikelen','CC BY-SA 4.0','https://www.wikipedia.org']]],
['3D-modellen en kleuren',[
['FlightGear en medewerkers','Vliegtuigen, helikopters en kleuren','GPL v2 of later','https://www.flightgear.org','LICENSE-modeles-GPL2.txt'],
['NASA','Ruimtestation en satellieten','Vrij te gebruiken, met bronvermelding','https://nasa3d.arc.nasa.gov'],
['Zénith','Raketten, satellieten en vliegtuigen getekend voor de app','GPL v2 of later','https://github.com/nicolas-dev-toolbox/zenith'],
['Maker van elk model','Volledige lijst, model voor model','GPL','https://github.com/nicolas-dev-toolbox/zenith/blob/main/CREDITS.md']]],
['Software',[
['three.js','3D-weergave','MIT','https://threejs.org','LICENSE-three.txt'],
['noble-curves','Ondertekening van profielen','MIT','https://github.com/paulmillr/noble-curves','LICENSE-noble.txt'],
['qrcode-generator','QR-code','MIT','https://github.com/kazuhikoarase/qrcode-generator','LICENSE-qrcode.txt'],
['satellite.js','Berekening van de banen','MIT','https://github.com/shashwatak/satellite-js','LICENSE-satellite.js.txt']]],
['Lettertypen',[
['Anybody','Titels','OFL 1.1','https://github.com/Etcetera-Type-Co/Anybody','LICENSE-Anybody.txt'],
['B612','Thema Radar','OFL 1.1','https://github.com/polarsys/b612','LICENSE-B612.txt'],
['Schibsted Grotesk','Thema Ticket','OFL 1.1','https://github.com/schibsted/schibsted-grotesk','LICENSE-schibsted-grotesk.txt'],
['League Spartan','Thema Poster','OFL 1.1','https://github.com/theleagueof/league-spartan','LICENSE-league-spartan.txt'],
['Mona Sans','Thema Lucht','OFL 1.1','https://github.com/github/mona-sans','LICENSE-mona-sans.txt'],
['Archivo','Thema Raampje','OFL 1.1','https://github.com/Omnibus-Type/Archivo','LICENSE-archivo.txt'],
['Hanken Grotesk','Thema Raampje','OFL 1.1','https://github.com/marcologous/hanken-grotesk','LICENSE-hanken-grotesk.txt']]]];
var CO=[['Gratis, zonder reclame','Zénith is niet te koop, toont geen reclame en bevat geen aankopen. Meerdere diensten zijn op die voorwaarde gratis: verkoop de app niet door en gebruik hem niet commercieel.'],
['Voor de lol, nooit om te vliegen','De posities komen van vrijwilligers die de signalen van vliegtuigen opvangen. Ze kunnen fout, te laat of afwezig zijn. Gebruik Zénith nooit om te vliegen of voor veiligheid.'],
['Wat de telefoon verlaat','Je locatie, afgerond op ongeveer een kilometer, gaat naar de diensten voor vliegtuigen, ballonnen en weer om te weten wat overkomt. De kaart vraagt beelden van de getoonde plek. Elke dienst ziet ook je internetadres, net als elke website.'],
['Wat op de telefoon blijft','Je verzameling, je logboek, je instellingen en je sleutels. Zénith heeft geen account, geen server en geen gebruiksmeting.'],
['Als je een profiel maakt voor je vrienden','Je naam, je kaarten, de dag waarop je ze kreeg en je vitrine gaan versleuteld naar openbare relays. Alleen wie je link heeft, kan ze lezen. Nooit je locatie, of het tijdstip of de afstand van een passage. ‘Mijn profiel verwijderen’ vraagt de relays het te legen, maar een relay kan een kopie bewaren, onleesbaar zonder je link.'],
['Alles wissen','Verwijder Zénith of wis de gegevens in de Android-instellingen.'],
['Merken','De namen en kleuren van maatschappijen en fabrikanten zijn van hen. Zénith heeft met geen van hen een band.']];
function e(s){return ZENITH.esc(s)}
function page(){return'<p class="txt0">Zénith bestaat dankzij deze diensten en makers. Tik op een regel om de bron te zien.</p>'+L.map(function(g,i){return'<h3>'+g[0]+'</h3><div class="bx grl">'+g[1].map(function(x,j){return'<button class="ln" data-cr="'+i+'.'+j+'"><span><b>'+e(x[0])+'</b><small>'+x[1]+'</small><small class="lc">'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}).join('')+'<h3>Licentieteksten</h3><div class="bx grl">'+[].concat.apply([],L.map(function(g){return g[1]})).filter(function(x){return x[4]}).map(function(x){return'<button class="ln" data-lic="'+x[4]+'"><span><b>'+e(x[0])+'</b><small>'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}
var CHV='<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function vie(){return CO.map(function(c){return'<h3>'+c[0]+'</h3><p class="txt0">'+c[1]+'</p>'}).join('')}
function clic(ev,va){var b=ev.target.closest('[data-cr],[data-lic]');if(!b)return false;if(b.dataset.cr){var i=b.dataset.cr.split('.');N.open(L[i[0]][1][i[1]][3]);return true}
 fetch(b.dataset.lic).then(function(r){return r.text()}).then(function(t){va('licence');var p=document.getElementById('lict');if(p)p.textContent=t});return true}
return{page:page,vie:vie,clic:clic}})();
