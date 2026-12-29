/* Crédits, licences et vie privée (Réglages). Une ligne = [nom, à quoi ça sert, licence ou condition, adresse]. Toute nouvelle source doit être ajoutée ici. */
var Credits=(function(){
var L=[['Aviões ao vivo',[
['adsb.fi','Posição dos aviões','Uso pessoal, não comercial','https://adsb.fi'],
['FlyItalyADSB','Posição dos aviões, com a sua chave','CC BY-SA 4.0','https://flyitalyadsb.com'],
['adsb.lol','Posição dos aviões','ODbL 1.0','https://adsb.lol'],
['OpenSky Network','Posição dos aviões','Pesquisa e uso não comercial','https://opensky-network.org'],
['AvioADSB','Posição dos aviões','CC BY-NC 4.0','https://avioadsb.org'],
['Open Glider Network','Planadores e balões','ODbL 1.0','https://www.glidernet.org'],
['SondeHub','Balões-sonda','CC BY-SA 2.0','https://sondehub.org']]],
['Identificação e rotas',[
['adsbdb','Modelo, companhia e rota','Acesso livre','https://www.adsbdb.com'],
['hexdb.io','Modelo, de reserva','Acesso livre','https://hexdb.io'],
['VRS Standing Data','Rotas, tipos e companhias','Acesso livre','https://github.com/vradarserver/standing-data'],
['OpenFlights','Antigos nomes das companhias','Open Database License','https://openflights.org/data'],
['tar1090-db, Mictronics','Número de aeronaves, para a raridade','Base comunitária pública','https://github.com/wiedehopf/tar1090-db']]],
['Espaço, clima e mapa',[
['CelesTrak','Órbitas e registro dos satélites','Acesso livre','https://celestrak.org'],
['SatNOGS DB','Operador dos satélites','CC BY-SA 4.0','https://db.satnogs.org'],
['Open-Meteo','Clima','CC BY 4.0, uso não comercial','https://open-meteo.com'],
['Esri, Vantor, Earthstar Geographics','Imagens de satélite e nomes de lugares','Com a comunidade SIG','https://www.esri.com'],
['IGN Géoplateforme','Imagens de satélite, de reserva','Licence Ouverte 2.0','https://geoservices.ign.fr']]],
['Amigos',[
['Relays Nostr','Transporte dos perfis, criptografados','damus.io, primal.net, ditto.pub, coinos.io, nos.lol, offchain.pub','https://nostr.com']]],
['Fotos e textos',[
['Planespotters.net','Foto da aeronave exata','Foto do autor, citado sob a imagem','https://www.planespotters.net'],
['Wikimedia Commons','Fotos','Licença de cada foto, autor citado','https://commons.wikimedia.org'],
['Wikipédia','Fotos e artigos','CC BY-SA 4.0','https://www.wikipedia.org']]],
['Modelos 3D e pinturas',[
['FlightGear e colaboradores','Aviões, helicópteros e pinturas','GPL v2 ou posterior','https://www.flightgear.org','LICENSE-modeles-GPL2.txt'],
['NASA','Estação espacial e satélites','Uso livre, com a fonte citada','https://nasa3d.arc.nasa.gov'],
['Zénith','Foguetes, satélites e aviões desenhados para o app','GPL v2 ou posterior','https://github.com/nicolas-dev-toolbox/zenith'],
['Autor de cada modelo','Lista completa, modelo a modelo','GPL','https://github.com/nicolas-dev-toolbox/zenith/blob/main/CREDITS.md']]],
['Programas',[
['three.js','Renderização 3D','MIT','https://threejs.org','LICENSE-three.txt'],
['noble-curves','Assinatura dos perfis','MIT','https://github.com/paulmillr/noble-curves','LICENSE-noble.txt'],
['qrcode-generator','Código QR','MIT','https://github.com/kazuhikoarase/qrcode-generator','LICENSE-qrcode.txt'],
['satellite.js','Cálculo das órbitas','MIT','https://github.com/shashwatak/satellite-js','LICENSE-satellite.js.txt']]],
['Fontes',[
['Anybody','Títulos','OFL 1.1','https://github.com/Etcetera-Type-Co/Anybody','LICENSE-Anybody.txt'],
['B612','Tema Radar','OFL 1.1','https://github.com/polarsys/b612','LICENSE-B612.txt'],
['Schibsted Grotesk','Tema Bilhete','OFL 1.1','https://github.com/schibsted/schibsted-grotesk','LICENSE-schibsted-grotesk.txt'],
['League Spartan','Tema Pôster','OFL 1.1','https://github.com/theleagueof/league-spartan','LICENSE-league-spartan.txt'],
['Mona Sans','Tema Céu','OFL 1.1','https://github.com/github/mona-sans','LICENSE-mona-sans.txt'],
['Archivo','Tema Janela','OFL 1.1','https://github.com/Omnibus-Type/Archivo','LICENSE-archivo.txt'],
['Hanken Grotesk','Tema Janela','OFL 1.1','https://github.com/marcologous/hanken-grotesk','LICENSE-hanken-grotesk.txt']]]];
var CO=[['Gratuito, sem anúncios','O Zénith não é vendido, não mostra anúncios e não contém compras. Vários serviços são gratuitos com essa condição: não revenda o app nem faça uso comercial dele.'],
['Por prazer, nunca para voar','As posições vêm de voluntários que captam os sinais dos aviões. Podem estar erradas, atrasadas ou faltar. Nunca use o Zénith para pilotar nem para questões de segurança.'],
['O que sai do telefone','A sua posição arredondada a cerca de um quilômetro, enviada aos serviços de aviões, balões e clima para saber o que passa. O mapa pede as imagens do lugar mostrado. Cada serviço também vê o seu endereço de internet, como qualquer site.'],
['O que fica no telefone','A sua coleção, o seu diário, os seus ajustes e as suas chaves. O Zénith não tem conta, nem servidor, nem medição de audiência.'],
['Se você criar um perfil para os seus amigos','O seu apelido, as suas cartas, o dia em que as conseguiu e a sua vitrine vão criptografados para relays públicos. Só quem tem o seu link pode lê-los. Nunca a sua posição, nem a hora ou a distância de uma passagem. “Excluir meu perfil” pede aos relays que o esvaziem, mas um relay pode guardar uma cópia, ilegível sem o seu link.'],
['Limpar tudo','Desinstale o Zénith ou apague os dados nas configurações do Android.'],
['Marcas','Os nomes e as cores das companhias e dos fabricantes pertencem a eles. O Zénith não tem ligação com nenhum.']];
function e(s){return ZENITH.esc(s)}
function page(){return'<p class="txt0">O Zénith existe graças a estes serviços e autores. Toque em uma linha para ver a fonte.</p>'+L.map(function(g,i){return'<h3>'+g[0]+'</h3><div class="bx grl">'+g[1].map(function(x,j){return'<button class="ln" data-cr="'+i+'.'+j+'"><span><b>'+e(x[0])+'</b><small>'+x[1]+'</small><small class="lc">'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}).join('')+'<h3>Textos das licenças</h3><div class="bx grl">'+[].concat.apply([],L.map(function(g){return g[1]})).filter(function(x){return x[4]}).map(function(x){return'<button class="ln" data-lic="'+x[4]+'"><span><b>'+e(x[0])+'</b><small>'+x[2]+'</small></span>'+CHV+'</button>'}).join('')+'</div>'}
var CHV='<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function vie(){return CO.map(function(c){return'<h3>'+c[0]+'</h3><p class="txt0">'+c[1]+'</p>'}).join('')}
function clic(ev,va){var b=ev.target.closest('[data-cr],[data-lic]');if(!b)return false;if(b.dataset.cr){var i=b.dataset.cr.split('.');N.open(L[i[0]][1][i[1]][3]);return true}
 fetch(b.dataset.lic).then(function(r){return r.text()}).then(function(t){va('licence');var p=document.getElementById('lict');if(p)p.textContent=t});return true}
return{page:page,vie:vie,clic:clic}})();
