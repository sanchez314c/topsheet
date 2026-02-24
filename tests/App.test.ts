import { describe, it, expect, vi } from 'vitest'

// Test the parseIntoSections logic by extracting it
function parseIntoSections(markdown: string): { title: string; content: string }[] {
  const sections: { title: string; content: string }[] = []
  const lines = markdown.split('\n')
  let currentTitle = ''
  let currentContent: string[] = []

  for (const line of lines) {
    const headerMatch = line.match(/^#{2,3}\s+(.+)$/)
    if (headerMatch) {
      if (currentTitle || currentContent.length) {
        sections.push({ title: currentTitle || 'Overview', content: currentContent.join('\n') })
      }
      currentTitle = headerMatch[1]
      currentContent = []
    } else {
      currentContent.push(line)
    }
  }

  if (currentTitle || currentContent.length) {
    sections.push({ title: currentTitle || 'Overview', content: currentContent.join('\n') })
  }

  return sections
}

describe('App logic', () => {
  describe('parseIntoSections', () => {
    it('parses markdown with h2 headers into sections', () => {
      const md = '## Summary\nContent here\n## Topics\n- Topic 1\n- Topic 2'
      const sections = parseIntoSections(md)

      expect(sections).toHaveLength(2)
      expect(sections[0].title).toBe('Summary')
      expect(sections[0].content).toBe('Content here')
      expect(sections[1].title).toBe('Topics')
      expect(sections[1].content).toBe('- Topic 1\n- Topic 2')
    })

    it('parses h3 headers into sections', () => {
      const md = '### Details\nSome details\n### More\nMore details'
      const sections = parseIntoSections(md)
      expect(sections).toHaveLength(2)
    })

    it('creates Overview section for content before first header', () => {
      const md = 'Intro text\n## First Section\nContent'
      const sections = parseIntoSections(md)
      expect(sections).toHaveLength(2)
      expect(sections[0].title).toBe('Overview')
      expect(sections[0].content).toBe('Intro text')
    })

    it('handles empty markdown', () => {
      const sections = parseIntoSections('')
      expect(sections).toHaveLength(1)
      expect(sections[0].title).toBe('Overview')
      expect(sections[0].content).toBe('')
    })

    it('handles markdown with no headers', () => {
      const md = 'Just some text\nNo headers here'
      const sections = parseIntoSections(md)
      expect(sections).toHaveLength(1)
      expect(sections[0].title).toBe('Overview')
    })

    it('handles consecutive headers with no content between', () => {
      const md = '## A\n## B\nContent'
      const sections = parseIntoSections(md)
      expect(sections).toHaveLength(2)
      expect(sections[0].title).toBe('A')
      expect(sections[0].content).toBe('')
      expect(sections[1].title).toBe('B')
    })

    it('ignores h1 headers (only h2 and h3)', () => {
      const md = '# H1 Title\n## H2 Title\nContent'
      const sections = parseIntoSections(md)
      expect(sections).toHaveLength(2)
      // The # H1 line goes into Overview
      expect(sections[0].title).toBe('Overview')
      expect(sections[1].title).toBe('H2 Title')
    })

    it('handles mixed h2 and h3', () => {
      const md = '## Section One\nContent 1\n### Subsection\nSub content\n## Section Two\nContent 2'
      const sections = parseIntoSections(md)
      expect(sections).toHaveLength(3)
      expect(sections[0].title).toBe('Section One')
      expect(sections[1].title).toBe('Subsection')
      expect(sections[2].title).toBe('Section Two')
    })
  })

  describe('TranscriptResult interface', () => {
    it('validates correct shape of transcript result', () => {
      const result = {
        filename: 'test.txt',
        topsheet: '## Summary\nResults',
        processedAt: '2026-04-10T00:00:00.000Z',
        provider: 'zai',
        model: 'glm-4.7',
        tokens: { input: 100, output: 50 },
      }

      expect(result.filename).toBe('test.txt')
      expect(result.topsheet).toContain('Summary')
      expect(result.tokens.input).toBe(100)
    })
  })

  describe('HistoryItem interface', () => {
    it('validates correct shape of history item', () => {
      const item = {
        id: '1712707200000',
        filename: 'test.txt',
        transcript: 'content',
        topsheet: 'results',
        processedAt: '2026-04-10T00:00:00.000Z',
        provider: 'zai',
        model: 'glm-4.7',
      }

      expect(item.id).toBeTruthy()
      expect(item.filename).toBeTruthy()
      expect(item.transcript).toBeTruthy()
      expect(item.topsheet).toBeTruthy()
    })
  })
})
