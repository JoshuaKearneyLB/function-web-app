/**
 * ALL WEBSITE COPY lives in this file, word for word from Phil's business
 * overview document: the "updated website copy ... tailored for Bradford and
 * West Yorkshire" (Homepage, About Page and Services Page sections).
 *
 * HOW TO EDIT
 *  - Text sits between backticks ` `. Type apostrophes (') and quotes (")
 *    normally. Keep the backticks and the comma after each one.
 *  - Values in [square brackets] are placeholders. Anything still in brackets
 *    is kept OFF the website; replace the whole value, brackets included, and
 *    it appears.
 */

// ---------------------------------------------------------------------------
// Business details and connections
// ---------------------------------------------------------------------------
export const settings = {
  businessName: `TBD Fitness and Wellbeing`,
  parentGroup: `Phillosophy2.0 Group`,

  // Contact details: each one appears on the site once it is filled in.
  email: `[hello@tbdfitnesswellbeing.co.uk]`,
  phone: `[07XXX XXXXXX]`,
  whatsappUrl: `[https://wa.me/447XXXXXXXXX]`,
  instagramHandle: `[@tbdfitnesswellbeing]`,
  instagramUrl: `[https://instagram.com/tbdfitnesswellbeing]`,

  // Online booking page (for example Cal.com). Shown on the Contact page once set.
  bookingUrl: `[https://cal.com/your-booking-link]`,

  // Free key from web3forms.com: switches the enquiry form on (messages go to
  // the email address the key is registered to).
  web3FormsAccessKey: `[YOUR_WEB3FORMS_ACCESS_KEY]`,
};

// Menu links (labels are navigation, not page copy).
export const nav = [
  { label: `Home`, href: `/` },
  { label: `About`, href: `/about/` },
  { label: `Services`, href: `/services/` },
  { label: `Contact`, href: `/contact/` },
];

// ---------------------------------------------------------------------------
// Home page  (document: "1. Homepage Copy")
// ---------------------------------------------------------------------------
export const home = {
  hero: {
    headline: `Inclusive Strength & Recovery in Bradford. Built Around You.`,
    subheadline: `Sports injury massage therapy and personalised training in Bradford and West Yorkshire from TBD Fitness and Wellbeing, part of the Phillosophy2.0 Group—welcoming people with disabilities, everyday movers, busy professionals, and anyone who feels left out of traditional gyms.`,
    primaryCta: `Book a Session`,
    secondaryCta: `Explore Services`,
  },

  intro: {
    title: `Fitness and Recovery That Meet You Where You Are`,
    paragraphs: [
      `Traditional gyms and recovery services often feel intimidating, noisy, or built around a single "typical" body—leaving out people with disabilities, long-term conditions, chronic stiffness, or busy, complicated lives across Bradford and West Yorkshire.`,
      `At TBD Fitness and Wellbeing, we bring together sports injury massage therapy and personal training in a calm, adaptable environment. Whether you live with a physical or sensory disability, are managing ongoing muscular tension, returning after a setback, or building strength at your own pace, every session is shaped around your body, comfort, and goals.`,
    ],
  },

  // "Core Pillars Summary" (each name links to that service on the Services page)
  pillars: [
    { id: 'massage', name: `Sports Injury Massage Therapy`, text: `Tailored soft-tissue care to ease muscular tension, support recovery, and improve comfort—adapted to your posture, mobility, and sensitivity levels.` },
    { id: 'training', name: `Personal Training`, text: `Individualised strength, conditioning, and movement coaching scaled safely to your starting point, energy levels, and accessibility needs.` },
    { id: 'integrated', name: `Integrated Recovery & Training`, text: `Joined-up soft-tissue support and progressive training for clients wanting steady, well-paced improvement over time.` },
  ],

  why: {
    title: `Why People Across Bradford Choose Us`,
    items: [
      { title: `Welcoming & Adaptable`, text: `We meet you without judgement or pressure, adjusting exercises, pace, and hands-on pressure to fit your body on the day.` },
      { title: `Clear Communication`, text: `We explain every step clearly, check in on comfort and sensory/accessibility needs, and help you move at a sustainable pace.` },
      { title: `Part of the Phillosophy2.0 Group`, text: `Rooted in a wider philosophy of practical wellbeing, consistency, and respectful, human-centred support.` },
    ],
  },

  closing: {
    headline: `Looking for Supportive Training or Massage in Bradford?`,
    body: `Tell us what feels comfortable, what you want to work toward, and any access or communication needs—we will help you take a practical first step.`,
    cta: `Get in Touch`,
  },
};

