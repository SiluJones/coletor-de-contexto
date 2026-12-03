import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, describeSettings, needsNormalization, parseSettings } from './settings';

describe('parseSettings', () => {
  it('sem nada salvo -> padrao do primeiro uso (simples + bruta, sem pensamento, com arquivos)', () => {
    expect(parseSettings(undefined)).toEqual({
      includeThinking: false,
      includeFiles: true,
      formats: { lunoda: false, simpleMd: true, cdcJson: false, raw: true, writtenFiles: false },
      includeDrafts: false,
      folderTemplate: '- Histórico - {projeto} (CDC)',
    });
  });

  it('le o que foi salvo', () => {
    const saved = {
      includeThinking: true,
      includeFiles: false,
      formats: { lunoda: false, simpleMd: true, cdcJson: true, raw: false, writtenFiles: true },
      includeDrafts: true,
      folderTemplate: '',
    };
    expect(parseSettings(saved)).toEqual(saved);
  });

  it('completa campo ausente ou com tipo errado com o padrao, sem lancar', () => {
    expect(parseSettings({ includeThinking: 'sim', formats: { lunoda: true } })).toEqual({
      ...DEFAULT_SETTINGS,
      formats: { lunoda: true, simpleMd: true, cdcJson: false, raw: true, writtenFiles: false },
    });
    expect(parseSettings('lixo')).toEqual(parseSettings(undefined));
  });

  it('preferencia salva antes da caixa da bruta existir ganha a bruta ligada', () => {
    const v010 = {
      includeThinking: true,
      includeFiles: true,
      formats: { lunoda: true, simpleMd: true, cdcJson: true },
    };
    expect(parseSettings(v010).formats).toEqual({
      lunoda: true,
      simpleMd: true,
      cdcJson: true,
      raw: true,
      writtenFiles: false,
    });
  });

  it('so a bruta nao precisa normalizar; qualquer outro formato precisa', () => {
    const none = {
      lunoda: false,
      simpleMd: false,
      cdcJson: false,
      raw: false,
      writtenFiles: false,
    };
    expect(needsNormalization({ ...none, raw: true })).toBe(false);
    expect(needsNormalization({ ...none, simpleMd: true })).toBe(true);
    expect(needsNormalization({ ...none, lunoda: true })).toBe(true);
    expect(needsNormalization({ ...none, cdcJson: true })).toBe(true);
    expect(needsNormalization({ ...none, writtenFiles: true })).toBe(true);
  });

  it('preferencia salva antes da subpasta existir ganha o modelo padrao (DEC-022)', () => {
    expect(parseSettings({ includeDrafts: true }).folderTemplate).toBe(
      '- Histórico - {projeto} (CDC)',
    );
    expect(parseSettings({ folderTemplate: 42 }).folderTemplate).toBe(
      '- Histórico - {projeto} (CDC)',
    );
  });

  it('o padrao nao pode ser alterado por engano', () => {
    expect(Object.isFrozen(DEFAULT_SETTINGS)).toBe(true);
    expect(Object.isFrozen(DEFAULT_SETTINGS.formats)).toBe(true);
  });
});

describe('describeSettings', () => {
  it('padrao: os formatos marcados e a subpasta', () => {
    expect(describeSettings(DEFAULT_SETTINGS)).toBe(
      'simples + bruta → - Histórico - {projeto} (CDC)',
    );
  });

  it('pensamento ligado, modelo vazio e nenhum formato', () => {
    const none = {
      lunoda: false,
      simpleMd: false,
      cdcJson: false,
      raw: false,
      writtenFiles: false,
    };
    expect(
      describeSettings({ ...DEFAULT_SETTINGS, includeThinking: true, folderTemplate: ' ' }),
    ).toBe('simples + bruta · com pensamento → direto em Downloads');
    expect(describeSettings({ ...DEFAULT_SETTINGS, formats: none })).toBe(
      'nenhum formato → - Histórico - {projeto} (CDC)',
    );
  });
});
