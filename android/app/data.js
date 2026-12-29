/* caractéristiques par type : [sièges habituels, croisière km/h, autonomie km, premier vol] (ordres de grandeur constructeur) */
var SPEC = (function () {
  var o = {};
  function a(c, s, v, r, y) {
    c.split(' ').forEach(function (k) {
      o[k] = [s, v, r, y];
    });
  }
  a('A318', '107 à 132', 829, 5750, 2002);
  a('A319', '124 à 156', 829, 6950, 1995);
  a('A320', '150 à 186', 829, 6100, 1987);
  a('A321', '185 à 230', 829, 5950, 1993);
  a('A19N', '140 à 160', 833, 6850, 2017);
  a('A20N', '165 à 194', 833, 6300, 2014);
  a('A21N', '206 à 244', 833, 7400, 2016);
  a('A332', '220 à 260', 871, 13450, 1997);
  a('A333', '250 à 300', 871, 11750, 1992);
  a('A338', '220 à 260', 871, 15100, 2018);
  a('A339', '260 à 300', 871, 13350, 2017);
  a('A346', '320 à 370', 881, 14450, 2001);
  a('A306', 'Fret', 833, 7500, 1983);
  a('A359', '300 à 350', 903, 15400, 2013);
  a('A35K', '350 à 410', 903, 16100, 2016);
  a('A388', '500 à 550', 903, 14800, 2005);
  a('BCS1', '100 à 120', 829, 6700, 2013);
  a('BCS3', '130 à 150', 829, 6700, 2015);
  a('B733', '126 à 149', 800, 4200, 1984);
  a('B737', '126 à 149', 838, 5570, 1997);
  a('B738', '162 à 189', 838, 5440, 1997);
  a('B739', '178 à 215', 838, 5460, 2000);
  a('B37M', '138 à 172', 839, 7040, 2018);
  a('B38M', '162 à 210', 839, 6480, 2016);
  a('B39M', '178 à 220', 839, 6110, 2017);
  a('B744', '416 à 524', 913, 13450, 1988);
  a('B748', '410 à 467', 914, 14320, 2010);
  a('B752', '200 à 239', 854, 7250, 1982);
  a('B763', '218 à 269', 851, 11070, 1986);
  a('B772', '305 à 400', 892, 13080, 1994);
  a('B77L', '317', 892, 15840, 2005);
  a('B773', '368 à 451', 892, 11120, 1997);
  a('B77W', '350 à 396', 892, 13650, 2003);
  a('B788', '242', 903, 13530, 2009);
  a('B789', '296', 903, 14010, 2013);
  a('B78X', '330', 903, 11730, 2017);
  a('AT72 AT75 AT76', '68 à 78', 510, 1500, 1988);
  a('DH8D', '74 à 82', 667, 2040, 1998);
  a('E170', '66 à 78', 829, 3980, 2002);
  a('E75L E75S', '76 à 88', 829, 3700, 2003);
  a('E190', '96 à 114', 829, 4540, 2004);
  a('E195', '100 à 124', 829, 4260, 2004);
  a('CRJ7', '66 à 78', 829, 2550, 1999);
  a('CRJ9', '76 à 90', 829, 2870, 2001);
  a('E145', '50', 833, 2870, 1995);
  a('MD11', 'Fret', 876, 12670, 1990);
  a('MD82', '150 à 172', 811, 3800, 1981);
  a('EC35 H135', '6 à 7', 252, 635, 1994);
  a('EC45 H145', '8 à 10', 246, 680, 1999);
  a('GAZL', '4 à 5', 264, 670, 1967);
  a('B407', '6 à 7', 246, 610, 1995);
  a('AS50', '5 à 6', 245, 660, 1974);
  a('DR40', '4', 245, 1450, 1972);
  a('C182', '4', 269, 1720, 1956);
  a('C172', '4', 226, 1190, 1955);
  a('PA28 P28A', '4', 230, 1000, 1960);
  a('SR22', '4 à 5', 339, 2170, 2000);
  a('PC12', '6 à 9', 528, 3340, 1991);
  a('C550', '6 à 8', 746, 3700, 1977);
  a('PC21', '2', 685, 1330, 2002);
  return o;
})();
/* compagnies : [nom, pays, site officiel] */
var CIE = (function () {
  var o = {};
  (
    'AFR|Air France|France|airfrance.fr;HOP|Air France Hop|France|airfrance.fr;TVF|Transavia France|France|transavia.com;TRA|Transavia|Pays-Bas|transavia.com;VOE|Volotea|Espagne|volotea.com;CCM|Air Corsica|France|aircorsica.com;EZY|easyJet|Royaume-Uni|easyjet.com;EJU|easyJet Europe|Autriche|easyjet.com;EZS|easyJet Switzerland|Suisse|easyjet.com;RYR|Ryanair|Irlande|ryanair.com;RUK|Ryanair UK|Royaume-Uni|ryanair.com;MAY|Malta Air|Malte|ryanair.com;LDA|Lauda Europe|Malte|ryanair.com;VLG|Vueling|Espagne|vueling.com;WZZ|Wizz Air|Hongrie|wizzair.com;WMT|Wizz Air Malta|Malte|wizzair.com;WUK|Wizz Air UK|Royaume-Uni|wizzair.com;' +
    'BAW|British Airways|Royaume-Uni|britishairways.com;CFE|BA CityFlyer|Royaume-Uni|britishairways.com;DLH|Lufthansa|Allemagne|lufthansa.com;CLH|Lufthansa CityLine|Allemagne|lufthansa.com;DLA|Air Dolomiti|Italie|airdolomiti.eu;EWG|Eurowings|Allemagne|eurowings.com;EWE|Eurowings Europe|Malte|eurowings.com;CFG|Condor|Allemagne|condor.com;KLM|KLM|Pays-Bas|klm.com;KLC|KLM Cityhopper|Pays-Bas|klm.com;SWR|Swiss|Suisse|swiss.com;EDW|Edelweiss Air|Suisse|flyedelweiss.com;AUA|Austrian Airlines|Autriche|austrian.com;IBE|Iberia|Espagne|iberia.com;IBS|Iberia Express|Espagne|iberiaexpress.com;ANE|Air Nostrum|Espagne|airnostrum.es;AEA|Air Europa|Espagne|aireuropa.com;ITY|ITA Airways|Italie|ita-airways.com;NOS|Neos|Italie|neosair.it;TAP|TAP Air Portugal|Portugal|flytap.com;BEL|Brussels Airlines|Belgique|brusselsairlines.com;LGL|Luxair|Luxembourg|luxair.lu;' +
    'SAS|SAS|Scandinavie|flysas.com;NOZ|Norwegian|Norvège|norwegian.com;NSZ|Norwegian Sweden|Suède|norwegian.com;FIN|Finnair|Finlande|finnair.com;ICE|Icelandair|Islande|icelandair.com;LOT|LOT|Pologne|lot.com;CSA|Czech Airlines|Tchéquie|csa.cz;CTN|Croatia Airlines|Croatie|croatiaairlines.com;EIN|Aer Lingus|Irlande|aerlingus.com;EXS|Jet2|Royaume-Uni|jet2.com;TOM|TUI Airways|Royaume-Uni|tui.co.uk;TUI|TUI fly|Allemagne|tuifly.com;VIR|Virgin Atlantic|Royaume-Uni|virginatlantic.com;AEE|Aegean|Grèce|aegeanair.com;' +
    'THY|Turkish Airlines|Turquie|turkishairlines.com;PGT|Pegasus|Turquie|flypgs.com;DAH|Air Algérie|Algérie|airalgerie.dz;TAR|Tunisair|Tunisie|tunisair.com;RAM|Royal Air Maroc|Maroc|royalairmaroc.com;MAC|Air Arabia Maroc|Maroc|airarabia.com;MSR|EgyptAir|Égypte|egyptair.com;ETH|Ethiopian Airlines|Éthiopie|ethiopianairlines.com;ELY|El Al|Israël|elal.com;MEA|Middle East Airlines|Liban|mea.com.lb;RJA|Royal Jordanian|Jordanie|rj.com;UAE|Emirates|Émirats arabes unis|emirates.com;ETD|Etihad Airways|Émirats arabes unis|etihad.com;QTR|Qatar Airways|Qatar|qatarairways.com;SVA|Saudia|Arabie saoudite|saudia.com;KAC|Kuwait Airways|Koweït|kuwaitairways.com;OMA|Oman Air|Oman|omanair.com;' +
    'AAL|American Airlines|États-Unis|aa.com;DAL|Delta Air Lines|États-Unis|delta.com;UAL|United Airlines|États-Unis|united.com;ACA|Air Canada|Canada|aircanada.com;TSC|Air Transat|Canada|airtransat.com;TAM|LATAM Brasil|Brésil|latamairlines.com;AVA|Avianca|Colombie|avianca.com;FWI|Air Caraïbes|France|aircaraibes.com;FBU|French bee|France|frenchbee.com;CRL|Corsair|France|flycorsair.com;SEY|Air Seychelles|Seychelles|airseychelles.com;SIA|Singapore Airlines|Singapour|singaporeair.com;CPA|Cathay Pacific|Hong Kong|cathaypacific.com;ANA|All Nippon Airways|Japon|ana.co.jp;JAL|Japan Airlines|Japon|jal.co.jp;KAL|Korean Air|Corée du Sud|koreanair.com;CCA|Air China|Chine|airchina.com;CES|China Eastern|Chine|ceair.com;CSN|China Southern|Chine|csair.com;CAL|China Airlines|Taïwan|china-airlines.com;EVA|EVA Air|Taïwan|evaair.com;THA|Thai Airways|Thaïlande|thaiairways.com;HVN|Vietnam Airlines|Viêt Nam|vietnamairlines.com;AIC|Air India|Inde|airindia.com;MAS|Malaysia Airlines|Malaisie|malaysiaairlines.com;QFA|Qantas|Australie|qantas.com;FDX|FedEx|États-Unis|fedex.com;UPS|UPS Airlines|États-Unis|ups.com;DHL|DHL|Allemagne|dhl.com;BCS|DHL (EAT Leipzig)|Allemagne|dhl.com;DHK|DHL Air UK|Royaume-Uni|dhl.com'
  )
    .split(';')
    .forEach(function (l) {
      var v = l.split('|');
      if (v[0] && v[3]) o[v[0]] = [v[1], v[2], v[3]];
    });
  return o;
})();
function cieName(call) {
  var a = (call || '').slice(0, 3);
  if (!/^[A-Z]{3}\d/.test(call || '')) return '';
  return CIE[a] ? CIE[a][0] : AIRLINES[a] || '';
}
/* villes : nom français */
var VILLES = (function () {
  var o = {};
  "Warsaw|Varsovie;London|Londres;Venice|Venise;Milan|Milan;Rome|Rome;Florence|Florence;Naples|Naples;Turin|Turin;Genoa|Gênes;Bologna|Bologne;Pisa|Pise;Palermo|Palerme;Catania|Catane;Cologne|Cologne;Munich|Munich;Frankfurt|Francfort;Frankfurt am Main|Francfort;Hamburg|Hambourg;Hanover|Hanovre;Nuremberg|Nuremberg;Düsseldorf|Düsseldorf;Dusseldorf|Düsseldorf;Berlin|Berlin;Dresden|Dresde;Leipzig|Leipzig;Vienna|Vienne;Salzburg|Salzbourg;Geneva|Genève;Basel|Bâle;Basel/Mulhouse|Bâle-Mulhouse;Bâle/Mulhouse|Bâle-Mulhouse;Bern|Berne;Zurich|Zurich;Zürich|Zurich;Brussels|Bruxelles;Antwerp|Anvers;Copenhagen|Copenhague;Gothenburg|Göteborg;Lisbon|Lisbonne;Barcelona|Barcelone;Seville|Séville;Sevilla|Séville;Valencia|Valence (Espagne);Alicante|Alicante;Malaga|Malaga;Málaga|Malaga;Palma De Mallorca|Palma de Majorque;Palma de Mallorca|Palma de Majorque;Palma|Palma de Majorque;Menorca|Minorque;Tenerife|Tenerife;Prague|Prague;Budapest|Budapest;Bucharest|Bucarest;Belgrade|Belgrade;Sofia|Sofia;Athens|Athènes;Thessaloniki|Thessalonique;Heraklion|Héraklion;Corfu|Corfou;Rhodes|Rhodes;Dubrovnik|Dubrovnik;Krakow|Cracovie;Kraków|Cracovie;Gdansk|Gdansk;Gdańsk|Gdansk;Katowice|Katowice;Moscow|Moscou;Saint Petersburg|Saint-Pétersbourg;Vilnius|Vilnius;Kiev|Kiev;Edinburgh|Édimbourg;Dublin|Dublin;Dublin |Dublin;Algiers|Alger;Tunis|Tunis;Marrakech|Marrakech;Marrakesh|Marrakech;Fes|Fès;Fez|Fès;Tangier|Tanger;Oujda|Oujda;Casablanca|Casablanca;Cairo|Le Caire;Tel Aviv|Tel-Aviv;Tel-aviv|Tel-Aviv;Beirut|Beyrouth;Amman|Amman;Istanbul|Istanbul;Izmir|Izmir;Antalya|Antalya;Dubai|Dubaï;Abu Dhabi|Abou Dabi;Doha|Doha;Jeddah|Djeddah;Riyadh|Riyad;Kuwait City|Koweït;New York|New York;New York City|New York;Philadelphia|Philadelphie;Montreal|Montréal;Montréal|Montréal;Quebec|Québec;Mexico City|Mexico;Havana|La Havane;Sao Paulo|São Paulo;Singapore|Singapour;Beijing|Pékin;Shanghai|Shanghai;Hong Kong|Hong Kong;Seoul|Séoul;Tokyo|Tokyo;Bangkok|Bangkok;Delhi|Delhi;New Delhi|New Delhi;Mumbai|Bombay;Nice|Nice;Marseille|Marseille;Paris|Paris;Paris (Roissy-en-France, Val-d'Oise)|Paris;Lyon|Lyon;Ajaccio|Ajaccio;Olbia (SS)|Olbia;Cagliari|Cagliari;Ibiza (Eivissa)|Ibiza;Malta|Malte;Luqa|Malte;Valletta|Malte;Larnaca|Larnaca;Reykjavik|Reykjavik"
    .split(';')
    .forEach(function (l) {
      var v = l.split('|');
      o[v[0].trim()] = v[1];
    });
  return o;
})();
function sansAcc(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/ø/g, 'o')
    .replace(/ı/g, 'i')
    .toLowerCase();
}
/* textes mal encodés par les bases d'où ils viennent (« KrakÃ³w », « AT&amp;T ») : réparés à l'entrée. Même règle dans Txt.java */
var W52 =
  '\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
