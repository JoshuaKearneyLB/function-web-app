/**
 * Single source of truth for every business detail and piece of page copy.
 *
 * Values wrapped in [square brackets] are PLACEHOLDERS awaiting Phil's final
 * answers. Replace the whole value (brackets included) and rebuild — no
 * component markup needs to change.
 */

export type ServiceName =
  | 'Sports Injury Massage Therapy'
  | 'Personal Training'
  | 'Integrated Recovery & Training';

export interface Service {
  id: string;
  name: ServiceName;
  icon: 'HandHeart' | 'Dumbbell' | 'Activity';
  summary: string;
  whoItsFor: string[];
  whatToExpect: string[];
  ctaLabel: string;
  badge?: string;
}

export interface TitledText {
  title: string;
  text: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SiteConfig {
  businessName: string;
  businessNameDisplay: string;
  parentGroup: string;
  locationShort: string;
  /** Where sessions happen (studio / mobile / partner gym). Not yet decided by Phil. */
  sessionLocation: string;
  /** Shown publicly while sessionLocation is still a placeholder. */
  sessionLocationFallback: string;
  servicePostcodes: string;
  contactEmail: string;
  contactPhone: string;
  whatsappLink: string;
  instagramHandle: string;
  instagramUrl: string;
  calComBookingUrl: string;
  web3FormsAccessKey: string;
  serviceHours: string;
  tagline: string;
  seo: { title: string; description: string };
  nav: NavLink[];
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    snapshotTitle: string;
    snapshotChip: string;
    snapshotPoints: string[];
  };
  intro: { title: string; paragraphs: string[] };
  trustTitle: string;
  trust: TitledText[];
  servicesHeader: { title: string; intro: string };
  services: Service[];
  approach: {
    eyebrow: string;
    title: string;
    subheadline: string;
    paragraphs: string[];
    groupTitle: string;
    groupText: string;
    principlesTitle: string;
    principles: TitledText[];
    ctaTitle: string;
    ctaLabel: string;
  };
  steps: TitledText[];
  faqs: Faq[];
  booking: {
    title: string;
    intro: string;
    calendarTitle: string;
    calendarText: string;
    formTitle: string;
    formIntro: string;
    notSureOption: string;
  };
  footer: {
    attribution: string;
    coverage: string;
    scopeNotice: string;
  };
}

/*
 * Copy follows Phil's business overview document (the Bradford & West Yorkshire
 * version). Anything his document leaves open — session location, contact
 * details, hours, pricing — stays a [placeholder] and is NOT claimed on the page.
 */
