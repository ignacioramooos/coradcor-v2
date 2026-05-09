import LegalPage, { LegalList, LegalSection } from "@/components/echo/LegalPage";

const Terms = () => (
  <LegalPage
    title="Terms of Service"
    kicker="The agreement"
    intro="These Terms explain the ground rules for using Cor ad Cor. They are written for a service where people may bring tender, private, or difficult material, so the core obligation is simple: use the space with care."
  >
    <LegalSection kicker="01" title="Acceptance">
      <p>
        By creating an account, visiting, or using Cor ad Cor, you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use the service.
      </p>
      <p>
        If you use Cor ad Cor on behalf of another person or organization, you confirm that you have authority to accept these Terms for them.
      </p>
    </LegalSection>

    <LegalSection kicker="02" title="What Cor ad Cor is">
      <p>
        Cor ad Cor is a peer-support and reflection service. It may include journaling, mood reflection, personal room tools, breathing tools, memory shelf features, anonymous or limited-identity chat, Listener formation, moderation, and AI-assisted reflection or training tools.
      </p>
      <p>
        Cor ad Cor is not therapy, medical care, psychiatric care, legal advice, crisis counseling, diagnosis, treatment, or an emergency service. Listeners are not acting as clinicians. AI features are not clinicians either.
      </p>
    </LegalSection>

    <LegalSection kicker="03" title="Emergencies and crisis situations">
      <p>
        Do not use Cor ad Cor as your only support if you or someone else may be in immediate danger. If there is an emergency, contact your local emergency number, a crisis hotline, or another qualified urgent support resource immediately.
      </p>
      <p>
        We may show crisis information, flag content, limit a session, or take other safety steps when we detect serious risk, but we cannot guarantee intervention, monitoring, response time, or rescue.
      </p>
    </LegalSection>

    <LegalSection kicker="04" title="Eligibility">
      <p>
        You must be at least 18 years old to use Cor ad Cor unless we provide a specific consent-based option in the future. By using the service, you confirm that you meet this requirement and that the information you provide is accurate.
      </p>
    </LegalSection>

    <LegalSection kicker="05" title="Your account">
      <LegalList>
        <li>You are responsible for keeping your login credentials secure.</li>
        <li>You may not impersonate someone else, create accounts to evade moderation, or misrepresent your role.</li>
        <li>You should keep your account information reasonably accurate, especially your email address.</li>
        <li>You are responsible for activity that happens through your account unless it is caused by a security failure on our side.</li>
      </LegalList>
    </LegalSection>

    <LegalSection kicker="06" title="Anonymity and identity">
      <p>
        Cor ad Cor is designed to reduce identity exposure, not to make absolute anonymity promises. Other users may know the username, role, language, topic, profile details, or session information needed for a feature to work.
      </p>
      <p>
        Do not pressure anyone to reveal personal identifying information. Do not share another user's identity, messages, journal fragments, or session details outside Cor ad Cor without their explicit permission.
      </p>
    </LegalSection>

    <LegalSection kicker="07" title="Your content">
      <p>
        You keep ownership of the writing, messages, profile material, feedback, and other content you create in Cor ad Cor.
      </p>
      <p>
        You give us permission to host, store, display, transmit, moderate, process, and use your content as needed to provide, protect, troubleshoot, and improve the service. This includes showing shared content to the people you chose to share it with and processing content through service providers when a feature requires it.
      </p>
      <p>
        You are responsible for the content you submit. Please do not submit content that you do not have the right to share.
      </p>
    </LegalSection>

    <LegalSection kicker="08" title="Community rules">
      <p>Cor ad Cor is a quiet place. You agree not to:</p>
      <LegalList>
        <li>Harass, threaten, shame, exploit, stalk, or target another person.</li>
        <li>Ask for or pressure someone to share private contact details, sexual content, money, passwords, location, or identifying information.</li>
        <li>Use the service for dating, solicitation, advertising, recruiting, spam, scams, or political or commercial campaigns.</li>
        <li>Give medical, legal, financial, or emergency instructions as if you are a qualified professional.</li>
        <li>Encourage self-harm, violence, abuse, eating-disorder behavior, illegal activity, or evasion of safety systems.</li>
        <li>Upload malware, attack the service, scrape data, reverse engineer restricted systems, or interfere with availability.</li>
        <li>Use AI or automation to impersonate a real Listener or overwhelm the service.</li>
      </LegalList>
    </LegalSection>

    <LegalSection kicker="09" title="Listener responsibilities">
      <p>
        If you apply for or act as a Listener, you agree to follow the Listener formation principles: listen before responding, avoid fixing or diagnosing, respect boundaries, protect confidentiality, and escalate or end sessions when safety requires it.
      </p>
      <p>
        Listener access is a privilege, not a right. We may review formation progress, simulations, session conduct, flags, ratings, and feedback. We may pause, limit, or remove Listener access if we believe it is needed for user safety or service integrity.
      </p>
    </LegalSection>

    <LegalSection kicker="10" title="AI-assisted features">
      <p>
        Cor ad Cor may use AI to generate reflections, summaries, moderation results, Listener suggestions, or training simulations. AI output can be inaccurate, incomplete, biased, or inappropriate for your situation.
      </p>
      <p>
        You agree not to treat AI output as professional advice, diagnosis, emergency support, or a substitute for your own judgment. Listeners must adapt any AI suggestions in their own words and remain responsible for what they send.
      </p>
    </LegalSection>

    <LegalSection kicker="11" title="Moderation and enforcement">
      <p>
        We may review, flag, restrict, remove, or preserve content when we believe it may violate these Terms, threaten safety, compromise Listener integrity, create legal risk, or harm Cor ad Cor or its users.
      </p>
      <p>
        We may suspend, limit, or terminate accounts; end sessions; restrict Listener access; block abusive behavior; or cooperate with lawful requests where required. We are not obligated to monitor everything, and we do not promise that harmful content will always be detected.
      </p>
    </LegalSection>

    <LegalSection kicker="12" title="No guarantees">
      <p>
        We want Cor ad Cor to feel humane and reliable, but the service is provided on an "as is" and "as available" basis. We do not guarantee that it will be uninterrupted, error-free, perfectly secure, available in every location, or suitable for every emotional or personal situation.
      </p>
      <p>
        We do not guarantee the quality, availability, identity, accuracy, or conduct of any user, Listener, AI system, or third-party service.
      </p>
    </LegalSection>

    <LegalSection kicker="13" title="Limitation of liability">
      <p>
        To the fullest extent allowed by law, Cor ad Cor and the people who operate it will not be liable for indirect, incidental, special, consequential, exemplary, or punitive damages, or for lost data, lost profits, emotional distress, personal injury, or harm arising from reliance on peer or AI responses, except where the law does not allow such limits.
      </p>
      <p>
        Some places do not allow certain liability limits. Where local law gives you rights these Terms cannot limit, those rights control.
      </p>
    </LegalSection>

    <LegalSection kicker="14" title="Changes to the service or Terms">
      <p>
        Cor ad Cor will change over time. We may add, remove, pause, or alter features, eligibility rules, safety systems, AI tools, or Listener requirements.
      </p>
      <p>
        We may update these Terms. If a change is material, we will take reasonable steps to make it visible in the product or by email. Continuing to use Cor ad Cor after updated Terms take effect means you accept the updated Terms.
      </p>
    </LegalSection>

    <LegalSection kicker="15" title="Contact">
      <p>
        Questions about these Terms can be sent to <a href="mailto:cor@coradcor.org" className="text-foreground underline underline-offset-4">cor@coradcor.org</a>.
      </p>
    </LegalSection>
  </LegalPage>
);

export default Terms;
