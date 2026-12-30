import assert from 'node:assert/strict';
import chromiumBinary from '@sparticuz/chromium';
import {chromium, expect} from '@playwright/test';

const base = process.env.PENSION_TEST_URL || 'http://127.0.0.1:4173/bergedorf-gemeinsam/';
const browser = await chromium.launch({executablePath: await chromiumBinary.executablePath(), args: chromiumBinary.args.filter(arg => arg !== '--single-process')});
try {
  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({viewport: {width, height: 900}, serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '#rente/rechner');
    await expect(page.getByRole('heading', {name: 'Die Rente ist sicher', exact: true})).toBeVisible();
    await expect(page.getByLabel('Verteilungszeitraum')).toHaveValue('20');
    await page.getByLabel('Verteilungszeitraum').selectOption('10');
    await expect(page.locator('.pension-results')).toContainText('111,08 Mrd. €');
    await page.reload();
    await expect(page.locator('#rente-rechner')).toBeFocused();
    assert.equal(await page.getByRole('button', {name: 'Zur vorherigen Seite', exact: true}).isDisabled(), true);
    await page.locator('.topic-links summary').click();
    await page.locator('.topic-links').getByRole('link', {name: 'Historische Entwicklung seit 1957', exact: true}).click();
    await expect(page).toHaveURL(/#rente\/historie$/);
    await page.getByRole('button', {name: 'Zur vorherigen Seite', exact: true}).click();
    await expect(page).toHaveURL(/#rente\/rechner$/);
    await page.getByRole('button', {name: 'Zur nächsten Seite', exact: true}).click();
    await expect(page).toHaveURL(/#rente\/historie$/);
    await page.goBack();
    await expect(page).toHaveURL(/#rente\/rechner$/);
    await page.goForward();
    await expect(page).toHaveURL(/#rente\/historie$/);
    await expect(page.locator('.pension-section')).toHaveCount(1);
    await page.goto(base+'#rente/gesamt');
    await expect(page.locator('#rente-stellungnahme blockquote p')).toHaveCount(8);
    await expect(page.locator('.pension-chart .recharts-wrapper > svg.recharts-surface')).toHaveCount(8);
    await expect(page.locator('#rente-drv')).toContainText('39,903 Mrd. €');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontaler Überlauf bei ' + width);
    const menu = page.getByRole('button', {name: /Alle \d+ Themen öffnen/});
    const topic = page.getByRole('button', {name: 'Soziales und Beratung', exact: true});
    if (!(await topic.isVisible()) && await menu.isVisible()) await menu.click();
    await expect(topic).toBeVisible();
    await topic.click();
    await page.locator('.topic-nav-submenu:visible').getByRole('link',{name:'Die Rente ist sicher',exact:true}).click();
    await expect(page).toHaveURL(/#rente$/);
    assert.deepEqual(errors, [], width + ' px');
    if (process.env.PENSION_SCREENSHOT_DIR) {
      await page.screenshot({path: process.env.PENSION_SCREENSHOT_DIR + '/rente-' + width + '.png'});
    }
    console.log(width + ' px: Direktlink, Rechner, Diagramme, Menü, Verlauf und Seitenbreite geprüft');
    await page.close();
  }
} finally {
  await browser.close();
}
