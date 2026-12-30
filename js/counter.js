// ---------- Uitvoeringen tellen en wachttijd ----------
// Per level wordt bijgehouden hoe vaak een uitvoering is gestart (Stop geeft niets terug).
// De stand staat in localStorage, met dezelfde SHA-256-controle als het exportbestand, zodat
// een pagina-verversing niets reset en handmatig aanpassen opvalt (tellerBetrouwbaar: false).
// Net als bij het exporteren is dit tegen snel knoeien, geen echte beveiliging.
const RUN_KEY = 'doolhof-teller-v1';
const SESSION_ID = Math.random().toString(36).slice(2);
let memState = null;     // reserve als localStorage niet beschikbaar is
const monoEnd = {};      // per level: einde van de laatste uitvoering op de klok van deze pagina (negeert het verzetten van de systeemklok)
let waitTimer = null;

function writeRunState(s){
  if (!s.start) s.start = Date.now();   // moment van eerste gebruik: laat zien dat de teller is gewist
  memState = s;
  const d = JSON.stringify(s);
  try { localStorage.setItem(RUN_KEY, JSON.stringify({ d, h: sha256(HASH_SALT + 'teller' + d) })); }
  catch (e){}
}
function readRunState(){
  const fresh = () => ({ per: {}, laatste: {}, eerste: {}, begin: {}, doel: {}, klaar: {}, start: null, einde: null, bezig: null, geknoeid: false });
  let raw = null;
  try { raw = localStorage.getItem(RUN_KEY); }
  catch (e){ return memState || fresh(); }
  if (raw === null) return fresh();
  let s;
  try {
    const o = JSON.parse(raw);
    if (typeof o.d !== 'string' || o.h !== sha256(HASH_SALT + 'teller' + o.d)) throw new Error('hash');
    s = JSON.parse(o.d);
    if (!s || typeof s.per !== 'object' || s.per === null) throw new Error('vorm');
    s.laatste = s.laatste || {};
    s.eerste = s.eerste || {};
    s.begin = s.begin || {};
    s.doel = s.doel || {};
    s.klaar = s.klaar || {};
  } catch (e){
    s = fresh();
    s.geknoeid = true;
    s.einde = Date.now();     // gemanipuleerd: de teller begint opnieuw en de wachttijd gaat in
    writeRunState(s);
    return s;
  }
  // Pagina is tijdens een uitvoering ververst of gesloten: dat telt als einde van de uitvoering.
  if (s.bezig && s.bezig !== SESSION_ID){
    s.bezig = null;
    s.klaar[s.bezigLevel] = Date.now();
    writeRunState(s);
  }
  return s;
}

function runsForLevel(index){ return readRunState().per[index] || 0; }

// Een uitvoering telt alleen als het programma anders is dan bij de laatst getelde uitvoering
// van dit level. Zo kun je hetzelfde programma opnieuw bekijken (Opnieuw, dan Uitvoeren)
// zonder dat dit meetelt of de wachttijd in gaat.
function programHash(){
  return workspace ? sha256(JSON.stringify(programToText())) : null;
}
function isRepeatRun(s){
  const h = programHash();
  return h !== null && s.laatste[levelKey()] === h;
}
// Tijdstip waarop in dit level voor het eerst een blok op het werkblad is gezet (ook door importeren).
function noteFirstBlock(e){
  if (e.type !== Blockly.Events.BLOCK_CREATE || e.json?.type === 'maze_start') return;
  const s = readRunState();
  const lvl = levelKey();
  if (s.begin[lvl]) return;
  s.begin[lvl] = Date.now();
  writeRunState(s);
}
// Tijdstip waarop het doel in dit level voor het eerst is bereikt; dat is het einde van het werk.
function recordGoal(){
  const s = readRunState();
  const lvl = levelKey();
  if (s.doel[lvl]) return;
  s.doel[lvl] = Date.now();
  writeRunState(s);
}
function recordRunStart(){
  const s = readRunState();
  if (isRepeatRun(s)) return;
  const lvl = levelKey();
  s.per[lvl] = (s.per[lvl] || 0) + 1;
  s.laatste[lvl] = programHash();
  if (!s.eerste[lvl]) s.eerste[lvl] = Date.now();
  s.bezig = SESSION_ID;
  s.bezigLevel = lvl;
  writeRunState(s);
  updateRunCount();
}
function recordRunEnd(){
  const s = readRunState();
  if (s.bezig !== SESSION_ID) return;
  s.bezig = null;
  s.klaar[s.bezigLevel] = Date.now();   // de wachttijd geldt enkel voor dit level
  monoEnd[s.bezigLevel] = performance.now();
  writeRunState(s);
}

function cooldownLeft(){
  const cd = waitSeconds() * 1000;
  if (cd <= 0) return 0;
  const s = readRunState();
  if (s.bezig) return cd;          // er loopt al een uitvoering (bijvoorbeeld in een ander tabblad)
  if (isRepeatRun(s)) return 0;    // ongewijzigd programma: geen wachttijd
  const lvl = levelKey();
  const einde = Math.max(s.klaar[lvl] || 0, s.einde || 0);   // s.einde: enkel na knoeien, geldt overal
  if (!einde) return 0;
  let left = Math.min(einde + cd - Date.now(), cd);   // systeemklok teruggezet? Dan geen kortere wachttijd
  if (monoEnd[lvl] !== undefined) left = Math.max(left, monoEnd[lvl] + cd - performance.now());   // klok vooruit gezet? Telt niet
  return Math.max(0, left);
}

function updateRunCount(){
  runCountEl.textContent = 'Uitvoeringen: ' + runsForLevel(levelKey());
}
function updateRunBtn(){
  const left = isRunning ? 0 : cooldownLeft();
  runBtn.disabled = isRunning || left > 0;
  runBtn.textContent = left > 0 ? `⏳ Wacht ${Math.ceil(left / 1000)} s` : '▶ Uitvoeren';
  if (left > 0 && !waitTimer) waitTimer = setInterval(updateRunBtn, 250);
  else if (left <= 0 && waitTimer){ clearInterval(waitTimer); waitTimer = null; }
}

