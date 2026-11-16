# Cor Ad Cor — Strategic Roadmap & Feature Ideation (2026-2027)

*Document generated and registered into repository to guide future product cycles, UX improvements, listener training depth, and safety engineering.*

---

## 🧭 Executive Summary & Core Philosophy

**Cor Ad Cor** ("Heart speaks to heart") exists to provide human, accessible, anonymous peer emotional support and therapeutic journaling. As the platform matures from v2 into future iterations, all new features must protect and honor three non-negotiables:

1. **Humanity over Artificiality**: AI (Aura) serves as rehearsal, onboarding, and safety net — never as a replacement for human presence.
2. **Privacy by Design & Dignity**: Anonymous, ephemeral, zero-data-leakage architecture.
3. **Safety & Crisis Boundary**: Peer listeners are empathic companions, not therapists or crisis workers. Safety tools must step in before escalation.

---

## 💡 Ideation Matrix: 6 High-Impact Strategic Pillars

```
                                      [ SAFETY & TRUST ]
                                             ▲
                                             │
      [ CLINICAL & LISTENER CARE ] ──────────┼────────── [ THERAPEUTIC JOURNALING ]
                                             │
                                             ▼
                                  [ CONNECTION & REAL-TIME ]
```

---

### Pillar 1: Reimagined Live Peer Support ("The Encounter")

#### 1.1 "Silent Together" (Parallel Presence Rooms)
- **Concept**: Often, people in distress do not want to talk or write; they simply do not want to be alone.
- **Feature**: A silent room mode where seeker and listener are present simultaneously with synchronized ambient audio (rain, fireplace, subtle binaural warmth) and gentle pulsating status ("Here with you"). No pressure to type words.
- **Value**: Extremely low cognitive barrier for heavy depression or grief states.

#### 1.2 "Pacing & Nervous System Regulation" in Chat
- **Concept**: Rapid back-and-forth typing often escalates anxiety.
- **Feature**: Optional "Slow Mode" pacing — messages take 5–10 seconds to gently fade in, with breathing rhythm cues embedded in the message composer.
- **Value**: Prevents reactive spiral venting and grounds both participants in physiological calm.

#### 1.3 Asynchronous Postcards ("Letters in a Bottle")
- **Concept**: Live 10-minute matching requires both parties online simultaneously.
- **Feature**: Seekers can write an anonymous letter (up to 300 words). Certified listeners can read and craft one deliberate, compassionate response within 24 hours. No continuous conversation thread — just a single gift of empathy.
- **Value**: Solves listener-supply bottlenecks and allows deep, unhurried peer reflection.

---

### Pillar 2: Deepened Listener Formation & Supervisor Tier

#### 2.1 Interactive Branching Crisis Simulations (Aura-Powered)
- **Concept**: Upgrade the 9-step formation program from static Q&A to dynamic synthetic roleplay.
- **Feature**: Candidate listeners roleplay with Aura running specific boundary-testing scenarios (e.g., passive suicidal ideation, romantic transference, aggressive deflections). Aura assesses:
  - Validation ratio (did they reflect feelings before giving advice?).
  - Advice-giving avoidance (did they refrain from problem-solving?).
  - Timely escalation protocol execution.

#### 2.2 Listener Care Pods & Vicarious Trauma Safeguards
- **Concept**: Caring for the carers. Peer listeners can suffer emotional fatigue and compassion burnout.
- **Feature**:
  - Mandatory cool-down breathing session after intense conversations.
  - "Listener Care Pods": Monthly peer supervision debrief circles (facilitated by senior listeners/psychologists).
  - "Fatigue Detector": Nudges listeners to take a break if they conduct >3 back-to-back intense sessions.

#### 2.3 Tiered Certification & Micro-Crediting
- **Concept**: Formalizing listener growth.
- **Levels**:
  - *Tier 1: Novice Listener* (General topics, 10 min cap).
  - *Tier 2: Experienced Companion* (Grief, academic stress, loneliness specializations).
  - *Tier 3: Mentor Listener* (Reviews formation logs, moderates queue, supports junior listeners).
- **Exportable Digital Badge**: Verification via verifiable credential / Open Badges for CVs and community service credits.

---

### Pillar 3: Therapeutic Journaling 2.0 & Cognitive Continuity

#### 3.1 "Dual Perspective" Journaling (Self-Compassion Split)
- **Concept**: Inspired by Kristin Neff's self-compassion framework.
- **Feature**: Left pane: "What I am telling myself" (the harsh internal critic). Right pane: "What I would tell a friend I love deeply going through this exact situation."

#### 3.2 "Somatic Body Map" Journaling
- **Concept**: Emotional distress lives in the body (tight chest, clenched jaw, heavy stomach).
- **Feature**: An interactive, minimalist SVG silhouette where users can tap regions (chest, throat, shoulders, abdomen) and tag somatic sensations (heat, constriction, numbness) alongside mood reflection.

#### 3.3 Ephemeral "Burn After Writing" Mode (Enhanced Unspeakable)
- **Concept**: Deep catharsis through total destruction of taboo thoughts.
- **Feature**: As the user types into Unspeakable mode, words visually dissolve like smoke or ash in real time via canvas shaders. Once finished, client-side memory clears immediately with zero payload sent to Supabase.

