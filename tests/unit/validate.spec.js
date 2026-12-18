import { describe, expect, it } from 'vite-plus/test'
import {
  isExternal,
  validURL,
  validLowerCase,
  validUpperCase,
  validAlphabets,
  validEmail,
  isString,
  isArray,
  sanitizeRedirect,
} from '@/utils/validate'
import { objectMerge, debounce } from '@/utils/index'

describe('utils/validate', () => {
  it('detects external urls', () => {
    expect(isExternal('http://example.com')).toBe(true)
    expect(isExternal('https://example.com')).toBe(true)
    expect(isExternal('mailto:test@example.com')).toBe(true)
    expect(isExternal('tel:123')).toBe(true)
    expect(isExternal('/local/path')).toBe(false)
  })

  it('validates urls', () => {
    expect(validURL('https://example.com')).toBe(true)
    expect(validURL('ftp://example.com')).toBe(true)
    expect(validURL('not-a-url')).toBe(false)
  })

  it('validates case and alphabet', () => {
    expect(validLowerCase('abc')).toBe(true)
    expect(validLowerCase('Abc')).toBe(false)
    expect(validUpperCase('ABC')).toBe(true)
    expect(validUpperCase('AbC')).toBe(false)
    expect(validAlphabets('Abc')).toBe(true)
    expect(validAlphabets('123')).toBe(false)
  })

  it('validates email', () => {
    expect(validEmail('test@example.com')).toBe(true)
    expect(validEmail('bad@@example.com')).toBe(false)
  })

  it('checks string and array helpers', () => {
    expect(isString('abc')).toBe(true)
    expect(isString(123)).toBe(false)
    expect(isArray([1, 2])).toBe(true)
    expect(isArray('nope')).toBe(false)
  })

  it('sanitizes internal redirects and blocks open redirects or auth loops', () => {
    expect(sanitizeRedirect('/dashboard')).toBe('/dashboard')
    expect(sanitizeRedirect('/public/groups?tab=1')).toBe('/public/groups?tab=1')
    expect(sanitizeRedirect('https://evil.com')).toBe('/')
    expect(sanitizeRedirect('//evil.com/phish')).toBe('/')
    expect(sanitizeRedirect('/\\evil.com')).toBe('/')
    expect(sanitizeRedirect('/login?redirect=/x')).toBe('/')
    expect(sanitizeRedirect('/oidc-callback?token=abc')).toBe('/')
    expect(sanitizeRedirect(['/a', '/b'])).toBe('/')
    expect(sanitizeRedirect(undefined, '/dashboard')).toBe('/dashboard')
  })

  it('merges objects safely without prototype pollution or null crash', () => {
    const merged = objectMerge(
      { a: 1 },
      JSON.parse('{"b":2,"n":null,"__proto__":{"polluted":true}}')
    )
    expect(merged.a).toBe(1)
    expect(merged.b).toBe(2)
    expect(merged.n).toBeNull()
    expect({}.polluted).toBeUndefined()
  })

  it('forwards arguments in debounced functions', async () => {
    let received = null
    const fn = debounce((a, b) => {
      received = [a, b]
    }, 10)
    fn('hello', 42)
    await new Promise((r) => setTimeout(r, 30))
    expect(received).toEqual(['hello', 42])
  })
})
