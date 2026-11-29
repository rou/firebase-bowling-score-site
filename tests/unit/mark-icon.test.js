// 010: 記号と絵の種類の対応（data-model.md の 1、contracts/mark-icons.md）。DOM に頼らない部分だけを確かめる。
import { describe, it, expect } from 'vitest';
import { markKind } from '../../src/ui/components/mark-icon.js';

describe('markKind', () => {
  it('X はストライク、/ はスペア', () => {
    expect(markKind('X')).toBe('strike');
    expect(markKind('/')).toBe('spare');
  });
  it('0 本の - と 1〜9 と空は絵にしない', () => {
    expect(markKind('-')).toBeNull();
    for (let v = 1; v <= 9; v++) expect(markKind(String(v))).toBeNull();
    expect(markKind('')).toBeNull();
  });
  it('記号でない値も絵にしない', () => {
    expect(markKind('x')).toBeNull();
    expect(markKind(undefined)).toBeNull();
    expect(markKind(10)).toBeNull();
  });
});
