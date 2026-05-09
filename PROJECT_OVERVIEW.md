# Cor Ad Cor - Project Overview

**Version:** 0.0.0 | **Repository:** ignacioramooos/cor-ad-cor-v2 | **Status:** Active Development

---

## 🎯 Project Purpose

**Cor Ad Cor** is a mental health and emotional wellness platform that facilitates peer-to-peer listening, emotional expression, and personal reflection. It's designed as a **safe, anonymous space** where people can:
- Write and process difficult moments through journaling in **6 distinct modalities** (Free, Guided, Bullet, Prompted, One-Sentence, Unspeakable)
- Connect with **trained peer listeners** for real-time emotional support (10-minute sessions)
- Practice conversations with **Aura**, an AI listener, before talking to real listeners
- Reflect on emotional patterns and growth over time through analytics and visualizations
- Build agency through choosing topics, languages, and reflection methods
- Curate meaningful insights and lessons in a personal **Memory Shelf**
- Practice breathing exercises and grounding techniques via **Breathe Mode**
- Access customizable **Dashboard Widgets** for daily mood tracking and affirmations
- Build a community around vulnerability, active listening, and emotional literacy

The platform operates on a **dual-role model**: users can be either **Seekers** (those seeking support) or **Listeners** (trained peer volunteers providing support), and many users fulfill both roles simultaneously.

**Tagline:** "A space to write what you carry. Anonymous. Free. Human."

**Mission:** Democratize emotional support through trained peer listening, accessible journaling, and technology that meets people where they are—emotionally, linguistically, and geographically.

---

## ⚡ Why Cor Ad Cor Exists

Cor Ad Cor addresses critical gaps in mental health support:

1. **Accessibility**: Professional mental health care is expensive, inaccessible, or unavailable in many regions. Cor Ad Cor provides **free, anonymous peer support** available 24/7 across language barriers.

2. **Humanity Over Automation**: While therapy bots exist, they lack the therapeutic power of genuine human connection. Cor Ad Cor pairs seekers with **real, trained peer listeners** rather than algorithms.

3. **Processing Through Writing**: Writing is inherently therapeutic—it externalizes thoughts and creates psychological distance for reflection. Cor Ad Cor provides **6 purpose-built journaling modes** to suit different cognitive and emotional needs.

4. **Building Listener Capacity**: The world needs more people trained in active listening and empathy. Cor Ad Cor's **9-step Formation program** trains and certifies peer listeners, scaling human support sustainably.

5. **Crisis Safety**: Mental health platforms must prioritize safety. Cor Ad Cor includes **automatic multi-language crisis detection** with immediate resource overlays (hotlines, emergency contacts) to protect users in escalation moments.

6. **Emotional Self-Knowledge**: Seekers often don't recognize their patterns. Cor Ad Cor's **Patterns page** visualizes mood trends, emotional weather, and the therapeutic impact of journaling, enabling self-awareness and informed change.

7. **Democratized Support**: By training peer listeners, Cor Ad Cor scales human support in a way that's **economically sustainable**, **culturally appropriate**, and **community-driven**—not dependent on institutions or gatekeepers.

8. **Multilingual & Multicultural**: Mental health doesn't have borders. Cor Ad Cor supports **7 full UI languages** (EN, ES, PT, FR, DE, ZH, AR) plus **9 additional partial languages**, ensuring no one is excluded by language barriers.

---

## 🏗️ Architecture Overview

### Tech Stack Summary

**Frontend:**
- **Framework:** React 18.3.1 with TypeScript 5.8
- **Build Tool:** Vite 5.4 (fast dev server, optimized builds)
- **Styling:** Tailwind CSS 3.4 with custom components and animations
- **Component Library:** shadcn/ui (Radix UI primitives + Headless UI patterns)
- **Icons:** Lucide React 0.462
- **State Management:** TanStack React Query 5.62 (data fetching, caching, sync)
- **Forms:** React Hook Form 7.61 + Zod 3.25 (schema validation)
- **Routing:** React Router v6.30
- **Internationalization:** i18next 25.10.9 + react-i18next 16.6
- **Theme:** next-themes 0.3 (dark/light mode persistence)
- **Charts:** Recharts 2.15 (Patterns page analytics)
- **Notifications:** Sonner 1.7 (Toast notifications)
- **UI Utilities:** Embla Carousel, React Grid Layout, React Resizable Panels, vaul (drawer)
- **Bot Protection:** hCaptcha 2.0

**Backend Services:**
- **Database & Auth:** Supabase (PostgreSQL 14.4) with Supabase Auth (JWT-based)
- **Real-time:** Supabase Realtime (PostgreSQL_CHANGES subscriptions)
- **Edge Functions:** Supabase Edge Functions (moderation, AI integration, formation chat)
- **Storage:** Supabase Storage (for future file uploads)

**Development:**
- **Package Manager:** Bun (with npm/pnpm fallback)
- **Testing:** Vitest 3.2 (unit tests) + Playwright 1.57 (E2E tests)
- **Linting:** ESLint 9.32 + TypeScript ESLint 8.38
- **Formatting:** Handled via ESLint (no separate prettier config)
- **Build Optimization:** @vitejs/plugin-react-swc for fast builds

**DevOps:**
- **Git Workflow:** GitHub (ignacioramooos/cor-ad-cor-v2)
- **Environment:** Node.js/Bun runtime, TypeScript strict mode
- **Component Tracking:** Lovable Tagger (for UI component versioning)

### Project Architecture Philosophy

- **Component-Driven:** Small, composable UI pieces (50+ reusable components via shadcn/ui)
- **Type-Safe:** Full TypeScript coverage (strict mode) for reliability
- **Internationalized:** i18n framework ready for global launch
- **Accessible:** WCAG compliance focus via Radix UI primitives
- **Real-time First:** Supabase subscriptions for instant sync across clients
- **Modular Organization:** Clear separation of pages, components, hooks, types, utilities

