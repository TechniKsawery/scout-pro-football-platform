import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, email: string) {
  await page.goto('./');
  await page.getByText(email).click();
  await page.getByRole('button', { name: 'Zaloguj się' }).click();
  await expect(page.getByText('Kacper Wilczyński')).toBeVisible();
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('wyszukiwarka filtruje zawodników po kraju', async ({ page }) => {
  await login(page, 'admin@scoutpro.com');
  await page.getByPlaceholder('Imię, nazwisko, klub, kraj...').fill('szwecja');
  await expect(page.getByText('Noah Lindqvist')).toBeVisible();
  await expect(page.getByText('Jude Bellingham')).toBeHidden();
});

test('dodany zawodnik zostaje po odświeżeniu strony', async ({ page }) => {
  await login(page, 'admin@scoutpro.com');
  await page.getByRole('button', { name: 'Dodaj Zawodnika' }).click();
  const fields = page.locator('form input[type=text]');
  for (const [index, value] of ['Jan', 'Próbny', 'KS Żółć', 'Polska'].entries()) {
    await fields.nth(index).fill(value);
  }
  await page.getByRole('button', { name: 'Zapisz Zawodnika' }).click();
  await expect(page.getByText('Jan Próbny').first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('Jan Próbny').first()).toBeVisible();
});

test('raport zawodnika pobiera się jako PDF', async ({ page }) => {
  await login(page, 'admin@scoutpro.com');
  await page.getByText('Kacper Wilczyński').click();
  await page.getByText(/Raporty/).first().click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /PDF/ }).first().click(),
  ]);
  expect(readFileSync(await download.path()).subarray(0, 5).toString()).toBe('%PDF-');
});

test('administrator widzi panel użytkowników', async ({ page }) => {
  await login(page, 'admin@scoutpro.com');
  await page.getByRole('button', { name: 'Panel Administratora' }).click();
  await expect(page.getByText('scout@scoutpro.com').first()).toBeVisible();
});

test('rejestracja loguje i nie zapisuje hasła w przeglądarce', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Utwórz konto' }).click();
  const fields = page.locator('form input');
  for (const [index, value] of ['nowy', 'Nowy Skaut', 'nowy@example.com', 'haslo1234'].entries()) {
    await fields.nth(index).fill(value);
  }
  await page.getByRole('button', { name: 'Zarejestruj się' }).click();
  await expect(page.getByText('Nowy Skaut').first()).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain('haslo1234');
});

test('widok mieści się na telefonie', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, 'admin@scoutpro.com');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
});
