const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const logs = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      logs.push({ type: msg.type(), text: msg.text() });
    }
  });

  await page.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  const title = await page.title();
  const h1 = await page.locator('h1').textContent();
  await page.screenshot({ path: 'desktop-home.png', fullPage: false });

  await page.getByRole('link', { name: 'Start writing' }).click();
  await page.waitForURL('**/signup/seeker');
  const signupUrl = page.url();
  const signupHeading = await page.locator('h1').first().textContent().catch(() => null);

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  const mobileLogs = [];
  mobilePage.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      mobileLogs.push({ type: msg.type(), text: msg.text() });
    }
  });
  await mobilePage.goto('http://127.0.0.1:4174/', { waitUntil: 'networkidle' });
  await mobilePage.screenshot({ path: 'mobile-home.png', fullPage: false });
  const mobileMenuCount = await mobilePage.getByRole('button', { name: 'More options' }).count();

  console.log(JSON.stringify({
    title,
    h1,
    logs,
    signupUrl,
    signupHeading,
    mobileLogs,
    mobileMenuCount,
  }, null, 2));

  await mobile.close();
  await browser.close();
})();
