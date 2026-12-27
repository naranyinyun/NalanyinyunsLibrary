# Privacy Policy

## Scope

This Privacy Policy applies to all services provided by Nalanyinyun's Library.
This Privacy Policy takes effect on December 18, 2026.

## Data Collected and Processing Methods

### 1. Basic Access, Security Protection, and Anonymous Analytics

The access and operational data collected by this site comes from a self-hosted Umami Analytics instance deployed on Vercel (cookie-free anonymous analytics, with statistical data stored in a database hosted by Neon), Vercel CDN, and Cloudflare (DNS and static asset hosting). For details, please refer to the privacy policies of the relevant third-party and infrastructure service providers.

This data is **necessary for the normal operation and security protection of the website**, including but not limited to:

- Access time, visited path, and referrer
- Anonymized statistics for country and region
- Device type, operating system, browser type, and website client performance metrics
- CDN technical metrics and DNS technical metrics
- Temporary IP addresses required for network transmission and security protection (processed only by infrastructure providers such as Vercel CDN and Cloudflare during request delivery and abuse prevention; **our self-hosted Umami Analytics only uses IP addresses transiently during request processing to generate anonymized session identifiers and determine approximate country/region, and does not store raw IP addresses in the database**, using cookie-free mechanisms such as `x-umami-cache` for deduplication)

### 2. Cookies and Local Storage

This site does **not** use any cookies for cross-site tracking or advertising. It only uses browser local storage (`localStorage`) and PWA Service Worker caching to save your theme preferences (`theme` / `hue`), dismissed notice state (`notification-dismissed-*`), and offline reading resources. This data remains on your local device.

### 3. Email Subscription Service

This site provides both an on-site subscription form and a Tally-based subscription form. These services are provided by the third-party and infrastructure providers listed below. The following data is limited to information relevant to this site:

- Vercel (including Vercel BotID): Processes submissions made through the on-site email subscription form and detects automated bot abuse through Vercel BotID (applied only to the subscription endpoint)
- Tally: Email address **voluntarily entered** by the user through the Tally form
- Cloudflare Workers: Acts as a forwarding channel for the Tally form. The code associated with this site neither collects nor persistently stores any data
- Resend: Email address **voluntarily entered** by the user, email delivery status, subscription status, and unsubscription status

Except for anonymized website analytics data stored in a database hosted by Neon and email subscription information stored in Resend (and Tally), this site does not persistently store any of the data described above.

### 4. Third-Party Embedded Resources and External Content

- **Self-hosted fonts**: Chinese serif fonts on this site are self-hosted via our own Cloudflare R2 storage (`mirrors.nalanyinyun.work`) and do not trigger requests to third-party font CDNs.
- **GitHub repository cards**: Some posts and the Link Exchange page contain dynamically loaded GitHub repository cards. When viewing those pages, your browser sends requests directly to `api.github.com` (with `referrerPolicy: "no-referrer"`) and loads the repository owner's avatar. GitHub may process your IP address and basic browser information during these requests.
- **External avatars on Link Exchange**: The Link Exchange page loads avatar images directly from third-party sites, which causes your browser to send requests to those sites or their CDNs.
- **Link Exchange submissions**: If you voluntarily submit a link exchange request via a GitHub Pull Request, the site name, URL, description, and avatar URL you provide will be publicly visible on GitHub and on this site's Link Exchange page.

## Legal Basis for Processing

For users in the European Union, we process data on the following legal bases under the GDPR:

- **Legitimate interests (Article 6(1)(f) GDPR)**: Ensuring normal website operation and security protection, including bot abuse prevention, and providing cookie-free anonymous analytics.
- **Explicit consent (Article 6(1)(a) GDPR)**: Providing the email subscription service. You may withdraw your consent at any time via the unsubscribe link at the bottom of our emails or by contacting us.

## Data Retention

- **Anonymous analytics data**: Stored in a database hosted by Neon without personally identifiable information, retained only as needed for site operation and analysis or periodically deleted.
- **Email subscription data**: Retained until you unsubscribe or contact us to request deletion.
- **Infrastructure logs**: Retained according to the policies of the relevant third-party and infrastructure service providers.

## Cross-Border Data Transfers

For users in the European Union or European Economic Area, third-party service providers used by this site may process relevant data outside the EU/EEA.

Such cross-border transfers will be conducted in accordance with applicable Chapter V GDPR requirements, including but not limited to European Commission adequacy decisions (Article 45) or appropriate safeguards (Article 46), such as Standard Contractual Clauses (SCC).

The applicable transfer mechanism depends on the relevant provider, data processing relationship, and actual data flows.

- United States: Website access, website analytics (self-hosted Umami Analytics hosted on Vercel and Neon), bot protection (Vercel BotID), and email subscription (Resend)
- Belgium: Email subscription (Tally)

If this site does not comply with the cross-border data transfer laws applicable in your jurisdiction, please leave this site.

This site processes access and subscription data in accordance with applicable data protection laws. For data involving cross-border transfers, it will adopt appropriate safeguards as required by applicable law.

Email subscription is optional, and you may unsubscribe at any time without affecting access to the site's other content.

## Supplementary Notes on Third-Party Providers

- [Cloudflare](https://www.cloudflare.com/trust-hub/privacy-and-data-protection/)
- [Vercel](https://vercel.com/legal/privacy-policy)
- [Neon](https://neon.com/privacy-policy)
- [Resend](https://resend.com/legal/privacy-policy)
- [Tally](https://tally.so/help/privacy-policy)
- [GitHub](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement)

This site uses third-party providers for infrastructure, data storage, email delivery, security protection, and related services.

The relevant providers process data in accordance with their own privacy policies, data processing agreements, and applicable laws. This site carefully selects its providers and, where applicable, defines the parties' data protection responsibilities through data processing agreements and other appropriate safeguards.

For third-party infrastructure and data that this site cannot directly control, we cannot perform the provider's internal data management operations on its behalf. This does not affect your right to exercise your legal rights with the relevant responsible party.

This site has fulfilled its due diligence obligations in selecting providers. The providers listed above are reputable and GDPR compliant.

## Your Rights

Wherever you are located, you may contact us using the details below to request access to, rectification of, or deletion of personal data that this site can control.

For data subjects protected by the GDPR, you may also have the following rights under applicable law:

- Access to personal data
- Rectification of inaccurate personal data
- Erasure of personal data
- Restriction of personal data processing
- Objection to processing based on legitimate interests
- Receipt of a copy of personal data where applicable
- Withdrawal of previously given consent
- Filing a complaint with a competent data protection supervisory authority

For users in other countries or regions, rights requests will be handled in accordance with applicable data protection laws in your jurisdiction.

To exercise your rights, please contact: `privacy [at] nalanyinyun.work`
Data controller: Nalanyinyun Gakuen Library Iinkai

For data that this site can directly control, such as your email record in the Resend subscriber list or related email records in Tally forms, we will promptly assist with access or deletion after receiving your request. For underlying logs and technical data collected by third-party providers as independent controllers, this site cannot act on your behalf; please contact the relevant provider directly.

## Policy Updates

We may update this policy from time to time. Significant changes will be announced through a website notice or by email.
We recommend reviewing this page periodically. This page contains the applicable Privacy Policy.

## Protection of Minors

The services of this site are not directed at children under the age of 16. We do not knowingly collect personal information from children. If a guardian discovers that a child has inadvertently provided information, please contact the email address above, and we will promptly assist in deleting the relevant data within our control.

For underlying data independently retained by third-party providers, this site cannot process deletion requests on your behalf; please contact the respective providers directly.
