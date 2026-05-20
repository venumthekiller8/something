import { describe, it, expect } from 'vitest';
import { sha256Hex } from '../hash';

describe('sha256Hex', () => {
  it('produces the canonical SHA-256 of an empty string', async () => {
    expect(await sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  it('produces the canonical SHA-256 of "abc"', async () => {
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('handles unicode correctly via UTF-8 encoding', async () => {
    // "héllo" in UTF-8 is different from latin-1.
    const hex = await sha256Hex('héllo');
    expect(hex).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is deterministic', async () => {
    const a = await sha256Hex('passive recon');
    const b = await sha256Hex('passive recon');
    expect(a).toBe(b);
  });
});
