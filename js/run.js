// ---------- Uitvoeren & animeren ----------
function showMessage(text, type){
  messageEl.textContent = text;
  messageEl.className = 'show ' + type;
}
function hideMessage(){
  messageEl.className = '';
}

// Zet de simulatie klaar en geeft het programma terug als generator (één 'yield' per actie).
function makeProgram(){
  Blockly.JavaScript.init(workspace);
  const code = 'const mem = {};\n' + (Blockly.JavaScript.blockToCode(findStart()) || '');   // enkel wat aan start hangt
  simState = { row: startRow, col: startCol, dir: startDirNum };
  actions = [];
  crumbsLeft = new Set(curGrid.flatMap((row, r) => row.map((v, c) => v === 4 ? r + ',' + c : null)).filter(Boolean));
  steps = 0; idle = 0; reachedGoal = false; crashed = false;
  const fn = new GeneratorFunction('moveForward','turnLeft','turnRight','pathForward','pathLeft','pathRight','onCharger','loopCheck', code);
  return fn(moveForward, turnLeft, turnRight, pathForward, pathLeft, pathRight, onCharger, loopCheck);
}

// Rekent het programma in één keer door (zonder animatie), met stappenlimiet. Geeft 'ok', 'limit' of 'error'.
function simulate(){
  const keep = [curGrid, startRow, startCol, startDirNum];
  let total = 0, solved = false;
  limitOn = true;
  try {
    for (const m of mazesOf(currentLevel)){
      useMaze(m);
      const prog = makeProgram();
      let n = 0;
      while (!prog.next().done) if (++n > MAX_ACTIONS) throw new MazeLimit();
      total += steps;
      solved = isSolved();
      if (!solved) break;
    }
  } catch (e){
    total += steps;
    solved = false;
    if (e instanceof MazeLimit) return 'limit';
    if (!(e instanceof MazeStop)){ console.error(e); return 'error'; }   // MazeStop: gebotst, dus niet opgelost
  } finally {
    limitOn = false;
    steps = total; reachedGoal = solved;
    [curGrid, startRow, startCol, startDirNum] = keep;
  }
  return 'ok';
}

// Tempo: slider 0..100 loopt logaritmisch van 0,1 s tot 5 s per stap.
let currentTick = null;
function stepDelay(){ return Math.round(50 * Math.pow(100, speedSlider.value / 100)); }
function updateSpeed(){
  speedLabel.textContent = (stepDelay() / 1000).toFixed(2).replace('.', ',') + ' s/stap';
  if (animTimer){   // direct toepassen terwijl het programma loopt
    clearInterval(animTimer);
    animTimer = setInterval(currentTick, stepDelay());
  }
}
speedSlider.addEventListener('input', updateSpeed);
updateSpeed();

let isRunning = false;
function setRunning(on){
  isRunning = on;
  const cv = document.getElementById('codeView'); cv.readOnly = on;
  stopBtn.disabled = !on;
  updateRunBtn();
}

