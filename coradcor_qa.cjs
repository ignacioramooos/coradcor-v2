const { chromium } = require('@playwright/test');

const ROUTES = [
  '/',
  '/why',
  '/about',
  '/recursos',
  '/informe-2026',
  '/thanks',
  '/login',
  '/reset-password',
  '/signup/seeker',
  '/signup/listener',
  '/privacy',
  '/terms',
  '/not-a-real-route',
];

function attachErrorCollectors(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      bucket.console.push({ type: msg.type(), text: msg.text() });
    }
  });
  page.on('pageerror', (err) => {
    bucket.pageErrors.push(err.message || String(err));
  });
}

(async () => {
  const port = process.env.PORT || '4174';
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  // 1) Desktop Public Routes & Interactive Funnel Audit
  const desktopContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await desktopContext.newPage();
  const desktopIssues = { console: [], pageErrors: [] };
  attachErrorCollectors(page, desktopIssues);

  // Intercept username availability check for interactive Step 1 test
  await page.route('https://ocnteanmgkvffnjnanhe.supabase.co/rest/v1/rpc/check_username_available*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(true),
    });
  });

  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1');
  const title = await page.title();
  const h1 = (await page.locator('h1').textContent())?.trim();

  // Verify both Seeker and Listener 3-step funnel cards on /
  const seekerCardSteps = await page.locator('article', { hasText: 'You need to talk' }).locator('ol > li').count();
  const listenerCardSteps = await page.locator('article', { hasText: 'You want to listen' }).locator('ol > li').count();

  // Click Become a Listener in the Listener card and verify navigation to /signup/listener
  await page.getByRole('button', { name: /Become a Listener/i }).first().click();
  await page.waitForURL('**/signup/listener');
  const listenerSignupUrl = page.url();

  // Verify Seeker signup CTA as well
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Enter Cor ad Cor' }).click();
  await page.waitForURL('**/signup/seeker');
  await page.locator('h1', { hasText: 'Find support' }).waitFor({ state: 'visible' });
  const signupUrl = page.url();
  const signupHeading = (await page.locator('h1').first().textContent().catch(() => null))?.trim();

  // Verify ?ref= is captured on non-root routes via OAuthRedirectGuard
  await page.goto(`${base}/signup/seeker?ref=heart2026`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1');
  const capturedRef = await page.evaluate(() => window.localStorage.getItem('cac_ref'));

  // Verify /login?error=oauth_failed does NOT infinite-loop to /auth/callback
  await page.goto(`${base}/login?error=oauth_failed`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1');
  const loginErrorUrl = page.url();
  const loginErrorBanner = (await page.locator('p', { hasText: 'could not finish the session' }).textContent())?.trim();

  // Verify ListenerSignup Step 1 username @ prefix padding, zero visual overlap, and step advance
  await page.goto(`${base}/signup/listener`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1');
  const usernameInput = page.locator('input[placeholder*="username" i]');
  const atPrefixSpan = usernameInput.locator('xpath=preceding-sibling::span[1]');
  const atOverlapCheck = await Promise.all([
    usernameInput.evaluate((el) => {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        paddingLeft: parseFloat(style.paddingLeft),
        left: rect.left,
      };
    }),
    atPrefixSpan.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { right: rect.right, text: el.textContent?.trim() };
    }),
  ]).then(([inp, at]) => ({
    paddingLeftPx: inp.paddingLeft,
    atText: at.text,
    textAreaStartsAt: inp.left + inp.paddingLeft,
    atEndsAt: at.right,
    noOverlap: at.right <= inp.left + inp.paddingLeft + 0.5,
  }));

  // Fill Step 1 fields cleanly and verify Continue button enables & advances to Step 2
  const textInputs = page.locator('input:not([type]), input[type="text"]');
  await textInputs.nth(0).fill('Lucia'); // First Name
  await textInputs.nth(1).fill('Morales'); // Last Name
  await page.locator('select').selectOption('Uruguay');
  await textInputs.nth(2).fill('She/Her'); // Gender
  await usernameInput.fill('luciam_test');
  await page.locator('input[type="email"]').fill('lucia.test@example.com');
  await page.locator('input[type="password"]').fill('calmheart99');
  await page.locator('input[type="checkbox"]').check();

  const continueBtn = page.getByRole('button', { name: 'Continue' });
  await continueBtn.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find((b) => (b.textContent || '').trim() === 'Continue');
    return Boolean(btn && !btn.disabled);
  }, { timeout: 5000 });
  await continueBtn.click();
  await page.waitForSelector('text=Step 2 of 5');
  const listenerStep2Heading = (await page.locator('h1').first().textContent())?.trim();

  // Verify public routes render cleanly on desktop (overflow + nested buttons)
  const desktopRoutes = {};
  for (const r of ROUTES) {
    await page.goto(`${base}${r}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1, h2');
    const heading = (await page.locator('h1, h2').first().textContent())?.trim();
    const nestedButtonsInLinks = await page.locator('a button').count();
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
    }));
    desktopRoutes[r] = { heading, nestedButtonsInLinks, ...overflow };
  }

  // Verify helpline link in /recursos has fixed tel:08000767
  await page.goto(`${base}/recursos`, { waitUntil: 'domcontentloaded' });
  const lineaVidaHref = await page.locator('a', { hasText: '0800 0767' }).getAttribute('href');

  // 2) Mobile Public Routes Audit (390x844)
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobileContext.newPage();
  const mobileIssues = { console: [], pageErrors: [] };
  attachErrorCollectors(mobilePage, mobileIssues);

  const mobileRoutes = {};
  for (const r of ROUTES) {
    await mobilePage.goto(`${base}${r}`, { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForSelector('h1, h2');
    const nestedButtonsInLinks = await mobilePage.locator('a button').count();
    const overflow = await mobilePage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
    }));
    mobileRoutes[r] = { nestedButtonsInLinks, ...overflow };
  }
  await mobilePage.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  const mobileMenuCount = await mobilePage.getByRole('button', { name: 'More options' }).count();

  // 3) Authenticated Seeker Flows (/settings, /dashboard/seeker, /dashboard/room with Grounding fallback, mobile /dashboard/journal)
  const authContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const fakeUser = {
    id: '11111111-1111-4111-8111-111111111111',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'seeker@example.com',
    user_metadata: { role: 'seeker', username: 'quietheart' },
    app_metadata: { provider: 'email' },
  };
  const fakeSession = {
    access_token: 'fake-jwt-token',
    refresh_token: 'fake-refresh-token',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: 'bearer',
    user: fakeUser,
  };

  await authContext.addInitScript((session) => {
    window.localStorage.setItem('sb-ocnteanmgkvffnjnanhe-auth-token', JSON.stringify(session));
  }, fakeSession);

  await authContext.route('https://ocnteanmgkvffnjnanhe.supabase.co/**', async (route) => {
    const url = route.request().url();
    const accept = route.request().headers()['accept'] || '';
    const isSingle = accept.includes('application/vnd.pgrst.object+json');
    const json = (body) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });

    if (url.includes('/auth/v1/user')) return json(fakeUser);
    if (url.includes('/auth/v1/token')) return json(fakeSession);
    if (url.includes('/rest/v1/rpc/claim_referral')) return json(true);
    if (url.includes('/rest/v1/listener_profiles')) return json(isSingle ? null : []);
    if (url.includes('/rest/v1/seeker_profiles')) {
      const row = { id: 'sp-1', user_id: fakeUser.id, username: 'quietheart', email: fakeUser.email };
      return json(isSingle ? row : [row]);
    }
    if (url.includes('/rest/v1/dashboard_widgets')) {
      const widgets = [
        { id: 'w-today', user_id: fakeUser.id, type: 'today_i_am', position_x: 0, position_y: 0, width: 3, height: 2, config: { line1: 'breathing' } },
        { id: 'w-ground', user_id: fakeUser.id, type: 'breathe', position_x: 3, position_y: 0, width: 3, height: 2, config: { widget_kind: 'grounding' } },
      ];
      return json(isSingle ? widgets[0] : widgets);
    }
    if (url.includes('/rest/v1/journal_entries')) {
      const entries = [
        { id: 'j-1', user_id: fakeUser.id, mode: 'free', content: 'First quiet note.', mood_before: 'calm', mood_after: 'hopeful', visibility: 'private', created_at: new Date().toISOString() },
      ];
      return json(isSingle ? entries[0] : entries);
    }
    return json(isSingle ? null : []);
  });

  const authPage = await authContext.newPage();
  const authIssues = { console: [], pageErrors: [] };
  attachErrorCollectors(authPage, authIssues);

  await authPage.goto(`${base}/settings`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('button:has-text("Appearance")');
  const settingsUrl = authPage.url();

  await authPage.goto(`${base}/dashboard/seeker`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('h1');
  const seekerDashboardHeading = (await authPage.locator('h1').textContent())?.trim();
  const seekerCheckInVisible = await authPage.getByText('How does right now feel?').isVisible();

  await authPage.goto(`${base}/dashboard/room`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('button:has-text("remove")');
  const roomRemoveButtonCount = await authPage.getByRole('button', { name: 'remove' }).count();
  const roomGroundingVisible = await authPage.getByText('5-4-3-2-1 Grounding').isVisible();

  // Mobile /dashboard/journal past entries drawer
  await authPage.setViewportSize({ width: 390, height: 844 });
  await authPage.goto(`${base}/dashboard/journal`, { waitUntil: 'domcontentloaded' });
  const pastEntriesBtn = authPage.getByRole('button', { name: /Past entries/i });
  await pastEntriesBtn.waitFor({ state: 'visible' });
  const mobileJournalEntriesBtn = (await pastEntriesBtn.textContent())?.trim();
  await pastEntriesBtn.click();
  await authPage.waitForSelector('#journal-past-entries-drawer[aria-hidden="false"]');
  const mobileJournalDrawerEntryVisible = await authPage
    .locator('#journal-past-entries-drawer')
    .getByText('First quiet note.')
    .isVisible();
  const mobileJournalOverflow = await authPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  // 4) Authenticated Listener Certificate Check & Moderator Panel (/dashboard/listener & /mod)
  const listenerContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  const fakeListener = {
    id: '22222222-2222-4222-8222-222222222222',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'listener@example.com',
    user_metadata: { role: 'listener', first_name: 'Elena', last_name: 'Vega' },
    app_metadata: { provider: 'email' },
  };
  const listenerSession = {
    ...fakeSession,
    user: fakeListener,
  };
  await listenerContext.addInitScript((session) => {
    window.localStorage.setItem('sb-ocnteanmgkvffnjnanhe-auth-token', JSON.stringify(session));
  }, listenerSession);

  await listenerContext.routeWebSocket('wss://ocnteanmgkvffnjnanhe.supabase.co/**', (ws) => {
    ws.onMessage(() => {});
  });

  await listenerContext.route('https://ocnteanmgkvffnjnanhe.supabase.co/**', async (route) => {
    const url = route.request().url();
    const accept = route.request().headers()['accept'] || '';
    const isSingle = accept.includes('application/vnd.pgrst.object+json');
    const json = (body) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });

    if (url.includes('/auth/v1/user')) return json(fakeListener);
    if (url.includes('/auth/v1/token')) return json(listenerSession);
    if (url.includes('/rest/v1/listener_profiles')) {
      const row = {
        id: 'lp-1',
        user_id: fakeListener.id,
        role: 'moderator',
        first_name: 'Elena',
        last_name: 'Vega',
        username: 'elenav',
        bio: 'Active listener & moderator',
        created_at: '2026-11-01T12:00:00.000Z',
      };
      const listenerList = [
        { user_id: '33333333-3333-4333-8333-333333333333', username: 'mateol', role: 'listener', bio: 'Calm presence', created_at: '2026-11-02T12:00:00.000Z' },
      ];
      if (url.includes('role=eq.listener')) return json(listenerList);
      if (url.includes('user_id=eq.33333333-3333-4333-8333-333333333333')) {
        return json(isSingle ? listenerList[0] : listenerList);
      }
      return json(isSingle ? row : [row]);
    }
    if (url.includes('/rest/v1/formation_progress')) {
      const row = {
        user_id: fakeListener.id,
        bot_passed: true,
        badge_earned_at: '2026-11-16T12:00:00.000Z',
        steps_completed: ['step-1', 'step-2', 'step-3', 'step-4', 'step-5', 'step-6', 'step-7', 'step-8', 'step-9'],
        current_score: 45,
      };
      return json(isSingle ? row : [row]);
    }
    if (url.includes('/rest/v1/messages')) {
      const msgs = [
        { id: 'm-1', session_id: 'aaaa1111-1111-4111-8111-111111111111', sender_id: fakeUser.id, content: 'Flagged message in active chat', sent_at: '2026-11-16T10:00:00.000Z', flagged: true },
      ];
      return json(isSingle ? msgs[0] : msgs);
    }
    if (url.includes('/rest/v1/sessions')) {
      const sessRows = [
        {
          id: 'aaaa1111-1111-4111-8111-111111111111',
          created_at: '2026-11-16T09:55:00.000Z',
          topic_snippet: 'Active talk',
          seeker_id: fakeUser.id,
          listener_id: '33333333-3333-4333-8333-333333333333',
          status: 'active',
          flagged: false,
          flag_reason: null,
        },
        {
          id: 'bbbb2222-2222-4222-8222-222222222222',
          created_at: '2026-11-15T09:55:00.000Z',
          topic_snippet: 'Ended talk',
          seeker_id: fakeUser.id,
          listener_id: '33333333-3333-4333-8333-333333333333',
          status: 'ended',
          flagged: true,
          flag_reason: 'Safety check',
        },
      ];
      return json(isSingle ? sessRows[0] : sessRows);
    }
    if (url.includes('/rest/v1/chat_requests')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'content-range': '0-0/0' },
        body: JSON.stringify([]),
      });
    }
    return json(isSingle ? null : []);
  });

  const listenerPage = await listenerContext.newPage();
  const listenerIssues = { console: [], pageErrors: [] };
  attachErrorCollectors(listenerPage, listenerIssues);

  await listenerPage.goto(`${base}/dashboard/listener`, { waitUntil: 'domcontentloaded' });
  await listenerPage.waitForSelector('text=Your Active Listening Certificate');
  await listenerPage.getByRole('button', { name: /View & download certificate/i }).click();
  await listenerPage.waitForSelector('text=Certificate of Completion');
  const listenerCertificateVisible = await listenerPage.getByText('Active Listening Formation', { exact: true }).isVisible();
  const listenerWarmupVisible = await listenerPage.getByText('Before You Listen — Active Listening Practice').isVisible();
  await listenerPage.getByLabel('Name on certificate').fill('Elena Maria Vega');
  const listenerCertNameUpdated = await listenerPage.getByText('Elena Maria Vega', { exact: true }).isVisible();
  const [svgDownload] = await Promise.all([
    listenerPage.waitForEvent('download'),
    listenerPage.getByRole('button', { name: /Download SVG/i }).click(),
  ]);
  const [pngDownload] = await Promise.all([
    listenerPage.waitForEvent('download'),
    listenerPage.getByRole('button', { name: /Download PNG/i }).click(),
  ]);
  const certSvgFilename = svgDownload.suggestedFilename();
  const certPngFilename = pngDownload.suggestedFilename();

  // Verify /mod panel (active & ended flagged sessions, <- dashboard link, Listener Overview & Profile)
  await listenerPage.goto(`${base}/mod`, { waitUntil: 'domcontentloaded' });
  await listenerPage.waitForSelector('text=Flagged Sessions');
  const modDashboardLinkVisible = await listenerPage.getByText('← dashboard').isVisible();
  const modActiveFlaggedVisible = await listenerPage.getByText('AAAA1111').isVisible();
  const modEndedFlaggedVisible = await listenerPage.getByText('BBBB2222').isVisible();
  await listenerPage.getByRole('button', { name: 'Listener Overview' }).click();
  await listenerPage.waitForSelector('text=mateol');
  const modListenerOverviewVisible = await listenerPage.getByText('mateol').isVisible();
  await listenerPage.getByRole('button', { name: 'View Profile' }).click();
  await listenerPage.waitForSelector('text=Calm presence');
  const modListenerProfileBioVisible = await listenerPage.getByText('Calm presence').isVisible();

  const summary = {
    title,
    h1,
    funnel: {
      seekerCardSteps,
      listenerCardSteps,
      listenerSignupUrl,
      signupUrl,
      signupHeading,
      capturedRef,
      loginErrorUrl,
      loginErrorBanner,
      atOverlapCheck,
      listenerStep2Heading,
    },
    lineaVidaHref,
    desktopRoutes,
    mobileRoutes,
    mobileMenuCount,
    authenticatedChecks: {
      settingsUrl,
      seekerDashboardHeading,
      seekerCheckInVisible,
      roomRemoveButtonCount,
      roomGroundingVisible,
      mobileJournalEntriesBtn,
      mobileJournalDrawerEntryVisible,
      mobileJournalOverflow,
      listenerCertificateVisible,
      listenerWarmupVisible,
      listenerCertNameUpdated,
      certSvgFilename,
      certPngFilename,
      modDashboardLinkVisible,
      modActiveFlaggedVisible,
      modEndedFlaggedVisible,
      modListenerOverviewVisible,
      modListenerProfileBioVisible,
    },
    issues: {
      desktop: desktopIssues,
      mobile: mobileIssues,
      auth: authIssues,
      listener: listenerIssues,
    },
  };

  await listenerContext.close();
  await authContext.close();
  await mobileContext.close();
  await desktopContext.close();
  await browser.close();

  console.log(JSON.stringify(summary, null, 2));

  const failures = [];
  for (const [ctxName, bucket] of Object.entries(summary.issues)) {
    if (bucket.console.length > 0) failures.push(`${ctxName} console issues: ${bucket.console.length}`);
    if (bucket.pageErrors.length > 0) failures.push(`${ctxName} page errors: ${bucket.pageErrors.length}`);
  }
  for (const [route, info] of Object.entries(summary.desktopRoutes)) {
    if (info.hasOverflow) failures.push(`desktop overflow on ${route}`);
    if (info.nestedButtonsInLinks > 0) failures.push(`desktop nested button in link on ${route}`);
  }
  for (const [route, info] of Object.entries(summary.mobileRoutes)) {
    if (info.hasOverflow) failures.push(`mobile overflow on ${route}`);
    if (info.nestedButtonsInLinks > 0) failures.push(`mobile nested button in link on ${route}`);
  }
  if (!atOverlapCheck.noOverlap) failures.push('username @ prefix overlaps input text');
  if (lineaVidaHref !== 'tel:08000767') failures.push(`unexpected lineaVidaHref: ${lineaVidaHref}`);
  if (!roomGroundingVisible) failures.push('GroundingWidget not rendered from fallback config');
  if (!mobileJournalDrawerEntryVisible) failures.push('mobile journal drawer entry not visible');
  if (mobileJournalOverflow.hasOverflow) failures.push('mobile journal horizontal overflow');
  if (!listenerCertificateVisible) failures.push('listener certificate preview not visible');
  if (!listenerCertNameUpdated) failures.push('listener certificate recipient name did not update live');
  if (certSvgFilename !== 'cor-ad-cor-active-listening-certificate.svg') failures.push(`unexpected certSvgFilename: ${certSvgFilename}`);
  if (certPngFilename !== 'cor-ad-cor-active-listening-certificate.png') failures.push(`unexpected certPngFilename: ${certPngFilename}`);
  if (!modDashboardLinkVisible) failures.push('Moderation <- dashboard link not visible');
  if (!modActiveFlaggedVisible || !modEndedFlaggedVisible) failures.push('Moderation active/ended flagged sessions not visible');
  if (!modListenerOverviewVisible || !modListenerProfileBioVisible) failures.push('Moderation listener overview/profile not visible');

  if (failures.length > 0) {
    console.error('QA failures:', failures);
    process.exit(1);
  }
})();
