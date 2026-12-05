/**
 * Brand catalog, scroll story chapters, and palette presets for ALBOE.
 * All factual details (offerings, tagline, address, social handles) are sourced
 * strictly from the official ALBOE brand sheet.
 */

export const BRAND = {
  name: 'ALBOE',
  tagline: 'A Little Bit Of Everything',
  address: 'Shop No.1 & 7, BPS Plaza, Devidayal Road, Mulund (W), Mumbai 400080',
  shortAddress: 'Shop No.1 & 7, BPS Plaza, Devidayal Rd, Mulund (W), Mumbai',
  mapUrl:
    'https://www.google.com/maps/search/?api=1&query=BPS+Plaza+Devidayal+Road+Mulund+West+Mumbai+400080',
  facebookUrl: 'https://www.facebook.com/alboe.everything',
  facebookHandle: 'www.facebook.com/alboe.everything',
  instagramUrl: 'https://www.instagram.com/alboe.everything',
  instagramHandle: '@alboe.everything',
};

export const STORY_CHAPTERS = [
  {
    id: 'hero',
    index: '00',
    eyebrow: 'Mulund (W), Mumbai · Shop No.1 & 7',
    title: 'A Little Bit Of Everything, Harmonized.',
    body:
      'Step inside an architectural story where bare rooms come alive. Scroll to watch nine essential home furnishing layers assemble into one cohesive living and bedroom sanctuary.',
    layers: ['Architectural Shell', 'Curated Palette'],
    progressRange: [0.0, 0.14],
  },
  {
    id: 'foundation',
    index: '01',
    eyebrow: 'Layer 01 & 02 · Flooring & Wallpapers',
    title: 'Ground the space from floor to wall.',
    body:
      'Every room begins with its surfaces. Warm timber-grain flooring planks lock cleanly into place while tactile, richly textured wallpapers dress vertical planes with quiet depth.',
    layers: ['Flooring', 'Wallpapers'],
    progressRange: [0.14, 0.34],
  },
  {
    id: 'living',
    index: '02',
    eyebrow: 'Layer 03, 04 & 05 · Sofa, Upholstery & Cushions',
    title: 'Sculptural seating, tailored in texture.',
    body:
      'A grounded sofa frame rises with custom upholstery weaves and plump accent cushions—balancing crisp architectural lines with sink-in everyday comfort.',
    layers: ['Sofa', 'Upholstery', 'Cushions'],
    progressRange: [0.34, 0.56],
  },
  {
    id: 'light',
    index: '03',
    eyebrow: 'Layer 06 & 07 · Curtains & Blinds',
    title: 'Shape the daylight, frame the view.',
    body:
      'Full-length pleated curtains soften the window bay while precision slatted blinds tilt to filter afternoon sunbeams into warm, rhythmic shadows.',
    layers: ['Curtains', 'Blinds'],
    progressRange: [0.56, 0.74],
  },
  {
    id: 'sanctuary',
    index: '04',
    eyebrow: 'Layer 08 & 09 · Mattress & Bed & Bath',
    title: 'Engineered rest meets soft linen ritual.',
    body:
      'In the adjoining suite, multi-layer mattress support settles onto the bed frame, finished with breathable bed linens and plush bath textiles.',
    layers: ['Mattress', 'Bed & Bath'],
    progressRange: [0.74, 0.90],
  },
  {
    id: 'reveal',
    index: '05',
    eyebrow: 'Complete Transformation · Drag to Explore',
    title: 'From bare structure to lived-in sanctuary.',
    body:
      'Drag the 3D room or scrub the Before & After control to compare the bare architectural shell against a complete ALBOE interior.',
    layers: ['All 9 Categories', 'Interactive 360°'],
    progressRange: [0.90, 1.0],
  },
];

