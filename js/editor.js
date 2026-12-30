// ---------- Eigen doolhoven: laden, tekenen, opslaan ----------
const BUILTIN_COUNT = LEVELS.length;
const CUSTOM_KEY = 'doolhof-eigen-v1';
const MAZE_FORMAT = 'doolhof-doolhoven';
const $ = id => document.getElementById(id);
const signature = m => JSON.stringify([m.grid, m.startDir, m.maxBlocks || null, m.blocks || null, ...(m.maxVars === undefined ? [] : [m.maxVars])]);

// Standaardlevels houden hun nummer; eigen doolhoven krijgen een sleutel op basis van de inhoud.
function levelKey(){
  const i = Number(levelSelect.value);
  return i < BUILTIN_COUNT ? 'h1-' + i : 'c' + sha256(signature(LEVELS[i])).slice(0, 16);
}

// Controleert een doolhof en geeft een opgeschoonde kopie terug (of gooit een fout).
function checkMaze(m){
  const fail = t => { throw new Error(t); };
  if (!m || !Array.isArray(m.grid)) fail('Geen rooster gevonden.');
  const grid = m.grid.map(r => Array.isArray(r) ? r.slice() : fail('Ongeldige rij.'));
  const h = grid.length, w = grid[0] ? grid[0].length : 0;
  if (h < 3 || w < 3 || h > 40 || w > 40) fail('Het rooster moet 3 tot 40 vakjes breed en hoog zijn.');
  if (grid.some(r => r.length !== w || r.some(v => ![0,1,2,3,4].includes(v)))) fail('Alle rijen moeten even lang zijn en alleen 0 tot 4 bevatten.');
  const flat = grid.flat();
  if (flat.filter(v => v === 2).length !== 1 || !flat.includes(3)) fail('Er moet precies één start en minstens één oplader zijn.');
  const todo = [flat.indexOf(2)], seen = new Set(todo);
  while (todo.length){
    const p = todo.pop(), c = p % w;
    [p - w, p + w, c ? p - 1 : -1, c < w - 1 ? p + 1 : -1].forEach(n => {
      if (flat[n] && !seen.has(n)){ seen.add(n); todo.push(n); }
    });
  }
  if (flat.some((v, i) => v === 3 && !seen.has(i))) fail('Niet elke oplader is bereikbaar vanaf de start.');
  if (flat.some((v, i) => v === 4 && !seen.has(i))) fail('Niet elk kruimeltje is bereikbaar vanaf de start.');
  const uitleg = String(m.uitleg || '').trim().slice(0, 1000);
  const out = { name: String(m.name || 'Eigen doolhof').slice(0, 80), grid, ...(uitleg && { uitleg }),
    startDir: ['noord','oost','zuid','west'].includes(m.startDir) ? m.startDir : 'oost' };
  if (Number.isInteger(m.maxBlocks) && m.maxBlocks > 0) out.maxBlocks = m.maxBlocks;
  if (Number.isInteger(m.maxVars) && m.maxVars >= 0 && m.maxVars <= 10) out.maxVars = m.maxVars;
  if (Number.isInteger(m.wacht) && m.wacht >= 0 && m.wacht <= 600) out.wacht = m.wacht;
  if (Array.isArray(m.blocks) && m.blocks.length) out.blocks = [...new Set(m.blocks.map(k => k === 'herhaalTot' ? 'herhaal' : k))].filter(k => k in TOOLBOX_BLOCKS);
  return out;
}

