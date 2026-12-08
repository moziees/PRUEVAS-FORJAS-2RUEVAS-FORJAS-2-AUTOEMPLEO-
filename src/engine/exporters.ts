import JSZip from "jszip";
import {
  getVideoTimeline,
  renderGraphicSlide,
  renderWebtoonPanel,
} from "./canvasRenderer";
import { synthesizeSequencerPatternWav } from "./musicSynth";
import { defaultForgeSuite } from "../data/presets";
import {
  SOCIAL_FORMATS,
  type MediaAsset,
  type MotorWebappData,
  type NarraForgeProject,
  type OficioDocData,
  type PubliForgeProject,
  type SlideItem,
  type SocialFormatId,
  type TiempoEvent,
} from "../types/studio";

export function slugifyName(raw: string, fallback = "publiforge"): string {
  return (
    String(raw || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || fallback
  );
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("No se pudo generar el PNG."))),
      "image/png"
    );
  });
}

export async function exportSlidePng(
  project: PubliForgeProject,
  slide: SlideItem,
  mediaMap: Map<string, MediaAsset>,
  filename: string
) {
  const canvas = document.createElement("canvas");
  renderGraphicSlide(canvas, project, slide, mediaMap);
  const blob = await canvasToPngBlob(canvas);
  downloadBlob(blob, filename);
}

export async function exportCarouselZip(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>,
  onProgress?: (msg: string) => void
) {
  const zip = new JSZip();
  const canvas = document.createElement("canvas");
  const baseName = slugifyName(project.brief.name || project.brief.brand);

  for (let i = 0; i < project.graphic.slides.length; i++) {
    onProgress?.(`Renderizando lámina ${i + 1}/${project.graphic.slides.length}`);
    renderGraphicSlide(canvas, project, project.graphic.slides[i], mediaMap);
    const png = await canvasToPngBlob(canvas);
    zip.file(`${baseName}-${String(i + 1).padStart(2, "0")}.png`, png);
  }

  zip.file("proyecto.json", JSON.stringify(project, null, 2));
  const out = await zip.generateAsync({ type: "blob" });
  downloadBlob(out, `${baseName}-carrusel.zip`);
}

export async function exportOmnichannelBatchZip(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>,
  onProgress?: (msg: string) => void
) {
  const zip = new JSZip();
  const canvas = document.createElement("canvas");
  const baseName = slugifyName(project.brief.name || project.brief.brand);
  const formats: { id: SocialFormatId; folder: string }[] = [
    { id: "IG_45", folder: "01_Instagram_4x5" },
    { id: "FEED_11", folder: "02_Cuadrado_1x1" },
    { id: "REEL_916", folder: "03_Vertical_9x16" },
    { id: "VIDEO_169", folder: "04_Panoramico_16x9" },
  ];

  const slides = project.graphic.slides;
  const totalSteps = formats.length * Math.max(1, slides.length);
  let doneSteps = 0;

  for (const fmt of formats) {
    const scopedProject: PubliForgeProject = {
      ...project,
      graphic: { ...project.graphic, format: fmt.id },
    };
    const spec = SOCIAL_FORMATS[fmt.id];
    for (let i = 0; i < slides.length; i++) {
      doneSteps++;
      onProgress?.(
        `Renderizando ${spec.shortLabel} (${doneSteps}/${totalSteps})...`
      );
      renderGraphicSlide(canvas, scopedProject, slides[i], mediaMap);
      const png = await canvasToPngBlob(canvas);
      zip.file(
        `${fmt.folder}/${baseName}-${spec.shortLabel.replace(":", "x")}-${String(i + 1).padStart(2, "0")}.png`,
        png
      );
    }
  }

  if (project.networkCopies?.length) {
    const copiesTxt = project.networkCopies
      .map(
        (c) =>
          `=== ${c.network} ===\nGANCHO: ${c.hook}\nCUERPO: ${c.body}\nCTA: ${c.cta}\nHASHTAGS: ${c.hashtags}\n`
      )
      .join("\n");
    zip.file("copys-redes.txt", copiesTxt);
  }

  zip.file("proyecto.json", JSON.stringify(project, null, 2));
  const out = await zip.generateAsync({ type: "blob" });
  downloadBlob(out, `${baseName}-kit-omnicanal.zip`);
}

