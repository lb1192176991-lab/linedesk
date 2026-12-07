// What a bug report's error log keeps (feedback/errorLog.ts): the newest 20 entries, lines cut at 400 characters,
// Errors described by name, message and first stack line, emails and phone numbers scrubbed, empty text skipped.
// The module keeps its entries and its console.error wrapper in module state, so each test starts from a fresh copy.
import { afterEach, describe, expect, test, vi } from 'vitest'

const realConsoleError = console.error

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  console.error = realConsoleError
})

const freshErrorLog = async () => {
  vi.resetModules()
  return import('./errorLog.ts')
}

describe('logError', () => {
  test('keeps only the newest 20 entries, oldest first', async () => {
    const { logError, recentErrors } = await freshErrorLog()
    for (let i = 1; i <= 25; i++) logError(`entry ${i}`)
    const kept = recentErrors()
    expect(kept).toHaveLength(20)
    expect(kept[0]!.text).toBe('entry 6')
    expect(kept[19]!.text).toBe('entry 25')
  })

  test('cuts each line at 400 characters', async () => {
    const { logError, recentErrors } = await freshErrorLog()
    logError('x'.repeat(500))
    expect(recentErrors()[0]!.text).toHaveLength(400)
  })

  test('describes an Error as name, message and first stack line', async () => {
    const { logError, recentErrors } = await freshErrorLog()
    logError(new Error('boom'))
    expect(recentErrors()[0]!.text).toMatch(/^Error: boom \(at /)
  })

  test('scrubs email addresses and phone numbers', async () => {
    const { logError, recentErrors } = await freshErrorLog()
    logError('reach me at foo.bar@example.com or 503-555-0142')
    expect(recentErrors()[0]!.text).toBe('reach me at [email] or [phone …42]')
  })

  test('skips empty text', async () => {
    const { logError, recentErrors } = await freshErrorLog()
    logError('   ')
    logError()
    expect(recentErrors()).toHaveLength(0)
  })

  test('records the time the entry was logged', async () => {
    const { logError, recentErrors } = await freshErrorLog()
    logError('a call failed')
    expect(Number.isNaN(Date.parse(recentErrors()[0]!.at))).toBe(false)
  })
})

describe('errorsText', () => {
  test('joins time and text per line, oldest first', async () => {
    const { errorsText } = await freshErrorLog()
    expect(
      errorsText([
        { at: 't1', text: 'a' },
        { at: 't2', text: 'b' },
      ]),
    ).toBe('t1 a\nt2 b')
  })
})

describe('startErrorLog', () => {
  test('wraps console.error exactly once and logs what passes through it', async () => {
    vi.stubGlobal('window', { addEventListener: vi.fn() })
    const original = vi.fn()
    console.error = original
    const { startErrorLog, recentErrors } = await freshErrorLog()
    startErrorLog()
    startErrorLog()
    console.error('something broke')
    expect(original).toHaveBeenCalledTimes(1)
    expect(original).toHaveBeenCalledWith('something broke')
    expect(recentErrors()).toHaveLength(1)
    expect(recentErrors()[0]!.text).toBe('something broke')
  })
})