export const siteConfig: SiteConfig = {
  // TODO: confirm with Phil that "TBD Fitness and Wellbeing" is the final trading name.
  businessName: '[TBD Fitness and Wellbeing]',
  businessNameDisplay: 'TBD Fitness & Wellbeing',
  parentGroup: 'Phillosophy2.0 Group',
  locationShort: 'Bradford & West Yorkshire',
  // Phil's doc lists options still to decide: ground-floor/step-free studio,
  // mobile home visits across Bradford & West Yorkshire, or partner gym.
  sessionLocation: '[Session venue / delivery model — e.g. step-free studio in Bradford, mobile home visits, or partner gym]',
  sessionLocationFallback:
    'We are finalising session locations in Bradford and West Yorkshire. Tell us your area and any access needs, and we will confirm venue and access details with you before you book.',
  servicePostcodes: '[Areas covered — to be confirmed]',
  contactEmail: '[hello@tbdfitnesswellbeing.co.uk]',
  contactPhone: '[07XXX XXXXXX]',
  whatsappLink: '[https://wa.me/447XXXXXXXXX]',
  instagramHandle: '[@tbdfitnesswellbeing]',
  instagramUrl: '[https://instagram.com/tbdfitnesswellbeing]',
  calComBookingUrl: '[https://cal.com/your-booking-link]',
  web3FormsAccessKey: '[YOUR_WEB3FORMS_ACCESS_KEY]',
  serviceHours: '[Service hours — to be confirmed]',
  tagline: 'Recover Smarter. Train Stronger.',

  seo: {
    title: 'Inclusive Sports Injury Massage & Personal Training in Bradford',
    description:
      'Sports injury massage therapy and personalised training in Bradford and West Yorkshire, welcoming people with disabilities, everyday movers, and anyone who feels left out of traditional gyms. Part of the Phillosophy2.0 Group.',
  },

  nav: [
    { label: 'Services', href: '#services' },
    { label: 'About', href: '#approach' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'FAQ', href: '#faq' },
  ],

  hero: {
    eyebrow: 'Bradford & West Yorkshire',
    headline: 'Inclusive Strength & Recovery in Bradford. Built Around You.',
    subheadline:
      'Sports injury massage therapy and personalised training in Bradford and West Yorkshire from TBD Fitness and Wellbeing, part of the Phillosophy2.0 Group—welcoming people with disabilities, everyday movers, busy professionals, and anyone who feels left out of traditional gyms.',
    primaryCta: 'Book a Session',
    secondaryCta: 'Explore Services',
    snapshotTitle: 'What every session offers',
    snapshotChip: '1-to-1',
    snapshotPoints: [
      'No judgement or pressure',
      'Pace, positioning & pressure adjusted to you on the day',
      'Access, sensory & communication needs planned in advance',
    ],
  },

  intro: {
    title: 'Fitness and Recovery That Meet You Where You Are',
    paragraphs: [
      'Traditional gyms and recovery services often feel intimidating, noisy, or built around a single “typical” body—leaving out people with disabilities, long-term conditions, chronic stiffness, or busy, complicated lives across Bradford and West Yorkshire.',
      'At TBD Fitness and Wellbeing, we bring together sports injury massage therapy and personal training in a calm, adaptable environment. Whether you live with a physical or sensory disability, are managing ongoing muscular tension, returning after a setback, or building strength at your own pace, every session is shaped around your body, comfort, and goals.',
    ],
  },

  trustTitle: 'Why People Across Bradford Choose Us',
  trust: [
    {
      title: 'Welcoming & Adaptable',
      text: 'We meet you without judgement or pressure, adjusting exercises, pace, and hands-on pressure to fit your body on the day.',
    },
    {
      title: 'Clear Communication',
      text: 'We explain every step clearly, check in on comfort and sensory/accessibility needs, and help you move at a sustainable pace.',
    },
    {
      title: 'Part of the Phillosophy2.0 Group',
      text: 'Rooted in a wider philosophy of practical wellbeing, consistency, and respectful, human-centred support.',
    },
  ],

  servicesHeader: {
    title: 'Inclusive Services in Bradford & West Yorkshire',
    intro: 'Sports injury massage therapy and personal training adapted to your body, pace, and access needs.',
  },

  services: [
    {
      id: 'massage',
      name: 'Sports Injury Massage Therapy',
      icon: 'HandHeart',
      summary:
        'Targeted soft-tissue therapy in Bradford designed to ease muscular tension, support recovery, and promote comfortable movement—adapted carefully to your body and comfort levels.',
      whoItsFor: [
        'People with physical disabilities, mobility limitations, or chronic muscular tightness looking for attentive, adaptable soft-tissue care',
        'Runners, lifters, and active locals managing post-training tension or minor soft-tissue strains',
        'Desk workers and busy adults across Bradford experiencing neck, shoulder, back, or limb stiffness',
      ],
      whatToExpect: [
        'A supportive conversation around your symptoms, medical/injury history, comfort preferences, and any sensory or positioning needs',
        'Thoughtful, adjustable massage techniques with regular check-ins on pressure and comfort',
        'Practical ideas for pacing, gentle movement, and recovery between sessions',
      ],
      ctaLabel: 'Book Massage Therapy',
    },
    {
      id: 'training',
      name: 'Personal Training',
      icon: 'Dumbbell',
      summary:
        'One-to-one strength, conditioning, and movement coaching in Bradford tailored to your abilities, starting point, and everyday goals.',
      whoItsFor: [
        'People with disabilities or long-term health conditions seeking patient, adaptable coaching focused on functional strength, mobility, and confidence',
        'Beginners or people returning after a long break who want a supportive, low-pressure environment away from crowded gym floors',
        'Everyday movers and active individuals working toward specific strength, stamina, or movement goals',
      ],
      whatToExpect: [
        'A relaxed initial chat covering your goals, current abilities, energy patterns, and any adaptations needed',
        'Sessions paced around safe technique, gradual progression, and realistic recovery',
        'Continuous adjustment as your confidence, strength, or daily demands shift',
      ],
      ctaLabel: 'Book Personal Training',
    },
    {
      id: 'integrated',
      name: 'Integrated Recovery & Training',
      icon: 'Activity',
      summary:
        'A coordinated approach combining sports injury massage therapy and personal training so soft-tissue care and strength coaching work hand in hand.',
      whoItsFor: [
        'Clients managing recurring muscular tightness, past injuries, or demanding physical routines who benefit from both hands-on recovery and structured exercise',
        'Individuals building consistency and resilience who want one joined-up plan across recovery and training',
      ],
      whatToExpect: [
        'Joined-up planning across your massage and training sessions',
        'Sensible pacing of effort and recovery so you can build progress without unnecessary setbacks',
        'Clear, ongoing feedback as your body adapts',
      ],
      ctaLabel: 'Enquire About Integrated Support',
    },
  ],

  approach: {
    eyebrow: 'About',
    title: 'About TBD Fitness and Wellbeing',
    subheadline:
      'Inclusive sports injury massage therapy and personal training in Bradford and West Yorkshire, part of the Phillosophy2.0 Group.',
    paragraphs: [
      'TBD Fitness and Wellbeing provides sports injury massage therapy and personal training in Bradford, operating as part of the Phillosophy2.0 Group.',
      'We believe movement, strength, and soft-tissue care should be accessible to far more people than standard fitness spaces usually reach. Alongside active everyday movers, runners, and working adults across West Yorkshire, we are committed to supporting people with disabilities and other under-served groups who often face barriers—whether physical, sensory, financial, confidence-related, or scheduling—when trying to stay active or look after their bodies.',
      'Hands-on sports massage can help ease tight, overworked muscles and support comfort, while adaptable personal training builds functional strength, balance, stamina, and confidence in daily life. Together, they offer a practical, steady way to feel more capable in your own skin.',
    ],
    groupTitle: 'Part of the Phillosophy2.0 Group',
    groupText:
      'As part of the Phillosophy2.0 Group, our work is guided by a commitment to thoughtful habits, long-term wellbeing, and treating people as individuals rather than checkboxes. Progress looks different for every person, and we value steady, sustainable steps over quick fixes.',
    principlesTitle: 'How We Work With You',
    principles: [
      {
        title: 'Access & Comfort First',
        text: 'Before your first session, we invite you to share any mobility considerations, sensory preferences, communication needs, or concerns so we can prepare properly.',
      },
      {
        title: 'Adaptable on the Day',
        text: 'Energy, pain, spasticity, fatigue, or stiffness can fluctuate—we adjust session structure and intensity around how you present on the day rather than forcing a rigid plan.',
      },
      {
        title: 'Respectful Scope & Collaboration',
        text: 'Sports injury massage and personal training complement—rather than replace—GP, hospital, or specialist physiotherapy care. Where clinical input is needed or helpful alongside training, we communicate openly and work safely within scope.',
      },
    ],
    ctaTitle: 'Want to discuss your needs before booking?',
    ctaLabel: 'View Services & Contact Us',
  },

  steps: [
    {
      title: 'Get in Touch',
      text: 'Tell us what feels comfortable, what you want to work toward, and any access, mobility, sensory, or communication needs.',
    },
    {
      title: 'Find the Right Fit',
      text: 'We talk through your goals, current comfort levels, and starting point, and whether a standalone session or a combined plan makes the most sense.',
    },
    {
      title: 'A Session Built Around You',
      text: 'Sessions are shaped around how your body moves, feels, and recovers on the day—with regular check-ins and no pressure.',
    },
  ],

  faqs: [
    {
      question: 'Can sessions be adapted for disabilities or limited mobility?',
      answer:
        'Yes. Exercises, positioning, pacing, and communication are tailored to your individual needs—feel free to share what helps most before you start.',
    },
    {
      question: 'Do I need prior gym experience or a certain fitness level?',
      answer: 'Not at all. Sessions start from where you are today and progress at a comfortable, realistic pace.',
    },
    {
      question: 'Do I need to be an athlete to book?',
      answer:
        'No. Sessions are tailored to everyday movers, gym-goers, desk workers, and recreational or competitive athletes alike.',
    },
    {
      question: 'Can I book just massage or just personal training?',
      answer: 'Yes—each service is available standalone, or you can combine them based on what you need.',
    },
    {
      question: 'Where are sessions held?',
      answer: '', // filled from sessionLocation / sessionLocationFallback below
    },
    {
      question: 'How do your services fit alongside GP or physiotherapy care?',
      answer:
        'Sports injury massage and personal training complement—rather than replace—GP, hospital, or specialist physiotherapy care. Where signs or symptoms point toward a need for medical assessment, we communicate that openly and work safely within scope.',
    },
  ],

  booking: {
    title: 'Looking for Supportive Training or Massage in Bradford?',
    intro:
      'Tell us what feels comfortable, what you want to work toward, and any access or communication needs—we will help you take a practical first step.',
    calendarTitle: 'Book online',
    calendarText: 'Choose a time that suits you.',
    formTitle: 'Get in Touch',
    formIntro:
      'Not sure which service fits, or want to talk through venue, mobility, or sensory considerations before booking? Send us a message.',
    notSureOption: 'Not sure yet — I’d like a quick chat',
  },

  footer: {
    attribution: 'TBD Fitness and Wellbeing — Proudly part of the Phillosophy2.0 Group.',
    coverage: 'Sports Injury Massage Therapy & Personal Training in Bradford & West Yorkshire.',
    scopeNotice:
      'Sports injury massage therapy and personal training support physical conditioning, mobility, and soft-tissue recovery. They complement—and do not replace—medical diagnosis, GP advice, or specialist physiotherapy.',
  },
};

