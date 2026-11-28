// Podgląd zawartości pliku .glb: węzły, meshe, trójkąty, materiały, rozmiar sceny.
// Użycie: npx tsx tools/pipeline/inspect-glb.ts <plik.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';

const file = process.argv[2];
if (!file) {
  console.error('Użycie: npx tsx tools/pipeline/inspect-glb.ts <plik.glb>');
  process.exit(1);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
const root = doc.getRoot();

console.log(
  'Rozszerzenia:',
  root
    .listExtensionsUsed()
    .map((e) => e.extensionName)
    .join(', ') || '—',
);
for (const node of root.listNodes()) {
  console.log(
    `Węzeł "${node.getName()}" → mesh "${node.getMesh()?.getName() ?? '—'}"`,
    `T=${JSON.stringify(node.getTranslation())} R=${JSON.stringify(node.getRotation())} S=${JSON.stringify(node.getScale())}`,
  );
}
let totalTris = 0;
for (const mesh of root.listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const verts = prim.getAttribute('POSITION')?.getCount() ?? 0;
    const tris = (prim.getIndices()?.getCount() ?? verts) / 3;
    totalTris += tris;
    console.log(
      `Mesh "${mesh.getName()}": ${verts} wierzchołków, ${tris} trójkątów, atrybuty [${prim.listSemantics().join(', ')}]`,
    );
  }
}
for (const scene of root.listScenes()) {
  const { min, max } = getBounds(scene);
  const size = max.map((v, i) => +(v - min[i]!).toFixed(4));
  console.log(
    `Scena "${scene.getName()}": min ${JSON.stringify(min)} max ${JSON.stringify(max)} rozmiar ${JSON.stringify(size)}`,
  );
}
console.log(`Razem trójkątów: ${totalTris}`);
console.log(
  `Materiały: ${root
    .listMaterials()
    .map((m) => `"${m.getName()}" ${JSON.stringify(m.getBaseColorFactor())}`)
    .join(', ')}`,
);
console.log(`Tekstury: ${root.listTextures().length}`);