// Hoofdstukken: first = index (vanaf 0) in LEVELS van het eerste level.
// Eigen doolhoven komen automatisch in het laatste hoofdstuk.
const CHAPTERS = [
  { name: 'Hoofdstuk 1: Ga vooruit, draai links, draai rechts', first: 0 },
  { name: 'Hoofdstuk 2: Herhaal ... keer', first: 5 },
  { name: 'Hoofdstuk 3: Als ... doe ... anders, herhaal zolang', first: 10 },
  { name: 'Hoofdstuk 4: Gouden algoritme', first: 13 },
  { name: 'Eigen doolhoven', first: BUILTIN_COUNT },
];
const chapterSelect = document.getElementById('chapterSelect');
const chapterOf = i => CHAPTERS.findLastIndex(ch => i >= ch.first);
function fillLevelSelect(index = Number(levelSelect.value) || 0){
  if (index >= LEVELS.length) index = 0;
  const current = chapterOf(index);
  chapterSelect.replaceChildren(...CHAPTERS.map((ch, c) => new Option(ch.name, c))
    .filter((o, c) => CHAPTERS[c].first < LEVELS.length));
  chapterSelect.value = current;
  const end = CHAPTERS[current + 1]?.first ?? LEVELS.length;
  levelSelect.replaceChildren();
  for (let i = CHAPTERS[current].first; i < end; i++) levelSelect.add(new Option(LEVELS[i].name, i));
  levelSelect.value = index;
}
chapterSelect.addEventListener('change', () => selectLevel(CHAPTERS[Number(chapterSelect.value)].first));
function storeCustom(){
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(LEVELS.slice(BUILTIN_COUNT))); } catch (e){}
}
function addMaze(m){
  let i = LEVELS.findIndex(l => l.name === m.name && signature(l) === signature(m));
  if (i < 0){ i = LEVELS.push(m) - 1; storeCustom(); fillLevelSelect(); }
  else if (i >= BUILTIN_COUNT && (m.uitleg || m.wacht !== undefined)){ LEVELS[i] = m; storeCustom(); }   // nieuwere uitleg of wachttijd overnemen
  return i;
}
// ---------- Uitleg bij het begin van een level ----------
let introShownFor = null;
function showIntro(force){
  const text = currentLevel.uitleg || '';
  $('introBtn').hidden = !text;
  if (!text || !$('editor').hidden || (!force && introShownFor === currentLevel)) return;
  introShownFor = currentLevel;
  $('introTitle').textContent = currentLevel.name;
  $('introText').textContent = text;
  if (!$('introDialog').open) $('introDialog').showModal();
}
$('introBtn').addEventListener('click', () => showIntro(true));
function selectLevel(i){ loadLevel(i); }

function findProgramLevel(level, d, outer){
  const current = Number(levelSelect.value);
  if (!d) return Number.isInteger(level) && LEVELS[level] ? level : current;
  const m = { name: 'Eigen doolhof', grid: d.grid, startDir: d.startDir, maxBlocks: d.maxBlocks, blocks: d.toegestaneBlokken, maxVars: d.maxVars };
  const i = LEVELS.findIndex(l => signature(l) === signature(m));
  if (i >= 0) return i;
  if (Number.isInteger(level) && level >= 0 && level < BUILTIN_COUNT) return level;
  const payload = JSON.parse(fromBase64(outer.data));
  return addMaze(checkMaze({ ...m, name: payload.levelNaam }));
}