/** True while a value is still an unfilled [placeholder]. */
export function isPlaceholder(value: string): boolean {
  return value.trim().startsWith('[') && value.trim().endsWith(']');
}

/** Strips placeholder brackets so a value can be used inside an href. */
export function unwrap(value: string): string {
  return value.replace(/^\s*\[/, '').replace(/\]\s*$/, '').trim();
}

/** Builds a tel: link from a display phone number. */
export function telHref(phone: string): string {
  return `tel:${unwrap(phone).replace(/[^\d+]/g, '')}`;
}

/** Public text for where sessions happen: never shows an unfilled placeholder. */
export function sessionLocationText(): string {
  return isPlaceholder(siteConfig.sessionLocation)
    ? siteConfig.sessionLocationFallback
    : siteConfig.sessionLocation;
}

/** Contact channels that have real values; placeholders are left off the page. */
export function liveContacts() {
  const c = siteConfig;
  return {
    email: isPlaceholder(c.contactEmail) ? null : c.contactEmail,
    phone: isPlaceholder(c.contactPhone) ? null : c.contactPhone,
    whatsapp: isPlaceholder(c.whatsappLink) ? null : c.whatsappLink,
    instagram: isPlaceholder(c.instagramUrl) || isPlaceholder(c.instagramHandle) ? null : { url: c.instagramUrl, handle: c.instagramHandle },
    hours: isPlaceholder(c.serviceHours) ? null : c.serviceHours,
    areas: isPlaceholder(c.servicePostcodes) ? null : c.servicePostcodes,
  };
}

// The "Where are sessions held?" answer always reflects the current location setting.
const whereFaq = siteConfig.faqs.find((f) => f.question === 'Where are sessions held?');
if (whereFaq) whereFaq.answer = sessionLocationText();
