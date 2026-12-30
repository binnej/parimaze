const DIR = { noord: 0, oost: 1, zuid: 2, west: 3 };
const DELTAS = [ {dr:-1,dc:0}, {dr:0,dc:1}, {dr:1,dc:0}, {dr:0,dc:-1} ];
const TILE = 46;
const MAX_ACTIONS = 3000;
const MAX_LOOP_CHECKS = 5000;

class MazeStop extends Error {}
class MazeLimit extends Error {}

let workspace = null;
let currentLevel = null;
let startRow, startCol, startDirNum;
let simState, actions, steps, idle, reachedGoal, crashed;
let limitOn = false;   // alleen bij het narekenen (export) geldt een maximum aantal stappen
const GeneratorFunction = Object.getPrototypeOf(function*(){}).constructor;
const footKeys = new Set();
let animTimer = null;

const levelSelect = document.getElementById('levelSelect');
const runBtn = document.getElementById('runBtn');
const stopBtn = document.getElementById('stopBtn');
const speedSlider = document.getElementById('speedSlider');
const speedLabel = document.getElementById('speedLabel');
const messageEl = document.getElementById('message');
const blockCountEl = document.getElementById('blockCount');
const blockCountTopEl = document.getElementById('blockCountTop');
const runCountEl = document.getElementById('runCount');
const svg = document.getElementById('mazeSvg');

// ---------- Custom blokken ----------
// Het vaste startblok: enkel wat hieraan hangt, wordt uitgevoerd.
Blockly.Blocks['maze_start'] = { init: function(){
  this.jsonInit({ message0:"▶ start", nextStatement:null, colour:"#2E9D6B", tooltip:"Hang je blokken hieronder. Losse blokken doen niets." });
  this.setDeletable(false);
  this.setMovable(false);
  this.contextMenu = false;
}};
Blockly.JavaScript.forBlock['maze_start'] = () => '';
const findStart = () => workspace.getBlocksByType('maze_start', false)[0];
const startChain = () => findStart()?.getNextBlock() || null;
// Zorgt voor het startblok. Oudere bestanden zonder startblok: hun stapels worden eronder gehangen.
function ensureStart(){
  if (findStart()) return;
  const stacks = workspace.getTopBlocks(true).filter(b => b.previousConnection);
  const start = workspace.newBlock('maze_start');
  start.initSvg(); start.render(); start.moveBy(30, 30);
  let end = start;
  stacks.forEach(b => {
    end.nextConnection.connect(b.previousConnection);
    for (end = b; end.getNextBlock(); end = end.getNextBlock());
  });
}
Blockly.Blocks['maze_move_forward'] = { init: function(){
  this.jsonInit({ message0:"ga vooruit", previousStatement:null, nextStatement:null,
    colour:"#2F7FB5", tooltip:"Beweeg één stap in de richting waar je naar kijkt." });
}};
Blockly.Blocks['maze_turn_left'] = { init: function(){
  this.jsonInit({ message0:"draai links ↺", previousStatement:null, nextStatement:null,
    colour:"#2F7FB5", tooltip:"Draai 90° naar links." });
}};
Blockly.Blocks['maze_turn_right'] = { init: function(){
  this.jsonInit({ message0:"draai rechts ↻", previousStatement:null, nextStatement:null,
    colour:"#2F7FB5", tooltip:"Draai 90° naar rechts." });
}};
Blockly.Blocks['maze_repeat_while'] = { init: function(){
  this.jsonInit({
    message0:"herhaal zolang %1 %2 %3",
    args0:[{type:"input_value", name:"COND", check:"Boolean"},{type:"input_dummy"},{type:"input_statement", name:"DO"}],
    previousStatement:null, nextStatement:null, colour:"#D98E2B",
    tooltip:"Herhaalt de blokken erin, zolang de voorwaarde waar is." });
}};
Blockly.Blocks['maze_on_charger'] = { init: function(){
  this.jsonInit({ message0:"oplader?", output:"Boolean", colour:"#2E9D6B", tooltip:"Waar als de muis op een oplader staat." });
}};
Blockly.Blocks['maze_path_forward'] = { init: function(){
  this.jsonInit({ message0:"pad recht vooruit?", output:"Boolean", colour:"#2E9D6B" });
}};
Blockly.Blocks['maze_path_left'] = { init: function(){
  this.jsonInit({ message0:"pad naar links?", output:"Boolean", colour:"#2E9D6B" });
}};
Blockly.Blocks['maze_path_right'] = { init: function(){
  this.jsonInit({ message0:"pad naar rechts?", output:"Boolean", colour:"#2E9D6B" });
}};