export function buildNarraForgeInteractiveBookHtml(
  nf: NarraForgeProject,
  brandName = "PubliForge"
): string {
  const safe = (t: string) =>
    String(t || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const totalWords = nf.scenes.reduce((acc, sc) => {
    const txt = `${sc.script || ""} ${sc.dialogueLine || ""}`.trim();
    return acc + (txt ? txt.split(/\s+/).length : 0);
  }, 0);
  const estMin = Math.max(1, Math.round(totalWords / 145));

  const payload = JSON.stringify({
    title: nf.title || "Obra Literaria",
    genre: nf.genre || "Narrativa",
    style: nf.literaryStyle || "Prosa literaria",
    brand: brandName || "PubliForge",
    premise: nf.premise || "",
    synopsis: nf.synopsis || "",
    characters: nf.characters || [],
    scenes: nf.scenes || [],
  }).replace(/</g, "\\u003c");

  const html = `<!doctype html>
<html lang="es" data-theme="dark">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${safe(nf.title)} · Edición Digital & Audiolibro</title>
<style>
  :root{--bg:#0B0C10;--surface:#12141B;--border:#232732;--ink:#EAE8E2;--muted:#9CA3AF;--accent:#D4A853;--quote-bg:rgba(212,168,83,0.07)}
  html[data-theme="sepia"]{--bg:#F4ECD8;--surface:#EADFC4;--border:#D5C5A3;--ink:#2B2318;--muted:#6D5E46;--accent:#8B5E20;--quote-bg:rgba(139,94,32,0.08)}
  html[data-theme="paper"]{--bg:#FAF9F6;--surface:#F0EFEA;--border:#DFDDD6;--ink:#18181B;--muted:#52525B;--accent:#9A6B1E;--quote-bg:rgba(154,107,30,0.07)}
  *{box-sizing:border-box}
  html,body{margin:0;min-height:100%;background:var(--bg);color:var(--ink);font-family:Georgia,'Times New Roman',serif;transition:background .2s,color .2s}
  .sans{font-family:Inter,system-ui,-apple-system,sans-serif}
  .progress{position:fixed;top:0;left:0;right:0;height:3px;background:rgba(128,128,128,.18);z-index:60}
  .progress-fill{height:100%;width:0%;background:var(--accent);transition:width .12s linear}
  header{position:sticky;top:0;z-index:40;background:var(--surface);border-bottom:1px solid var(--border);padding:10px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .brand-row{display:flex;align-items:center;gap:10px;min-width:0}
  .book-title{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:280px}
  .book-meta{font-size:11px;color:var(--muted)}
  .toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  button,select{background:var(--bg);color:var(--ink);border:1px solid var(--border);border-radius:4px;padding:6px 10px;font-size:11px;cursor:pointer;font-family:Inter,system-ui,sans-serif}
  button.primary{background:var(--accent);color:#0B0C10;border-color:var(--accent);font-weight:700}
  .layout{display:flex;min-height:calc(100vh - 52px)}
  aside{width:300px;flex-shrink:0;background:var(--surface);border-right:1px solid var(--border);padding:14px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 52px);position:sticky;top:52px;overflow:hidden}
  aside.collapsed{display:none}
  .toc-search{width:100%;padding:7px 10px;border-radius:4px;border:1px solid var(--border);background:var(--bg);color:var(--ink);font-size:12px}
  .toc-list{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding-right:4px}
  .toc-item{text-align:left;padding:8px 10px;border-radius:4px;border:1px solid transparent;background:transparent;color:var(--ink);display:flex;flex-direction:column;gap:2px}
  .toc-item:hover,.toc-item.active{background:var(--bg);border-color:var(--accent)}
  .toc-item small{font-size:10px;color:var(--muted)}
  main{flex:1;min-width:0;padding:40px 22px 110px}
  .page{max-width:740px;margin:0 auto;font-size:var(--font-sz,18px);line-height:1.82}
  .page.sans-body{font-family:Inter,system-ui,-apple-system,sans-serif}
  .cover{padding-bottom:28px;border-bottom:1px solid var(--border);margin-bottom:32px}
  .cover h1{font-size:2.2rem;line-height:1.15;color:var(--accent);margin:0 0 8px}
  .cover .sub{font-size:13px;color:var(--muted);margin-bottom:16px}
  .cover .premise{font-size:.98em;opacity:.92;margin:0 0 14px}
  .chars{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin:18px 0 28px}
  .char-card{background:var(--surface);border:1px solid var(--border);border-radius:5px;padding:10px 12px;font-size:12px}
  .char-card strong{display:block;color:var(--accent);margin-bottom:2px}
  .chapter{padding-top:34px;margin-top:34px;border-top:1px solid var(--border)}
  .chapter.reading-now{outline:1px solid var(--accent);outline-offset:14px;border-radius:4px}
  .chapter-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
  .chapter h2{margin:0;font-size:1.38em;line-height:1.3}
  .loc{font-size:12px;color:var(--muted);margin-top:4px;font-style:italic}
  .dlg{border-left:3px solid var(--accent);background:var(--quote-bg);padding:12px 16px;margin:18px 0;border-radius:0 4px 4px 0}
  .audio-dock{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:50;width:min(94vw,760px);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;box-shadow:0 16px 38px rgba(0,0,0,.38)}
  .audio-info{font-size:12px;min-width:160px;flex:1}
  .audio-info strong{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .audio-info span{font-size:11px;color:var(--muted)}
  @media(max-width:860px){aside{position:fixed;left:0;top:52px;bottom:0;z-index:45;box-shadow:8px 0 32px rgba(0,0,0,.5)}}
  @media print{header,aside,.audio-dock,.progress,.no-print{display:none!important}main{padding:0}.page{max-width:100%}}
</style>
</head>
<body>
<div class="progress"><div id="prog" class="progress-fill"></div></div>
<header class="sans">
  <div class="brand-row">
    <button id="toggle-toc" type="button">Índice</button>
    <div>
      <div class="book-title">${safe(nf.title)}</div>
      <div class="book-meta">${safe(nf.genre)} · ${nf.scenes.length} cap. · ${totalWords.toLocaleString()} palabras (~${estMin} min)</div>
    </div>
  </div>
  <div class="toolbar">
    <button id="theme-dark" type="button">Noche</button>
    <button id="theme-sepia" type="button">Sepia</button>
    <button id="theme-paper" type="button">Papel</button>
    <button id="font-dec" type="button">A-</button>
    <button id="font-inc" type="button">A+</button>
    <button id="font-toggle" type="button">Tipografía</button>
    <button id="print-btn" type="button">Imprimir / PDF</button>
  </div>
</header>
<div class="layout">
  <aside id="toc" class="sans">
    <input id="toc-search" class="toc-search" type="search" placeholder="Buscar capítulo o escena..."/>
    <div id="toc-list" class="toc-list"></div>
  </aside>
  <main>
    <article id="page" class="page"></article>
  </main>
</div>
<div class="audio-dock sans">
  <div class="audio-info">
    <strong id="audio-ch">Audiolibro · Listo para narrar</strong>
    <span id="audio-sub">Voz en español del sistema (Web Speech API)</span>
  </div>
  <div class="toolbar">
    <button id="prev-ch" type="button">Anterior</button>
    <button id="tts-play" class="primary" type="button">Escuchar capítulo</button>
    <button id="tts-stop" type="button">Detener</button>
    <button id="next-ch" type="button">Siguiente</button>
    <select id="tts-rate" aria-label="Velocidad">
      <option value="0.85">0.85x</option>
      <option value="1" selected>1.0x</option>
      <option value="1.15">1.15x</option>
      <option value="1.35">1.35x</option>
    </select>
  </div>
</div>
<script>
const BOOK = ${payload};
const STORE_KEY = 'pf_reader_' + BOOK.title.slice(0, 32);
const tocEl = document.getElementById('toc');
const tocList = document.getElementById('toc-list');
const tocSearch = document.getElementById('toc-search');
const pageEl = document.getElementById('page');
const progEl = document.getElementById('prog');
const audioCh = document.getElementById('audio-ch');
const audioSub = document.getElementById('audio-sub');
const playBtn = document.getElementById('tts-play');
const rateSel = document.getElementById('tts-rate');
let fontSize = 18, currentCh = 0, speaking = false, paused = false;

function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function renderBook() {
  let html = '<section class="cover"><h1>' + esc(BOOK.title) + '</h1>'
    + '<div class="sub sans">' + esc(BOOK.brand) + ' · ' + esc(BOOK.genre) + ' · ' + esc(BOOK.style) + '</div>'
    + (BOOK.premise ? '<p class="premise"><strong>Premisa:</strong> ' + esc(BOOK.premise) + '</p>' : '')
    + (BOOK.synopsis ? '<p class="premise">' + esc(BOOK.synopsis) + '</p>' : '');
  if (BOOK.characters && BOOK.characters.length) {
    html += '<div class="chars sans">' + BOOK.characters.map(c =>
      '<div class="char-card"><strong>' + esc(c.name) + ' · ' + esc(c.role) + '</strong><span>' + esc(c.arc || c.trait || '') + '</span></div>'
    ).join('') + '</div>';
  }
  html += '</section>';
  html += BOOK.scenes.map((sc, i) => {
    const chNum = sc.chapter || (i + 1);
    return '<section class="chapter" id="ch-' + i + '" data-idx="' + i + '">'
      + '<div class="chapter-head"><div><h2>Capítulo ' + chNum + ': ' + esc(sc.title) + '</h2>'
      + '<div class="loc sans">Acto ' + (sc.act || 1) + ' · ' + esc(sc.location || 'Escenario') + '</div></div>'
      + '<button type="button" class="no-print sans" onclick="speakChapter(' + i + ')">Escuchar</button></div>'
      + '<p>' + esc(sc.script).replace(/\\n/g, '</p><p>') + '</p>'
      + (sc.dialogueLine ? '<div class="dlg"><strong>' + esc(sc.dialogueSpeaker || 'Voz') + ':</strong> «' + esc(sc.dialogueLine) + '»</div>' : '')
      + '</section>';
  }).join('');
  pageEl.innerHTML = html;
}

function renderToc(filter = '') {
  const q = filter.trim().toLowerCase();
  tocList.innerHTML = '';
  BOOK.scenes.forEach((sc, i) => {
    const chNum = sc.chapter || (i + 1);
    const label = 'Cap. ' + chNum + ': ' + (sc.title || 'Sin título');
    if (q && !label.toLowerCase().includes(q) && !(sc.location || '').toLowerCase().includes(q)) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-item' + (i === currentCh ? ' active' : '');
    btn.innerHTML = '<span>' + esc(label) + '</span><small>Acto ' + (sc.act || 1) + ' · ' + esc(sc.location || '') + '</small>';
    btn.onclick = () => jumpToChapter(i);
    tocList.appendChild(btn);
  });
}

function setActiveChapter(i) {
  currentCh = Math.max(0, Math.min(BOOK.scenes.length - 1, i));
  document.querySelectorAll('.chapter').forEach((el, idx) => el.classList.toggle('reading-now', idx === currentCh && speaking));
  document.querySelectorAll('.toc-item').forEach((el, idx) => el.classList.toggle('active', idx === currentCh));
  const sc = BOOK.scenes[currentCh];
  if (sc) audioCh.textContent = 'Cap. ' + (sc.chapter || currentCh + 1) + ': ' + sc.title;
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ ch: currentCh, y: window.scrollY })); } catch {}
}

function jumpToChapter(i) {
  setActiveChapter(i);
  const el = document.getElementById('ch-' + i);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function stopSpeech() {
  speaking = false; paused = false;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  playBtn.textContent = 'Escuchar capítulo';
  audioSub.textContent = 'Voz en español del sistema';
  document.querySelectorAll('.chapter').forEach(el => el.classList.remove('reading-now'));
}

window.speakChapter = function(idx) {
  if (!('speechSynthesis' in window)) {
    audioSub.textContent = 'Tu navegador no soporta síntesis de voz.';
    return;
  }
  stopSpeech();
  setActiveChapter(idx);
  const sc = BOOK.scenes[idx];
  if (!sc) return;
  const fullText = 'Capítulo ' + (sc.chapter || idx + 1) + '. ' + sc.title + '. ' + sc.script + (sc.dialogueLine ? '. ' + (sc.dialogueSpeaker || '') + ': ' + sc.dialogueLine : '');
  const utt = new SpeechSynthesisUtterance(fullText);
  const voices = window.speechSynthesis.getVoices();
  const esVoice = voices.find(v => /^es/i.test(v.lang));
  if (esVoice) utt.voice = esVoice;
  utt.lang = esVoice ? esVoice.lang : 'es-ES';
  utt.rate = Number(rateSel.value) || 1;
  speaking = true; paused = false;
  playBtn.textContent = 'Pausar';
  audioSub.textContent = 'Narrando capítulo ' + (sc.chapter || idx + 1) + ' de ' + BOOK.scenes.length + '...';
  setActiveChapter(idx);
  utt.onend = () => {
    if (!speaking) return;
    if (idx + 1 < BOOK.scenes.length) speakChapter(idx + 1);
    else stopSpeech();
  };
  utt.onerror = () => stopSpeech();
  window.speechSynthesis.speak(utt);
};

playBtn.onclick = () => {
  if (!('speechSynthesis' in window)) return;
  if (speaking && !paused) { window.speechSynthesis.pause(); paused = true; playBtn.textContent = 'Reanudar'; audioSub.textContent = 'En pausa'; }
  else if (speaking && paused) { window.speechSynthesis.resume(); paused = false; playBtn.textContent = 'Pausar'; audioSub.textContent = 'Narrando...'; }
  else speakChapter(currentCh);
};
document.getElementById('tts-stop').onclick = stopSpeech;
document.getElementById('prev-ch').onclick = () => { const n = Math.max(0, currentCh - 1); jumpToChapter(n); if (speaking) speakChapter(n); };
document.getElementById('next-ch').onclick = () => { const n = Math.min(BOOK.scenes.length - 1, currentCh + 1); jumpToChapter(n); if (speaking) speakChapter(n); };
document.getElementById('toggle-toc').onclick = () => tocEl.classList.toggle('collapsed');
document.getElementById('theme-dark').onclick = () => document.documentElement.setAttribute('data-theme', 'dark');
document.getElementById('theme-sepia').onclick = () => document.documentElement.setAttribute('data-theme', 'sepia');
document.getElementById('theme-paper').onclick = () => document.documentElement.setAttribute('data-theme', 'paper');
document.getElementById('font-dec').onclick = () => { fontSize = Math.max(14, fontSize - 1); pageEl.style.setProperty('--font-sz', fontSize + 'px'); };
document.getElementById('font-inc').onclick = () => { fontSize = Math.min(24, fontSize + 1); pageEl.style.setProperty('--font-sz', fontSize + 'px'); };
document.getElementById('font-toggle').onclick = () => pageEl.classList.toggle('sans-body');
document.getElementById('print-btn').onclick = () => window.print();
tocSearch.oninput = () => renderToc(tocSearch.value);
addEventListener('scroll', () => {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  progEl.style.width = Math.min(100, Math.round((window.scrollY / max) * 100)) + '%';
});

renderBook();
renderToc();
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (saved && typeof saved.ch === 'number') { setActiveChapter(saved.ch); if (saved.y) setTimeout(() => window.scrollTo(0, saved.y), 60); }
  else setActiveChapter(0);
} catch { setActiveChapter(0); }
</script>
</body>
</html>`;

  return html;
}

export function exportNarraForgeInteractiveBookHtml(
  nf: NarraForgeProject,
  brandName = "PubliForge"
) {
  const html = buildNarraForgeInteractiveBookHtml(nf, brandName);
  downloadBlob(
    new Blob([html], { type: "text/html;charset=utf-8" }),
    `${slugifyName(nf.title, "libro-interactivo")}.html`
  );
}

export async function exportWebtoonStripPng(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>
) {
  const ep = project.webtoon;
  const panelCanvases: HTMLCanvasElement[] = [];
  let totalHeight = 0;

  for (let i = 0; i < ep.panels.length; i++) {
    const c = document.createElement("canvas");
    renderWebtoonPanel(c, ep, ep.panels[i], mediaMap, null);
    panelCanvases.push(c);
    totalHeight += c.height;
    if (i < ep.panels.length - 1) totalHeight += ep.gutterPx;
  }

  const stitched = document.createElement("canvas");
  stitched.width = ep.width || 720;
  stitched.height = Math.max(100, totalHeight);
  const ctx = stitched.getContext("2d");
  if (!ctx) throw new Error("No se pudo inicializar el lienzo del webtoon.");

  ctx.fillStyle = ep.backdropColor || "#090A0D";
  ctx.fillRect(0, 0, stitched.width, stitched.height);

  let y = 0;
  for (let i = 0; i < panelCanvases.length; i++) {
    ctx.drawImage(panelCanvases[i], 0, y);
    y += panelCanvases[i].height + ep.gutterPx;
  }

  const blob = await canvasToPngBlob(stitched);
  downloadBlob(blob, `${slugifyName(ep.title, "webtoon")}-episodio.png`);
}

export async function exportWebtoonZip(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>
) {
  const zip = new JSZip();
  const ep = project.webtoon;
  const c = document.createElement("canvas");
  const base = slugifyName(ep.title, "webtoon");

  for (let i = 0; i < ep.panels.length; i++) {
    renderWebtoonPanel(c, ep, ep.panels[i], mediaMap, null);
    zip.file(`${base}-vineta-${String(i + 1).padStart(2, "0")}.png`, await canvasToPngBlob(c));
  }
  const out = await zip.generateAsync({ type: "blob" });
  downloadBlob(out, `${base}-vinetas.zip`);
}

export async function buildWebtoonReaderHtml(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>
): Promise<string> {
  const ep = project.webtoon;
  const c = document.createElement("canvas");
  const useCompressed = ep.panels.length > 10;
  const panelUrls: {
    title: string;
    dataUrl: string;
    durationSec: number;
    cameraMotion: string;
    sfxName: string;
    caption: string;
  }[] = [];

  for (let i = 0; i < ep.panels.length; i++) {
    const p = ep.panels[i];
    renderWebtoonPanel(c, ep, p, mediaMap, null);
    const caption =
      p.voiceScript ||
      p.bubbles
        .filter((b) => b.type !== "sfx")
        .map((b) => (b.speaker ? `${b.speaker}: ${b.text}` : b.text))
        .join(" · ");
    panelUrls.push({
      title: p.title || `Viñeta ${i + 1}`,
      dataUrl: useCompressed ? c.toDataURL("image/jpeg", 0.91) : c.toDataURL("image/png"),
      durationSec: p.durationSec || 3.5,
      cameraMotion: p.cameraMotion || "static",
      sfxName: p.sfxName || "none",
      caption,
    });
  }

  const safeTitle = (ep.title || "Cómic Digital PubliForge")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const safeBrand = (project.brief.brand || "PubliForge")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const payload = JSON.stringify({
    title: ep.title,
    brand: project.brief.brand || "PubliForge",
    backdrop: ep.backdropColor || "#090A0D",
    gutter: ep.gutterPx ?? 24,
    panels: panelUrls,
  }).replace(/</g, "\\u003c");

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeTitle} · ${safeBrand}</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;min-height:100%;background:${ep.backdropColor || "#090A0D"};color:#F2F3F5;font-family:Inter,system-ui,-apple-system,sans-serif}
  header{position:sticky;top:0;z-index:20;background:rgba(11,13,18,0.94);backdrop-filter:blur(8px);border-bottom:1px solid #232732;padding:10px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .progress-wrap{position:fixed;top:0;left:0;right:0;height:3px;z-index:30;background:rgba(255,255,255,0.06)}
  .progress-bar{height:100%;width:0%;background:#EAB308;transition:width 0.1s linear}
  .title{font-size:14px;font-weight:600}
  .brand{font-size:11px;color:#8E95A5;margin-left:8px}
  .controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  button,select{background:#171A21;color:#E5E7EB;border:1px solid #2A2F3D;border-radius:4px;padding:6px 10px;font-size:12px;cursor:pointer}
  button.active{background:#F2F3F5;color:#090A0D;border-color:#F2F3F5;font-weight:600}
  main{max-width:980px;margin:0 auto;padding:24px 16px 72px}
  .strip{display:flex;flex-direction:column;gap:${Math.max(8, ep.gutterPx)}px;align-items:center}
  .panel-card{width:100%;max-width:var(--reader-w, 720px);box-shadow:0 18px 42px rgba(0,0,0,0.45);overflow:hidden;position:relative;border-radius:4px}
  .panel-card img{width:100%;height:auto;display:block;transition:transform 3.5s ease-out}
  .pager,.anim{display:none;flex-direction:column;align-items:center;gap:14px}
  .pager.on,.anim.on{display:flex}
  .strip.off{display:none}
  .nav-bar{display:flex;align-items:center;gap:12px;font-size:12px;color:#9CA3AF}
  .caption-bar{width:100%;max-width:var(--reader-w, 720px);background:#111318;border:1px solid #232732;padding:12px 16px;border-radius:4px;font-size:13px;line-height:1.45;color:#E5E7EB}
</style>
</head>
<body>
<div class="progress-wrap"><div id="progress-bar" class="progress-bar"></div></div>
<header>
  <div><span class="title">${safeTitle}</span><span class="brand">${safeBrand} · ${panelUrls.length} viñetas</span></div>
  <div class="controls">
    <select id="jump-select" aria-label="Ir a viñeta"></select>
    <select id="zoom-select" aria-label="Zoom de lectura">
      <option value="540px">Zoom 75%</option>
      <option value="720px" selected>Zoom 100%</option>
      <option value="900px">Zoom 125%</option>
    </select>
    <button id="btn-strip" class="active" type="button">Lectura vertical</button>
    <button id="btn-page" type="button">Páginas</button>
    <button id="btn-anim" type="button">Reproducir Animado</button>
  </div>
</header>
<main>
  <section id="view-strip" class="strip"></section>
  <section id="view-pager" class="pager">
    <div class="nav-bar">
      <button id="prev-btn" type="button">Anterior (←)</button>
      <span id="page-label">1 / ${panelUrls.length}</span>
      <button id="next-btn" type="button">Siguiente (→)</button>
    </div>
    <div class="panel-card"><img id="pager-img" alt="Viñeta"/></div>
  </section>
  <section id="view-anim" class="anim">
    <div class="nav-bar">
      <button id="anim-toggle" type="button">Pausar</button>
      <button id="anim-restart" type="button">Reiniciar</button>
      <span id="anim-label">1 / ${panelUrls.length}</span>
    </div>
    <div class="panel-card"><img id="anim-img" alt="Viñeta animada"/></div>
    <div id="anim-caption" class="caption-bar"></div>
  </section>
</main>
<script>
const DATA = ${payload};
const stripEl = document.getElementById('view-strip');
const pagerEl = document.getElementById('view-pager');
const animEl = document.getElementById('view-anim');
const btnStrip = document.getElementById('btn-strip');
const btnPage = document.getElementById('btn-page');
const btnAnim = document.getElementById('btn-anim');
const pagerImg = document.getElementById('pager-img');
const pageLabel = document.getElementById('page-label');
const animImg = document.getElementById('anim-img');
const animLabel = document.getElementById('anim-label');
const animCaption = document.getElementById('anim-caption');
const jumpSel = document.getElementById('jump-select');
const zoomSel = document.getElementById('zoom-select');
const progressBar = document.getElementById('progress-bar');
let idx = 0, animIdx = 0, animPlaying = false, animTimer = null, ac = null;

function playSfx(name) {
  if (!name || name === 'none') return;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = name === 'boom' ? 'sawtooth' : name === 'laser' ? 'square' : 'triangle';
    const f0 = name === 'boom' ? 140 : name === 'laser' ? 920 : 480;
    const f1 = name === 'boom' ? 38 : name === 'laser' ? 220 : 680;
    o.frequency.setValueAtTime(f0, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(f1, ac.currentTime + 0.18);
    g.gain.setValueAtTime(0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.22);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.24);
  } catch {}
}

DATA.panels.forEach((p, i) => {
  const wrap = document.createElement('div');
  wrap.className = 'panel-card';
  wrap.id = 'panel-' + i;
  const img = document.createElement('img');
  img.src = p.dataUrl;
  img.alt = p.title;
  img.loading = i > 3 ? 'lazy' : 'eager';
  wrap.appendChild(img);
  stripEl.appendChild(wrap);
  const opt = document.createElement('option');
  opt.value = String(i);
  opt.textContent = '#' + (i + 1) + ' · ' + p.title.slice(0, 28);
  jumpSel.appendChild(opt);
});

zoomSel.onchange = () => {
  document.documentElement.style.setProperty('--reader-w', zoomSel.value);
};

jumpSel.onchange = () => {
  const n = Number(jumpSel.value) || 0;
  idx = n;
  animIdx = n;
  if (pagerEl.classList.contains('on')) syncPage();
  else if (animEl.classList.contains('on')) runAnimFrame();
  else document.getElementById('panel-' + n)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

addEventListener('scroll', () => {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  progressBar.style.width = Math.min(100, Math.round((window.scrollY / max) * 100)) + '%';
});

function syncPage() {
  if (!DATA.panels.length) return;
  pagerImg.src = DATA.panels[idx].dataUrl;
  pagerImg.alt = DATA.panels[idx].title;
  pageLabel.textContent = (idx + 1) + ' / ' + DATA.panels.length + ' · ' + DATA.panels[idx].title;
  jumpSel.value = String(idx);
}

function stopAnim() {
  animPlaying = false;
  if (animTimer) { clearTimeout(animTimer); animTimer = null; }
  document.getElementById('anim-toggle').textContent = 'Reproducir';
}

function runAnimFrame() {
  if (!DATA.panels.length) return;
  const p = DATA.panels[animIdx];
  animImg.style.transition = 'none';
  animImg.style.transform = p.cameraMotion === 'zoom-in' ? 'scale(1)' : p.cameraMotion === 'pan-left' ? 'translateX(2%)' : p.cameraMotion === 'pan-right' ? 'translateX(-2%)' : 'none';
  animImg.src = p.dataUrl;
  animLabel.textContent = (animIdx + 1) + ' / ' + DATA.panels.length + ' · ' + p.title;
  animCaption.textContent = p.caption || p.title;
  playSfx(p.sfxName);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    animImg.style.transition = 'transform ' + (p.durationSec || 3.5) + 's ease-out';
    animImg.style.transform = p.cameraMotion === 'zoom-in' ? 'scale(1.08)' : p.cameraMotion === 'pan-left' ? 'translateX(-2%)' : p.cameraMotion === 'pan-right' ? 'translateX(2%)' : 'none';
  }));
  if (animPlaying) {
    animTimer = setTimeout(() => {
      animIdx = (animIdx + 1) % DATA.panels.length;
      runAnimFrame();
    }, (p.durationSec || 3.5) * 1000);
  }
}

function setMode(m) {
  btnStrip.classList.toggle('active', m === 'strip');
  btnPage.classList.toggle('active', m === 'page');
  btnAnim.classList.toggle('active', m === 'anim');
  stripEl.classList.toggle('off', m !== 'strip');
  pagerEl.classList.toggle('on', m === 'page');
  animEl.classList.toggle('on', m === 'anim');
  if (m === 'page') { stopAnim(); syncPage(); }
  else if (m === 'anim') { animPlaying = true; document.getElementById('anim-toggle').textContent = 'Pausar'; runAnimFrame(); }
  else { stopAnim(); }
}

btnStrip.onclick = () => setMode('strip');
btnPage.onclick = () => setMode('page');
btnAnim.onclick = () => setMode('anim');
document.getElementById('anim-toggle').onclick = () => {
  if (animPlaying) stopAnim();
  else { animPlaying = true; document.getElementById('anim-toggle').textContent = 'Pausar'; runAnimFrame(); }
};
document.getElementById('anim-restart').onclick = () => {
  if (animTimer) clearTimeout(animTimer);
  animIdx = 0; animPlaying = true;
  document.getElementById('anim-toggle').textContent = 'Pausar';
  runAnimFrame();
};
document.getElementById('prev-btn').onclick = () => { if (idx > 0) { idx--; syncPage(); } };
document.getElementById('next-btn').onclick = () => { if (idx < DATA.panels.length - 1) { idx++; syncPage(); } };
addEventListener('keydown', (e) => {
  if (!pagerEl.classList.contains('on')) return;
  if (e.key === 'ArrowRight' || e.key === ' ') { if (idx < DATA.panels.length - 1) { idx++; syncPage(); } }
  if (e.key === 'ArrowLeft') { if (idx > 0) { idx--; syncPage(); } }
});
</script>
</body>
</html>`;

  return html;
}

export async function exportWebtoonReaderHtml(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>
) {
  const html = await buildWebtoonReaderHtml(project, mediaMap);
  downloadBlob(
    new Blob([html], { type: "text/html;charset=utf-8" }),
    `${slugifyName(project.webtoon.title, "comic-digital")}-lector.html`
  );
}

function formatStamp(sec: number, separator: "," | "."): string {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const hrs = Math.floor(msTotal / 3600000);
  const mins = Math.floor(msTotal / 60000) % 60;
  const secs = Math.floor(msTotal / 1000) % 60;
  const ms = msTotal % 1000;
  return (
    [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":") +
    separator +
    String(ms).padStart(3, "0")
  );
}

export function buildSrt(slides: SlideItem[]): string {
  return getVideoTimeline(slides)
    .map(
      (seg, i) =>
        `${i + 1}\n${formatStamp(seg.start, ",")} --> ${formatStamp(
          seg.end,
          ","
        )}\n${seg.slide.subtitle || seg.slide.headline}\n`
    )
    .join("\n");
}

export function buildVtt(slides: SlideItem[]): string {
  return (
    "WEBVTT\n\n" +
    getVideoTimeline(slides)
      .map(
        (seg) =>
          `${formatStamp(seg.start, ".")} --> ${formatStamp(seg.end, ".")}\n${(
            seg.slide.subtitle || seg.slide.headline
          )
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")}\n`
      )
      .join("\n")
  );
}

export function concatenateWavClips(
  clips: { index: number; audioBase64: string }[]
): { wavBlob: Blob; durationsByIndex: Map<number, number> } {
  const byteChunks: Uint8Array[] = [];
  const durationsByIndex = new Map<number, number>();
  let totalDataLength = 0;
  let headerTemplate: Uint8Array | null = null;

  for (const clip of clips) {
    const raw = Uint8Array.from(atob(clip.audioBase64), (c) => c.charCodeAt(0));
    if (raw.length <= 44) continue;

    if (!headerTemplate) {
      headerTemplate = raw.slice(0, 44);
    }

    const pcm = raw.slice(44);
    // Gemini TTS unary WAV: 24kHz, mono, 16-bit = 48000 bytes/sec
    const durationSec = Math.max(0.8, Math.ceil((pcm.length / 48000) * 10) / 10);
    durationsByIndex.set(clip.index, durationSec + 0.25);

    byteChunks.push(pcm);
    totalDataLength += pcm.length;

    // 0.25s silence gap between scenes (12000 bytes = 6000 samples * 2 bytes)
    const pause = new Uint8Array(12000);
    byteChunks.push(pause);
    totalDataLength += pause.length;
  }

  if (!headerTemplate) {
    throw new Error("No se recibieron clips WAV válidos.");
  }

  const finalBytes = new Uint8Array(44 + totalDataLength);
  finalBytes.set(headerTemplate, 0);
  const view = new DataView(finalBytes.buffer);
  view.setUint32(4, 36 + totalDataLength, true);
  view.setUint32(40, totalDataLength, true);

  let offset = 44;
  for (const chunk of byteChunks) {
    finalBytes.set(chunk, offset);
    offset += chunk.length;
  }

  return {
    wavBlob: new Blob([finalBytes], { type: "audio/wav" }),
    durationsByIndex,
  };
}

export function encodePcmChannelsToWavBlob(
  channels: Float32Array[],
  sampleRate = 44100
): Blob {
  const numChannels = Math.max(1, Math.min(2, channels.length));
  const length = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let pos = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] ?? 0));
      view.setInt16(pos, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      pos += 2;
    }
  }

  return new Blob([buffer], { type: "audio/wav" });
}

