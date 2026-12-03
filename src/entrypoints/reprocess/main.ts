// Pagina «Configuracoes e reprocessar» (DEC-017, DEC-023), aberta pela engrenagem do popup:
// - as preferencias do «Exportar» (`cdc.exportSettings`): formatos, opcoes e o modelo da subpasta;
// - o «Reprocessar»: gera os formatos marcados a partir de arquivos guardados — resposta bruta do
//   Claude ou JSON do CDC —, sem buscar a conversa de novo. A bruta e a subpasta nao valem aqui.
import { browser } from 'wxt/browser';
import { createIdGenerator } from '../../core/ids';
import { reprocessFile, reprocessFolder } from '../../popup/reprocess';
import { parseSettings, SETTINGS_KEY, type ExportSettings } from '../../popup/settings';

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const fileInput = $<HTMLInputElement>('files');
const runButton = $<HTMLButtonElement>('run');
const statusEl = $<HTMLParagraphElement>('status');
const results = $<HTMLUListElement>('results');
const boxes = {
  simpleMd: $<HTMLInputElement>('fmt-simple'),
  raw: $<HTMLInputElement>('fmt-raw'),
  lunoda: $<HTMLInputElement>('fmt-lunoda'),
  cdcJson: $<HTMLInputElement>('fmt-cdc'),
  writtenFiles: $<HTMLInputElement>('fmt-writes'),
  drafts: $<HTMLInputElement>('opt-drafts'),
  thinking: $<HTMLInputElement>('opt-thinking'),
  files: $<HTMLInputElement>('opt-files'),
};
const folderInput = $<HTMLInputElement>('opt-folder');

let chosen: File[] = [];
let settings: ExportSettings = parseSettings(undefined);

function say(text: string, kind: 'info' | 'ok' | 'error' = 'info'): void {
  statusEl.textContent = text;
  statusEl.dataset.kind = kind;
}

/** Le as caixas e o modelo da subpasta desta pagina. */
function readBoxes(): ExportSettings {
  return {
    includeThinking: boxes.thinking.checked,
    includeFiles: boxes.files.checked,
    formats: {
      lunoda: boxes.lunoda.checked,
      simpleMd: boxes.simpleMd.checked,
      cdcJson: boxes.cdcJson.checked,
      raw: boxes.raw.checked,
      writtenFiles: boxes.writtenFiles.checked,
    },
    includeDrafts: boxes.drafts.checked,
    folderTemplate: folderInput.value,
  };
}

function choose(list: FileList | null): void {
  chosen = list ? Array.from(list).filter((f) => f.name.toLowerCase().endsWith('.json')) : [];
  runButton.disabled = chosen.length === 0;
  say(
    chosen.length ? `${chosen.length} arquivo(s) escolhido(s).` : 'Nenhum arquivo .json escolhido.',
  );
}

/** Baixa um texto como arquivo (caminho relativo a Downloads). */
async function download(text: string, filename: string, type: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([text], { type }));
  await browser.downloads.download({ url, filename, saveAs: false });
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function addResult(text: string, error = false): void {
  const li = document.createElement('li');
  li.textContent = text;
  if (error) li.className = 'error';
  results.append(li);
}

async function main(): Promise<void> {
  const stored = await browser.storage.local.get(SETTINGS_KEY);
  settings = parseSettings(stored[SETTINGS_KEY]);
  boxes.simpleMd.checked = settings.formats.simpleMd;
  boxes.raw.checked = settings.formats.raw;
  folderInput.value = settings.folderTemplate;
  boxes.lunoda.checked = settings.formats.lunoda;
  boxes.cdcJson.checked = settings.formats.cdcJson;
  boxes.writtenFiles.checked = settings.formats.writtenFiles;
  boxes.drafts.checked = settings.includeDrafts;
  boxes.thinking.checked = settings.includeThinking;
  boxes.files.checked = settings.includeFiles;
  const save = () => {
    settings = readBoxes();
    void browser.storage.local.set({ [SETTINGS_KEY]: settings });
  };
  for (const box of Object.values(boxes)) box.addEventListener('change', save);
  folderInput.addEventListener('input', save);

  fileInput.addEventListener('change', () => choose(fileInput.files));
  // A pagina INTEIRA recebe o arraste (pedido do dono, 2026-11-27), nao so a caixa pontilhada.
  // `dragenter`/`dragleave` disparam a cada elemento filho cruzado: o contador evita o destaque piscar.
  const page = document.documentElement;
  let dragDepth = 0;
  document.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    page.classList.add('over');
  });
  document.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) page.classList.remove('over');
  });
  // Sem o preventDefault no dragover, o navegador abre o arquivo na aba em vez de entrega-lo aqui.
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    page.classList.remove('over');
    const dropped = e.dataTransfer?.files ?? null;
    // Arrastar nao preenche o campo de arquivo sozinho: sem isto, a pagina diz «1 arquivo escolhido»
    // ao lado de um campo que mostra «Nenhum arquivo escolhido» (visto pelo dono em 2026-11-27).
    if (dropped) fileInput.files = dropped;
    choose(dropped);
  });

  runButton.addEventListener('click', async () => {
    const s = readBoxes();
    if (!s.formats.simpleMd && !s.formats.lunoda && !s.formats.cdcJson && !s.formats.writtenFiles) {
      return say('Marque ao menos um formato.', 'error');
    }
    runButton.disabled = true;
    results.replaceChildren();
    const now = new Date();
    const folder = reprocessFolder(now);
    let ok = 0;
    for (const file of chosen) {
      const r = reprocessFile(await file.text(), s, {
        newId: createIdGenerator(),
        now: now.toISOString(),
      });
      if (!r.ok) {
        addResult(`${file.name}: ${r.error}`, true);
        continue;
      }
      for (const f of r.files) await download(f.content, `${folder}/${f.filename}`, f.mime);
      ok++;
      const from = r.kind === 'raw' ? 'resposta bruta' : 'JSON do CDC';
      addResult(`${r.baseName} (${r.turns} turnos, de ${from}): ${r.files.length} arquivo(s).`);
    }
    const bad = chosen.length - ok;
    say(
      `Pronto: ${ok} de ${chosen.length} reprocessado(s) em Downloads/${folder}.` +
        (bad ? ` ${bad} com erro (veja a lista).` : ''),
      bad ? 'error' : 'ok',
    );
    runButton.disabled = false;
  });
}

void main();
