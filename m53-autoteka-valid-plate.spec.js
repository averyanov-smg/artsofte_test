/**
 * При вводе валидного госномера можно отправить запрос в Автотеку.
 *
 * Запуск:
 *   set M53_LICENSE_PLATE=А111АА142 && npm test -- m53-autoteka-valid-plate
 *   $env:M53_LICENSE_PLATE="А111АА142"; npm test -- m53-autoteka-valid-plate
 */

const { test, expect } = require('@playwright/test');

const EVALUATION_URL =
  'https://m53.ru/buy-cars/used/subaru/forester-2007/u3321263(online-evaluation:online-evaluation)';
const AUTOTEKA_EVALUATION_PATH = '/autoteka/request-report/evaluation';

function licensePlate() {
  const plate = process.env.M53_LICENSE_PLATE;
  if (!plate) {
    throw new Error(
      'Задайте госномер перед запуском: M53_LICENSE_PLATE=А111АА142 npm test -- m53-autoteka-valid-plate',
    );
  }
  return plate;
}

async function dismissOverlays(page) {
  for (const selector of ['[class*="cookie"] button', 'button[class*="accept"]']) {
    const button = page.locator(selector).first();
    if (await button.isVisible().catch(() => false)) {
      await button.click().catch(() => {});
    }
  }
}

test('валидный госномер отправляет запрос в Автотеку', async ({ page }) => {
  const plate = licensePlate();

  await page.goto(EVALUATION_URL);
  await page.waitForLoadState('domcontentloaded');
  await dismissOverlays(page);

  await page.getByText('Оценить онлайн', { exact: false }).first().click({ timeout: 5000 }).catch(() => {});
  await page.getByText('По Госномеру', { exact: false }).first().click();

  const plateInput = page.locator('input[type="text"]:not([name="given-name"])').last();
  await expect(plateInput).toBeVisible();
  await plateInput.fill(plate);

  const determineBtn = page
    .locator('button, a, [role="button"], .tr-button, .tr-header-button')
    .filter({ hasText: /Определить автомобиль/i })
    .last();

  const requestPromise = page.waitForRequest(
    (req) =>
      req.method() === 'GET' && req.url().includes(AUTOTEKA_EVALUATION_PATH),
    { timeout: 30_000 },
  );

  await determineBtn.click();

  const request = await requestPromise;
  expect(request.url()).toContain(AUTOTEKA_EVALUATION_PATH);
});
