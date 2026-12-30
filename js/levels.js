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
//
//  invoer (optioneel): waarmee de leerling in dit level programmeert.
//    "invoer":"blokken"  enkel blokjes
//    "invoer":"tekst"    enkel tekst
//    Laat je 'invoer' weg, dan mag de leerling zelf kiezen.
//
//  extraDoolhoven (optioneel): meer doolhoven die met hetzelfde programma opgelost
//  moeten worden. "grid" en "startDir" van het level zijn doolhof 1. Voorbeeld:
//    "extraDoolhoven":[
//      {"grid":[[0,0,0,0,0],[0,2,1,3,0],[0,0,0,0,0]],"startDir":"oost"},
//      {"grid":[[0,0,0,0,0,0],[0,2,1,1,3,0],[0,0,0,0,0,0]],"startDir":"oost"}
//    ]
// ============================================================
const LEVELS = [
  {"name":"Rechtdoor!","grid":[[0,0,0,0,0,0,0],[0,2,1,1,1,3,0],[0,0,0,0,0,0,0]],"startDir":"oost","maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Bochtje","grid":[[0,0,0,0,0],[0,0,0,3,0],[0,0,0,1,0],[0,2,1,1,0],[0,0,0,0,0]],"startDir":"oost","maxBlocks":5,"maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Draaien maar","grid":[[0,0,0,0,0,0,0],[0,2,1,1,1,3,0],[0,0,0,0,0,0,0]],"startDir":"west","maxBlocks":6,"maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Jammie!","grid":[[0,0,0,0,0,0,0],[0,2,1,1,1,3,0],[0,1,1,1,1,1,0],[0,1,1,4,1,4,0],[0,1,1,1,1,1,0],[0,1,1,4,1,4,0],[0,0,0,0,0,0,0]],"uitleg":"Er liggen kruimels van koekjes op de grond in de refter! Pari mag dan wel een robot zijn, voor koekjes heeft ze een zwak hart. Rijd eerst over de koekjes. Pas daarna mag je naar het laadstation.","startDir":"oost","maxBlocks":20,"maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Pari Party","grid":[[0,0,0,0,0,0,0,0,0,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,2,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,1,0],[0,1,1,1,1,1,1,1,3,0],[0,0,0,0,0,0,0,0,0,0]],"uitleg":"Zo tijd voor ontspanning! Ondertussen is Pari terug opgeladen. Programmeer een dansje voor Pari! Je hoeft niet te eindigen bij de oplader. Maak er vooral een mooi dansje van!","startDir":"west","maxVars":0,"blocks":["vooruit","links","rechts"]},
  {"name":"Veel vooruit","grid":[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,2,1,1,1,1,1,1,1,1,1,1,1,3,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],"uitleg":"Pari moet nu 12 stapjes vooruit zetten. Help, moet ik dan 12 vooruit blokjes onder mekaar hangen? \nNee, je krijgt een nieuwe instructie: herhaal ... keer.  Alle blokjes die je erin plaatst worden ... keer herhaald.","startDir":"oost","maxBlocks":2,"maxVars":3,"blocks":["herhaalKeer","vooruit","links","rechts"]},
  {"name":"Hoekje om","grid":[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,1,1,1,1,1,1,1,1,1,1,1,1,3,0],[0,2,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],"startDir":"noord","maxBlocks":6,"maxVars":3,"blocks":["herhaalKeer","vooruit","links","rechts"]},
  {"name":"Slalom","grid":[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,3,0],[0,1,1,1,1,1,1,1,1,1,1,1,1,1,0],[0,2,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],"startDir":"noord","maxBlocks":6,"maxVars":3,"blocks":["herhaalKeer","vooruit","links","rechts"]},
  {"name":"trapje op","grid":[[0,0,0,0,0,0,0,0,0,0,0,0,0,1,3],[0,0,0,0,0,0,0,0,0,0,0,0,1,1,0],[0,0,0,0,0,0,0,0,0,0,0,1,1,0,0],[0,0,0,0,0,0,0,0,0,0,1,1,0,0,0],[0,0,0,0,0,0,0,0,0,1,1,0,0,0,0],[0,0,0,0,0,0,0,0,1,1,0,0,0,0,0],[0,0,0,0,0,0,0,1,1,0,0,0,0,0,0],[0,0,0,0,0,0,1,1,0,0,0,0,0,0,0],[0,0,0,0,0,1,1,0,0,0,0,0,0,0,0],[0,0,0,0,1,1,0,0,0,0,0,0,0,0,0],[0,0,0,1,1,0,0,0,0,0,0,0,0,0,0],[0,0,1,1,0,0,0,0,0,0,0,0,0,0,0],[0,1,1,0,0,0,0,0,0,0,0,0,0,0,0],[0,2,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],"uitleg":"Je kan meerdere blokjes in een herhaalblok zetten. Vind jij het patroon?","startDir":"noord","maxBlocks":15,"maxVars":3,"blocks":["herhaalKeer","vooruit","links","rechts"]},
  {"name":"Toertje","grid":[[0,0,0,0,0],[0,1,1,1,0],[0,1,0,1,0],[0,2,0,1,0],[0,0,0,3,0]],"startDir":"noord","maxBlocks":5,"maxVars":3,"blocks":["herhaalKeer","vooruit","links","rechts"]},
  {"name":"spiraal","grid":[[0,0,0,0,0,0,0,0,0],[0,1,1,1,1,1,1,4,0],[0,1,0,0,0,0,0,1,0],[0,1,0,3,1,1,0,1,0],[0,1,0,0,0,1,0,1,0],[0,1,1,1,1,1,0,1,0],[0,0,0,0,0,0,0,1,0],[0,2,1,1,1,1,1,1,0],[0,0,0,0,0,0,0,0,0]],"startDir":"oost","maxBlocks":15,"maxVars":3,"blocks":["vooruit","links","rechts","herhaal","oplader","als","alsAnders","padVooruit","padLinks","padRechts","niet"]},
  {"name":"simpel?","grid":[[0,0,0,0,0,0,0,0,0,0,0],[0,1,1,1,1,1,1,1,1,1,0],[0,0,0,1,0,0,0,0,0,0,0],[0,3,1,1,1,1,1,1,1,1,0],[0,0,1,0,0,1,0,1,0,1,0],[0,0,1,0,0,1,0,1,1,1,0],[0,0,1,0,0,1,0,0,0,1,0],[0,0,1,0,0,1,0,0,0,1,0],[0,1,1,1,1,1,1,0,0,1,0],[0,0,1,0,0,1,0,0,2,1,0],[0,0,0,0,0,0,0,0,0,0,0]],"startDir":"oost","maxBlocks":10,"maxVars":3,"blocks":["vooruit","links","rechts","herhaal","oplader","alsAnders","padVooruit","padLinks","padRechts","niet"]},
  {"name":"rond punt","grid":[[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,1,1,0],[0,2,1,1,1,1,1,0,0],[0,0,0,0,0,0,1,0,0],[0,1,1,3,0,0,1,1,0],[0,1,0,1,0,0,1,0,0],[0,1,0,1,0,0,1,0,0],[0,1,1,1,1,1,4,1,0],[0,0,0,0,0,0,0,0,0]],"startDir":"oost","maxBlocks":9,"maxVars":3,"blocks":["vooruit","links","rechts","herhaal","oplader","als","alsAnders","padVooruit","padLinks","padRechts","niet"]},
  {"name":"doolhof1","grid":[[0,0,0,0,0,0,0,0,0,0,0],[0,1,1,1,0,0,3,0,0,1,0],[0,1,0,1,0,0,1,1,1,1,0],[0,1,1,1,0,0,0,1,0,0,0],[0,1,0,0,0,0,0,1,0,0,0],[0,1,0,0,1,0,0,1,0,0,0],[0,1,1,1,1,1,1,1,1,1,0],[0,0,0,0,1,0,0,0,0,1,0],[0,0,0,0,1,0,0,0,0,1,0],[0,2,1,1,1,1,1,0,0,1,0],[0,0,0,0,0,0,0,0,0,0,0]],"startDir":"oost","maxBlocks":15,"maxVars":3,"blocks":["vooruit","links","rechts","herhaal","oplader","alsAnders","padVooruit","padLinks","padRechts","niet"]},
];
// ============================================================

