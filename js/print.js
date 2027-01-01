// ---------- Printversie: doolhof + programma op een nieuwe pagina ----------
// Elk doolhof van het level: muis op de start, met het afgelegde pad.
function sheetMazes(){
  const keep = mazeNr;
  const list = mazesOf(currentLevel).map((m, k) => {
    showMaze(k);
    const maze = svg.cloneNode(true);
    maze.querySelectorAll('.crumb').forEach(el => el.removeAttribute('display'));
    maze.querySelector('#pegmanBody').classList.remove('dance');
    maze.querySelector('#pegman').setAttribute('transform',
      `translate(${startCol*TILE+TILE/2},${startRow*TILE+TILE/2}) rotate(${startDirNum*90})`);
    return maze;
  });
  showMaze(keep);
  return list;
}
// Het blokkenprogramma als losse tekening.
function sheetBlocks(){
  const box = workspace.getBlocksBoundingBox(), pad = 10;
  const w = box.right - box.left + 2*pad, h = box.bottom - box.top + 2*pad;
  // blokken waarin je kan nesten (herhaal, als) krijgen een klasse voor de grijze achtergrond
  const nest = workspace.getAllBlocks(false)
    .filter(b => b.inputList.some(i => i.connection && i.connection.type === Blockly.NEXT_STATEMENT))
    .map(b => b.getSvgRoot());
  nest.forEach(el => el.classList.add('nestblok'));
  const blocks = workspace.getCanvas().cloneNode(true);
  nest.forEach(el => el.classList.remove('nestblok'));
  blocks.removeAttribute('transform');
  blocks.querySelectorAll('.blocklySelected').forEach(el => el.classList.remove('blocklySelected'));
  const out = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  out.setAttribute('class', 'blocklySvg');
  out.setAttribute('viewBox', `${box.left - pad} ${box.top - pad} ${w} ${h}`);
  out.setAttribute('width', w);
  out.setAttribute('height', h);
  out.appendChild(blocks);
  return out;
}
function openPrintPage(){
  const win = window.open('', '_blank');
  if (!win){ showMessage('Je browser blokkeert het nieuwe venster. Sta pop-ups toe en probeer opnieuw.', 'error'); return; }
  const doc = win.document;
  doc.write('<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"></head><body class="print-page">' +
    '<button id="sheetPrintBtn">🖨 Afdrukken</button><h2></h2><div id="sheetMazes"></div><h3>Mijn programma</h3><div></div></body></html>');
  doc.close();
  doc.title = currentLevel.name;
  doc.documentElement.style.background = '#FFF';
  // dezelfde stijlen als de hoofdpagina (eigen css, lettertypes en de stijlen die Blockly toevoegt)
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach(el => {
    const copy = el.cloneNode(true);
    if (copy.href) copy.href = el.href;   // volledige URL
    doc.head.appendChild(copy);
  });
  doc.querySelector('h2').textContent = currentLevel.name;
  doc.getElementById('sheetPrintBtn').onclick = () => win.print();

  sheetMazes().forEach((maze, k, all) => {
    if (all.length > 1){
      const kop = doc.createElement('h4');
      kop.textContent = 'Doolhof ' + (k + 1);
      doc.getElementById('sheetMazes').appendChild(kop);
    }
    const wrap = doc.createElement('div');
    wrap.className = 'maze-wrap bw';
    wrap.appendChild(doc.importNode(maze, true));
    doc.getElementById('sheetMazes').appendChild(wrap);
  });

  const holder = doc.body.lastElementChild;
  // level met enkel tekst: het getypte programma afdrukken in plaats van de blokken
  if (currentLevel.invoer === 'tekst'){
    const pre = doc.createElement('pre');
    pre.textContent = codeView.value;
    holder.appendChild(pre);
    return;
  }
  holder.id = 'printBlocks';
  holder.className = workspace.getInjectionDiv().className;   // zodat de Blockly-stijlen blijven gelden
  holder.appendChild(doc.importNode(sheetBlocks(), true));
}