export function audioBufferToWavBlob(audioBuffer: AudioBuffer): Blob {
  const channels: Float32Array[] = [];
  const count = Math.min(2, audioBuffer.numberOfChannels);
  for (let ch = 0; ch < count; ch++) {
    channels.push(audioBuffer.getChannelData(ch));
  }
  return encodePcmChannelsToWavBlob(channels, audioBuffer.sampleRate);
}

export async function mixAudioTracksToWavBlob(opts: {
  voiceFile?: File;
  voiceVolume?: number;
  voiceOffsetSec?: number;
  musicFile?: File;
  musicVolume?: number;
  musicOffsetSec?: number;
  totalDurationSec: number;
  sampleRate?: number;
}): Promise<Blob> {
  const sampleRate = opts.sampleRate ?? 44100;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const decodeCtx = new AC();
  try {
    const voiceBuf = opts.voiceFile
      ? await decodeCtx.decodeAudioData(await opts.voiceFile.arrayBuffer())
      : null;
    const musicBuf = opts.musicFile
      ? await decodeCtx.decodeAudioData(await opts.musicFile.arrayBuffer())
      : null;

    const maxTrackDur = Math.max(
      opts.totalDurationSec,
      voiceBuf ? voiceBuf.duration + Math.max(0, opts.voiceOffsetSec ?? 0) : 0,
      musicBuf ? musicBuf.duration + Math.max(0, opts.musicOffsetSec ?? 0) : 0
    );
    const renderFrames = Math.max(sampleRate, Math.ceil(maxTrackDur * sampleRate));
    const offline = new OfflineAudioContext(2, renderFrames, sampleRate);

    if (voiceBuf) {
      const src = offline.createBufferSource();
      src.buffer = voiceBuf;
      const gain = offline.createGain();
      gain.gain.value = opts.voiceVolume ?? 0.85;
      src.connect(gain);
      gain.connect(offline.destination);
      const off = opts.voiceOffsetSec ?? 0;
      if (off >= 0) src.start(off);
      else src.start(0, Math.min(voiceBuf.duration, -off));
    }

    if (musicBuf) {
      const src = offline.createBufferSource();
      src.buffer = musicBuf;
      const gain = offline.createGain();
      gain.gain.value = opts.musicVolume ?? 0.42;
      src.connect(gain);
      gain.connect(offline.destination);
      const off = opts.musicOffsetSec ?? 0;
      if (off >= 0) src.start(off);
      else src.start(0, Math.min(musicBuf.duration, -off));
    }

    const rendered = await offline.startRendering();
    return audioBufferToWavBlob(rendered);
  } finally {
    await decodeCtx.close().catch(() => {});
  }
}