function propre(s) {
  if (typeof s !== 'string' || !/[\u00c2-\u00f4&]/.test(s)) return s;
  for (var k = 0; k < 2; k++) {
    var v = s.replace(/([\u00c2-\u00df])([^\x00-\x7f])|([\u00e0-\u00ef])([^\x00-\x7f]{2})/g, function (m) {
      var b = [];
      for (var i = 0; i < m.length; i++) {
        var c = m.charCodeAt(i),
          w = W52.indexOf(m[i]);
        b.push(w >= 0 ? 128 + w : c);
      }
      if (
        b.some(function (c) {
          return c > 255;
        }) ||
        b.slice(1).some(function (c) {
          return c < 128 || c > 191;
        })
      )
        return m;
      try {
        return decodeURIComponent(
          b
            .map(function (c) {
              return '%' + c.toString(16);
            })
            .join(''),
        );
      } catch (e) {
        return m;
      }
    });
    if (v === s) break;
    s = v;
  }
  return s
    .replace(/&#(\d{2,5});/g, function (m, n) {
      return String.fromCharCode(+n);
    })
    .replace(/&(amp|quot|apos|lt|gt);/g, function (m, n) {
      return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }[n];
    });
}
/* villes accentuées par code d'aéroport (VRS Standing Data) : la bonne orthographe quand la source l'a perdue (« Malaga », « M?laga ») */
var ACC = (function () {
  var o = {};
  "AAXAraxá;ACDAcandí;ACNCiudad Acuña;ADBİzmir;ADFAdıyaman;ADZSan Andrés;AESÅlesund;AGHÄngelholm;AGPMálaga;AIRAripuanã;AJIAğrı;AKJAsahikawa / Hokkaidō;ANEAngers/Marcé;ANGAngoulême/Brie/Champniers;AOEEskişehir;APSAnápolis;APYAlto Parnaíba;ARSSanta Cruz Cabrália;ARUAraçatuba;ASCAscensión de Guarayos;ASUAsunción;AUXAraguaína;AXEXanxerê;AYGSan Vicente Del Caguán;BBTBerbérati;BBVGrand-Béréby;BCMBacău;BDUMålselv;BELBelém;BEMBossembélé;BGCBragança;BGGBingöl;BGJBorgarfjörður eystri;BGVBento Gonçalves;BGXBagé;BHABahía de Caraquez;BJABéjaïa;BJDBakkafjörður;BJFBåtsfjord;BJPBragança Paulista;BLBPanamá City;BLOBlönduós;BNNBrønnøy;BOCIsla Colón;BOOBodø;BPGBarra Do Garças;BQDBúðardalur;BSBBrasília;BSCBahía Solano;BVABeauvais/Tillé;BVGBerlevåg;BWKBrač Island;BXPBiała Podlaska;BXVBreiðdalsvík;BYCYacuíba;BYKBouaké;BYRLæsø;BZRBéziers/Vias;CBHBéchar;CBLCiudad Bolívar;CBWCampo Mourão;CCIConcórdia;CCMCriciúma;CCOPuerto López;CCXCáceres;CDJConceição Do Araguaia;CDTCastellón de la Plana;CENCiudad Obregón;CEPConcepción;CFCCaçador;CGBCuiabá;CGHSão Paulo;CHRChâteauroux/Déols;CIIAydın;CIOConcepción;CJSCiudad Juárez;CKOCornélio Procópio;CKSCarajás;CKZÇanakkale;CMFChambéry;CMGCorumbá;CNDConstanţa;CNGCognac/Châteaubernard;CNRChañaral;CPBCapurganá;CQWXiannüshan;CRZTürkmenabat;CSBCaransebeş;CTDChitré;CTQSanta Vitória Do Palmar;CUACiudad Constitución;CUCCúcuta;CULCuliacán;CUMCumaná;CUNCancún;CUOCarurú;CUPCarúpano;CVECoveñas;CZAYucatán, México;CZWCzęstochowa;DIQDivinópolis;DJUDjúpivogur;DNODianópolis;DUSDüsseldorf;EBUSaint-Étienne/Bouthéon;EGCBergerac/Roumanière;EGSEgilsstaðir;EMNNéma;ENOEncarnación;EOHMedellín;EPLÉpinal/Mirecourt;EPUPärnu;ERNEirunepé;EUMNeumünster;EUNEl Aaiún;EVXÉvreux/Fauville;EYLYélimané;EZSElazığ;FAGFagurhólsmýri;FASFáskrúðsfjörður;FBEFrancisco Beltrão;FDAFundación;FDEFørde;FEJFeijó;FELFürstenfeldbruck;FLNFlorianópolis;FMOMünster;FNINîmes/Garons;FRKFrégate Island;FRLForlì;FROFlorø;FTUTôlanaro;GAEGabès;GAOGuantánamo;GDNGdańsk;GEANouméa;GELSanto Ângelo;GEVGällivare;GGJGuaíra;GHAGhardaïa;GHVBrașov;GJMGuajará-Mirim;GJRGjögur;GKDGökçeada;GLJGarzón;GMSUberlândia;GNYŞanlıurfa;GRUSão Paulo;GRYGrímsey;GSJPuerto San José;GTIRügen;GTWHolešov;GUJGuaratinguetá;GUMHagåtña, Guam International Airport;GUTGütersloh;GUUGrundarfjörður;GVXGävle / Sandviken;GYAGuayaramerín;GYNGoiânia;GZGGarzê;HAUKarmøy;HEIBüsum;HEVGibraleón;HFSRåda;HLOOnundarfjörður;HOVØrsta;HUUHuánuco;HVGHonningsvåg;HVKHólmavík;IAMAménas;IASIaşi;IBEIbagué;IDOCristalândia;IDYÎle d'Yeu;IFJÍsafjörður;IGDIğdır;IGOChigorodó;IGUFoz Do Iguaçu;IIAInis Meáin;IJUIjuí;ILPÎle des Pins;ILZŽilina;INQInis Oírr;IORInis Mór;IOSIlhéus;IOUÎle Ouen;IPGSanto Antônio Do Içá;IPUIpiaú;IQAHīt;IREIrecê;JAEJaén;JCBJoaçaba;JCLČeské Budějovice;JDRSão João Del Rei;JEQJequié;JIAJuína;JJIJuanjuí;JKGJönköping;JMRMaricá;JNAJanuária;JPAJoão Pessoa;JPRJi-Paraná;JQEJaqué;JTNItanhaém;JYVJyväskylän Maalaiskunta;KCMKahramanmaraş;KCOİzmit;KDJN'Djolé;KDLKärdla;KEDKaédi;KEFReykjavík;KFZKukës;KGGKédougou;KKJKitakyūshū;KLEKaélé;KLJKlaipėda;KLUKlagenfurt am Wörthersee;KNAViña Del Mar;KNQKoné;KRFKramfors / Sollefteå;KRKKraków;KSCKošice;KUOKuopio / Siilinjärvi;KVBSkövde;KZRKütahya;LBCLübeck;LBIAlbi/Le Séquestre;LBRLábrea;LCJŁódź;LDETarbes/Lourdes/Pyrénées;LDKLidköping;LECLençóis;LEIAlmería;LENLeón;LEUMontferrer / Castellbò;LFRLa Fría;LFWLomé;LGGLiège;LLALuleå;LLVLüliang;LPILinköping;LPXLiepāja;LQMPuerto Leguízamo;LRHLa Rochelle/Île de Ré;LRTLorient/Lann/Bihoué;LSPParaguaná;LSZLošinj;LTTLa Môle;LZCLázaro Cárdenas;MABMarabá;MBKMatupá;MBZMaués;MCPMacapá;MCUMontluçon/Guéret;MCZMaceió;MEAMacaé;MEEMaré;MENMende/Brénoux;MGFMaringá;MGLMönchengladbach;MGNMagangué;MHWEl Bañado;MIDMérida;MIIMarília;MKAMariánské Lázně;MLEMalé;MMBŌzora;MMPLimón;MMXMalmö;MNXManicoré;MOLÅrø;MQHMinaçu;MQKSan Matías;MRDMérida;MRRMacará;MSKPuerto Gaitán;MSRMuş;MTBMontelíbano;MTRMontería;MTTMinatitlán;MVFMossoró;MVPMitú;MXVMörön;MZBMocímboa da Praia;MZTMazatlán;NAVNevşehir;NDLN'Délé;NGEN'Gaoundéré;NITNiort/Souché;NORNorðfjörður;NOUNouméa;NQLNiquelândia;NQUNuquí;NRKNorrköping;NSIYaoundé;NUENürnberg;NVPNovo Aripuanã;NYOStockholm / Nyköping;OBIÓbidos;OBSAubenas/Ardèche Méridional;OCVOcaña;ODBCórdoba;ODJOuanda Djallé;OERÖrnsköldsvik;OFJÓlafsfjörður;OHRWyk auf Föhr;OLAØrland;OLCSão Paulo De Olivença;ONXColón;OPAKópasker;ORAOrán;ORBÖrebro;OREOrléans/Bricy;ORXOriximiná;OSDÖstersund;OUZZouérate;OVDRanón;OZPMorón;PBBParanaíba;PCPPríncipe Island;PCRPuerto Carreño;PDAPuerto Inírida;PEFPeenemünde;PEHPehuajó;PEVPécs-Pogány;PGXPérigueux/Bassillac;PHBParnaíba;PMGPonta Porã;PNGParanaguá;PNVPanevėžys;POIPotosí;PONPoptún;POOPoços De Caldas;POVPrešov;POZPoznań;PPEPuerto Peñasco;PPNPopayán;PRMPortimão;PRVPřerov;PSVPresidencia Roque Sáenz Peña;PSZPuerto Suárez;PTPPointe-à-Pitre Le Raizet;PUFPau/Pyrénées (Uzein);PUUPuerto Asís;PVIParanavaí;PZYPiešťany;QBQBesançon/La Vèze;QGCLençóis Paulista;QGYGyőr;QHPTaubaté;QIDTrês Corações;QIEIstres/Le Tubé;QNVNova Iguaçu;QNXMâcon/Charnay;QOJSão Borja;QROQuerétaro;QSCSão Carlos;QSFSétif;QSNSan Nicolás;QVBUnião Da Vitória;QVPAvaré;QYYBiałystok;RAORibeirão Preto;RBORoboré;RDCRedenção;REBLärz;RETRøst;RFARafaï;RFNRaufarhöfn;RHAReykhólar;RIHRío Hato;RJLLogroño;RMOChişinău;RNNRønne;ROORondonópolis;RRSRøros;RVKRørvik;RYNRoyan/Médis;RZERzeszów;RZVYeşilköy, Pazar;SAKSauðárkrókur;SAOSão Paulo;SBBSanta Bárbara;SBJSão Mateus;SCNSaarbrücken;SCRRörbäcksnäs;SCYSan Cristóbal;SDHSanta Rosa de Copán;SDLSundsvall/ Härnösand;SEYSélibaby;SFCSt-François;SFLSão Filipe;SFQŞanlıurfa;SFTSkellefteå;SGDSønderborg;SJBSan Joaquín;SJDSan José del Cabo;SJESan José Del Guaviare;SJKSão José Dos Campos;SJLSão Gabriel Da Cachoeira;SJPSão José Do Rio Preto;SJSSan José de Chiquitos;SJYSeinäjoki / Ilmajoki;SLDSliač;SLPSan Luis Potosí;SLZSão Luís;SMGSanta María;SMSÎle Sainte-Marie;SNEPreguiça;SOBSármellék;SOJSørkjosen;SOMSan Tomé;SOOSöderhamn;SPYSan Pédro;SQMSão Miguel Do Araguaia;SQQŠiauliai;SQXSão Miguel Do Oeste;SQYSão Lourenço Do Sul;SRDSan Ramón / Mamoré;SSOSão Lourenço;SSZGuarujá;STASkjern / Ringkøbing;STMSantarém;SVFSavé;SVISan Vicente Del Caguán;SVJSvolvær;SVZSan Antonio del Táchira;SXOSão Félix Do Araguaia;SXXSão Félix Do Xingu;SYKStykkishólmur;TAZDaşoguz;TECTelêmaco Borba;TEETébessi;TEQÇorlu;TEYÞingeyri;TFFTefé;TFLTeófilo Otoni;TGMTârgu Mureş;TGQTangará Da Serra;TGZTuxtla Gutiérrez;THDSao Vàng;THNTrollhättan;TIBTibú;TJLTrês Lagoas;TLEToliara (Tuléar), Madagascar;TLUTolú;TLZCatalão;TMSSão Tomé;TMTOriximiná;TOSTromsø;TRCTorreón;TRQTarauacá;TSRTimişoara;TUATulcán;TURTucuruí;TZRTaszár;UDIUberlândia;UHEUherské Hradiště;UIBQuibdó;ULQTuluá;UMEUmeå;UNRÖndörkhaan;URCÜrümqi;URORouen/Vallée de Seine;USQUşak;UVEOuvéa;UZCUžice;VALValença;VAPViña Del Mar;VAWVardø;VDCVitória Da Conquista;VDSVadsø;VGZVilla Garzón;VIGEl Vigía;VIXVitória;VIYVillacoublay/Vélizy;VPNVopnafjörður;VRYVærøy;VSTStockholm / Västerås;VXESão Pedro;VXOVäxjö;WPBPort Bergé;WROWrocław;XAPChapecó;XASAlès/Deaux;XAUSaúl;XCBCambrai/Épinoy;XCRChâlons/Vatry;XCZCharleville-Mézières;XMEMaubeuge/Élesmes;XMFMontbéliard/Courcelles;XSJPéronne/Saint-Quentin;XWPHässleholm;XZAZabré;YAOYaoundé;YDODolbeau-St-Félicien;YGLLa Grande Rivière;YGPGaspé;YGRÎles-de-la-Madeleine;YHUMontréal;YKOYüksekova;YLEWhatì;YMXMontréal;YRAGamètì;YRIRivière-du-Loup;YRQTrois-Rivières;YTMRivière Rouge;YULMontréal;YWJDéline;YZVSept-Îles;ZCOAraucanía;ZFUArujá;ZLTLa Tabatière;ZQWZweibrücken;ZRHZürich;ZTBTête-à-la-Baleine"
    .split(';')
    .forEach(function (z) {
      o[z.slice(0, 3)] = z.slice(3);
    });
  return o;
})();
function ville(n, code) {
  n = propre(String(n || ''))
    .replace(/[\u00a0\s]+/g, ' ')
    .trim();
  if (ACC[code] && (!n || /[\ufffd?]/.test(n) || sansAcc(ACC[code]) === sansAcc(n))) n = ACC[code];
  if (LG === 'fr' && VILLES[n]) return VILLES[n];
  var s = n.replace(/\s*[\(\/,].*$/, '').trim();
  return (LG === 'fr' && VILLES[s]) || s || n;
}

/* types réellement exploités (ou récemment) par compagnie : le hangar ne propose pas d'appareil qu'elle n'a pas */
var FLEET = {};
'AFR A318 A319 A320 A321 A332 B772 B77W;EZY A319 A320 A20N A21N;EJU A319 A320 A20N A21N;EZS A319 A320 A20N;RYR B738 B38M;RUK B738;MAY B738 B38M;LDA A320;WZZ A320 A20N A321 A21N;WMT A320 A20N A321 A21N;WUK A320 A21N;BAW A319 A320 A20N A321 A21N B772 B77W;DLH A319 A320 A20N A321 A21N A333 B744 B748 B789;CLH A319;DLA E195;EWG A319 A320 A20N A321 A21N;EWE A319 A320;CFG A320 A20N A321 A21N;KLM A332 A333 B737 B738 B772 B77W B789 B78X;KLC E190;SWR A320 A20N A321 A21N A333 B77W;EDW A320;AUA A320 A20N A321;IBE A319 A320 A20N A321 A21N A332 A333;IBS A320 A21N;AEA A332 B788;NOS B738 B38M;TAP A319 A320 A20N A321 A21N A332;LGL DH8D;SAS A319 A320 A20N A321 A21N;FIN A319 A320 A321 E190;ICE B752 B763;LOT B738 B38M E170 E195;CSA A320;CTN A319 A320;EIN A320 A20N A321 A21N;EXS B738;TOM B738 B38M B788 B789;TUI B738 B38M;VIR B789;THY A319 A320 A321 A21N A332 A333 B738 B38M B77W B789;PGT A320 A20N A21N;RAM B738 B38M;MSR A332 B738 B77W;ETH B738 B38M B763 B77L;ELY B772;MEA A332;UAE B77L B77W;ETD B78X;QTR A320 A332 A333 B77L B77W;SVA B77W B78X;KAC A338;AAL A319 A320 A321 A21N B738 B38M B772 B77W B788;DAL A319 A320 A321 A21N A332 B738 B752 B763;UAL B737 B738 B38M B752 B763 B772 B788 B789 B78X;ACA A320 A321 B77L B77W B788;TSC A332;TAM A319 A320 A20N A321;AVA A319 A320 A20N;SEY A320 A20N;SIA B77W;CPA A333 B77W;ANA A320 A20N A321 A21N B763 B772 B77W;JAL B763 B77W;KAL A332 B738 B38M B748 B772 B77L;CCA A319 A320 A20N A321 A21N A332 B748 B77W;CES A319 A320 A20N A321 A21N A332 B77W;CSN A332 B77L B77W;CAL B738;EVA A333 B77W B78X;THA B772 B77W;AIC B77W B788;MAS A332 A333;QFA A332 A333 B738 DH8D;FDX AT75 B763;UPS B744 B748 B763;DHL B763;BCS B763;DHK B763'
  .split(';')
  .forEach(function (l) {
    var v = l.split(' ');
    FLEET[v[0]] = v.slice(1);
  });
Object.keys(CIE).forEach(function (a) {
  AIRLINES[a] = CIE[a][0];
});