---

## 📁 Project Structure

```
cor-ad-cor-v2/
├── src/
│   ├── pages/                          # Page components (route-level views)
│   │   ├── Index.tsx                  # Landing page (unauthenticated)
│   │   ├── About.tsx                  # About project mission
│   │   ├── Why.tsx                    # Why Cor Ad Cor exists (extended mission)
│   │   ├── Login.tsx                  # Email/password login
│   │   ├── ResetPassword.tsx          # Self-service password recovery
│   │   ├── AuthCallback.tsx           # OAuth callback handler (Google)
│   │   ├── Signup.tsx                 # Role selection landing
│   │   ├── SeekerSignup.tsx           # Seeker registration (5-step flow)
│   │   ├── ListenerSignup.tsx         # Listener registration (5 steps + commitment)
│   │   ├── Onboarding.tsx             # Post-signup onboarding
│   │   ├── Dashboard.tsx              # Legacy dashboard (redirects based on role)
│   │   ├── SeekerDashboard.tsx        # Seeker main hub
│   │   ├── ListenerDashboard.tsx      # Listener main hub
│   │   ├── DashboardRoom.tsx          # Customizable widget dashboard (all users)
│   │   ├── ChatNew.tsx                # Seeker: create new chat session
│   │   ├── ChatRoom.tsx               # Active 1-on-1 chat (10-min sessions)
│   │   ├── ListenQueue.tsx            # Listener: queue of waiting seekers
│   │   ├── Journal.tsx                # Journaling interface (6 modes)
│   │   ├── MemoryShelf.tsx            # Saved journal entries & wisdom curation
│   │   ├── Patterns.tsx               # Emotional analytics & visualizations
│   │   ├── Breathe.tsx                # Breathing exercise & grounding page
│   │   ├── Formation.tsx              # Listener training course (9 steps + simulation)
│   │   ├── AuraChat.tsx               # AI practice listener (30-min, 40 exchanges max)
│   │   ├── Settings.tsx               # User settings (theme, language, account)
│   │   ├── Moderation.tsx             # Admin: moderation dashboard (listeners only)
│   │   ├── NotFound.tsx               # 404 page
│   │
│   ├── components/
│   │   ├── ui/                        # shadcn/ui + Radix UI components (50+ elements)
│   │   │   ├── button.tsx, input.tsx, dialog.tsx, etc.
│   │   │
│   │   ├── echo/                      # Cor Ad Cor-specific domain components
│   │   │   ├── signup/                # Signup flow components
│   │   │   │   ├── WelcomeScreen.tsx
│   │   │   │   ├── Step1BasicInfo.tsx (age, location, language, mood)
│   │   │   │   ├── Step2Profile.tsx   (avatar, bio, pronouns)
│   │   │   │   ├── Step3Topics.tsx    (46+ topics selection)
│   │   │   │   ├── Step4Languages.tsx (16+ language selection)
│   │   │   │   ├── Step5Verification.tsx (email verification + hCaptcha)
│   │   │   │   └── avatars.tsx        (avatar data + emoji selection)
│   │   │   │
│   │   │   ├── chat/                  # Chat session UI
│   │   │   │   ├── ChatMessages.tsx   (message display with real-time)
│   │   │   │   ├── ChatInput.tsx      (message composition)
│   │   │   │   ├── ChatHeader.tsx     (session info + participant names)
│   │   │   │   ├── ChatTimer.tsx      (10-min countdown timer + progress)
│   │   │   │   ├── CrisisBanner.tsx   (crisis keyword detected alert)
│   │   │   │   ├── CrisisInfoOverlay.tsx (detailed crisis resources)
│   │   │   │   ├── EchoAdvisor.tsx    (listener hints for reflective responses)
│   │   │   │   ├── SharedJournalCard.tsx (if seeker shared journal entry)
│   │   │   │   └── SessionEndScreen.tsx (reflection + rating prompt)
│   │   │   │
│   │   │   ├── journal/               # Journaling interface (6 modes)
│   │   │   │   ├── journalData.ts     (MOOD_OPTIONS, EMOTION_TAGS, DAILY_PROMPTS)
│   │   │   │   ├── ModeSelector.tsx   (choose journal mode)
│   │   │   │   ├── MoodCheckin.tsx    (before/after mood selection)
│   │   │   │   ├── JournalSidebar.tsx (past 100 entries history)
│   │   │   │   ├── ShareModal.tsx     (share to shelf, listener, public)
│   │   │   │   ├── ShelfModal.tsx     (save to memory shelf)
│   │   │   │   └── modes/
│   │   │   │       ├── FreeEditor.tsx (unlimited unstructured text)
│   │   │   │       ├── BulletEditor.tsx (bulleted list format)
│   │   │   │       ├── GuidedEditor.tsx (structured questions)
│   │   │   │       ├── PromptedEditor.tsx (daily rotating prompt)
│   │   │   │       ├── OneSentenceEditor.tsx (exactly one sentence)
│   │   │   │       └── UnspeakableEditor.tsx (5-min timed freewrite)
│   │   │   │
│   │   │   ├── room/                  # Dashboard room customization
│   │   │   │   ├── RoomEmptyState.tsx
│   │   │   │   ├── RoomWidget.tsx     (individual widget wrapper)
│   │   │   │   ├── WidgetPalette.tsx  (widget selection menu)
│   │   │   │   └── widgets/           (8 interactive widget types)
│   │   │   │       ├── TodayIAmWidget.tsx ("Today I am...")
│   │   │   │       ├── MoodReflectionWidget.tsx (dial/selector + emoji)
│   │   │   │       ├── EmotionalWeatherWidget.tsx (stormy/cloudy/clear)
│   │   │   │       ├── QuickJournalWidget.tsx (mini freewrite)
│   │   │   │       ├── StickyNoteWidget.tsx (persistent reminders/affirmations)
│   │   │   │       ├── MemoryShelfWidget.tsx (recent shelf entries)
│   │   │   │       ├── CounterWidget.tsx (habit/sobriety counter)
│   │   │   │       ├── OneThingHelpedWidget.tsx (gratitude practice)
│   │   │   │       ├── QuoteWidget.tsx (inspirational quotes)
│   │   │   │       └── BreatheWidget.tsx (quick breathing link)
│   │   │   │
│   │   │   ├── formation/             # Listener training course
│   │   │   │   ├── StepContent.tsx    (9 steps + quizzes + scoring)
│   │   │   │   ├── Simulation.tsx     (AI-powered practice chat + real-time eval)
│   │   │   │   └── FormationResult.tsx (score display + certification status)
│   │   │   │
│   │   │   ├── breathe/               # Breathing exercise components
│   │   │   │   └── BreatheCircle.tsx  (animated breathing guide)
│   │   │   │
│   │   │   ├── AuthShell.tsx          (layout for login/signup pages)
│   │   │   ├── PageShell.tsx          (layout wrapper for protected pages)
│   │   │   ├── ProtectedRoute.tsx     (role-based access guard)
│   │   │   ├── RoleRedirect.tsx       (redirect based on user role)
│   │   │   ├── EchoButton.tsx         (branded button component)
│   │   │   ├── EchoInput.tsx          (branded input component)
│   │   │   ├── EchoBadge.tsx          (labeled badge component)
│   │   │   ├── EchoLogo.tsx           (logo + branding)
│   │   │   ├── GoogleSignInButton.tsx (OAuth login button)
│   │   │   └── SharedFeatureNav.tsx   (common navigation header)
│   │   │   │   ├── ChatTimer.tsx
│   │   │   │   ├── CrisisBanner.tsx
│   │   │   │   ├── EchoAdvisor.tsx
│   │   │   │   └── SessionEndScreen.tsx
│   │   │   ├── journal/         # Journaling UI (6 modes)
│   │   │   │   ├── modes/       # Journal editing modes:
│   │   │   │   │   ├── FreeEditor.tsx
│   │   │   │   │   ├── BulletEditor.tsx
│   │   │   │   │   ├── PromptedEditor.tsx
│   │   │   │   │   ├── GuidedEditor.tsx
│   │   │   │   │   ├── OneSentenceEditor.tsx
│   │   │   │   │   └── UnspeakableEditor.tsx
│   │   │   │   └── JournalSidebar.tsx
│   │   │   ├── room/            # Dashboard customization widgets
│   │   │   │   ├── widgets/     # Widget components (8 interactive widgets)
│   │   │   │   │   ├── TodayIAmWidget.tsx
│   │   │   │   │   ├── StickyNoteWidget.tsx
│   │   │   │   │   ├── QuickJournalWidget.tsx
│   │   │   │   │   ├── MoodReflectionWidget.tsx
│   │   │   │   │   ├── EmotionalWeatherWidget.tsx
│   │   │   │   │   ├── CounterWidget.tsx
│   │   │   │   │   ├── MemoryShelfWidget.tsx
│   │   │   │   │   └── OneThingHelpedWidget.tsx
│   │   │   │   └── WidgetPalette.tsx
│   │   │   ├── formation/       # Listener training course
│   │   │   ├── EchoButton.tsx
│   │   │   ├── EchoInput.tsx
│   │   │   ├── EchoBadge.tsx
│   │   │   ├── AuthShell.tsx
│   │   │   ├── PageShell.tsx
│   │   │   ├── RoleRedirect.tsx
│   │   │   └── GoogleSignInButton.tsx
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── use-theme-init.ts   # Theme initialization
│   │   ├── use-realtime-chat.ts# Real-time chat subscription
│   │   ├── use-toast.ts        # Toast notifications
│   │   └── use-mobile.tsx      # Mobile detection
│   │
│   ├── lib/                     # Utility functions
│   │   ├── ai-client.ts        # AI integration (Aura Chat)
│   │   ├── simulation-client.ts# Formation practice simulator
│   │   ├── crisis-detector.ts  # Safety: detects crisis keywords
│   │   ├── moderate.ts         # Content moderation utilities
│   │   ├── resolve-role.ts     # Role determination logic
│   │   ├── i18n.ts            # i18next configuration
│   │   └── utils.ts            # General utilities
│   │
│   ├── integrations/
│   │   ├── supabase/           # Supabase client & types
│   │   │   ├── client.ts       # Initialized Supabase client
│   │   │   └── types.ts        # Generated DB types
│   │   └── lovable/            # Lovable Cloud integration
│   │
│   ├── types/
│   │   └── echo.ts             # TypeScript interfaces for core entities
│   │
│   ├── data/
│   │   ├── topics.ts           # Topic categories for signup
│   │   └── countries.ts        # Country list for profiles
│   │
│   ├── locales/                # i18n translation files
│   │   ├── en.json            # English
│   │   ├── de.json            # German
│   │   ├── ar.json            # Arabic
│   │   ├── fr.json            # French
│   │   ├── es.json            # Spanish
│   │   ├── pt.json            # Portuguese
│   │   └── zh.json            # Chinese
│   │
│   ├── test/                   # Test setup & utilities
│   │   ├── setup.ts           # Vitest setup
│   │   └── example.test.ts    # Example test
│   │
│   ├── App.tsx                 # Main app component with routing
│   ├── main.tsx               # React entry point
│   └── index.css              # Global styles
│
├── components.json             # shadcn/ui configuration
├── tailwind.config.ts         # Tailwind CSS configuration
├── tsconfig.json              # TypeScript configuration
├── vite.config.ts             # Vite build configuration
├── vitest.config.ts           # Vitest test configuration
├── playwright.config.ts        # Playwright E2E test config
├── eslint.config.js           # ESLint configuration
├── postcss.config.js          # PostCSS configuration
└── package.json               # Project dependencies & scripts

```

