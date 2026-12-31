// core/pipeline.js
// Hele kjeden fra generator til plotteklare lag: generer -> klipp -> optimaliser -> statistikk.
// DOM-fri, slik at den samme koden kan kjøres i core/worker.js senere.

import { needsAudio } from './audioSampler.js';
import { generateLevels } from './gradualDetail.js';
import { append } from './polyline.js';
import { createRng, hashSeed } from './prng.js';
import { distanceGrid } from './fillEngine.js';
import { createNoise } from './noise.js';
import { createPaper } from './paper.js';
import { clipLayers, clipPolyline } from './clipper.js';
import { buildFrame, buildRegistrationMarks, buildPrintMarks } from './frame.js';
export { buildRegistrationMarks };
import { buildSignature } from './signature.js';
import { distributeLayers } from './layerDistribution.js';
import { shapeRings, shapeOutline, clipToShape, shapeTester, wallJoin } from './shapes.js';
import { applyHalo, haloOf } from './halo.js';
import { applyStrokeEffects, hasStrokeEffects } from './strokeEffects.js';
import { applyGlobalFill, applyOwnFill, fillActive } from './globalFill.js';
import { ownFillExtended } from './ownFill.js';
import { addLayers, advOn, advUsesImage, applyAdvShade, hasOwnShade, shadeMoreOf } from './advShade.js';
import { isLit } from './light.js';
import { layerFillPlan } from './layerFill.js';
import { isKnotSource } from './knotFill.js';
import { applySymmetry } from './symmetry.js';
import { extentOf, growth } from './fitMargins.js';
import { pointsOf, pointsOfExtent } from './followDesign.js';
import { applyLayerSpeeds, addPenTestStrokes, resumeFrom, markWetness, addDryTime } from './plotExtras.js';
import { exhibitBounds, exhibitPanels, applyPanels } from './exhibit.js';
import { proportionBounds, proportionGuides } from './proportions.js';
import { applyHandDrawn, handOn } from './handDrawn.js';
import { closeLayerGaps, gapOf } from './closeGaps.js';
import { optimizeLayers, computeStats } from './optimizer.js';
import { mergeLayersByColor, mergesColors, oneLineOn } from './oneLine.js';
import { applyPenBefore, applyPenAfter, penPassesOf, drawTimesOf, penAllowsReverse, strokeDirectionOf } from './penTypes.js';
import { createImageSampler, IMAGE_PARAM_KEYS, fitBoundsToImage, cropRect } from './imageSampler.js';
import { buildMapContext, mapName, mapSources, demSources, mapViewOptions, georeferenced } from './mapContext.js';
import { harmonize, harmonyOf } from './harmonize.js';
import { INWARD, fillCircle, fitTurn, gradeOf, hullOf, nestedCopies, openFor, progressOf, spiralCopies } from './gradualCopies.js';
import { seriesGrid, seriesLabel, seriesOn, seriesStep } from './series.js';
import { airyLines, layTiles, motifPlan, reachEdges, tileEdges, tileMethod, tilePlan, wholeTiles } from './tiles.js';
import { applyBend, bendOn } from './conformal.js';
import { applyFixClip, applyPlotFixes } from './plotFix.js';
import { applyDrawingEdits } from './lineEdits.js';
import { areaFillsOf, dropRemovedLayers, removedPensOf } from './stageEdits.js';
import { allDesigns, fieldGlobals, PLAIN_GLOBALS } from './placedDesign.js';
import { maskPolygon, clipToConvex, mapArea, mapDecorations } from './mapGeometry.js';
import { placeLabels, labelPolylines, clearBoxes } from './mapLabels.js';
import { insideRings } from './fillEngine.js';
import { mapAreasOf, mapPlaceOf, PLACE_AREAS } from './mapAreas.js';

// Bufrer siste bildemotor: forbehandling (blur, skarphet) skal ikke kjøres på nytt
// når bare generator-parametere endres.
let samplerCache = { key: null, sampler: null };

function getSampler(image, boundsMm, globals) {
  if (!image) return null;
  const settings = {};
  for (const k of IMAGE_PARAM_KEYS) if (k in globals) settings[k] = globals[k];
  const key = JSON.stringify([image.id ?? image.width + 'x' + image.height, boundsMm, settings]);
  if (samplerCache.key !== key) {
    samplerCache = { key, sampler: createImageSampler(image, boundsMm, settings) };
  }
  return samplerCache.sampler;
}

/** Bredde delt på høyde for bildet slik det er beskåret. */
function aspectOf(image, globals) {
  const c = cropRect(image.width, image.height, globals);
  return c.w / c.h;
}

/** Største antall plottelag totalt (også med lagstabel). */
export const MAX_LAYERS = 12;

export const DEFAULT_LAYER_COLORS = ['#111111', '#d6336c', '#1c7ed6', '#2b8a3e', '#f08c00', '#7048e8'];

/**
 * @param {object} o
 * @param {{ generate: Function, meta: object }} o.generator
 * @param {object} o.params      Generatorens egne parametere
 * @param {object} o.globals     Globale innstillinger (papir, seed, optimalisering ...)
 * @param {object} [o.inputs]    { image: {id,data,width,height}, mapData, audioData, designData }
 * @param {Function} [o.getGenerator]  finner en generator fra id (til oppsett lagt inn i kalenderen)
 * @param {Function} [o.onProgress]  kalles med 0..1 (generatorer rapporterer via ctx.progress)
 */
