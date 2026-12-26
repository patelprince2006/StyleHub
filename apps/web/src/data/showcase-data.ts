export interface HairstyleItem {
  id: string;
  name: string;
  tag: string;
  faceShapes: string[];
  maintenance: 'Low' | 'Medium' | 'Tailored';
  duration: string;
  description: string;
  image: string;
  aiTip: string;
}

export interface ShowcaseSalon {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  city: string;
  rating: number;
  reviewCount: number;
  distance: string;
  priceRange: '₹₹' | '₹₹₹' | '₹₹₹₹';
  isOpen: boolean;
  hoursToday: string;
  image: string;
  description: string;
  specialties: string[];
  verified: boolean;
}

export interface ShowcaseStylist {
  id: string;
  name: string;
  role: string;
  salonName: string;
  specialization: string;
  experienceYears: number;
  rating: number;
  avatar: string;
  bio: string;
  portfolio: { title: string; image: string }[];
}

export interface ShowcaseProduct {
  id: string;
  name: string;
  category: 'Hair Oils' | 'Hair Wax' | 'Shampoo' | 'Beard Care' | 'Styling Products';
  volume: string;
  price: string;
  tagline: string;
  ingredients: string[];
  ritual: string;
  image: string;
}

export const HAIRSTYLES: HairstyleItem[] = [
  {
    id: 'fade',
    name: 'Fade',
    tag: 'Precision Taper',
    faceShapes: ['Oval', 'Square', 'Heart'],
    maintenance: 'Medium',
    duration: '40 min',
    description:
      'Seamless skin-to-crown graduation engineered with micro-clipper detailing and crisp temple geometry.',
    image:
      'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85',
    aiTip:
      'A mid-to-high drop fade elongates cheekbones while sharpening jawline contrast.',
  },
  {
    id: 'buzz-cut',
    name: 'Buzz Cut',
    tag: 'Architectural Minimal',
    faceShapes: ['Oval', 'Square', 'Diamond'],
    maintenance: 'Low',
    duration: '25 min',
    description:
      'Uniform sculptural length paired with razor-edged hairline symmetry for effortless commanding presence.',
    image:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=85',
    aiTip:
      'Guard #2 on top with a tapered #0.5 temple edge balances angular brow proportions.',
  },
  {
    id: 'pompadour',
    name: 'Pompadour',
    tag: 'Elevated Volume',
    faceShapes: ['Round', 'Oval', 'Triangle'],
    maintenance: 'Tailored',
    duration: '50 min',
    description:
      'Swept-back crown height with structured side control—delivering timeless editorial polish and movement.',
    image:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=85',
    aiTip:
      'Vertical crown volume adds balanced proportion for rounder or shorter facial profiles.',
  },
  {
    id: 'undercut',
    name: 'Undercut',
    tag: 'High Contrast',
    faceShapes: ['Oval', 'Diamond', 'Oblong'],
    maintenance: 'Medium',
    duration: '45 min',
    description:
      'Disconnected razor-clean sides beneath a versatile, textured top layer built for slick or effortless styling.',
    image:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85',
    aiTip:
      'Sharp disconnection frames the upper temple and accentuates cheekbone definition.',
  },
  {
    id: 'textured-crop',
    name: 'Textured Crop',
    tag: 'Modern Editorial',
    faceShapes: ['Oblong', 'Heart', 'Oval'],
    maintenance: 'Low',
    duration: '40 min',
    description:
      'Point-cut choppy crown layers with a soft forward fringe—designed for natural matte volume and motion.',
    image:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85',
    aiTip:
      'Feathered fringe texture softens high foreheads while adding organic crown density.',
  },
  {
    id: 'classic-haircut',
    name: 'Classic Haircut',
    tag: 'Bespoke Scissor Cut',
    faceShapes: ['All Face Shapes'],
    maintenance: 'Low',
    duration: '45 min',
    description:
      'All-scissor tailored silhouette with natural taper around the ears and neck for timeless boardroom-to-evening versatility.',
    image:
      'https://images.unsplash.com/photo-1534030347209-467a5b0ad3e6?auto=format&fit=crop&w=900&q=85',
    aiTip:
      'Soft scissor-over-comb graduation adapts effortlessly to natural hair growth whorls.',
  },
];

export const AI_SAMPLE_MODELS = [
  {
    id: 'model-1',
    label: 'Studio Profile A',
    faceShape: 'Oval-Square Hybrid',
    jawRatio: 88,
    symmetry: 94,
    density: 'Medium-Thick',
    beforeImage:
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'model-2',
    label: 'Studio Profile B',
    faceShape: 'Sculpted Diamond',
    jawRatio: 91,
    symmetry: 92,
    density: 'Coarse Textured',
    beforeImage:
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'model-3',
    label: 'Studio Profile C',
    faceShape: 'Classic Oval',
    jawRatio: 85,
    symmetry: 96,
    density: 'Fine-Layered',
    beforeImage:
      'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=900&q=85',
  },
];

