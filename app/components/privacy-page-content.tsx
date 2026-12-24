import {
  LegalArticle,
  LegalLink,
  LegalPolicyHero,
  LegalPolicyShell,
  LegalSection,
  LegalTable,
} from "@/app/components/legal-policy-layout";

export function PrivacyPageContent() {
  return (
    <>
      <LegalPolicyHero
        id="privacy-heading"
        title="Privacy Policy"
        status="Linguatude website and app"
        version="20 December 2026"
      />

      <LegalArticle>
        <p className="text-pretty text-base leading-7 text-[#4b5563] sm:text-lg sm:leading-8">
          This policy explains what information Linguatude collects, how we use
          it, who we share it with, and the choices you have. Linguatude is
          provided by Skyen Systems. If you have questions, email{" "}
          <LegalLink href="mailto:support@linguatude.com">
            support@linguatude.com
          </LegalLink>
          .
        </p>

        <LegalSection id="pp-1" title="1. Information we collect">
          <p>
            <strong>Account details:</strong> your name and email address, and
            your password if you sign up with email. Passwords are handled by
            Firebase Authentication and we never see them in plain text. If you
            use Sign in with Apple or Google, we receive the name and email
            address that service shares with us.
          </p>
          <p>
            <strong>Study profile:</strong> the exam you are preparing for,
            whether you have taken it before, an optional previous score, an
            optional target score and test date, your daily study time, study
            days and focus preference.
          </p>
          <p>
            <strong>Your practice work:</strong> your answers, essays and other
            written answers, and voice recordings of your spoken answers.
          </p>
          <p>
            <strong>Messages:</strong> questions you send to Ayra, scoring
            concerns and Ayra replies you report, and emails you send to
            support.
          </p>
          <p>
            <strong>Results and progress:</strong> scores and feedback,
            diagnostic and mock results, estimated scores, skill progress,
            streaks and activity.
          </p>
          <p>
            <strong>Subscription status:</strong> your plan for each exam and
            its dates. Website payments are processed by Stripe. App Store and
            Google Play payments are processed by Apple or Google. We do not
            receive your full card details.
          </p>
          <p>
            <strong>Device and browser information:</strong> a device
            identifier, device type, time zone, and the last time the device was
            active. We use this to limit accounts to 3 devices.
          </p>
          <p>
            <strong>Website use:</strong> Google Analytics may record pages and
            features used, after the cookie choice required on this website. We
            do not show ads on Linguatude, and we do not sell your personal
            information.
          </p>
        </LegalSection>

        <LegalSection id="pp-2" title="2. How we use your information">
          <p>We use this information to create and secure your account, provide practice, score answers, build your study plan, manage your plan and allowance, send account emails, answer support requests and scoring concerns, understand how Linguatude is used, prevent abuse, and meet legal obligations.</p>
        </LegalSection>

        <LegalSection id="pp-3" title="3. AI scoring and Ayra">
          <p>
            Speaking and Writing answers are scored by artificial intelligence.
            We send your written answer, or the text of your recording, to
            OpenAI, and your voice recording to Deepgram to turn speech into
            text. Questions you send to Ayra are sent to OpenAI to generate a
            reply. These providers process the data only to provide this
            service. We ask for your permission before the first spoken or
            written answer, or the first Ayra message, is sent.
          </p>
          <p>
            Scores and feedback are estimates made by Linguatude. They are not
            official PTE Academic or IELTS results.
          </p>
        </LegalSection>

        <LegalSection id="pp-4" title="4. Who we share information with">
          <LegalTable
            headers={["Provider", "What for"]}
            rows={[
              [
                "Google (Firebase and Google Cloud)",
                "Sign-in, database, file storage, cloud functions, security checks, and Google Analytics.",
              ],
              [
                "OpenAI",
                "AI scoring of written and transcribed answers, practice content, and Ayra replies.",
              ],
              ["Deepgram", "Turning voice recordings into text for scoring."],
              [
                "Stripe",
                "Website subscription payments, trials, and the billing portal.",
              ],
              [
                "Apple and Google",
                "Sign in with Apple, and App Store or Google Play subscriptions bought in the app.",
              ],
              [
                "Resend",
                "Account emails such as verification, password reset, and data export.",
              ],
            ]}
          />
        </LegalSection>

        <LegalSection id="pp-5" title="5. Where information is stored">
          <p>
            Your information is stored on Google Cloud servers and processed by
            the providers above, which may be outside your country, including in
            the United States.
          </p>
        </LegalSection>

        <LegalSection id="pp-6" title="6. How long we keep it">
          <p>
            Voice recordings are kept for up to 90 days, then deleted. The
            transcript, scores and feedback stay in your history. Data export
            files are deleted 7 days after they are created. Other account data
            is kept while you keep your account.
          </p>
        </LegalSection>

        <LegalSection id="pp-7" title="7. Your choices and rights">
          <p>
            In Account, open Privacy &amp; data to download your data, change
            personalised practice, or delete your account. Deleting your account
            does not cancel a subscription. Cancel a website subscription in
            billing, and cancel an App Store or Google Play subscription in that
            store. See our{" "}
            <LegalLink href="/data-account-deletion-policy">
              Data &amp; Account Deletion Policy
            </LegalLink>
            .
          </p>
          <p>
            Cookie choices for this website are explained in the{" "}
            <LegalLink href="/cookie-policy">cookie notice</LegalLink>.
          </p>
        </LegalSection>

        <LegalSection id="pp-8" title="8. Security">
          <p>
            We protect your information with encryption in transit, access
            controls, and security rules that stop one learner from seeing
            another learner&apos;s data.
          </p>
        </LegalSection>

        <LegalSection id="pp-9" title="9. Children">
          <p>
            Linguatude is not directed to children under 13. If you are under
            the age of consent where you live, use Linguatude only with
            permission from a parent or guardian.
          </p>
        </LegalSection>

        <LegalSection id="pp-10" title="10. Changes and contact">
          <p>
            We may update this policy. The date at the top shows when it was
            last updated. Privacy requests:{" "}
            <LegalLink href="mailto:support@linguatude.com">
              support@linguatude.com
            </LegalLink>
            . Billing matters:{" "}
            <LegalLink href="mailto:billing@linguatude.com">
              billing@linguatude.com
            </LegalLink>
            .
          </p>
        </LegalSection>
      </LegalArticle>
    </>
  );
}

export function PrivacyPolicyPageShell() {
  return (
    <LegalPolicyShell>
      <PrivacyPageContent />
    </LegalPolicyShell>
  );
}