export async function packPortableProject(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>
): Promise<Blob> {
  const zip = new JSZip();
  const manifest: { id: string; path: string; name: string; kind: string; mimeType: string }[] = [];

  for (const asset of mediaMap.values()) {
    const path = `medios/${asset.id}-${slugifyName(asset.name, "archivo")}`;
    zip.file(path, await asset.file.arrayBuffer());
    manifest.push({
      id: asset.id,
      path,
      name: asset.name,
      kind: asset.kind,
      mimeType: asset.mimeType,
    });
  }

  const payload = {
    ...project,
    updatedAt: new Date().toISOString(),
    portableManifest: manifest,
  };
  zip.file("proyecto.json", JSON.stringify(payload, null, 2));
  return zip.generateAsync({ type: "blob" });
}

export async function unpackPortableProject(file: File): Promise<{
  project: PubliForgeProject;
  assets: MediaAsset[];
}> {
  if (/\.json$/i.test(file.name)) {
    const parsed = JSON.parse(await file.text());
    if (!parsed || parsed.app !== "publiforge") {
      throw new Error("El JSON no pertenece a un proyecto PubliForge.");
    }
    return { project: parsed as PubliForgeProject, assets: [] };
  }

  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const jsonFile = zip.file("proyecto.json");
  if (!jsonFile) {
    throw new Error("El archivo ZIP no contiene proyecto.json.");
  }

  const raw = JSON.parse(await jsonFile.async("string"));
  if (!raw || raw.app !== "publiforge") {
    throw new Error("Proyecto ZIP no válido.");
  }

  const manifest: { id: string; path: string; name: string; kind: "image" | "audio" | "video"; mimeType: string }[] =
    Array.isArray(raw.portableManifest) ? raw.portableManifest : [];
  delete raw.portableManifest;

  const assets: MediaAsset[] = [];
  for (const entry of manifest) {
    const f = zip.file(entry.path);
    if (!f) continue;
    const restoredBlob = await f.async("blob");
    const restoredFile = new File([restoredBlob], entry.name, {
      type: entry.mimeType,
    });
    const url = URL.createObjectURL(restoredFile);
    const bitmap =
      entry.kind === "image" ? await createImageBitmap(restoredFile) : undefined;
    assets.push({
      id: entry.id,
      name: entry.name,
      kind: entry.kind,
      mimeType: entry.mimeType,
      file: restoredFile,
      url,
      bitmap,
    });
  }

  return { project: raw as PubliForgeProject, assets };
}

function escapeSafeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildMotorWebappHtml(motor: MotorWebappData): string {
  const kind = motor.templateKind || "guia";
  const isPaper = motor.theme === "paper";
  const bg = isPaper ? "#F5F2EA" : "#090A0D";
  const card = isPaper ? "#FFFFFF" : "#111318";
  const border = isPaper ? "#D6D1C4" : "#272B36";
  const fg = isPaper ? "#18181B" : "#F2F3F5";
  const muted = isPaper ? "#52525B" : "#9CA3AF";
  const accent = /^#[0-9A-Fa-f]{6}$/.test(motor.accentColor || "")
    ? String(motor.accentColor)
    : "#C8A464";
  const steps = motor.stepsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const stepsJson = JSON.stringify(steps).replace(/</g, "\\u003c");
  const topicEsc = escapeSafeHtml(motor.topic || "Micro-Webapp FORJAS");
  const subEsc = escapeSafeHtml(
    motor.subtitle || "Aplicación autónoma generada en MotorForge sin dependencias externas"
  );
  const audEsc = escapeSafeHtml(motor.audience || "Equipo y Clientes");
  const ctaEsc = escapeSafeHtml(motor.ctaLabel || "Ejecutar");
  const contactEsc = escapeSafeHtml(
    motor.contactInfo || "Contacto directo disponible bajo solicitud"
  );

  const hex = accent.replace("#", "");
  const r = parseInt(hex.slice(0, 2), 16) || 200;
  const g = parseInt(hex.slice(2, 4), 16) || 164;
  const b = parseInt(hex.slice(4, 6), 16) || 100;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const accentInk = luminance > 0.58 ? "#090A0D" : "#FFFFFF";

  if (kind === "landing" || kind === "portfolio") {
    const parsedItems = steps.map((line, i) => {
      const parts = line.split("|");
      const title = (parts[0] || `Bloque ${i + 1}`).trim();
      const desc = (parts[1] || "Servicio o capacidad incluida en la propuesta.").trim();
      const priceRaw = (parts[2] || "").trim();
      const priceMatch = priceRaw.replace(",", ".").match(/\d+(\.\d+)?/);
      const priceVal = priceMatch ? parseFloat(priceMatch[0]) : 0;
      return { idx: i, title, desc, priceRaw, priceVal };
    });
    const hasPrices = parsedItems.some((it) => it.priceVal > 0 || it.priceRaw.length > 0);
    const itemsJson = JSON.stringify(parsedItems).replace(/</g, "\\u003c");
    const cardsHtml = parsedItems
      .map(
        (it) =>
          `<div class="svc" data-idx="${it.idx}" data-search="${escapeSafeHtml((it.title + " " + it.desc).toLowerCase())}">` +
          `<div class="svc-top"><span class="svc-n">${String(it.idx + 1).padStart(2, "0")}</span>` +
          (it.priceRaw ? `<span class="svc-p">${escapeSafeHtml(it.priceRaw)}</span>` : "") +
          `</div><h3>${escapeSafeHtml(it.title)}</h3><p>${escapeSafeHtml(it.desc)}</p>` +
          (hasPrices
            ? `<button type="button" class="svc-pick" data-pick="${it.idx}">+ Añadir a la lista</button>`
            : "") +
          `</div>`
      )
      .join("");
    const badgeLabel =
      kind === "portfolio" ? "PORTFOLIO PROFESIONAL & SERVICIOS" : "OFERTA DIGITAL";
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${topicEsc}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:${bg};color:${fg};font-family:"Plus Jakarta Sans",system-ui,-apple-system,sans-serif;line-height:1.6}
.wrap{max-width:980px;margin:0 auto;padding:40px 22px 64px}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid ${border};padding-bottom:16px;margin-bottom:30px;font-size:12px;color:${muted}}
.tag{font-family:ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:${accent};font-weight:700}
.hero{background:${card};border:1px solid ${border};border-radius:10px;padding:32px;margin-bottom:24px}
h1{font-size:clamp(26px,4vw,40px);line-height:1.12;margin:10px 0 12px}
.sub{font-size:15px;color:${muted};max-width:660px;margin:0 0 22px}
.cta-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.btn{background:${accent};color:${accentInk};border:none;padding:11px 20px;border-radius:6px;font-weight:700;font-size:13px;cursor:pointer}
.btn-sec{background:transparent;color:${fg};border:1px solid ${border};padding:10px 18px;border-radius:6px;font-size:13px;cursor:pointer}
.toolbar{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;margin:10px 0 18px}
.search{flex:1;min-width:220px;max-width:360px;padding:9px 12px;border-radius:6px;border:1px solid ${border};background:${card};color:${fg};font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:14px;margin:12px 0 24px}
.svc{background:${card};border:1px solid ${border};border-radius:8px;padding:20px;display:flex;flex-direction:column;gap:8px;transition:border-color .15s}
.svc.selected{border-color:${accent}}
.svc-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.svc-n{font-family:ui-monospace,monospace;font-size:11px;color:${accent};font-variant-numeric:tabular-nums}
.svc-p{font-family:ui-monospace,monospace;font-size:13px;font-weight:700;color:${accent};font-variant-numeric:tabular-nums}
.svc h3{margin:0;font-size:15px}
.svc p{margin:0;font-size:13px;color:${muted};flex:1}
.svc-pick{margin-top:6px;padding:8px 12px;border-radius:6px;border:1px solid ${border};background:transparent;color:${fg};font-size:12px;font-weight:600;cursor:pointer;text-align:center}
.svc.selected .svc-pick{background:${accent};color:${accentInk};border-color:${accent}}
.summary{background:${card};border:1px solid ${accent};border-radius:8px;padding:20px;margin-bottom:20px;display:none}
.summary-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.sum-total{font-family:ui-monospace,monospace;font-size:18px;font-weight:700;color:${accent};font-variant-numeric:tabular-nums}
.contact{margin-top:20px;background:${card};border:1px solid ${border};border-radius:8px;padding:22px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px}
.notice{display:none;margin-top:14px;padding:12px;border-radius:6px;background:rgba(76,124,243,.12);border:1px solid #4C7CF3;font-size:13px}
@media print{.toolbar,.svc-pick,.btn,.btn-sec{display:none}}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <span class="tag">${badgeLabel}</span>
    <span>Dirigido a: ${audEsc}</span>
  </header>
  <section class="hero">
    <div class="tag">${audEsc}</div>
    <h1>${topicEsc}</h1>
    <p class="sub">${subEsc}</p>
    <div class="cta-row">
      <button class="btn" id="open-contact">${ctaEsc}</button>
      <button class="btn-sec" onclick="window.print()">Guardar / Imprimir PDF</button>
    </div>
    <div id="notice" class="notice"><strong>Contacto directo:</strong> ${contactEsc}</div>
  </section>
  ${parsedItems.length > 2 ? `<div class="toolbar"><input id="filter-inp" class="search" type="search" placeholder="Filtrar opciones o servicios..."/><span style="font-size:12px;color:${muted}">${parsedItems.length} opciones disponibles</span></div>` : ""}
  <section class="grid" id="svc-grid">${cardsHtml}</section>
  ${
    hasPrices
      ? `<section class="summary" id="order-box"><div class="summary-head"><div><div class="tag">Resumen Seleccionado</div><div id="order-list" style="font-size:13px;margin-top:4px;color:${fg}"></div></div><div class="cta-row"><span class="sum-total" id="order-total">0.00 €</span><button class="btn" id="copy-order">Copiar Lista</button></div></div></section>`
      : ""
  }
  <footer class="contact">
    <div><div class="tag">Contacto Directo</div><div style="font-size:14px;font-weight:600;margin-top:4px">${contactEsc}</div></div>
    <button class="btn-sec" id="copy-contact">Copiar contacto</button>
  </footer>
</div>
<script>
const ITEMS = ${itemsJson};
const chosen = new Set();
document.getElementById('open-contact').onclick=function(){var n=document.getElementById('notice');n.style.display=n.style.display==='block'?'none':'block';};
document.getElementById('copy-contact').onclick=function(){if(navigator.clipboard){navigator.clipboard.writeText(${JSON.stringify(motor.contactInfo || motor.topic)});}this.textContent='Copiado ✓';};
var filterInp=document.getElementById('filter-inp');
if(filterInp){filterInp.oninput=function(){var q=this.value.toLowerCase().trim();document.querySelectorAll('.svc').forEach(function(el){el.style.display=!q||el.getAttribute('data-search').indexOf(q)!==-1?'flex':'none';});};}
function renderOrder(){
  var box=document.getElementById('order-box');
  if(!box)return;
  if(chosen.size===0){box.style.display='none';return;}
  box.style.display='block';
  var sum=0,names=[];
  chosen.forEach(function(i){var it=ITEMS[i];if(it){sum+=it.priceVal||0;names.push(it.title+(it.priceRaw?' ('+it.priceRaw+')':''));}});
  document.getElementById('order-list').textContent=names.join(' · ');
  document.getElementById('order-total').textContent=sum.toFixed(2)+' €';
}
document.querySelectorAll('.svc-pick').forEach(function(btn){
  btn.onclick=function(){
    var idx=Number(this.getAttribute('data-pick'));
    var card=this.closest('.svc');
    if(chosen.has(idx)){chosen.delete(idx);card.classList.remove('selected');this.textContent='+ Añadir a la lista';}
    else{chosen.add(idx);card.classList.add('selected');this.textContent='✓ Seleccionado';}
    renderOrder();
  };
});
var copyOrder=document.getElementById('copy-order');
if(copyOrder){copyOrder.onclick=function(){var txt='Selección ('+${JSON.stringify(motor.topic || "Web FORJAS")}+'): '+document.getElementById('order-list').textContent+' | Total estimado: '+document.getElementById('order-total').textContent;if(navigator.clipboard){navigator.clipboard.writeText(txt);}this.textContent='Lista copiada ✓';};}
</script>
</body>
</html>`;
  }

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${topicEsc}</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:24px;min-height:100vh;background:${bg};color:${fg};font-family:Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center}
.card{background:${card};border:1px solid ${border};border-radius:10px;padding:26px;max-width:540px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.35)}
.badge{font-size:11px;font-family:monospace;letter-spacing:.12em;text-transform:uppercase;color:${accent};margin-bottom:8px}
h1{font-size:21px;margin:0 0 6px 0}
.sub{font-size:12px;color:${muted};margin:0 0 18px 0}
.row{display:flex;flex-direction:column;gap:8px;margin:14px 0}
.step{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid ${border};border-radius:6px;font-size:13px;cursor:pointer;text-align:left}
.step.done{border-color:#4C7CF3;opacity:.75;text-decoration:line-through}
.inp{width:100%;padding:9px 11px;border-radius:6px;border:1px solid ${border};background:${bg};color:${fg};font-size:13px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.btn{margin-top:14px;width:100%;background:${isPaper ? "#18181B" : "#F2F3F5"};color:${isPaper ? "#FFFFFF" : "#090A0D"};border:none;padding:11px 18px;border-radius:6px;font-weight:700;font-size:13px;cursor:pointer}
.out{margin-top:14px;padding:12px;border-radius:6px;border:1px solid #4C7CF3;background:rgba(76,124,243,.1);font-size:13px;line-height:1.5}
.bar{height:6px;background:${border};border-radius:99px;overflow:hidden;margin-top:10px}
.bar-fill{height:100%;background:${accent};width:0%;transition:width .25s}
</style>
</head>
<body>
<div class="card">
  <div class="badge">${audEsc} · ${kind.toUpperCase()}</div>
  <h1>${topicEsc}</h1>
  <p class="sub">${subEsc}</p>
  <div id="app"></div>
</div>
<script>
const KIND = ${JSON.stringify(kind)};
const STEPS = ${stepsJson};
const CTA = ${JSON.stringify(motor.ctaLabel || "Ejecutar")};
const app = document.getElementById('app');

if (KIND === 'calculadora') {
  app.innerHTML = '<div class="grid2">'
    + '<label style="font-size:11px">Cantidad / Unidades<input id="v1" class="inp" type="number" value="10"/></label>'
    + '<label style="font-size:11px">Valor Unitario (€)<input id="v2" class="inp" type="number" value="150"/></label>'
    + '<label style="font-size:11px">Multiplicador (%)<input id="v3" class="inp" type="number" value="21"/></label>'
    + '<label style="font-size:11px">Descuento (€)<input id="v4" class="inp" type="number" value="0"/></label>'
    + '</div><button class="btn" id="calc-btn">' + CTA + '</button><div id="out" class="out" style="display:none"></div>';
  const calc = () => {
    const a = Number(document.getElementById('v1').value)||0;
    const b = Number(document.getElementById('v2').value)||0;
    const p = Number(document.getElementById('v3').value)||0;
    const d = Number(document.getElementById('v4').value)||0;
    const base = Math.max(0, a * b - d);
    const total = base * (1 + p / 100);
    const out = document.getElementById('out');
    out.style.display = 'block';
    out.innerHTML = 'Base neta: <strong>' + base.toFixed(2) + ' €</strong> · Total con ' + p + '%: <strong>' + total.toFixed(2) + ' €</strong>';
  };
  document.getElementById('calc-btn').onclick = calc;
} else if (KIND === 'quiz') {
  const qs = STEPS.length ? STEPS : ['Fase inicial configurada', 'Validación técnica', 'Publicación final'];
  let idx = 0, score = 0;
  const renderQ = () => {
    if (idx >= qs.length) {
      app.innerHTML = '<div class="out">Diagnóstico completado: <strong>' + score + ' / ' + qs.length + ' puntos</strong></div>'
        + '<button class="btn" onclick="location.reload()">Reiniciar Diagnóstico</button>';
      return;
    }
    app.innerHTML = '<div style="font-size:12px;margin-bottom:8px">Pregunta ' + (idx+1) + ' de ' + qs.length + '</div>'
      + '<div style="font-size:15px;font-weight:600;margin-bottom:14px">' + qs[idx] + '</div>'
      + '<div class="grid2"><button class="btn" id="yes">Sí / Implementado</button><button class="btn" id="no" style="opacity:.7">Pendiente</button></div>';
    document.getElementById('yes').onclick = () => { score++; idx++; renderQ(); };
    document.getElementById('no').onclick = () => { idx++; renderQ(); };
  };
  renderQ();
} else {
  const state = STEPS.map(() => false);
  const draw = () => {
    const done = state.filter(Boolean).length;
    const pct = STEPS.length ? Math.round((done / STEPS.length) * 100) : 100;
    app.innerHTML = '<div class="bar"><div class="bar-fill" style="width:' + pct + '%"></div></div>'
      + '<div style="font-size:11px;margin-top:6px;opacity:.75">Progreso: ' + done + '/' + STEPS.length + ' (' + pct + '%)</div>'
      + '<div class="row">' + STEPS.map((s,i) => '<button class="step ' + (state[i] ? 'done' : '') + '" data-i="' + i + '">' + (state[i] ? '✓ ' : '○ ') + s + '</button>').join('') + '</div>'
      + '<button class="btn" id="run-all">' + CTA + '</button>'
      + '<div id="out" class="out" style="display:' + (pct===100?'block':'none') + '">Secuencia operativa validada al 100%.</div>';
    app.querySelectorAll('.step').forEach((el) => {
      el.onclick = () => { const i = Number(el.getAttribute('data-i')); state[i] = !state[i]; draw(); };
    });
    document.getElementById('run-all').onclick = () => { state.fill(true); draw(); };
  };
  draw();
}
</script>
</body>
</html>`;
}