---

## 🔑 Complete Feature Set

### 1. **User Authentication & Signup** 
**Why it exists:** Users need to choose their role and share relevant information before they can participate.

#### Seeker Signup (5-Step Flow)
- **Step 1: Basic Info** - Age range, location, preferred language, initial mood
  - *Why:* Establishes foundational context for match-making and personalization
- **Step 2: Profile** - Avatar selection, bio, pronouns
  - *Why:* Humanizes the seeker while maintaining anonymity
- **Step 3: Topics** - Select topics relevant to their situation (see topics list below)
  - *Why:* Helps match them with appropriately trained listeners
- **Step 4: Languages** - Select languages they're comfortable with
  - *Why:* Ensures connection with listeners who share their language(s)
- **Step 5: Verification** - Email verification for security
  - *Why:* Prevents spam and ensures account security

#### Listener Signup (5-Step Flow)
- **Step 1-5:** Similar to seeker, but with additional commitment acknowledgment
- **hCaptcha Protection:** Bot protection on all signup forms
  - *Why:* Prevents automated abuse and spam registration
- **Google OAuth Integration:** Social login option
  - *Why:* Reduces friction for new users
- **Email-based Password Reset:** Self-service account recovery
  - *Why:* Users can regain access if passwords are forgotten

---

### 2. **Journaling System** (Seeker Feature)
**Why it exists:** Writing is therapeutic. Different people need different structures to express themselves.