// ---------------------------------------------------------------------------
// About page  (document: "2. About Section / About Page Copy")
// ---------------------------------------------------------------------------
export const about = {
  header: {
    headline: `About TBD Fitness and Wellbeing`,
    subheadline: `Inclusive sports injury massage therapy and personal training in Bradford and West Yorkshire, part of the Phillosophy2.0 Group.`,
  },

  story: {
    title: `Our Story & Approach`,
    paragraphs: [
      `TBD Fitness and Wellbeing provides sports injury massage therapy and personal training in Bradford, operating as part of the Phillosophy2.0 Group.`,
      `We believe movement, strength, and soft-tissue care should be accessible to far more people than standard fitness spaces usually reach. Alongside active everyday movers, runners, and working adults across West Yorkshire, we are committed to supporting people with disabilities and other under-served groups who often face barriers—whether physical, sensory, financial, confidence-related, or scheduling—when trying to stay active or look after their bodies.`,
      `Hands-on sports massage can help ease tight, overworked muscles and support comfort, while adaptable personal training builds functional strength, balance, stamina, and confidence in daily life. Together, they offer a practical, steady way to feel more capable in your own skin.`,
    ],
  },

  group: {
    title: `Part of the Phillosophy2.0 Group`,
    text: `As part of the Phillosophy2.0 Group, our work is guided by a commitment to thoughtful habits, long-term wellbeing, and treating people as individuals rather than checkboxes. Progress looks different for every person, and we value steady, sustainable steps over quick fixes.`,
  },

  howWeWork: {
    title: `How We Work With You`,
    items: [
      { title: `Access & Comfort First`, text: `Before your first session, we invite you to share any mobility considerations, sensory preferences, communication needs, or concerns so we can prepare properly.` },
      { title: `Adaptable on the Day`, text: `Energy, pain, spasticity, fatigue, or stiffness can fluctuate—we adjust session structure and intensity around how you present on the day rather than forcing a rigid plan.` },
      { title: `Respectful Scope & Collaboration`, text: `Sports injury massage and personal training complement—rather than replace—GP, hospital, or specialist physiotherapy care. Where clinical input is needed or helpful alongside training, we communicate openly and work safely within scope.` },
    ],
  },

  cta: {
    headline: `Want to discuss your needs before booking?`,
    button: `View Services & Contact Us`,
  },
};