export function buildOficioDocumentHtml(oficio: OficioDocData): string {
  const taxRate = oficio.taxRate ?? 21;
  const irpfRate = oficio.irpfRate ?? 0;
  const subtotal = oficio.items.reduce((acc, i) => acc + i.qty * i.price, 0);
  const taxAmount = subtotal * (taxRate / 100);
  const irpfAmount = subtotal * (irpfRate / 100);
  const total = subtotal + taxAmount - irpfAmount;

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"/><title>${escapeSafeHtml(oficio.title)}</title>
<style>body{font-family:Inter,system-ui,sans-serif;padding:40px;max-width:780px;margin:auto;color:#141413}
table{width:100%;border-collapse:collapse;margin:20px 0}th,td{border-bottom:1px solid #d6d3cd;padding:10px 6px;text-align:left;font-size:13px}
.right{text-align:right}.tot{font-size:16px;font-weight:700}@media print{body{padding:16px}}</style></head>
<body><h1>${escapeSafeHtml(oficio.title)}</h1>
${oficio.issuerName ? `<p><strong>Emisor:</strong> ${escapeSafeHtml(oficio.issuerName)}${oficio.issuerTaxId ? ` · ${escapeSafeHtml(oficio.issuerTaxId)}` : ""}</p>` : ""}
<p><strong>Tipo:</strong> ${escapeSafeHtml(oficio.docType)} · <strong>Cliente:</strong> ${escapeSafeHtml(oficio.client)} · <strong>Fecha:</strong> ${escapeSafeHtml(oficio.date)}</p>
<p>${escapeSafeHtml(oficio.body)}</p>
<table><thead><tr><th>Concepto</th><th class="right">Cant.</th><th class="right">Precio</th><th class="right">Importe</th></tr></thead><tbody>
${oficio.items.map((it) => `<tr><td>${escapeSafeHtml(it.desc)}</td><td class="right">${it.qty}</td><td class="right">${it.price.toFixed(2)} €</td><td class="right">${(it.qty * it.price).toFixed(2)} €</td></tr>`).join("")}
</tbody></table>
<p class="right">Subtotal: ${subtotal.toFixed(2)} €<br/>IVA (${taxRate}%): +${taxAmount.toFixed(2)} €${irpfRate > 0 ? `<br/>Retención IRPF (${irpfRate}%): -${irpfAmount.toFixed(2)} €` : ""}<br/><span class="tot">TOTAL A COBRAR: ${total.toFixed(2)} €</span></p>
<p style="font-size:12px;color:#57534e">${escapeSafeHtml(oficio.notes)}</p></body></html>`;
}

export function buildTiempoCalendarIcs(events: TiempoEvent[]): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PubliForge//TiempoForge//ES",
    ...events.flatMap((ev) => {
      const dt = `${ev.date.replace(/-/g, "")}T${(ev.time || "10:00").replace(":", "")}00`;
      return [
        "BEGIN:VEVENT",
        `UID:${ev.id}@publiforge`,
        `DTSTART:${dt}`,
        `SUMMARY:${ev.text} (${ev.channel})`,
        "END:VEVENT",
      ];
    }),
    "END:VCALENDAR",
  ].join("\r\n");
}

export async function exportAutoempleoClientKitZip(project: PubliForgeProject) {
  const forges = project.forges ?? defaultForgeSuite();
  const baseName = slugifyName(project.brief.name || project.brief.brand, "autoempleo");
  const zip = new JSZip();

  zip.file("01-web-portfolio.html", buildMotorWebappHtml(forges.motor));
  zip.file("02-presupuesto-factura.html", buildOficioDocumentHtml(forges.oficio));
  zip.file("03-calendario-entregas.ics", buildTiempoCalendarIcs(forges.tiempo.events));

  const copiesTxt = project.networkCopies
    .map(
      (c) =>
        `=== ${c.network} ===\nGANCHO: ${c.hook}\nCUERPO: ${c.body}\nCTA: ${c.cta}\nHASHTAGS: ${c.hashtags}\n`
    )
    .join("\n");
  zip.file(
    "04-copys-captacion.txt",
    copiesTxt || `Proyecto: ${project.brief.name}\nPropuesta: ${project.brief.valueProp}\n`
  );

  const mundoMd = [
    `# ${forges.mundo.worldName || project.brief.brand}`,
    `*Marco: ${forges.mundo.era}*`,
    "",
    ...forges.mundo.entries.map(
      (ent) => `## ${ent.name} (${ent.kind})\n**Responsable:** ${ent.owner}\n\n${ent.value}\n\n${ent.lore}`
    ),
  ].join("\n\n");
  zip.file("05-biblia-proyecto.md", mundoMd);

  const readme = [
    `KIT COMERCIAL AUTOEMPLEO · ${project.brief.brand || project.brief.name}`,
    `Generado: ${new Date().toLocaleDateString("es-ES")}`,
    "",
    "Contenido listo para entregar o publicar de forma 100% autónoma y legal:",
    "1. 01-web-portfolio.html -> Súbelo a Netlify Drop, GitHub Pages o tu propio dominio sin servidor ni cuotas.",
    "2. 02-presupuesto-factura.html -> Ábrelo en el navegador y usa Ctrl+P / Guardar como PDF para enviar al cliente (incluye desglose IVA/IRPF editable en OficioForge).",
    "3. 03-calendario-entregas.ics -> Importa tus hitos de 30 días en Google Calendar, Outlook o Apple Calendar.",
    "4. 04-copys-captacion.txt -> Textos comerciales listos para publicar en tus redes.",
    "5. 05-biblia-proyecto.md -> Documentación base del universo/oferta del proyecto.",
    "",
    "Nota legal: Revisa tus datos fiscales reales (NIF, domicilio y epígrafe fiscal vigente en tu país) antes de emitir facturas definitivas.",
  ].join("\n");
  zip.file("LEEME-ENTREGA-COMERCIAL.txt", readme);

  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, `${baseName}-kit-autoempleo.zip`);
}

