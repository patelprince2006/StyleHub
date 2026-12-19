import {
  FaceShapeCategory,
  HairLengthCategory,
  HairstyleCategory,
  HairTextureCategory,
  HairTypeCategory,
  MaintenanceLevel,
} from '@prisma/client';

export const PHASE3_HAIRSTYLES_SEED = [
  // ========================
  // MEN (11 Categories)
  // ========================
  {
    name: 'Low Fade',
    slug: 'low-fade',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.SHORT,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.ROUND, FaceShapeCategory.SQUARE],
    description:
      'Subtle graduation starting just above the ear and neckline for refined temple definition and clean structure.',
    stylingTips:
      'Ask your barber for a #0.5 to #2 blend around the ear with natural texture on top; finish with light matte clay.',
    matchingServiceKeywords: ['fade', 'haircut', 'barber', 'precision'],
    previewImage:
      'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Mid Fade',
    slug: 'mid-fade',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.SHORT,
    hairTexture: HairTextureCategory.WAVY,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.SQUARE, FaceShapeCategory.HEART],
    description:
      'Balanced taper beginning midway along the temples, accentuating cheekbones while keeping volume clean at the crown.',
    stylingTips:
      'Refresh every 2-3 weeks; work a pea-sized matte paste through towel-dried hair for separated movement.',
    matchingServiceKeywords: ['fade', 'skin fade', 'haircut', 'crop'],
    previewImage:
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'High Fade',
    slug: 'high-fade',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.SHORT,
    hairTexture: HairTextureCategory.CURLY,
    hairType: HairTypeCategory.THICK,
    maintenance: MaintenanceLevel.HIGH,
    faceShapes: [FaceShapeCategory.ROUND, FaceShapeCategory.OVAL, FaceShapeCategory.SQUARE],
    description:
      'High-contrast taper rising cleanly near the upper temple, visually elongating shorter or rounder facial proportions.',
    stylingTips:
      'Pairs cleanly with cropped tops or curls; use salt spray on damp hair before finger-styling.',
    matchingServiceKeywords: ['fade', 'haircut', 'zero', 'beard'],
    previewImage:
      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Crew Cut',
    slug: 'crew-cut',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.SHORT,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.FINE,
    maintenance: MaintenanceLevel.LOW,
    faceShapes: [FaceShapeCategory.SQUARE, FaceShapeCategory.OVAL, FaceShapeCategory.DIAMOND],
    description:
      'Timeless athletic silhouette featuring tapered sides and slightly longer top hair contoured neatly toward the front hairline.',
    stylingTips:
      'Minimal morning effort; rub light styling cream or natural wax between palms to keep fringe neat.',
    matchingServiceKeywords: ['haircut', 'grooming', 'taper'],
    previewImage:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Buzz Cut',
    slug: 'buzz-cut',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.SHORT,
    hairTexture: HairTextureCategory.COILY,
    hairType: HairTypeCategory.THICK,
    maintenance: MaintenanceLevel.LOW,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.SQUARE, FaceShapeCategory.DIAMOND],
    description:
      'Uniform architectural clipper length with sharp hairline edging that highlights natural bone structure effortlessly.',
    stylingTips:
      'Keep scalp hydrated with lightweight botanical scalp serum and SPF protection outdoors.',
    matchingServiceKeywords: ['buzz', 'haircut', 'clipper', 'grooming'],
    previewImage:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Pompadour',
    slug: 'pompadour',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.WAVY,
    hairType: HairTypeCategory.THICK,
    maintenance: MaintenanceLevel.HIGH,
    faceShapes: [FaceShapeCategory.ROUND, FaceShapeCategory.OVAL, FaceShapeCategory.HEART],
    description:
      'Sculpted frontal volume swept gracefully back over clean tapered sides for vertical height and tailored poise.',
    stylingTips:
      'Blow-dry upward using a vented brush with heat-protectant mousse, then lock height with medium-shine pomade.',
    matchingServiceKeywords: ['pompadour', 'styling', 'haircut', 'blowout'],
    previewImage:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Undercut',
    slug: 'undercut',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.DIAMOND, FaceShapeCategory.RECTANGLE],
    description:
      'Sharp disconnected contrast between closely clipped sides and an adaptable, textured medium-length top section.',
    stylingTips:
      'Style sleek back with pomade for formal occasions or tousle forward with matte clay for casual wear.',
    matchingServiceKeywords: ['undercut', 'haircut', 'fade', 'styling'],
    previewImage:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Textured Crop',
    slug: 'textured-crop',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.LOW,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.ROUND, FaceShapeCategory.RECTANGLE, FaceShapeCategory.HEART],
    description:
      'Point-cut choppy top layers paired with a soft French fringe and clean taper for natural dimension without daily heat.',
    stylingTips:
      'Apply dry matte hair wax to dry hair at the roots and pinch ends forward for effortless separation.',
    matchingServiceKeywords: ['crop', 'haircut', 'textured', 'fade'],
    previewImage:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Side Part',
    slug: 'side-part',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.FINE,
    maintenance: MaintenanceLevel.LOW,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.ROUND, FaceShapeCategory.SQUARE, FaceShapeCategory.HEART],
    description:
      'Clean asymmetric parting that softens angular features and adds subtle diagonal balance across forehead proportions.',
    stylingTips:
      'Comb along natural crown growth with a light water-soluble pomade or grooming cream.',
    matchingServiceKeywords: ['side part', 'haircut', 'executive', 'styling'],
    previewImage:
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Curly Hairstyle',
    slug: 'curly-hairstyle',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.CURLY,
    hairType: HairTypeCategory.THICK,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.RECTANGLE, FaceShapeCategory.DIAMOND],
    description:
      'Defined natural curls shaped with gentle taper at the nape and sideburns so curls frame the brow without bulk.',
    stylingTips:
      'Use sulfate-free hydrating cleanser and scrunch leave-in curl cream into soaking wet hair.',
    matchingServiceKeywords: ['curl', 'haircut', 'dry cut', 'spa'],
    previewImage:
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Long Hairstyle',
    slug: 'long-hairstyle',
    category: HairstyleCategory.MEN,
    hairLength: HairLengthCategory.LONG,
    hairTexture: HairTextureCategory.WAVY,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.SQUARE, FaceShapeCategory.DIAMOND, FaceShapeCategory.OVAL],
    description:
      'Shoulder-skimming layered flow cut with subtle internal weight removal to soften strong jawlines.',
    stylingTips:
      'Apply two drops of argan oil to mid-lengths after washing; trim split ends every 8-10 weeks.',
    matchingServiceKeywords: ['long', 'layered', 'haircut', 'keratin', 'spa'],
    previewImage:
      'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=900&q=85',
  },

  // ========================
  // WOMEN (8 Categories)
  // ========================
  {
    name: 'Bob Cut',
    slug: 'bob-cut',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.SHORT,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.FINE,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.HEART, FaceShapeCategory.SQUARE],
    description:
      'Crisp jawline-grazing silhouette with beveled ends that accentuates neck posture and frames cheekbones with French clarity.',
    stylingTips:
      'Mist lightweight volumizing spray at roots and smooth ends inward using a round ceramic brush.',
    matchingServiceKeywords: ['bob', 'haircut', 'dry cut', 'styling'],
    previewImage:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Pixie Cut',
    slug: 'pixie-cut',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.SHORT,
    hairTexture: HairTextureCategory.WAVY,
    hairType: HairTypeCategory.FINE,
    maintenance: MaintenanceLevel.HIGH,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.HEART, FaceShapeCategory.DIAMOND],
    description:
      'Feathered cropped cut with wispy side-swept crown texture that spotlights eyes and delicate facial symmetry.',
    stylingTips:
      'Warm a fingernail amount of flexible fiber cream between fingers to define crown wisps.',
    matchingServiceKeywords: ['pixie', 'haircut', 'dry cut', 'styling'],
    previewImage:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Layered Hair',
    slug: 'layered-hair',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.WAVY,
    hairType: HairTypeCategory.THICK,
    maintenance: MaintenanceLevel.LOW,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.ROUND, FaceShapeCategory.SQUARE, FaceShapeCategory.RECTANGLE],
    description:
      'Graduated face-framing layers releasing heavy bulk while introducing buoyant bounce around cheekbones and collarbones.',
    stylingTips:
      'Use a hydrating oil serum on ends and air-dry or diffuse lightly for effortless salon bounce.',
    matchingServiceKeywords: ['layered', 'haircut', 'blowout', 'hair spa'],
    previewImage:
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Long Waves',
    slug: 'long-waves',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.LONG,
    hairTexture: HairTextureCategory.WAVY,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.SQUARE, FaceShapeCategory.RECTANGLE, FaceShapeCategory.OVAL, FaceShapeCategory.DIAMOND],
    description:
      'Cascading S-waves beginning below the cheekbone to soften angular corners and lend romantic movement.',
    stylingTips:
      'Apply heat protectant prior to 32mm barrel waves, let coils cool pinned, then brush gently with wide-tooth comb.',
    matchingServiceKeywords: ['waves', 'blowout', 'styling', 'balayage', 'colour'],
    previewImage:
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Curtain Bangs',
    slug: 'curtain-bangs',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.RECTANGLE, FaceShapeCategory.HEART, FaceShapeCategory.OVAL, FaceShapeCategory.ROUND],
    description:
      'Center-parted cheekbone-skimming fringe blending seamlessly into side layers to balance wider foreheads or long faces.',
    stylingTips:
      'Roll bangs onto a medium Velcro roller while cooling after blow-drying away from the center part.',
    matchingServiceKeywords: ['bangs', 'fringe', 'haircut', 'styling'],
    previewImage:
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Butterfly Cut',
    slug: 'butterfly-cut',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.LONG,
    hairTexture: HairTextureCategory.WAVY,
    hairType: HairTypeCategory.THICK,
    maintenance: MaintenanceLevel.MEDIUM,
    faceShapes: [FaceShapeCategory.ROUND, FaceShapeCategory.SQUARE, FaceShapeCategory.OVAL],
    description:
      'Two-tier winged layering combining short chin-framing feathers with flowing long lengths for airy 90s blowout lift.',
    stylingTips:
      'Use nourishing gloss mask weekly and flip front sections back with a warm blowout brush.',
    matchingServiceKeywords: ['butterfly', 'layered', 'haircut', 'blowout'],
    previewImage:
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Shoulder-Length Hair',
    slug: 'shoulder-length-hair',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.MEDIUM,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.LOW,
    faceShapes: [FaceShapeCategory.OVAL, FaceShapeCategory.HEART, FaceShapeCategory.ROUND, FaceShapeCategory.DIAMOND],
    description:
      'Versatile lob sitting right at the collarbone with discreet internal texturizing for polished air-dry wear.',
    stylingTips:
      'Smooth mid-lengths with two drops of cold-pressed botanical serum for glass-like shine.',
    matchingServiceKeywords: ['lob', 'shoulder', 'haircut', 'hair spa'],
    previewImage:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Straight Hair',
    slug: 'straight-hair',
    category: HairstyleCategory.WOMEN,
    hairLength: HairLengthCategory.LONG,
    hairTexture: HairTextureCategory.STRAIGHT,
    hairType: HairTypeCategory.MEDIUM,
    maintenance: MaintenanceLevel.LOW,
    faceShapes: [FaceShapeCategory.ROUND, FaceShapeCategory.OVAL, FaceShapeCategory.HEART],
    description:
      'Sleek vertical lengths with micro-trimmed perimeter that gently elongates round silhouettes with mirror-smooth luster.',
    stylingTips:
      'Book quarterly keratin gloss treatments and shield with silk serum against humidity.',
    matchingServiceKeywords: ['keratin', 'straight', 'hair spa', 'haircut'],
    previewImage:
      'https://images.unsplash.com/photo-1509967419530-de388c997083?auto=format&fit=crop&w=900&q=85',
  },
];