// ---------- PDF van de afdrukversie ----------
const PDF_STYLES = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'display', 'visibility',
  'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'white-space'];
// Zet een SVG (die in de pagina hangt) om naar een afbeelding. De CSS wordt in de kopie meegegeven.
async function svgToImage(el){
  const w = el.width.baseVal.value, h = el.height.baseVal.value;
  const copy = el.cloneNode(true), from = [el, ...el.querySelectorAll('*')];
  [copy, ...copy.querySelectorAll('*')].forEach((node, i) => {
    const css = getComputedStyle(from[i]);
    PDF_STYLES.forEach(p => node.style.setProperty(p, css.getPropertyValue(p)));
  });
  copy.querySelectorAll('image').forEach(i => { if (!(i.getAttribute('href') || i.getAttribute('xlink:href') || '').startsWith('data:')) i.remove(); });
  const scale = Math.min(3, 3000 / Math.max(w, h));
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', w * scale);
  copy.setAttribute('height', h * scale);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = w * scale; canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  return { data: canvas.toDataURL('image/png'), w, h };
}
async function makePdf(){
  const mazes = sheetMazes();
  const textOnly = currentLevel.invoer === 'tekst';
  const host = document.createElement('div');   // onzichtbaar, zodat de afdrukstijlen gelden
  host.style.cssText = 'position:fixed;left:-20000px;top:0';
  mazes.forEach(m => {
    const wrap = document.createElement('div');
    wrap.className = 'maze-wrap bw';
    wrap.appendChild(m); host.appendChild(wrap);
  });
  let blocks = null;
  if (!textOnly){
    const holder = document.createElement('div');
    holder.id = 'printBlocks';
    holder.className = workspace.getInjectionDiv().className;
    blocks = sheetBlocks();
    holder.appendChild(blocks); host.appendChild(holder);
  }
  document.body.appendChild(host);
  try {
    const pdf = new jspdf.jsPDF();   // A4, in mm
    const title = currentLevel.name;
    pdf.setFontSize(18);
    pdf.text(title, 15, 18);
    let x = 15, y = 25, rowH = 0;
    const colW = mazes.length > 1 ? 87 : 130, maxH = mazes.length > 1 ? 75 : 110;
    for (const [k, maze] of mazes.entries()){
      const img = await svgToImage(maze);
      const s = Math.min(colW / img.w, maxH / img.h), w = img.w * s, h = img.h * s;
      if (x + colW > 196){ x = 15; y += rowH + 6; rowH = 0; }
      if (y + h + 5 > 282){ pdf.addPage(); x = 15; y = 15; rowH = 0; }
      const kop = mazes.length > 1 ? 5 : 0;   // ruimte voor 'Doolhof 1', 'Doolhof 2', ...
      if (kop){ pdf.setFontSize(11); pdf.text('Doolhof ' + (k + 1), x, y + 3.5); }
      pdf.addImage(img.data, 'PNG', x, y + kop, w, h);
      x += colW + 6; rowH = Math.max(rowH, h + kop);
    }
    y += rowH + 12;
    if (y > 250){ pdf.addPage(); y = 18; }
    pdf.setFontSize(14);
    pdf.text('Mijn programma', 15, y);
    y += 6;
    if (textOnly){
      pdf.setFont('courier'); pdf.setFontSize(12);
      for (const line of pdf.splitTextToSize(codeView.value, 180)){
        if (y > 280){ pdf.addPage(); y = 18; }
        pdf.text(line, 15, y + 3); y += 5.5;
      }
    } else {
      const img = await svgToImage(blocks);
      let s = Math.min(0.26, 180 / img.w, 265 / img.h);
      if (img.h * s > 282 - y){ pdf.addPage(); y = 15; }
      pdf.addImage(img.data, 'PNG', 15, y, img.w * s, img.h * s);
    }
    return pdf.output('blob');
  } finally {
    host.remove();
  }
}
document.getElementById('printBtn').addEventListener('click', openPrintPage);