// ---------- Geluidjes (gemaakt met Web Audio, geen geluidsbestanden) ----------
let audio = null, soundOn = true;
function unlockAudio(){   // browsers laten geluid pas toe na een klik
  try { audio ||= new AudioContext(); audio.resume(); } catch (e){ audio = null; }
}
function tone(type, from, to, start, dur, vol){
  const t = audio.currentTime + start, osc = audio.createOscillator(), gain = audio.createGain(), filter = audio.createBiquadFilter();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.linearRampToValueAtTime(to, t + dur);
  filter.type = 'lowpass'; filter.frequency.value = 1800;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(filter).connect(gain).connect(audio.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function playSound(kind){
  if (!soundOn || !audio) return;
  const d = Math.min(0.25, stepDelay() / 1000 * 0.8);   // korter bij een hoog tempo
  if (kind === 'move'){ const k = d / 4; tone('triangle', 900, 1300, 0, k, 0.025); tone('triangle', 1000, 1450, k * 1.5, k, 0.018); }   // twee vlugge trippeltjes
  else if (kind === 'yum') yum();   // "hmmmmm!" bij een koekje
  else if (kind === 'turn'){ tone('square', 320, 520, 0, d / 2, 0.02); tone('square', 520, 340, d / 2, d / 2, 0.02); }   // servo
  else if (kind === 'crash') tone('triangle', 130, 50, 0, 0.3, 0.15);
  else if (kind === 'charge') [440, 554, 659, 880].forEach((f, i) => tone('sine', f, f * 1.02, i * 0.13, 0.18, 0.08));
}
// Een vrolijk elektronisch "hmmm!": omhoog, even wiebelen en een hoog uithaaltje.
function yum(){
  const t = audio.currentTime + 0.03, osc = audio.createOscillator(), lfo = audio.createOscillator();
  const depth = audio.createGain(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  osc.type = 'square';
  [[0, 420], [0.1, 620], [0.28, 580], [0.42, 940]].forEach(([at, f], i) => osc.frequency[i ? 'linearRampToValueAtTime' : 'setValueAtTime'](f, t + at));
  lfo.frequency.value = 14; depth.gain.value = 28;
  lfo.connect(depth).connect(osc.frequency);
  filter.type = 'lowpass'; filter.frequency.value = 1500; filter.Q.value = 6;   // klinkt als gesloten mond
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.05, t + 0.04);
  gain.gain.setValueAtTime(0.05, t + 0.36);
  gain.gain.linearRampToValueAtTime(0, t + 0.46);
  osc.connect(filter).connect(gain).connect(audio.destination);
  osc.start(t); lfo.start(t); osc.stop(t + 0.48); lfo.stop(t + 0.48);
}
document.getElementById('soundBtn').addEventListener('click', e => {
  soundOn = !soundOn;
  e.currentTarget.setAttribute('aria-pressed', soundOn);
  e.currentTarget.textContent = soundOn ? '🔊 Geluid aan' : '🔇 Geluid uit';
});

// Een kort tikje vooruit en terug: de snuit botst tegen de muur.
function bump(){
  const y = v => ({ transform: `translateY(${-v * TILE}px)` });   // in de tekening is 'omhoog' vooruit
  document.getElementById('pegmanBody').animate([y(0), y(0.2), y(-0.07), y(0.09), y(0)], { duration: 380, easing: 'ease-out' });
}

function renderAction(a){
  playSound(a.type);
  if (a.type === 'crash') bump();
  if (a.type === 'move'){
    lastPos = { row:a.row, col:a.col };
    const crumb = svg.querySelector(`.crumb[data-cell="${a.row},${a.col}"]:not([display])`);
    if (crumb){ crumb.setAttribute('display', 'none'); playSound('yum'); }
    placePegman(a.row, a.col, a.dir);
    addFootprint(a.row, a.col, a.dir);
  } else if (a.type === 'turn'){
    placePegman(lastPos.row, lastPos.col, a.dir);
  }
}

// Het programma loopt stap voor stap (één actie per tik) en blijft doorgaan tot het klaar is
// of de leerling op Stop drukt.
function runCode(){
  if (animTimer) return;
  if (textError){ showMessage('Verbeter eerst je tekst. ' + textError, 'error'); return; }
  const left = cooldownLeft();
  if (left > 0){
    showMessage(`Wacht nog ${Math.ceil(left / 1000)} seconden voordat je opnieuw uitvoert.`, 'info');
    updateRunBtn();
    return;
  }
  resetView();   // muis terug naar de start, pootafdrukken en melding wissen

  limitOn = false;
  let prog;
  try { prog = makeProgram(); }
  catch (e){
    console.error(e);
    showMessage('Er ging iets mis in je programma.', 'error');
    return;
  }

  unlockAudio();
  recordRunStart();
  setRunning(true);
  let hinted = false, pause = 0;
  const count = mazesOf(currentLevel).length;
  currentTick = () => {
    if (pause){   // even wachten, dan hetzelfde programma in het volgende doolhof
      if (--pause) return;
      showMaze(mazeNr + 1);
      lastPos = { row: startRow, col: startCol };
      hideMessage();
      prog = makeProgram();
      return;
    }
    let finished = false, problem = null;
    try { finished = prog.next().done; }
    catch (e){
      finished = true;
      if (e instanceof MazeLimit) problem = 'stuck';
      else if (!(e instanceof MazeStop)){ console.error(e); problem = 'error'; }
    }
    actions.forEach(renderAction);
    actions = [];

    if (!finished){
      if (!hinted && steps >= 60){
        hinted = true;
        showMessage('Het programma loopt nog. Druk op Stop als je wilt stoppen.', 'info');
      }
      return;
    }
    if (!problem && isSolved() && mazeNr < count - 1){
      pause = Math.ceil(1200 / stepDelay());
      showMessage(`Doolhof ${mazeNr + 1} is gelukt! Nu doolhof ${mazeNr + 2}...`, 'success');
      playSound('charge');
      return;
    }
    clearInterval(animTimer);
    animTimer = null;
    recordRunEnd();
    setRunning(false);
    const where = count > 1 ? `Doolhof ${mazeNr + 1}: ` : '';
    const say = (text, type) => showMessage(where + text, type);
    if (problem === 'stuck') say('Je lus doet niets: er gebeurt geen enkele stap. Zit er een blok in de lus dat het figuurtje laat bewegen?', 'error');
    else if (problem === 'error') say('Er ging iets mis in je programma.', 'error');
    else if ((reachedGoal = isSolved())){
      showMessage(count > 1 ? `Alle ${count} doolhoven zijn gelukt! 🔋` : 'De robotmuis hangt aan de oplader! 🔋', 'success');
      recordGoal(); startDance(); playSound('charge'); showDoneSoon();
    }
    else if (!crashed && crumbsLeft.size) say(`Er liggen nog ${crumbsLeft.size} kruimeltje(s). Pik ze allemaal op en eindig bij de oplader.`, 'info');
    else if (crashed) say('Je bent tegen een muur gebotst. Probeer opnieuw.', 'error');
    else say('Het doel is nog niet bereikt. Probeer opnieuw.', 'info');
  };
  animTimer = setInterval(currentTick, stepDelay());
}

function stopCode(){
  if (!animTimer) return;
  clearInterval(animTimer);
  animTimer = null;
  recordRunEnd();
  setRunning(false);
  showMessage('Programma gestopt.', 'info');
}

// houdt de laatst gekende positie bij zodat 'turn'-acties weten waar ze moeten draaien
let lastPos = { row:0, col:0 };

function resetView(){
  if (animTimer){ clearInterval(animTimer); animTimer = null; recordRunEnd(); }
  setRunning(false);
  hideMessage();
  hideDone();
  shots = [];
  setMaze(0);
  lastPos = { row: startRow, col: startCol };
}

// ---------- Meerdere blokken selecteren, kopiëren en plakken ----------
const selected = new Set();
let clip = null, pasteCount = 0;
function mark(b, on){
  if (b.type === 'maze_start') return;
  selected[on ? 'add' : 'delete'](b.id);
  b.getSvgRoot().classList.toggle('msel', on);
}
function clearSelection(){
  workspace.getAllBlocks(false).forEach(b => b.getSvgRoot().classList.remove('msel'));
  selected.clear();
}
const selectedBlocks = () => workspace.getAllBlocks(false).filter(b => selected.has(b.id));
function insideSelected(b){
  for (let p = b; p.getParent(); p = p.getParent())
    if (p.getParent().getNextBlock() !== p && selected.has(p.getParent().id)) return true;
  return false;
}
function copySelection(){
  const save = b => Blockly.serialization.blocks.save(b, { addNextBlocks: false, addCoordinates: true });
  clip = selectedBlocks()
    .filter(b => !insideSelected(b) && !(b.getPreviousBlock() && selected.has(b.getPreviousBlock().id)))
    .map(head => {
      const data = save(head);
      for (let b = head.getNextBlock(), d = data; b && selected.has(b.id); b = b.getNextBlock()){
        d.next = { block: save(b) }; d = d.next.block;
      }
      return data;
    });
  pasteCount = 0;
}
function paste(){
  pasteCount++;
  const allowed = allowedBlocks(currentLevel);
  clearSelection();
  Blockly.Events.setGroup(true);
  for (const data of clip){
    const b = Blockly.serialization.blocks.append({ ...data, x: (data.x || 0) + 40 * pasteCount, y: (data.y || 0) + 40 * pasteCount }, workspace, { recordUndo: true });
    const all = b.getDescendants(false);
    if (workspace.remainingCapacity() < 0 || !all.every(x => blockAllowed(x, allowed))){
      b.dispose(false);
      showMessage('Plakken kan niet: te veel blokken of niet toegestaan in dit level.', 'info');
      break;
    }
    all.filter(x => !x.isShadow()).forEach(x => mark(x, true));
  }
  Blockly.Events.setGroup(false);
}
document.getElementById('blocklyDiv').addEventListener('pointerdown', e => {
  if (e.target.closest('.blocklyFlyout, .blocklyToolboxDiv, .blocklyToolbox, .blocklyZoom, .blocklyTrash')) return;
  if (!e.shiftKey){ clearSelection(); return; }
  e.preventDefault(); e.stopPropagation();
  const hit = workspace.getAllBlocks(false).filter(b => !b.isShadow() && b.getSvgRoot().contains(e.target)).pop();
  const deepest = hit && workspace.getAllBlocks(false).filter(b => !b.isShadow() && b.getSvgRoot().contains(e.target))
    .find(b => !b.getDescendants(false).some(c => c !== b && !c.isShadow() && c.getSvgRoot().contains(e.target)));
  if (deepest){ mark(deepest, !selected.has(deepest.id)); return; }
  const band = document.body.appendChild(document.createElement('div'));
  band.id = 'band';
  const x0 = e.clientX, y0 = e.clientY;
  const move = m => Object.assign(band.style, { left: Math.min(x0, m.clientX) + 'px', top: Math.min(y0, m.clientY) + 'px',
    width: Math.abs(m.clientX - x0) + 'px', height: Math.abs(m.clientY - y0) + 'px' });
  const up = () => {
    const a = band.getBoundingClientRect();
    workspace.getAllBlocks(false).filter(b => !b.isShadow()).forEach(b => {
      const r = b.getSvgRoot().querySelector(':scope > .blocklyPath').getBoundingClientRect();
      if (r.left >= a.left && r.right <= a.right && r.top >= a.top && r.bottom <= a.bottom) mark(b, true);
    });
    band.remove();
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
}, true);
window.addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea, select') || document.querySelector('main').hidden) return;
  const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
  if (mod && key === 'c'){
    if (!selected.size){ clip = null; return; }
    copySelection();
  } else if (mod && key === 'v' && clip) paste();
  else if ((key === 'delete' || key === 'backspace') && selected.size){
    Blockly.Events.setGroup(true);
    selectedBlocks().forEach(b => { if (!b.disposed) b.dispose(true); });
    Blockly.Events.setGroup(false);
    selected.clear();
  } else if (key === 'escape'){ clearSelection(); return; }
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);

// ---------- Level laden ----------
function loadLevel(index){
  saveWork();
  fillLevelSelect(index);
  lastGen = null;
  currentLevel = LEVELS[index];
  if (!mazesOf(currentLevel).every(m => [2, 3].every(v => m.grid.flat().includes(v)))){
    alert('Dit level mist een startpositie (2) of finish (3) in het grid.');
    return;
  }
  const onbekend = (currentLevel.blocks || []).filter(k => !(k in TOOLBOX_BLOCKS));
  if (onbekend.length) alert('Dit level noemt onbekende blokken in "blocks": ' + onbekend.join(', '));

  resetView();

  if (workspace) workspace.dispose();
  workspace = Blockly.inject('blocklyDiv', {
    toolbox: toolboxFor(currentLevel),
    theme: DOOLHOF_THEME,
    trashcan: true,
    scrollbars: true,
    maxBlocks: currentLevel.maxBlocks || Infinity,
    grid: { spacing: 20, length: 3, colour: '#2B3D52', snap: true },
    zoom: { controls: true, wheel: false, pinch: true, startScale: 1.3 },
    move: { scrollbars: true, drag: true, wheel: false },
  });
  const max = currentLevel.maxBlocks || Infinity, ws = workspace;
  ws.remainingCapacity = () => max - ws.getAllBlocks(false).filter(isCounted).length;
  ws.isCapacityAvailable = types => Object.entries(types).reduce((n, [t, c]) => n + (t === 'math_number' ? 0 : c), 0) <= ws.remainingCapacity();
  selected.clear();
  ensureStart();
  loadedKey = levelKey();
  restoreBlocks();
  workspace.addChangeListener(updateBlockCount);
  workspace.addChangeListener(updateRunBtn);
  workspace.addChangeListener(noteFirstBlock);
  workspace.addChangeListener(lockIfMutators);
  workspace.addChangeListener(e => { if (!e.isUiEvent){ updateCodeView(); saveWork(); } });
  updateBlockCount();
  updateRunCount();
  updateRunBtn();   // elk level heeft zijn eigen wachttijd
  applyInputMode();   // blokken, tekst of vrije keuze
  restoreText();
  showIntro(true);
}

function updateBlockCount(){
  if (!workspace) return;
  const used = countBlocks();
  const max = currentLevel.maxBlocks;
  const text = max ? `Blokken: ${used} / ${max}` : `Blokken: ${used}`;
  blockCountEl.textContent = text;
  blockCountTopEl.textContent = text;
}

// ---------- Init ----------
levelSelect.addEventListener('change', () => loadLevel(Number(levelSelect.value)));
runBtn.addEventListener('click', runCode);
stopBtn.addEventListener('click', stopCode);
document.getElementById('resetBtn').addEventListener('click', resetView);