// ---------------------------------------------------------------------------
// Services page  (document: "3. Services Page Copy")
// ---------------------------------------------------------------------------
export const services = {
  header: {
    headline: `Inclusive Services in Bradford & West Yorkshire`,
    subheadline: `Sports injury massage therapy and personal training adapted to your body, pace, and access needs.`,
  },

  whoItsForLabel: `Who It's For`,
  whatToExpectLabel: `What to Expect`,

  list: [
    {
      id: 'massage',
      name: `Sports Injury Massage Therapy`,
      overview: `Targeted soft-tissue therapy in Bradford designed to ease muscular tension, support recovery, and promote comfortable movement—adapted carefully to your body and comfort levels.`,
      whoItsFor: [
        `People with physical disabilities, mobility limitations, or chronic muscular tightness looking for attentive, adaptable soft-tissue care.`,
        `Runners, lifters, and active locals managing post-training tension or minor soft-tissue strains.`,
        `Desk workers and busy adults across Bradford experiencing neck, shoulder, back, or limb stiffness.`,
      ],
      whatToExpect: [
        `A supportive conversation around your symptoms, medical/injury history, comfort preferences, and any sensory or positioning needs.`,
        `Thoughtful, adjustable massage techniques with regular check-ins on pressure and comfort.`,
        `Practical ideas for pacing, gentle movement, and recovery between sessions.`,
      ],
      cta: `Book Massage Therapy`,
    },
    {
      id: 'training',
      name: `Personal Training`,
      overview: `One-to-one strength, conditioning, and movement coaching in Bradford tailored to your abilities, starting point, and everyday goals.`,
      whoItsFor: [
        `People with disabilities or long-term health conditions seeking patient, adaptable coaching focused on functional strength, mobility, and confidence.`,
        `Beginners or people returning after a long break who want a supportive, low-pressure environment away from crowded gym floors.`,
        `Everyday movers and active individuals working toward specific strength, stamina, or movement goals.`,
      ],
      whatToExpect: [
        `A relaxed initial chat covering your goals, current abilities, energy patterns, and any adaptations needed.`,
        `Sessions paced around safe technique, gradual progression, and realistic recovery.`,
        `Continuous adjustment as your confidence, strength, or daily demands shift.`,
      ],
      cta: `Book Personal Training`,
    },
    {
      id: 'integrated',
      name: `Integrated Recovery & Training`,
      overview: `A coordinated approach combining sports injury massage therapy and personal training so soft-tissue care and strength coaching work hand in hand.`,
      whoItsFor: [
        `Clients managing recurring muscular tightness, past injuries, or demanding physical routines who benefit from both hands-on recovery and structured exercise.`,
        `Individuals building consistency and resilience who want one joined-up plan across recovery and training.`,
      ],
      whatToExpect: [
        `Joined-up planning across your massage and training sessions.`,
        `Sensible pacing of effort and recovery so you can build progress without unnecessary setbacks.`,
        `Clear, ongoing feedback as your body adapts.`,
      ],
      cta: `Enquire About Integrated Support`,
    },
  ],

  // "Accessibility & Service FAQ Snippet"
  faqTitle: `Accessibility & Service FAQ`,
  faqs: [
    { question: `Can sessions be adapted for disabilities or limited mobility?`, answer: `Yes. Exercises, positioning, pacing, and communication are tailored to your individual needs—feel free to share what helps most before you start.` },
    { question: `Do I need prior gym experience or a certain fitness level?`, answer: `Not at all. Sessions start from where you are today and progress at a comfortable, realistic pace.` },
    // The document's answer here is a placeholder:
    //   "Sessions are offered [specify venue/accessibility details in Bradford, e.g., ground-floor/step-free studio, mobile home visits across Bradford & West Yorkshire, or partner gym]."
    // It is filled with the document's own "mobile home visits" option.
    // A question whose answer still contains [brackets] is hidden.
    {
      question: `Where are sessions held?`,
      answer: `Sessions are offered as mobile home visits across Bradford & West Yorkshire.`,
    },
  ],
};

// ---------------------------------------------------------------------------
// Contact page: the document has no Contact page, so it reuses the Home
// page's closing banner wording ("Get in Touch" and its body copy).
// ---------------------------------------------------------------------------
export const contact = {
  headline: `Get in Touch`,
  body: `Tell us what feels comfortable, what you want to work toward, and any access or communication needs—we will help you take a practical first step.`,
};

// ---------------------------------------------------------------------------
// Helpers (no copy below this line)
// ---------------------------------------------------------------------------
/** True while a value is still an unfilled [placeholder]. */
export function isPlaceholder(value: string): boolean {
  return /\[[^\]]*\]/.test(value);
}

/** Builds a tel: link from a display phone number. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** Contact channels that have real values; placeholders stay off the page. */
export function liveContacts() {
  const s = settings;
  const real = (v: string) => (isPlaceholder(v) ? null : v);
  return {
    email: real(s.email),
    phone: real(s.phone),
    whatsappUrl: real(s.whatsappUrl),
    instagram:
      isPlaceholder(s.instagramUrl) || isPlaceholder(s.instagramHandle)
        ? null
        : { url: s.instagramUrl, handle: s.instagramHandle },
  };
}
