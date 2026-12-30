// ---------- Programma exporteren / importeren ----------
// Bestandsformaat (versie 2): { format, versie, data, hash }
//   data = Base64 van een JSON-pakket (doolhof, programma, uitvoeringen, resultaat)
//   hash = SHA-256 van (HASH_SALT + data). Zo zie je of het bestand is aangepast.
// Let op: dit is een controle tegen per-ongeluk of snel knoeien, geen echte beveiliging.
const FORMAT_ID = 'doolhof-programma';
const HASH_SALT = 'doolhof-v2';
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importInput = document.getElementById('importInput');

function sha256(msg){
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const K = [], H = [];
  for (let n = 2, c = 0; c < 64; n++){
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0){ prime = false; break; }
    if (!prime) continue;
    if (c < 8) H[c] = Math.floor((Math.sqrt(n) % 1) * 4294967296);
    K[c++] = Math.floor((Math.cbrt(n) % 1) * 4294967296);
  }
  const bytes = new TextEncoder().encode(msg);
  const l = bytes.length;
  const nBlocks = (l + 9 + 63) >> 6;
  const buf = new Uint8Array(nBlocks * 64);
  buf.set(bytes);
  buf[l] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, Math.floor(l * 8 / 4294967296));
  dv.setUint32(buf.length - 4, (l * 8) >>> 0);
  const h = H.slice();
  const w = new Array(64);
  for (let blk = 0; blk < nBlocks; blk++){
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(blk * 64 + i * 4);
    for (let i = 16; i < 64; i++){
      const s0 = rotr(w[i-15], 7) ^ rotr(w[i-15], 18) ^ (w[i-15] >>> 3);
      const s1 = rotr(w[i-2], 17) ^ rotr(w[i-2], 19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++){
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    const v = [a, b, c, d, e, f, g, hh];
    for (let i = 0; i < 8; i++) h[i] = (h[i] + v[i]) | 0;
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
if (sha256('abc') !== 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  console.error('SHA-256 zelftest mislukt: exporteren/importeren is niet betrouwbaar.');

function toBase64(str){
  let bin = '';
  new TextEncoder().encode(str).forEach(b => bin += String.fromCharCode(b));
  return btoa(bin);
}
function fromBase64(b64){
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0)));
}

// Leesbare weergave van het doolhof en van het programma (handig voor nakijken)
function mazeToAscii(grid){
  const sym = ['#', '.', 'S', 'F', 'K'];
  return grid.map(row => row.map(v => sym[v]).join(''));
}
const CONDITION_TEXT = {
  maze_path_forward: 'pad recht vooruit?',
  maze_path_left: 'pad naar links?',
  maze_path_right: 'pad naar rechts?',
};
const memName = b => 'geheugen' + b.getFieldValue('VAR');
function valueText(b){
  if (!b) return '0';
  return b.type === 'maze_mem_get' ? memName(b) : String(b.getFieldValue('NUM'));
}
function memLine(b){
  if (b.type === 'maze_mem_set') return 'zet ' + memName(b) + ' op ' + valueText(b.getInputTargetBlock('VALUE'));
  return (b.type === 'maze_mem_add' ? 'verhoog ' : 'verlaag ') + memName(b) + ' met 1';
}
function conditionText(block){
  if (!block) return '(geen voorwaarde)';
  if (block.type === 'logic_negate') return 'niet ' + conditionText(block.getInputTargetBlock('BOOL'));
  return CONDITION_TEXT[block.type] || '(onbekend blok: ' + block.type + ')';
}
function chainLines(block, indent){
  const lines = [];
  for (let b = block; b; b = b.getNextBlock()) lines.push(...blockLines(b, indent));
  return lines;
}
function blockLines(b, indent){
  const pad = '  '.repeat(indent);
  switch (b.type){
    case 'maze_move_forward': return [pad + 'ga vooruit'];
    case 'maze_turn_left': return [pad + 'draai links'];
    case 'maze_turn_right': return [pad + 'draai rechts'];
    case 'maze_mem_set': case 'maze_mem_add': case 'maze_mem_sub': return [pad + memLine(b)];
    case 'maze_repeat_times':
      return [pad + 'herhaal ' + valueText(b.getInputTargetBlock('TIMES')) + ' keer:', ...chainLines(b.getInputTargetBlock('DO'), indent + 1)];
    case 'maze_repeat_until_goal':
      return [pad + 'herhaal tot doel bereikt:', ...chainLines(b.getInputTargetBlock('DO'), indent + 1)];
    case 'maze_repeat_until':
      return [pad + 'herhaal tot ' + conditionText(b.getInputTargetBlock('COND')) + ':', ...chainLines(b.getInputTargetBlock('DO'), indent + 1)];
    case 'controls_if': {
      const lines = [];
      for (let i = 0; b.getInput('IF' + i); i++){
        lines.push(pad + (i === 0 ? 'als ' : 'anders als ') + conditionText(b.getInputTargetBlock('IF' + i)) + ':');
        lines.push(...chainLines(b.getInputTargetBlock('DO' + i), indent + 1));
      }
      if (b.getInput('ELSE')){
        lines.push(pad + 'anders:');
        lines.push(...chainLines(b.getInputTargetBlock('ELSE'), indent + 1));
      }
      return lines;
    }
    default: return [pad + '(los of onbekend blok: ' + b.type + ')'];
  }
}
function programToText(){
  const lines = [];
  lines.push(...chainLines(startChain(), 0));
  return lines;
}

