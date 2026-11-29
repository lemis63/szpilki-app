// Tabele kości modeli z BodyParts3D 4.0: struktura → pojęcie FMA (angielska nazwa z isa_element_parts.txt)
// + docelowa liczba trójkątów. Używa ich tools/pipeline/bp3d-config.ts.
//
// Strona: pojęcie zawierające „right” (np. „right femur”, „navicular bone of right foot”) = jeden plik prawej kości; pojęcie ogólne z 2 plikami = wybór pliku po −X
// (BodyParts3D: prawa strona ciała = −X, docs/pipeline.md).

export interface BoneRowOptions {
  /** Pojęcie lewej kości — dodaje drugi mesh `<id>_L` (np. czaszka: obie kości ciemieniowe). */
  left?: string;
  /** Plik FJ do użycia, gdy pojęcie ma kilka plików (np. duplikaty). */
  file?: string;
  /** Tkanka mesha (domyślnie kość). */
  tissue?: 'muscle';
}

export type BoneRow = [
  structureId: string,
  fmaName: string,
  targetTriangles: number,
  options?: BoneRowOptions,
];

export interface Bp3dModel {
  /** Opis do komunikatów. */
  label: string;
  bones: BoneRow[];
}

const ORD_EN = [
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
];
const ROMAN_LC = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];

/** Kości prawej kończyny dolnej i kość miedniczna (dział ll-osteo; też tło działu mięśni ll-muscles). */
const LL_BONES: BoneRow[] = [
  ['os-coxae', 'right hip bone', 15000],
  ['femur', 'right femur', 12000],
  ['patella', 'right patella', 4000],
  ['tibia', 'right tibia', 10000],
  ['fibula', 'right fibula', 8000],
  ['talus', 'right talus', 4000],
  ['calcaneus', 'right calcaneus', 4000],
  ['os-naviculare', 'navicular bone of right foot', 3000],
  ['os-cuboideum', 'right cuboid bone', 3000],
  ['os-cuneiforme-mediale', 'right medial cuneiform bone', 3000],
  ['os-cuneiforme-intermedium', 'right intermediate cuneiform bone', 3000],
  ['os-cuneiforme-laterale', 'right lateral cuneiform bone', 3000],
  ['os-metatarsi-i', 'right first metatarsal bone', 3000],
  ['os-metatarsi-ii', 'right second metatarsal bone', 3000],
  ['os-metatarsi-iii', 'right third metatarsal bone', 3000],
  ['os-metatarsi-iv', 'right fourth metatarsal bone', 3000],
  ['os-metatarsi-v', 'right fifth metatarsal bone', 3000],
  ['phalanx-proximalis-hallucis', 'proximal phalanx of right big toe', 2000],
  ['phalanx-proximalis-digiti-ii-pedis', 'proximal phalanx of right second toe', 2000],
  ['phalanx-proximalis-digiti-iii-pedis', 'proximal phalanx of right third toe', 2000],
  ['phalanx-proximalis-digiti-iv-pedis', 'proximal phalanx of right fourth toe', 2000],
  ['phalanx-proximalis-digiti-v-pedis', 'proximal phalanx of right little toe', 2000],
  ['phalanx-media-digiti-ii-pedis', 'middle phalanx of right second toe', 2000],
  ['phalanx-media-digiti-iii-pedis', 'middle phalanx of right third toe', 2000],
  ['phalanx-media-digiti-iv-pedis', 'middle phalanx of right fourth toe', 2000],
  ['phalanx-media-digiti-v-pedis', 'middle phalanx of right little toe', 2000],
  ['phalanx-distalis-hallucis', 'distal phalanx of right big toe', 2000],
  ['phalanx-distalis-digiti-ii-pedis', 'distal phalanx of right second toe', 2000],
  ['phalanx-distalis-digiti-iii-pedis', 'distal phalanx of right third toe', 2000],
  ['phalanx-distalis-digiti-iv-pedis', 'distal phalanx of right fourth toe', 2000],
  ['phalanx-distalis-digiti-v-pedis', 'distal phalanx of right little toe', 2000],
];

