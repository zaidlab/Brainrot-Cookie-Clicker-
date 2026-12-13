export type LegalDocumentId =
  | 'privacy_policy'
  | 'terms_of_service'
  | 'eula'
  | 'data_disclosure';

export interface LegalSection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

export interface LegalDocumentDefinition {
  readonly id: LegalDocumentId;
  readonly title: string;
  readonly updatedLabel: string;
  readonly reviewNote: string;
  readonly sections: readonly LegalSection[];
}

export interface DataAuditRow {
  readonly category: string;
  readonly whereStored: string;
  readonly purpose: string;
  readonly required: string;
}

export const DATA_DISCLOSURE_AUDIT_ROWS: readonly DataAuditRow[] = [
  {
    category: 'Game Progress Save',
    whereStored: 'On-device Local Storage (brainrot_cookie_clicker_save_v2)',
    purpose:
      'Saves cookies, buildings, upgrades, Crumb Dex, settings, and bakery customization locally on your device.',
    required: 'Essential for gameplay',
  },
  {
    category: 'Age Eligibility & Consent Record',
    whereStored:
      'On-device Local Storage (brainrot_privacy_consent_v1) + optional Cloud Firestore userPrivacyProfiles when signed in',
    purpose:
      'Stores only your age eligibility band (13+ or under 13), policy version, and consent timestamps. Birth month and year are discarded immediately and never stored.',
    required: 'Essential for compliance',
  },
  {
    category: 'Optional Google Sign-In Account',
    whereStored: 'Firebase Authentication (13+ users only)',
    purpose:
      'Verifies identity for optional community quote submissions, upvotes, public bakery cards, and Great Brainrot Bakeoff entries. Your email address is never shown publicly.',
    required: 'Optional (13+ only)',
  },
  {
    category: 'Optional Community & Bakeoff Records',
    whereStored:
      'Cloud Firestore (communityQuotes, quoteVotes, quoteReports, publicBakeries, bakeryStamps, weeklySnapshots, bakeoffEntries)',
    purpose:
      'Stores player-submitted quotes (pending moderation), opt-in public bakery showcase cards, preset reaction stamps, and seasonal Bakeoff scores.',
    required: 'Optional (13+ only)',
  },
  {
    category: 'Optional Rewarded Sponsor Breaks',
    whereStored: 'On-device cooldown timer (brainrot_ad_cooldowns_v1)',
    purpose:
      'Tracks cooldowns for optional rewarded sponsor boosts. External portal/AdSense adapters only activate when configured and explicitly consented by eligible 13+ players.',
    required: 'Optional (Opt-in, 13+ only)',
  },
  {
    category: 'Third-Party Analytics & Tracking SDKs',
    whereStored: 'None installed',
    purpose:
      'No third-party analytics SDKs (such as Google Analytics or Mixpanel) are installed. Optional first-party gameplay counters stay off until enabled and never collect personal information.',
    required: 'Optional (Off by default)',
  },
  {
    category: 'Storefront & Real-Money Billing',
    whereStored: 'Not active in current preview build',
    purpose:
      'The Bakery Store is currently in preview mode with no live charges. When Stage 5 billing activates, purchases will use server-verified Google Play Billing (Android TWA) or Stripe Checkout (Web) without storing raw card numbers.',
    required: 'Optional (Future Stage 5)',
  },
];

export const LEGAL_DOCUMENTS: Readonly<
  Record<LegalDocumentId, LegalDocumentDefinition>