function mazeMessage(text){ $('edMsg').textContent = text; }
$('mazeLoadBtn').addEventListener('click', () => { if (!isRunning) $('mazeInput').click(); });
$('mazeInput').addEventListener('change', async () => {
  const file = $('mazeInput').files[0];
  $('mazeInput').value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.doolhoven;
    if (!Array.isArray(list) || !list.length) throw new Error('Geen doolhoven gevonden.');
    const mazes = list.map((m, i) => {
      try { return checkMaze(m); } catch (e){ throw new Error(`Doolhof ${i + 1}: ${e.message}`); }
    });
    const first = mazes.map(addMaze)[0];
    showTab(false);
    selectLevel(first);
    showMessage(`${mazes.length} doolhof/doolhoven geladen.`, 'success');
  } catch (e){ mazeMessage('Laden mislukt. ' + e.message, 'error'); }
});
$('mazeSaveBtn').addEventListener('click', async () => {
  const doolhoven = LEVELS.slice(BUILTIN_COUNT);
  if (!doolhoven.length){ mazeMessage('Er zijn nog geen eigen doolhoven.', 'info'); return; }
  const text = JSON.stringify({ format: MAZE_FORMAT, doolhoven });
  const naam = await saveAs(new Blob([text], { type: 'application/json' }), 'doolhoven.json');
  if (naam) mazeMessage('Doolhoven opgeslagen als ' + naam + '.', 'info');
});
$('mazeClearBtn').addEventListener('click', () => {
  if (isRunning || !confirm('Alle eigen doolhoven wissen uit deze browser?')) return;
  LEVELS.length = BUILTIN_COUNT;
  storeCustom(); levelSelect.value = 0; fillLevelSelect(); loadLevel(0);
  edCurrent = null; edList();
});

