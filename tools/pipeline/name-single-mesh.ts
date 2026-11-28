// Nadaje nazwę jedynemu węzłowi/meshowi w .glb (konwencja <structureId>_<L|R>) bez zmiany geometrii,
// nazywa materiał "bone" i drukuje contentHash do content/models/*.json.
// Użycie: npx tsx tools/pipeline/name-single-mesh.ts <wejście.glb> <wyjście.glb> <nazwa_mesha>
// Pełny pipeline (Blender + decymacja + Draco) powstanie w M1.3 — to narzędzie jest dla gotowych, małych modeli.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MESH_NAME_RE } from '../../src/core/content/schemas';

const [input, output, meshName] = process.argv.slice(2);
if (!input || !output || !meshName) {
  console.error(
    'Użycie: npx tsx tools/pipeline/name-single-mesh.ts <wejście.glb> <wyjście.glb> <nazwa_mesha>',
  );
  process.exit(1);
}
if (!MESH_NAME_RE.test(meshName)) {
  console.error(`✗ „${meshName}” nie pasuje do konwencji <structureId>_<L|R> (np. humerus_R).`);
  process.exit(1);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();
const meshNodes = root.listNodes().filter((n) => n.getMesh());
if (meshNodes.length !== 1 || root.listMeshes().length !== 1) {
  console.error(
    `✗ Oczekiwano dokładnie 1 mesha, jest ${root.listMeshes().length} (węzłów z meshem: ${meshNodes.length}).`,
  );
  process.exit(1);
}
meshNodes[0]!.setName(meshName);
root.listMeshes()[0]!.setName(meshName);
for (const material of root.listMaterials()) material.setName('bone');
root.getAsset().generator = 'szpilki-app tools/pipeline/name-single-mesh.ts';

await io.write(output, doc);
const hash = createHash('sha256').update(readFileSync(output)).digest('hex');
console.log(`✓ ${output} — mesh „${meshName}”`);
console.log(`  contentHash: sha256-${hash}`);
