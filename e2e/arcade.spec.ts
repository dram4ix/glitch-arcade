import {expect, test, type Page} from '@playwright/test'

const game = /Neon Coil/i

async function profile(page: Page) {
  const menu = page.getByRole('button', {name: 'Open menu'})
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('link', {name: 'Player profile', exact: true}).click()
}

async function playFromCollection(page: Page) {
  await expect(page.getByRole('img', {name: 'Retro computer and film reader'})).toHaveJSProperty('complete', true)
  await expect(page.getByRole('img', {name: 'Retro computer and film reader'})).not.toHaveJSProperty('naturalWidth', 0)
  await page.getByRole('link', {name: 'Scroll to games'}).click()
  await page.getByRole('link', {name: game}).click()
  await expect(page.getByRole('heading', {name: game})).toBeVisible()
  await page.getByRole('button', {name: 'Start Classic'}).click()
  await expect(page.getByRole('link', {name: 'My progress'})).toBeVisible({timeout: 20_000})
  const scoreHeading = page.getByRole('heading', {name: /^\d+ pts$/i})
  await expect(scoreHeading).toBeVisible()
  const score = Number.parseInt(await scoreHeading.innerText(), 10)
  expect(score).toBeGreaterThanOrEqual(10)
  expect(score % 10).toBe(0)
  await page.getByRole('link', {name: 'My progress'}).click()
  return score
}

async function openProfile(page: Page, alias: string) {
  await page.getByLabel('Player alias').fill(alias)
  await page.getByRole('button', {name: 'Open profile'}).click()
  await expect(page.getByText('Playing as', {exact: false})).toContainText(alias.toLowerCase())
}

test('plays from the collection and keeps the guest record after reload', async ({page}) => {
  const pageErrors: string[] = []
  page.on('pageerror', error => pageErrors.push(error.message))
  await page.goto('./')
  await expect(page.getByRole('heading', {name: /Time to play/i})).toBeVisible()
  const score = await playFromCollection(page)
  const history = page.locator('.history')
  await expect(history.getByText('Neon Coil · Classic')).toBeVisible()
  const record = page.locator('.score-ledger').getByRole('link', {name: game})
  await expect(record).toContainText(new RegExp(`Classic ${score} ·`))
  await page.reload()
  await expect(record).toContainText(new RegExp(`Classic ${score} ·`))
  await expect(history.getByText('Neon Coil · Classic')).toBeVisible()
  expect(pageErrors).toEqual([])
})

test('validates aliases and partitions progress between profiles, guest and a fresh browser', async ({page, browser}) => {
  await page.goto('./')
  await profile(page)
  await expect(page.getByRole('heading', {name: 'Local player profile'})).toBeVisible()
  await expect(page.getByLabel(/email|password/i)).toHaveCount(0)
  await page.getByLabel('Player alias').fill('bad@alias')
  await page.getByRole('button', {name: 'Open profile'}).click()
  await expect(page.getByRole('alert')).toContainText('Use 3–24')

  await openProfile(page, 'Pixel-Fox')
  await page.getByRole('link', {name: /GLITCH ARCADE.*home/}).click()
  await playFromCollection(page)
  const history = page.locator('.history')
  const emptyHistory = history.getByText('Your session history will appear here.', {exact: false})
  await expect(history.getByText('Neon Coil · Classic')).toBeVisible()
  await page.getByRole('button', {name: 'Continue as guest'}).click()
  await expect(emptyHistory).toBeVisible()
  await openProfile(page, 'Pixel-Owl')
  await expect(emptyHistory).toBeVisible()
  await page.getByRole('button', {name: 'Continue as guest'}).click()
  await openProfile(page, 'PIXEL-FOX')
  await page.reload()
  await expect(history.getByText('Neon Coil · Classic')).toBeVisible()

  const fresh = await browser.newContext()
  try {
    const other = await fresh.newPage()
    await other.goto(page.url())
    await openProfile(other, 'pixel-fox')
    await expect(other.locator('.history')).toContainText('Your session history will appear here.')
  } finally {
    await fresh.close()
  }
})

test('opens a game by a direct release URL and handles unknown routes', async ({page}) => {
  await page.goto('./#/game/neon-coil')
  await expect(page.getByRole('button', {name: 'Start Classic'})).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', {name: game})).toBeVisible()
  await page.goto('./#/game/unknown-title')
  await expect(page.getByRole('heading', {name: 'Wrong channel.'})).toBeVisible()
  await page.getByRole('link', {name: 'Back home'}).click()
  await expect(page.getByRole('heading', {name: /Time to play/i})).toBeVisible()
})

test('plays the daily challenge and restores its own best score', async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-10T12:00:00Z'))
  await page.goto('./#/game/neon-coil')
  await page.getByRole('button', {name: /Daily Signal daily challenge/i}).click()
  const date = await page.locator('time[datetime]').getAttribute('datetime')
  expect(date).toBe('2026-12-10')
  await page.getByRole('button', {name: 'Start Daily Signal'}).click()
  await expect(page.getByRole('link', {name: 'My progress'})).toBeVisible({timeout: 20_000})
  await expect(page.getByText('Signal date (UTC)')).toBeVisible()
  const score = Number.parseInt(await page.locator('.game-result h2').innerText(), 10)
  expect(score).toBeGreaterThanOrEqual(10)
  await page.reload()
  await expect(page.getByText(`Today’s best ${score}`, {exact: true})).toBeVisible()
})
