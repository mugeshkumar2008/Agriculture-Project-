export interface CropGuide {
  id: string;
  name: string;
  tamilName: string;
  season: string;
  durationDays: string;
  soilPrep: string;
  irrigation: string;
  nutrients: string;
  pestDisease: string;
  growthStages: Array<{ stage: string; days: string; action: string }>;
  bestPractices: string[];
  storageThresholds: {
    minTempC: number;
    maxTempC: number;
    minHumidityPct: number;
    maxHumidityPct: number;
    targetMoistureNote: string;
  };
}

export const CROP_GUIDES: CropGuide[] = [
  {
    id: 'paddy',
    name: 'Paddy (Rice)',
    tamilName: 'நெல் (Paddy)',
    season: 'Kuruvai (Jun–Sep) / Samba (Aug–Jan)',
    durationDays: '110–135 days',
    soilPrep:
      'Plough twice in summer, puddle wetland thoroughly 3 times, level uniformly, and incorporate 12.5 t/ha well-decomposed farmyard manure or green leaf manure before transplanting.',
    irrigation:
      'Maintain 2.5 cm thin film of water until establishment, then adopt Alternate Wetting and Drying (AWD) to save 20–25% water. Keep field saturated during panicle initiation and flowering; drain 10 days before harvest.',
    nutrients:
      'Apply basal NPK based on soil health card (typical Samba guide: 150:50:50 kg/ha). Split Nitrogen in 4 doses (basal, active tillering, panicle initiation, heading) using Leaf Color Chart.',
    pestDisease:
      'Install pheromone traps (5/acre) for stem borer; watch for leaf folder and brown planthopper. Monitor high-humidity days for Rice Blast and Sheath Blight; avoid excessive nitrogen top-dressing.',
    growthStages: [
      { stage: 'Nursery & Transplanting', days: '0–25 DAT', action: 'Seed treatment with Pseudomonas fluorescens; transplant 2–3 seedlings/hill at 20×10 cm.' },
      { stage: 'Active Tillering', days: '25–45 DAT', action: 'Conoweeder pass at 10-day intervals; first nitrogen top dressing.' },
      { stage: 'Panicle Initiation & Booting', days: '45–75 DAT', action: 'Critical moisture stage; apply potash split and scout for stem borer.' },
      { stage: 'Grain Filling & Ripening', days: '75–115 DAT', action: 'Drain standing water when 80% panicles turn straw yellow; harvest at 20–22% grain moisture.' },
    ],
    bestPractices: [
      'Adopt SRI spacing (25×25 cm) where drainage allows for stronger root volume.',
      'Dry harvested paddy immediately to 13–14% moisture before warehouse bagging.',
    ],
    storageThresholds: {
      minTempC: 18,
      maxTempC: 27,
      minHumidityPct: 50,
      maxHumidityPct: 65,
      targetMoistureNote: 'Store dried grain below 14% moisture in hermetic or ventilated dry silos.',
    },
  },
  {
    id: 'tomato',
    name: 'Tomato (Hybrid)',
    tamilName: 'தக்காளி (Tomato)',
    season: 'Kharif & Rabi (Jun–Feb)',
    durationDays: '115–130 days',
    soilPrep:
      'Deep plough red loamy soil to fine tilth; form raised beds (90 cm width) with 25 t/ha FYM and neem cake (250 kg/ha) to suppress soil-borne nematodes.',
    irrigation:
      'Drip irrigation daily or every 2 days (4–6 L/plant/day during fruiting). Avoid sudden dry-wet swings during fruit enlargement to prevent blossom-end rot and fruit cracking.',
    nutrients:
      'Provide balanced NPK with calcium nitrate and boron foliar spray at early flowering to improve fruit set and firmness for longer post-harvest shelf life.',
    pestDisease:
      'Use yellow sticky traps for whiteflies (vector for Leaf Curl Virus) and pheromone traps for fruit borer (Helicoverpa). Spray only during low-wind morning hours.',
    growthStages: [
      { stage: 'Transplanting & Root Set', days: '0–20 DAT', action: 'Mulch beds with 25-micron silver-black sheet to conserve moisture and deter thrips.' },
      { stage: 'Vegetative & Staking', days: '20–40 DAT', action: 'Stake plants at 30 days; prune lower suckers for airflow.' },
      { stage: 'Flowering & Fruit Set', days: '40–70 DAT', action: 'Maintain steady drip moisture; apply micronutrient boron + calcium.' },
      { stage: 'Breaker & Harvest', days: '70–125 DAT', action: 'Harvest in early morning cool hours into ventilated plastic crates (max 20 kg).' },
    ],
    bestPractices: [
      'Pre-cool harvested crates under shade immediately; avoid stacking in gunny sacks.',
      'Separate bruised fruits at field packhouse before cold storage dispatch.',
    ],
    storageThresholds: {
      minTempC: 10,
      maxTempC: 14,
      minHumidityPct: 85,
      maxHumidityPct: 90,
      targetMoistureNote: 'Breaker/pink tomatoes store best at 10–14°C; temperatures below 8°C cause chilling injury.',
    },
  },
  {
    id: 'onion',
    name: 'Red Onion (Bellary / Aggregatum)',
    tamilName: 'வெங்காயம் (Onion)',
    season: 'Rabi / Thaipattam & Chithiraipattam',
    durationDays: '95–115 days',
    soilPrep:
      'Prepare well-drained friable loam; avoid waterlogging. Incorporate 20 t/ha FYM and Trichoderma viride enriched compost along beds.',
    irrigation:
      'Light frequent irrigation every 5–7 days (or drip) up to bulb development; completely stop irrigation 12–15 days prior to harvest so outer skins cure cleanly.',
    nutrients:
      'Ensure adequate Sulphur (20–30 kg/ha via gypsum) alongside NPK for pungency, bulb firmness, and storage durability.',
    pestDisease:
      'Scout for thrips during dry warm spells and purple blotch after rain or high dew. Ensure wide row airflow.',
    growthStages: [
      { stage: 'Bulb/Seedling Establishment', days: '0–25 DAS', action: 'Maintain shallow moisture; apply pre-emergence weed management.' },
      { stage: 'Leaf Expansion', days: '25–55 DAS', action: 'Top dress nitrogen and sulphur; scout weekly for thrips.' },
      { stage: 'Bulb Initiation & Swelling', days: '55–85 DAS', action: 'Steady irrigation without flooding; avoid late nitrogen.' },
      { stage: 'Neck Fall & Field Curing', days: '85–105 DAS', action: 'Lift bulbs at 50–75% neck fall; windrow cure in shade for 7–10 days.' },
    ],
    bestPractices: [
      'Never store uncured wet onions; neck moisture triggers neck rot in storage.',
      'Use elevated slatted bamboo or ventilated wire-mesh racks for airflow.',
    ],
    storageThresholds: {
      minTempC: 20,
      maxTempC: 28,
      minHumidityPct: 55,
      maxHumidityPct: 68,
      targetMoistureNote: 'Well-cured dry onions require low RH (55–68%) and strong cross-ventilation.',
    },
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    tamilName: 'நிலக்கடலை (Groundnut)',
    season: 'Kharif (Jun–Sep) & Rabi (Dec–Mar)',
    durationDays: '100–115 days',
    soilPrep:
      'Fine tilth sandy loam or red loam; apply 12.5 t/ha FYM and treat seeds with Rhizobium and Trichoderma.',
    irrigation:
      'Critical stages are flowering, pegging, and pod development. Avoid soil crusting during pegging.',
    nutrients:
      'Apply Gypsum at 400 kg/ha at 40–45 DAS along root zone followed by earthing up to prevent pops (empty pods).',
    pestDisease:
      'Monitor for red hairy caterpillar, leaf miner, and late leaf spot; install light traps and bird perches.',
    growthStages: [
      { stage: 'Emergence', days: '0–20 DAS', action: 'Gap fill at 10 days; keep weed-free.' },
      { stage: 'Flowering & Pegging', days: '25–50 DAS', action: 'Apply gypsum and earth up lightly.' },
      { stage: 'Pod Filling', days: '50–85 DAS', action: 'Maintain consistent soil moisture.' },
      { stage: 'Maturity & Stripping', days: '85–110 DAS', action: 'Check inner shell darkening; dry pods to <9% moisture to prevent aflatoxin.' },
    ],
    bestPractices: [
      'Dry harvested pods rapidly on clean tarpaulins; protect from unexpected showers.',
    ],
    storageThresholds: {
      minTempC: 15,
      maxTempC: 25,
      minHumidityPct: 50,
      maxHumidityPct: 62,
      targetMoistureNote: 'Keep pods dry (<9% kernel moisture) to prevent Aspergillus mold.',
    },
  },
];

export const SEASONAL_CALENDAR = [
  {
    season: 'Kuruvai / Kharif',
    months: 'June – September',
    activities: 'Summer ploughing, paddy nursery, groundnut sowing, drainage bund cleaning ahead of monsoon.',
    keyCrops: 'Paddy (short duration), Groundnut, Maize, Cotton',
  },
  {
    season: 'Samba / Rabi',
    months: 'August – January',
    activities: 'Main paddy transplanting, hybrid tomato staking, onion nursery, Northeast monsoon flood readiness.',
    keyCrops: 'Paddy (ADT-43, Ponni), Tomato, Bellary Onion, Pulses',
  },
  {
    season: 'Navarai / Summer',
    months: 'February – May',
    activities: 'Drip-irrigated vegetables, turmeric harvest & boiling/curing, cold storage dispatch, laser land leveling.',
    keyCrops: 'Sesame, Watermelon, Aggregatum Onion, Summer Pulses',
  },
];
