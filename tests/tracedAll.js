// tests/tracedAll.js
// Strekene i de sporede tegningene hentes først når de velges (core/tracedData.js). Tester som kjører generate() eller
// runPipeline() direkte på et slikt verktøy («Fugler», «Brennesler», «Blader» …), importerer denne først, så alt er hentet.
import { GENERATORS } from '../generators/index.js';
import { loadTraced, tracedFile } from '../core/tracedData.js';

for (const { meta } of GENERATORS) {
  if (!meta.traced) continue;
  const { options } = meta.params.find((d) => d.key === meta.traced.key);
  await Promise.all([...options, ...Object.keys(meta.traced.files ?? {})].map((id) => tracedFile(meta.traced, id)).filter(Boolean).map((id) => loadTraced(meta.traced.folder, id)));
}
