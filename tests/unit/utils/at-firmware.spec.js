import { describe, expect, it } from 'vite-plus/test'
import {
  AT_ENUM_OPTIONS,
  AT_FIRMWARE_README_OPTIONS,
  AT_NUMERIC_RANGES,
  AT_ON_OFF_KEYS,
} from '@/utils/at-firmware'

describe('utils/at-firmware', () => {
  it('provides firmware enum options', () => {
    expect(AT_ENUM_OPTIONS['AT+CODEC']).toEqual(['G711', 'OPUS'])
    expect(AT_ENUM_OPTIONS['AT+PTT_MODE']).toEqual(['NRL', 'ESPNOW', 'FMO'])
    expect(AT_ENUM_OPTIONS['AT+OUTPUT']).toEqual(['SPK', 'BT'])
    expect(AT_ENUM_OPTIONS['AT+TARGET']).toEqual(['LOCAL', 'NET', 'BOTH'])
  })

  it('provides numeric ranges', () => {
    expect(AT_NUMERIC_RANGES['AT+PTT_TIMEOUT']).toEqual([5, 3600])
    expect(AT_NUMERIC_RANGES['AT+TAIL_SUPPRESS']).toEqual([0, 5000])
  })

  it('documents extended firmware commands', () => {
    expect(AT_FIRMWARE_README_OPTIONS).toHaveProperty('AT+SSTV')
    expect(AT_FIRMWARE_README_OPTIONS).toHaveProperty('AT+APRS_NRLTX')
    expect(AT_FIRMWARE_README_OPTIONS).toHaveProperty('AT+RADIO_RXF')
  })

  it('retains the existing serial selectors', () => {
    expect(AT_ON_OFF_KEYS).toContain('AT+APRS')
    expect(AT_ENUM_OPTIONS['AT+DCD']).toEqual(['SQL_LO', 'SQL_HI', 'VOX', 'MANUAL', 'DISABLE'])
    expect(AT_ENUM_OPTIONS['AT+PTT_EN']).toEqual(['ENABLE', 'DISABLE'])
    expect(AT_ENUM_OPTIONS['AT+PW']).toEqual(['H', 'L'])
    expect(AT_ENUM_OPTIONS['AT+PTT_IO']).toEqual(['H', 'L'])
  })
})