export const BP3D_MODELS: Record<string, Bp3dModel> = {
  'ul-osteo': {
    label: 'kości prawej kończyny górnej',
    bones: [
      ['clavicula', 'right clavicle', 6000],
      ['scapula', 'right scapula', 12000],
      ['humerus', 'right humerus', 12000],
      ['radius', 'right radius', 8000],
      ['ulna', 'right ulna', 8000],
      ['os-scaphoideum', 'right scaphoid', 3000],
      ['os-lunatum', 'right lunate', 3000],
      ['os-triquetrum', 'right triquetral', 3000],
      ['os-pisiforme', 'right pisiform', 3000],
      ['os-trapezium', 'right trapezium', 3000],
      ['os-trapezoideum', 'right trapezoid', 3000],
      ['os-capitatum', 'right capitate', 3000],
      ['os-hamatum', 'right hamate', 3000],
      ['os-metacarpi-i', 'right first metacarpal bone', 3000],
      ['os-metacarpi-ii', 'right second metacarpal bone', 3000],
      ['os-metacarpi-iii', 'right third metacarpal bone', 3000],
      ['os-metacarpi-iv', 'right fourth metacarpal bone', 3000],
      ['os-metacarpi-v', 'right fifth metacarpal bone', 3000],
      ['phalanx-proximalis-pollicis', 'proximal phalanx of thumb', 2000],
      ['phalanx-proximalis-digiti-ii-manus', 'proximal phalanx of index finger', 2000],
      ['phalanx-proximalis-digiti-iii-manus', 'proximal phalanx of middle finger', 2000],
      ['phalanx-proximalis-digiti-iv-manus', 'proximal phalanx of ring finger', 2000],
      ['phalanx-proximalis-digiti-v-manus', 'proximal phalanx of little finger', 2000],
      ['phalanx-media-digiti-ii-manus', 'middle phalanx of index finger', 2000],
      ['phalanx-media-digiti-iii-manus', 'middle phalanx of middle finger', 2000],
      ['phalanx-media-digiti-iv-manus', 'middle phalanx of ring finger', 2000],
      ['phalanx-media-digiti-v-manus', 'middle phalanx of little finger', 2000],
      ['phalanx-distalis-pollicis', 'distal phalanx of thumb', 2000],
      ['phalanx-distalis-digiti-ii-manus', 'distal phalanx of index finger', 2000],
      ['phalanx-distalis-digiti-iii-manus', 'distal phalanx of middle finger', 2000],
      ['phalanx-distalis-digiti-iv-manus', 'distal phalanx of ring finger', 2000],
      ['phalanx-distalis-digiti-v-manus', 'distal phalanx of little finger', 2000],
    ],
  },
  'll-osteo': {
    label: 'kości prawej kończyny dolnej i kość miedniczna',
    bones: [...LL_BONES],
  },
  'spine-osteo': {
    label: 'kręgów (C1–L5) i kość krzyżowa (kości nieparzyste, bez strony)',
    bones: [
      ['atlas', 'atlas', 4000],
      ['axis', 'axis', 4000],
      ['vertebra-cervicalis-iii', 'third cervical vertebra', 3000],
      ['vertebra-cervicalis-iv', 'fourth cervical vertebra', 3000],
      ['vertebra-cervicalis-v', 'fifth cervical vertebra', 3000],
      ['vertebra-cervicalis-vi', 'sixth cervical vertebra', 3000],
      ['vertebra-prominens', 'seventh cervical vertebra', 3000],
      ['vertebra-thoracica-i', 'first thoracic vertebra', 3500],
      ['vertebra-thoracica-ii', 'second thoracic vertebra', 3500],
      ['vertebra-thoracica-iii', 'third thoracic vertebra', 3500],
      ['vertebra-thoracica-iv', 'fourth thoracic vertebra', 3500],
      ['vertebra-thoracica-v', 'fifth thoracic vertebra', 3500],
      ['vertebra-thoracica-vi', 'sixth thoracic vertebra', 3500],
      ['vertebra-thoracica-vii', 'seventh thoracic vertebra', 3500],
      ['vertebra-thoracica-viii', 'eighth thoracic vertebra', 3500],
      ['vertebra-thoracica-ix', 'ninth thoracic vertebra', 3500],
      ['vertebra-thoracica-x', 'tenth thoracic vertebra', 3500],
      ['vertebra-thoracica-xi', 'eleventh thoracic vertebra', 3500],
      ['vertebra-thoracica-xii', 'twelfth thoracic vertebra', 3500],
      ['vertebra-lumbalis-i', 'first lumbar vertebra', 4000],
      ['vertebra-lumbalis-ii', 'second lumbar vertebra', 4000],
      ['vertebra-lumbalis-iii', 'third lumbar vertebra', 4000],
      ['vertebra-lumbalis-iv', 'fourth lumbar vertebra', 4000],
      ['vertebra-lumbalis-v', 'fifth lumbar vertebra', 4000],
      ['os-sacrum', 'sacrum', 6000],
    ],
  },
  'll-muscles': {
    label: 'mięśnie prawej kończyny dolnej + kości jako tło',
    bones: [
      // Kości (struktury działów ll-osteo i spine-osteo) — tło i przyczepy, mniej trójkątów niż w dziale kości.
      ...LL_BONES.map(([id, name, t]): BoneRow => [id, name, Math.max(800, Math.round(t * 0.5))]),
      ['os-sacrum', 'sacrum', 3000],
      ['vertebra-thoracica-xii', 'twelfth thoracic vertebra', 1500],
      ...['first', 'second', 'third', 'fourth', 'fifth'].map((ord, i): BoneRow => [
        `vertebra-lumbalis-${ROMAN_LC[i]}`,
        `${ord} lumbar vertebra`,
        1500,
      ]),
      // Mięśnie
      ...(
        [
          ['gluteus-maximus', 'right gluteus maximus', 6000],
          ['gluteus-medius', 'right gluteus medius', 5000],
          ['gluteus-minimus', 'right gluteus minimus', 4000],
          ['tensor-fasciae-latae', 'right tensor fasciae latae', 3000],
          ['piriformis', 'right piriformis', 3000],
          ['obturator-internus', 'right obturator internus', 3000],
          ['gemellus-superior', 'right gemellus superior', 1500],
          ['gemellus-inferior', 'right gemellus inferior', 1500],
          ['quadratus-femoris', 'right quadratus femoris', 2500],
          ['psoas-major', 'right psoas major', 5000],
          ['iliacus', 'right iliacus', 4000],
          ['sartorius', 'right sartorius', 4000],
          ['rectus-femoris', 'right rectus femoris', 5000],
          ['vastus-lateralis', 'right vastus lateralis', 6000],
          ['vastus-intermedius', 'right vastus intermedius', 5000],
          ['vastus-medialis', 'right vastus medialis', 5000],
          ['pectineus', 'right pectineus', 2500],
          ['adductor-longus', 'right adductor longus', 3500],
          ['adductor-brevis', 'right adductor brevis', 3000],
          ['adductor-magnus', 'right adductor magnus', 6000],
          ['adductor-minimus', 'right adductor minimus', 2000],
          ['gracilis', 'right gracilis', 3500],
          ['obturator-externus', 'right obturator externus', 2500],
          ['caput-longum-musculi-bicipitis-femoris', 'long head of right biceps femoris', 4000],
          ['caput-breve-musculi-bicipitis-femoris', 'short head of right biceps femoris', 3000],
          ['semitendinosus', 'right semitendinosus', 4000],
          ['semimembranosus', 'right semimembranosus', 4000],
          ['tibialis-anterior', 'right tibialis anterior', 4000],
          ['extensor-digitorum-longus', 'right extensor digitorum longus', 4000],
          ['extensor-hallucis-longus', 'right extensor hallucis longus', 3000],
          ['fibularis-tertius', 'right fibularis tertius', 2000],
          ['fibularis-longus', 'right fibularis longus', 4000],
          ['fibularis-brevis', 'right fibularis brevis', 3000],
          ['caput-mediale-musculi-gastrocnemii', 'medial head of right gastrocnemius', 4000],
          ['caput-laterale-musculi-gastrocnemii', 'lateral head of right gastrocnemius', 4000],
          ['soleus', 'right soleus', 5000],
          ['plantaris', 'right plantaris', 2000],
          ['popliteus', 'right popliteus', 2000],
          ['flexor-digitorum-longus', 'right flexor digitorum longus', 3500],
          ['tibialis-posterior', 'right tibialis posterior', 3500],
          ['flexor-hallucis-longus', 'right flexor hallucis longus', 3500],
          ['extensor-hallucis-brevis', 'right extensor hallucis brevis', 1500],
          ['abductor-hallucis', 'right abductor hallucis', 2000],
          [
            'caput-mediale-musculi-flexoris-hallucis-brevis',
            'medial head of right flexor hallucis brevis',
            1500,
          ],
          [
            'caput-laterale-musculi-flexoris-hallucis-brevis',
            'lateral head of right flexor hallucis brevis',
            1500,
          ],
          ['caput-obliquum-musculi-adductoris-hallucis', 'oblique head of right adductor hallucis', 1500],
          [
            'caput-transversum-musculi-adductoris-hallucis',
            'transverse head of right adductor hallucis',
            1500,
          ],
          ['abductor-digiti-minimi-pedis', 'abductor digiti minimi of right foot', 1500],
          ['flexor-digiti-minimi-brevis-pedis', 'flexor digiti minimi brevis of right foot', 1500],
          ['flexor-digitorum-brevis', 'right flexor digitorum brevis', 2000],
          ['interosseus-plantaris-i', 'first plantar interosseous of right foot', 1000],
          ['interosseus-plantaris-ii', 'second plantar interosseous of right foot', 1000],
          ['interosseus-plantaris-iii', 'third plantar interosseous of right foot', 1000],
          ['lumbricalis-pedis-i', 'first lumbrical of right foot', 1000],
          ['lumbricalis-pedis-ii', 'second lumbrical of right foot', 1000],
          ['lumbricalis-pedis-iii', 'third lumbrical of right foot', 1000],
          ['lumbricalis-pedis-iv', 'fourth lumbrical of right foot', 1000],
        ] as const
      ).map(([id, name, t]): BoneRow => [id, name, t, { tissue: 'muscle' }]),
    ],
  },
  'skull-osteo': {
    label: 'kości czaszki (parzyste z obu stron) i kość gnykowa',
    bones: [
      ['os-frontale', 'frontal bone', 10000],
      ['os-parietale', 'right parietal bone', 8000, { left: 'left parietal bone' }],
      ['os-occipitale', 'occipital bone', 10000],
      ['os-temporale', 'right temporal bone', 10000, { left: 'left temporal bone' }],
      ['os-sphenoidale', 'sphenoid bone', 10000],
      ['os-ethmoidale', 'ethmoid', 6000],
      ['maxilla', 'right maxilla', 8000, { left: 'left maxilla' }],
      ['os-zygomaticum', 'right zygomatic bone', 4000, { left: 'left zygomatic bone' }],
      ['os-nasale', 'right nasal bone', 2000, { left: 'left nasal bone' }],
      ['os-lacrimale', 'right lacrimal bone', 2000, { left: 'left lacrimal bone' }],
      ['os-palatinum', 'right palatine bone', 3000, { left: 'left palatine bone' }],
      [
        'concha-nasalis-inferior',
        'right inferior nasal concha',
        3000,
        { left: 'left inferior nasal concha' },
      ],
      ['vomer', 'vomer', 2000],
      ['mandibula', 'mandible', 10000],
      // Dwa pliki pojęcia to duplikaty (te same wymiary) — bierzemy jeden.
      ['os-hyoideum', 'hyoid bone', 2000, { file: 'FJ3201' }],
    ],
  },
  'thorax-osteo': {
    label: 'prawe żebra i chrząstki żebrowe, mostek (3 części) i kręgi piersiowe jako oparcie',
    bones: [
      ['manubrium-sterni', 'manubrium', 4000],
      ['corpus-sterni', 'body of sternum', 4000],
      ['processus-xiphoideus', 'xiphoid process', 2000],
      ...ORD_EN.map((ord, i): BoneRow => [`costa-${ROMAN_LC[i]}`, `right ${ord} rib`, 5000]),
      // BodyParts3D ma osobne chrząstki tylko dla żeber I–VII (VIII–X łączą się z chrząstką VII).
      ...ORD_EN.slice(0, 7).map((ord, i): BoneRow => [
        `cartilago-costalis-${ROMAN_LC[i]}`,
        `right ${ord} costal cartilage`,
        2000,
      ]),
      // Kręgi piersiowe (struktury działu spine-osteo) — oparcie dla żeber, widać stawy żebrowo-kręgowe.
      ...ORD_EN.map((ord, i): BoneRow => [
        `vertebra-thoracica-${ROMAN_LC[i]}`,
        `${ord} thoracic vertebra`,
        2500,
      ]),
    ],
  },
};
