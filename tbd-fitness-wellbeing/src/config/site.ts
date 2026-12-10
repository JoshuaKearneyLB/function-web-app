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
    snapshotPoints: string[];
  };
  trust: TitledText[];
  services: Service[];
  approach: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    principles: TitledText[];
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

export const siteConfig: SiteConfig = {
  // TODO: replace once the final business name is confirmed.
  businessName: '[TBD Fitness and Wellbeing]',
  // Short form used in the logo wordmark (also a placeholder until the name is confirmed).
  businessNameDisplay: 'TBD Fitness & Wellbeing',
  parentGroup: 'Phillosophy2.0 Group',
  locationShort: 'Bradford & West Yorkshire',
  servicePostcodes: '[BD1–BD22 & Surrounding West Yorkshire Postcodes]',
  contactEmail: '[hello@tbdfitnesswellbeing.co.uk]',
  contactPhone: '[07XXX XXXXXX]',
  whatsappLink: '[https://wa.me/447XXXXXXXXX]',
  instagramHandle: '[@tbdfitnesswellbeing]',
  instagramUrl: '[https://instagram.com/tbdfitnesswellbeing]',
  calComBookingUrl: '[https://cal.com/tbdfitness/intro-or-session]',
  web3FormsAccessKey: '[YOUR_WEB3FORMS_ACCESS_KEY]',
  serviceHours: '[Mon–Fri 8am–8pm · Sat 9am–2pm]',
  tagline: 'Recover Smarter. Train Stronger.',

  seo: {
    title: 'Mobile Sports Massage & Inclusive Personal Training in Bradford',
    description:
      'Mobile sports injury massage therapy and inclusive, disability-friendly personal training across Bradford and West Yorkshire. Part of the Phillosophy2.0 Group.',
  },

  nav: [
    { label: 'Services', href: '#services' },
    { label: 'Our Approach', href: '#approach' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'FAQ', href: '#faq' },
  ],

  hero: {
    eyebrow: 'Mobile Service • Bradford & West Yorkshire',
    headline: 'Inclusive Strength & Recovery in Bradford. Built Around You.',
    subheadline:
      'Mobile sports injury massage therapy and personalised training from TBD Fitness and Wellbeing, part of the Phillosophy2.0 Group—welcoming people with disabilities, everyday movers, busy professionals, and anyone who feels left out of traditional gyms.',
    primaryCta: 'Book a Session',
    secondaryCta: 'Ask About Access Needs',
    snapshotTitle: 'Session Snapshot',
    snapshotPoints: [
      'No crowded gym floors',
      'Portable treatment & training kit brought to you',
      'Paced around your energy & mobility on the day',
    ],
  },

  trust: [
    {
      title: 'We Come to You',
      text: 'Mobile sessions in your home or agreed local space across Bradford & West Yorkshire while we build toward our permanent facility.',
    },
    {
      title: 'Disability & Beginner Friendly',
      text: 'Adapted for physical or sensory disabilities, long-term conditions, older adults, and first-time movers.',
    },
    {
      title: 'Safe, Scope-Aware Care',
      text: 'Working transparently alongside your GP, hospital, or specialist physiotherapy care—never replacing medical advice.',
    },
  ],

  services: [
    {
      id: 'massage',
      name: 'Sports Injury Massage Therapy',
      icon: 'HandHeart',
      summary:
        'Targeted soft-tissue therapy in Bradford designed to ease muscular tension, support recovery from physical strain, and promote comfortable movement—adapted to your posture, sensitivity, and comfort levels.',
      whoItsFor: [
        'People with physical disabilities or chronic muscular tightness',
        'Runners, lifters, and active locals managing post-training soreness',
        'Desk workers with neck, shoulder, back, or calf stiffness',
      ],
      whatToExpect: [
        'Supportive pre-session check-in on symptoms and sensory/positioning preferences',
        'Portable massage table set up in your space',
        'Adjustable pressure with regular check-ins',
        'Practical post-session mobility guidance',
      ],
      ctaLabel: 'Enquire About Massage Therapy',
    },
    {
      id: 'training',
      name: 'Personal Training',
      icon: 'Dumbbell',
      summary:
        'One-to-one strength, conditioning, and movement coaching tailored to your abilities, starting point, and everyday goals—away from loud, intimidating gym floors.',
      whoItsFor: [
        'People with disabilities or long-term health conditions seeking patient, adaptable coaching',
        'Beginners or returners rebuilding confidence',
        'Everyday movers working toward functional strength and stamina',
      ],
      whatToExpect: [
        'Relaxed initial chat covering goals, energy patterns, and adaptations',
        'Mobile sessions using bodyweight, resistance, and portable kit suited to your space',
        'Gradual progression adjusted as your schedule shifts',
      ],
      ctaLabel: 'Enquire About Personal Training',
    },
    {
      id: 'integrated',
      name: 'Integrated Recovery & Training',
      icon: 'Activity',
      summary:
        'A coordinated approach combining sports injury massage therapy and personal training so hands-on soft-tissue recovery and strength coaching work hand in hand.',
      whoItsFor: [
        'Clients managing recurring muscular tightness or past setbacks who benefit from both recovery support and structured exercise',
        'Individuals building long-term resilience with one joined-up plan',
      ],
      whatToExpect: [
        'Coordinated planning across recovery and training sessions',
        'Smart management of effort, fatigue, and recovery windows',
        'Clear, ongoing adjustments as your body adapts',
      ],
      ctaLabel: 'Enquire About Combined Support',
      badge: 'Most Popular for Ongoing Progress',
    },
  ],

  approach: {
    eyebrow: 'Our Approach',
    title: 'Why we start mobile—and where we are heading',
    paragraphs: [
      'Launching as a mobile service across Bradford and West Yorkshire means we can remove the biggest hurdles straight away: no travel to arrange, no worrying about step-free access, and no anxiety about busy gym floors. We bring the treatment table or training kit to you.',
      'Every client we work with now helps shape what comes next. Together we are building a local community that will guide the design of a permanent, purpose-built accessible facility under the Phillosophy2.0 Group—planned around real people’s needs from day one.',
    ],
    principles: [
      {
        title: 'Access & Comfort First',
        text: 'Before your first visit, share any mobility considerations, sensory preferences, communication needs, or home-space details so we prepare properly.',
      },
      {
        title: 'Adaptable on the Day',
        text: 'Energy, pain, spasticity, fatigue, or stiffness can fluctuate—we adapt session structure, positioning, and intensity to how you present on the day rather than forcing a rigid plan.',
      },
      {
        title: 'Respectful Scope & Collaboration',
        text: 'Sports injury massage and personal training complement—rather than replace—GP, NHS, or specialist physiotherapy care. Where clinical assessment is needed, we communicate openly.',
      },
    ],
  },

  steps: [
    {
      title: 'Quick Access & Goal Chat',
      text: 'Book a free 15-minute intro call or send a quick message about your goals, home space, and any access or sensory preferences.',
    },
    {
      title: 'We Travel to You',
      text: 'We bring portable massage or training equipment directly to your home or agreed local space in Bradford & West Yorkshire, leaving generous travel buffers so nothing feels rushed.',
    },
    {
      title: 'Tailored Session at Your Pace',
      text: 'Every session starts with a quick check-in on how your body feels that day, progressing safely with zero pressure or judgement.',
    },
  ],

  faqs: [
    {
      question: 'Can sessions be adapted for physical or sensory disabilities and limited mobility?',
      answer:
        'Yes—adapting sessions is at the heart of what we do. Before we meet, we ask about mobility, positioning, sensory preferences (such as lighting, noise, or touch), communication needs, and any equipment you use. Massage can be given seated or in supported positions, and training can be done from a chair, bed, or standing, at whatever pace suits you on the day.',
    },
    {
      question: 'Do I need prior gym experience or a certain level of fitness to start?',
      answer:
        'Not at all. Many clients are complete beginners, returning after a long break, or have never felt comfortable in a gym. We start from where you are today, explain everything as we go, and build up gradually—there is no fitness test and no judgement.',
    },
    {
      question: 'Where do sessions take place, and how much space do I need at home?',
      answer:
        'Sessions take place in your home or an agreed local space, such as a community room. For massage we need room for a portable table (roughly 2m × 1.5m including space to move around it); for training, a clear area about the size of a yoga mat is usually enough. If space is tight, just tell us and we will plan around it.',
    },
    {
      question: 'Which areas of Bradford and West Yorkshire do you cover?',
      answer:
        'We cover Bradford (BD postcodes) and surrounding West Yorkshire areas, including places such as Shipley, Keighley, Bingley, and Pudsey. If you are unsure whether your area is included, send us your postcode in the enquiry form and we will confirm.',
    },
    {
      question: 'Can I book a one-off sports massage, or do I have to commit to a block?',
      answer:
        'You can book a single session—there is no obligation to commit to a block. Some clients prefer regular sessions for ongoing support, and we are happy to talk through options once we know what you would like to achieve.',
    },
    {
      question: 'How do your services fit alongside GP or physiotherapy treatment?',
      answer:
        'Sports injury massage and personal training complement medical and physiotherapy care—they do not replace it. We do not diagnose conditions. If you are under the care of a GP, hospital team, or physiotherapist, we are happy to work within their guidance, and if anything suggests you need a clinical assessment, we will tell you openly and pause until you have been seen.',
    },
  ],

  booking: {
    title: 'Book a session or ask a question first',
    intro: 'Pick a time directly, or send a message if you would like to talk things through before booking.',
    calendarTitle: 'Book directly online',
    calendarText:
      'Choose a free 15-minute intro call or a full session at a time that suits you. You will receive a confirmation email with everything you need.',
    formTitle: 'Pre-Booking & Access Enquiry',
    formIntro:
      'Not sure which service fits, or want to chat through mobility, sensory, or home-space details before booking? Send a message below.',
    notSureOption: 'Not sure yet — I’d like a quick chat',
  },

  footer: {
    attribution: 'TBD Fitness and Wellbeing — Proudly part of the Phillosophy2.0 Group.',
    coverage: 'Mobile Sports Injury Massage Therapy & Personal Training across Bradford & West Yorkshire.',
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
