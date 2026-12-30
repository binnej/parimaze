// ============================================================
//  INSTELLING: standaard wachttijd (in seconden) tussen twee uitvoeringen.
//  Per level aanpasbaar met "wacht": bv. "wacht":10 (in LEVELS of in de editor).
//  De wachttijd gaat in zodra een uitvoering eindigt (of wordt gestopt).
//  Zet op 0 om de wachttijd uit te zetten.
// ============================================================
const MIN_SECONDS_BETWEEN_RUNS = 30;
const waitSeconds = () => currentLevel?.wacht ?? MIN_SECONDS_BETWEEN_RUNS;

// ============================================================
//  PAS HIER JE EIGEN DOOLHOVEN AAN
//  0 = muur | 1 = pad | 2 = start | 3 = oplader (meerdere mag) | 4 = kruimeltje
//
//  blocks (optioneel): welke blokken de leerling in dit level mag gebruiken.
//  Laat je 'blocks' weg, dan zijn alle blokken beschikbaar.
//    Beweging: 'vooruit', 'links', 'rechts'
//    Lussen:   'herhaal' (herhaal zolang een voorwaarde waar is)
//    Logica:   'als'            (als ... doe)
//              'alsAnders'      (als ... doe ... anders)
//              'alsAndersAls'   (als-blok met vrij uitbreidbare anders-als/anders-delen)
//              'padVooruit', 'padLinks', 'padRechts'   (voorwaarden)
//              'oplader'        (voorwaarde: de muis staat op een oplader)
//              'niet'           (draait een voorwaarde om)
// ============================================================
const LEVELS = [
  {"name":"Rechtdoor!","grid":[[0,0,0,0,0,0,0],[0,2,1,1,1,3,0],[0,0,0,0,0,0,0]],"startDir":"oost","maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Bochtje","grid":[[0,0,0,0,0],[0,0,0,3,0],[0,0,0,1,0],[0,2,1,1,0],[0,0,0,0,0]],"startDir":"oost","maxBlocks":5,"maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Draaien maar","grid":[[0,0,0,0,0,0,0],[0,2,1,1,1,3,0],[0,0,0,0,0,0,0]],"startDir":"west","maxBlocks":6,"maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Jammie!","grid":[[0,0,0,0,0,0,0],[0,2,1,1,1,3,0],[0,1,1,1,1,1,0],[0,1,1,4,1,4,0],[0,1,1,1,1,1,0],[0,1,1,4,1,4,0],[0,0,0,0,0,0,0]],"uitleg":"Er liggen kruimels van koekjes op de grond in de refter! Pari mag dan wel een robot zijn, voor koekjes heeft ze een zwak hart. Rijd eerst over de koekjes. Pas daarna mag je naar het laadstation.","startDir":"oost","maxBlocks":20,"maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Pari Party","grid":[[0,0,0,0,0,0,0,0,0,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,2,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,3,0],[0,0,0,0,0,0,0,0,0,0]],"uitleg":"Zo tijd voor ontspanning! Ondertussen is Pari terug opgeladen. Programmeer een dansje voor Pari! Je hoeft niet te eindigen bij de oplader. Maak er vooral een mooi dansje van!","startDir":"west","maxVars":0,"blocks":["vooruit","links","rechts"]},
];
// ============================================================

