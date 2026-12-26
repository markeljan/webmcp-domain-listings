import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const html = await readFile(new URL('./domain-list.html', import.meta.url), 'utf8')
const pageUrl = 'https://demo.example/'
const sample = (name, askingUSD) => ({
  name, askingUSD,
  url: 'https://domains.fun/d/' + name + '?via=discovery' + (askingUSD === null ? '&intent=price' : '')
})
const shown = [sample('studio.example', null), sample('lab.example', 875)]
const catalog = 'https://domains.fun/api/v1/listings?topic=studio&limit=3'

for (const mode of ['draft', 'preview', 'unsupported']) {
  test('visitor controls every search · ' + mode, async t => {
    const browser = await chromium.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ serviceWorkers: 'block' })
    page.setDefaultTimeout(7000)
    const hits = []
    const issues = []
    page.on('pageerror', error => issues.push(error.message))

    // Simulate the two API shapes so the suite also runs without browser flags.
    await page.addInitScript(mode => {
      const api = { registerTool(tool) { window.demoTool = tool } }
      Object.defineProperty(window, 'toolManager', { value: mode === 'draft' ? api : undefined })
      Object.defineProperty(document, 'modelContext', { value: mode === 'preview' ? api : undefined })
    }, mode)
    let resume
    const paused = new Promise(resolve => { resume = resolve })
    await page.route('**/*', async route => {
      const request = route.request()
      if (request.url() === pageUrl) return route.fulfill({ contentType: 'text/html', body: html })
      if (request.url() !== catalog || request.method() !== 'GET') {
        issues.push('unexpected request')
        return route.abort()
      }
      const headers = await request.allHeaders()
      for (const key of ['cookie', 'authorization', 'referer']) if (key in headers) issues.push(key)
      hits.push(request.url())
      const cors = { 'Access-Control-Allow-Origin': '*' }
      if (hits.length === 1) {
        await paused
        return route.fulfill({ headers: cors, json: { items: [
          { ...shown[0], description: 'Do not show seller text' },
          { ...shown[0], name: 'unsafe.example', url: 'https://other.example/' },
          shown[1]
        ] } })
      }
      if (hits.length === 2) return route.fulfill({ headers: cors, status: 429, json: {} })
      if (hits.length === 3) return route.fulfill({ headers: cors, json: { items: [sample('bad.example', -1)] } })
      return route.fulfill({ headers: cors, json: { items: [] } })
    })

    await page.goto(pageUrl)
    await page.getByText('What does the browser tool return?').click()
    async function check(state, listings = []) {
      const expected = { state, listings }
      const snap = page.locator('#snapshot')
      await page.waitForFunction(state => JSON.parse(document.querySelector('#snapshot').textContent).state === state, state)
      assert.deepEqual(JSON.parse(await snap.textContent()), expected)
      assert.deepEqual(await page.locator('#names a').evaluateAll(links => links.map(a => a.href)), listings.map(x => x.url))
      if (mode !== 'unsupported') {
        const name = await page.evaluate(() => window.demoTool.name)
        assert.equal(name, 'read_visible_domains')
        const result = await page.evaluate(() => window.demoTool.execute({}))
        assert.deepEqual(result, expected)
      }
    }
    await check('idle')
    await page.getByLabel('Project').selectOption('studio')
    assert.equal(hits.length, 0)
    const button = page.getByRole('button', { name: 'Show domains' })
    await button.click()
    await check('loading')
    resume()
    await check('ready', shown)
    assert.equal(hits.length, 1)
    await page.getByLabel('Project').selectOption('AI')
    await check('idle')
    await page.getByLabel('Project').selectOption('studio')
    for (const state of ['limited', 'unavailable', 'ready']) {
      await button.click()
      await check(state)
    }
    assert.equal(hits.length, 4)
    assert.deepEqual(issues, [])
  })
}