> = {
  privacy_policy: {
    id: 'privacy_policy',
    title: 'Privacy Policy',
    updatedLabel: 'Policy Version 2026.1',
    reviewNote:
      'Accurate reflection of current app behavior. Requires legal counsel review and publisher contact details before commercial store release.',
    sections: [
      {
        heading: '1. What We Actually Collect',
        paragraphs: [
          'Brainrot Cookie Clicker is designed to work primarily offline on your device. Your bakery save state, audio preferences, and theme settings are stored locally in your browser or app storage.',
          'Before any online account, social board, optional rewarded sponsor break, or storefront features are unlocked, we run a neutral age-eligibility check. We evaluate your entered birth month and year on your device, immediately discard them, and keep only an eligibility band (13+ or under 13).',
        ],
      },
      {
        heading: '2. Optional Cloud Accounts & Community Features (13+)',
        paragraphs: [
          'If you are 13 or older and choose to sign in with Google via Firebase Authentication, we use your account ID and verified email status to protect moderation queues, prevent duplicate votes, and link optional public bakery cards or Great Brainrot Bakeoff entries. Your email address is never published to other players.',
          'You can remove your public bakery card at any time, or permanently delete your cloud account and associated Firestore records directly inside Settings.',
        ],
      },
      {
        heading: '3. Children’s Privacy',
        paragraphs: [
          'Online accounts, community quote submissions, public leaderboards, optional rewarded ads, optional analytics, and real-money store purchases are restricted to players aged 13 and older (or the higher digital age of consent required in your region). We do not knowingly collect personal information from children under 13.',
        ],
      },
      {
        heading: '4. Analytics, Ads & Your Choices',
        paragraphs: [
          'No third-party advertising trackers or third-party analytics SDKs are installed by default. Optional rewarded sponsor boosts and optional first-party non-PII gameplay metrics are controlled individually in Privacy & Consent Settings and can be revoked at any time.',
        ],
      },
      {
        heading: '5. Account & Data Deletion',
        paragraphs: [
          'You may delete your local save data or permanently delete your cloud account and associated records inside Settings -> Privacy & Data Management. Before publishing on Google Play, an external web deletion portal URL must also be listed in the Play Console Data Safety form.',
        ],
      },
    ],
  },
  terms_of_service: {
    id: 'terms_of_service',
    title: 'Terms of Service',
    updatedLabel: 'Version 2026.1',
    reviewNote:
      'Draft terms aligned with current gameplay and planned ethical storefront. Requires publisher legal review before commercial launch.',
    sections: [
      {
        heading: '1. Eligibility & Acceptable Play',
        paragraphs: [
          'Brainrot Cookie Clicker online features require players to meet the minimum age threshold (13+, or the applicable digital age of consent in your jurisdiction).',
          'Community quote submissions and bakery names must remain free of harassment, hate speech, personal information, external links, or spam. Moderators may reject or remove content that violates these rules.',
        ],
      },
      {
        heading: '2. Virtual Items & Fair Play',
        paragraphs: [
          'Virtual cookies, cosmetics, titles, and future store items have no cash value and cannot be transferred outside the game. Paid boosters (when enabled in a future release) are strictly capped and excluded from competitive seasonal leaderboards.',
        ],
      },
      {
        heading: '3. Service Changes & Termination',
        paragraphs: [
          'We may adjust game balance, rotate seasonal events, or suspend accounts that attempt to exploit community boards or manipulate leaderboard data.',
        ],
      },
    ],
  },
  eula: {
    id: 'eula',
    title: 'End User License Agreement (EULA)',
    updatedLabel: 'Version 2026.1',
    reviewNote:
      'Standard consumer software license draft. Requires publisher legal counsel review before commercial distribution.',
    sections: [
      {
        heading: '1. Limited Personal License',
        paragraphs: [
          'You are granted a personal, non-exclusive, non-transferable, revocable license to access and play Brainrot Cookie Clicker for non-commercial entertainment on supported web and Android devices.',
        ],
      },
      {
        heading: '2. Restrictions',
        paragraphs: [
          'You may not reverse-engineer server billing verification, bypass age-eligibility controls, automate fraudulent submissions to community boards, or redistribute game assets commercially without written permission.',
        ],
      },
      {
        heading: '3. Platform Store Terms',
        paragraphs: [
          'If you install Brainrot Cookie Clicker through Google Play or another app marketplace, your purchases and refund rights for digital goods made through that store are also governed by that platform’s billing policies.',
        ],
      },
    ],
  },
  data_disclosure: {
    id: 'data_disclosure',
    title: 'Data Collection Disclosure',
    updatedLabel: 'Live Codebase Audit (2026.1)',
    reviewNote:
      'Every row below corresponds directly to active code in this build. Nothing is hidden or fabricated.',
    sections: [
      {
        heading: 'Transparent SDK & Storage Inventory',
        paragraphs: [
          'This disclosure reflects the exact storage keys, cloud services, and adapters currently present in Brainrot Cookie Clicker.',
        ],
      },
    ],
  },
};