export function runPipeline({ generator, params, globals, inputs = {}, onProgress = null, stack = null, getGenerator = null }) {
  // Lagstabel: flere generatorer oppå hverandre, hver med egne innstillinger og egne lag.
  // Uten stabel er det én oppføring (generator + params).
  const entries = (stack && stack.length ? stack : [{ generator, params }]).filter((e) => e && e.generator);
  const usesImage = entries.some(needsImage);
  const t0 = now();
  const paper = createPaper({
    format: globals.paperFormat,
    orientation: globals.orientation,
    customWidthMm: globals.paperCustomWidthMm,
    customHeightMm: globals.paperCustomHeightMm,
    margins: {
      top: globals.marginTopMm,
      right: globals.marginRightMm,
      bottom: globals.marginBottomMm,
      left: globals.marginLeftMm,
    },
  });

  // Utstillingsoppsett: optisk midte, passepartout, gyllent snitt eller kvadrat
  if (globals.exhibitLayout && globals.exhibitLayout !== 'none') {
    const nb = exhibitBounds(paper, paper.boundsMm, globals);
    paper.boundsMm = nb;
    paper.margins = { top: nb.y, left: nb.x, right: paper.widthMm - nb.x - nb.w, bottom: paper.heightMm - nb.y - nb.h };
  }

  // Harmoniske proporsjoner: tegneområdet får regelens sideforhold og plassering
  if (globals.propRule && globals.propRule !== 'none' && globals.propShapeArea) {
    const nb = proportionBounds(paper, paper.boundsMm, globals);
    paper.boundsMm = nb;
    paper.margins = { top: nb.y, left: nb.x, right: paper.widthMm - nb.x - nb.w, bottom: paper.heightMm - nb.y - nb.h };
  }

  // Flere kopier på ett ark (multi-up): arket deles i celler, og tegningen lages i første celle
  // En serie viser et nytt trinn i hver kopi, og velger selv et rutenett hvis det ikke er satt noe
  const series = seriesOn(globals);
  const upGlobals = series ? seriesGrid(globals, entries, paper.boundsMm) : globals;
  const grid = multiUpCells(paper.boundsMm, upGlobals);
  if (upGlobals.seriesCount) grid.cells.length = Math.min(grid.cells.length, upGlobals.seriesCount);
  const cell0 = grid.base || grid.cells[0];
  // Etikettene får en stripe under hver tegning
  const labelMm = series && grid.cells.length > 1 && !INWARD.includes(grid.layout) && globals.seriesLabels !== false ? Math.min(globals.seriesLabelMm ?? 3.5, cell0.h / 6) : 0;
  let drawBounds = labelMm ? { ...cell0, h: cell0.h - labelMm * 1.7 } : cell0;

  // Sømløst mønster: måten tegningen blir en flis på. Et motiv av et bilde får bildets form i ruten sin, og arket beholdes helt
  const method = tileMethod(entries, globals);
  const byMotif = method === 'motif';
  // Bildegeneratorer: tilpass tegneområdet til bildets format (ingenting av bildet kuttes)
  // (meta.wholeSheet: algoritmen legger selv bildet på arket, og bruker resten til noe annet)
  if (!byMotif && usesImage && inputs.image && globals.fitAreaToImage && !entries.some((e) => e.generator.meta.wholeSheet?.(e.params || {}))) {
    drawBounds = fitBoundsToImage(drawBounds, inputs.image.width, inputs.image.height, globals);
  }
  const usesMap = entries.some((e) => e.generator.meta.usesMap || mapPlaceOf(e.shapeArea));
  // Fliser: tegningen lages i én flis (eller en firedel av den), og legges utover hele feltet etterpå
  let tiles = usesMap ? null : tilePlan(drawBounds, globals, method, byMotif && usesImage && inputs.image && globals.fitAreaToImage ? 1 / aspectOf(inputs.image, globals) : 0);
  // Konform bøyning: den ferdige tegningen bøyes før den klippes. Et kart må ligge rett, så der er den av
  const bends = !usesMap && globals.tileOnly == null && bendOn(globals);
  const bend = (ls, b) => (bends ? clipLayers(applyBend(ls, tiles ? { ...globals, bendMirror: false } : globals, tiles?.sheet ?? b, b), b) : ls);
  // Kart: teksten (overskrift, koordinater, målestokk og kilder) står innenfor margene, og kartet får resten
  const usesDepths = entries.some((e) => e.generator.meta.usesDepths);
  const textBounds = drawBounds;
  if (usesMap && inputs.mapData) drawBounds = mapArea(drawBounds, { ...globals, title: mapName(inputs.mapData, globals), sources: mapSources(inputs.mapData, usesDepths) });
  const wholeBounds = drawBounds;
  if (grid.cells.length === 1) {
    paper.boundsMm = textBounds;
    paper.margins = { top: textBounds.y, left: textBounds.x, right: paper.widthMm - textBounds.x - textBounds.w, bottom: paper.heightMm - textBounds.y - textBounds.h };
  }

  if (tiles) drawBounds = tiles.base;

  const seed = globals.seed >>> 0;
  const layerCount = Math.max(1, Math.min(6, Math.round(globals.layerCount ?? 1)));
  const colors = globals.layerColors || DEFAULT_LAYER_COLORS;

  const fillImage = (!!globals.fillShow && globals.fillShow !== 'design' && globals.fillDensityVariation === 'image') || !!layerFillPlan(entries, globals)?.usesImage;
  const shadeImage = advUsesImage(globals);
  const imageSampler = usesImage || ((fillImage || shadeImage) && inputs.image) ? getSampler(inputs.image, drawBounds, globals) : null;
  if (usesImage && !imageSampler) {
    return { paper, layers: [], stats: computeStats([]), timing: { generateMs: 0, postMs: 0 }, missingImage: true };
  }

  let lastReport = 0;
  const report = (f) => {
    if (!onProgress) return;
    const t = now();
    if (t - lastReport < 60 && f < 1) return;
    lastReport = t;
    onProgress(Math.max(0, Math.min(1, f)));
  };

  const mapCtx = usesMap && inputs.mapData ? trackSources(buildMapContext(inputs.mapData, globals, drawBounds)) : null;
  if (usesMap && !mapCtx) {
    return { paper, layers: [], stats: computeStats([]), timing: { generateMs: 0, postMs: 0 }, missingMap: true };
  }

  // Algoritmer som bygger seg nøyaktig etter formen (puslespill): formen de skal følge, eller null
  const exactGlobals = entries.map((e) => (bends ? null : exactShapeGlobals(e, globals)));

  const ownFill = ownFillExtended(globals);
  const progress = progressOf(grid.cells, globals);
  const variants = grid.cells.length > 1 && (series || !!globals.multiUpVariants);
  const runs = variants ? grid.cells.length : 1;
  const copies = [];
  let mapLabels = [];
  // Til «Pass inn i margene»: hvor langt lagene og formen går før noe klippes ved margen
  const fit = { bounds: drawBounds, extents: [], growMm: 0, shapeBox: null };
  const shaped = !!globals.shapeType && globals.shapeType !== 'none';
  // Fliser og former kutter mønsteret med vilje, så der måles ikke lagene
  const measure = !tiles && !shaped && !bends;
  // Til «Snu papiret etter tegningen»: designets egne mål, også når en form kutter det etterpå
  fit.keepsSheet = entries.some((e) => e.generator.meta.keepsSheet);
  fit.designExtents = measure ? fit.extents : [];
  // Til viskede partier, som følger motivet når det flyttes: hvor hvert motiv ligger (core/followDesign.js)
  fit.frames = [{ key: 'area', place: pointsOf(wholeBounds), box: pointsOf(wholeBounds), exact: true, base: true }];
  const charcoal = []; // kullstrekene i hver kopi (Støttet kulltegning)
  const labels = [];
  const raws = [];
  let noShade = false; // skyggen er på, men fant ingenting å legge seg på
  let fillLayers = [];
  // Felt som kan velges ett og ett i tegningen (core/stageEdits.js). Kopier og fliser ligger et annet sted enn feltene
  const oneByOne = grid.cells.length === 1 && !tiles && !bends;
  const areaEdits = oneByOne ? areaFillsOf(globals) : [];
  const fillAreas = oneByOne && globals.pickAreas ? [] : null;
  const areaLayers = new Set(areaEdits.map((a) => a.key));
  const areaGlobals = areaEdits.length || !globals.areaFills ? globals : { ...globals, areaFills: undefined };
  const itemLines = []; // ramme, signatur og kant som deler lag med mønsteret, så de kan velges for seg
  const byArea = !!fillAreas || areaEdits.some((a) => a.key !== 'all');
  for (let c = 0; c < runs; c++) {
    const step = series && runs > 1 ? seriesStep(upGlobals, entries, c, runs, progress[c]) : null;
    if (labelMm) labels.push(seriesLabel(step.label, cell0.x, cell0.y + cell0.h, cell0.w, labelMm));
    const runSeed = c === 0 || (step && !step.newSeed) ? seed : hashSeed(seed, 5000 + c) >>> 0;
    const exactWalls = exactGlobals.map((g) => (g ? exactWallFor(g, wholeBounds, runSeed) : null));
    const now2 = step ? step.entries : entries;
    // Fyll og skygge som følger bildet, leser det der bildet er lagt i tegningen
    const photo = now2.find(needsImage);
    const toneSampler = photo && imageSampler ? imageSampler.within(designBounds(drawBounds, photo.params)) : imageSampler;
    const plan = layerFillPlan(now2, globals); // lag med sitt eget fyll
    const owned = now2.map(() => new Map());
    let layers = generateAll({
      entries: now2,
      ownFillLayers: owned,
      exactWalls,
      paper,
      uiLang: globals.uiLang || 'nb',
      mapLocked: !!globals.mapLocked,
      boundsMm: drawBounds,
      tile: tiles?.mode === 'wrap',
      shadeMore: shadeMoreOf(globals, drawBounds),
      seed: runSeed,
      layerCount,
      colors,
      imageSampler,
      inputs,
      renderSetup: setupRenderer(inputs, getGenerator, globals.uiLang || 'nb'),
      mapCtx,
      extents: c === 0 && !tiles ? fit.designExtents : null,
      frames: c === 0 && !tiles ? fit.frames : null,
      progress: (f) => report((c + f) / runs),
      collectOwnFill: byArea ? (k, layer) => (plan ? plan.collects(k, layer) : ownFill) || (fillAreas || areaLayers.has(`${k}:${layer}`) ? 'areas' : false) : plan ? plan.collects : ownFill,
      fillGuides: (fillActive(globals) && isKnotSource(globals.fillSource)) || !!plan?.knots || globals.advSource === 'auto',
      shapeWall: tiles ? null : shapeWallFor(globals, drawBounds, runSeed),
      shapeOutline: !tiles && !bends && entries.some((e) => e.generator.meta.shapeAware) ? shapeWallFor(globals, drawBounds, runSeed, true) : null,
    });
    // Støttet kulltegning: kullstrekene følger med bare til visningen på skjermen, aldri i filene
    const coal = layers.filter((l) => l.guide === 'charcoal');
    if (coal.length) {
      layers = layers.filter((l) => l.guide !== 'charcoal');
    }
    // Mønsterets egne felt, når noe i «Fyll og skravering» er endret (før symmetrien, som fyllet mønstrene tegner selv)
    if (c === 0) fillLayers = listFillLayers(layers, owned);
    // Lag som er tatt bort i designvinduet
    layers = dropRemovedLayers(layers, now2);
    if (ownFill || plan || byArea) layers = applyOwnFill(layers, areaGlobals, drawBounds, runSeed, colors, fillImage ? toneSampler : null, plan, fillAreas);
    // Små glipper lukkes når både mønsteret og fyllet i det er på plass. Et låst kart røres ikke
    layers = closeLayerGaps(layers, (l) => {
      const e = l.stackIndex === undefined ? null : (step ? step.entries : entries)[l.stackIndex];
      return !e || (mapCtx && globals.mapLocked && e.generator.meta.usesMap) ? 0 : gapOf(e.generator.meta, e.params);
    });
    // Symmetri: én sektor kopieres rundt midten (speiling, rotasjon eller kalejdoskop)
    layers = aroundMap(layers, (ls) => applySymmetry(ls, drawBounds, globals));
    // Lag som er lagt i et kartområde («bare i havet»)
    layers = clipToPlaces(layers, mapCtx, drawBounds);
    const drawn = layers;
    // Fyll: lukkede former, formen eller hele området (design, fyll eller begge)
    layers = applyGlobalFill(layers, areaGlobals, drawBounds, runSeed, colors, fillImage ? toneSampler : null, plan, fillAreas);
    // Avansert skyggelegging: på flatene i tegningen, der mønsteret ikke har tegnet skyggen selv
    if (advOn(globals)) {
      const now = step ? step.entries : entries;
      const ownShade = (k) => !!now[k] && isLit(now[k].params ?? {}) && hasOwnShade(now[k].generator.meta, now[k].params);
      layers = applyAdvShade(layers, globals, drawBounds, runSeed, { drawn, ownShade, sampler: shadeImage ? toneSampler : null });
      noShade = layers.length > 0 && globals.advLayer !== 'same' && !layers.some((l) => l.shade);
    }
    // Streffekter (forstyrrelser, avrunding, noder, doble streker) for alle algoritmer
    const beforeFx = c === 0 && measure && !usesImage && !usesMap && hasStrokeEffects(globals) ? extentOf(layers) : null;
    // Strekene som er selve kartet (mapFixed) går utenom alt som flytter på streker, og klippes bare
    const parts = splitMap(layers);
    let still = parts.still;
    layers = applyStrokeEffects(parts.rest, globals, drawBounds, runSeed, colors, { audio: inputs?.audioData, tile: tiles?.mode === 'wrap' });
    // Er resten flyttet på, holdes det fortsatt innenfor hvert sitt kartområde
    const moved = hasStrokeEffects(globals) || (globals.symMode && globals.symMode !== 'none');
    if (mapCtx && moved) layers = clipToPlaces(layers, mapCtx, drawBounds, true);
    if (beforeFx) fit.growMm = growth(beforeFx, extentOf(layers));
    const hands = entries.map((e) => e.hand);
    if (tiles) {
      // Hånden tegner flisen, ikke arket, ellers ville den skjelvet ulikt på hver side av skjøten
      const drawnTile = applyHandDrawn(layers, globals, runSeed, { hands, tile: tiles.mode === 'wrap' ? drawBounds : null });
      layers = tiles.mode === 'mirror' && drawnTile !== layers ? reachEdges(drawnTile, layers, drawBounds) : drawnTile;
      if (tiles.mode === 'motif') {
        tiles = (tiles.tile ? tiles : motifPlan(layers, tiles, globals)) ?? tiles;
        // Plansjene er tegnet for et helt ark, så et lite motiv får færre streker
        const air = entries.some((e) => e.generator.meta.traced) ? (globals.motifAirMm ?? 0) : 0;
        if (air > 0 && tiles.tile) layers = airyLines(layers, air, tiles.scale);
      }
      // Bare hele fliser bøyes, så skjøtene går opp
      if (bends) tiles = wholeTiles(tiles);
      layers = layTiles(tiles.mode === 'mirror' ? clipLayers(layers, drawBounds) : layers, tiles);
    }
    else if (globals.enableClipping !== false) {
      layers = clipLayers(layers, drawBounds);
      still = clipLayers(still, drawBounds);
    }
    layers = bend(layers, wholeBounds);
    if (coal.length) charcoal.push(placeCharcoal(coal, globals, drawBounds, wholeBounds, tiles, runSeed, colors, exactWalls, bend));
    // Kartmaske: sirkel eller sekskant
    const mask = mapCtx ? maskPolygon(globals.maskShape, wholeBounds) : null;
    const inMask = (l) => ({ ...l, polylines: clipToConvex(l.polylines, mask) });
    if (mask) [layers, still] = [layers.map(inMask), still.map(inMask)];
    // Form som avgrenser mønsteret (sirkel, hjerte, stjerne ...)
    // Knuter som er bygget etter formen, klippes ikke (små løkker ved innhakk skal ikke kuttes)
    const halos = entries.map((e) => haloOf(e.haloMm));
    // Fyll i formen eller hele området ligger under lagene; fyll i lukkede former kan høre til teksten selv
    const fillsBelow = new Set(['area', 'shape'].includes(globals.fillSource) ? layers.filter((l) => l.stackIndex === undefined).map((l) => l.layerIndex) : []);
    const builtForShape = !bends && entries.length === 1 && entries[0].generator.meta.shapeAware && (!entries[0].shapeArea || entries[0].shapeArea === 'global') && entries[0].generator.meta.fitsShape?.(entries[0].params);
    layers = applyShape(layers, globals, wholeBounds, runSeed, colors, { drawn: oneByOne ? itemLines : null, noClip: !!builtForShape, exact: exactWalls, ownEdge: entries.some((e, k) => exactWalls[k]?.replacesOutline && e.generator.meta.drawsShapeEdge?.(e.params || {})) });
    // Luft rundt lag i lagstabelen: linjene under klippes bort (av som standard)
    layers = applyHalo(layers, halos, (l) => fillsBelow.has(l.layerIndex));
    if (still.length) still = applyShape(still, { ...globals, shapeOutline: 'none' }, wholeBounds, runSeed, colors);
    // Paneler (diptyk, triptyk, rutenett): ett motiv delt opp med luft imellom
    if (typeof globals.tileOnly !== 'number') layers = applyPanels(layers, exhibitPanels(wholeBounds, globals), !!globals.exhibitPanelOutline);
    if (still.length) still = applyPanels(still, exhibitPanels(wholeBounds, globals), false);
    // Harmonisering: mykere kurver, jevnere tyngde, tydelige hovedlinjer og plassering (av som standard)
    if (harmonyOf(globals) && !tiles) {
      if (globals.harmonyShowRaw) raws.push(layers.flatMap((l) => l.polylines));
      layers = harmonize(layers, wholeBounds, globals);
      if (mapCtx && !exhibitPanels(wholeBounds, globals)) layers = clipToPlaces(layers, mapCtx, drawBounds, true);
    }
    // Klippingen lager nye streker, så merket settes på igjen: også hånden skal gå utenom kartet
    for (const l of still) for (const pl of l.polylines) pl.mapFixed = true;
    layers = joinMap(layers, still);
    // Lagfordeling: linjene fordeles på pennene etter valgt regel
    if (globals.layerDistribution && globals.layerDistribution !== 'generator') {
      layers = distributeLayers(layers, globals.layerDistribution, layerCount, wholeBounds, runSeed, colors);
      const pens = removedPensOf(globals);
      if (pens.length) layers = layers.map((l) => (!l.fillKey && pens.includes(l.layerIndex) ? { ...l, polylines: [], removed: true } : l));
    }
    if (mapCtx) {
      // Stedsnavn: eget lag, med fri plass i tegningen bak bokstavene
      if (globals.mapNames && globals.mapNames !== 'none') {
        const area = entries.map((e) => e.generator.meta.labelArea?.(wholeBounds, e.params)).find(Boolean);
        mapLabels = placeLabels({
          names: mapCtx.names, view: mapCtx.view, bounds: wholeBounds, level: globals.mapNames, labels: globals.mapLabels, scale: globals.mapNameScale ?? 1,
          inside: mask || area ? (x, y) => (!mask || insideRings([mask], x, y)) && (!area || Math.hypot(x - area.cx, y - area.cy) < area.r) : null,
        });
        if (mapLabels.length) {
          if (mapLabels.some((l) => l.original)) mapCtx.usedSources.add('osm');
          if (globals.mapNamesClear !== false) {
            const boxes = mapLabels.map((l) => l.box);
            layers = layers.map((l) => ({ ...l, polylines: clearBoxes(l.polylines, boxes) }));
          }
          const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
          layers.push({ layerIndex: idx, name: 'Stedsnavn', color: '#000000', polylines: labelPolylines(mapLabels) });
        }
      }
      if (usesDepths && [...mapCtx.usedSources].some((s) => s.startsWith('dem:'))) mapCtx.usedSources.add('dem:etopo');
      const extra = [];
      if (globals.maskOutline) extra.push(mask ? [...mask, mask[0]] : [[wholeBounds.x, wholeBounds.y], [wholeBounds.x + wholeBounds.w, wholeBounds.y], [wholeBounds.x + wholeBounds.w, wholeBounds.y + wholeBounds.h], [wholeBounds.x, wholeBounds.y + wholeBounds.h], [wholeBounds.x, wholeBounds.y]]);
      append(extra, mapDecorations(mapCtx.view, textBounds, wholeBounds, { ...globals, title: mapCtx.name, sources: mapCtx.usedSources }));
      if (extra.length) {
        const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
        layers.push({ layerIndex: idx, name: 'Kartinfo', color: colors[idx % colors.length], polylines: extra });
      }
    }
    // Håndtegnet uttrykk legges på når alt annet er på plass (av som standard). Et låst kart tegnes som før
    copies.push(tiles ? layers : aroundMap(layers, (ls) => applyHandDrawn(ls, globals, runSeed, { bounds: wholeBounds, hands, follow: itemLines })));
  }
  if (shaped && !tiles) fit.shapeBox = extentOf([{ polylines: shapeWallFor(globals, wholeBounds, seed, true)?.rings || [] }]);
  if (fit.shapeBox) fit.frames.push({ key: `shape:${globals.shapeType}`, place: pointsOfExtent(fit.shapeBox), box: pointsOfExtent(fit.shapeBox), exact: true, shape: true });
  // Etikettene og den rå tegningen får egne lag, med samme nummer i alle kopiene
  const extraLayer = (lists, props) => {
    const idx = Math.min(MAX_LAYERS - 1, Math.max(-1, ...copies.flatMap((ls) => ls.map((l) => l.layerIndex))) + 1);
    lists.forEach((polylines, c) => copies[c].push({ layerIndex: idx, color: colors[idx % colors.length], ...props, polylines }));
  };
  // Etiketter og ramme tegnes med samme hånd
  const byHand = (polylines) => (handOn(globals) ? applyHandDrawn([{ layerIndex: 0, polylines }], { ...globals, handLayers: 'all', handParts: 'all', handFade: 'all', handGuides: false }, hashSeed(seed, 77))[0].polylines : polylines);
  if (labels.length) extraLayer(labels.map(byHand), { name: 'Etiketter' });
  if (tiles && globals.tileEdges && !bends) extraLayer(copies.map(() => tileEdges(tiles)), { name: 'Kanten på flisene (bare på skjermen)', color: '#c9a227', screenOnly: true });
  if (raws.length) extraLayer(raws, { name: 'Rå tegning (bare på skjermen)', color: '#c4c4c4', screenOnly: true });
  const t1 = now();

  // Flytt kopiene på plass i hver celle
  let layers;
  let coal = charcoal[0] || null;
  const only = tiles?.tile && typeof globals.tileOnly === 'number' ? tiles.sheet : null;
  if (only) {
    // Bare én flis: arket er nøyaktig så stort som flisen (og det ekstra rundt)
    layers = copies[0].map((l) => ({ ...l, polylines: l.polylines.map((pl) => pl.map(([x, y]) => [x - only.x, y - only.y])) }));
    Object.assign(paper, { widthMm: only.w, heightMm: only.h, boundsMm: { x: 0, y: 0, w: only.w, h: only.h }, margins: { top: 0, right: 0, bottom: 0, left: 0 } });
  } else if (grid.cells.length === 1) layers = copies[0];
  else {
    const byIdx = new Map();
    const ccx = cell0.x + cell0.w / 2, ccy = cell0.y + cell0.h / 2;
    const plain = { x: cell0.x, y: cell0.y, w: cell0.w, h: cell0.h };
    const nested = grid.layout === 'nested' && globals.multiUpOpen !== false;
    const hulls = globals.multiUpTurnDeg || INWARD.includes(grid.layout) ? copies.map(hullOf) : [];
    const moves = [];
    coal = charcoal.length ? [] : null;
    grid.cells.forEach((cell, k) => {
      // Gradvis gjentakelse: hver kopi litt mindre og litt mer dreid
      const grade = gradeOf(globals, progress[k]);
      const at = grid.transforms?.[k] || { cx: cell.x + cell.w / 2, cy: cell.y + cell.h / 2, rot: 0, scale: 1, mirror: false };
      const hull = hulls[variants ? k : 0];
      const fitted = grid.diameter ? fillCircle(hull, plain, grid.diameter) : grade.rot && grid.layout !== 'nested' ? fitTurn(hull, plain, grade.rot) : 1;
      const t = grade.rot || grade.scale * fitted !== 1 ? { ...at, rot: at.rot + grade.rot, scale: at.scale * grade.scale * fitted } : grid.transforms?.[k];
      let move;
      if (!t || (!t.rot && t.scale === 1 && !t.mirror)) {
        const dx = (t ? t.cx - cell0.w / 2 : cell.x) - cell0.x;
        const dy = (t ? t.cy - cell0.h / 2 : cell.y) - cell0.y;
        move = ([x, y]) => [x + dx, y + dy];
      } else {
        const c = Math.cos(t.rot), s2 = Math.sin(t.rot), m = t.mirror ? -1 : 1;
        move = ([x, y]) => {
          const u = (x - ccx) * t.scale * m, v = (y - ccy) * t.scale;
          return [t.cx + u * c - v * s2, t.cy + u * s2 + v * c];
        };
      }
      for (const l of charcoal[variants ? k : 0] || []) coal.push({ ...l, widthMm: l.widthMm * (t?.scale ?? 1), polylines: l.polylines.map((pl) => pl.map(move)) });
      moves.push(move);
    });
    fit.frames = [
      { key: 'sheet', place: pointsOf(paper.boundsMm), box: pointsOf(paper.boundsMm), exact: true, base: true },
      ...fit.frames.filter((f) => f.raw),
      ...moves.flatMap((move, k) => fit.frames.filter((f) => !f.raw).map((f) => ({ ...f, key: `${f.key}#${k}`, place: f.place.map(move), box: f.box.map(move) }))),
    ];
    moves.forEach((move, k) => {
      const ring = nested && k + 1 < moves.length ? hulls[variants ? k + 1 : 0].map(moves[k + 1]) : null;
      for (const l of copies[variants ? k : 0]) {
        if (!byIdx.has(l.layerIndex)) byIdx.set(l.layerIndex, { ...l, polylines: [] });
        const tl = byIdx.get(l.layerIndex);
        const moved = l.polylines.map((pl) => pl.map(move));
        append(tl.polylines, grid.layout === 'nested' ? openFor(moved, ring, Math.max(0, globals.multiUpOpenMm ?? 1.5), wholeBounds) : moved);
      }
    });
    layers = [...byIdx.values()].sort((a, b) => a.layerIndex - b.layerIndex);
  }

  // Hjelpelinjer for harmoniske proporsjoner: bare på skjermen
  if (globals.propRule && globals.propRule !== 'none' && globals.propGuides) {
    const guides = proportionGuides(wholeBounds, globals);
    if (guides.length) {
      const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
      layers.push({ layerIndex: idx, name: 'Hjelpelinjer (bare på skjermen)', color: '#c9a227', polylines: guides, screenOnly: true });
    }
  }
  // Ramme legges til etter klipping, siden den ligger utenfor tegneområdet
  if (globals.showFrame) {
    const frame = byHand(buildFrame(paper, globals));
    if (frame.length) {
      if (globals.frameInFile === false) {
        // Bare på skjermen: eget lag som ikke tas med i filene
        const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
        layers.push({ layerIndex: idx, name: 'Ramme (bare på skjermen)', color: colors[idx % colors.length], polylines: frame, screenOnly: true });
      } else if (globals.frameLayer === 'first') {
        let first = layers.find((l) => l.layerIndex === 0);
        if (!first) {
          first = { layerIndex: 0, color: colors[0], polylines: [] };
          layers.unshift(first);
        }
        first.polylines = first.polylines.concat(frame);
        itemLines.push({ id: 'frame', polylines: frame });
      } else {
        const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
        const existing = layers.find((l) => l.layerIndex === idx);
        if (existing) existing.polylines = existing.polylines.concat(frame);
        else layers.push({ layerIndex: idx, name: 'Ramme', color: colors[idx % colors.length], polylines: frame });
      }
    }
  }
  // Signatur i margen (eget lag eller lag 1), også utenfor tegneområdet
  if (globals.showSignature) {
    const sig = buildSignature(paper, globals, seed);
    if (sig.length) {
      if (globals.signatureLayer === 'own') {
        const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
        layers.push({ layerIndex: idx, name: 'Signatur', color: colors[idx % colors.length], polylines: sig });
      } else {
        let first = layers.find((l) => l.layerIndex === 0);
        if (!first) {
          first = { layerIndex: 0, color: colors[0], polylines: [] };
          layers.unshift(first);
        }
        first.polylines = first.polylines.concat(sig);
        itemLines.push({ id: 'signature', polylines: sig });
      }
    }
  }
  // Skjæremerker for multi-up: eget lag, plottes til slutt
  if (grid.cells.length > 1 && globals.cutMarks && !upGlobals.seriesCount && grid.layout === 'grid' && grid.cells.length === grid.cols * grid.rows) {
    const marks = buildCutMarks(grid, paper);
    if (marks.length) {
      const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
      layers.push({ layerIndex: idx, name: 'Skjæremerker', color: colors[idx % colors.length], polylines: marks });
    }
  }
  // Beskjærings-, midt- og brettemerker: eget lag
  if (globals.cropMarksOn || globals.centerMarksOn || globals.cutLineOn || (globals.foldMarks && globals.foldMarks !== 'none') || (globals.holeMarks && globals.holeMarks !== 'none')) {
    const pm = buildPrintMarks(paper, globals);
    if (pm.length) {
      const idx = Math.min(MAX_LAYERS - 1, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
      layers.push({ layerIndex: idx, name: 'Merker', color: colors[idx % colors.length], polylines: pm });
    }
  }
  // Ingenting tegnes utenfor arket: en dreid eller flyttet signatur, merker og kopier i sirkel kan ellers havne der
  if (globals.enableClipping !== false) {
    const sheet = { x: 0, y: 0, w: paper.widthMm, h: paper.heightMm };
    const off = ([x, y]) => x < 0 || y < 0 || x > sheet.w || y > sheet.h;
    layers = layers.map((l) => (l.polylines.some((pl) => pl.some(off)) ? { ...l, polylines: l.polylines.flatMap((pl) => (pl.some(off) ? clipPolyline(pl, sheet) : [pl])) } : l));
  }
  // Er mønsteret i et lag tatt bort, kan signatur, ramme eller fyll fortsatt ligge i laget
  layers = layers.filter((l) => !l.removed || l.polylines.length).map((l) => (l.removed ? { ...l, name: undefined, fillKey: undefined } : l));
  // Lag med samme farge (eller hele designet i én farge) samles, så linjene kan henge sammen på tvers av lagene
  if (mergesColors(globals, penAllowsReverse(globals))) layers = mergeLayersByColor(layers, globals);
  // Registreringsmerker: samme kors i hvert hjørne på hvert lag, så pennene treffer hverandre
  if (globals.registrationMarks) {
    const reg = buildRegistrationMarks(paper, globals.regMarkSizeMm ?? 6, globals);
    layers = layers.map((l) => (l.polylines.length ? { ...l, polylines: l.polylines.concat(reg.map((pl) => pl.slice())) } : l));
    itemLines.push({ id: 'registration', polylines: reg });
  }
  // Penntype: korte strøk og retning før optimaliseringen, flere strøk og dypping etterpå
  layers = applyPenBefore(layers, globals);
  const nodesBefore = countPoints(layers);
  // Rettelsene brukeren har valgt i «Kontroll før nedlasting». Skal alle strekene tegnes like mange ganger, rettes
  // de før ruten lages, ellers kunne bare én av rundene over en strek blitt borte
  const fixes = {};
  const before = (ls, passes) => applyPlotFixes(ls, globals, paper, (fixes[passes] = {}), passes);
  layers = optimizeLayers(layers, { ...globals, drawTimes: drawTimesOf(globals), before, allowReverse: penAllowsReverse(globals), strokeDir: strokeDirectionOf(globals) });
  const even = layers.find((l) => l.passes);
  if (!even) layers = before(layers, penPassesOf(globals));
  const fixed = fixes[even ? even.passes : penPassesOf(globals)] || {};
  const nodesAfter = countPoints(layers);
  const lineCount = layers.reduce((n, l) => n + (l.screenOnly ? 0 : l.polylines.length), 0);
  // Prøvestrek før hvert lag, akvarell-rekkefølge og gjenoppta fra en prosent (før dypping, så første dypp kommer med)
  layers = addPenTestStrokes(layers, globals, paper);
  if (globals.dipEnabled && globals.paintWetFirst) layers = markWetness(layers);
  if (globals.resumePct > 0) layers = resumeFrom(layers.map((l) => ({ ...l, lightFirst: !!globals.dipEnabled && globals.paintLightFirst !== false })), globals.resumePct);
  const pen = applyPenAfter(layers, globals, paper);
  layers = pen.layers;
  if (globals.dipEnabled && globals.paintDryMinutes > 0) layers = addDryTime(layers, globals.paintDryMinutes);
  layers = applyLayerSpeeds(layers, globals);
  layers = applyFixClip(layers, globals, paper);
  const stats = computeStats(layers.filter((l) => !l.screenOnly), globals.plotSpeedMmPerSec ?? 50);
  stats.total.nodesBefore = nodesBefore;
  stats.total.nodesAfter = nodesAfter;
  stats.total.dips = pen.dips;
  stats.total.fixed = fixed;
  if (even) stats.even = { passes: even.passes, before: layers.reduce((n, l) => n + (l.joinedLines || 0), 0) };
  if (oneLineOn(globals)) {
    const done = layers.filter((l) => l.oneLine);
    stats.oneLine = { blocked: !penAllowsReverse(globals), before: 0, after: lineCount, retraceMm: 0 };
    for (const l of done) { stats.oneLine.before += l.oneLine.before; stats.oneLine.retraceMm += l.oneLine.retraceMm; }
  }
  const t2 = now();

  // Endres streker for hånd, kan ruten lages på nytt etterpå, når ingenting annet er lagt inn i den (core/lineEdits.js)
  const redraw = even?.passes > 1 && !globals.dipEnabled && !globals.penTestStroke && !(globals.resumePct > 0) && !(globals.penStartFlourishMm > 0)
    ? { joinToleranceMm: layers.some((l) => l.exactLines) ? 0.001 : globals.joinToleranceMm, enablePathSorting: globals.enablePathSorting, sortQuality: globals.sortQuality, penDownGapMm: globals.penDownGapMm }
    : null;

  return {
    paper,
    layers,
    stats,
    ...(redraw && { redraw }),
    fillLayers,
    itemLines,
    ...(fillAreas ? { fillAreas } : {}),
    notes: pen.notes,
    noShade,
    // Hvordan mønsteret ble sømløst, og målene på flisen (null når det er av)
    tile: method ? { method, ...(tiles?.tile ?? {}) } : null,
    // Hvor kartet ligger i terrenget, til QGIS-eksporten. exact: tegningen er ikke flyttet eller dreid etterpå
    mapFrame: mapCtx ? { boundsMm: wholeBounds, sources: [...mapCtx.usedSources], exact: georeferenced(entries, globals, grid.cells.length), view: mapViewOptions(globals) } : null,
    fit,
    ...(coal ? { charcoal: coal } : {}),
    timing: { generateMs: t1 - t0, postMs: t2 - t1 },
    // Stedsnavnene slik de ble plassert, så de kan flyttes og endres i tegningen (bare når arket har ett kart)
    ...(mapLabels.length && grid.cells.length === 1 ? { mapLabels: mapLabels.map(({ id, own, text, original, x, y, box, rank }) => ({ id, own, text, original, x, y, box, rank })) } : {}),
  };
}

/** Kullstrekene gjennom samme symmetri, marg og form som blyantlinjene. Gir [{ group, level, widthMm, color, alpha, polylines }]. */
function placeCharcoal(coal, globals, bounds, whole, tiles, seed, colors, exact, bend) {
  let out = applySymmetry(coal, bounds, globals);
  if (tiles) out = layTiles(tiles.mode === 'mirror' ? clipLayers(out, bounds) : out, tiles);
  else if (globals.enableClipping !== false) out = clipLayers(out, bounds);
  out = bend(out, whole);
  out = applyShape(out, { ...globals, shapeOutline: 'none' }, whole, seed, colors, { exact });
  return out.filter((l) => l.charcoal && l.polylines.length).map((l) => ({ ...l.charcoal, polylines: l.polylines }));
}

/**
 * Formen med strekeffektene (forstyrrelser og hjørneavrunding) brukt på kanten,
 * slik at både avgrensningen og kanten følger den forstyrrede formen.
 */
/**
 * Innstillingene for formen et lag bygges nøyaktig etter (meta.shapeExact), eller null når laget
 * ikke har noen form, eller når designet dreies, flyttes, skaleres eller speiles etterpå.
 */
function exactShapeGlobals(e, g) {
  const p = e.params || {};
  if (!e.generator.meta.shapeExact || (g.symMode && g.symMode !== 'none')) return null;
  if (p.designRotateDeg || (p.designScalePct ?? 100) !== 100 || p.designOffsetXPct || p.designOffsetYPct) return null;
  const area = mapPlaceOf(e.shapeArea) ? 'global' : e.shapeArea || 'global';
  const own = /^shape(out)?:(.+)$/.exec(area);
  if (own) return { ...g, shapeType: own[2], shapeLayout: 'one', shapeFx: false, shapeMode: own[1] ? 'outside' : 'inside', shapeOutline: 'none' };
  if (!g.shapeType || g.shapeType === 'none' || area === 'all') return null;
  return area === 'global' ? g : { ...g, shapeMode: area };
}

/** Formen til et lag som bygges nøyaktig etter den. edge: laget skal tegne kanten av formen selv. */
function exactWallFor(g, b, seed) {
  const wall = shapeWallFor(g, b, seed, true);
  if (!wall) return null;
  const gapMm = Math.max(0, g.shapeGapMm ?? 0);
  const outline = g.shapeOutline || 'none';
  const same = outline !== 'none' && gapMm === 0; // «Kant rundt formen» er den samme linjen
  const replacesOutline = same && outline === 'single' && !hasStrokeEffects(g);
  const outerRings = g.shapeMode === 'both' ? shapeWallFor({ ...g, shapeMode: 'outside' }, b, seed, true)?.rings : null;
  return { ...wall, exact: true, gapMm, outerRings, edge: !same || replacesOutline, replacesOutline };
}

/** Klipper et lag som allerede er bygget etter formen: linjer som ligger på kanten, røres ikke. */
function clipExact(polylines, rings, keep) {
  const test = shapeTester(rings);
  const want = keep !== 'outside';
  const corners = new Set(rings.flat().map(([x, y]) => `${x},${y}`));
  const onEdge = (p) => corners.has(`${p[0]},${p[1]}`) || nearRings(p, rings);
  const ok = (p) => (test(p[0], p[1]) === want || onEdge(p));
  return polylines.flatMap((pl) => (pl.every(ok) ? [pl] : clipToShape([pl], rings, keep)));
}
function nearRings([x, y], rings, d = 0.02) {
  for (const r of rings)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[j], q = r[i];
      if (x < Math.min(a[0], q[0]) - d || x > Math.max(a[0], q[0]) + d || y < Math.min(a[1], q[1]) - d || y > Math.max(a[1], q[1]) + d) continue;
      const dx = q[0] - a[0], dy = q[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < d) return true;
    }
  return false;
}

