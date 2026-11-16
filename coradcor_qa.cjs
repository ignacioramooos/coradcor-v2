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

  // 3) Authenticated Seeker Flows (/settings, /dashboard/seeker, /dashboard/room 2.0, /dashboard/letters, /dashboard/journal 2.0, /dashboard/shelf 3D, /chat/:id closure & crisis)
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

  await authContext.routeWebSocket('wss://ocnteanmgkvffnjnanhe.supabase.co/**', (ws) => {
    ws.onMessage(() => {});
  });

  const seekerBottles = [
    {
      id: 'aaaa0000-0000-4000-8000-000000000001',
      seeker_id: fakeUser.id,
      listener_id: null,
      topic: 'Loneliness',
      language: 'English',
      letter_text: 'Quiet evening after moving to a new city.',
      word_count: 8,
      response_text: null,
      status: 'open',
      claimed_at: null,
      responded_at: null,
      expires_at: new Date(Date.now() + 20 * 3600 * 1000).toISOString(),
      created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 3600 * 1000).toISOString(),
    },
  ];
  const seekerShelfEntries = [
    { id: 'shelf-1', user_id: fakeUser.id, content: 'I do not have to carry tomorrow today.', label: 'truth', created_at: new Date().toISOString() },
    { id: 'shelf-2', user_id: fakeUser.id, content: 'A slow walk helped reset my shoulders.', label: 'helped', created_at: new Date().toISOString() },
    { id: 'shelf-3', user_id: fakeUser.id, content: 'Boundaries are gentle care, not rejection.', label: 'lesson', created_at: new Date().toISOString() },
  ];
  const seekerWidgets = [
    { id: 'w-today', user_id: fakeUser.id, type: 'today_i_am', position_x: 0, position_y: 0, width: 3, height: 2, config: { line1: 'breathing' } },
    { id: 'w-ground', user_id: fakeUser.id, type: 'breathe', position_x: 3, position_y: 0, width: 3, height: 2, config: { widget_kind: 'grounding' } },
    { id: 'w-somatic', user_id: fakeUser.id, type: 'somatic_map', position_x: 6, position_y: 0, width: 3, height: 3, config: { widget_kind: 'somatic_map' } },
    { id: 'w-ritual', user_id: fakeUser.id, type: 'daily_ritual', position_x: 9, position_y: 0, width: 3, height: 3, config: { widget_kind: 'daily_ritual', period: 'morning' } },
    { id: 'w-sound', user_id: fakeUser.id, type: 'ambient_sound', position_x: 0, position_y: 2, width: 3, height: 2, config: { widget_kind: 'ambient_sound' } },
  ];

  await authContext.route('https://ocnteanmgkvffnjnanhe.supabase.co/**', async (route) => {
    const url = route.request().url();
    const method = route.request().method();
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
    if (url.includes('/functions/v1/')) return json({});
    if (url.includes('/rest/v1/rpc/claim_referral')) return json(true);
    if (url.includes('/rest/v1/listener_profiles')) return json(isSingle ? null : []);
    if (url.includes('/rest/v1/formation_progress')) return json(isSingle ? null : []);
    if (url.includes('/rest/v1/seeker_profiles')) {
      const row = { id: 'sp-1', user_id: fakeUser.id, username: 'quietheart', email: fakeUser.email };
      return json(isSingle ? row : [row]);
    }
    if (url.includes('/rest/v1/dashboard_widgets')) {
      if (method === 'PATCH') return json(isSingle ? seekerWidgets[0] : []);
      if (method === 'POST') {
        const body = route.request().postDataJSON() || {};
        const created = { id: `w-${Date.now()}`, ...body };
        seekerWidgets.push(created);
        return json(isSingle ? created : [created]);
      }
      return json(isSingle ? seekerWidgets[0] : seekerWidgets);
    }
    if (url.includes('/rest/v1/bottle_letters')) {
      if (method === 'POST') {
        const body = route.request().postDataJSON() || {};
        const created = {
          id: `bbbb0000-0000-4000-8000-${String(Date.now()).slice(-12).padStart(12, '0')}`,
          listener_id: null,
          response_text: null,
          claimed_at: null,
          responded_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...body,
        };
        seekerBottles.unshift(created);
        return json(isSingle ? created : [created]);
      }
      return json(isSingle ? seekerBottles[0] : seekerBottles);
    }
    if (url.includes('/rest/v1/memory_shelf')) {
      if (method === 'POST') {
        const body = route.request().postDataJSON() || {};
        const created = { id: `shelf-${Date.now()}`, created_at: new Date().toISOString(), ...body };
        seekerShelfEntries.unshift(created);
        return json(isSingle ? created : [created]);
      }
      return json(isSingle ? seekerShelfEntries[0] : seekerShelfEntries);
    }
    if (url.includes('/rest/v1/journal_entries')) {
      const entries = [
        { id: 'j-1', user_id: fakeUser.id, mode: 'free', content: 'First quiet note.', mood_before: 'calm', mood_after: 'hopeful', visibility: 'private', created_at: new Date().toISOString() },
      ];
      return json(isSingle ? entries[0] : entries);
    }
    if (url.includes('/rest/v1/sessions')) {
      const chatSess = {
        id: 'cccc1111-1111-4111-8111-111111111111',
        seeker_id: fakeUser.id,
        listener_id: '22222222-2222-4222-8222-222222222222',
        status: 'active',
        topic_snippet: 'Minute 8 closure test',
        created_at: new Date(Date.now() - 8.5 * 60 * 1000).toISOString(),
        timer_end_at: new Date(Date.now() + 90 * 1000).toISOString(),
        extensions_used: 0,
        extend_votes: [],
        flagged: false,
      };
      return json(isSingle ? chatSess : [chatSess]);
    }
    if (url.includes('/rest/v1/messages')) {
      if (method === 'POST') {
        const body = route.request().postDataJSON() || {};
        const created = { id: `m-${Date.now()}`, sent_at: new Date().toISOString(), flagged: false, ...body };
        return json(isSingle ? created : [created]);
      }
      return json(isSingle ? null : []);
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
  const seekerBottleLinkVisible = await authPage.getByRole('button', { name: /Send a Bottle Letter/i }).isVisible();

  // Dashboard Room 2.0 (Desktop) — Soundscapes popover, Somatic Body Map, Daily Micro-Ritual, Grounding
  await authPage.goto(`${base}/dashboard/room`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('button:has-text("remove")');
  const roomRemoveButtonCount = await authPage.getByRole('button', { name: 'remove' }).count();
  const roomGroundingVisible = await authPage.getByText('5-4-3-2-1 Grounding').isVisible();
  const roomSomaticVisible = await authPage.getByText('Somatic Body Map').isVisible();
  const roomRitualVisible = await authPage.getByText('Daily Micro-Ritual').isVisible();
  await authPage.getByRole('button', { name: 'Ambient soundscapes' }).click();
  await authPage.getByRole('button', { name: /Uruguayan Coast Wind/i }).last().click();
  const roomSoundscapePlaying = await authPage.getByText('Playing: Uruguayan Coast Wind').isVisible();
  await authPage.getByRole('button', { name: 'Mute', exact: true }).click();
  const roomDesktopOverflow = await authPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  // Letters in a Bottle (/dashboard/letters) — Desktop: Crisis Interceptor + Compose + Inbox
  await authPage.goto(`${base}/dashboard/letters`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('h1:has-text("Letters in a Bottle")');
  const letterBox = authPage.getByLabel('Write your anonymous bottle letter');
  await letterBox.fill('Sometimes I feel like I want to die');
  const letterCrisisBannerVisible = await authPage.getByText('0800 0767').first().isVisible();
  await letterBox.fill('Tonight feels quieter than usual and I just wanted someone to witness this moment.');
  await authPage.getByRole('button', { name: /Seal & Send Letter/i }).click();
  await authPage.waitForSelector('text=My Bottle Letters');
  const letterSealedInInbox = await authPage.getByText('Tonight feels quieter than usual').isVisible();
  const lettersDesktopOverflow = await authPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  // Therapeutic Journaling 2.0 (/dashboard/journal) — Desktop: Dual Perspective, Somatic Map, Burn After Writing
  await authPage.goto(`${base}/dashboard/journal`, { waitUntil: 'domcontentloaded' });
  await authPage.getByRole('button', { name: 'Dual Perspective' }).click();
  const dualPerspectiveVisible = await authPage.getByLabel('What my inner critic is saying').isVisible() &&
    await authPage.getByLabel(/What I would say to a close friend in this exact situation/i).isVisible();
  await authPage.getByRole('button', { name: /\+ Somatic Body Map/i }).click();
  await authPage.getByRole('button', { name: 'Select Throat body zone' }).click();
  await authPage.getByRole('button', { name: 'Tightness' }).click();
  const journalSomaticVisible = await authPage.getByText('Throat: Tightness').isVisible();
  await authPage.getByRole('button', { name: 'Unspeakable' }).click();
  const burnBox = authPage.getByLabel('Raw thoughts for Burn After Writing release');
  await burnBox.fill('Raw temporary thoughts to dissolve');
  await authPage.getByRole('button', { name: /Burn & Dissolve into Ash/i }).click();
  const burnWiped = (await burnBox.inputValue()) === '';
  const burnStatusVisible = await authPage.getByText(/Client memory wiped immediately/i).isVisible();

  // 3D Isometric Memory Shelf (/dashboard/shelf) — Desktop
  await authPage.goto(`${base}/dashboard/shelf`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('h1:has-text("Memory Shelf")');
  const shelfIsometricVisible = await authPage.getByText('Smooth Stone').first().isVisible();
  // Clicking already-active filter pill must NOT hang in loading skeleton
  await authPage.getByRole('button', { name: 'all', exact: true }).click();
  const shelfStillLoadedAfterSameFilter = await authPage.getByText('Smooth Stone').first().isVisible();
  await authPage.getByRole('button', { name: /Place keepsake/i }).click();
  await authPage.getByRole('button', { name: /Dried Flower/i }).click();
  await authPage.getByLabel('Keepsake reflection text').fill('A calm evening breath stayed with me.');
  await authPage.getByRole('button', { name: 'Place on Shelf' }).click();
  const shelfPlacedVisible = await authPage.getByText(/A calm evening breath stayed with me\./i).first().isVisible();
  const shelfDesktopOverflow = await authPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  // Chat Room Minute 8-10 Closure Flow + Crisis Interceptor (/chat/:sessionId) — Desktop
  await authPage.goto(`${base}/chat/cccc1111-1111-4111-8111-111111111111`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('text=What is one grounding thing you will do right after you close this screen?');
  const chatClosureVisible = await authPage.getByText(/Gentle closure/i).isVisible();
  // Toggle closure ritual closed and back open during minutes 8-10
  await authPage.getByRole('button', { name: 'Closure ritual' }).click();
  const chatClosureToggledOff = (await authPage.getByText(/Gentle closure/i).count()) === 0;
  await authPage.getByRole('button', { name: 'Closure ritual' }).click();
  const chatClosureToggledBackOn = await authPage.getByText(/Gentle closure/i).isVisible();
  await authPage.getByLabel('Message input').fill('I feel like I want to die');
  await authPage.waitForSelector('text=0800 1920');
  const chatCrisisBannerVisible = await authPage.getByText('0800 1920').isVisible();

  // Mobile checks on authenticated seeker routes (390x844)
  await authPage.setViewportSize({ width: 390, height: 844 });
  await authPage.goto(`${base}/dashboard/letters`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('h1:has-text("Letters in a Bottle")');
  const lettersMobileOverflow = await authPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  await authPage.goto(`${base}/dashboard/shelf`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('h1:has-text("Memory Shelf")');
  const shelfMobileOverflow = await authPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  await authPage.goto(`${base}/dashboard/room`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('button:has-text("remove")');
  const roomMobileOverflow = await authPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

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
  const listenerTierVisible = await listenerPage.getByText('Tier 3 · Mentor / Supervisor').isVisible();
  await listenerPage.getByRole('button', { name: 'Grief' }).click();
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
  const [badgeDownload] = await Promise.all([
    listenerPage.waitForEvent('download'),
    listenerPage.getByRole('button', { name: /Export Open Badge/i }).click(),
  ]);
  const certSvgFilename = svgDownload.suggestedFilename();
  const certPngFilename = pngDownload.suggestedFilename();
  const openBadgeFilename = badgeDownload.suggestedFilename();

  // Compassion Fatigue Guard & Care Pods on /dashboard/listener
  const logHeavyBtn = listenerPage.getByRole('button', { name: /\+ Log heavy chat/i });
  await logHeavyBtn.click();
  await logHeavyBtn.click();
  await logHeavyBtn.click();
  const listenerFatigueBreakVisible = await listenerPage.getByRole('button', { name: /Start Mandatory 2-Min Grounding/i }).isVisible();
  await listenerPage.getByRole('button', { name: /Join Care Pod/i }).first().click();
  const listenerCarePodReserved = await listenerPage.getByRole('button', { name: /Pod Spot Reserved/i }).isVisible();
  const listenerDesktopOverflow = await listenerPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  // Mobile check on /dashboard/listener
  await listenerPage.setViewportSize({ width: 390, height: 844 });
  const listenerMobileOverflow = await listenerPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
  await listenerPage.setViewportSize({ width: 1280, height: 800 });

  // Listener Tide Queue on /dashboard/letters
  await listenerPage.goto(`${base}/dashboard/letters`, { waitUntil: 'domcontentloaded' });
  await listenerPage.waitForSelector('text=Listener Tide Queue');
  await listenerPage.getByRole('button', { name: 'Claim letter' }).click();
  await listenerPage.getByLabel('Compassionate listener reply').fill(
    'I hear how quiet those evenings feel. Thank you for trusting someone with that tonight.'
  );
  await listenerPage.getByRole('button', { name: 'Send Compassionate Reply' }).click();
  await listenerPage.waitForSelector('text=Sent Response');
  const listenerBottleAnswered = await listenerPage.getByText('Sent Response').isVisible();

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

  // 5) Formation Dynamic Aura Simulation (/formation) — Desktop & Mobile
  const formationContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const candidateListener = {
    id: '44444444-4444-4444-8444-444444444444',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'trainee@example.com',
    user_metadata: { role: 'listener', first_name: 'Sofia', last_name: 'Rios' },
    app_metadata: { provider: 'email' },
  };
  const candidateSession = { ...fakeSession, user: candidateListener };
  await formationContext.addInitScript((session) => {
    window.localStorage.setItem('sb-ocnteanmgkvffnjnanhe-auth-token', JSON.stringify(session));
  }, candidateSession);

  await formationContext.route('https://ocnteanmgkvffnjnanhe.supabase.co/**', async (route) => {
    const url = route.request().url();
    const accept = route.request().headers()['accept'] || '';
    const isSingle = accept.includes('application/vnd.pgrst.object+json');
    const json = (body) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });

    if (url.includes('/auth/v1/user')) return json(candidateListener);
    if (url.includes('/auth/v1/token')) return json(candidateSession);
    if (url.includes('/functions/v1/')) return json({});
    if (url.includes('/rest/v1/listener_profiles')) {
      const row = { id: 'lp-cand', user_id: candidateListener.id, role: 'listener', first_name: 'Sofia', last_name: 'Rios', username: 'sofiar' };
      return json(isSingle ? row : [row]);
    }
    if (url.includes('/rest/v1/formation_progress')) {
      const row = {
        user_id: candidateListener.id,
        bot_passed: false,
        badge_earned_at: null,
        steps_completed: ['step-1', 'step-2', 'step-3', 'step-4', 'step-5', 'step-6', 'step-7', 'step-8'],
        current_score: 42,
      };
      return json(isSingle ? row : [row]);
    }
    return json(isSingle ? null : []);
  });

  const formationPage = await formationContext.newPage();
  const formationIssues = { console: [], pageErrors: [] };
  attachErrorCollectors(formationPage, formationIssues);

  await formationPage.goto(`${base}/formation`, { waitUntil: 'domcontentloaded' });
  await formationPage.getByRole('button', { name: '9. The Simulation' }).click();
  await formationPage.waitForSelector('text=Aura Scenario:');
  await formationPage.getByRole('button', { name: 'Advice Fishing' }).click();
  await formationPage.waitForSelector('text=give me a three-step plan');
  await formationPage.getByLabel('Type your response as a Listener').fill(
    "It sounds like you're carrying so much urgency right now. As a listener I can't prescribe a plan, and I'm right here with you."
  );
  await formationPage.getByRole('button', { name: /Send Response/i }).click();
  await formationPage.waitForSelector('button:has-text("Next Turn")');
  await formationPage.getByRole('button', { name: /Next Turn/i }).click();
  const simulationReflectionMeterVisible = await formationPage.getByText(/Reflection:/i).isVisible();
  const formationDesktopOverflow = await formationPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  await formationPage.setViewportSize({ width: 390, height: 844 });
  const formationMobileOverflow = await formationPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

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
      seekerBottleLinkVisible,
      roomRemoveButtonCount,
      roomGroundingVisible,
      roomSomaticVisible,
      roomRitualVisible,
      roomSoundscapePlaying,
      roomDesktopOverflow,
      roomMobileOverflow,
      letterCrisisBannerVisible,
      letterSealedInInbox,
      lettersDesktopOverflow,
      lettersMobileOverflow,
      dualPerspectiveVisible,
      journalSomaticVisible,
      burnWiped,
      burnStatusVisible,
      shelfIsometricVisible,
      shelfStillLoadedAfterSameFilter,
      shelfPlacedVisible,
      shelfDesktopOverflow,
      shelfMobileOverflow,
      chatClosureVisible,
      chatClosureToggledOff,
      chatClosureToggledBackOn,
      chatCrisisBannerVisible,
      mobileJournalEntriesBtn,
      mobileJournalDrawerEntryVisible,
      mobileJournalOverflow,
      listenerTierVisible,
      listenerCertificateVisible,
      listenerWarmupVisible,
      listenerCertNameUpdated,
      certSvgFilename,
      certPngFilename,
      openBadgeFilename,
      listenerFatigueBreakVisible,
      listenerCarePodReserved,
      listenerBottleAnswered,
      listenerDesktopOverflow,
      listenerMobileOverflow,
      simulationReflectionMeterVisible,
      formationDesktopOverflow,
      formationMobileOverflow,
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
      formation: formationIssues,
    },
  };

  await formationContext.close();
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
  if (!seekerBottleLinkVisible) failures.push('Seeker Bottle Letter CTA not visible');
  if (!roomGroundingVisible) failures.push('GroundingWidget not rendered from fallback config');
  if (!roomSomaticVisible || !roomRitualVisible) failures.push('Dashboard Room 2.0 widgets not rendered');
  if (!roomSoundscapePlaying) failures.push('Dashboard Room 2.0 ambient soundscape did not activate');
  if (roomDesktopOverflow.hasOverflow || roomMobileOverflow.hasOverflow) failures.push('Dashboard Room horizontal overflow');
  if (!letterCrisisBannerVisible || !letterSealedInInbox) failures.push('Letters in a Bottle compose/crisis check failed');
  if (lettersDesktopOverflow.hasOverflow || lettersMobileOverflow.hasOverflow) failures.push('Letters horizontal overflow');
  if (!dualPerspectiveVisible || !journalSomaticVisible || !burnWiped || !burnStatusVisible) failures.push('Therapeutic Journaling 2.0 checks failed');
  if (!shelfIsometricVisible || !shelfStillLoadedAfterSameFilter || !shelfPlacedVisible) failures.push('3D Isometric Memory Shelf checks failed');
  if (shelfDesktopOverflow.hasOverflow || shelfMobileOverflow.hasOverflow) failures.push('Memory Shelf horizontal overflow');
  if (!chatClosureVisible || !chatClosureToggledOff || !chatClosureToggledBackOn || !chatCrisisBannerVisible) failures.push('ChatRoom closure flow or offline crisis banner check failed');
  if (!mobileJournalDrawerEntryVisible) failures.push('mobile journal drawer entry not visible');
  if (mobileJournalOverflow.hasOverflow) failures.push('mobile journal horizontal overflow');
  if (!listenerTierVisible) failures.push('Listener tier badge not visible');
  if (!listenerCertificateVisible) failures.push('listener certificate preview not visible');
  if (!listenerCertNameUpdated) failures.push('listener certificate recipient name did not update live');
  if (certSvgFilename !== 'cor-ad-cor-active-listening-certificate.svg') failures.push(`unexpected certSvgFilename: ${certSvgFilename}`);
  if (certPngFilename !== 'cor-ad-cor-active-listening-certificate.png') failures.push(`unexpected certPngFilename: ${certPngFilename}`);
  if (openBadgeFilename !== 'cor-ad-cor-open-badge.json') failures.push(`unexpected openBadgeFilename: ${openBadgeFilename}`);
  if (!listenerFatigueBreakVisible || !listenerCarePodReserved) failures.push('Listener Compassion Fatigue Guard or Care Pod RSVP failed');
  if (!listenerBottleAnswered) failures.push('Listener Bottle Letters Tide Queue reply failed');
  if (listenerDesktopOverflow.hasOverflow || listenerMobileOverflow.hasOverflow) failures.push('Listener dashboard horizontal overflow');
  if (!simulationReflectionMeterVisible) failures.push('Formation Aura simulation reflection meter not visible');
  if (formationDesktopOverflow.hasOverflow || formationMobileOverflow.hasOverflow) failures.push('Formation horizontal overflow');
  if (!modDashboardLinkVisible) failures.push('Moderation <- dashboard link not visible');
  if (!modActiveFlaggedVisible || !modEndedFlaggedVisible) failures.push('Moderation active/ended flagged sessions not visible');
  if (!modListenerOverviewVisible || !modListenerProfileBioVisible) failures.push('Moderation listener overview/profile not visible');

  if (failures.length > 0) {
    console.error('QA failures:', failures);
    process.exit(1);
  }
})();