export const OFFERINGS = [
  {
    id: 'curtains',
    title: 'Curtains',
    zone: 'Window Dressing',
    chapterTarget: 0.64,
    summary:
      'Sheers, blackout drapes, and tailored pleats that soften natural light and anchor room height.',
    highlights: [
      'Daytime sheer layering & room-darkening drapes',
      'Tailored eyelet, pinch-pleat, and ripple-fold headers',
      'Coordinated alongside your sofa and wallpaper tones',
    ],
    swatchColor: '#E8DFD1',
    accentColor: '#A88F82',
  },
  {
    id: 'blinds',
    title: 'Blinds',
    zone: 'Light Control',
    chapterTarget: 0.67,
    summary:
      'Clean architectural window treatments designed for crisp glare control and daytime privacy.',
    highlights: [
      'Roller, Venetian, Roman, and zebra-style mechanisms',
      'Precision tilt control for harsh afternoon sun',
      'Compact profiles ideal for modern urban windows',
    ],
    swatchColor: '#B8916A',
    accentColor: '#5B3E2B',
  },
  {
    id: 'upholstery',
    title: 'Upholstery',
    zone: 'Tactile Surfaces',
    chapterTarget: 0.44,
    summary:
      'Durable, character-rich furnishing fabrics to dress new seating or reimagine heirloom pieces.',
    highlights: [
      'Woven linen-blends, textured bouclé, velvet, and chenille',
      'Curated rub-friendly weaves suited for daily living',
      'Compare swatches directly under showroom lighting',
    ],
    swatchColor: '#B5533C',
    accentColor: '#4A2E28',
  },
  {
    id: 'bed-and-bath',
    title: 'Bed & Bath',
    zone: 'Private Sanctuary',
    chapterTarget: 0.84,
    summary:
      'Crisp bedsheets, layered throws, and absorbent bath essentials crafted for daily calm.',
    highlights: [
      'Breathable cotton weaves suited to Mumbai’s climate',
      'Coordinated duvet covers, pillow shams, and throws',
      'Plush bath towels and mats in restful neutrals',
    ],
    swatchColor: '#F2ECE4',
    accentColor: '#8B7364',
  },
  {
    id: 'cushions',
    title: 'Cushions',
    zone: 'Layered Accents',
    chapterTarget: 0.49,
    summary:
      'Expressive throw cushions and supportive inserts that bring color, pattern, and contrast to seating.',
    highlights: [
      'Mix geometric motifs, piping details, and solid weaves',
      'Instant seasonal refresh for sofas, benches, and beds',
      'Balanced fills that hold their loft and shape',
    ],
    swatchColor: '#D4261E',
    accentColor: '#E1C8B0',
  },
  {
    id: 'mattress',
    title: 'Mattress',
    zone: 'Rest & Support',
    chapterTarget: 0.80,
    summary:
      'Multi-layer sleep surfaces balancing spinal alignment, pressure relief, and breathable comfort.',
    highlights: [
      'Compare firmness profiles in person before choosing',
      'Layered core construction with quilted comfort tops',
      'Paired seamlessly with matching bed linen sizes',
    ],
    swatchColor: '#EAE4DC',
    accentColor: '#6C584C',
  },
  {
    id: 'sofa',
    title: 'Sofa',
    zone: 'Living Centerpiece',
    chapterTarget: 0.42,
    summary:
      'Proportioned seating built around your floor plan, upholstered in your chosen texture and tone.',
    highlights: [
      'Compact two-seaters, three-seaters, and L-sectionals',
      'Select both silhouette and upholstery fabric together',
      'Matched on the spot with cushions and curtains',
    ],
    swatchColor: '#DDD3C5',
    accentColor: '#3D1816',
  },
  {
    id: 'flooring',
    title: 'Flooring',
    zone: 'Architectural Base',
    chapterTarget: 0.22,
    summary:
      'Warm wood-look planks and resilient surface finishes that establish the tone of every room.',
    highlights: [
      'Plank & herringbone grains across warm to deep oaks',
      'Clean interlocking finishes for living and bedroom floors',
      'Hold flooring planks next to curtain & sofa swatches',
    ],
    swatchColor: '#9E734E',
    accentColor: '#4B3221',
  },
  {
    id: 'wallpapers',
    title: 'Wallpapers',
    zone: 'Vertical Character',
    chapterTarget: 0.27,
    summary:
      'Feature-wall textures, subtle architectural prints, and botanical motifs that transform flat walls.',
    highlights: [
      'Grasscloth-inspired weaves, plaster textures & line motifs',
      'Instant depth behind sofas, headboards, and dining bays',
      'Preview pattern scale alongside upholstery & drapes',
    ],
    swatchColor: '#DFD4C6',
    accentColor: '#8C7264',
  },
];

export const UPHOLSTERY_PRESETS = [
  {
    id: 'oatmeal',
    name: 'Oatmeal Bouclé',
    sofaHex: '#DED5C8',
    sofaRoughness: 0.88,
    cushionColors: ['#C9251E', '#B56345', '#EFE7DC'],
    curtainHex: '#F3EDE3',
    wallpaperTint: '#E5DDD1',
  },
  {
    id: 'crimson',
    name: 'Alboe Crimson',
    sofaHex: '#9E231E',
    sofaRoughness: 0.72,
    cushionColors: ['#EAE0D3', '#C99E76', '#4A2622'],
    curtainHex: '#F5EFE6',
    wallpaperTint: '#E9E0D4',
  },
  {
    id: 'terracotta',
    name: 'Terracotta Weave',
    sofaHex: '#AD5740',
    sofaRoughness: 0.84,
    cushionColors: ['#F0E7DA', '#5E4238', '#C9251E'],
    curtainHex: '#EFE6D8',
    wallpaperTint: '#E2D8CB',
  },
  {
    id: 'espresso',
    name: 'Espresso Chenille',
    sofaHex: '#462B26',
    sofaRoughness: 0.78,
    cushionColors: ['#D92E26', '#E5D9C8', '#BA8B63'],
    curtainHex: '#EFE7DC',
    wallpaperTint: '#E4DAD0',
  },
];

export const FLOOR_PRESETS = [
  { id: 'honey-oak', name: 'Warm Honey Oak', base: '#A97C53', grain: '#7D5433' },
  { id: 'walnut', name: 'Smoked Walnut', base: '#5E3D28', grain: '#3D2415' },
  { id: 'ash', name: 'Bleached Ash', base: '#CAB79E', grain: '#A48E74' },
];

export const LIGHTING_MOODS = [
  { id: 'daylight', name: 'Morning Light' },
  { id: 'golden', name: 'Golden Hour' },
  { id: 'evening', name: 'Evening Lamp' },
];
