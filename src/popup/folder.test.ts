import { describe, expect, it } from 'vitest';
import { DEFAULT_FOLDER_TEMPLATE, exportFolder, inFolder, projectName } from './folder';

describe('projectName', () => {
  it('tira o numero do fim do titulo', () => {
    expect(projectName('Mapoteca 23')).toBe('Mapoteca');
    expect(projectName('Cinzeiro Story 3')).toBe('Cinzeiro Story');
    expect(projectName('CDC 2')).toBe('CDC');
  });

  it('sem numero no fim fica o titulo inteiro; numero no meio nao conta', () => {
    expect(projectName('Hey Mother')).toBe('Hey Mother');
    expect(projectName('Catalog Figma v10 - v11')).toBe('Catalog Figma v10 - v');
    expect(projectName('F2 do popup')).toBe('F2 do popup');
  });

  it('titulo so com numero ou vazio nao deixa nome vazio', () => {
    expect(projectName('2026')).toBe('2026');
    expect(projectName('   ')).toBe('conversa');
  });
});

describe('exportFolder', () => {
  it('modelo padrao da a pasta de historico do projeto', () => {
    expect(exportFolder(DEFAULT_FOLDER_TEMPLATE, 'Mapoteca 23')).toBe(
      '- Histórico - Mapoteca (CDC)',
    );
  });

  it('aceita {titulo} com e sem acento', () => {
    expect(exportFolder('{título}', 'Mapoteca 23')).toBe('Mapoteca 23');
    expect(exportFolder('CDC/{titulo}', 'Mapoteca 23')).toBe('CDC/Mapoteca 23');
  });

  it('modelo vazio -> sem subpasta', () => {
    expect(exportFolder('', 'Mapoteca 23')).toBe('');
    expect(exportFolder('  ', 'Mapoteca 23')).toBe('');
  });

  it('saneia cada nivel e tira nivel vazio ou so de pontos', () => {
    expect(exportFolder('a: b/../{projeto}?', 'X 1')).toBe('a_ b/X_');
    expect(exportFolder('//{projeto}//', 'X 1')).toBe('X');
    expect(exportFolder('a\\b', 'X 1')).toBe('a/b');
  });
});

describe('inFolder', () => {
  it('junta a pasta ao nome; sem pasta, o nome sozinho', () => {
    expect(inFolder('- Histórico - X (CDC)', 'cdc-raw/a.json')).toBe(
      '- Histórico - X (CDC)/cdc-raw/a.json',
    );
    expect(inFolder('', 'a (simples).md')).toBe('a (simples).md');
  });
});
