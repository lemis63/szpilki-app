// Etap gltf-transform: czyszczenie, kompresja (Draco/Meshopt) i odczyt statystyk gotowego .glb.
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, draco, meshopt, prune, reorder, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import type { BuiltMesh, PipelineConfig } from './config';

let ioPromise: Promise<NodeIO> | null = null;

/** NodeIO z koderami Draco i Meshopt (do zapisu i ponownego odczytu skompresowanych plików). */
export function createIO(): Promise<NodeIO> {
  ioPromise ??= (async () => {
    await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
    return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
      'draco3d.encoder': await draco3d.createEncoderModule(),
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'meshopt.encoder': MeshoptEncoder,
      'meshopt.decoder': MeshoptDecoder,
    });
  })();
  return ioPromise;
}

export async function optimizeGlb(
  rawPath: string,
  outPath: string,
  compression: PipelineConfig['compression'],
): Promise<void> {
  const io = await createIO();
  const doc = await io.read(rawPath);
  doc.getRoot().getAsset().generator = 'szpilki-app tools/pipeline';

  await doc.transform(dedup(), prune(), weld());

  if (compression === 'draco') {
    // 14 bitów pozycji: dla ~0,8 m kończyny ≈ 0,05 mm dokładności — z dużym zapasem.
    await doc.transform(draco({ method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 10 }));
  } else if (compression === 'meshopt') {
    await doc.transform(
      reorder({ encoder: MeshoptEncoder }),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    );
  }
  await io.write(outPath, doc);
}

export function readMeshStats(doc: Document): BuiltMesh[] {
  return doc
    .getRoot()
    .listNodes()
    .flatMap((node) => {
      const mesh = node.getMesh();
      if (!mesh) return [];
      const triangles = mesh.listPrimitives().reduce((sum, prim) => {
        const count = prim.getIndices()?.getCount() ?? prim.getAttribute('POSITION')?.getCount() ?? 0;
        return sum + count / 3;
      }, 0);
      return [{ name: node.getName(), triangles }];
    });
}
