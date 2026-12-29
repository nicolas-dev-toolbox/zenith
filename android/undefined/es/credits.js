/* Crédits, licences et vie privée (Réglages). Une ligne = [nom, à quoi ça sert, licence ou condition, adresse]. Toute nouvelle source doit être ajoutée ici. */
var Credits=(function(){
var L=[['Aviones en directo',[
['adsb.fi','Posición de los aviones','Uso personal, no comercial','https://adsb.fi'],
['FlyItalyADSB','Posición de los aviones, con tu clave','CC BY-SA 4.0','https://flyitalyadsb.com'],
['adsb.lol','Posición de los aviones','ODbL 1.0','https://adsb.lol'],
['OpenSky Network','Posición de los aviones','Investigación y uso no comercial','https://opensky-network.org'],
['AvioADSB','Posición de los aviones','CC BY-NC 4.0','https://avioadsb.org'],
['Open Glider Network','Planeadores y globos','ODbL 1.0','https://www.glidernet.org'],
['SondeHub','Globos sonda','CC BY-SA 2.0','https://sondehub.org']]],
['Identificación y rutas',[
['adsbdb','Modelo, aerolínea y ruta','Acceso libre','https://www.adsbdb.com'],
['hexdb.io','Modelo, de reserva','Acceso libre','https://hexdb.io'],
['VRS Standing Data','Rutas, tipos y aerolíneas','Acceso libre','https://github.com/vradarserver/standing-data'],
['OpenFlights','Nombres antiguos de las compañías','Open Database License','https://openflights.org/data'],
['tar1090-db, Mictronics','Número de aeronaves, para la rareza','Base comunitaria pública','https://github.com/wiedehopf/tar1090-db']]],
['Espacio, tiempo y mapa',[
['CelesTrak','Órbitas y registro de satélites','Acceso libre','https://celestrak.org'],
['SatNOGS DB','Operador de los satélites','CC BY-SA 4.0','https://db.satnogs.org'],
['Open-Meteo','Tiempo','CC BY 4.0, uso no comercial','https://open-meteo.com'],
['Esri, Vantor, Earthstar Geographics','Imágenes de satélite y topónimos','Con la comunidad SIG','https://www.esri.com'],
['IGN Géoplateforme','Imágenes de satélite, de reserva','Licence Ouverte 2.0','https://geoservices.ign.fr']]],
['Amigos',[
['Relés Nostr','Transporte de los perfiles, cifrados','damus.io, primal.net, ditto.pub, coinos.io, nos.lol, offchain.pub','https://nostr.com']]],
['Fotos y textos',[
['Planespotters.net','Foto de la aeronave exacta','Foto de su autor, citado bajo la imagen','https://www.planespotters.net'],
['Wikimedia Commons','Fotos','Licencia de cada foto, autor citado','https://commons.wikimedia.org'],
['Wikipedia','Fotos y artículos','CC BY-SA 4.0','https://www.wikipedia.org']]],
['Modelos 3D y libreas',[
['FlightGear y sus colaboradores','Aviones, helicópteros y libreas','GPL v2 o posterior','https://www.flightgear.org','LICENSE-modeles-GPL2.txt'],
['NASA','Estación espacial y satélites','Uso libre, con la fuente','https://nasa3d.arc.nasa.gov'],
['Zénith','Cohetes, satélites y aviones dibujados para la app','GPL v2 o posterior','https://github.com/nicolas-dev-toolbox/zenith'],
['Autor de cada modelo','Lista completa, modelo a modelo','GPL','https://github.com/nicolas-dev-toolbox/zenith/blob/main/CREDITS.md']]],
['Programas',[
['three.js','Renderizado 3D','MIT','https://threejs.org','LICENSE-three.txt'],
['noble-curves','Firma de los perfiles','MIT','https://github.com/paulmillr/noble-curves','LICENSE-noble.txt'],
['qrcode-generator','Código QR','MIT','https://github.com/kazuhikoarase/qrcode-generator','LICENSE-qrcode.txt'],
['satellite.js','Cálculo de las órbitas','MIT','https://github.com/shashwatak/satellite-js','LICENSE-satellite.js.txt']]],
['Tipografías',[
['Anybody','Títulos','OFL 1.1','https://github.com/Etcetera-Type-Co/Anybody','LICENSE-Anybody.txt'],
['B612','Tema Radar','OFL 1.1','https://github.com/polarsys/b612','LICENSE-B612.txt'],
['Schibsted Grotesk','Tema Billete','OFL 1.1','https://github.com/schibsted/schibsted-grotesk','LICENSE-schibsted-grotesk.txt'],
['League Spartan','Tema Cartel','OFL 1.1','https://github.com/theleagueof/league-spartan','LICENSE-league-spartan.txt'],
['Mona Sans','Tema Cielo','OFL 1.1','https://github.com/github/mona-sans','LICENSE-mona-sans.txt'],
['Archivo','Tema Ventanilla','OFL 1.1','https://github.com/Omnibus-Type/Archivo','LICENSE-archivo.txt'],
['Hanken Grotesk','Tema Ventanilla','OFL 1.1','https://github.com/marcologous/hanken-grotesk','LICENSE-hanken-grotesk.txt']]]];
var CO=[['Gratuita, sin publicidad','Zénith no se vende, no muestra publicidad y no contiene compras. Varios servicios son gratuitos con esa condición: no revendas la app ni hagas un uso comercial de ella.'],
['Por gusto, nunca para volar','Las posiciones vienen de voluntarios que captan las señales de los aviones. Pueden ser falsas, llegar tarde o faltar. No uses nunca Zénith para pilotar ni para cuestiones de seguridad.'],
['Lo que sale del teléfono','Tu posición redondeada a un kilómetro más o menos, enviada a los servicios de aviones, globos y tiempo para saber qué pasa. El mapa pide las imágenes del lugar mostrado. Cada servicio ve también tu dirección de internet, como cualquier sitio.'],
['Lo que se queda en el teléfono','Tu colección, tu diario, tus ajustes y tus claves. Zénith no tiene cuentas, ni servidor, ni medición de audiencia.'],
['Si creas un perfil para tus amigos','Tu apodo, tus cartas, el día en que las conseguiste y tu vitrina salen cifrados hacia relés públicos. Solo pueden leerlos quienes tienen tu enlace. Nunca tu posición, ni la hora o la distancia de un paso. «Eliminar mi perfil» pide a los relés que lo vacíen, pero uno puede guardar una copia, ilegible sin tu enlace.'],
['Borrar todo','Desinstala Zénith o borra sus datos en los ajustes de Android.'],
['Marcas','Los nombres y colores de aerolíneas y fabricantes les pertenecen. Zénith no tiene relación con ninguno.']];
function e(s){return ZENITH.esc(s)}
function page(){return'<p class="txt0">Zénith existe gracias a estos servicios y autores. Toca una línea para ver la fuente.</p>'+L.map(function(g,i){return'<h3>'+g[0]+'</h3><div class="bx grl">'+g[1].map(function(x,j){return'<button class="ln" data-cr="'+i+'.'+j+'"><span><b>'+e(x[0])+'</b><small>'+x[1]+'</small><small class="lc">'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}).join('')+'<h3>Textos de las licencias</h3><div class="bx grl">'+[].concat.apply([],L.map(function(g){return g[1]})).filter(function(x){return x[4]}).map(function(x){return'<button class="ln" data-lic="'+x[4]+'"><span><b>'+e(x[0])+'</b><small>'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}
var CHV='<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function vie(){return CO.map(function(c){return'<h3>'+c[0]+'</h3><p class="txt0">'+c[1]+'</p>'}).join('')}
function clic(ev,va){var b=ev.target.closest('[data-cr],[data-lic]');if(!b)return false;if(b.dataset.cr){var i=b.dataset.cr.split('.');N.open(L[i[0]][1][i[1]][3]);return true}
 fetch(b.dataset.lic).then(function(r){return r.text()}).then(function(t){va('licence');var p=document.getElementById('lict');if(p)p.textContent=t});return true}
return{page:page,vie:vie,clic:clic}})();
