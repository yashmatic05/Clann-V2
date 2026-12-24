export const NOTICE_VERSION = "2026-12-24";
export const CONTACT_EMAIL = "clann2005@gmail.com";

export const LEGAL_PAGES = {
  privacy: {
    title: "Privacy Policy",
    intro: "Clann is an event-discovery platform operated in Delhi, India. This notice explains what information we handle and why.",
    sections: [
      ["Information we receive", "When you use Google sign-in via Emergent, we receive account identifiers, name, email and, if available, profile photo, and use session credentials to keep you signed in. Your profile can include city, optional mobile number, attendee or organizer role, organization details, event interests and Instagram handle. We store saved events, registration-link activity, reminder preferences and feedback. Organizer submissions include name, contact details, event information, notes and review status. We use these details to provide accounts, curate listings, manage preferences, review submissions and respond to feedback."],
      ["Optional information and reminders", "A mobile number is optional when completing a profile. Reminder preferences are optional and can be changed in the app. WhatsApp delivery is not currently available: enabling a preference does not send or schedule a message. The organizer form may include an optional contact number. Please do not put sensitive information or other people's private details into public event descriptions, links or feedback."],
      ["Browsing and service providers", "Netlify hosts the website, Render runs the API, and MongoDB Atlas stores records. Google and Emergent support sign-in. Fontshare loads the site font. Event posters may be served by third-party hosts and external registration links take you to organizers' websites. Providers may receive technical information such as IP address, browser details and request metadata. Limited operational error reports help us diagnose failures. Encrypted backups are stored in Google Drive. These providers operate their own services and may process data in other locations."],
      ["Publishing and sharing", "Approved event listing information is publicly visible. Organizer contact information and private review notes are not intended to be published as event listing fields, but information you include in public-facing descriptions or links can become public. Access to administrative records is restricted. We may disclose information when lawfully required or when necessary to protect the service or people. We do not currently run advertising or behavioral analytics code in the app."],
      ["Storage, security and retention", "We use access controls, encrypted connections and encrypted backups to reduce risk. No online service can guarantee absolute security. Information is kept as needed to operate the service, review requests, maintain security and meet applicable obligations. Retention periods and backup deletion procedures depend on the record and operational requirements; archived copies may persist until the relevant backup is retired."],
      ["Your choices and requests", "You can browse without signing in, change reminder preferences and log out. For access, correction, deletion, withdrawal of consent or a privacy complaint, contact the email below. We may need to verify your identity before acting on a request. Some information may need to be retained for legitimate security or applicable legal requirements. Do not email passwords, session tokens, identity documents or payment details."],
      ["Children and guardians", "Clann is intended to be accessible across age groups. If you are under 18, involve a parent or lawful guardian before sharing personal information or creating an account. A parent or guardian can contact us with concerns about a child's information. We do not currently operate a verified parental-consent system; we will review age-related safeguards and applicable requirements before representing the service as compliant for children."],
      ["Updates and contact", "We may update this notice as the platform or applicable requirements change. For privacy questions and requests, contact Clann, Delhi, India, at the email below."],
    ],
  },
  terms: {
    title: "Terms and Conditions",
    intro: "These terms describe the use of Clann, an event-discovery platform operated in Delhi, India.",
    sections: [
      ["What Clann does", "Clann helps you discover, compare and save events, and find organizers' registration links. Opening a registration link or marking an event in Clann does not confirm that you have registered, paid, secured a seat or attended. Clann does not currently collect ticket payments directly."],
      ["Accounts and responsible use", "Use accurate information and keep your account secure. Do not impersonate others, misuse another person's information, spam the platform, try to bypass access controls or interfere with other users. If you are under 18, involve a parent or guardian in account use and event decisions where necessary. These terms do not remove protections you have under applicable law."],
      ["Event information and external services", "Event dates, availability, fees, venue, eligibility and organizer terms may change. Check the organizer's official information before registering, paying or traveling. Third-party sites have their own terms and privacy practices. We do not control their transactions or event delivery."],
      ["Organizer submissions and rights", "Submit accurate event information and only material that you own or have permission to publish, including images and descriptions. By submitting public listing material for review, you authorize Clann to review, display and adapt that material for the submitted listing and its promotion while the listing is published. Do not include private information without permission. We may review, reject, correct or remove listings that are inaccurate, unsafe or infringe rights. Contact us to report a listing or copyright concern."],
      ["Service limitations", "Clann aims to provide useful information but cannot guarantee that every listing is complete, current or available, or that every service feature will operate without interruption. Reminder preferences do not currently result in WhatsApp delivery. Nothing in these terms excludes rights or remedies that cannot lawfully be excluded."],
      ["Changes and support", "Terms may change as Clann develops. Material changes will be reflected in an updated version. For support, concerns or disputes, contact Clann, Delhi, India, at the email below. Applicable law and non-excludable consumer rights remain unaffected."],
    ],
  },
  cookies: {
    title: "Cookie and Browser Storage Policy",
    intro: "Clann uses limited browser storage for operation and preferences.",
    sections: [
      ["Session cookie", "The API sets an HttpOnly, Secure session cookie named session_token when you sign in. It is used to identify your signed-in session and has a configured lifetime of up to seven days. Logging out invalidates the session and clears the cookie."],
      ["Browser storage", "The app stores your chosen theme in local storage and a temporary theme-preview preference in session storage. Administrative sessions use local storage for an admin token and email; these are used only for administrative access. A temporary acknowledgment marker may be kept in session storage during Google sign-in. A previous version could remember an organizer submission ID and email in local storage; the current organizer page removes that legacy entry rather than continuing to store the email."],
      ["Third-party services", "Google and Emergent handle sign-in and may use their own cookies or storage. Hosting services, Fontshare and external image hosts may retain technical logs. External event registration sites may use additional tracking or cookies subject to their own policies."],
      ["Choices", "Clann does not currently include a behavioral analytics or advertising tracker in its app code. Essential session storage and preference storage support selected functionality; blocking storage may affect sign-in or preferences. You can clear browser storage through your browser settings and sign out of Clann. If non-essential tracking is introduced, we will review the consent requirements before enabling it."],
    ],
  },
  refunds: {
    title: "Payments and Refunds",
    intro: "Clann does not currently collect payments, sell tickets or process refunds.",
    sections: [
      ["External event payments", "If a listed event requires payment, the payment is made through the organizer or an external registration provider. Check that provider's price, cancellation terms and refund policy before paying. Clann does not receive or hold those funds."],
      ["Refund or cancellation requests", "Contact the organizer or payment provider using the details on your registration confirmation. If a Clann listing is misleading or incorrect, you can report the listing to us using the email below. This notice does not limit any rights or remedies available under applicable law."],
      ["Future changes", "If Clann introduces direct payments, it will review and publish the relevant payment, cancellation and refund terms before enabling that functionality."],
    ],
  },
};

export const LEGAL_LINKS = [
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms and Conditions" },
  { to: "/cookies", label: "Cookie Policy" },
  { to: "/refunds", label: "Payments and Refunds" },
];
