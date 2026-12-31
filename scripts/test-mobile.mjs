import assert from 'node:assert/strict'
import { chromium, devices } from 'playwright'
import { preview } from 'vite'

// Test the prerendered production page, including its initial browser requests.
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
let server
try {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage(devices['iPhone 13'])
  const requests = new Set()
  const errors = []
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => requests.add(new URL(request.url()).pathname))
  // If automatic 3D startup regresses, fail without hanging a software GPU.
  const engine = /\/assets\/(stage|three)-.*\.js$/
  await page.route(engine, (route) => route.abort())
  page.setDefaultTimeout(5000)
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('html[data-lite][data-soft-motion] .door-caption')
  const hero = page.locator('#home img')
  assert.ok(
    await hero.evaluate((img) => img.naturalWidth > 0 && img.currentSrc.endsWith('-phone.webp')),
  )
  await page.locator('.menu').tap()
  await page.locator('header.open').waitFor()
  assert.deepEqual(
    [...requests].filter((path) => engine.test(path)),
    [],
    '3D startup on mobile',
  )
  assert.deepEqual(
    [...requests].filter((path) => /-morning|\/gallery\/p\d+\.webp/.test(path)),
    [],
  )
  assert.equal(await page.locator('#home canvas, #research canvas').count(), 0)
  await page.locator('nav a[href="#research"]').tap()
  await page.waitForFunction(
    () => Math.abs(document.querySelector('#research').getBoundingClientRect().top) < 2,
  )
  await page.waitForFunction(() => document.querySelector('.interior-media img').naturalWidth > 0)
  await page.waitForFunction(() => !document.querySelector('#home [data-arrived]'))
  await page.locator('.notebook-hotspot .desk-label').tap()
  await page.locator('.study-book[data-phase="reading"]').waitFor()
  assert.equal(await page.locator('.book-front').isVisible(), false)
  // Real touch input: the book and the print must move before touchend.
  const touch = await page.context().newCDPSession(page)
  async function drag(selector, dx) {
    const el = page.locator(selector)
    const before = await el.boundingBox()
    const send = (type, x) =>
      touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x ? [{ x, y: 322 }] : [],
      })
    await send('touchStart', 195)
    await send('touchMove', 195 + dx / 2)
    await send('touchMove', 195 + dx)
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)))
    const during = await el.boundingBox()
    await send('touchEnd')
    assert.ok((during.x - before.x) / dx > 0.5, selector + ' did not follow the finger')
  }
  await drag('.book-volume', -110)
  await page.locator('.book-volume[data-right="true"]').waitFor()
  await page.locator('.book-edge').tap()
  await page.locator('.book-volume[data-right="false"]').waitFor()
  await page.locator('.book-edge').tap()
  await page.locator('.book-volume[data-right="true"]').waitFor()
  await page.locator('.book-close').tap()
  await page.locator('.study-book').waitFor({ state: 'hidden' })
  await page.locator('.laptop-screen').tap()
  await page.waitForURL('**/#journey')
  await page.locator('.screen-close').tap()
  await page.waitForURL('**/#research')
  await page.locator('.menu').tap()
  await page.locator('nav a[href="#gallery"]').tap()
  await page.locator('.rail-frame').first().tap()
  await page.locator('.viewer-mat img[data-ready]').waitFor()
  await page
    .locator('.viewer-mat')
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  await drag('.viewer-mat', -100)
  await page.locator('.film-thumb.is-active:nth-child(2)').waitFor()
  await page.locator('.film-thumb').nth(2).tap()
  await page.locator('.film-thumb.is-active:nth-child(3)').waitFor()
  await page.locator('.gallery-close').tap()
  await page.locator('.gallery-viewer').waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '')
  await page.locator('.brand').tap()
  await page.waitForURL('**/#home')
  await page.locator('.door-caption').tap()
  await page.waitForURL('**/#research')
  await page.goBack()
  await page.waitForFunction(() => !document.documentElement.dataset.crossing && scrollY === 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-soft-motion'))
  await page.locator('.cabin-entry').tap()
  await page.waitForURL('**/#research')
  await page.locator('.notebook-hotspot').tap()
  await page.locator('.study-book[data-phase="reading"]').waitFor()
  assert.equal(await page.locator('.book-volume').evaluate((el) => el.getAnimations().length), 0)
  await page.locator('.book-close').tap()
  await page.locator('.study-book').waitFor({ state: 'hidden' })
  assert.deepEqual(
    [...requests].filter((path) => engine.test(path)),
    [],
  )
  assert.deepEqual(errors, [])
  console.log('Mobile navigation, gestures, reduced motion and startup requests passed.')
} finally {
  await browser.close()
  await server?.close()
}
