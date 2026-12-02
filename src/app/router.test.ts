import { describe, expect, it } from 'vitest'
import { lessonHref, parseHash } from './router'

describe('router', () => {
  it('parses a lesson number', () => expect(parseHash('#/networking/2')).toEqual({ lesson: 2 }))
  it('treats an empty hash as no lesson', () => expect(parseHash('')).toEqual({ lesson: null }))
  it('rejects junk', () => {
    expect(parseHash('#/networking/abc').lesson).toBeNull()
    expect(parseHash('#/networking/0').lesson).toBeNull()
    expect(parseHash('#/networking/1.5').lesson).toBeNull()
  })
  it('builds hrefs', () => expect(lessonHref('networking', 3)).toBe('#/networking/3'))
})