export const SHOWCASE_SALONS: ShowcaseSalon[] = [
  {
    id: 'atelier-lumiere',
    name: 'Aura Hair & Grooming Studio',
    category: 'Hair & Styling Studio',
    neighborhood: 'Bandra West, Linking Rd',
    city: 'Mumbai, MH',
    rating: 4.9,
    reviewCount: 248,
    distance: '1.2 km',
    priceRange: '₹₹₹₹',
    isOpen: true,
    hoursToday: '09:30 – 21:00',
    image:
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1000&q=85',
    description:
      'An architectural hair, color, and botanical scalp ritual sanctuary featuring private styling suites and precision scissor work.',
    specialties: ['Editorial Scissor Cuts', 'Botanical Scalp Ritual', 'Dimensional Gloss'],
    verified: true,
  },
  {
    id: 'maison-noir',
    name: 'Maison Noir Grooming',
    category: 'Barbershop & Grooming',
    neighborhood: 'Indiranagar, 12th Main',
    city: 'Bengaluru, KA',
    rating: 4.9,
    reviewCount: 192,
    distance: '1.8 km',
    priceRange: '₹₹₹',
    isOpen: true,
    hoursToday: '10:00 – 21:30',
    image:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1000&q=85',
    description:
      'Contemporary gentleman’s atelier uniting skin fades, hot-towel straight-razor shaves, and charcoal facial treatments.',
    specialties: ['Precision Skin Fade', 'Hot Towel Straight Razor', 'Beard Sculpting'],
    verified: true,
  },
  {
    id: 'kuro-studio',
    name: 'Kuro Minimalist Hair',
    category: 'Unisex Luxury Salon',
    neighborhood: 'Koregaon Park',
    city: 'Pune, MH',
    rating: 4.8,
    reviewCount: 164,
    distance: '2.4 km',
    priceRange: '₹₹₹',
    isOpen: true,
    hoursToday: '09:00 – 20:00',
    image:
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=85',
    description:
      'Japanese-inspired dry cutting, textured crops, and restorative keratin rituals inside a tranquil dark-oak space.',
    specialties: ['Japanese Dry Cut', 'Textured Crop', 'Keratin Silk'],
    verified: true,
  },
  {
    id: 'sora-aesthetics',
    name: 'Sora Skin & Scalp Lab',
    category: 'Spa, Skin & Aesthetics',
    neighborhood: 'Greater Kailash I',
    city: 'New Delhi, DL',
    rating: 5.0,
    reviewCount: 118,
    distance: '3.1 km',
    priceRange: '₹₹₹₹',
    isOpen: false,
    hoursToday: 'Closed · Opens 09:00',
    image:
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=85',
    description:
      'Clinical micro-mist scalp analysis and luxury aesthetic grooming tailored to restore hair density and skin clarity.',
    specialties: ['Micro-Mist Head Spa', 'LED Recovery', 'Custom Elixir Facial'],
    verified: true,
  },
];

export const SHOWCASE_STYLISTS: ShowcaseStylist[] = [
  {
    id: 'julian-moreau',
    name: 'Aarav Mehta',
    role: 'Creative Director & Master Stylist',
    salonName: 'Aura Hair & Grooming Studio',
    specialization: 'Editorial Cuts & Textured Silhouettes',
    experienceYears: 11,
    rating: 4.98,
    avatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=85',
    bio: 'Trained across Mumbai and London editorial runways, Aarav crafts natural-growth haircuts designed to hold their shape effortlessly for weeks.',
    portfolio: [
      {
        title: 'Structured Crop',
        image:
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=80',
      },
      {
        title: 'Editorial Taper',
        image:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=80',
      },
      {
        title: 'Classic Layer',
        image:
          'https://images.unsplash.com/photo-1534030347209-467a5b0ad3e6?auto=format&fit=crop&w=500&q=80',
      },
    ],
  },
  {
    id: 'marcus-thorne',
    name: 'Marcus Thorne',
    role: 'Lead Master Barber',
    salonName: 'Maison Noir Grooming',
    specialization: 'Skin Fades & Straight-Razor Architecture',
    experienceYears: 9,
    rating: 4.95,
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=85',
    bio: 'Renowned for zero-line fade transitions and bespoke beard geometry tailored to cranial proportions and jawline strength.',
    portfolio: [
      {
        title: 'Drop Skin Fade',
        image:
          'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=500&q=80',
      },
      {
        title: 'Sculpted Beard',
        image:
          'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=500&q=80',
      },
      {
        title: 'Slick Undercut',
        image:
          'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=500&q=80',
      },
    ],
  },
  {
    id: 'aria-kurosawa',
    name: 'Aria Kurosawa',
    role: 'Senior Texture & Scalp Specialist',
    salonName: 'Kuro Minimalist Hair',
    specialization: 'Japanese Dry Cutting & Holistic Hair Health',
    experienceYears: 8,
    rating: 5.0,
    avatar:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=700&q=85',
    bio: 'Combines micro-scissor dry carving with clinical scalp restoration for weightless movement and luminous finish.',
    portfolio: [
      {
        title: 'Feather Crop',
        image:
          'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=500&q=80',
      },
      {
        title: 'Modern Pompadour',
        image:
          'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=500&q=80',
      },
      {
        title: 'Silk Blowout',
        image:
          'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=500&q=80',
      },
    ],
  },
];

