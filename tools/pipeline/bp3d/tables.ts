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
    bones: [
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
    ],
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