/**
 * «Formen som vegg» til generatorer som selv kan vende langs formen (keltiske knuter):
 * { mode: 'inside' | 'outside', inside(x, y) } i mm, eller null.
 */
export function shapeWallFor(globals, b, seed, force = false) {
  // force: generatorer som bygger seg selv etter formen (keltiske knuter) får formen også når kanten klipper
  if (!globals.shapeType || globals.shapeType === 'none' || (globals.shapeEdge !== 'wall' && !force)) return null;
  const gap = Math.max(0, globals.shapeGapMm ?? 0);
  const mode = globals.shapeMode === 'outside' ? 'outside' : 'inside';
  const grow = mode === 'outside' ? gap : -gap;
  const rings = globals.shapeFx ? shapeRingsWithFx(globals, b, seed >>> 0, grow) : shapeRings(globals, b, seed >>> 0, grow);
  const t = shapeTester(rings);
  if (!t) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { mode, inside: t, bbox: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, rings };
}

export function shapeRingsWithFx(globals, b, seed, grow = 0) {
  const base = shapeRings(globals, b, seed, grow);
  if (!base) return base;
  const g2 = { ...globals, fxNodeType: 'none', fxMultiCount: 1, fxThickMm: 0, fxLayers: 'all', fxArea: 'all' };
  for (const k of [1, 2, 3]) if (g2[`fx${k}Type`] === 'breaks') g2[`fx${k}Type`] = 'none';
  const closed = base.map((r) => [...r, r[0]]);
  const res = applyStrokeEffects([{ layerIndex: 0, polylines: closed }], g2, b, seed + 17, []);
  const pls = res[0]?.polylines;
  if (!pls || !pls.length) return base;
  return pls
    .filter((pl) => pl.length >= 4)
    .map((pl) => {
      const a = pl[0], z = pl[pl.length - 1];
      return Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-6 ? pl.slice(0, -1) : pl;
    });
}

