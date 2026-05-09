import LegalPage, { LegalList, LegalSection } from "@/components/echo/LegalPage";

const Privacy = () => (
  <LegalPage
    title="Privacy Policy"
    kicker="Plain-language privacy"
    intro="Cor ad Cor is built for sensitive emotional material, so privacy is not a side note. We collect what we need to run the service, keep identity exposure limited, and make sharing a choice wherever the product allows it."
  >
    <LegalSection kicker="01" title="The short version">
      <LegalList>
        <li>We do not sell your personal information.</li>
        <li>We do not run ads based on what you write or say here.</li>
        <li>Your journal is private unless you choose to share an entry, fragment, or summary.</li>
        <li>Chats are visible to the people in the session and may be reviewed for safety, moderation, or abuse prevention.</li>
        <li>Some features send content to trusted service providers, including AI services, so the feature can work.</li>
        <li>Cor ad Cor is peer support, not therapy, emergency care, or a medical record system.</li>
      </LegalList>
    </LegalSection>

    <LegalSection kicker="02" title="Who this policy covers">
      <p>
        This policy applies to Cor ad Cor, including our public pages, accounts, journaling tools, room and reflection features, listener formation tools, chat sessions, Aura, and related safety or moderation systems.
      </p>
      <p>
        When we say "Cor ad Cor," "we," "us," or "our," we mean the people operating this service. When we say "you," we mean a visitor, Seeker, Listener, applicant, or account holder using Cor ad Cor.
      </p>
    </LegalSection>

    <LegalSection kicker="03" title="Information we collect">
      <p>Depending on how you use the service, we may collect:</p>
      <LegalList>
        <li>Account details, such as email address, username, password credentials handled by our authentication provider, role, and account timestamps.</li>
        <li>Profile details, such as name, country, gender, languages, bio, listener topics, listener training status, and listener agreements.</li>
        <li>Content you create, including journal entries, mood reflections, dashboard widgets, memory shelf items, counters, chat requests, session messages, feedback, ratings, and Aura conversations.</li>
        <li>Safety and moderation information, such as flagged messages, crisis-related signals, blocked or reported sessions, moderator notes, and listener evaluation data.</li>
        <li>Technical information, such as device, browser, network, session, error, and security logs that help us keep the service working.</li>
        <li>Email delivery information, such as recipient address, delivery status, unsubscribe status, bounce or complaint signals, and related metadata.</li>
      </LegalList>
    </LegalSection>

    <LegalSection kicker="04" title="Sensitive content">
      <p>
        Cor ad Cor may hold deeply personal writing and conversation. You may choose to write about grief, loneliness, relationships, identity, fear, shame, distress, or other sensitive parts of your life.
      </p>
      <p>
        We treat that material as sensitive personal content. Still, Cor ad Cor is not a clinical provider, therapist, hospital, or emergency service. Please do not use Cor ad Cor as your only place for urgent safety needs. If you or someone else is in immediate danger, contact local emergency services or a crisis line right now.
      </p>
    </LegalSection>

    <LegalSection kicker="05" title="How we use information">
      <p>We use information to:</p>
      <LegalList>
        <li>Create, secure, and maintain your account.</li>
        <li>Provide journaling, reflection, room, breathing, memory shelf, chat, and listener features.</li>
        <li>Match chat requests with available Listeners and maintain session history for participants.</li>
        <li>Train, evaluate, and support Listeners through formation and simulation tools.</li>
        <li>Detect abuse, respond to safety signals, review flagged sessions, and enforce our Terms.</li>
        <li>Send account, verification, transactional, support, and service-related emails.</li>
        <li>Debug, protect, improve, and understand the reliability of Cor ad Cor.</li>
        <li>Comply with legal obligations and protect the rights, safety, and integrity of users and the service.</li>
      </LegalList>
    </LegalSection>

    <LegalSection kicker="06" title="What other people can see">
      <p>
        Cor ad Cor is designed around limited visibility, but it is not a sealed diary in every feature. Visibility depends on what you choose and which feature you use.
      </p>
      <LegalList>
        <li>Your private journal entries, room widgets, mood logs, counters, and memory shelf items are intended for your own account unless you choose to share them.</li>
        <li>If you share a journal entry, summary, or fragment with a Listener, that Listener may see the shared material in the context you selected.</li>
        <li>If you start a chat request, available Listeners may see the topic and title needed to decide whether they can support you.</li>
        <li>In a live chat, the Seeker and Listener in that session can see the messages exchanged.</li>
        <li>Moderators and administrators may review content when needed for safety, abuse prevention, training integrity, support, or legal compliance.</li>
      </LegalList>
    </LegalSection>

    <LegalSection kicker="07" title="AI-assisted features">
      <p>
        Some Cor ad Cor features use AI systems. Aura can reflect messages back to you. Listener advisor tools can suggest possible responses. Journal summary tools can summarize writing you choose to process. Listener formation may use simulated conversations and evaluations.
      </p>
      <p>
        When you use those features, relevant content may be sent to AI service providers so they can generate the response, summary, suggestion, moderation result, or evaluation. Do not put information into an AI-assisted feature unless you are comfortable with that processing.
      </p>
      <p>
        AI output may be incomplete, wrong, or poorly suited to your situation. It should not be treated as therapy, diagnosis, legal advice, medical advice, or emergency support.
      </p>
    </LegalSection>

    <LegalSection kicker="08" title="Service providers">
      <p>
        We rely on trusted providers to host, authenticate, store, email, moderate, analyze, and operate Cor ad Cor. These providers may process information only as needed to provide their services to us, protect the service, comply with law, or support security and reliability.
      </p>
      <p>
        Providers may include hosting and database platforms, authentication services, email infrastructure, error or operational tooling, AI gateways, and AI model providers.
      </p>
    </LegalSection>

    <LegalSection kicker="09" title="Retention and deletion">
      <p>
        We keep information for as long as needed to provide Cor ad Cor, keep accounts secure, support safety reviews, comply with obligations, and maintain operational records. Different kinds of information may be kept for different periods.
      </p>
      <p>
        You may ask us to delete, correct, or export your account information by contacting us from the email address connected to your account. Some records may remain where we need them for security, abuse prevention, legal compliance, backups, or legitimate operational needs.
      </p>
    </LegalSection>

    <LegalSection kicker="10" title="Security">
      <p>
        We use technical and organizational safeguards intended to protect personal information, including account authentication, database access controls, row-level access rules, and limited administrative access. No online service can promise perfect security, especially for highly sensitive personal writing.
      </p>
      <p>
        Please use a strong password, protect your email account, and avoid sharing account access with anyone else.
      </p>
    </LegalSection>

    <LegalSection kicker="11" title="Children and age limits">
      <p>
        Cor ad Cor is intended for people who are at least 18 years old, unless a future consent-based flow is specifically made available. If we learn that a child has created an account without the required permission, we may delete the account and related information.
      </p>
    </LegalSection>

    <LegalSection kicker="12" title="Your rights and choices">
      <p>
        Depending on where you live, you may have rights to access, correct, delete, restrict, object to, or receive a copy of certain personal information. We will honor applicable privacy rights and explain if a request cannot be completed.
      </p>
      <p>
        You can also choose what to share in the product: whether to write privately, whether to share a journal fragment, whether to start a chat, and whether to use AI-assisted features.
      </p>
    </LegalSection>

    <LegalSection kicker="13" title="Changes and contact">
      <p>
        We may update this policy as Cor ad Cor changes. If an update is material, we will take reasonable steps to make it visible in the product or by email.
      </p>
      <p>
        Questions or requests can be sent to <a href="mailto:cor@coradcor.org" className="text-foreground underline underline-offset-4">cor@coradcor.org</a>.
      </p>
    </LegalSection>
  </LegalPage>
);

export default Privacy;
