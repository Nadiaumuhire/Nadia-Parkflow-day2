import { describe, it, expect } from 'vitest'
import { validPlate, validPhone, toCSV, normPlate } from './utils.js'
describe('utils', () => {
  it('validates plates', () => { expect(validPlate('rda 381m')).toBe(true); expect(validPlate('12AB')).toBe(false) })
  it('normalises plates', () => expect(normPlate(' rda  381m ')).toBe('RDA 381M'))
  it('validates optional phone', () => { expect(validPhone('')).toBe(true); expect(validPhone('+250788806976')).toBe(true); expect(validPhone('123')).toBe(false) })
  it('builds CSV with escaping', () => expect(toCSV([['a', 'b"c']])).toBe('"a","b""c"'))
})