/**
 * Klipper lagene mot valgt form. Lag med shapeArea (fra lagstabelen) bestemmer selv:
 * 'inside', 'outside' eller 'all'; ellers gjelder globals.shapeMode.
 * Kanten rundt formen legges på lag 1 eller eget lag.
 */
export function applyShape(layers, globals, b, seed, colors, opts = {}) {
  const hasGlobal = !!globals.shapeType && globals.shapeType !== 'none';
  const ownShape = (l) => /^shape(out)?:/.test(l.shapeArea || '');
  if (!hasGlobal && !layers.some(ownShape)) return layers;
  const gap = Math.max(0, globals.shapeGapMm ?? 0);
  const fx = !!globals.shapeFx;
  const rings = (grow) => (fx ? shapeRingsWithFx(globals, b, seed, grow) : shapeRings(globals, b, seed, grow));
  const ringsIn = hasGlobal ? rings(-gap) : null;
  const ringsOut = hasGlobal ? rings(gap) : null;
  if (hasGlobal && !ringsIn) return layers;
  // Egen form per lag i lagstabelen (for eksempel sirkel på lag 1 og utenfor et rektangel på lag 2)
  const ownCache = new Map();
  const ownRings = (type, grow) => {
    const k = type + ':' + grow;
    if (!ownCache.has(k)) ownCache.set(k, shapeRings({ ...globals, shapeType: type, shapeLayout: 'one' }, b, seed, grow));
    return ownCache.get(k);
  };
  const mode = globals.shapeMode || 'inside';
  const feather = Math.max(0, globals.shapeFeatherMm ?? 0);
  let out = [];
  const extra = [];
  for (const l of layers) {
    const exact = !!opts.exact?.[l.stackIndex];
    if (exact && l.shapeFree) {
      out.push(l);
      continue;
    }
    if (ownShape(l)) {
      const [kind, type] = l.shapeArea.split(':');
      const r = ownRings(type, kind === 'shape' ? -gap : gap);
      if (exact && r) {
        out.push({ ...l, polylines: clipExact(l.polylines, r, kind === 'shape' ? 'inside' : 'outside') });
        continue;
      }
      out.push(r ? { ...l, polylines: clipToShape(l.polylines, r, kind === 'shape' ? 'inside' : 'outside') } : l);
      continue;
    }
    if (!hasGlobal) {
      out.push(l);
      continue;
    }
    const area = l.shapeArea && l.shapeArea !== 'global' && !mapPlaceOf(l.shapeArea) ? l.shapeArea : mode;
    // Formen som vegg: linjene snur langs kanten i stedet for å slutte der
    const wall = globals.shapeEdge === 'wall';
    const maxMm = Math.max(1, globals.shapeWallMaxMm ?? 30);
    const cut = (pls, rings, keep) => {
      const c = clipToShape(pls, rings, keep);
      return wall ? wallJoin(c, rings, maxMm) : c;
    };
    if (exact) {
      if (area !== 'outside') out.push({ ...l, polylines: clipExact(l.polylines, ringsIn, 'inside') });
      else out.push({ ...l, polylines: clipExact(l.polylines, ringsOut, 'outside') });
      // Kanten av formen er allerede med inne i formen
      if (area === 'both') append(extra, clipExact(l.polylines.filter((pl) => !pl.every((p) => nearRings(p, ringsIn))), ringsOut, 'outside'));
      continue;
    }
    if (area === 'all' || (opts.noClip && area === 'inside')) out.push(l);
    else if (area === 'inside' && feather > 0) out.push({ ...l, polylines: featherLines(cut(l.polylines, ringsIn, 'inside'), ringsIn, feather, seed) });
    else if (area === 'outside') out.push({ ...l, polylines: cut(l.polylines, ringsOut, 'outside') });
    else if (area === 'both') {
      out.push({ ...l, polylines: cut(l.polylines, ringsIn, 'inside') });
      append(extra, cut(l.polylines, ringsOut, 'outside'));
    } else out.push({ ...l, polylines: cut(l.polylines, ringsIn, 'inside') });
  }
  const nextIdx = () => Math.min(MAX_LAYERS - 1, out.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
  if (extra.length) {
    const idx = nextIdx();
    out.push({ layerIndex: idx, name: 'Bakgrunn (utenfor formen)', color: colors[idx % colors.length], polylines: extra });
  }
  if (hasGlobal && !opts.ownEdge && globals.shapeOutline && globals.shapeOutline !== 'none') {
    const base = rings(0);
    let lines = shapeOutline(base);
    if (globals.shapeOutline === 'double') {
      const g2 = Math.max(0.3, globals.shapeOutlineGapMm ?? 1.2);
      // Den andre streken legges mot mønsteret, eller utover når mønsteret ligger utenfor
      lines.push(...shapeOutline(rings(mode === 'outside' ? g2 : -g2)));
    }
    // Noder og doble streker på kanten (forstyrrelser og hjørner er allerede med i formen)
    if (fx) {
      const g3 = { ...globals, fx1Type: 'none', fx2Type: 'none', fx3Type: 'none', fxCornerMode: 'none', fxLayers: 'all', fxArea: 'all', fxNodeLayer: 'same' };
      lines = applyStrokeEffects([{ layerIndex: 0, polylines: lines }], g3, b, seed + 17, colors)[0]?.polylines || lines;
    }
    // En flyttet eller stor form stopper ved margen, som resten av tegningen (ellers kjører pennen utenfor arket)
    const outside = ([x, y]) => x < b.x - 1e-6 || y < b.y - 1e-6 || x > b.x + b.w + 1e-6 || y > b.y + b.h + 1e-6;
    if (globals.enableClipping !== false && lines.some((pl) => pl.some(outside))) lines = lines.flatMap((pl) => clipPolyline(pl, b));
    if (globals.shapeOutlineLayer === 'own') {
      const idx = nextIdx();
      out.push({ layerIndex: idx, name: 'Kant rundt formen', color: colors[idx % colors.length], polylines: lines });
    } else {
      let first = out.find((l) => l.layerIndex === 0);
      if (!first) {
        first = { layerIndex: 0, color: colors[0], polylines: [] };
        out.unshift(first);
      }
      first.polylines = first.polylines.concat(lines);
      opts.drawn?.push({ id: 'shapeOutline', polylines: lines });
    }
  }
  out = out.filter((l) => l.polylines.length);
  return out.sort((a, c) => a.layerIndex - c.layerIndex);
}

/**
 * Myk kant: hver linje får en tilfeldig grense i kantsonen og kuttes der den kommer nærmere kanten,
 * så mønsteret blir glissere mot kanten i stedet for å stoppe brått.
 */
export function featherLines(polylines, rings, featherMm, seed = 1) {
  if (!rings || !(featherMm > 0) || !polylines.length) return polylines;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bb = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  const cell = Math.max(0.25, Math.min(featherMm / 6, Math.max(bb.w, bb.h) / 500));
  const grid = distanceGrid(rings, bb, cell);
  if (!grid) return polylines;
  const dist = (x, y) => {
    const i = Math.floor((x - grid.x0) / cell);
    const j = Math.floor((y - grid.y0) / cell);
    if (i < 0 || j < 0 || i >= grid.cols || j >= grid.rows) return 0;
    return grid.data[j * grid.cols + i];
  };
  const rng = createRng(hashSeed(seed, 4242));
  const out = [];
  for (const pl of polylines) {
    // Kvadratrot gir flere linjer som når nesten helt ut, og færre helt inne: jevn overgang
    const limit = featherMm * Math.sqrt(rng.random());
    // Bare overgangspunktene legges til, så rette linjer ikke får hundrevis av punkter
    let cur = [];
    let last = null; // siste punkt som var innenfor grensen
    const visit = (x, y, vertex) => {
      if (dist(x, y) >= limit) {
        if (!cur.length || vertex) cur.push([x, y]);
        last = [x, y];
      } else {
        if (cur.length) {
          const e = cur[cur.length - 1];
          if (last && (last[0] !== e[0] || last[1] !== e[1])) cur.push(last);
          if (cur.length >= 2) out.push(cur);
        }
        cur = [];
        last = null;
      }
    };
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i];
      if (i > 0) {
        const q = pl[i - 1];
        const L = Math.hypot(p[0] - q[0], p[1] - q[1]);
        const n = Math.min(400, Math.floor(L / cell));
        for (let k = 1; k < n; k++) visit(q[0] + ((p[0] - q[0]) * k) / n, q[1] + ((p[1] - q[1]) * k) / n, false);
      }
      visit(p[0], p[1], true);
    }
    if (cur.length) {
      const e = cur[cur.length - 1];
      if (last && (last[0] !== e[0] || last[1] !== e[1])) cur.push(last);
      if (cur.length >= 2) out.push(cur);
    }
  }
  return out;
}