export async function exportMarDeVidrioBundleZip(
  project: PubliForgeProject,
  envelope: Record<string, unknown>
) {
  const baseName = slugifyName(project.brief.name || project.brief.brand, "mar-de-vidrio");
  const zip = new JSZip();

  const assets: { url: string; filename: string }[] = [
    { url: "/assets/aistudio/Mar_de_Vidrio_29b97d46.html", filename: "Mar_de_Vidrio.html" },
    { url: "/assets/aistudio/router_multi_ia_d51efa33.py", filename: "router_multi_ia.py" },
    { url: "/assets/aistudio/config_36ea9f3a.json", filename: "config.json" },
  ];

  await Promise.all(
    assets.map(async (item) => {
      const res = await fetch(item.url);
      if (!res.ok) {
        throw new Error(`No se pudo cargar ${item.filename} (${res.status}).`);
      }
      const text = await res.text();
      zip.file(item.filename, text);
    })
  );

  zip.file("forjas-puente-mar-de-vidrio.json", JSON.stringify(envelope, null, 2));

  const readme = [
    "CARPETA COMPLETA MAR DE VIDRIO + ROUTER MULTI-IA + FORJAS",
    `Exportado: ${new Date().toLocaleString("es-ES")}`,
    "",
    "Archivos incluidos:",
    "1. Mar_de_Vidrio.html               -> Tu consola/entorno principal Mar de Vidrio.",
    "2. router_multi_ia.py               -> Router Python local (sin dependencias externas).",
    "3. config.json                      -> Proveedores configurados (local-ollama, claude, groq, deepseek).",
    "4. forjas-puente-mar-de-vidrio.json -> Estado actual del proyecto FORJAS listo para colaborar entre IAs.",
    "",
    "Arranque local rápido:",
    "  1) Define tus claves oficiales en tu terminal (solo las que uses):",
    "     export ANTHROPIC_API_KEY=... GROQ_API_KEY=... DEEPSEEK_API_KEY=...",
    "  2) Ejecuta en esta carpeta:",
    "     python3 router_multi_ia.py serve --port 8787",
    "  3) En FORJAS -> Motor Multi-IA elige 'Router Python Mar de Vidrio (:8787)'.",
    "",
    "Sobre Google Gemini (100% legal y oficial):",
    "  - En FORJAS, Gemini funciona exclusivamente a través de la API oficial de Google",
    "    en el servidor mediante la variable de entorno GEMINI_API_KEY (Settings -> Secrets).",
    "  - Nunca usa cookies de sesión, automatización del navegador ni claves incrustadas en el HTML.",
  ].join("\n");
  zip.file("LEEME-CONEXION-ROUTER.txt", readme);

  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, `${baseName}-carpeta-mar-de-vidrio.zip`);
}