#### Six Journaling Modes
Each mode serves a distinct emotional/cognitive need:

1. **Free Mode**
   - Unlimited, unstructured writing
   - *Why:* Stream-of-consciousness for those who need to dump thoughts without constraint
   - Captures: content, emotions (emotion tags)

2. **Bullet Mode**
   - Bulleted list format
   - *Why:* For people who think in fragments or lists, who feel overwhelmed by prose
   - Ideal for: Quick thoughts, symptom logging, to-do style processing

3. **Guided Mode**
   - Structured prompts with question framework (e.g., "What happened? How did it make you feel? What do you need?")
   - *Why:* Helps seekers who are lost or stuck move through their experience methodically
   - Captures: Response structure that maps thought progression

4. **Prompted Mode**
   - Daily rotating prompts (30 unique, changes daily)
   - Examples: "What would you say if no one could hear?", "What are you carrying right now?"
   - *Why:* Reduces decision fatigue and provides targeted reflection
   - Captures: Response to specific introspective question

5. **One-Sentence Mode**
   - Exactly one sentence summary
   - *Why:* For overwhelmed seekers who can only manage micro-expressions, or those practicing brevity
   - Captures: Essence of emotional state

6. **Unspeakable Mode**
   - Time-limited stream (e.g., 5 minutes), fast freewriting, feelings without judgment
   - *Why:* Accesses thoughts deemed "unspeakable"—shame, rage, forbidden desires
   - Captures: Raw, unfiltered content that's hard to articulate normally
   - Privacy: Auto-deleted after reading or marked private

#### Journal Features
- **Mood Check-in (Before/After)**
  - *Why:* Measures impact of journaling on emotional state
  - Choices: calm, happy, anxious, sad, angry, confused, numb, hopeful, tired, grateful, overwhelmed, okay
  - Used for: Patterns page analytics

- **Emotion Tags**
  - Options: confused, numb, heavy, scared, angry, lost, relieved, empty, okay
  - *Why:* Allows semantic tagging for later pattern recognition
  - Used for: Memory shelf labeling and search

- **Auto-Save & Draft Recovery**
  - *Why:* Users don't lose work due to network issues or accidents

- **Post-Save Actions**
  - Share to Memory Shelf (save for later)
  - Share with Listener (attach to chat session)
  - Share publicly (optional, with privacy controls)
  - *Why:* Extends utility of journal entries beyond personal reflection

- **Sidebar History**
  - Shows past 100 journal entries
  - Read-only re-viewing of past entries
  - *Why:* Allows seekers to revisit their journey and see growth

---

### 3. **Real-Time Chat Sessions with Listeners** (Core Feature)
**Why it exists:** Direct human connection is the primary therapeutic mechanism.

#### Session Lifecycle
1. **Session Creation (Seeker-initiated)**
   - Select topics (what they need to talk about)
   - Select language preference
   - Write opening message (shown in topic_snippet)
   - System assigns a waiting "slot" in the queue

2. **Queue Management (Listener-initiated)**
   - Listener sees queue of waiting seekers with topic snippets
   - Shows language preference and wait time
   - Listener accepts specific seeker
   - Connection established