#### 3.4 Audio Voice Memos with Client-Side Whisper & Sentiment Reflection
- **Concept**: Many seekers are too exhausted to type on small phone keyboards.
- **Feature**: 60-second voice note recording converted locally or securely to text, summarizing the emotional tone without storing the raw voice recording.

---

### Pillar 4: The Personal Sanctuary ("Dashboard Room 2.0")

#### 4.1 Ambient Soundscape Engine
- **Concept**: Integrated, customizable generative ambient generator in the dashboard (Uruguayan coast waves, Andean wind, steady rain, low-frequency drone).

#### 4.2 Visual "Memory Shelf" 3D / Isometric Canvas
- **Concept**: Transform the flat memory shelf into an aesthetic, warm wooden shelf where pinned insights, affirmations, and letters appear as stones, notebooks, dried flowers, and small jars.

#### 4.3 Daily Micro-Ritual: "Sunup & Sundown"
- **Concept**:
  - *Morning (1 min)*: "One intention for my nervous system today."
  - *Evening (1 min)*: "One burden I put down before sleeping."

---

### Pillar 5: Safety, Threat Intelligence & Ethical AI

#### 5.1 Local/Edge Crisis Intent Model (Offline Safety)
- **Concept**: Even if the network drops or server is unreachable, safety triggers must never fail.
- **Feature**: On-device lightweight regex + small embedding model in WebAssembly that detects imminent risk and instantly shows local hotlines (`Línea Vida 0800 0767`, `ASSE 0800 1920`, international crisis directory).

#### 5.2 Gentle "Session De-escalation Wrap-ups"
- **Concept**: Abrupt end-of-session timers can feel traumatic to a vulnerable seeker.
- **Feature**: At minute 8 of 10, the UI softly transitions into grounding and closure:
  - "Take a breath together."
  - "What is one small grounding thing you will do right after you close this screen?"
  - Offers immediate transition to Breathe mode or Grounding exercise.

---

### Pillar 6: Ecosystem, Impact & Community Engagement

#### 6.1 Annual Mental Health Data & Impact Reports (Building on `Report2026.tsx`)
- **Concept**: Aggregated, strictly anonymized public reports on national emotional wellness trends (e.g., Uruguay, Latin America).
- **Feature**: Annual interactive reports tracking topics (loneliness, academic pressure, job uncertainty) by season and hour of the day to inform public health initiatives.

#### 6.2 University & NGO Campus Hubs
- **Concept**: Partnering with universities (e.g., UdelaR, UCU in Uruguay, and regional partners) to train student cohorts as accredited peer listeners.
- **Feature**: Institutional invite codes that allow specific cohorts to join training cohorts while preserving complete individual anonymity.

---

## 📋 Prioritization Matrix (Impact vs Effort)

| Feature | Pillar | User Impact | Tech Complexity | Recommended Phase |
| :--- | :---: | :---: | :---: | :---: |
| **Session De-escalation & Grounding Wrap-up** | Safety / Chat | 🔥 High | 🟢 Low | **Phase 1 (Immediate)** |
| **Somatic Body Map Widget** | Journaling / Room | 🔥 High | 🟡 Medium | **Phase 1 (Immediate)** |
| **Interactive Aura Formation Scenarios** | Listener Training | 🔥 High | 🟡 Medium | **Phase 2 (Next)** |
| **Asynchronous Postcards (Letters)** | Peer Support | 🔥 High | 🟡 Medium | **Phase 2 (Next)** |
| **Silent Together (Parallel Presence)** | Peer Support | 🟡 Medium | 🟢 Low | **Phase 2 (Next)** |
| **Dual-Perspective Self-Compassion Mode** | Journaling | 🟡 Medium | 🟢 Low | **Phase 2 (Next)** |
| **Listener Fatigue Guard & Pods** | Listener Care | 🔥 High | 🟡 Medium | **Phase 3 (Mid-term)** |
| **Local WebAssembly Crisis Interceptor** | Safety | 🔥 High | 🔴 High | **Phase 3 (Mid-term)** |
| **Ambient Soundscape Engine** | Room / Sanctuary | 🟡 Medium | 🟢 Low | **Phase 3 (Mid-term)** |

---

## 🛠️ Implementation Specs for Top 3 Quick Wins

### 1. Session De-escalation Wrap-up (ChatRoom.tsx / ChatTimer.tsx)
- Add a 2-minute soft warning state (`isDeescalating = remainingSeconds <= 120`).
- Display a calm modal/drawer: *"As our 10 minutes come to a close, let's take a deep breath together. What is one gentle thing you'll do for yourself next?"*
- Provide one-click post-chat routing directly to `/breathe` or `/dashboard/room`.

### 2. Somatic Body Map Widget (New Widget in `src/components/echo/room/widgets/`)
- SVG avatar diagram with 5 key zones: Head/Forehead (Overthinking), Throat (Unspoken feelings), Chest/Heart (Anxiety/Heaviness), Gut/Stomach (Stress/Fear), Hands/Shoulders (Tension).
- One-tap somatic check-in saved to daily mood reflections.

### 3. "Dual Perspective" Journal Mode (New Mode in `src/components/echo/journal/modes/`)
- Two-column responsive editor: "The Critic" vs "The Loving Friend".
- Export button to save the friend's response directly to the Memory Shelf.
