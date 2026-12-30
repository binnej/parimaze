// ---------- Bewaarde code per level ----------
const WORK_KEY = 'doolhof-werk-v1';
let work = {}, loadedKey = null;
try { work = JSON.parse(localStorage.getItem(WORK_KEY)) || {}; } catch (e){}
function saveWork(){
  if (!workspace || !loadedKey) return;
  work[loadedKey] = { blocks: Blockly.serialization.workspaces.save(workspace), text: codeView.hidden ? null : codeView.value };
  try { localStorage.setItem(WORK_KEY, JSON.stringify(work)); } catch (e){}
}
function restoreBlocks(){
  const saved = work[loadedKey];
  if (!saved) return;
  try {
    Blockly.serialization.workspaces.load(saved.blocks, workspace);
    const allowed = allowedBlocks(currentLevel);
    if (!workspace.getAllBlocks(false).every(b => blockAllowed(b, allowed))) workspace.clear();   // level is intussen aangepast
  } catch (e){ console.error(e); workspace.clear(); }
  ensureStart();
}
// Getypte tekst terugzetten, ook met fouten of commentaar.
function restoreText(){
  const text = work[loadedKey]?.text;
  if (codeView.hidden || text == null) return;
  codeView.value = text;
  applyText();
}
codeView.addEventListener('input', saveWork);
codeView.addEventListener('keydown', saveWork);

// ---------- Venster na een geslaagd level ----------
const doneDialog = document.getElementById('doneDialog');
const doneText = document.getElementById('doneText');
const doneDownload = document.getElementById('doneDownload');
const doneNext = document.getElementById('doneNext');
let doneTimer = null;
function hideDone(){
  clearTimeout(doneTimer);
  if (doneDialog.open) doneDialog.close();
}
function showDoneSoon(){   // eerst even het dansje laten zien
  doneTimer = setTimeout(() => {
    doneText.textContent = '';
    doneNext.textContent = 'Verder gaan ▶';
    doneNext.dataset.end = '';
    doneDialog.showModal();
  }, 1800);
}
doneNext.addEventListener('click', () => {
  if (doneNext.dataset.end){ doneDialog.close(); return; }
  const next = Number(levelSelect.value) + 1;
  if (next < LEVELS.length && chapterOf(next) === chapterOf(next - 1)){ loadLevel(next); return; }
  doneText.textContent = 'Je hebt dit hoofdstuk afgewerkt, er zijn geen oefeningen meer.';
  doneNext.textContent = 'Sluiten';
  doneNext.dataset.end = '1';
});
doneDownload.addEventListener('click', async () => {
  doneDownload.disabled = true;
  try {
    const { blob, naam } = makeExport();
    download(blob, naam);
    download(await makePdf(), naam.replace(/\.json$/, '.pdf'));
    doneText.textContent = 'Gedownload: je programma en de PDF.';
  } catch (e){
    console.error(e);
    doneText.textContent = 'Downloaden is niet (helemaal) gelukt. Probeer opnieuw.';
  }
  doneDownload.disabled = false;
});
