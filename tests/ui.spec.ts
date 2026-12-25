import { test, expect, Page } from '@playwright/test';

const WIDTHS = [320, 390, 768, 844, 1440];
const load = async (page: Page, w: number, url = '/') => {
  await page.setViewportSize({ width: w, height: w === 844 ? 390 : 844 });
  await page.goto(url);
  await page.waitForLoadState('networkidle').catch(() => {});
};
const openMatch = (page: Page) => page.locator('#fixtures a[href^="#/match/"]').first().click();

// Elements sticking out of the viewport, ignoring ones inside a deliberate horizontal scroller.
const offscreen = (page: Page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  return [...document.querySelectorAll('a,button,input,select,textarea,h1,h2,h3,p,span')].filter(e => {
    const r = e.getBoundingClientRect();
    if (!r.width || (r.right <= vw + 1 && r.left >= -1)) return false;
    for (let p = e.parentElement; p; p = p.parentElement)
      if (['auto', 'scroll'].includes(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth && p.hasAttribute('data-hscroll')) return false;
    return true;
  }).map(e => e.textContent?.trim().slice(0, 30));
});
const smallText = (page: Page) => page.evaluate(() => [...document.querySelectorAll('body *')]
  .filter(e => e.getBoundingClientRect().width > 0 && !e.closest('iframe') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11)
  .map(e => e.textContent!.trim().slice(0, 30)));
const smallTargets = (page: Page) => page.evaluate(() => [...document.querySelectorAll('button,select,input:not([type=checkbox]):not([type=radio]),nav a')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (r.height < 44 || r.width < 44); })
  .map(e => (e.textContent?.trim() || e.getAttribute('aria-label') || e.tagName).slice(0, 30)));
// Flattens alpha and opacity onto the page colour; skips the hero photo.
const faintText = (page: Page) => page.evaluate(() => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const rgba = (c: string) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const mix = (top: number[], a: number, under: number[]) => under.slice(0, 3).map((u, i) => top[i] * a + u * (1 - a));
  const lum = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  return [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().width > 0 && !e.closest('#hero') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())).filter(e => {
    const chain: Element[] = []; for (let p: Element | null = e; p; p = p.parentElement) chain.unshift(p);
    let bg = [10, 10, 11]; let opacity = 1;
    for (const n of chain) { const s = getComputedStyle(n); opacity *= +s.opacity; const c = rgba(s.backgroundColor); if (c[3]) bg = mix(c, c[3] / 255, bg); }
    if (opacity === 0) return false;
    const s = getComputedStyle(e); const c = rgba(s.color); if (!c[3]) return false;
    const [hi, lo] = [lum(mix(c, (c[3] / 255) * opacity, bg)), lum(bg)].sort((a, b) => b - a);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    return (hi + 0.05) / (lo + 0.05) < (large ? 3 : 4.5);
  }).map(e => e.textContent!.trim().slice(0, 30));
});
const settle = async (page: Page) => {
  for (let y = 0; y < 12000; y += 400) { await page.evaluate(v => window.scrollTo(0, v), y); await page.waitForTimeout(40); }
  await page.waitForTimeout(1200);
};

for (const w of WIDTHS) {
  test(`public page fits and reads at ${w}px`, async ({ page }) => {
    await load(page, w); await settle(page);
    expect(await offscreen(page), 'off screen').toEqual([]);
    expect(await smallText(page), 'text under 11px').toEqual([]);
    expect(await faintText(page), 'contrast').toEqual([]);
    if (w < 900) expect(await smallTargets(page), 'targets under 44px').toEqual([]);
  });
  test(`match page fits at ${w}px`, async ({ page }) => {
    await load(page, w); await openMatch(page);
    const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
    await page.waitForTimeout(500);
    expect(await dialog.evaluate(d => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
    if (w < 900) expect(await smallTargets(page)).toEqual([]);
  });
  test(`admin fits and is usable at ${w}px`, async ({ page }) => {
    await load(page, w, '/tests/harness/admin.html');
    for (const tab of ['Tournament', 'Matches', 'Teams', 'Sponsors', 'Hero', 'Venue', 'Social Links']) {
      await page.getByRole('tab', { name: tab, exact: true }).click(); await page.waitForTimeout(500);
      expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('[data-admin-root]')].map(e => e.scrollWidth - e.clientWidth))), tab).toBeLessThanOrEqual(0);
      expect(await smallText(page), tab).toEqual([]);
      if (w < 900) expect(await smallTargets(page), tab).toEqual([]);
    }
  });
}

test('Back closes the match page and stays on the site', async ({ page }) => {
  await load(page, 390); await openMatch(page);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('#fixtures')).toBeAttached();
});
test('a match link opens that match, Escape closes it', async ({ page }) => {
  await load(page, 390, '/#/match/m4');
  await expect(page.getByRole('dialog')).toContainText('RKM Narayanpur');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});
test('unrecorded stats and summary are shown as missing', async ({ page }) => {
  await load(page, 390, '/#/match/m2');
  const d = page.getByRole('dialog');
  await expect(d).toContainText(/no summary/i);
  await expect(d).not.toContainText('Referee: ');
});
test('lineups and crests show', async ({ page }) => {
  await load(page, 390);
  await expect(page.locator('#live img[alt="RKMV Narendrapur"]')).toBeVisible();
  await expect(page.locator('#live')).not.toContainText('REC');
});
test('standings and top scorers exist', async ({ page }) => {
  await load(page, 390);
  await expect(page.locator('#standings')).toContainText('RKMV Narendrapur');
  await expect(page.locator('#standings')).toContainText(/top scorers/i);
});
test('admin shows a failed save', async ({ page }) => {
  await load(page, 390, '/tests/harness/admin.html');
  await page.getByRole('tab', { name: 'Matches', exact: true }).click();
  await page.getByRole('button', { name: 'Set Live' }).first().click();
  await expect(page.getByRole('alert')).toContainText(/could not save/i);
});
test('admin asks before deleting a sponsor', async ({ page }) => {
  await load(page, 390, '/tests/harness/admin.html');
  await page.getByRole('tab', { name: 'Sponsors', exact: true }).click();
  let asked = false; page.on('dialog', d => { asked = true; d.dismiss(); });
  await page.getByRole('button', { name: /^delete/i }).first().click();
  await expect.poll(() => asked).toBe(true);
});
test('every form field has a label', async ({ page }) => {
  await load(page, 390, '/tests/harness/admin.html');
  for (const tab of ['Tournament', 'Matches', 'Teams', 'Sponsors', 'Hero', 'Venue', 'Social Links']) {
    await page.getByRole('tab', { name: tab, exact: true }).click(); await page.waitForTimeout(400);
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLInputElement>('input,select,textarea')].filter(e => !e.labels?.length && !e.getAttribute('aria-label')).length), tab).toBe(0);
  }
});
