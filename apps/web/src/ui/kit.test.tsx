// The shortcut Kbd inside a Button must not be part of the button's accessible name (label-content-name-mismatch):
// the key is already in the tooltip. Standalone Kbd (hints, the help sheet) still reads its keys.
// No DOM test setup in this repo, so the markup from react-dom/server is checked the way a browser builds the
// name: text content without the aria-hidden subtrees.
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Button, Kbd } from './kit.tsx'

/** The accessible name of the markup: its text, minus every subtree marked aria-hidden. */
const accessibleName = (html: string): string =>
  html
    .replace(/<[^>]*aria-hidden="true"[^>]*>.*?<\/[^>]*>/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

test('a Button with a shortcut keeps the key out of its accessible name', () => {
  const html = renderToStaticMarkup(<Button shortcut={['C']}>Call back</Button>)
  expect(html).toContain('aria-hidden="true"')
  expect(accessibleName(html)).toBe('Call back')
})

test('the shortcut stays visible and in the tooltip', () => {
  const html = renderToStaticMarkup(<Button shortcut={['G', 'I']}>Inbox</Button>)
  expect(html).toContain('<kbd class="k-kbd">G</kbd>')
  expect(html).toContain('<kbd class="k-kbd">I</kbd>')
})

test('a standalone Kbd still reads its keys', () => {
  const html = renderToStaticMarkup(<Kbd keys={['?']} />)
  expect(html).not.toContain('aria-hidden="true"')
  expect(accessibleName(html)).toBe('?')
})

test('a Button without a shortcut is unchanged', () => {
  const html = renderToStaticMarkup(<Button>Save</Button>)
  expect(html).not.toContain('k-kbd')
  expect(accessibleName(html)).toBe('Save')
})
