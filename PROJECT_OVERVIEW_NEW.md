# Cor Ad Cor - Comprehensive Project Overview

**Project Name:** Cor Ad Cor (Heart to Heart)  
**Repository:** ignacioramooos/cor-ad-cor-v2  
**Version:** 0.0.0 | **Status:** Active Development  
**Deployment:** Supabase (Cloud) | **Platform:** React/TypeScript SPA  
**Launch Status:** Pre-release (Formation & beta listener testing)

---

## 📋 Table of Contents
1. [Project Purpose & Mission](#project-purpose--mission)
2. [Why Cor Ad Cor Exists](#why-cor-ad-cor-exists)
3. [Architecture Overview](#architecture-overview)
4. [Complete Feature Set](#complete-feature-set)
5. [Project Structure](#project-structure)
6. [Database Schema](#database-schema)
7. [Key Routes](#key-routes)
8. [Development Setup](#development-setup)
9. [Testing & Quality](#testing--quality)
10. [Deployment & DevOps](#deployment--devops)

---

## 🎯 Project Purpose & Mission

**Cor Ad Cor** is a **peer-to-peer mental health and emotional wellness platform** designed as a safe, anonymous space where people can:

### Core User Capabilities
- **Write & Process:** 6 distinct journaling modes (Free, Guided, Bullet, Prompted, One-Sentence, Unspeakable) suited to different cognitive/emotional states
- **Connect Humanly:** Real-time 10-minute chat sessions with trained peer listeners (not AI)
- **Practice Safely:** AI companion "Aura" for practicing vulnerable conversations before talking to humans
- **Visualize Patterns:** Analytics page showing mood trends, emotional weather, and journaling impact over time
- **Curate Wisdom:** Personal "Memory Shelf" to save lessons, truths, and things that helped
- **Ground Yourself:** Breathing exercises and grounding techniques via Breathe Mode
- **Customize Space:** Drag-and-drop dashboard widgets for daily mood tracking, affirmations, counters, gratitude practice
- **Reflect Continuously:** Real-time coaching via Echo Advisor during peer conversations

### Dual-Role Model
- **Seekers:** People seeking peer support (journaling, chat, listening to others)
- **Listeners:** Trained peer volunteers providing 1-on-1 support (must complete 9-step Formation program)
- **Hybrid:** Many users fulfill both roles simultaneously

**Tagline:** *"A space to write what you carry. Anonymous. Free. Human."*

**Mission Statement:** Democratize mental health support through **trained peer listening**, **accessible journaling**, and **technology that meets people where they are**—emotionally, linguistically, and geographically.

---

## ⚡ Why Cor Ad Cor Exists

Cor Ad Cor addresses critical, **unmet needs** in mental health support:

### 1. **Accessibility Crisis**
- Professional therapy is expensive, scarce, or inaccessible in most regions
- **Solution:** Cor Ad Cor provides **free, anonymous, 24/7 peer support** across language barriers
- Impact: Removes financial and geographic barriers to emotional support

### 2. **AI Cannot Replace Human Connection**
- Therapy bots lack therapeutic power of genuine empathy and human presence
- **Solution:** All listeners are **real, trained people**, not algorithms
- Impact: Provides therapeutic connection that algorithms fundamentally cannot

### 3. **Writing as Therapy**
- Externalizing thoughts via writing creates psychological distance for reflection and processing
- Different people need different structures (free vs. guided vs. timed)
- **Solution:** 6 purpose-built journaling modes optimized for different cognitive/emotional needs
- Impact: Meets users where they are cognitively; removes format anxiety

### 4. **Listener Shortage**
- World lacks trained peer listeners and active listeners in general
- **Solution:** Cor Ad Cor's 9-step Formation program trains and certifies listeners at scale
- Impact: **Builds listener capacity** while ensuring quality through assessment + simulation

### 5. **Safety in Crisis**
- Mental health platforms must prioritize user safety above all else
- **Solution:** Automatic multi-language crisis detection + immediate resource overlays (hotlines, emergency contacts, crisis info)
- Impact: **Real-time protection** for users in danger; escalation to human help

### 6. **Lack of Self-Knowledge**
- Most people don't recognize their emotional patterns or what helps them
- **Solution:** Patterns page with mood trends, emotional weather visualization, journaling impact metrics
- Impact: **Self-awareness enables change**; users see what they're carrying and how they're healing

### 7. **Scale Sustainability**
- Traditional therapy doesn't scale to global need
- **Solution:** Train peer listeners (economically sustainable) instead of requiring professionals
- Impact: **Sustainable scaling** that's culturally appropriate and community-driven

### 8. **Language Barriers**
- Mental health shouldn't have borders
- **Solution:** 7 full UI languages (EN, ES, PT, FR, DE, ZH, AR) + 9 partial languages + multi-language crisis resources
- Impact: **Global accessibility** without language exclusion

---

## 🏗️ Architecture Overview

### Tech Stack (Complete)

**Frontend: React 18 SPA**
- **Framework:** React 18.3.1 + TypeScript 5.8 (strict mode)
- **Build:** Vite 5.4 (fast dev server, optimized prod builds)
- **Styling:** Tailwind CSS 3.4.17 + custom theme + animations
- **UI Components:** shadcn/ui (Radix UI + Headless UI patterns) - 50+ reusable elements
- **Icons:** Lucide React 0.462
- **Routing:** React Router v6.30 with protected routes
- **State & Data:** TanStack React Query 5.62 (caching, sync, background fetching)
- **Forms:** React Hook Form 7.61 + Zod 3.25 (validation)
- **Theme:** next-themes 0.3 (dark/light mode with persistence)
- **Internationalization:** i18next 25.10.9 + react-i18next 16.6
- **Charts:** Recharts 2.15 (Patterns page analytics)
- **Notifications:** Sonner 1.7 (toast notifications)
- **Carousel:** Embla Carousel React 8.6
- **Dashboard:** React Grid Layout 2.2 (drag-drop widgets) + React Resizable Panels 2.1
- **Drawers:** Vaul 0.9
- **Bot Protection:** hCaptcha 2.0
- **Input:** Input OTP 1.4 (for future 2FA)

**Backend: Supabase (PostgreSQL + Auth)**
- **Database:** PostgreSQL 14.4 (via Supabase)
- **Auth:** Supabase Auth (JWT-based, email/password + OAuth)
- **Real-time:** Supabase Realtime (PostgreSQL_CHANGES subscriptions)
- **Edge Functions:** Supabase Edge Functions (Deno runtime for serverless functions)
- **Storage:** Supabase Storage (file uploads - future)

**Development & Testing**
- **Package Manager:** Bun (with npm/pnpm fallback)
- **Unit Tests:** Vitest 3.2 (TypeScript-first, fast)
- **E2E Tests:** Playwright 1.57
- **Linting:** ESLint 9.32 + TypeScript ESLint 8.38
- **Dev Tools:** Lovable Tagger (component tracking)

**Infrastructure**
- **Hosting:** Supabase (cloud database + edge functions)
- **Git:** GitHub (ignacioramooos/cor-ad-cor-v2)
- **Runtime:** Node.js / Bun (local dev)

### Architecture Philosophy

| Principle | Implementation | Benefit |
|-----------|-----------------|---------|
| **Component-Driven** | 50+ reusable UI components via shadcn/ui + custom Echo components | Consistency, maintainability, rapid feature development |
| **Type-Safe** | Full TypeScript strict mode, Zod validation | Catch errors at compile time, self-documenting code |
| **Real-time First** | Supabase subscriptions throughout (messages, queue updates, widget state) | Instant sync across clients, conversational feel |
| **Accessible** | Radix UI primitives, keyboard navigation, WCAG compliance focus | Inclusive to all users, legal compliance |
| **Internationalized** | i18n framework with 7 full + 9 partial languages | Global launch ready, no language barriers |
| **Modular** | Clear separation: pages → components → hooks → lib → utils | Easy to navigate, understand, and extend |
| **Tested** | Vitest + Playwright, test examples in place | Confidence in changes, regression prevention |

---

## 📁 Project Structure

```
cor-ad-cor-v2/
├── src/
│   ├── pages/                          # Page components (one per route)
│   │   ├── Index.tsx                  # Landing page (unauthenticated)
│   │   ├── About.tsx                  # About project
│   │   ├── Why.tsx                    # Why Cor Ad Cor exists (extended mission)
│   │   ├── Login.tsx                  # Email/password authentication
│   │   ├── ResetPassword.tsx          # Password recovery flow
│   │   ├── AuthCallback.tsx           # OAuth (Google) callback handler
│   │   ├── Signup.tsx                 # Seeker/Listener role selection
│   │   ├── SeekerSignup.tsx           # Seeker registration (5-step flow)
│   │   ├── ListenerSignup.tsx         # Listener registration (5-step flow + commitment)
│   │   ├── Onboarding.tsx             # Post-signup welcome/setup
│   │   ├── Dashboard.tsx              # Legacy - redirects based on role
│   │   ├── SeekerDashboard.tsx        # Seeker home hub
│   │   ├── ListenerDashboard.tsx      # Listener home hub
│   │   ├── DashboardRoom.tsx          # Customizable widget dashboard (all users)
│   │   ├── ChatNew.tsx                # Start new chat session (seeker)
│   │   ├── ChatRoom.tsx               # Active 1-on-1 chat (10-min timer, real-time)
│   │   ├── ListenQueue.tsx            # Listener queue view (waiting seekers)
│   │   ├── Journal.tsx                # Journaling interface (6 modes)
│   │   ├── MemoryShelf.tsx            # Saved journal entries & wisdom curation
│   │   ├── Patterns.tsx               # Emotional analytics (mood trends, weather, impact)
│   │   ├── Breathe.tsx                # Breathing exercise & grounding
│   │   ├── Formation.tsx              # Listener training course (9 steps + simulation)
│   │   ├── AuraChat.tsx               # AI practice listener (30 min max, 40 exchanges)
│   │   ├── Settings.tsx               # User settings (theme, language, account)
│   │   ├── Moderation.tsx             # Admin moderation dashboard (listeners)
│   │   ├── NotFound.tsx               # 404 page
│   │
│   ├── components/
│   │   ├── ui/                        # shadcn/ui + Radix UI (50+ components)
│   │   │   ├── button.tsx, input.tsx, dialog.tsx, card.tsx, etc.
│   │   │
│   │   ├── echo/                      # Cor Ad Cor domain-specific components
│   │   │   ├── signup/
│   │   │   │   ├── WelcomeScreen.tsx
│   │   │   │   ├── Step1BasicInfo.tsx      (age, location, language, mood)
│   │   │   │   ├── Step2Profile.tsx        (avatar, bio, pronouns)
│   │   │   │   ├── Step3Topics.tsx         (46+ topics selection)
│   │   │   │   ├── Step4Languages.tsx      (16+ languages)
│   │   │   │   ├── Step5Verification.tsx   (email + hCaptcha)
│   │   │   │   └── avatars.tsx             (avatar data + emoji)
│   │   │   │
│   │   │   ├── chat/
│   │   │   │   ├── ChatMessages.tsx        (message list with real-time)
│   │   │   │   ├── ChatInput.tsx           (message composition)
│   │   │   │   ├── ChatHeader.tsx          (session metadata + participant names)
│   │   │   │   ├── ChatTimer.tsx           (10-min countdown + progress)
│   │   │   │   ├── CrisisBanner.tsx        (crisis keyword alert + resources)
│   │   │   │   ├── CrisisInfoOverlay.tsx   (detailed crisis help info)
│   │   │   │   ├── EchoAdvisor.tsx         (listener coaching hints)
│   │   │   │   ├── SharedJournalCard.tsx   (seeker's journal entry shared)
│   │   │   │   └── SessionEndScreen.tsx    (reflection + rating + next steps)
│   │   │   │
│   │   │   ├── journal/
│   │   │   │   ├── journalData.ts          (MOOD_OPTIONS, EMOTION_TAGS, DAILY_PROMPTS)
│   │   │   │   ├── ModeSelector.tsx        (choose journal mode)
│   │   │   │   ├── MoodCheckin.tsx         (before/after mood selection)
│   │   │   │   ├── JournalSidebar.tsx      (past 100 entries with search)
│   │   │   │   ├── ShareModal.tsx          (share to shelf/listener/public)
│   │   │   │   ├── ShelfModal.tsx          (save to memory shelf)
│   │   │   │   └── modes/
│   │   │   │       ├── FreeEditor.tsx      (unlimited unstructured)
│   │   │   │       ├── BulletEditor.tsx    (bulleted list format)
│   │   │   │       ├── GuidedEditor.tsx    (structured questions)
│   │   │   │       ├── PromptedEditor.tsx  (daily rotating prompt)
│   │   │   │       ├── OneSentenceEditor.tsx (exactly 1 sentence)
│   │   │   │       └── UnspeakableEditor.tsx (5-min timed freewrite)
│   │   │   │
│   │   │   ├── room/
│   │   │   │   ├── RoomEmptyState.tsx
│   │   │   │   ├── RoomWidget.tsx          (individual widget wrapper)
│   │   │   │   ├── WidgetPalette.tsx       (widget selection/add menu)
│   │   │   │   └── widgets/                (9 widget types)
│   │   │   │       ├── TodayIAmWidget.tsx
│   │   │   │       ├── MoodReflectionWidget.tsx
│   │   │   │       ├── EmotionalWeatherWidget.tsx
│   │   │   │       ├── QuickJournalWidget.tsx
│   │   │   │       ├── StickyNoteWidget.tsx
│   │   │   │       ├── MemoryShelfWidget.tsx
│   │   │   │       ├── CounterWidget.tsx
│   │   │   │       ├── OneThingHelpedWidget.tsx
│   │   │   │       ├── QuoteWidget.tsx
│   │   │   │       └── BreatheWidget.tsx
│   │   │   │
│   │   │   ├── formation/
│   │   │   │   ├── StepContent.tsx         (9 steps + quizzes + scoring)
│   │   │   │   ├── Simulation.tsx          (AI practice chat + real-time eval)
│   │   │   │   └── FormationResult.tsx     (final score + certification)
│   │   │   │
│   │   │   ├── breathe/
│   │   │   │   └── BreatheCircle.tsx       (animated breathing guide)
│   │   │   │
│   │   │   ├── AuthShell.tsx               (layout for auth pages)
│   │   │   ├── PageShell.tsx               (layout for protected pages)
│   │   │   ├── ProtectedRoute.tsx          (role-based access guard)
│   │   │   ├── RoleRedirect.tsx            (redirect based on role)
│   │   │   ├── EchoButton.tsx              (branded button)
│   │   │   ├── EchoInput.tsx               (branded input)
│   │   │   ├── EchoBadge.tsx               (labeled badge)
│   │   │   ├── EchoLogo.tsx                (logo + branding)
│   │   │   ├── GoogleSignInButton.tsx      (OAuth button)
│   │   │   └── SharedFeatureNav.tsx        (common navigation header)
│   │
│   ├── hooks/
│   │   ├── use-theme-init.ts               (theme initialization + persistence)
│   │   ├── use-realtime-chat.ts            (Supabase message subscription)
│   │   ├── use-toast.ts                    (toast notification system)
│   │   └── use-mobile.tsx                  (mobile viewport detection)
│   │
│   ├── lib/
│   │   ├── ai-client.ts                    (Aura Chat + Formation bot API)
│   │   ├── simulation-client.ts            (Formation practice simulation)
│   │   ├── crisis-detector.ts              (multi-language crisis keywords)
│   │   ├── moderate.ts                     (content moderation)
│   │   ├── resolve-role.ts                 (determine user role from auth)
│   │   ├── profiles.ts                     (user profile utilities)
│   │   ├── i18n.ts                         (i18next config)
│   │   └── utils.ts                        (general utilities + cn() helper)
│   │
│   ├── integrations/
│   │   ├── supabase/
│   │   │   ├── client.ts                   (Supabase client + config)
│   │   │   └── types.ts                    (auto-generated DB types)
│   │   └── lovable/                        (Lovable Cloud integration)
│   │
│   ├── types/
│   │   └── echo.ts                         (core TypeScript interfaces)
│   │
│   ├── data/
│   │   ├── topics.ts                       (46+ topic categories)
│   │   └── countries.ts                    (country list)
│   │
│   ├── locales/                            # i18n translation JSON
│   │   ├── en.json
│   │   ├── de.json
│   │   ├── ar.json
│   │   ├── fr.json
│   │   ├── es.json
│   │   ├── pt.json
│   │   └── zh.json
│   │
│   ├── test/
│   │   ├── setup.ts                        (Vitest setup)
│   │   └── example.test.ts                 (test example)
│   │
│   ├── App.tsx                             (main app + route definitions)
│   ├── main.tsx                            (React entry point)
│   └── index.css                           (global styles + Tailwind)
│
├── supabase/
│   ├── functions/
│   │   ├── formation-chat/                 (Formation bot + scoring)
│   │   ├── moderation/                     (content moderation API)
│   │   ├── crisis-detection/               (crisis handling)
│   │   └── ai-chat/                        (Aura Chat integration)
│   └── migrations/                         (DB schema migrations)
│
├── public/                                  (static assets)
├── .github/workflows/                       (CI/CD)
├── Configuration Files
│   ├── index.html                          (HTML entry)
│   ├── App.tsx                             (route config)
│   ├── vite.config.ts                      (build config)
│   ├── tsconfig.json                       (TypeScript)
│   ├── tailwind.config.ts                  (Tailwind theme)
│   ├── vitest.config.ts                    (unit test runner)
│   ├── playwright.config.ts                (E2E test runner)
│   ├── eslint.config.js                    (linting)
│   ├── components.json                     (shadcn/ui registry)
│   ├── package.json                        (dependencies + scripts)
│   ├── .env                                (environment variables)
│   ├── .gitignore
│   └── .lovable
│
└── Documentation
    ├── README.md
    ├── PROJECT_OVERVIEW.md                 (this file)
    └── CONTRIBUTING.md

```

---

## 🔑 Complete Feature Set

### 1. **User Authentication & Roles**

**Why it exists:** Platform security, role-specific access, user identity management.

#### Authentication Methods
- **Email/Password:** Traditional auth via Supabase Auth (JWT)
- **Google OAuth:** Social login via Supabase + Google
- **JWT Tokens:** Secure, stateless session management
- **Password Reset:** Self-service via email link
- **Email Verification:** Prevents spam and ensures valid contact

#### Role-Based Access Control (RBAC)
| Role | Access |
|------|--------|
| **Public** | Landing, About, Why, Login, Signup |
| **Seeker** | Dashboard, Journal (6 modes), Memory Shelf, Patterns, ChatNew, Aura, Breathe, DashboardRoom |
| **Listener** | ListenQueue, Formation, Moderation, DashboardRoom |
| **Shared** | ChatRoom, Settings, AuthCallback |

#### Bot Protection
- **hCaptcha:** Integrated on signup forms
- **Why:** Prevents automated spam/abuse while maintaining accessibility

---

### 2. **User Signup & Onboarding**

**Why it exists:** Establish user context, preferences, and commitment level before platform access.

#### Seeker Signup (5-Step Flow)
1. **Basic Info:** Age range, location, preferred language, initial mood
   - Establishes context for matching and personalization
2. **Profile:** Avatar (emoji), bio (50 chars), pronouns
   - Humanizes while maintaining anonymity
3. **Topics:** Multi-select from 46 topics
   - Matcher algorithm uses for listening assignment
4. **Languages:** Multi-select from 16 languages
   - Ensures seeker-listener language match
5. **Verification:** Email verification + hCaptcha
   - Security + bot prevention

#### Listener Signup (5-Step Flow + Additional)
- Same 5 steps as Seeker, plus:
- **Commitment Acknowledgment:** Agree to Formation, crisis protocols, confidentiality
- **Formation Program:** Immediate enrollment after signup (not required but encouraged)
- **Certification Tracking:** Progress on 9-step Formation tracked

#### OAuth & Social Login
- **Google Sign-In:** Reduces friction for new users
- **Email Verification:** Follows same security protocols

---

### 3. **Journaling System** (6 Modes - Seeker Feature)

**Why it exists:** Writing is therapeutic. Different minds need different structures to express themselves safely.

#### Six Journaling Modes

| Mode | Structure | Best For | Why |
|------|-----------|----------|-----|
| **Free** | Unlimited prose | Stream-of-consciousness | No constraint anxiety; raw processing |
| **Bullet** | List format | Fragment thinkers | Quick thoughts, symptom logging, overwhelmed minds |
| **Guided** | Structured questions | Lost/stuck seekers | Methodical movement through experience |
| **Prompted** | Daily rotating prompt | Decision fatigue | Targeted reflection; 30 unique prompts (daily rotation) |
| **One Sentence** | Exactly 1 sentence | Overwhelmed seekers | Micro-expression; essence capture |
| **Unspeakable** | 5-min timed freewrite | "Forbidden" thoughts | Accesses shame/rage/desires; auto-deleted after viewing |

#### Journal Features
- **Mood Check-in (Before/After):** Captures journaling therapeutic impact
  - Options: calm, happy, anxious, sad, angry, confused, numb, hopeful, tired, grateful, overwhelmed, okay
  - Used for: Patterns page analytics, trend detection

- **Emotion Tags:** Semantic tagging for pattern recognition
  - Options: confused, numb, heavy, scared, angry, lost, relieved, empty, okay
  - Used for: Memory shelf labeling, searchability

- **Auto-Save & Draft Recovery:** Never lose work to crashes/connectivity issues

- **Post-Save Actions:**
  - Save to Memory Shelf (curate for later)
  - Attach to Chat Session (share with listener in upcoming conversation)
  - Share Publicly (with privacy controls - future feature)

- **Sidebar History:** Past 100 entries
  - Read-only viewing of past entries
  - Search by emotion tags or date
  - Allows seekers to see their own growth over time

#### 30 Daily Prompts (Rotating)
"What made today hard?" → "What would healing look like today?" (full list in journalData.ts)

---

### 4. **Real-Time Chat Sessions with Listeners** (Core Feature)

**Why it exists:** Direct human connection is the primary therapeutic mechanism.

#### Session Lifecycle

1. **Session Creation (Seeker):**
   - Select topics (what they need help with)
   - Select language preference
   - Write opening message (visible to listener as "topic snippet")
   - System creates waiting session slot

2. **Queue Management (Listener):**
   - See queue of waiting seekers with topic snippets
   - See language preference and wait time
   - Accept specific seeker
   - Connection established, timer starts

3. **Active Chat (10 Minutes):**
   - **Real-time Messaging:** Supabase Realtime subscriptions
   - **Timer:** Auto-counts down, visual progress
   - **Message Moderation:** Content checked via edge function
   - **Crisis Detection:** Real-time keyword detection both directions
   - **Focus Mode:** Hide non-essential UI for privacy

4. **Session End:**
   - Timer auto-ends at 10 minutes
   - SessionEndScreen with reflection prompt
   - Seeker leaves rating (1-5 stars) for listener
   - Optional follow-up action (journal, continue with Aura, etc.)

#### Chat Features

| Feature | Purpose |
|---------|---------|
| **Crisis Banner** | Resources (hotlines, text lines) when keywords detected |
| **Crisis Info Overlay** | Detailed resource info + how to use |
| **Shared Journal Card** | If seeker shared journal entry to session, displays in chat |
| **Echo Advisor Hints** | Real-time suggestions for listeners (reflective responses vs. advice) |
| **Session Ratings** | Seeker rates listener quality (1-5 stars) |
| **Session History** | Both roles see past sessions (date, duration, topic, rating) |

---

### 5. **Aura Chat: AI Practice Sessions** (Seeker Feature)

**Why it exists:** Some seekers are anxious about real listeners. AI practice lowers barriers to human connection.

#### Aura Features
- **Opening Line:** "Hi. I'm Aura, Cor Ad Cor's AI listener. I'm here for you right now. What's on your mind?"
- **30-Minute Session Max:** Enough for meaningful practice, prevents endless sessions
- **40 Exchange Max:** Prevents token spending + reinforces this is practice, not therapy replacement
- **1000 Character Input Limit:** Keeps exchanges focused
- **Crisis Detection:** Auto-offers connection to real listener if crisis keywords detected
- **Session Logging:** Stored for pattern analysis + AI training
- **Auto-Connect Prompt:** After 30 min or 40 exchanges: "Ready to talk to a real listener?"

---

### 6. **Memory Shelf: Personal Wisdom Curation** (Seeker Feature)

**Why it exists:** Healing isn't linear. Seekers need to revisit wisdom they've discovered.

#### Shelf Features
- **Four Categories:** Lessons | Truths | Things That Helped | All
- **Manual Entries:** Directly add insights from anywhere (therapy, books, conversations)
- **Auto-Save from Journal:** Post-journal "Save to Shelf" option
- **Custom Labels:** Beyond categories, users add personalized tags
- **Timestamp & Full View:** Know when saved, revisit original context
- **Share to Chat:** Reference shelf entry during peer session
- **Deletion & Management:** Active curation (shelf as living archive, not cemetery)

---

### 7. **Formation Program: Listener Training** (9 Steps + Simulation)

**Why it exists:** Peer support requires training. Untrained listeners can cause harm. Formation ensures quality.

#### Structure: 9 Steps + Final Simulation

| Step | Content | Assessment | Points |
|------|---------|-----------|--------|
| 1 | Active Listening Foundations | 3-question quiz (pass 2/3) | 10 |
| 2 | Recognizing Crisis Signals | Crisis scenario quiz | 10 |
| 3 | Emotional Granularity | Feeling identification | 10 |
| 4 | Asking Questions (Deepening) | Scenario-based questions | 10 |
| 5 | Empathy & Lived Experience | Good empathy identification | 10 |
| 6 | Lived Experience Boundaries | When to share vs. focus on seeker | 10 |
| 7 | Identifying Strengths | Strength-spotting in difficulty | 10 |
| 8 | Chat Protocol & Guidelines | Platform mechanics + policies | 10 |
| 9 | **Simulation** | AI-powered practice chat with scoring | 20 |

#### Simulation Scoring (Step 9)
- AI evaluates listener responses in real-time
- Criteria: active listening, no fixing, accurate reflection, crisis protocol recognition, presence
- **Pass Threshold:** 70/100
- **Max Points:** 100 total
- **Result:** "Listener Certified" badge with timestamp

#### Progress Tracking
- Each step marked "completed" when quiz passed
- Point aggregation toward final badge
- Can retake entire program
- Result screen shows score, badge status, encouragement to retry if unsuccessful

---

### 8. **Dashboard Room: Personal Widget Space** (All Users)

**Why it exists:** Generic dashboards don't reflect individuality. Customization creates ownership and safe space.

#### 9 Widget Types

| Widget | Purpose |
|--------|---------|
| **Today I Am** | "Today I am..." text → saves to journal |
| **Mood Reflection** | Dial/selector + emoji → timestamped mood logging |
| **Emotional Weather** | Stormy/Foggy/Cloudy/Warming/Clear → visual metaphor |
| **Quick Journal** | Mini freewrite → auto-saves to journal |
| **Sticky Note** | Persistent reminders/affirmations → customizable |
| **Memory Shelf** | Shows recent shelf entries + link to full shelf |
| **Counter** | Increment/decrement with label → track habits, sobriety, days of practice |
| **One Thing Helped** | "One thing that helped..." → gratitude practice |
| **Quote** | Inspirational quote (rotates daily) |

#### Layout System
- **Drag-and-Drop:** React Grid Layout integration
- **Resizable:** Min/max dimensions per widget
- **Preset Layouts:** Calm | Focused | Expressive
- **State Persistence:** Layout saved to database; returns customized on login

---

### 9. **Patterns Page: Emotional Analytics** (All Users)

**Why it exists:** Awareness of patterns enables change. Visualization makes patterns visible.

#### Four Pattern Views

| View | Data | Timeframe | Why |
|------|------|-----------|-----|
| **Mood Trend** | Line chart (angry 1 → happy 8) | 30 days | Identify upward/downward trajectories |
| **Emotional Weather** | Weather metaphor (stormy 1 → clear 6) | 90 days | Poetic, intuitive visualization |
| **Before/After Impact** | Mood change during journal session | Each entry | Measure journaling's therapeutic effect |
| **Things That Helped** | All "things that helped" entries | 90 days | Reinforce what builds resilience |

#### Insights Extracted
- Journals written (frequency)
- Days journaled in past 30/90 days
- Most common moods
- Trend direction (improving vs. declining)
- Average mood improvement per journal session

---

### 10. **Safety & Crisis Management System**

**Why it exists:** Mental health platforms must prioritize user safety above all else.

#### Crisis Detection
- **Multi-language Keywords:** English, Spanish, Portuguese, French, Arabic (and more)
  - Examples: "kill myself", "me quiero morir", "quero morrer", "me suicider"
- **Real-time Detection:** In chat, journal, and Aura Chat
- **Both Directions:** Seeker AND listener messages monitored
- **Custom Threshold:** Different sensitivity for private (journal) vs. public contexts

#### Crisis Responses
1. **Crisis Banner:** Immediate display of resources (hotlines, text lines, emergency contacts)
2. **Crisis Info Overlay:** Detailed resource information + how to use
3. **Automatic Escalation (Aura → Human):** If AI detects crisis, offer to connect to real listener
4. **Session Logging:** Crisis moments logged for safety review

#### Content Moderation
- **Edge Function Moderation:** Uses moderation API (OpenAI or custom)
- **Flags:** Harassment, hate speech, spam, violence apology
- **Context-Aware:** Different thresholds for seeker (private journal) vs. public contexts

#### Strike System
- **1st Strike:** Silent warning (logged internally)
- **2nd Strike:** Visible warning to user
- **3rd Strike:** User kicked from current session
- **Escalating Consequences:** Prevents abuse while allowing mistakes

#### Moderation Dashboard
- Admin access to flagged content (Listeners with moderation permission)
- Manual review and actions
- User account flags and history

---

### 11. **Topic Taxonomy**

**Why it exists:** Helps seekers and listeners find matches, structures platform capabilities.

#### 46 Supported Topics
Addiction, ADHD, Adoption/Foster Care, Alcoholism/Drug Abuse, Anxiety, Autism Spectrum, Bipolar Disorder, Borderline Personality Disorder, Breakups, Bullying, Cancer, Chronic Pain, Depression, Diabetes, Disabilities, Dissociative Disorders, Domestic Violence, Eating Disorders, Exercise Motivation, Family Issues, Financial Problems, Forgiveness, General Mental Health, Letting Go, Grief & Loss, LGBTQ+ Issues, Loneliness, Managing Emotions, Men's Issues, Motherhood, OCD, Panic Attacks, Parenting, Perinatal Mood Disorder, Personality Disorder, PTSD, Racial & Cultural Identity, Recovery, Relationship Issues, Schizophrenia, Self-Esteem, Self-Harm, Sexual Health, Sleep Quality, Social Anxiety, Spirituality, Student Life, Weight Management, Women's Issues, Work Stress

---

### 12. **Multi-Language Support**

**Why it exists:** Mental health doesn't have borders; neither should Cor Ad Cor.

#### Language Coverage

| Tier | Languages |
|------|-----------|
| **Full UI + Content** | English, Spanish, Portuguese, French, German, Chinese (Simplified), Arabic |
| **Partial Support** | Japanese, Hindi, Russian, Italian, Dutch, Korean, Turkish, Polish, Swedish |

#### Implementation
- **i18next Framework:** Dynamic language switching, translation files
- **Crisis Resources:** Multi-language hotlines + resource info
- **Formation Content:** Training available in key languages
- **User Selection:** Choose during signup, changeable in settings

---

### 13. **User Settings & Preferences**

**Why it exists:** Users need control over their experience.

#### Settings Options
- **Theme:** Dark/light mode toggle (persisted via next-themes)
- **Language:** UI language selection (16 languages)
- **Account:** Email, password change, account deletion
- **Privacy:** (Future) Control who can contact, visibility preferences
- **Notifications:** (Future) Email alerts, push notifications
- **Role-Specific:** Listeners can set topic specializations + availability

---

### 14. **Session & Rating System**

**Why it exists:** Feedback drives quality and accountability.

#### Session Tracking
- **Status Flow:** waiting → active → ended
- **Metadata:** Seeker ID, Listener ID, topics, language, creation time, duration, topic snippet
- **Duration:** Fixed 10 minutes (auto-enforced by timer)

#### Rating System
- **1-5 Star Ratings:** Seeker rates listener quality after session
- **Visible to Listeners:** Average rating on profile
- **Purpose:** Quality signal, accountability, reputation building

#### Session History
- Both roles see past sessions with metadata
- Topic, duration, rating, date
- Used for: Progress tracking, learning, accountability

---

### 15. **Real-Time Features** (Supabase Realtime)

**Why it exists:** Conversations require instant feedback; delay breaks connection.

#### Real-Time Subscriptions
- **Messages:** Instant delivery to both seeker and listener
- **Session Updates:** Status changes (waiting → active → ended) propagate immediately
- **Queue Updates:** Listeners see new waiting sessions appear in real-time
- **Widget Updates:** Dashboard widgets update when actions taken

#### Implementation
- Supabase `channel()` subscriptions
- PostgreSQL_CHANGES event type
- Payload includes all relevant data for UI updates

---

### 16. **Advanced Features**

#### Graceful Listener Exit
- Pre-written closing message: "I've valued our 10 minutes, but I need to step away to recharge now. You did great sharing today."
- Lets listeners exit with dignity; normalizes listener boundaries

#### Focus Mode
- Chat interface hides non-essential UI
- Dedicated text input, minimal distractions
- Reduces distraction during vulnerable conversation

#### Journal Entry Sharing
- Share journal to Memory Shelf during editing
- Attach journal to chat session (seeker shows listener their entry)
- Extends journal utility, provides listener context

#### Emotion Tags System
- Semantic tagging of journal entries (confused, numb, heavy, scared, angry, lost, relieved, empty, okay)
- Searchable via sidebar
- Helps identify patterns ("Every entry tagged 'scared' is about X")

#### Auto-Save & Draft Recovery
- Journal auto-saves as user types
- Recovery if browser crashes
- Never lose work due to technical failure

#### Breathe Mode
- Animated breathing guide (4-7-8 pattern, customizable)
- Grounding technique
- Quick accessible link from dashboard

---

## 🚀 Key Routes

| Route | Page | Component | Purpose |
|-------|------|-----------|---------|
| `/` | Index | Index.tsx | Landing page (unauthenticated) |
| `/about` | About | About.tsx | Project information |
| `/why` | Why | Why.tsx | Extended mission/values |
| `/signup` | Signup | Signup.tsx | Role selection → redirects |
| `/signup/seeker` | SeekerSignup | SeekerSignup.tsx | Seeker registration (5 steps) |
| `/signup/listener` | ListenerSignup | ListenerSignup.tsx | Listener registration |
| `/login` | Login | Login.tsx | Email/password authentication |
| `/reset-password` | ResetPassword | ResetPassword.tsx | Password recovery |
| `/auth/callback` | AuthCallback | AuthCallback.tsx | OAuth callback |
| `/onboarding` | Onboarding | Onboarding.tsx | Post-signup welcome |
| `/dashboard` | Dashboard | Dashboard.tsx | Legacy (redirects based on role) |
| `/dashboard/seeker` | SeekerDashboard | SeekerDashboard.tsx | Seeker home hub |
| `/dashboard/listener` | ListenerDashboard | ListenerDashboard.tsx | Listener home hub |
| `/dashboard/room` | DashboardRoom | DashboardRoom.tsx | Customizable widgets |
| `/dashboard/journal` | Journal | Journal.tsx | Journaling (6 modes) |
| `/dashboard/shelf` | MemoryShelf | MemoryShelf.tsx | Saved entries + wisdom |
| `/dashboard/patterns` | Patterns | Patterns.tsx | Emotional analytics |
| `/dashboard/breathe` | Breathe | Breathe.tsx | Breathing exercises |
| `/chat/new` | ChatNew | ChatNew.tsx | Start new chat (seeker) |
| `/chat/:sessionId` | ChatRoom | ChatRoom.tsx | Active 1-on-1 chat |
| `/listen` | ListenQueue | ListenQueue.tsx | Listener queue view |
| `/formation` | Formation | Formation.tsx | Listener training (9 steps) |
| `/aura` | AuraChat | AuraChat.tsx | AI practice listener |
| `/settings` | Settings | Settings.tsx | User settings |
| `/mod` | Moderation | Moderation.tsx | Admin moderation dashboard |
| `*` | NotFound | NotFound.tsx | 404 page |

---

## 🧪 Testing & Quality

### Testing Setup
- **Vitest:** Unit tests (TypeScript-first, fast)
- **Playwright:** E2E tests with custom fixtures
- **Coverage:** Test examples provided in `src/test/`
- **CI/CD:** GitHub Actions (test on push, build on PR)

### Linting & Code Quality
- **ESLint 9.32:** Code quality enforcement
- **TypeScript ESLint:** Strict typing rules
- **Strict Mode:** TypeScript strict mode enabled
- **Formatting:** ESLint handles formatting (no separate prettier)

### Example Commands
```bash
npm run test              # Run tests once
npm run test:watch       # Watch mode
npm run lint             # Run linter
npm run build            # Production build
npm run preview          # Preview prod build locally
```

---

## 🎨 Design System & UI Philosophy

### Colors & Typography
- **Design System:** Tailwind CSS 3.4 with custom theme
- **Component Library:** shadcn/ui (Radix UI primitives)
- **Custom Echo Components:** EchoButton, EchoInput, EchoBadge
- **Theme Support:** Dark/light mode (via next-themes, persisted)
- **Animations:** Tailwind CSS animations for subtle motion

### UI Philosophy
- **Minimalist:** Calm, focused interface
- **Word-Centric:** Emphasis on words, expression, vulnerability
- **Accessible:** WCAG compliance, keyboard navigation, screen reader support
- **Mobile-Responsive:** Responsive design from mobile to desktop

---

## 🗄️ Database Schema (Supabase PostgreSQL)

### Core Tables (Inferred from types.ts)

| Table | Purpose |
|-------|---------|
| **auth.users** | Supabase Auth (email, password, OAuth) |
| **profiles** | User profiles (role, avatar, bio, pronouns) |
| **sessions** | Chat sessions (seeker_id, listener_id, status, timer, rating) |
| **messages** | Chat messages (session_id, sender_id, content, timestamp, moderation_status) |
| **journal_entries** | Journaling (user_id, mode, content, mood_before, mood_after, emotion_tags) |
| **aura_sessions** | AI chat history (seeker_id, messages, flagged, timestamp) |
| **memory_shelf** | Saved wisdom (user_id, category, content, created_at) |
| **dashboard_widgets** | Widget positions (user_id, type, position_x, position_y, config) |
| **counters** | User counters (user_id, label, count, counter_type) |
| **badges** | User achievements (user_id, label, earned_at) |
| **moderation_logs** | Moderation events (user_id, content, flag_reason, action, timestamp) |
| **formations** | Listener training progress (user_id, step, score, passed, completed_at) |

### Key Relationships
- **1:many** User → Sessions (as seeker or listener)
- **1:many** User → Journal Entries
- **1:many** Session → Messages
- **1:1** User → Profile
- **1:many** User → Badges, Counters, Widgets

---

## 🔐 Security & Privacy

| Aspect | Implementation |
|--------|-----------------|
| **Authentication** | Supabase Auth (JWT) + Google OAuth |
| **Authorization** | Row-level security (RLS) on Supabase + client-side RBAC |
| **Anonymity** | No real names displayed; anonymous usernames + avatars |
| **Privacy** | All listeners are real (trained volunteers), not algorithms |
| **Crisis Detection** | Automatic keyword detection + immediate resource access |
| **Content Moderation** | Edge function moderation + manual admin review |
| **hCaptcha** | Bot protection on signup |
| **Secure Auth** | JWT tokens, secure cookies, password hashing (bcrypt via Supabase) |
| **Data Encryption** | HTTPS in transit; encryption at rest via Supabase |

---

## 🔗 Integration Points

| Integration | Purpose |
|-------------|---------|
| **Supabase** | Database, auth, real-time subscriptions, edge functions, storage |
| **Google OAuth** | Social login via Supabase |
| **hCaptcha** | Bot protection on signup |
| **AI Service** | (Future) Aura Chat + Formation bot (Supabase Edge Function) |
| **Lovable Cloud** | Component tagging and lifecycle management |

---

## 📝 Development Workflow

### Local Development
1. Clone: `git clone ignacioramooos/cor-ad-cor-v2`
2. Install: `npm install` or `bun install`
3. Env: Copy `.env.example` → `.env`, fill Supabase keys
4. Dev Server: `npm run dev` (localhost:8080)
5. Open: `http://localhost:8080`

### Component Development
- Use Lovable tagger for component tracking
- Shadow DOM components inherit from shadcn/ui
- Custom Echo components in `src/components/echo/`

### Testing Workflow
1. Write tests: Vitest in `src/**/*.test.ts`
2. Run tests: `npm run test` or `npm run test:watch`
3. E2E tests: Playwright for user flows

### Building & Deployment
1. **Production Build:** `npm run build`
2. **Preview:** `npm run preview`
3. **Deploy:** Push to main branch (GitHub Actions triggers deploy)

---

## 📚 Learn More

- [React Documentation](https://react.dev)
- [Vite Documentation](https://vitejs.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
- [Supabase Documentation](https://supabase.com/docs)
- [i18next](https://www.i18next.com)
- [React Router](https://reactrouter.com)
- [React Hook Form](https://react-hook-form.com)

---

## 🚦 Getting Started (Quick Reference)

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables in .env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...

# 3. Start dev server
npm run dev

# 4. Open browser to http://localhost:8080

# 5. (Optional) Run tests
npm run test
npm run lint
```

---

**Last Updated:** May 2026  
**Maintained By:** Ignacio Ramos (@ignacioramooos)  
**Status:** Active Development - Pre-Release

For questions or contributions, see CONTRIBUTING.md or open an issue on GitHub.