/** Bruker denne generatoren bilde med disse innstillingene? (usesImage kan være en funksjon) */
function needsImage(e) {
  const u = e.generator.meta.usesImage;
  return typeof u === 'function' ? !!u(e.params || {}) : !!u;
}

// Siste utregnede oppsett: kalenderen og plakaten tegnes på nytt ved hver endring, men designene i dem er ofte de samme
const setupCache = new Map();
const SETUPS_KEPT = 8;

/**
 * Et oppsett (JSON) som skal inn i et felt i en annen tegning: gir en funksjon (w, h) => lag i mm fra (0, 0).
 * Uten mål regnes det ut på sitt eget ark, slik det er lagret. Er det lastet inn flere design, sier index hvilket.
 */
function setupRenderer({ designData: data, fontData = null }, getGenerator, uiLang) {
  const all = allDesigns(data);
  if (!getGenerator || !all.some((d) => d.kind === 'setup')) return null;
  return (w = 0, h = 0, index = 0) => {
    const { id, preset } = all[index];
    const key = [id, w.toFixed(3), h.toFixed(3), uiLang, fontData?.id].join('|');
    if (setupCache.has(key)) return setupCache.get(key);
    // Et ark er minst 30 mm: et mindre felt regnes ut større og krympes
    const up = w && h ? Math.max(1, 30 / Math.min(w, h)) : 1;
    const globals = { ...(w && h ? fieldGlobals(preset.globals, w * up, h * up) : { ...preset.globals, ...PLAIN_GLOBALS }), uiLang };
    const stack = preset.stack?.filter((e) => e.enabled !== false).map((e) => ({ generator: getGenerator(e.generatorId), params: e.params, shapeArea: e.shapeArea, haloMm: e.haloMm, color: e.color, hand: e.hand }));
    let { layers } = runPipeline({ generator: getGenerator(preset.generatorId), params: preset.params, stack, globals, inputs: { fontData } });
    if (!w && (preset.globals.eraseMarks?.length || preset.globals.lineEdits?.length)) layers = applyDrawingEdits(layers, preset.globals.eraseMarks, preset.globals.lineEdits).layers;
    layers = layers.filter((l) => !l.screenOnly).map((l) => ({
      layerIndex: l.layerIndex,
      name: l.name,
      color: preset.globals.penColors?.[l.layerIndex] || l.color,
      polylines: up === 1 ? l.polylines : l.polylines.map((pl) => pl.map(([x, y]) => [x / up, y / up])),
    }));
    if (setupCache.size >= SETUPS_KEPT) setupCache.delete(setupCache.keys().next().value);
    setupCache.set(key, layers);
    return layers;
  };
}