export const SHOWCASE_PRODUCTS: ShowcaseProduct[] = [
  {
    id: 'elixir-oil',
    name: 'Noir Saffron & Argan Hair Oil',
    category: 'Hair Oils',
    volume: '50 ml',
    price: '₹1,290',
    tagline: 'Weightless cold-pressed radiance for coarse & textured lengths',
    ingredients: ['Cold-Pressed Moroccan Argan', 'Saffron Stamen Extract', 'Abyssinian Seed'],
    ritual: 'Warm 2 drops between palms and glide through damp mid-lengths before styling.',
    image:
      'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=85',
  },
  {
    id: 'obsidian-wax',
    name: 'Obsidian Matte Sculpting Wax',
    category: 'Hair Wax',
    volume: '75 g',
    price: '₹890',
    tagline: 'Pliable all-day architectural hold with zero synthetic shine',
    ingredients: ['Volcanic Kaolin Clay', 'Beeswax Cera Alba', 'Cedarwood Resin'],
    ritual: 'Emulsify a pea-sized amount cleanly in fingertips and shape dry hair.',
    image:
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=85',
  },
  {
    id: 'charcoal-shampoo',
    name: 'Binchotan Botanical Shampoo',
    category: 'Shampoo',
    volume: '250 ml',
    price: '₹950',
    tagline: 'Sulfate-free purifying cleanser balancing scalp microbiome',
    ingredients: ['Japanese Binchotan Charcoal', 'Rosemary Hydrosol', 'Panthenol B5'],
    ritual: 'Massage into wet scalp for 60 seconds to dissolve buildup and energize follicles.',
    image:
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=85',
  },
  {
    id: 'cedar-beard-balm',
    name: 'Velvet Cedar Beard Conditioning Serum',
    category: 'Beard Care',
    volume: '50 ml',
    price: '₹1,050',
    tagline: 'Softens coarse facial hair while calming skin beneath the beard',
    ingredients: ['Jojoba Esters', 'Calabrian Bergamot', 'Squalane Olive'],
    ritual: 'Apply daily after warm towel cleansing along the jawline and cheeks.',
    image:
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=85',
  },
  {
    id: 'mineral-mist',
    name: 'Atelier Thermal Sea-Salt Mist',
    category: 'Styling Products',
    volume: '150 ml',
    price: '₹790',
    tagline: 'Pre-blowout mineral texture spray with 230°C heat protection',
    ingredients: ['Dead Sea Magnesium', 'Hydrolyzed Rice Protein', 'White Tea'],
    ritual: 'Mist evenly onto towel-dried hair and blow-dry upward for natural volume.',
    image:
      'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=85',
  },
];

export const SHOWCASE_TESTIMONIALS = [
  {
    id: 't1',
    quote:
      'StyleHub transformed how our studio manages bookings and client retention. From verification to stylist schedules, every touchpoint feels seamless.',
    author: 'Ananya Deshmukh',
    role: 'Founder, Aura Hair & Grooming Studio · Mumbai',
    tag: 'Verified Studio Owner',
  },
  {
    id: 't2',
    quote:
      'Previewing cut silhouettes against my facial proportions before walking into the chair completely removed the guesswork. Best grooming experience I have had.',
    author: 'Kabir Malhotra',
    role: 'Product Designer · Bengaluru',
    tag: 'StyleHub Member',
  },
  {
    id: 't3',
    quote:
      'Having my specialization, years of craft, and portfolio organized under a verified studio lets new clients trust my chair before we even shake hands.',
    author: 'Aarav Mehta',
    role: 'Creative Director · 11 yrs exp',
    tag: 'Master Stylist',
  },
];
