// ---------- Printversie: doolhof + programma op een nieuwe pagina ----------
function openPrintPage(){
  const win = window.open('', '_blank');
  if (!win){ showMessage('Je browser blokkeert het nieuwe venster. Sta pop-ups toe en probeer opnieuw.', 'error'); return; }
  const doc = win.document;
  doc.write('<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"></head><body class="print-page">' +
    '<button id="sheetPrintBtn">🖨 Afdrukken</button><h2></h2><div class="maze-wrap bw"></div><h3>Mijn programma</h3><div></div></body></html>');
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

  // doolhof in de startstand
  const maze = svg.cloneNode(true);
  maze.querySelector('#footprints').replaceChildren();
  maze.querySelectorAll('.crumb').forEach(el => el.removeAttribute('display'));
  maze.querySelector('#pegman').setAttribute('transform',
    `translate(${startCol*TILE+TILE/2},${startRow*TILE+TILE/2}) rotate(${startDirNum*90})`);
  doc.querySelector('.maze-wrap').appendChild(doc.importNode(maze, true));

  const box = workspace.getBlocksBoundingBox(), pad = 10;
  const w = box.right - box.left + 2*pad, h = box.bottom - box.top + 2*pad;
  const blocks = workspace.getCanvas().cloneNode(true);
  blocks.removeAttribute('transform');
  blocks.querySelectorAll('.blocklySelected').forEach(el => el.classList.remove('blocklySelected'));
  const out = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  out.setAttribute('class', 'blocklySvg');
  out.setAttribute('viewBox', `${box.left - pad} ${box.top - pad} ${w} ${h}`);
  out.setAttribute('width', w);
  out.appendChild(blocks);
  const holder = doc.body.lastElementChild;
  holder.id = 'printBlocks';
  holder.className = workspace.getInjectionDiv().className;   // zodat de Blockly-stijlen blijven gelden
  holder.appendChild(doc.importNode(out, true));
  doc.getElementById('sheetPrintBtn').onclick = () => win.print();
}
document.getElementById('printBtn').addEventListener('click', openPrintPage);