Blockly.JavaScript.forBlock['maze_move_forward'] = () => 'moveForward();\nyield;\n';
Blockly.JavaScript.forBlock['maze_turn_left'] = () => 'turnLeft();\nyield;\n';
Blockly.JavaScript.forBlock['maze_turn_right'] = () => 'turnRight();\nyield;\n';
Blockly.JavaScript.forBlock['maze_repeat_while'] = function(block){
  const cond = Blockly.JavaScript.valueToCode(block, 'COND', Blockly.JavaScript.ORDER_NONE) || 'false';
  const body = Blockly.JavaScript.statementToCode(block, 'DO');
  return 'while ((loopCheck(), ' + cond + ')) {\n' + body + '}\n';
};
Blockly.JavaScript.forBlock['maze_on_charger'] = () => ['onCharger()', Blockly.JavaScript.ORDER_FUNCTION_CALL];
Blockly.JavaScript.forBlock['maze_path_forward'] = () => ['pathForward()', Blockly.JavaScript.ORDER_FUNCTION_CALL];
Blockly.JavaScript.forBlock['maze_path_left'] = () => ['pathLeft()', Blockly.JavaScript.ORDER_FUNCTION_CALL];
Blockly.JavaScript.forBlock['maze_path_right'] = () => ['pathRight()', Blockly.JavaScript.ORDER_FUNCTION_CALL];

const memOptions = () => Array.from({ length: Math.max(1, maxVars(currentLevel)) }, (_, i) => ['geheugen' + (i + 1), String(i + 1)]);
const memField = () => new Blockly.FieldDropdown(memOptions);
Blockly.Blocks['maze_repeat_times'] = { init: function(){
  this.appendValueInput('TIMES').setCheck('Number').appendField('herhaal');
  this.appendDummyInput().appendField('keer');
  this.appendStatementInput('DO');
  this.setInputsInline(true); this.setPreviousStatement(true); this.setNextStatement(true); this.setColour('#D98E2B');
}};
Blockly.Blocks['maze_mem_set'] = { init: function(){
  this.appendValueInput('VALUE').setCheck('Number').appendField('zet').appendField(memField(), 'VAR').appendField('op');
  this.setPreviousStatement(true); this.setNextStatement(true); this.setColour('#8A5BB5');
}};
[['maze_mem_add','verhoog'], ['maze_mem_sub','verlaag']].forEach(([type, word]) => {
  Blockly.Blocks[type] = { init: function(){
    this.appendDummyInput().appendField(word).appendField(memField(), 'VAR').appendField('met 1');
    this.setPreviousStatement(true); this.setNextStatement(true); this.setColour('#8A5BB5');
  }};
});
Blockly.Blocks['maze_mem_get'] = { init: function(){
  this.appendDummyInput().appendField(memField(), 'VAR');
  this.setOutput(true, 'Number'); this.setColour('#8A5BB5');
}};
const jsGen = Blockly.JavaScript;
const memRef = b => 'mem[' + Number(b.getFieldValue('VAR')) + ']';
let loopNr = 0;
jsGen.forBlock['maze_repeat_times'] = b => {
  const n = 'n' + (++loopNr), times = jsGen.valueToCode(b, 'TIMES', jsGen.ORDER_NONE) || '0';
  return `for (let ${n} = Math.floor(${times}); ${n} > 0; ${n}--) {\nloopCheck();\n${jsGen.statementToCode(b, 'DO')}}\n`;
};
jsGen.forBlock['maze_mem_set'] = b => `${memRef(b)} = ${jsGen.valueToCode(b, 'VALUE', jsGen.ORDER_NONE) || '0'};\n`;
jsGen.forBlock['maze_mem_add'] = b => `${memRef(b)} = (${memRef(b)} || 0) + 1;\n`;
jsGen.forBlock['maze_mem_sub'] = b => `${memRef(b)} = (${memRef(b)} || 0) - 1;\n`;
jsGen.forBlock['maze_mem_get'] = b => [`(${memRef(b)} || 0)`, jsGen.ORDER_ATOMIC];

