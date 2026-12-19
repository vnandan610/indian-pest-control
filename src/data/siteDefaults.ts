import { services, type Service } from './services';

export interface SiteSettings {
  brandName: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  yearsStat: string;
  establishedYear: string;
  coverageStat: string;
  aboutHeading: string;
  aboutBody: string;
  aboutPoints: string[];
  ctaHeading: string;
  ctaSubtitle: string;
  footerTagline: string;
  serviceAreas: string;
}

export interface ContactSettings {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
}

export interface TestimonialItem {
  name: string;
  place: string;
  text: string;
  rating: number;
  published: boolean;
}

export interface BlogItem {
  title: string;
  slug: string;
  tag: string;
  excerpt: string;
  body: string;
  published: boolean;
}

export interface GalleryItem {
  title: string;
  tag: string;
  caption: string;
  imageUrl: string;
  alt: string;
  published: boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
  published: boolean;
}

export interface IndustryItem {
  icon: string;
  name: string;
  description: string;
  published: boolean;
}

export interface ProcessItem {
  step: number;
  title: string;
  description: string;
  published: boolean;
}

export interface CmsServiceItem extends Service {
  published: boolean;
}

export const defaultSiteSettings: SiteSettings = {
  brandName: 'Indian Pest Control',
  heroBadge: 'Trusted across Delhi NCR since 2002',
  heroTitle: 'Pest-free homes and workplaces, handled properly.',
  heroSubtitle:
    'Certified technicians, safe low-odour treatments and clear warranties. We find the cause of the infestation, not just the symptom.',
  heroPrimaryCta: 'Request a quote',
  heroSecondaryCta: 'Book free inspection',
  yearsStat: '24+',
  establishedYear: '2002',
  coverageStat: 'Delhi NCR',
  aboutHeading: 'Family-run expertise across the NCR.',
  aboutBody:
    'Indian Pest Control began in 2002 with a focus on careful diagnosis and dependable service. We serve homes, offices, factories and institutions across Delhi NCR.',
  aboutPoints: [
    'Trained, uniformed technicians',
    'Written service reports and follow-up plans',
    'Targeted, low-odour treatment options'
  ],
  ctaHeading: 'Ready for a quote or inspection?',
  ctaSubtitle: 'Tell us what you are seeing and request a convenient time.',
  footerTagline: 'Professional pest management in Delhi NCR since 2002.',
  serviceAreas: 'Delhi · Gurugram · Noida · Greater Noida · Ghaziabad · Faridabad'
};

export const defaultContactSettings: ContactSettings = {
  phone: '+919810012345',
  whatsapp: '919810012345',
  email: 'care@indianpestcontrol.in',
  address: 'New Delhi, Delhi NCR',
  hours: 'Mon–Sun, 8:00 AM – 9:00 PM'
};

export const defaultServices: CmsServiceItem[] = services.map((s) => ({
  ...s,
  published: true
}));

export const defaultTestimonials: TestimonialItem[] = [
  {
    name: 'Ritu Malhotra',
    place: 'DLF Phase 3, Gurugram',
    text: 'Our cockroach problem was gone after one visit and the technician came back for a follow-up check on time.',
    rating: 5,
    published: true
  },
  {
    name: 'Amit Verma',
    place: 'Sector 62, Noida',
    text: 'Termite treatment for our office was neat, low-odour, and properly documented with clear warranty terms.',
    rating: 5,
    published: true
  },
  {
    name: 'Dr. S. Kapoor',
    place: 'Vasant Kunj, Delhi',
    text: 'They handled rodent proofing at our clinic discreetly after hours. Reliable quarterly service.',
    rating: 5,
    published: true
  }
];

export const defaultBlogPosts: BlogItem[] = [
  {
    title: '5 signs of termites before visible damage shows',
    slug: '5-signs-of-termites-before-visible-damage-shows',
    tag: 'Termites',
    excerpt:
      'Mud tubes along skirting boards, hollow-sounding woodwork, and discarded wings near windows are early warnings worth inspecting promptly.',
    body: 'Subterranean termites often build concealed mud tubes along walls, skirting boards, and door frames before any timber surface looks damaged. Tap wooden frames gently for a hollow sound and watch for discarded wings near lights or window sills during humid weather.',
    published: true
  },
  {
    title: 'Monsoon pest checklist for Delhi NCR homes',
    slug: 'monsoon-pest-checklist-for-delhi-ncr-homes',
    tag: 'Seasonal',
    excerpt:
      'High humidity brings drain flies, cockroaches, mosquitoes, and silverfish indoors. Check trap seals, standing trays, and kitchen gaps.',
    body: 'Monsoon moisture creates ideal breeding conditions around balcony drains, AC drip trays, and under-sink cabinets. Keep dry food sealed, clear standing water every 48 hours, and repair gaps around utility pipes.',
    published: true
  },
  {
    title: 'Why spraying alone never solves rodent problems',
    slug: 'why-spraying-alone-never-solves-rodent-problems',
    tag: 'Rodents',
    excerpt:
      'Effective rat and mice control pairs structural entry-point proofing and sanitation with targeted bait stations and follow-up monitoring.',
    body: 'Rats and mice travel along concealed wiring ducts, drain lines, and under-door gaps. Lasting control requires identifying entry holes, sealing access points, placing tamper-resistant monitoring stations, and reviewing results on follow-up visits.',
    published: true
  }
];

