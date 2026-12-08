import type { Metadata } from 'next';
import LegalPage, { LegalLink, LegalSection } from '@/components/legal/LegalPage';
import { LISTING_LIFETIME_DAYS } from '@/lib/api/marketplace-cleanup';

export const metadata: Metadata = {
  title: 'Privacy Policy • Briar Chapel Connect',
  description: 'What Briar Chapel Connect collects, who can see it, and how to remove it',
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 7, 2026"
      intro={
        <p>
          Briar Chapel Connect is a community website run by neighbors in Briar Chapel, Chapel
          Hill, North Carolina. It is an independent project, not affiliated with the Briar Chapel
          Community Association or the community&apos;s developer. This page explains, in plain
          language, what we collect, who can see it, and how to remove it.
        </p>
      }
    >
      <LegalSection title="What we collect">
        <ul>
          <li>
            <strong>Your account.</strong> When you sign up with an email address or with Google,
            your name, email address, profile picture and sign-in history are stored by Clerk, the
            service that runs our sign-in. We never see or store your password.
          </li>
          <li>
            <strong>What you post.</strong> Marketplace listings (with their photos, price,
            condition, location and any contact details you choose to include), comments and their
            photos, groups and group posts, polls, sign-up sheets, events, news posts, and service
            provider reviews and recommendations.
          </li>
          <li>
            <strong>Support messages.</strong> If you use the{' '}
            <LegalLink href="/support">Support</LegalLink> form, we receive your name, email
            address and message by email so we can reply.
          </li>
          <li>
            <strong>Basic technical records.</strong> Like any website, the services we run on keep
            short-lived logs, such as IP addresses and browser types, for security and to fix
            problems.
          </li>
        </ul>
        <p>
          We do <strong>not</strong> use advertising or analytics trackers, we do not track your
          location, and we never handle payments.
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          We use only the cookies needed to keep you signed in. Your light or dark mode choice is
          saved in your own browser. Nothing is used to follow you around the web.
        </p>
      </LegalSection>

      <LegalSection title="Who can see what">
        <ul>
          <li>
            <strong>Anyone, even signed out:</strong> marketplace listings (including any contact
            details you add to a listing), events, public groups and their discussions, the service
            provider directory and its reviews, and comments on any of these.
          </li>
          <li>
            <strong>Signed-in members only:</strong> the News feed and its comments.
          </li>
          <li>
            <strong>Group members only:</strong> private groups and everything posted in them.
          </li>
          <li>
            <strong>Your name</strong> (your username, or your first and last name) appears next to
            what you post. <strong>Your email address is never shown</strong> to other members.
          </li>
          <li>
            <strong>Site administrators</strong> can see the member list, including email
            addresses, and can remove posts to keep the site safe.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="How we use it">
        <ul>
          <li>To run the site and show what you post to the people it is meant for.</li>
          <li>
            To send you emails about your own activity: a new comment on your listing, a listing
            about to expire, or a reply to something you sent us. We do not send newsletters or
            marketing.
          </li>
          <li>To keep the site safe: moderating posts and preventing spam and abuse.</li>
        </ul>
        <p>
          We <strong>never sell</strong> your information or share it with advertisers.
        </p>
      </LegalSection>

      <LegalSection title="Services we rely on">
        <p>
          A few companies store or process information for us, only to run the site:
        </p>
        <ul>
          <li><strong>Clerk</strong>: accounts and sign-in.</li>
          <li><strong>Google</strong>: only if you choose &ldquo;Sign in with Google.&rdquo;</li>
          <li><strong>Supabase</strong>: our database, which holds your posts.</li>
          <li><strong>Cloudflare</strong>: photo storage and our web address.</li>
          <li><strong>Resend</strong>: delivers our emails.</li>
          <li>Our website hosting provider, which serves the site itself.</li>
        </ul>
        <p>Your information may be stored on servers in the United States.</p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <ul>
          <li>
            Marketplace listings are removed automatically {LISTING_LIFETIME_DAYS} days after they
            are posted, together with their photos and comments.
          </li>
          <li>You can delete your own listings, comments and reviews at any time.</li>
          <li>Everything else stays until you delete it, an administrator removes it, or you ask us to.</li>
          <li>Deleted information may remain in backups for a short time before it is gone for good.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Your choices">
        <ul>
          <li>
            Update your name, email or photo, or delete your account, from your account menu in the
            top corner of the site (<strong>Manage account</strong>).
          </li>
          <li>
            Deleting your account does not automatically remove what you posted. Delete your posts
            first, or ask us through <LegalLink href="/support">Support</LegalLink> and we will
            remove them for you.
          </li>
          <li>
            You can also ask us for a copy of your information, or to correct or delete it, through{' '}
            <LegalLink href="/support">Support</LegalLink>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          You must be 13 or older to create an account, and members under 18 need a parent or
          guardian&apos;s permission. We do not knowingly collect information from children under
          13; if you believe a child under 13 has signed up, tell us through{' '}
          <LegalLink href="/support">Support</LegalLink> and we will delete the account.
        </p>
      </LegalSection>

      <LegalSection title="Changes to this policy">
        <p>
          If we change this policy, we will update the date at the top of this page, and we will
          post a notice on the site for any significant change.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions or requests about your information? Reach us through the{' '}
          <LegalLink href="/support">Support</LegalLink> page. See also our{' '}
          <LegalLink href="/terms">Terms of Use</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
