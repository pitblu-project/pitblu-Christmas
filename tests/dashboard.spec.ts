import { expect, test, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { createApp } from '../server/index.mjs'

const sizes = [[1280, 720], [1920, 1080], [2560, 1440], [3840, 2160], [1366, 768], [1024, 768], [390, 844], [844, 390], [768, 1024]]
let app: ReturnType<typeof createApp>
let url: string

test.beforeAll(async () => {
  app = createApp({ PORT: '0', PITBLU_DB: ':memory:' })
  await app.start()
  const address = app.server.address()
  if (!address || typeof address === 'string') throw new Error('No test app listener')
  url = `http://127.0.0.1:${address.port}`
})
test.afterAll(async () => { await app?.close() })

for (const [width, height] of sizes) {
  test(`dashboard layout and deterministic art at ${width}×${height}`, async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.setViewportSize({ width, height })
    await page.goto(url + '/?demo=1&visual=1')
    await expect(page.getByRole('heading', { name: 'CHRISTMAS TURKEY' })).toBeVisible()
    await expect(page.locator('.probe-panel')).toHaveCount(4)
    for (const value of ['62.4', '63.1', '68.6', '69.2']) await expect(page.locator('.panel-value').filter({ hasText: value })).toBeVisible()
    await expect(page.locator('time')).toHaveText('02:18:36')
    await expect(page.getByRole('button', { name: 'DEMO demonstration mode' })).toBeVisible()
    await expect(page.locator('[data-probe-marker]')).toHaveCount(4)
    const anchored = await page.locator('[data-probe-marker]').evaluateAll(markers => markers.every(marker => {
      const line = marker.querySelector('path')!
      const markerGroup = marker.querySelector('g') as SVGGElement
      const end = line.getPointAtLength(line.getTotalLength())
      const position = markerGroup.transform.baseVal.getItem(0).matrix
      return Math.abs(end.x - position.e) < .01 && Math.abs(end.y - position.f) < .01
    }))
    expect(anchored).toBe(true)
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all(Array.from(document.images, image => image.decode())) })
    const layout = await page.evaluate(() => {
      const boxes = Array.from(document.querySelectorAll('.probe-panel'), element => element.getBoundingClientRect())
      return {
        horizontal: document.documentElement.scrollWidth,
        vertical: document.documentElement.scrollHeight,
        boxes: boxes.map(box => [box.left, box.top, box.right, box.bottom]),
      }
    })
    expect(layout.horizontal).toBeLessThanOrEqual(width)
    if (width >= height) expect(layout.vertical).toBeLessThanOrEqual(height + 1)
    for (const [left, top, right, bottom] of layout.boxes) {
      expect(left).toBeGreaterThanOrEqual(0)
      expect(top).toBeGreaterThan(0)
      expect(right).toBeLessThanOrEqual(width)
      expect(bottom).toBeLessThanOrEqual(layout.vertical)
    }
    const filename = `dashboard-${width}x${height}.png`
    if (process.env.PITBLU_CAPTURE === '1') mkdirSync('docs/screenshots', { recursive: true })
    const screenshot = await page.screenshot({ path: process.env.PITBLU_CAPTURE === '1' ? 'docs/screenshots/' + filename : testInfo.outputPath(filename), fullPage: true, animations: 'disabled' })
    if (width === 1280) {
      await page.waitForTimeout(600)
      const next = await page.screenshot({ fullPage: true, animations: 'disabled' })
      expect(next.equals(screenshot)).toBe(true)
    }
    expect(errors).toEqual([])
  })
}

test('online demo, explicit simulation selection, unit and display preferences persist', async ({ page }) => {
  await page.goto(url)
  await expect(page.getByRole('button', { name: 'OFFLINE connection status' }).or(page.getByRole('button', { name: 'RECONNECTING connection status' }))).toBeVisible()
  await expect(page.locator('.panel-value').first()).toContainText(/Disconnected|Unassigned/)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Enable demonstration mode' }).click()
  await page.getByRole('button', { name: 'Remove probe 01' }).click()
  await expect(page.locator('.panel-1 .panel-value')).toContainText('Probe unplugged')
  await page.getByRole('button', { name: 'Reconnect probe 01' }).click()
  await page.getByLabel('Simulation').selectOption('offline')
  await expect(page.locator('.panel-value').first()).toContainText(/Disconnected|Unassigned/)
  await page.getByLabel('Simulation').selectOption('roast')
  await page.getByRole('button', { name: 'Display', exact: true }).click()
  await page.getByLabel('Temperature unit').selectOption('F')
  await page.getByLabel('Snow', { exact: true }).uncheck()
  await page.getByLabel('Rotate turkey').uncheck()
  await page.getByLabel('Low-performance mode').check()
  await page.reload()
  await expect(page.locator('.panel-1 .panel-value')).toHaveText('144.3°F')
  await expect(page.locator('.snow')).toHaveCount(0)
  await expect(page.locator('.turkey-view__canvas')).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Display', exact: true }).click()
  await expect(page.getByLabel('Rotate turkey')).not.toBeChecked()
  await page.getByRole('button', { name: 'Connection', exact: true }).click()
  await page.getByRole('button', { name: 'Return to hardware' }).click()
  await expect(page).not.toHaveURL(/demo=1/)
})

test('WebGL2 draws the model and a denied context uses its static fallback', async ({ page, browser }) => {
  await page.goto(url + '/?demo=1')
  await expect(page.locator('canvas.turkey-view__canvas')).toHaveAttribute('data-rendered', 'true', { timeout: 18000 })
  const context = await browser.newContext()
  try {
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...parameters: unknown[]) {
        return String(parameters[0]).includes('webgl') ? null : Reflect.apply(original, this, parameters)
      } as typeof original
    })
    const fallback = await context.newPage()
    await fallback.goto(url + '/?demo=1')
    await expect(fallback.locator('canvas.turkey-view__canvas')).toHaveAttribute('data-rendered', 'false')
    const asset = fallback.locator('img[src*="turkey-fallback"]')
    await expect(asset).toBeVisible()
    await expect.poll(() => asset.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(100)
  } finally { await context.close() }
})