export async function exportCreativeReleaseKitZip(
  project: PubliForgeProject,
  mediaMap: Map<string, MediaAsset>,
  onProgress?: (msg: string) => void
) {
  const forges = project.forges ?? defaultForgeSuite();
  const baseName = slugifyName(project.brief.name || project.brief.brand, "obra");
  const zip = new JSZip();

  onProgress?.("Renderizando portada principal...");
  const coverSlide = project.graphic.slides[0];
  if (coverSlide) {
    const coverCanvas = document.createElement("canvas");
    renderGraphicSlide(coverCanvas, project, coverSlide, mediaMap);
    const coverBlob = await canvasToPngBlob(coverCanvas);
    zip.file("01-portada-cartel.png", coverBlob);
  }

  onProgress?.("Compilando libro interactivo y audiolibro...");
  const nf = forges.narraforge;
  zip.file(
    "02-libro-audiolibro-interactivo.html",
    buildNarraForgeInteractiveBookHtml(nf, project.brief.brand || "PubliForge")
  );

  onProgress?.("Empaquetando cómic webtoon...");
  const webtoonHtml = await buildWebtoonReaderHtml(project, mediaMap);
  zip.file("03-comic-webtoon-lector.html", webtoonHtml);

  onProgress?.("Sintetizando banda sonora WAV...");
  const { wavBlob } = synthesizeSequencerPatternWav(forges.music);
  zip.file("04-banda-sonora.wav", wavBlob);

  zip.file("05-subtitulos-video.srt", buildSrt(project.graphic.slides));

  const copiesTxt = project.networkCopies
    .map(
      (c) =>
        `=== ${c.network} ===\nGANCHO: ${c.hook}\nCUERPO: ${c.body}\nCTA: ${c.cta}\nHASHTAGS: ${c.hashtags}\n`
    )
    .join("\n");
  zip.file(
    "06-copys-lanzamiento.txt",
    copiesTxt ||
      `Título: ${project.brief.name || nf.title}\nMarca/Autor: ${project.brief.brand}\nPropuesta: ${project.brief.valueProp}\nCTA: ${project.brief.cta}\n`
  );

  const guide = [
    `KIT PUBLICACIÓN COMPLETA DE OBRA · ${project.brief.name || nf.title || "Obra Indie"}`,
    `Autor / Marca: ${project.brief.brand || "Creador Independiente"}`,
    `Generado: ${new Date().toLocaleDateString("es-ES")}`,
    "",
    "=== ARCHIVOS INCLUIDOS (100% AUTÓNOMOS Y SIN CUOTAS) ===",
    "1. 01-portada-cartel.png                 -> Portada lista para redes, tienda o carátula.",
    "2. 02-libro-audiolibro-interactivo.html  -> Libro web con lector Noche/Sepia/Papel + voz integrada.",
    "3. 03-comic-webtoon-lector.html          -> Cómic/webtoon autónomo con scroll vertical, modo página y cine.",
    "4. 04-banda-sonora.wav                   -> Pista musical original sintetizada en WAV estéreo.",
    "5. 05-subtitulos-video.srt               -> Subtítulos sincronizados para vídeo promocional o trailer.",
    "6. 06-copys-lanzamiento.txt              -> Textos promocionales por red social.",
    "",
    "=== PUBLICACIÓN LEGAL Y GRATUITA (SIN COMISIONES NI TRAMPAS) ===",
    "- Itch.io (gratis): Ideal para publicar libros HTML, cómics y juegos 2D/3D con página propia o botón de apoyo voluntario.",
    "- GitHub Pages o Netlify Drop (gratis): Arrastra la carpeta y tendrás URL pública HTTPS al instante sin pagar servidor.",
    "- Entrega directa / USB / PDF: Abre cualquier .html en Chrome, Edge o Firefox y funciona 100% offline.",
    "",
    "=== PROTECCIÓN BÁSICA DE AUTORÍA Y ANTI-SCAM ===",
    "- Conserva este .ZIP fechado con tus archivos originales antes de publicarlos.",
    "- Revisa siempre que usas únicamente música, textos e imágenes creadas por ti o con licencia comercial válida.",
    "- Si realizas encargos para terceros, usa los contratos y actas de entrega de OficioForge antes de enviar editables.",
  ].join("\n");
  zip.file("07-LICENCIA-Y-PUBLICACION-GRATIS.txt", guide);

  onProgress?.("Comprimiendo Kit Publicación (.ZIP)...");
  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, `${baseName}-kit-publicacion-obra.zip`);
}