/** Kjører alle generatorene i stabelen i ett tegneområde og slår sammen lagene. */
function generateAll({ entries, exactWalls = [], paper, boundsMm, seed, layerCount, colors, imageSampler, inputs, mapCtx, progress, shapeWall = null, shapeOutline = null, uiLang = 'nb', fillGuides = false, collectOwnFill = false, ownFillLayers = null, mapLocked = false, tile = false, shadeMore = null, extents = null, frames = null, renderSetup = null }) {
  const noise = createNoise(hashSeed(seed, 99));
  const byIndex = new Map();
  let base = 0;
  const guides = [];
  const tones = new Map(); // mellomtonen og den mørke tonen i skyggen får lag etter alle de andre
  const multi = entries.length > 1;
  entries.forEach((given, k) => {
    // Et låst kart flyttes, dreies og skaleres ikke
    const locked = !!mapCtx && !!mapLocked && !!given.generator.meta.usesMap;
    const entry = locked ? { ...given, params: { ...given.params, ...UNMOVED } } : given;
    const steady = !!mapCtx && !!entry.generator.meta.usesMap && isUnmoved(entry.params);
    // Mindre design regnes ut på nytt i det mindre området (Urtica 25. des.), så strekene får
    // samme tetthet i mm i stedet for å krympe sammen. Større design skaleres som før.
    const ep = entry.params || {};
    const scaleK = (ep.designScalePct ?? 100) / 100;
    const recompute = scaleK < 0.999 && ep.designRecompute !== false;
    const eb = recompute ? designBounds(boundsMm, ep) : boundsMm;
    // Bildet krympes med designet. Ellers ville bare midten av det blitt med (Urtica 28. des.)
    const photo = needsImage(entry) ? (recompute ? imageSampler?.within(eb) ?? null : imageSampler) : null;
    // Et detaljnivå mellom to hele nivåer tegnes to ganger, så tilfeldige tall må begynne på nytt hver gang
    const raw = generateLevels(entry.generator, entry.params, (params, first) => ({
      widthMm: paper.widthMm,
      heightMm: paper.heightMm,
      margins: paper.margins,
      boundsMm: eb,
      params: { ...params, layerCount, ...(shadeMore && { shadeMore }) },
      rng: createRng(k === 0 ? seed : hashSeed(seed, 1000 + k)),
      noise,
      imageSampler: photo,
      progress: (f) => progress((k + Math.max(0, Math.min(1, f))) / entries.length),
      mapData: entry.generator.meta.usesMap ? mapCtx : null,
      audioData: needsAudio(entry.generator.meta, entry.params) ? inputs.audioData ?? null : null,
      seismicData: entry.generator.meta.usesSeismic ? inputs.seismicData ?? null : null,
      modelData: entry.generator.meta.usesModel ? inputs.modelData ?? null : null,
      vectorData: entry.generator.meta.usesVector ? inputs.vectorData ?? null : null,
      designData: entry.generator.meta.usesDesign ? inputs.designData ?? null : null,
      renderSetup: entry.generator.meta.usesDesign ? renderSetup : null,
      fontData: entry.generator.meta.usesFont ? inputs.fontData ?? null : null,
      uiLang,
      fillGuides,
      collectOwnFill: typeof collectOwnFill === 'function' ? (layer) => collectOwnFill(k, layer) : collectOwnFill,
      ownFillLayers: first && ownFillLayers?.[k] ? new Map() : ownFillLayers?.[k],
      tile,
      // Lag med egen formregel (lagstabelen) får ikke veggen
      shapeWall: exactWalls[k] ? exactWalls[k] : entry.shapeArea && entry.shapeArea !== 'global' ? null : entry.generator.meta.shapeAware ? shapeOutline : shapeWall,
    }));
    // Lag med bare fyll har ingen egne streker å finne rom mellom
    const mine = ownFillLayers?.[k];
    if (mine) for (const l of raw || []) if (!l.guide && mine.has(l.layerIndex) && (l.drawnCount ?? l.polylines.length) > mine.get(l.layerIndex)) mine.set(l.layerIndex, -1);
    extents?.push(placedExtent(entry, raw || [], eb, boundsMm, recompute));
    let maxIdx = -1;
    // Rammen rundt motivet følger med gjennom dreiing og flytting, som en hjelpelinje uten betydning for tegningen
    const probe = frames ? frameOf(entry, raw || [], eb, mapCtx, photo) : null;
    if (probe) frames.push({ key: `raw:${k}:${entry.generator.meta.id}`, raw: true, place: probe.place, box: probe.exact ? probe.box : probe.place, exact: true });
    const drawn = probe ? [...(raw || []), { guide: 'own', probe: true, polylines: [probe.place, probe.box] }] : raw || [];
    // «Gamle naturplansjer»: hjørnene av originalbildet følger designet gjennom dreiing og plassering, uten å klippes
    const framed = drawn.some((l) => l.plate) ? [...drawn, ...drawn.filter((l) => l.plate).map((l) => ({ guide: 'own', plateFrame: l.plate.src, layerIndex: l.layerIndex, polylines: [l.plate.corners] }))] : drawn;
    const turned = recompute
      ? clipDesign(rotateDesign(framed, eb, ep.designRotateDeg, ep.designRotateFit !== false), boundsMm)
      : placeDesign(rotateDesign(framed, boundsMm, entry.params.designRotateDeg, entry.params.designRotateFit !== false), boundsMm, entry.params);
    for (const layer of turned) {
      if (layer.plateFrame) {
        // Rammen står sist, så laget den hører til finnes allerede. Bare til skjermen.
        const owner = byIndex.get(Math.min(MAX_LAYERS - 1, base + Math.max(0, layer.layerIndex | 0)));
        if (owner) owner.plate = { src: layer.plateFrame, corners: layer.polylines[0] };
        continue;
      }
      if (layer.probe) {
        frames.push({ key: `${k}:${entry.generator.meta.id}${probe.of}`, place: layer.polylines[0], box: layer.polylines[1], ...(probe.exact && { exact: true }) });
        continue;
      }
      // Vanligvis høyst 6 lag per algoritme; maling kan ha flere (én farge per lag)
      const local = Math.max(0, Math.min((entry.generator.meta.maxLayers ?? 6) - 1, layer.layerIndex | 0));
      const idx = Math.min(MAX_LAYERS - 1, base + local);
      const target0 = {
        layerIndex: idx,
        name: multi && entry.label ? `${entry.label}${layer.name ? ' – ' + layer.name : ''}` : layer.name || (multi ? entry.generator.meta.name : undefined),
        // Generatorer kan gi egne farger (f.eks. fargeseparasjon); svart betyr «bruk standard»
        // En farge brukeren har valgt for laget i lagstabelen, går foran
        color: entry.color || (layer.color && layer.color.toLowerCase() !== '#000000' ? layer.color : colors[idx % colors.length]),
        shapeArea: entry.shapeArea,
        stackIndex: k, // hvilket lag i lagstabelen linjene kommer fra
        fillKey: `${k}:${local}`, // laget som kan få sitt eget fyll
      };
      // Felt i mønsteret som «Fyll og skravering» skal fylle
      if (layer.guide === 'own') {
        maxIdx = Math.max(maxIdx, local);
        guides.push({ ...layer, group: k, target: target0, turnDeg: ep.designRotateDeg || 0 });
        continue;
      }
      if (layer.tone > 0) {
        if (!tones.has(layer.tone)) tones.set(layer.tone, { ...layer, stackIndex: k, shapeArea: entry.shapeArea, polylines: [] });
        append(tones.get(layer.tone).polylines, layer.polylines);
        continue;
      }
      // Hjelpelinjer til fyllet i knuter: følger med gjennom plassering og symmetri, men er ikke et lag i tegningen
      if (layer.guide === 'charcoal') {
        guides.push({ ...layer, shapeArea: entry.shapeArea, charcoal: { ...layer.charcoal, widthMm: layer.charcoal.widthMm * (recompute ? 1 : Math.max(1, scaleK)) } });
        continue;
      }
      if (layer.guide) {
        guides.push({ ...layer, group: k, fillGapMm: (layer.fillGapMm || 0) * (recompute ? 1 : Math.max(1, scaleK)) });
        continue;
      }
      maxIdx = Math.max(maxIdx, local);
      if (!byIndex.has(idx)) byIndex.set(idx, { ...target0, polylines: [] });
      const target = byIndex.get(idx);
      if (layer.shade) target.shade = true;
      if (layer.handMade) target.handMade = true; // ekte pennestrøk, håndtegnet fra før
      if (layer.fillGapMm) target.fillGapMm = Math.max(target.fillGapMm || 0, layer.fillGapMm);
      if (layer.shapeFree) target.shapeFree = true; // klippes ikke mot formen (tall til baksiden)
      if (layer.paintKey) target.paintKey = layer.paintKey;
      if (layer.paintPreview) target.paintPreview = layer.paintPreview;
      if (layer.paintKeys) target.paintKeys = layer.paintKeys;
      // Sammenhengende skisse: trådene mellom fargeklattene, til verktøyet «🧵 Tråder» på arket
      if (layer.keepRetrace) target.keepRetrace = true;
      if (layer.exactLines) target.exactLines = true;
      // Støttet kulltegning: hvilken gruppe laget er, og pausen før den
      if (layer.turn) target.turn = layer.turn;
      if (layer.turnInfo) target.turnInfo = layer.turnInfo;
      if (layer.pauseBefore) target.pauseBefore = true;
      if (layer.threads) target.threads = layer.threads;
      if (layer.patches) target.patches = layer.patches;
      if (layer.soundRead) target.soundRead = layer.soundRead; // «Morsekode»: hva som ble lest av lyden
      if (layer.photo) target.photo = layer.photo; // «Årringer fra foto»: avlesningen, bare til skjermen
      if (layer.blot) target.blot = layer.blot; // «Blekk-klatt»: omrisset, så klatten kan bli form for andre mønstre
      if (layer.droppedPatches) target.droppedPatches = layer.droppedPatches;
      if (steady && layer.mapClip) {
        target.mapClip = [...new Set([...(target.mapClip || []), ...layer.mapClip])];
        target.mapClipOpts = layer.mapClipOpts;
      }
      if (locked && !entry.generator.meta.mapFills) for (const pl of layer.polylines) pl.mapFixed = true;
      for (const pl of layer.polylines) target.polylines.push(pl);
    }
    base += Math.max(1, maxIdx + 1);
  });
  const main = [...byIndex.values()].sort((a, b) => a.layerIndex - b.layerIndex);
  return addLayers(main, [...tones.values()].sort((a, b) => a.tone - b.tone)).concat(guides);
}