// Nederlandse teksten voor het "als ... doe"-blok
Object.assign(Blockly.Msg, {
  LOGIC_NEGATE_TITLE: 'niet %1', LOGIC_NEGATE_TOOLTIP: 'Waar als de voorwaarde niet waar is, en andersom.',
  CONTROLS_IF_MSG_IF: 'als', CONTROLS_IF_MSG_THEN: 'doe', CONTROLS_IF_MSG_ELSE: 'anders', CONTROLS_IF_MSG_ELSEIF: 'anders als',
  CONTROLS_IF_IF_TITLE_IF: 'als', CONTROLS_IF_ELSEIF_TITLE_ELSEIF: 'anders als', CONTROLS_IF_ELSE_TITLE_ELSE: 'anders',
  CONTROLS_IF_TOOLTIP_1: 'Als de voorwaarde waar is, voer dan de blokken uit.',
  CONTROLS_IF_TOOLTIP_2: 'Als de voorwaarde waar is, voer dan het eerste deel uit. Anders voer je het tweede deel uit.',
  CONTROLS_IF_TOOLTIP_3: 'Als de eerste voorwaarde waar is, voer dan het eerste deel uit. Anders, als de tweede voorwaarde waar is, voer je het tweede deel uit.',
  CONTROLS_IF_TOOLTIP_4: 'Voert het deel uit van de eerste voorwaarde die waar is. Is geen enkele waar, dan volgt het laatste "anders"-deel.',
  CONTROLS_IF_IF_TOOLTIP: 'Voeg delen toe, verwijder of herschik ze om dit "als"-blok aan te passen.',
  CONTROLS_IF_ELSEIF_TOOLTIP: 'Voeg een extra voorwaarde toe aan het "als"-blok.',
  CONTROLS_IF_ELSE_TOOLTIP: 'Voeg een laatste "anders"-deel toe aan het "als"-blok.',
});

// Donker werkblad passend bij het doolhof
const DOOLHOF_THEME = Blockly.Theme.defineTheme('doolhof', {
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#1A2838',
    toolboxBackgroundColour: '#142030',
    toolboxForegroundColour: '#E4EEF6',
    flyoutBackgroundColour: '#223347',
    flyoutForegroundColour: '#E4EEF6',
    flyoutOpacity: 1,
    scrollbarColour: '#4A6580',
    scrollbarOpacity: 0.6,
    insertionMarkerColour: '#FFFFFF',
    insertionMarkerOpacity: 0.3,
    cursorColour: '#27D3F5',
  },
});