// Tekenpagina
let edCells = [];
function edRender(){
  const w = edCells[0].length, el = $('edGrid');
  el.style.gridTemplateColumns = `repeat(${w}, 22px)`;
  el.replaceChildren(...edCells.flatMap((row, r) => row.map((v, c) => {
    const d = document.createElement('div');
    d.dataset.r = r; d.dataset.c = c;
    d.style.background = ['#31485F','#E3EBF1','#27D3F5','#1594B0','#E3EBF1'][v];
    d.textContent = v === 2 ? 'S' : v === 3 ? '🔌' : v === 4 ? '🍪' : '';
    return d;
  })));
}
function edResize(){
  const size = id => Math.min(40, Math.max(3, parseInt($(id).value, 10) || 3));
  const w = size('edW'), h = size('edH');
  edCells = Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => edCells[r]?.[c] ?? 0));
  edRender();
}
let edCurrent = null;   // het bewaarde doolhof dat nu getekend wordt
let edValue = 1, edDirty = false;
function edList(){
  $('edList').replaceChildren(...LEVELS.slice(BUILTIN_COUNT).map(l => {
    const li = document.createElement('li'), btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'secondary';
    btn.textContent = '✏ ' + l.name;
    btn.setAttribute('aria-pressed', l === edCurrent);
    btn.addEventListener('click', () => edOpen(l));
    li.append(btn); return li;
  }));
}
// Een bewaard doolhof opnieuw in de tekening zetten om het aan te passen.
function edOpen(l){
  if (edDirty && !confirm('De huidige tekening is niet bewaard. Toch een ander doolhof openen?')) return;
  edCurrent = l; edDirty = false;
  edCells = l.grid.map(row => [...row]);
  $('edName').value = l.name;
  $('edIntro').value = l.uitleg || '';
  $('edW').value = l.grid[0].length;
  $('edH').value = l.grid.length;
  $('edDir').value = l.startDir;
  $('edVars').value = l.maxVars ?? 3;
  $('edMax').value = l.maxBlocks || '';
  $('edWait').value = l.wacht ?? '';
  const allowed = l.blocks || ALL_BLOCK_KEYS;
  $('edBlocks').querySelectorAll('input').forEach(box => { box.checked = allowed.includes(box.value); });
  edRender(); edList();
  $('edError').textContent = `"${l.name}" is geopend. Pas aan en klik op Bewaren in lijst.`;
}
function edPaint(e){
  const d = document.elementFromPoint(e.clientX, e.clientY);
  if (!d || d.parentElement !== $('edGrid')) return;
  const v = edValue, r = Number(d.dataset.r), c = Number(d.dataset.c);
  if (edCells[r][c] === v) return;
  if (v === 2) edCells = edCells.map(row => row.map(x => x === v ? 1 : x));   // maar één start
  edCells[r][c] = v;
  edDirty = true;
  edRender();
}
$('edGrid').addEventListener('pointerdown', e => {
  e.preventDefault();
  e.target.releasePointerCapture(e.pointerId);
  const { r, c } = e.target.dataset;
  if (r === undefined) return;
  const tool = Number($('edTool').value);
  edValue = e.button === 2 || edCells[r][c] === tool ? (tool === 4 ? 1 : 0) : tool;
  edPaint(e);
});
$('edGrid').addEventListener('contextmenu', e => e.preventDefault());
$('edNew').addEventListener('click', () => {
  if (edDirty && !confirm('De huidige tekening is niet bewaard. Toch wissen?')) return;
  edCurrent = null; edDirty = false; edCells = [];
  $('edIntro').value = '';
  $('edWait').value = '';
  $('edName').value = 'Mijn doolhof ' + (LEVELS.length - BUILTIN_COUNT + 1);
  $('edTool').value = '1';
  $('edError').textContent = '';
  edResize();
  edList();
});
$('edGrid').addEventListener('pointermove', e => { if (e.buttons) edPaint(e); });
$('edW').addEventListener('change', edResize);
$('edIntro').addEventListener('input', () => { edDirty = true; });
$('edH').addEventListener('change', edResize);
Object.keys(TOOLBOX_BLOCKS).forEach(k => {
  const l = document.createElement('label'), box = document.createElement('input');
  box.type = 'checkbox'; box.value = k; box.checked = true;
  l.append(box, ' ' + k); $('edBlocks').append(l);
});
function showTab(maze){
  $('tabs').hidden = !maze;   // tabs enkel zichtbaar in de editor
  $('secretBtn').hidden = maze;
  if (maze && isRunning) stopCode();
  $('editor').hidden = !maze;
  document.querySelector('main').hidden = maze;
  document.querySelector('.level-bar').hidden = maze;
  [['tabPlay', !maze], ['tabMaze', maze]].forEach(([id, on]) => {
    $(id).classList.toggle('secondary', !on);
    $(id).setAttribute('aria-pressed', on);
  });
  $('edMsg').textContent = $('edError').textContent = '';
  if (maze) edList(); else { Blockly.svgResize(workspace); showIntro(); }
}
$('tabPlay').addEventListener('click', () => showTab(false));
$('tabMaze').addEventListener('click', () => showTab(true));
$('secretBtn').addEventListener('click', () => {
  $('codeInput').value = '';
  $('codeDialog').returnValue = '';
  $('codeDialog').showModal();
});
$('codeDialog').addEventListener('close', () => {
  if ($('codeDialog').returnValue === 'ok' && $('codeInput').value === '666') showTab(true);
});
edResize();
$('edAdd').addEventListener('click', () => {
  try {
    const blocks = [...$('edBlocks').querySelectorAll('input:checked')].map(b => b.value);
    if (!blocks.length) throw new Error('Kies minstens één blok.');
    const m = checkMaze({ name: $('edName').value, grid: edCells, startDir: $('edDir').value,
      maxBlocks: parseInt($('edMax').value, 10), maxVars: parseInt($('edVars').value, 10), blocks, uitleg: $('edIntro').value,
      wacht: parseInt($('edWait').value, 10) });
    const i = LEVELS.indexOf(edCurrent);
    if (i >= 0){ LEVELS[i] = m; storeCustom(); fillLevelSelect(); selectLevel(i); }
    else selectLevel(addMaze(m));
    edCurrent = LEVELS[Number(levelSelect.value)];
    edDirty = false;
    edList();
    $('edError').textContent = `"${m.name}" staat in de lijst.`;
  } catch (e){ $('edError').textContent = e.message; }
});

try {
  JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]').map(checkMaze)
    .filter(m => !LEVELS.slice(0, BUILTIN_COUNT).some(l => l.name === m.name.trim() && JSON.stringify(l.grid) === JSON.stringify(m.grid)))
    .forEach(m => LEVELS.push(m));
} catch (e){ console.error(e); }
fillLevelSelect();

loadLevel(0);
