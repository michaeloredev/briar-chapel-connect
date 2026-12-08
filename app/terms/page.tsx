import type { Metadata } from 'next';
import LegalPage, { LegalLink, LegalSection } from '@/components/legal/LegalPage';
import { LISTING_LIFETIME_DAYS } from '@/lib/api/marketplace-cleanup';

export const metadata: Metadata = {
  title: 'Terms of Use • Briar Chapel Connect',
  description: 'The ground rules for using Briar Chapel Connect',
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="December 7, 2026"
      intro={
        <p>
          Briar Chapel Connect is a volunteer-run website for Briar Chapel neighbors to buy and
          sell, share events, find local services and start groups. It is an independent project,
          not affiliated with the Briar Chapel Community Association or the community&apos;s
          developer. By using the site you agree to these terms, so please read them.
        </p>
      }
    >
      <LegalSection title="Your account">
        <ul>
          <li>
            You must be 13 or older to create an account. If you are under 18, you need a parent or
            guardian&apos;s permission, and they should be part of any sale or meetup.
          </li>
          <li>Use your real name or a name your neighbors would recognize, and keep one account per person.</li>
          <li>You are responsible for what happens under your account, so keep your sign-in secure.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Be a good neighbor">
        <p>Do not post anything that:</p>
        <ul>
          <li>harasses, threatens, bullies or demeans anyone, or attacks people for who they are;</li>
          <li>shares someone else&apos;s private information without their permission;</li>
          <li>pretends to be someone else, or misleads people;</li>
          <li>is spam, a scam, or repeated advertising;</li>
          <li>is sexually explicit, violent, or otherwise inappropriate for a neighborhood site;</li>
          <li>
            offers anything illegal, unsafe or recalled, including weapons, drugs, alcohol, tobacco
            or live animals for sale; or
          </li>
          <li>uses photos or text you do not have the right to share.</li>
        </ul>
      </LegalSection>

      <LegalSection title="What you post">
        <p>
          You own what you post. By posting, you let us store it and show it on the site to the
          people it is meant for, which is all we use it for. You are responsible for what you
          post, so make sure it is accurate and that you have the right to share it.
        </p>
      </LegalSection>

      <LegalSection title="Moderation">
        <p>
          Administrators may remove any post, or suspend or close any account, that breaks these
          terms or that they believe puts neighbors or the site at risk. Marketplace listings are
          removed automatically after {LISTING_LIFETIME_DAYS} days. If you see something that
          should not be here, tell us through <LegalLink href="/support">Support</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection title="Buying and selling">
        <p>
          The marketplace is a place for neighbors to find each other. We are not part of any sale:
          we do not handle payments, check items, or vet buyers and sellers. Any deal is between you
          and the other person. Meet in a public place when you can, inspect items before you pay,
          and trust your instincts.
        </p>
      </LegalSection>

      <LegalSection title="Service providers and reviews">
        <p>
          The service provider directory is shared for your information. A listing is not an
          endorsement, and we do not license, insure or check the providers. Reviews are the
          personal opinions of the members who wrote them. Please only review a provider you
          have actually used, and do not review your own business or one you are connected to.
        </p>
      </LegalSection>

      <LegalSection title="Events and groups">
        <p>
          Events and groups are organized by members, not by us. The people who run them are
          responsible for them, and you take part at your own risk.
        </p>
      </LegalSection>

      <LegalSection title="No guarantees">
        <p>
          The site is provided &ldquo;as is&rdquo; by volunteers. We do our best to keep it running
          and accurate, but we cannot promise it will always be available, error-free, or that
          what members post is correct.
        </p>
      </LegalSection>

      <LegalSection title="Limits on our responsibility">
        <p>
          To the fullest extent the law allows, Briar Chapel Connect and the people who run it are
          not responsible for any loss or harm that comes from using the site, from anything a
          member posts, or from dealings between members, including sales, services and events.
        </p>
      </LegalSection>

      <LegalSection title="Leaving">
        <p>
          You can stop using the site and delete your account at any time from your account menu.
          See our <LegalLink href="/privacy">Privacy Policy</LegalLink> for what happens to your
          information when you do.
        </p>
      </LegalSection>

      <LegalSection title="Changes to these terms">
        <p>
          We may update these terms as the site grows. We will change the date at the top of this
          page and post a notice on the site for any significant change. Using the site after a
          change means you accept the new terms.
        </p>
      </LegalSection>

      <LegalSection title="Governing law">
        <p>These terms are governed by the laws of the State of North Carolina.</p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about these terms? Reach us through the{' '}
          <LegalLink href="/support">Support</LegalLink> page.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
