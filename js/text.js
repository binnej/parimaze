// ---------- Programma als tekst (Python-stijl, Nederlandse woorden) ----------
// Inspringen (4 spaties) laat zien wat binnen een lus of als-blok hoort, zoals in Python.
const PY_CALL = {
  maze_move_forward: 'step', maze_turn_left: 'left', maze_turn_right: 'right',
  maze_path_forward: 'path front', maze_path_left: 'path left', maze_path_right: 'path right',
  maze_on_charger: 'charging',
};
const PY_MISSING = '?';
function pyCond(block){
  if (!block) return PY_MISSING;
  if (block.type === 'logic_negate') return 'not ' + pyCond(block.getInputTargetBlock('BOOL'));
  return PY_CALL[block.type] || '<onbekend: ' + block.type + '>';
}
function pyBody(block, indent){
  const lines = pyChain(block, indent);
  return lines;
}
function pyChain(block, indent){
  const lines = [];
  for (let b = block; b; b = b.getNextBlock()) lines.push(...pyBlock(b, indent));
  return lines;
}
function pyBlock(b, indent){
  const pad = '    '.repeat(indent);
  switch (b.type){
    case 'maze_move_forward': case 'maze_turn_left': case 'maze_turn_right':
      return [pad + PY_CALL[b.type]];
    case 'maze_mem_set': case 'maze_mem_add': case 'maze_mem_sub': {
      const v = 'geheugen' + b.getFieldValue('VAR');
      return [pad + v + (b.type === 'maze_mem_set' ? ' = ' + valueText(b.getInputTargetBlock('VALUE')) : b.type === 'maze_mem_add' ? ' += 1' : ' -= 1')];
    }
    case 'maze_repeat_times':
      return [pad + 'repeat ' + valueText(b.getInputTargetBlock('TIMES')) + ':', ...pyBody(b.getInputTargetBlock('DO'), indent + 1)];
    case 'maze_repeat_while':
      return [pad + 'while ' + pyCond(b.getInputTargetBlock('COND')) + ':', ...pyBody(b.getInputTargetBlock('DO'), indent + 1)];
    case 'controls_if': {
      const lines = [];
      for (let i = 0; b.getInput('IF' + i); i++){
        lines.push(pad + (i === 0 ? 'if ' : 'elif ') + pyCond(b.getInputTargetBlock('IF' + i)) + ':');
        lines.push(...pyBody(b.getInputTargetBlock('DO' + i), indent + 1));
      }
      if (b.getInput('ELSE')){
        lines.push(pad + 'else:');
        lines.push(...pyBody(b.getInputTargetBlock('ELSE'), indent + 1));
      }
      return lines;
    }
    default: return [pad + '# los of onbekend blok: ' + b.type];
  }
}
function programToPython(){
  const lines = [];
  lines.push(...pyChain(startChain(), 0));
  return lines.join('\n');
}
const codeBtn = document.getElementById('codeBtn');
const codeView = document.getElementById('codeView');
// ---------- Tekstmodus: tekst → blokken ----------
function parseProgram(text){
  const lines = [];
  text.split('\n').forEach((raw, i) => {
    const s = raw.replace(/#.*/, '').replace(/\t/g, '    ').trimEnd();
    if (s) lines.push({ nr: i + 1, indent: s.length - s.trimStart().length, s: s.trim() });
  });
  let pos = 0;
  const fail = (l, msg) => { throw new Error(`Regel ${l.nr}: ${msg}`); };
  const number = n => ({ shadow: { type: 'math_number', fields: { NUM: Number(n) } } });
  const value = v => /^\d+$/.test(v) ? number(v) : { block: { type: 'maze_mem_get', fields: { VAR: v.slice(8) } } };
  function cond(str, l){
    if (str.startsWith('not ')) return { type: 'logic_negate', inputs: { BOOL: { block: cond(str.slice(4).trim(), l) } } };
    if (str === 'charging') return { type: 'maze_on_charger' };
    const m = str.match(/^path +(front|left|right)$/);
    if (!m) fail(l, `"${str}" ken ik niet. Gebruik path front, path left, path right of charging.`);
    return { type: { front: 'maze_path_forward', left: 'maze_path_left', right: 'maze_path_right' }[m[1]] };
  }
  function chain(list){
    for (let i = list.length - 2; i >= 0; i--) list[i].next = { block: list[i + 1] };
    return list[0];
  }
  function body(parent){
    const first = lines[pos];
    if (!first || first.indent <= parent) return {};
    return { block: chain(statements(first.indent)) };
  }
  function statements(indent){
    const list = [];
    while (pos < lines.length && lines[pos].indent >= indent){
      const l = lines[pos];
      if (l.indent > indent) fail(l, 'deze regel springt te ver in.');
      pos++;
      let m;
      const simple = { step: 'maze_move_forward', left: 'maze_turn_left', right: 'maze_turn_right' }[l.s];
      if (simple) list.push({ type: simple });
      else if ((m = l.s.match(/^(geheugen([1-9]\d*)) *(=|\+=|-=) *(\d+|geheugen[1-9]\d*)$/))){
        if (m[3] === '=') list.push({ type: 'maze_mem_set', fields: { VAR: m[2] }, inputs: { VALUE: value(m[4]) } });
        else if (m[4] === '1') list.push({ type: m[3] === '+=' ? 'maze_mem_add' : 'maze_mem_sub', fields: { VAR: m[2] } });
        else fail(l, 'je kunt alleen met 1 verhogen of verlagen.');
      } else if (/^(while|if|repeat|elif|else)\b/.test(l.s)){
        if (!l.s.endsWith(':')) fail(l, 'er ontbreekt een dubbelpunt (:).');
        const head = l.s.slice(0, -1).trim();
        if ((m = head.match(/^while +(.+)$/))){
          list.push({ type: 'maze_repeat_while', inputs: { COND: { block: cond(m[1], l) }, DO: body(indent) } });
        } else if ((m = head.match(/^repeat +(\d+|geheugen[1-9]\d*)$/))) list.push({ type: 'maze_repeat_times', inputs: { TIMES: value(m[1]), DO: body(indent) } });
        else if ((m = head.match(/^if +(.+)$/))){
          const inputs = { IF0: { block: cond(m[1], l) }, DO0: body(indent) };
          const extra = {};
          let n = 0, next;
          while ((next = lines[pos]) && next.indent === indent){
            const e = next.s.match(/^(?:elif|else +if) +(.+):$/);
            if (!e) break;
            pos++; n++;
            inputs['IF' + n] = { block: cond(e[1].trim(), next) };
            inputs['DO' + n] = body(indent);
          }
          if (next && next.indent === indent && /^else *:$/.test(next.s)){ pos++; extra.hasElse = true; inputs.ELSE = body(indent); }
          if (n) extra.elseIfCount = n;
          list.push({ type: 'controls_if', extraState: extra, inputs });
        } else fail(l, `"${l.s}" begrijp ik niet.`);
      } else fail(l, `"${l.s}" ken ik niet.`);
    }
    return list;
  }
  if (!lines.length) return {};
  const top = chain(statements(lines[0].indent));
  if (pos < lines.length) fail(lines[pos], 'de inspringing klopt niet.');
  return { blocks: { languageVersion: 0, blocks: [{ ...top, x: 30, y: 30 }] } };
}

let lastGen = null, textError = '';
const codeError = document.getElementById('codeError');
function setTextError(msg){ textError = msg; codeError.textContent = msg; codeError.hidden = !msg; }
// Blokken → tekst. Enkel als de blokken echt veranderden, zodat je eigen typwerk blijft staan.
function updateCodeView(){
  if (codeView.hidden || !workspace) return;
  const gen = programToPython();
  if (gen === lastGen) return;
  lastGen = codeView.value = gen;
  setTextError('');
}
// Tekst → blokken. Bij een fout blijven de vorige blokken staan.
function applyText(){
  const S = Blockly.serialization.workspaces;
  let before;
  try {
    const state = parseProgram(codeView.value);
    before = S.save(workspace);
    S.load(state, workspace);
    ensureStart();
    const allowed = allowedBlocks(currentLevel), max = currentLevel.maxBlocks;
    if (!workspace.getAllBlocks(false).every(b => blockAllowed(b, allowed))) throw new Error('Je gebruikt iets dat in dit level nog niet mag.');
    if (max && countBlocks() > max) throw new Error(`Te veel blokken: ${countBlocks()} van maximaal ${max}.`);
    setTextError('');
  } catch (e){
    if (before) S.load(before, workspace);
    setTextError(e.message);
  }
  lastGen = programToPython();
}
codeView.addEventListener('input', applyText);
codeView.addEventListener('keydown', e => {
  e.stopPropagation();
  if (codeView.readOnly || (e.key !== 'Enter' && !(e.key === 'Tab' && !e.shiftKey))) return;
  e.preventDefault();
  const line = codeView.value.slice(0, codeView.selectionStart).split('\n').pop();
  const extra = e.key === 'Tab' ? '    ' : '\n' + line.match(/^ */)[0] + (line.trimEnd().endsWith(':') ? '    ' : '');
  codeView.setRangeText(extra, codeView.selectionStart, codeView.selectionEnd, 'end');
  applyText();
});
function setTextMode(on){
  codeView.hidden = !on;
  codeBtn.setAttribute('aria-pressed', on);
  codeBtn.textContent = on ? '🧩 Terug naar blokken' : '🐍 Tekstmodus';
  document.getElementById('textPane').hidden = !on;
  document.getElementById('blocklyDiv').inert = on;
  document.getElementById('blockHint').hidden = on;
  lastGen = null;
  setTextError('');
  updateCodeView();
}
let wantsText = false;   // eigen keuze van de leerling, voor levels zonder 'invoer'
codeBtn.addEventListener('click', () => {
  wantsText = codeView.hidden;
  setTextMode(wantsText);
  if (wantsText) setTimeout(() => codeView.focus());
});

// Zonder toolbox moet de leerling kunnen zien welke woorden in dit level mogen.
const TEXT_WORDS = {
  vooruit: ['step'], links: ['left'], rechts: ['right'],
  herhaalKeer: ['repeat 3:'], herhaal: ['while …:'],
  als: ['if …:'], alsAnders: ['if …:', 'else:'], alsAndersAls: ['if …:', 'elif …:', 'else:'],
  padVooruit: ['path front'], padLinks: ['path left'], padRechts: ['path right'], oplader: ['charging'], niet: ['not'],
  geheugenZet: ['geheugen1 = 0'], geheugenPlus: ['geheugen1 += 1'], geheugenMin: ['geheugen1 -= 1'], geheugen: ['geheugen1'],
};
// Stelt blokken of tekst in volgens het level. Wordt aangeroepen door loadLevel.
function applyInputMode(){
  const mode = currentLevel.invoer;
  codeBtn.hidden = !!mode;
  setTextMode(mode ? mode === 'tekst' : wantsText);
  const hint = document.getElementById('textHint');
  hint.hidden = mode !== 'tekst';
  hint.textContent = 'Dit kun je hier typen: ' + [...new Set([...allowedBlocks(currentLevel)].flatMap(k => TEXT_WORDS[k]))].join('  |  ');
  document.getElementById('subtitle').textContent =
    `Stuur het figuurtje met ${mode === 'tekst' ? 'tekst' : mode === 'blokken' ? 'blokken' : 'blokken of tekst'} naar het doel.`;
}

// Bewaarvenster waar de browser dat kan, anders een gewone download.
async function saveAs(blob, naam){
  if (window.showSaveFilePicker){
    try {
      const h = await window.showSaveFilePicker({ suggestedName: naam, types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] });
      const w = await h.createWritable(); await w.write(blob); await w.close();
      return h.name;
    } catch (e){
      if (e.name === 'AbortError') return null;
      console.error(e);
    }
  }
  download(blob, naam);
  return naam;
}