export const defaultGalleryItems: GalleryItem[] = [
  {
    title: 'Residential kitchen gel treatment',
    tag: 'Cockroach Control · Gurugram',
    caption: 'Odourless gel baiting and hinge-area treatment in an occupied family apartment.',
    imageUrl: '',
    alt: 'Residential kitchen gel treatment',
    published: true
  },
  {
    title: 'Commercial pantry & drain inspection',
    tag: 'Restaurant · New Delhi',
    caption: 'After-hours crack, crevice, and drain sanitising service with documentation.',
    imageUrl: '',
    alt: 'Commercial pantry and drain inspection',
    published: true
  },
  {
    title: 'Industrial warehouse monitoring',
    tag: 'Rodent & Fumigation · Greater Noida',
    caption: 'Perimeter bait stations and entry-point proofing for storage bays.',
    imageUrl: '',
    alt: 'Industrial warehouse monitoring',
    published: true
  },
  {
    title: 'Post-construction termite barrier',
    tag: 'Termite Control · Faridabad',
    caption: 'Targeted drill-and-inject wall perimeter treatment with written warranty.',
    imageUrl: '',
    alt: 'Post-construction termite barrier',
    published: true
  },
  {
    title: 'Food plant audit-ready service',
    tag: 'IPM Programme · Noida',
    caption: 'Scheduled inspection logs and compliance checklists for commercial kitchens.',
    imageUrl: '',
    alt: 'Food plant audit-ready service',
    published: true
  },
  {
    title: 'Housing society anti-larval drive',
    tag: 'Mosquito Control · Ghaziabad',
    caption: 'Garden drain larviciding and targeted outdoor misting programme.',
    imageUrl: '',
    alt: 'Housing society anti-larval drive',
    published: true
  }
];

export const defaultFaqs: FaqItem[] = [
  {
    question: 'Are treatments safe for children and pets?',
    answer:
      'Preparation and product placement are explained by the technician. Follow all re-entry and safety instructions provided for the specific treatment.',
    published: true
  },
  {
    question: 'How long does a service take?',
    answer:
      'A typical apartment visit can take 60–90 minutes. Termite and fumigation work may require more time.',
    published: true
  },
  {
    question: 'Do you provide a warranty?',
    answer:
      'Warranty scope and duration depend on the pest and treatment. Confirm written terms before work begins.',
    published: true
  },
  {
    question: 'Which areas do you serve?',
    answer: 'Delhi, Gurugram, Noida, Greater Noida, Ghaziabad and Faridabad.',
    published: true
  },
  {
    question: 'Do I need to be present?',
    answer: 'An authorised adult should be available for access and post-treatment instructions.',
    published: true
  }
];

export const defaultIndustries: IndustryItem[] = [
  {
    icon: '🏡',
    name: 'Residential',
    description: 'Flats, villas and societies with child- and pet-conscious treatment options.',
    published: true
  },
  {
    icon: '🏢',
    name: 'Commercial',
    description: 'Offices, restaurants, hotels and retail with discreet scheduling.',
    published: true
  },
  {
    icon: '🏭',
    name: 'Industrial',
    description: 'Warehouses and food plants with audit-ready documentation.',
    published: true
  },
  {
    icon: '🏥',
    name: 'Institutional',
    description: 'Schools, hospitals and hostels using hygiene-first methods.',
    published: true
  }
];

export const defaultProcessSteps: ProcessItem[] = [
  { step: 1, title: 'Request', description: 'Call or send an inspection or quote request.', published: true },
  { step: 2, title: 'Inspect', description: 'A technician identifies pests and entry points.', published: true },
  { step: 3, title: 'Quote', description: 'Receive a clear scope and written pricing.', published: true },
  { step: 4, title: 'Treat', description: 'Targeted application with preparation guidance.', published: true },
  { step: 5, title: 'Follow up', description: 'Report, warranty and scheduled re-checks.', published: true }
];