/** Lagene som kan få sitt eget fyll. own: mønsteret har eget fyll der, i så mange lag som ownCount sier. fillOnly: laget har ikke annet enn fyllet. */
function listFillLayers(layers, owned) {
  const seen = new Map();
  for (const l of layers) {
    const t = l.guide === 'own' ? l.target : l.guide ? null : l;
    if (!t?.fillKey || seen.has(t.fillKey) || !(l.guide || l.polylines.length)) continue;
    const [k, sub] = t.fillKey.split(':');
    seen.set(t.fillKey, { key: t.fillKey, stackIndex: Number(k), sub, layerIndex: t.layerIndex, name: t.name, color: t.color, own: owned[k].has(Number(sub)), ownCount: owned[k].size, fillOnly: (owned[k].get(Number(sub)) ?? -1) >= 0 });
  }
  return [...seen.values()].sort((a, b) => a.layerIndex - b.layerIndex);
}

const UNMOVED = { designRotateDeg: 0, designScalePct: 100, designOffsetXPct: 0, designOffsetYPct: 0 };
const isUnmoved = (p = {}) => !p.designRotateDeg && (p.designScalePct ?? 100) === 100 && !p.designOffsetXPct && !p.designOffsetYPct;

/** Skiller strekene som er selve kartet (mapFixed) fra resten. */
function splitMap(layers) {
  const fixed = (pl) => !!pl.mapFixed;
  const still = layers.map((l) => ({ ...l, polylines: l.polylines.filter(fixed) })).filter((l) => l.polylines.length);
  return still.length ? { still, rest: layers.map((l) => ({ ...l, polylines: l.polylines.filter((pl) => !fixed(pl)) })) } : { still, rest: layers };
}

/** Legger strekene fra kartet tilbake, først i laget sitt. */
function joinMap(layers, still) {
  if (!still.length) return layers;
  const out = layers.slice();
  for (const l of still) {
    const at = out.findIndex((q) => q.layerIndex === l.layerIndex && !q.guide);
    if (at >= 0) out[at] = { ...out[at], ...l, polylines: [...l.polylines, ...out[at].polylines] };
    else out.push(l);
  }
  return out.sort((a, b) => a.layerIndex - b.layerIndex);
}

/** Kjører et steg på alt unntatt strekene som er selve kartet. */
function aroundMap(layers, step) {
  const { still, rest } = splitMap(layers);
  return still.length ? joinMap(step(rest), still) : step(layers);
}

/** Klipper lag som er lagt i et kartområde. again: også fyllet i «Kart med mønsterfyll», etter effektene. */
function clipToPlaces(layers, mapCtx, b, again = false) {
  if (!mapCtx) return layers;
  return layers.map((l) => {
    const place = !l.guide && mapPlaceOf(l.shapeArea);
    if (place) return { ...l, polylines: mapAreasOf(mapCtx, b).clip(l.polylines, PLACE_AREAS[place]) };
    if (!again || !l.mapClip) return l;
    return { ...l, polylines: mapAreasOf(mapCtx, b, l.mapClipOpts).clip(l.polylines, l.mapClip) };
  });
}

// Feltene som skal fylles, klippes ikke: fyllet i dem klippes når det er tegnet
const isOwn = (l) => l.guide === 'own';
const clipDesign = (layers, b) => [...clipLayers(layers.filter((l) => !isOwn(l)), b), ...layers.filter(isOwn)];

function countPoints(layers) {
  let n = 0;
  for (const l of layers) if (!l.screenOnly) for (const pl of l.polylines) n += pl.length;
  return n;
}

/**
 * Roterer et design rundt midten av tegneområdet. fit: krymp så det roterte designet holder seg
 * innenfor området (bare hvis det ellers ville gått utenfor).
 */
export function rotateDesign(layers, b, deg, fit = true) {
  const a = ((deg || 0) * Math.PI) / 180;
  if (Math.abs(a) < 1e-6) return layers;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const c = Math.cos(a), s = Math.sin(a);
  const out = layers.map((l) => ({ ...l, polylines: l.polylines.map((pl) => pl.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c])) }));
  if (!fit) return out;
  let mx = 0, my = 0, ox = 0, oy = 0;
  for (const l of layers) if (!isOwn(l)) for (const pl of l.polylines) for (const [x, y] of pl) { ox = Math.max(ox, Math.abs(x - cx)); oy = Math.max(oy, Math.abs(y - cy)); }
  for (const l of out) if (!isOwn(l)) for (const pl of l.polylines) for (const [x, y] of pl) { mx = Math.max(mx, Math.abs(x - cx)); my = Math.max(my, Math.abs(y - cy)); }
  // Hold det roterte designet innenfor området, men ikke strammere enn originalen var
  const limX = Math.max(b.w / 2, ox), limY = Math.max(b.h / 2, oy);
  const k = Math.min(1, mx > 0 ? limX / mx : 1, my > 0 ? limY / my : 1);
  if (k >= 0.9999) return out;
  return out.map((l) => ({ ...l, polylines: l.polylines.map((pl) => pl.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k])) }));
}

/** Området et mindre design tegnes i: samme midte og flytting som placeDesign. */
export function designBounds(b, p = {}) {
  const k = (p.designScalePct ?? 100) / 100;
  const dx = ((p.designOffsetXPct ?? 0) / 100) * b.w, dy = ((p.designOffsetYPct ?? 0) / 100) * b.h;
  const w = b.w * k, h = b.h * k;
  return { x: b.x + (b.w - w) / 2 + dx, y: b.y + (b.h - h) / 2 + dy, w, h };
}