async function clockedModel(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  const start = new Date()
  await page.clock.install({ time: start })
  await page.clock.pauseAt(new Date(start.getTime() + 250))
  await page.goto(url + '/?demo=1')
  const canvas = page.locator('canvas.turkey-view__canvas')
  await expect.poll(async () => {
    await page.clock.runFor(34)
    return canvas.getAttribute('data-rendered')
  }, { timeout: 15000 }).toBe('true')
  return canvas
}

test('the HUD sweep travels down the model while probe anchors stay fixed', async ({ page }, testInfo) => {
  const canvas = await clockedModel(page, 960, 540)
  const markerPositions = () => page.locator('[data-probe-marker] > g').evaluateAll(markers =>
    markers.map(marker => marker.getAttribute('transform')))
  const anchors = await markerPositions()
  await page.addStyleTag({ content: '.artboard > :not(.turkey-stage) { visibility: hidden; }' })
  const clip = (await canvas.boundingBox())!
  await page.clock.runFor(1100)
  const upper = await page.screenshot({ clip, path: testInfo.outputPath('hud-scan-upper.png') })
  await page.clock.runFor(1700)
  const lower = await page.screenshot({ clip, path: testInfo.outputPath('hud-scan-lower.png') })
  const peaks = await page.evaluate(async ([first, second]) => {
    async function pixels(source: string) {
      const img = new Image()
      img.src = 'data:image/png;base64,' + source
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const context = canvas.getContext('2d')!
      context.drawImage(img, 0, 0)
      return context.getImageData(0, 0, img.width, img.height)
    }
    const [early, late] = await Promise.all([pixels(first), pixels(second)])
    const upper = { y: 0, light: 0 }, lower = { y: 0, light: 0 }
    for (let y = 0; y < early.height; y++) {
      let difference = 0
      for (let x = Math.floor(early.width * .25); x < early.width * .75; x++) {
        const green = 4 * (y * early.width + x) + 1
        difference += early.data[green] - late.data[green]
      }
      if (difference > upper.light) Object.assign(upper, { y, light: difference })
      if (-difference > lower.light) Object.assign(lower, { y, light: -difference })
    }
    return { upper, lower, height: early.height }
  }, [upper.toString('base64'), lower.toString('base64')])
  expect(peaks.upper.light).toBeGreaterThan(1800)
  expect(peaks.lower.light).toBeGreaterThan(1800)
  expect(peaks.lower.y - peaks.upper.y).toBeGreaterThan(peaks.height * .23)
  expect(await markerPositions()).toEqual(anchors)
})

test('both rotation axes keep the four probe leaders attached', async ({ page }, testInfo) => {
  test.setTimeout(145000)
  await clockedModel(page, 640, 360)
  const leaders = page.locator('.leader-lines')
  const angle = page.locator('.orbit-degrees')
  const axis = page.locator('.orbit-caption')
  const clip = (await page.locator('.turkey-view__frame').boundingBox())!
  const endpoints = () => leaders.locator('[data-probe-marker]').evaluateAll(markers => markers.map(marker => {
    const path = marker.querySelector('path')!
    const point = path.getPointAtLength(path.getTotalLength())
    const anchor = marker.querySelector<SVGGElement>('[data-probe-anchor]')!.transform.baseVal.getItem(0).matrix
    return { x: anchor.e, y: anchor.f, attached: Math.hypot(anchor.e - point.x, anchor.f - point.y) < .01 }
  }))
  const original = await endpoints()

  async function checkPose(advance: number, name: string, degrees: string) {
    await page.clock.runFor(advance)
    await expect(axis).toHaveText(name)
    await expect(angle).toHaveText(degrees + '°')
    await expect(leaders).toHaveCSS('opacity', '1')
    await expect(page.locator('.panel-1 .panel-value')).toBeVisible()
    const points = await endpoints()
    expect(points).toHaveLength(4)
    expect(points.every(point => point.attached)).toBe(true)
    expect(points).not.toEqual(original)
    await page.screenshot({ clip, path: testInfo.outputPath(`hud-${name.toLowerCase()}-${degrees}.png`) })
    return points
  }

  await checkPose(7900, 'YAW', '090')
  const rear = await checkPose(3650, 'YAW', '180')
  expect(rear[0].x).toBeGreaterThan(rear[1].x)
  expect(await leaders.locator('.leader-path[mask]').count()).toBeGreaterThan(0)
  await checkPose(8850, 'PITCH', '090')
  const inverted = await checkPose(3650, 'PITCH', '180')
  expect(inverted[0].y).toBeGreaterThan(inverted[2].y)
  await page.clock.runFor(5200)
  await expect(leaders).toHaveCSS('opacity', '1')
  await expect(angle).toHaveText('000°')
  await expect(page.locator('.turkey-view__frame')).not.toHaveAttribute('data-orbiting', '')
  expect(await endpoints()).toEqual(original)
})

test('bundled dashboard reloads offline and never requests a remote asset', async ({ page, context }) => {
  const external: string[] = []
  page.on('request', request => { if (!request.url().startsWith(url)) external.push(request.url()) })
  const demoUrl = url + '/?demo=1&visual=1'
  await page.goto(demoUrl)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 15000 })
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('time')).toHaveText('02:18:36')
  await expect(page.getByRole('button', { name: 'DEMO demonstration mode' })).toBeVisible()
  expect(external).toEqual([])
})