// Alle beschikbare blokken, ingedeeld in categorieën. Per level kiest 'blocks' er een deel uit.
const TOOLBOX_CATEGORIES = [
  { name:"Beweging", colour:"#2F7FB5", items:['vooruit','links','rechts'] },
  { name:"Lussen",   colour:"#D98E2B", items:['herhaalKeer','herhaal'] },
  { name:"Geheugen", colour:"#8A5BB5", items:['geheugenZet','geheugenPlus','geheugenMin','geheugen'] },
  { name:"Logica",   colour:"#2E9D6B", items:['als','alsAnders','alsAndersAls','padVooruit','padLinks','padRechts','oplader','niet'] },
];
const TOOLBOX_BLOCKS = {
  herhaalKeer:  { kind:"block", type:"maze_repeat_times", inputs:{ TIMES:{ shadow:{ type:"math_number", fields:{ NUM:3 } } } } },
  geheugenZet:  { kind:"block", type:"maze_mem_set", inputs:{ VALUE:{ shadow:{ type:"math_number", fields:{ NUM:0 } } } } },
  geheugenPlus: { kind:"block", type:"maze_mem_add" },
  geheugenMin:  { kind:"block", type:"maze_mem_sub" },
  geheugen:     { kind:"block", type:"maze_mem_get" },
  vooruit:      { kind:"block", type:"maze_move_forward" },
  links:        { kind:"block", type:"maze_turn_left" },
  rechts:       { kind:"block", type:"maze_turn_right" },
  herhaal:      { kind:"block", type:"maze_repeat_while" },
  oplader:      { kind:"block", type:"maze_on_charger" },
  als:          { kind:"block", type:"controls_if" },
  alsAnders:    { kind:"block", type:"controls_if", extraState:{ hasElse:true } },
  alsAndersAls: { kind:"block", type:"controls_if", extraState:{ elseIfCount:1, hasElse:true } },
  padVooruit:   { kind:"block", type:"maze_path_forward" },
  padLinks:     { kind:"block", type:"maze_path_left" },
  padRechts:    { kind:"block", type:"maze_path_right" },
  niet:         { kind:"block", type:"logic_negate" },
};
const ALL_BLOCK_KEYS = Object.keys(TOOLBOX_BLOCKS);

const maxVars = level => level.maxVars ?? 3;
const isCounted = b => !b.isShadow() && b.type !== 'maze_start';
const countBlocks = () => workspace.getAllBlocks(false).filter(isCounted).length;
function allowedBlocks(level){
  return new Set((level.blocks || ALL_BLOCK_KEYS).filter(k => maxVars(level) > 0 || !k.startsWith('geheugen')));
}
function toolboxFor(level){
  const allowed = allowedBlocks(level);
  return {
    kind: "categoryToolbox",
    contents: TOOLBOX_CATEGORIES
      .map(c => ({ kind:"category", name:c.name, colour:c.colour,
                   contents: c.items.filter(k => allowed.has(k)).map(k => TOOLBOX_BLOCKS[k]) }))
      .filter(c => c.contents.length),
  };
}

// Mag dit blok in het huidige level? (Het toolbox houdt leerlingen al tegen; dit controleert geïmporteerde programma's.)
const BLOCK_KEY_BY_TYPE = {
  maze_move_forward:'vooruit', maze_turn_left:'links', maze_turn_right:'rechts',
  maze_repeat_times:'herhaalKeer', maze_mem_set:'geheugenZet', maze_mem_add:'geheugenPlus', maze_mem_sub:'geheugenMin', maze_mem_get:'geheugen',
  maze_repeat_while:'herhaal', maze_on_charger:'oplader',
  maze_path_forward:'padVooruit', maze_path_left:'padLinks', maze_path_right:'padRechts', logic_negate:'niet',
};
function blockAllowed(b, allowed){
  if (!isCounted(b)) return true;
  if (b.type === 'controls_if'){
    if (allowed.has('alsAndersAls')) return true;
    if (b.getInput('IF1')) return false;
    return allowed.has(b.getInput('ELSE') ? 'alsAnders' : 'als');
  }
  return allowed.has(BLOCK_KEY_BY_TYPE[b.type]);
}
// Zonder 'alsAndersAls' krijgt een als-blok geen tandwieltje om het uit te breiden.
function lockIfMutators(e){
  if (e.type !== Blockly.Events.BLOCK_CREATE || allowedBlocks(currentLevel).has('alsAndersAls')) return;
  for (const id of e.ids || []){
    const b = workspace.getBlockById(id);
    if (!b || b.type !== 'controls_if') continue;
    try { if (b.removeIcon) b.removeIcon('mutator'); else if (b.setMutator) b.setMutator(null); }
    catch (err){ console.error(err); }
  }
}