function download(blob, naam){
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = naam;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function makeExport(){
  const levelNr = Number(levelSelect.value);
  const status = simulate();
  const used = countBlocks();
  const nu = new Date();
  const runs = readRunState();
  const eersteLevel = runs.eerste[levelKey()] || null;
  const eersteBlok = runs.begin[levelKey()] || null;
  const doelTijd = runs.doel[levelKey()] || null;
  const eind = doelTijd || nu.getTime();   // doel bereikt: dat tijdstip, anders het moment van exporteren
  const payload = {
    tijdstip: nu.toISOString(),
    level: levelNr,
    levelNaam: currentLevel.name,
    doolhof: {
      grid: currentLevel.grid,
      startDir: currentLevel.startDir,
      maxBlocks: currentLevel.maxBlocks || null,
      maxVars: currentLevel.maxVars,
      invoer: currentLevel.invoer || null,   // null = blokken of tekst
      toegestaneBlokken: currentLevel.blocks || null,   // null = alle blokken
      tekening: mazeToAscii(currentLevel.grid),   // # muur, . pad, S start, F finish
      extraDoolhoven: currentLevel.extraDoolhoven || null,
    },
    programma: {
      tekst: programToText(),
      werkblad: Blockly.serialization.workspaces.save(workspace),
    },
    uitvoeringen: {
      ditLevel: runs.per[levelKey()] || 0,
      eersteBlokLevel: eersteBlok ? new Date(eersteBlok).toISOString() : null,   // start van dit level: eerste blok geplaatst
      eindtijdstip: new Date(eind).toISOString(),
      eindtijdstipBron: doelTijd ? 'doel bereikt' : 'export',
      duurSindsEersteBlokSeconden: eersteBlok ? Math.round((eind - eersteBlok) / 1000) : null,
      eersteUitvoeringLevel: eersteLevel ? new Date(eersteLevel).toISOString() : null,   // eerste getelde uitvoering
      duurLevelSeconden: eersteLevel ? Math.round((eind - eersteLevel) / 1000) : null,
      eersteGebruik: runs.start ? new Date(runs.start).toISOString() : null,   // eerste gebruik in deze browser
      minimaleWachttijdSeconden: waitSeconds(),
      tellerBetrouwbaar: !runs.geknoeid,
    },
    resultaat: {
      geslaagd: reachedGoal,
      gebotst: crashed,
      oneindigeLus: status === 'limit',
      fout: status === 'error',
      stappen: steps,
      blokken: used,
      maxBlokken: currentLevel.maxBlocks || null,
    },
  };
  const dataB64 = toBase64(JSON.stringify(payload));
  const file = { format: FORMAT_ID, versie: 2, data: dataB64, hash: sha256(HASH_SALT + dataB64) };
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  return { blob, naam: `hoofdstuk_${chapterOf(levelNr) + 1}_${currentLevel.name.trim().replace(/[\s\\/:*?"<>|]+/g, '_')}.json` };
}
exportBtn.addEventListener('click', () => {
  if (textError){ showMessage('Verbeter eerst je tekst. ' + textError, 'error'); return; }
  if (animTimer){
    showMessage('Wacht tot het programma klaar is met uitvoeren.', 'info');
    return;
  }
  const { blob, naam } = makeExport();
  saveAs(blob, naam).then(naam => {
    if (!naam) return;
    resetView();
    showMessage('Programma gedownload als ' + naam + '.', 'info');
  });
});

importBtn.addEventListener('click', () => importInput.click());
importInput.addEventListener('change', () => {
  const file = importInput.files[0];
  importInput.value = '';   // zodat hetzelfde bestand opnieuw gekozen kan worden
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => showMessage('Het bestand kon niet gelezen worden.', 'error');
  reader.onload = () => {
    let outer;
    try { outer = JSON.parse(reader.result); }
    catch (e){ showMessage('Dit is geen geldig programmabestand (geen JSON).', 'error'); return; }
    if (!outer || outer.format !== FORMAT_ID){
      showMessage('Dit bestand is geen doolhofprogramma.', 'error');
      return;
    }

    // Normaliseren: versie 1 (ongecodeerd) en versie 2 (Base64 + hash)
    let level, werkblad, doolhof;
    if (outer.versie === 2){
      if (typeof outer.data !== 'string' || outer.hash !== sha256(HASH_SALT + outer.data)){
        showMessage('Dit bestand is aangepast of beschadigd en kan niet geladen worden.', 'error');
        return;
      }
      try {
        const payload = JSON.parse(fromBase64(outer.data));
        level = payload.level;
        doolhof = payload.doolhof;
        werkblad = payload.programma && payload.programma.werkblad;
      } catch (e){
        showMessage('Dit bestand is beschadigd en kan niet geladen worden.', 'error');
        return;
      }
    } else {
      level = outer.level;
      werkblad = outer.werkblad;
    }
    if (!werkblad){
      showMessage('Dit bestand is geen doolhofprogramma.', 'error');
      return;
    }

    // Hoort het programma bij een ander level? Dan eerst naar dat level schakelen.
    let lvl;
    try { lvl = findProgramLevel(level, doolhof, outer); }
    catch (e){ showMessage('Het doolhof in dit bestand is ongeldig.', 'error'); return; }
    if (lvl !== Number(levelSelect.value)){
      loadLevel(lvl);
    }
    try {
      Blockly.serialization.workspaces.load(werkblad, workspace);
      ensureStart();
    } catch (e){
      console.error(e);
      showMessage('Het programma kon niet geladen worden. Is het bestand beschadigd?', 'error');
      return;
    }
    resetView();
    const allowed = allowedBlocks(currentLevel);
    if (!workspace.getAllBlocks(false).every(b => blockAllowed(b, allowed))){
      workspace.clear();
      ensureStart();
      showMessage('Dit programma gebruikt blokken die in dit level nog niet mogen. Het is niet geladen.', 'error');
      return;
    }
    const used = countBlocks(), max = currentLevel.maxBlocks;
    if (max && used > max) showMessage(`Programma geladen, maar het gebruikt ${used} blokken en er zijn er maar ${max} toegestaan in dit level.`, 'info');
    else showMessage('Programma geladen voor ' + currentLevel.name + '.', 'info');
  };
  reader.readAsText(file);
});