export function buildPhase3ProductsSeed(salonIds: {
  salon1Id: string;
  salon2Id: string;
  salon3Id: string;
}) {
  return [
    {
      salonId: salonIds.salon2Id,
      name: 'Atelier Matte Sculpting Clay Wax',
      brand: 'Maison Noir Grooming',
      category: 'Hair Wax',
      description:
        'Kaolin & bentonite matte hair clay delivering strong reworkable hold with zero greasy shine—ideal for Textured Crops, Mid Fades, and Side Parts.',
      price: 690,
      volume: '100 g',
      stock: 34,
      image:
        'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=85',
      rating: 4.8,
      reviewCount: 42,
      suitableHairTypes: ['FINE', 'MEDIUM', 'THICK'],
      suitableHairstyles: ['Textured Crop', 'Mid Fade', 'Low Fade', 'High Fade', 'Side Part'],
    },
    {
      salonId: salonIds.salon1Id,
      name: 'Botanical Argan & Rosemary Elixir',
      brand: 'Atelier Lumiere Apothecary',
      category: 'Hair Oils',
      description:
        'Cold-pressed Moroccan argan oil infused with rosemary & squalane to tame frizz, protect blowouts, and nourish medium-to-long lengths.',
      price: 1150,
      volume: '50 ml',
      stock: 28,
      image:
        'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=85',
      rating: 4.9,
      reviewCount: 64,
      suitableHairTypes: ['MEDIUM', 'THICK'],
      suitableHairstyles: ['Long Waves', 'Butterfly Cut', 'Layered Hair', 'Long Hairstyle', 'Straight Hair'],
    },
    {
      salonId: salonIds.salon3Id,
      name: 'Kuro Amino Keratin Bond Shampoo',
      brand: 'Kuro Botanical Lab',
      category: 'Shampoo',
      description:
        'Sulfate-free pH-balanced cleanser enriched with hydrolyzed rice protein to gently cleanse fine and colour-treated hair without stripping moisture.',
      price: 940,
      volume: '250 ml',
      stock: 41,
      image:
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=85',
      rating: 4.7,
      reviewCount: 31,
      suitableHairTypes: ['FINE', 'MEDIUM'],
      suitableHairstyles: ['Bob Cut', 'Pixie Cut', 'Shoulder-Length Hair', 'Curtain Bangs', 'Crew Cut'],
    },
    {
      salonId: salonIds.salon2Id,
      name: 'Cedar & Vetiver Beard Conditioning Balm',
      brand: 'Maison Noir Grooming',
      category: 'Beard Care',
      description:
        'Lightweight shea butter and jojoba conditioning balm that softens coarse facial hair and prevents dryness under sharp fade lines.',
      price: 780,
      volume: '60 ml',
      stock: 25,
      image:
        'https://images.unsplash.com/photo-1626808642875-0aa545482dfb?auto=format&fit=crop&w=800&q=85',
      rating: 4.8,
      reviewCount: 27,
      suitableHairTypes: ['MEDIUM', 'THICK'],
      suitableHairstyles: ['Buzz Cut', 'Mid Fade', 'Low Fade', 'Undercut'],
    },
    {
      salonId: salonIds.salon1Id,
      name: 'Velvet Sea-Salt & Volume Mist',
      brand: 'Atelier Lumiere Apothecary',
      category: 'Styling Products',
      description:
        'Micro-mist texturizing spray providing airy root lift for Curtain Bangs, Pompadours, Layered Hair, and wavy crops without stiffness.',
      price: 820,
      volume: '150 ml',
      stock: 30,
      image:
        'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=85',
      rating: 4.7,
      reviewCount: 38,
      suitableHairTypes: ['FINE', 'MEDIUM'],
      suitableHairstyles: ['Curtain Bangs', 'Pompadour', 'Butterfly Cut', 'Textured Crop', 'Layered Hair'],
    },
    {
      salonId: salonIds.salon3Id,
      name: 'Curl Define Botanical Leave-In Cream',
      brand: 'Kuro Botanical Lab',
      category: 'Styling Products',
      description:
        'Silicone-free aloe and babassu butter emulsion that defines natural spirals and reduces halo frizz in humid Indian climates.',
      price: 980,
      volume: '200 ml',
      stock: 22,
      image:
        'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=85',
      rating: 4.9,
      reviewCount: 49,
      suitableHairTypes: ['MEDIUM', 'THICK'],
      suitableHairstyles: ['Curly Hairstyle', 'Long Waves', 'Layered Hair'],
    },
    {
      salonId: salonIds.salon3Id,
      name: 'Niacinamide Micro-Mist Scalp Tonic',
      brand: 'Kuro Botanical Lab',
      category: 'Scalp Serum',
      description:
        'Cooling cosmetic scalp essence with green tea polyphenols and panthenol designed to soothe scalp skin and reduce tightness.',
      price: 1250,
      volume: '100 ml',
      stock: 19,
      image:
        'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=800&q=85',
      rating: 4.6,
      reviewCount: 19,
      suitableHairTypes: ['FINE', 'MEDIUM', 'THICK'],
      suitableHairstyles: ['Buzz Cut', 'Crew Cut', 'Pixie Cut'],
    },
    {
      salonId: salonIds.salon2Id,
      name: 'Sculpt & Shine Water Pomade',
      brand: 'Maison Noir Grooming',
      category: 'Hair Wax',
      description:
        'Water-soluble medium-to-high hold pomade engineered for sleek Pompadours, Executive Side Parts, and Undercuts with easy rinse-out.',
      price: 720,
      volume: '110 g',
      stock: 29,
      image:
        'https://images.unsplash.com/photo-1599305090598-fe179d501227?auto=format&fit=crop&w=800&q=85',
      rating: 4.8,
      reviewCount: 33,
      suitableHairTypes: ['MEDIUM', 'THICK'],
      suitableHairstyles: ['Pompadour', 'Undercut', 'Side Part'],
    },
  ];
}