// ---------- Maze-logica ----------
function isOpen(r, c){
  const grid = curGrid;
  if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return false;
  return grid[r][c] !== 0;
}
function findMarker(value){
  const grid = curGrid;
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[r].length; c++)
      if (grid[r][c] === value) return { r, c };
  return null;
}
let crumbsLeft = new Set();   // nog op te pikken kruimeltjes, als 'rij,kolom'
function moveForward(){
  steps++; idle = 0;
  if (limitOn && steps > MAX_ACTIONS) throw new MazeLimit();
  const d = DELTAS[simState.dir];
  const nr = simState.row + d.dr, nc = simState.col + d.dc;
  if (!isOpen(nr, nc)){
    crashed = true;
    actions.push({ type:'crash' });
    throw new MazeStop();
  }
  simState.row = nr; simState.col = nc;
  actions.push({ type:'move', row:nr, col:nc, dir:simState.dir });
  crumbsLeft.delete(nr + ',' + nc);
}
function turnLeft(){
  steps++; idle = 0;
  if (limitOn && steps > MAX_ACTIONS) throw new MazeLimit();
  simState.dir = (simState.dir + 3) % 4;
  actions.push({ type:'turn', dir:simState.dir });
}
function turnRight(){
  steps++; idle = 0;
  if (limitOn && steps > MAX_ACTIONS) throw new MazeLimit();
  simState.dir = (simState.dir + 1) % 4;
  actions.push({ type:'turn', dir:simState.dir });
}
function pathForward(){ const d = DELTAS[simState.dir]; return isOpen(simState.row+d.dr, simState.col+d.dc); }
function pathLeft(){ const dir=(simState.dir+3)%4; const d=DELTAS[dir]; return isOpen(simState.row+d.dr, simState.col+d.dc); }
function pathRight(){ const dir=(simState.dir+1)%4; const d=DELTAS[dir]; return isOpen(simState.row+d.dr, simState.col+d.dc); }
function onCharger(){ return curGrid[simState.row][simState.col] === 3; }
// Opgelost: niet gebotst, alle kruimeltjes op en de muis staat op een oplader.
// Pas controleren als het programma klaar is, onderweg over de oplader rijden mag.
function isSolved(){ return !crashed && !crumbsLeft.size && onCharger(); }
// Bewaakt de lussen: veel controles zonder dat er iets beweegt zouden de pagina laten vastlopen.
function loopCheck(){
  idle++;
  if (idle > MAX_LOOP_CHECKS) throw new MazeLimit();
}

// ---------- Tekenen ----------
// ---------- Meerdere doolhoven per level ----------
const mazesOf = level => [level, ...(level.extraDoolhoven || [])];
let curGrid = null, mazeNr = 0;
let shots = [];   // per doolhof: de tekening met het afgelegde pad
function useMaze(m){
  curGrid = m.grid;
  const start = findMarker(2);
  startRow = start.r; startCol = start.c;
  startDirNum = DIR[m.startDir] ?? 1;
}
function setMaze(k){
  mazeNr = k;
  useMaze(mazesOf(currentLevel)[k]);
  buildMazeSvg();
  footKeys.clear();
  placePegman(startRow, startCol, startDirNum);
  drawMazeTabs();
}
function showMaze(k){
  shots[mazeNr] = svg.innerHTML;
  setMaze(k);
  if (shots[k]) svg.innerHTML = shots[k];
}
function drawMazeTabs(){
  const el = document.getElementById('mazeTabs'), n = mazesOf(currentLevel).length;
  el.hidden = n < 2;
  el.replaceChildren(...Array.from({ length: n }, (_, k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Doolhof ' + (k + 1);
    if (k !== mazeNr) b.className = 'secondary';
    b.setAttribute('aria-pressed', k === mazeNr);
    b.addEventListener('click', () => { if (!isRunning && k !== mazeNr){ hideMessage(); showMaze(k); } });
    return b;
  }));
}