/** Skalerer og flytter ett design (ett lag i lagstabelen) i tegneområdet, og klipper mot margen. */
export function placeDesign(layers, b, p = {}) {
  const k = (p.designScalePct ?? 100) / 100;
  const dx = ((p.designOffsetXPct ?? 0) / 100) * b.w, dy = ((p.designOffsetYPct ?? 0) / 100) * b.h;
  if (Math.abs(k - 1) < 1e-6 && !dx && !dy) return layers;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const move = ([x, y]) => [cx + (x - cx) * k + dx, cy + (y - cy) * k + dy];
  return layers.map((l) => ({ ...l, polylines: isOwn(l) ? l.polylines.map((pl) => pl.map(move)) : l.polylines.flatMap((pl) => clipPolyline(pl.map(move), b)) }));
}

/**
 * Hvor langt et lag går med plasseringen sin, før det klippes ved margen. Kart og bilder fyller alltid hele
 * området sitt og kuttes ved kanten med vilje (meta.bleeds for andre motiver som gjør det samme), så der er det området som teller, ikke linjene.
 */
function placedExtent(entry, raw, eb, b, recompute) {
  const p = entry.params || {};
  if (needsImage(entry) || entry.generator.meta.usesMap || entry.generator.meta.bleeds) {
    const w = designBounds(b, p);
    return { x0: w.x, y0: w.y, x1: w.x + w.w, y1: w.y + w.h };
  }
  const e = extentOf(rotateDesign(raw, eb, p.designRotateDeg, p.designRotateFit !== false));
  if (!e || recompute) return e;
  const w = designBounds(b, p);
  const k = w.w / b.w;
  return { x0: w.x + (e.x0 - b.x) * k, y0: w.y + (e.y0 - b.y) * k, x1: w.x + (e.x1 - b.x) * k, y1: w.y + (e.y1 - b.y) * k };
}

/**
 * Rammen rundt motivet før det dreies og flyttes. Bilder og kart følges etter bildet og terrenget selv, så
 * også utsnitt, zoom og nytt midtpunkt teller som en flytting. of: hva som er inni, så et nytt bilde ikke
 * tas for det forrige på et nytt sted.
 */
function frameOf(entry, raw, eb, mapCtx, imageSampler) {
  const place = pointsOf(eb);
  if (entry.generator.meta.usesMap && mapCtx) {
    const { project } = mapCtx.view;
    return { place, box: [project(0, 0), project(0, 10), project(10, 0)], exact: true, of: '' };
  }
  if (needsImage(entry) && imageSampler?.wholeImage) return { place, box: imageSampler.wholeImage, exact: true, of: `:${imageSampler.sourceSize}` };
  const e = extentOf(raw);
  return { place, box: e ? pointsOfExtent(e) : place, of: '' };
}

/** Deler tegneområdet i kolonner × rader med mellomrom. */
export function multiUpCells(b, g = {}) {
  const cols = Math.max(1, Math.min(12, Math.round(g.multiUpCols ?? 1)));
  const rows = Math.max(1, Math.min(12, Math.round(g.multiUpRows ?? 1)));
  const layout = g.multiUpLayout || 'grid';
  const count = Math.max(1, Math.round(g.multiUpCount ?? 6));
  const special = ['random', 'circle', 'cascade', ...INWARD].includes(layout);
  if (cols * rows === 1 && !special) return { cols, rows, gap: 0, cells: [b], layout: 'grid' };
  if (special && count === 1) return { cols, rows, gap: 0, cells: [b], layout: 'grid' };
  if (INWARD.includes(layout)) {
    const { w, h, transforms, diameter } = layout === 'spiral' ? spiralCopies(b, g, count) : nestedCopies(b, g, count);
    const cells = transforms.map((t) => ({ x: t.cx - (w * t.scale) / 2, y: t.cy - (h * t.scale) / 2, w: w * t.scale, h: h * t.scale }));
    return { cols: 1, rows: 1, gap: 0, cells, bounds: b, layout, transforms, diameter, base: { x: b.x, y: b.y, w, h } };
  }
  const gap = Math.max(0, g.multiUpGapMm ?? 6);
  const w = Math.max(1, (b.w - gap * (cols - 1)) / cols);
  const h = Math.max(1, (b.h - gap * (rows - 1)) / rows);
  const cells = [];
  const tf = []; // per kopi: { cx, cy, rot, scale, mirror }
  const rng = createRng(hashSeed((g.seed ?? 1) >>> 0, 6100));
  if (layout === 'random') {
    // Spredt: tilfeldige plasser, med variasjon i størrelse og rotasjon
    const sj = Math.max(0, Math.min(0.9, g.multiUpScaleJitter ?? 0.3));
    const rj = g.multiUpRotJitterDeg ?? 20;
    const placed = [];
    for (let t = 0; t < count * 200 && cells.length < count; t++) {
      const sc = 1 - sj * rng.random();
      const cw = w * sc, ch = h * sc;
      const x = b.x + rng.random() * Math.max(0, b.w - cw), y = b.y + rng.random() * Math.max(0, b.h - ch);
      const r = Math.hypot(cw, ch) / 2;
      if (g.multiUpOverlap === false && placed.some(([px, py, pr]) => Math.hypot(px - (x + cw / 2), py - (y + ch / 2)) < (pr + r) * 0.7)) continue;
      placed.push([x + cw / 2, y + ch / 2, r]);
      cells.push({ x, y, w: cw, h: ch });
      tf.push({ cx: x + cw / 2, cy: y + ch / 2, rot: ((rng.random() * 2 - 1) * rj * Math.PI) / 180, scale: sc, mirror: false });
    }
  } else if (layout === 'circle') {
    // Rundt en sirkel, hver kopi vendt mot midten
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const R = Math.max(0, Math.min(b.w - w, b.h - h) / 2);
    for (let k = 0; k < count; k++) {
      const a = -Math.PI / 2 + (k / count) * Math.PI * 2;
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      cells.push({ x: x - w / 2, y: y - h / 2, w, h });
      tf.push({ cx: x, cy: y, rot: g.multiUpRotateCopies === false ? 0 : a + Math.PI / 2, scale: 1, mirror: false });
    }
  } else if (layout === 'cascade') {
    // Trapp: hver kopi litt forskjøvet og mindre
    const shrink = 1 - Math.max(0, Math.min(0.2, g.multiUpScaleJitter ?? 0.08));
    for (let k = 0; k < count; k++) {
      const t = count > 1 ? k / (count - 1) : 0;
      const sc = Math.pow(shrink, k);
      const x = b.x + w / 2 + t * (b.w - w), y = b.y + h / 2 + t * (b.h - h);
      cells.push({ x: x - (w * sc) / 2, y: y - (h * sc) / 2, w: w * sc, h: h * sc });
      tf.push({ cx: x, cy: y, rot: 0, scale: sc, mirror: false });
    }
  } else {
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        let x = b.x + c * (w + gap), y = b.y + r * (h + gap);
        let rot = 0, mirror = false;
        if (layout === 'brick' && r % 2 === 1) {
          x += (w + gap) / 2;
          if (x + w > b.x + b.w + 0.01) continue; // den siste i forskjøvet rad får ikke plass
        }
        if (layout === 'mirror') mirror = (r + c) % 2 === 1;
        if (layout === 'rotate') rot = Math.abs(w - h) < 0.01 ? ((r + c) % 4) * (Math.PI / 2) : ((r + c) % 2) * Math.PI;
        cells.push({ x, y, w, h });
        tf.push({ cx: x + w / 2, cy: y + h / 2, rot, scale: 1, mirror });
      }
  }
  if (!cells.length) return { cols, rows, gap: 0, cells: [b], layout: 'grid' };
  // Tegningen lages i en celle med samme størrelse som alle (før skalering) og flyttes ut
  const first = { x: b.x, y: b.y, w, h };
  return { cols, rows, gap, cells, bounds: b, layout, transforms: tf, base: layout === 'grid' ? null : first };
}

/** Skjæremerker: korte streker ved hver skjærelinje, utenfor tegningen og midt i mellomrommene. */
export function buildCutMarks(grid, paper) {
  const { cols, rows, gap, cells, bounds: b } = grid;
  const len = 4;
  const xs = [b.x];
  for (let c = 1; c < cols; c++) xs.push(cells[c].x - gap / 2);
  xs.push(b.x + b.w);
  const ys = [b.y];
  for (let r = 1; r < rows; r++) ys.push(cells[r * cols].y - gap / 2);
  ys.push(b.y + b.h);
  const out = [];
  const clampY = (y) => Math.max(0.5, Math.min(paper.heightMm - 0.5, y));
  const clampX = (x) => Math.max(0.5, Math.min(paper.widthMm - 0.5, x));
  for (const x of xs) {
    out.push([[x, clampY(b.y - 2 - len)], [x, clampY(b.y - 2)]]);
    out.push([[x, clampY(b.y + b.h + 2)], [x, clampY(b.y + b.h + 2 + len)]]);
  }
  for (const y of ys) {
    out.push([[clampX(b.x - 2 - len), y], [clampX(b.x - 2), y]]);
    out.push([[clampX(b.x + b.w + 2), y], [clampX(b.x + b.w + 2 + len), y]]);
  }
  // Små kors der skjærelinjene møtes inne på arket
  for (let i = 1; i < xs.length - 1; i++)
    for (let j = 1; j < ys.length - 1; j++) {
      const a = Math.min(1.5, gap / 2 - 0.2);
      if (a <= 0.2) continue;
      out.push([[xs[i] - a, ys[j]], [xs[i] + a, ys[j]]], [[xs[i], ys[j] - a], [xs[i], ys[j] + a]]);
    }
  return out;
}

/** Registreringsmerker: kors med sirkel midt i margen i alle fire hjørner. */
function now() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/** Noterer hvilke kartdata generatoren faktisk leser, så kildehenvisningen på kartet blir riktig. */
function trackSources(ctx) {
  const used = new Set(ctx.fileSources); // en tegning som har vært i QGIS, beholder kildene sine
  const out = Object.create(null);
  for (const k of Object.keys(ctx)) {
    if (k === 'elevation' || k === 'dem') Object.defineProperty(out, k, { enumerable: true, get() {
      if (ctx[k] && !ctx.ownDem) demSources(ctx.dem).forEach((s) => used.add(s));
      if (ctx[k] && ctx.knownCoast) used.add('osm'); // høydene er rettet etter kysten i kartdataene
      return ctx[k];
    } });
    else if (k === 'ways') Object.defineProperty(out, k, { enumerable: true, get() { if (ctx[k]?.length && !ctx.ownWays) used.add('osm'); return ctx[k]; } });
    else out[k] = ctx[k];
  }
  out.usedSources = used;
  return out;
}