3. **Active Chat (10-minute sessions)**
   - **Timer:** Automatically starts when session moves to "active" status
   - *Why:* Enforces boundary (peer support isn't a substitute for therapy) and manages listener availability
   - **Real-time Messaging:** Supabase Realtime subscriptions
     - *Why:* Instant message delivery creates conversational feel
   - **Message Moderation:** Content checked via moderation edge function
     - *Why:* Prevents harassment, hate speech, spam
   - **Crisis Detection:** Real-time keyword detection in both directions
     - *Why:* Protects seekers and alerts listeners to escalation
   - **Focus Mode:** Chat can hide non-essential UI
     - *Why:* Reduces distractions during vulnerable conversation

4. **Session End**
   - Timer automatically ends session at 10 minutes
   - Display "SessionEndScreen" with reflection prompt
   - Option for seeker to leave a rating (1-5 stars)
   - Optional follow-up action (journal about session, etc.)

#### Chat Features
- **Crisis Banner (When Keywords Detected)**
  - Shows resources: hotline numbers, crisis text line, emergency contacts
  - *Why:* Immediate access to help when escalation is detected
  - Supports: Multi-language crisis resources

- **Crisis Info Overlay**
  - Deeper information about resources and how to use them
  - *Why:* Educates seekers in crisis moments

- **Shared Journal Card**
  - If seeker shared a journal entry to the session, it displays in chat
  - *Why:* Listener gets context; seeker doesn't have to re-type their struggle

- **Cor Ad Cor Advisor Hints** (for Listeners)
  - Real-time suggestions for reflective responses
  - *Why:* Helps newer listeners stay on-model (validation, reflection vs. advice)

- **Session Ratings**
  - Seeker rates listener quality after session ends
  - *Why:* Quality feedback, reputation system, listener accountability

- **Session History**
  - Both roles can see past session summaries (topic, duration, rating)
  - *Why:* Accountability, progress tracking, learning from interactions

---

### 4. **Aura Chat: AI Practice Sessions** (Seeker Feature)
**Why it exists:** Some seekers are anxious about talking to real listeners. Practicing with AI lowers barriers.

#### Aura Features
- **Opening Line:** "Hi. I'm Aura, Cor Ad Cor's AI listener. I'm here for you right now. What's on your mind?"
  - *Why:* Sets expectation that this is for practice, not professional care

- **30-Minute Sessions with Auto-Timeout**
  - *Why:* Enough time for meaningful conversation, prevents endless sessions

- **Max 40 Exchanges** (seeker + Aura = 1 exchange)
  - *Why:* Prevents token spending + reinforces this is practice, not replacement

- **1000 Character Input Limit per Message**
  - *Why:* Keeps exchanges focused, prevents dumping

- **Crisis Detection**
  - Aura detects crisis keywords and offers to connect to real listener
  - *Why:* Ensures real emergencies aren't handled by AI

- **Session Logging**
  - Stored in `aura_sessions` table
  - *Why:* Allows seeking pattern analysis, improves AI prompts

- **Auto-Connect Prompt**
  - After 30 minutes or 40 exchanges, offers: "Ready to talk to a real listener?"
  - *Why:* Guides seekers to the real support when appropriate

---

### 5. **Memory Shelf: Personal Wisdom Curation** (Seeker Feature)
**Why it exists:** Healing isn't linear. Seekers need to revisit wisdom they've discovered.

#### Shelf Features
- **Saving from Journal**
  - Post-journal: "Save to shelf" option
  - *Why:* Captures moments of clarity for future reference

- **Manual Entries**
  - Widget or direct entry to Memory Shelf
  - *Why:* Can save insights from therapy, books, conversations—not just Cor Ad Cor journal

- **Four Shelf Categories**
  1. **Lessons** - Learning about yourself or life
  2. **Truths** - Core beliefs you've reaffirmed
  3. **Things That Helped** - Specific practices, people, insights that helped
  4. **All** - View everything

- **Labels & Custom Organization**
  - Users can label entries with custom tags beyond categories
  - *Why:* Personalized organizational structure

- **Timestamp & Full Entry View**
  - Each shelf entry shows when it was saved
  - Can view full original content
  - *Why:* Contextualization and historical perspective

- **Share Shelf Entries**
  - Can share specific shelf entry during a chat session
  - *Why:* Listener gets deeper context; seeker shares wisdom they've already articulated

- **Deletion & Management**
  - Users can remove entries they no longer need
  - *Why:* Active curation (shelf isn't a cemetery)

---

### 6. **Formation Program: Listener Training** (Listener Feature)
**Why it exists:** Peer support requires training. Untrained listeners can do harm. Formation ensures quality.

#### Structure: 9 Steps + Final Assessment
1. **Step 1: Active Listening Foundations**
   - Content: Definition, non-judgment, reflective listening, silence
   - Quiz: 3 questions (must pass 2/3)
   - *Why:* Foundation of all other skills
   - Points: 10 per correct answer

2. **Step 2: Recognizing Crisis Signals**
   - Content: Escalation signs, emotional shifts, warning phrases
   - Quiz: When to display crisis banner, what constitutes danger
   - *Why:* Safety-critical skill
   - Points: 10 per correct

3. **Step 3: Labeling Emotions (Emotional Granularity)**
   - Content: Moving beyond "sad/happy" to nuanced feeling names
   - Quiz: "When someone says X, what might they mean?"
   - *Why:* Validation requires understanding what someone actually feels

4. **Step 4: Asking Questions (Deepening)**
   - Content: Open vs. closed questions, when to ask vs. when to sit
   - Quiz: Scenario-based question crafting
   - *Why:* Listeners can't fix, but good questions help seekers find their own answers

5. **Step 5: Empathy & Lived Experience**
   - Content: Distinction between empathy and toxic positivity, "I've been there" traps
   - Quiz: Identifying good empathetic responses
   - *Why:* Prevents unhelpful advice or one-upsmanship

6. **Step 6: Lived Experience Boundaries**
   - Content: When to share, when to stay focused on seeker
   - Quiz: Scenarios where sharing helps vs. hurts
   - *Why:* Seeker comes first; listener's story is secondary

7. **Step 7: Identifying Strengths**
   - Content: Reframing resilience, noticing what seekers *are* doing
   - Quiz: Strength-spotting in difficult situations
   - *Why:* Counteracts despair, builds agency

8. **Step 8: Chat Protocol & Cor Ad Cor Guidelines**
   - Content: Platform mechanics, what counts as inappropriate, handling conflict
   - Quiz: Policy-based scenarios
   - *Why:* Ensures consistent, safe experience

9. **Step 9: The Simulation**
   - AI-driven practice chat with a "seeker"
   - AI evaluates listener responses in real-time
   - Scoring: Listens without fixing, reflects accurately, escalates to crisis protocols, stays present
   - *Why:* Practical proof that listener can apply learning
   - Minimum Score: 70/100 to pass

#### Progress Tracking
- **Completion Tracking:** Each step marked "completed" when quiz passed
- **Score Aggregation:** Points from each step add toward final badge
- **Pass Threshold:** 70% overall (PASS_THRESHOLD = 0.7)
- **Max Points:** 100 total (MAX_POINTS = 100)
- **Badge Earned:** "Listener Certified" upon completion, with earned_at timestamp
- *Why:* Transparent tracking motivates completion

#### Formation Result Screen
- Shows final score, quiz breakdown, certification status
- Congratulations or "try again" messaging
- Can retake entire program
- *Why:* Clear outcome, encouragement to retry if unsuccessful

---

### 7. **Dashboard Room: Personal Widget Space** (All Users)
**Why it exists:** Generic dashboards don't reflect who we are. Customization creates ownership.

#### 8 Widget Types

1. **Today I Am**
   - Text input: "Today I am..."
   - Saves to journal with mood check-in
   - *Why:* Quick identity/state reflection without full journaling

2. **Mood Reflection**
   - Dial/selector for current mood
   - Emoji representation
   - Timestamped mood logging
   - *Why:* Visual mood tracking, beautiful representation

3. **Emotional Weather**
   - Metaphor-based mood: "Stormy," "Heavy," "Foggy," "Cloudy," "Warming Up," "Clear"
   - *Why:* More poetic than numeric scale; matches Cor Ad Cor's language

4. **Quick Journal**
   - Mini text input for ultra-short freewriting
   - Auto-saves to journal entries
   - *Why:* Journal access without leaving dashboard

5. **Sticky Note**
   - Persistent text widget for reminders, affirmations, or notes
   - *Why:* Customizable inspiration; personal dashboard space

6. **Memory Shelf Widget**
   - Shows recent shelf entries
   - Links to full Memory Shelf page
   - *Why:* Easy access to wisdom

7. **Counter**
   - Manual counter (increment/decrement)
   - Customizable label
   - *Why:* Track habits, sobriety, days of practice, etc.

8. **One Thing Helped**
   - Single input: "One thing that helped today..."
   - Connects to "things that helped" shelf category
   - *Why:* Gratitude practice, resilience building

#### Layout System
- **Drag-and-drop Positioning:** React Grid Layout integration
  - *Why:* Users arrange widgets to suit their workflow
- **Resizable Widgets:** Each widget has min/max dimensions
  - *Why:* Flexibility while maintaining grid integrity
- **Preset Layouts**
  1. **Calm Layout** - Mood reflection, emotional weather, sticky notes
     - *Why:* For seekers in distress who need soothing
  2. **Focused Layout** - Counter, quick journal, one thing helped
     - *Why:* For goal-oriented or recovery-focused users
  3. **Expressive Layout** - Today I am, mood, memory shelf, quick journal
     - *Why:* For creative/reflective users
- **State Persistence:** Layout saved to database
  - *Why:* Users return to their customized space

---

### 8. **Patterns Page: Emotional Analytics** (All Users)
**Why it exists:** Awareness of patterns enables change. Visualization makes patterns visible.

#### Four Pattern Views

1. **Mood Trend Chart (30 days)**
   - Line chart showing mood progression
   - Mood scale: angry (1) → happy (8)
   - Moving average calculation
   - *Why:* Identifies upward/downward trajectories, seasonal patterns
   - Data source: journal "mood_before" and "mood_after" entries

2. **Emotional Weather (90 days)**
   - Weather metaphor mapped to numeric scale
   - stormy (1) → clear (6)
   - Shows which weather states are most common
   - *Why:* Poetic, intuitive visualization
   - Data source: custom "emotional_weather" entries

3. **Before/After Mood Impact**
   - Shows mood change from start of journal session to end
   - Average improvement, frequency of improvement
   - *Why:* Measures journaling's therapeutic effect
   - Data source: mood_before vs. mood_after on journal entries

4. **Things That Helped (90 days)**
   - Shows all "things that helped" entries from past quarter
   - *Why:* Reinforces what works; patterns of what's resilience-building
   - Data source: "one_thing_helped" and "things that helped" shelf entries

#### Insights Extracted
- Journals written (frequency)
- Days journaled in past 30/90 days
- Most common moods
- Trend direction (improving vs. declining)
- *Why:* Aggregate self-knowledge

---

### 9. **Safety & Crisis Management System**
**Why it exists:** Mental health platform must prioritize user safety above all.

#### Crisis Detection
- **Multi-language Keywords** - Tracks phrases like "suicide," "self-harm," "want to die," etc.
  - Spanish: "me quiero morir," "quiero morirme"
  - Portuguese: "quero morrer," "suicídio"
  - French: "me suicider," "envie de mourir"
  - *Why:* Meets users where they communicate
- **Real-time Detection** - In chat, journal, and Aura Chat
  - *Why:* Catches escalation as it happens
- **Both Directions** - Seeker *and* listener messages are monitored
  - *Why:* Protects both parties

#### Crisis Responses
1. **Crisis Banner**
   - Displays when crisis keywords detected
   - Shows crisis resources: hotlines, text lines, emergency contacts
   - *Why:* Immediate access to help

2. **Crisis Info Overlay**
   - Detailed information about resources
   - How to use each resource
   - *Why:* Education in moment of crisis

3. **Automatic Escalation to Real Listener** (Aura → Human)
   - When AI detects crisis in Aura Chat
   - *Why:* Safety boundary; AI shouldn't handle real crises

#### Content Moderation
- **Edge Function Moderation** - Uses moderation API (OpenAI or custom)
  - Flags: harassment, hate speech, spam, violence apology
  - *Why:* Prevents abuse while preserving vulnerability-sharing space
- **Context-Aware** - Different thresholds for "seeker" (private) vs "room" (public) contexts
  - *Why:* Private crying is different from public harassment

#### Strike System (Moderation)
- **1st Strike:** Silent warning (logged internally)
- **2nd Strike:** Visible warning to user
- **3rd Strike:** User kicked from current session
- *Why:* Escalating consequences prevent abuse while allowing mistakes

#### Moderation Dashboard
- Admin access to flagged content
- Manual review and actions
- User account flags
- *Why:* Human oversight of algorithmic decisions

---

### 10. **Topic Taxonomy**
**Why it exists:** Helps seekers and listeners find matches, structures the platform.

#### 46 Supported Topics
- Addiction
- ADHD, Autism Spectrum, Borderline Personality Disorder, Bipolar Disorder, OCD, PTSD, Schizophrenia
- Anxiety, Social Anxiety, Panic Attacks
- Depression
- Chronic Pain, Cancer, Diabetes, Disabilities, Dissociative Disorders, Perinatal Mood Disorder
- Breakups, Relationship Issues, Domestic Violence
- Family Issues, Parenting, Motherhood, Adoption/Foster Care
- Bullying, Loneliness
- Alcoholism/Drug Abuse, Addiction, Recovery
- Eating Disorders
- Financial Problems, Work Stress, Student Life
- Forgiveness, Grief & Loss, Letting Go
- LGBTQ+ Issues, Racial & Cultural Identity, Women's Issues, Men's Issues
- Sexual Health, Sleep Quality
- Weight Management, Exercise Motivation
- Spirituality
- Self-Esteem, Self-Harm, Managing Emotions, General Mental Health

*Why:* Specificity helps match seekers with appropriately trained listeners

---

### 11. **Multi-Language Support**
**Why it exists:** Mental health doesn't have borders; neither should Cor Ad Cor.

#### Primary Languages (Full UI + Content)
- English, Spanish (Español), Portuguese (Português), French (Français), German (Deutsch), Chinese (中文), Arabic (العربية)

#### Additional Languages (Partial Support)
- Japanese, Hindi, Russian, Italian, Dutch, Korean, Turkish, Polish, Swedish

- **i18next Integration:** Full internationalization framework
- **Language Selection:** User choice during signup and in settings
- **Translation Files:** JSON locale files for all UI strings
- **Crisis Resources:** Multi-language crisis hotlines
- **Formation Content:** Trainings available in key languages
- *Why:* Removes language barrier to peer support

---

### 12. **User Settings & Preferences**
**Why it exists:** Users need control over their experience.

#### Settings Options
- **Theme Selection:** Dark/light mode toggle (via next-themes)
- **Language Selection:** Change UI language
- **Account Management:** Email, password change, account deletion
- **Privacy Settings:** (Future) Control who can contact, visibility preferences
- **Notification Preferences:** (Future) Email alerts, push notifications
- **Role-Specific Settings:**
  - Listeners: Topic specializations, availability
  - Seekers: Topics of interest, preferred listener characteristics

---

### 13. **Session & Rating System**
**Why it exists:** Feedback drives quality and accountability.

#### Session Tracking
- **Status Flow:** waiting → active → ended
- **Metadata:**
  - Seeker ID, Listener ID, Topics, Language
  - Creation timestamp, Timer end time
  - Topic snippet (opening message preview)

#### Rating System
- **1-5 Star Ratings** from seeker to listener
  - *Why:* Quality signal, builds listener reputation
- **Ratings Visible to Listeners**
  - Average rating displayed on listener profile
  - *Why:* Social proof, accountability

#### Session History
- Both roles see past sessions with metadata
- Session summaries (date, duration, topic, rating)
- *Why:* Progress tracking, learning

---

### 14. **Authentication & Authorization**
**Why it exists:** Platform data is sensitive; access must be controlled.

#### Authentication Methods
- **Supabase Auth** - PostgreSQL-backed, JWT tokens
- **Google OAuth** - Social login option
- **Email/Password** - Traditional auth
- **Email Verification** - For security
- **Password Reset** - Self-service recovery

#### Role-Based Access Control
- **Public Pages:** Landing, about, signup, login
- **Seeker-Only Pages:** SeekerDashboard, Journal, Memory Shelf, Patterns, ChatNew
- **Listener-Only Pages:** Formation, ListenQueue, ListenerDashboard
- **Shared Pages:** ChatRoom (context-aware), Settings, AuraChat, DashboardRoom
- **Admin Pages:** Moderation dashboard

#### Guard Rails
- Listen Queue requires: listener profile + formation completion (bot_passed = true)
- Chat access requires: participant in session (seeker_id or listener_id)
- *Why:* Prevents unauthorized access

---

### 15. **Real-Time Features** (Supabase Realtime)
**Why it exists:** Conversations require instant feedback.

#### Real-Time Subscriptions
- **Messages:** Both seeker and listener see new messages instantly
- **Session Updates:** Status changes (waiting → active → ended) propagate in real-time
- **Queue Updates:** Listener sees new waiting sessions appear as they arrive
- **Widget Updates:** Dashboard widgets update in real-time (e.g., mood logged by partner)

#### Implementation
- `supabase.channel()` subscriptions
- PostgreSQL_CHANGES event type
- *Why:* Feels like real conversation, not polling

---

### 16. **About & Help Pages**
**Why it exists:** Users need to understand Cor Ad Cor's mission and how it works.

#### About Page
- Project mission and values
- How it works (seeker → listener → chat flow)
- FAQ (frequently asked questions)
- *Why:* Transparency, education

#### Login/Signup Pages
- Clear role explanation
- Seeker vs. Listener decision tree
- Terms of service / privacy policy links
- *Why:* Informed consent, accessibility

---

### 17. **Advanced Features**

#### Graceful Exit (Listener Option)
- Pre-written closing message: "I've valued our 10 minutes, but I need to step away to recharge now. You did great sharing today."
- *Why:* Lets listeners exit with dignity; normalizes listener boundaries

#### Focus Mode
- Chat interface hides non-essential UI
- Dedicated text input, minimal chrome
- *Why:* Reduces distraction in vulnerable conversation

#### Journal Entry Sharing
- Share journal to Memory Shelf during editing
- Attach journal to chat session (seeker shows listener their entry)
- *Why:* Extends journal utility, provides listener context

#### Emotion Tags System
- Semantic tagging of journal entries
- Searchable via sidebar
- *Why:* Helps identify patterns (e.g., "every entry tagged 'scared'")

#### Auto-Save & Draft Recovery
- Journal auto-saves as user types
- Recovery if browser crashes
- *Why:* Never lose work

---

## 🚀 Key Routes

| Route | Page | Purpose |
|-------|------|---------|
| `/` | Index | Landing page |
| `/about` | About | Project information |
| `/signup/seeker` | SeekerSignup | Register as seeker |
| `/signup/listener` | ListenerSignup | Register as listener |
| `/login` | Login | Sign in |
| `/dashboard/seeker` | SeekerDashboard | Seeker main view |
| `/dashboard/listener` | ListenerDashboard | Listener main view |
| `/dashboard/room` | DashboardRoom | Customizable dashboard |
| `/dashboard/journal` | Journal | Journaling interface |
| `/dashboard/shelf` | MemoryShelf | Saved entries |
| `/dashboard/patterns` | Patterns | Emotional analytics |
| `/chat/new` | ChatNew | Start new chat |
| `/chat/:sessionId` | ChatRoom | Active chat session |
| `/listen` | ListenQueue | Listener queue |
| `/formation` | Formation | Listener training |
| `/aura` | AuraChat | AI practice chat |
| `/settings` | Settings | User settings |
| `/mod` | Moderation | Admin moderation |

---

## 🔧 Available Scripts

```bash
# Development
npm run dev              # Start dev server (localhost:8080)
npm run build           # Production build
npm run build:dev       # Dev mode build

# Testing
npm run test            # Run tests once
npm run test:watch      # Watch mode testing

# Linting
npm run lint            # Run ESLint

# Preview
npm run preview         # Preview production build
```

---

## 🎨 Design System

### Colors & Typography
- **Design System:** Tailwind CSS with custom theme
- **Component Library:** shadcn/ui (Radix UI primitives)
- **Custom Echo Components:** `EchoButton`, `EchoInput`, `EchoBadge`
- **Theme Support:** Dark/light mode (via next-themes)
- **Animation:** Tailwind CSS animations

### UI Philosophy
- Minimalist, calming interface
- Focus on words and expression
- Accessible (WCAG compliant)
- Mobile-responsive

---

## 🗄️ Database Schema (Supabase/PostgreSQL)

Core entities (inferred from types):
- **User** - User profiles with role
- **Session** - Chat sessions between listener and seeker
- **Journal Entry** - User's journaling entries
- **Badge** - Achievement/earned badges
- Additional tables for topics, countries, moderation logs

---

## 🔐 Security & Privacy

- **Anonymous:** No real names displayed
- **Real Human Connection:** All listeners are real people (trained volunteers)
- **Crisis Detection:** Automatic safety alerts
- **Content Moderation:** Admin review of flagged content
- **hCaptcha:** Bot protection
- **Secure Auth:** Supabase authentication with JWT

---

## 🌍 Internationalization

Supported languages:
- English (EN)
- German (DE)
- Arabic (AR)
- French (FR)
- Spanish (ES)
- Portuguese (PT)
- Chinese (ZH)

---

## 📦 Key Dependencies

| Package | Purpose |
|---------|---------|
| `react` | UI framework |
| `react-router-dom` | Client routing |
| `@supabase/supabase-js` | Backend DB & auth |
| `@tanstack/react-query` | Data fetching & caching |
| `react-hook-form` | Form management |
| `zod` | Schema validation |
| `tailwindcss` | Styling |
| `@radix-ui/*` | Accessible UI primitives |
| `lucide-react` | Icons |
| `i18next` | Internationalization |
| `recharts` | Analytics charts |
| `sonner` | Toast notifications |
| `@hcaptcha/react-hcaptcha` | Bot protection |

---

## 🧪 Testing

- **Unit Tests:** Vitest
- **E2E Tests:** Playwright
- **Test Setup:** `src/test/setup.ts`
- **Example:** `src/test/example.test.ts`

---

## 🎯 Development Workflow

1. **Local Development:** `npm run dev`
2. **Component Development:** Use Lovable tagger for component tracking
3. **Testing:** Run tests with `npm run test` or `npm run test:watch`
4. **Linting:** Check code quality with `npm run lint`
5. **Building:** Create production bundle with `npm run build`

---

## 🔗 Integration Points

- **Supabase:** Database, authentication, real-time subscriptions
- **Google OAuth:** Social login
- **AI Integration:** (Aura Chat) - External AI API
- **Lovable Cloud:** Component tagging and management
- **hCaptcha:** Bot protection

---

## 📝 Notes

- The project is **built with Lovable** (Lovable.dev platform)
- Uses **Vite** for fast development and optimized builds
- Component library provides 50+ pre-built UI components
- Real-time features powered by **Supabase Realtime**
- Strong focus on **accessibility** and **user experience**

---

## 🚦 Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables** (`.env` file)
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   VITE_LOVABLE_...=...
   ```

3. **Start dev server:**
   ```bash
   npm run dev
   ```

4. **Open browser:** `http://localhost:8080`

---

## 📚 Learn More

- [React Documentation](https://react.dev)
- [Vite Documentation](https://vitejs.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
- [Supabase Documentation](https://supabase.com/docs)
- [i18next](https://www.i18next.com)