function buildMazeSvg(){
  const grid = curGrid;
  const rows = grid.length, cols = grid[0].length;
  svg.setAttribute('viewBox', `0 0 ${cols*TILE} ${rows*TILE}`);
  svg.setAttribute('width', cols*TILE);
  svg.setAttribute('height', rows*TILE);
  svg.innerHTML = '';

  const ns = 'http://www.w3.org/2000/svg';

  for (let r = 0; r < rows; r++){
    for (let c = 0; c < cols; c++){
      const val = grid[r][c];
      const x = c*TILE, y = r*TILE;

      const rect = document.createElementNS(ns,'rect');
      rect.setAttribute('x', x); rect.setAttribute('y', y);
      rect.setAttribute('width', TILE); rect.setAttribute('height', TILE);
      if (val === 0){ rect.setAttribute('class', 'wall'); }
      else {
        rect.setAttribute('x', x+2); rect.setAttribute('y', y+2);
        rect.setAttribute('width', TILE-4); rect.setAttribute('height', TILE-4);
        rect.setAttribute('rx', 5);
        rect.setAttribute('class', 'floor' + (val === 2 ? ' start' : val === 3 ? ' finish' : ''));
      }
      svg.appendChild(rect);

      if (val === 3){
        // oplaadpunt: een USB-stekker met kabel
        const usb = document.createElementNS(ns,'g');
        usb.setAttribute('transform', `translate(${x} ${y}) scale(${TILE/40})`);
        usb.innerHTML = `<path class="usb-cable" d="M20 31 V38"/>
          <rect class="usb-metal" x="13.5" y="4" width="13" height="16" rx="5"/>
          <path class="usb-slot" d="M18 8.5 H22"/>
          <rect class="usb-body" x="10" y="16" width="20" height="17" rx="7"/>
          <path class="usb-grip" d="M16 27 H24"/>`;
        svg.appendChild(usb);
      }
      if (val === 4){
        const crumb = document.createElementNS(ns,'g');
        crumb.setAttribute('class', 'crumb'); crumb.dataset.cell = r + ',' + c;
        crumb.setAttribute('transform', `translate(${x} ${y}) scale(${TILE/40})`);
        crumb.innerHTML = `<path d="M13 18 l6 -4 5 4 -3 6 -7 -1z"/><circle cx="27" cy="26" r="2.5"/><circle cx="14" cy="28" r="1.8"/>`;
        svg.appendChild(crumb);
      }
    }
  }

  const footG = document.createElementNS('http://www.w3.org/2000/svg','g');
  footG.setAttribute('id','footprints');
  svg.appendChild(footG);

  const pegman = document.createElementNS('http://www.w3.org/2000/svg','g');
  pegman.setAttribute('id','pegman');

  // robotmuis, getekend van boven en kijkend naar het noorden (boven).
  // Snuit met neus, oogjes en een pijl wijzen vooruit; staart en wieltjes zitten achteraan.
  const u = (v) => (v*TILE).toFixed(2);
  pegman.innerHTML = `<g id="pegmanBody">
    <path class="m-tail" d="M0,${u(0.30)} C${u(0.14)},${u(0.38)} ${u(-0.12)},${u(0.40)} ${u(0.05)},${u(0.48)}"/>
    <rect class="m-wheel" x="${u(-0.30)}" y="${u(0.00)}" width="${u(0.10)}" height="${u(0.28)}" rx="${u(0.04)}"/>
    <rect class="m-wheel" x="${u(0.20)}" y="${u(0.00)}" width="${u(0.10)}" height="${u(0.28)}" rx="${u(0.04)}"/>
    <circle class="m-ear" cx="${u(-0.19)}" cy="${u(-0.12)}" r="${u(0.10)}"/>
    <circle class="m-ear" cx="${u(0.19)}" cy="${u(-0.12)}" r="${u(0.10)}"/>
    <circle class="m-ear-in" cx="${u(-0.19)}" cy="${u(-0.12)}" r="${u(0.045)}"/>
    <circle class="m-ear-in" cx="${u(0.19)}" cy="${u(-0.12)}" r="${u(0.045)}"/>
    <path class="m-body" d="M0,${u(-0.42)} C${u(0.12)},${u(-0.36)} ${u(0.21)},${u(-0.14)} ${u(0.21)},${u(0.08)} C${u(0.21)},${u(0.24)} ${u(0.11)},${u(0.32)} 0,${u(0.32)} C${u(-0.11)},${u(0.32)} ${u(-0.21)},${u(0.24)} ${u(-0.21)},${u(0.08)} C${u(-0.21)},${u(-0.14)} ${u(-0.12)},${u(-0.36)} 0,${u(-0.42)} Z"/>
    <line class="m-whisker" x1="${u(0.04)}" y1="${u(-0.30)}" x2="${u(0.26)}" y2="${u(-0.36)}"/>
    <line class="m-whisker" x1="${u(0.04)}" y1="${u(-0.26)}" x2="${u(0.26)}" y2="${u(-0.26)}"/>
    <line class="m-whisker" x1="${u(-0.04)}" y1="${u(-0.30)}" x2="${u(-0.26)}" y2="${u(-0.36)}"/>
    <line class="m-whisker" x1="${u(-0.04)}" y1="${u(-0.26)}" x2="${u(-0.26)}" y2="${u(-0.26)}"/>
    <circle class="m-eye" cx="${u(-0.075)}" cy="${u(-0.19)}" r="${u(0.05)}"/>
    <circle class="m-eye" cx="${u(0.075)}" cy="${u(-0.19)}" r="${u(0.05)}"/>
    <circle class="m-nose" cx="0" cy="${u(-0.385)}" r="${u(0.04)}"/>
    <polygon class="m-arrow" points="0,${u(-0.07)} ${u(0.09)},${u(0.07)} ${u(-0.09)},${u(0.07)}"/>
  </g>`;

  svg.appendChild(pegman);
}
function stopDance(){
  const body = document.getElementById('pegmanBody');
  if (body) body.classList.remove('dance');
}
function startDance(){
  const body = document.getElementById('pegmanBody');
  if (!body) return;
  body.classList.remove('dance');
  void body.getBoundingClientRect();   // animatie opnieuw laten beginnen
  body.classList.add('dance');
}
function placePegman(row, col, dir){
  const pegman = document.getElementById('pegman');
  const x = col*TILE + TILE/2, y = row*TILE + TILE/2;
  const deg = dir*90;
  pegman.setAttribute('transform', `translate(${x},${y}) rotate(${deg})`);
}
function addFootprint(row, col, dir){
  const key = row + ',' + col + ',' + dir;
  if (footKeys.has(key)) return;   // niet dubbel tekenen als het figuurtje blijft rondlopen
  footKeys.add(key);
  const footG = document.getElementById('footprints');
  const arrow = document.createElementNS('http://www.w3.org/2000/svg','path');
  arrow.setAttribute('d', 'M-9,0 H9 M3,-6 L9,0 L3,6');
  arrow.setAttribute('transform', `translate(${col*TILE+TILE/2},${row*TILE+TILE/2}) rotate(${(dir-1)*90})`);
  arrow.setAttribute('class', 'foot');
  footG.appendChild(arrow);
}

