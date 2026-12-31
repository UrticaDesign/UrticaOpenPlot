// sketch.js
// Hovedkontroller: p5.js i instansmodus, dynamisk parameter-UI, seed-kontroll og eksport.
// p5 brukes kun til forhåndsvisning (og PNG). SVG bygges direkte fra polylinjene.

import { setLang, getLang, LANGS, LANG_LOCALES, tr } from './core/i18n.js';
import { bindLangPicks, markLang } from './core/langPick.js';
import { drawingUsesLang } from './core/langUse.js';
import { HALO_MM, haloOf } from './core/halo.js';
import { translateDocument } from './core/i18nDom.js';
import { formatShown, fromShown, sliderScale } from './core/sliderScale.js';
import { hasLevels, levelSlider, storedLevel } from './core/gradualDetail.js';
import { GENERATORS, getGenerator, defaultParams, PLACEMENT_PARAMS } from './generators/index.js';
import { OWN_FILLS, ownFillOf, ownFillOn, ownFillLinked, linkOwnFill, ownFillFromShared, FILL_DEFAULTS } from './core/ownFill.js';
import { LAYER_FILL_DEFS, PART_DEFS, changeLayerFill, isPart, layerFillOf, layerFillValues, layerFillsUseImage, panelFillChanged, withLayerFill } from './core/layerFill.js';
import { renewFills, withOldFill } from './core/oldFill.js';
import { OLD_GAPS, withOldGaps } from './core/closeGaps.js';
import { SHARED_FILL_KEYS, knotAreaOf, knotAreaChange, moveKnotFill } from './core/knotFill.js';
import { LOOK_KEYS, advOn, advUsesImage, hasOwnShade, linkShade, lookChanges } from './core/advShade.js';
import { HAND_LABELS, HAND_STYLES, handPreset, randomHand } from './core/handDrawn.js';
import { GLOBAL_SECTIONS, KNOT_FILL_CONTROLS, HAND_FILL_DEFS, PREVIEW_ONLY_KEYS, EXPORT_SECTION, MAKER_SECTION, MARK_COLORS, defaultGlobals } from './core/settings.js';
import * as Maker from './core/makerspace.js';
import { parseVectorFile, BINARY_KINDS, detectKind } from './core/vectorImport.js';
import { exportGcode, exportHPGL, exportDXF, exportLayerSVGs } from './core/exporters.js';
import { buildZip } from './core/zip.js';
import { exportQgis } from './core/gisExport.js';
import { runPipeline, DEFAULT_LAYER_COLORS, shapeWallFor, designBounds } from './core/pipeline.js';
import { changeable } from './core/series.js';
import { FILENAME_PRESETS, exportSVG, buildFilename, DEFAULT_FILENAME_TEMPLATE } from './core/svgExporter.js';
import { fitPlacement, fitImage, fitShape } from './core/fitMargins.js';
import { PAPER_BACKGROUNDS, PAPER_TYPES, DARK_PAPERS, defaultMargin } from './core/paper.js';
import { renderPaintKey, paintKeySheet, translateMix } from './core/paintKeyBox.js';
import { HARMONY_IDS, HARMONY_LABELS, COLOR_PALETTES, harmonyColors, analyzeColors, rgbToHsl, hexToRgb } from './core/colorHelp.js';
import { oneTileGlobals, oldTiles } from './core/tiles.js';
import { oldStrokes, penAllowsReverse, PEN_TYPES, dipWells, cleaningLayers } from './core/penTypes.js';
import { normalizeSignature } from './core/signature.js';
import { randomSeed } from './core/prng.js';
import { saveFile } from './core/download.js';
import { GUIDE_FILES, documentFile, documentTitle, drawingTitle } from './core/documentTitle.js';
import { APP_VERSION, APP_BUILT } from './core/version.js';
import { splitByTime } from './core/splitPlot.js';
import { listPenSets, getPenSet, savePenSet, deletePenSet, makePenSet, parsePenSetText, penSetJson, snapToPens } from './core/penSets.js';
import { forPlotter } from './core/plotters.js';
import { threadLines, threadShapes, threadSVG } from './core/threadSvg.js';
import { PEN_WIDTH_MIN, PEN_WIDTH_MAX, readNumber, clampNumber, cleanWidth, widthOf, widestOf, numberText, penUsage } from './core/penInfo.js';
import { brushStore, paperStore } from './core/keyProfiles.js';
import { SHAPE_LABELS } from './core/shapes.js';
import { imageColors } from './core/imageColors.js';
import { PROFILE_KEYS, listProfiles, getProfile, saveProfile, deleteProfile, makeProfile, parseProfileText, profileValues, analyzeDrawing, evaluateProfile } from './core/penProfile.js';
import { listPresets, getPreset, savePreset, deletePreset, makePreset, parsePresetText, allPresetsText, parseAllPresets, freeName } from './core/presetManager.js';
import { compactPreset, expandPreset, encodeCode, decodeCode, chunkCode } from './core/shareCode.js';
import { createPhotoDialog } from './core/photoDialog.js';
import { TEXT_DEMOS, textDemo } from './core/textDemo.js';
import { cleanFix, straighten } from './core/straighten.js';
import { installColorWheel } from './core/colorWheel.js';
import { charcoalCanvas, turnCount, turnOf, shownAt } from './core/charcoalView.js';
import { parseEdits as parseThreadEdits, formatEdit as formatThreadEdit } from './generators/connectedSketch.js';
import { canvasToPng } from './core/pngDpi.js';
import { variantSlug } from './core/moduleName.js';
import { variantLabel } from './core/moduleName.js';
import { startLatin } from './core/latinNames.js';
import { moduleNamesFor, modulesInFilename } from './generators/moduleIndex.js';
import { designHash, peekVersion, registerVersion, listVersions, removeVersion, listDesigns, versionLabel } from './core/designVersions.js';
import qrcode from './vendor/qrcode.mjs';
import { FEEDBACK_EMAIL, PUBLIC_URL } from './feedback.config.js';
import { exportPDF, describeImage, dataUrlToBytes } from './core/pdfExporter.js';
import { createShadeIdeas } from './core/shadeIdeasDialog.js';
import { PlotWorkerClient } from './core/workerClient.js';
import { TRACED_FAILED } from './core/tracedData.js';
import { motifCrop, paletteOfImage } from './core/imagePalette.js';
import { IMAGE_SECTION, computePlacement, cropRect, scaledImageSettings } from './core/imageSampler.js';
import { loadImageFile, loadImageUrl, loadImageBlob, imageToPngBlob, loadDemoImage, imageFromPixels } from './core/imageLoader.js';
import { endgrainDemo } from './core/endgrainDemo.js';
import { plankDemo } from './core/plankDemo.js';
import { applyStart } from './core/starts.js';
import { currentVariant, variantLists, variantParams } from './core/variants.js';
import { treeDemo } from './core/treeDemo.js';
import { webDemo } from './core/webDemo.js';
import { leafDemo } from './core/leafDemo.js';
import { coneDemo, cutDemo } from './core/cutDemo.js';
import { artDemo } from './core/artDemo.js';
import { cultureDemo } from './core/cultureDemo.js';
import { naturalDemo } from './core/naturalDemo.js';
import { thinDemo } from './core/thinDemo.js';
import { surfaceDemo } from './core/surfaceDemo.js';
import { seedDemo } from './core/seedDemo.js';
import { parsePoints, formatPoints } from './generators/woodPhoto.js';
import { refreshRelevance, isRelevant } from './core/relevance.js';
import { hatchPicture, PICTURE_BOX } from './core/hatchPicture.js';
import { getUiLevel, setUiLevel, isAdvanced, advancedKeys } from './core/uiLevel.js';
import { STAGE_ITEMS, areaFillsOf, itemsOfLayer, removedLayersOf, removedPensOf, smallestAt, stageItemsNow, withAreaFill, withRemovedLayer } from './core/stageEdits.js';
import { FILL_LABELS, FILL_PATTERNS, insideRings } from './core/fillEngine.js';
import { cleanLineEdits, createEditCache, singleLayer } from './core/lineEdits.js';
import { createNodeTool } from './core/nodeTool.js';
import { computeStats, singleLines } from './core/optimizer.js';
import { mergesColors, oneLineOn } from './core/oneLine.js';
import { buildTimeline, eventIndexAt, partialPolyline, recentParts, ghostColor, penAt, densityGrid, inkLook, formatClock } from './core/plotSim.js';
import { checkPlot } from './core/plotCheck.js';
import { FIX_KEYS, FIX_OFF } from './core/plotFix.js';
import { THEMES, themeVars, themeColors } from './core/themes.js';
import { harmonize, isHeavyValue } from './core/harmony.js';
import { DESCRIPTIONS } from './generators/catalog.js';
import { howToUse } from './core/toolHelp.js';
import { setupMobileLayout } from './core/mobileLayout.js';
import { createAlgoPicker, algoThumb, buildAreas, buildTree, groupLabel, nodeOf, nodePath, speciesName } from './core/algoPicker.js';
import { ABOUT_DOT_ART, PREPARE_IMAGE, DOT_ART_IDS } from './generators/about.js';
import { edgeAt as celticEdgeAt } from './generators/celticKnot.js';
import { testWidths } from './generators/penTest.js';
import { allDesigns } from './core/placedDesign.js';
import { saveLastImage, loadLastImage, clearLastImage, saveCalendarDesign, loadCalendarDesign } from './core/imageStore.js';
import { ALGO_CREDITS, ENGINE_CREDITS, DATA_CREDITS, DESIGN_CREDITS, MOTIF_EXAMPLES, EXAMPLES_INTRO, creditsFor } from './generators/credits.js';
import { analyzeImage, describeBits as describeImageBits, suggestSettings, rankAlgorithms, IMAGE_NEEDS } from './core/imageAnalysis.js';
import { normalizeRings, ringsFromImage, ringsFromSvgText } from './core/customShape.js';
import { DRAWING_URL, drawingLink, isMoved, splitMoved } from './core/moved.js';
import { dropRecent, swapGone, useRecent } from './core/recentTools.js';
import { addStroke, createKeeper, keptOf, packMask, settingsOf, unpackMask, withKept } from './core/undoKeeper.js';
import { clearOwnKeys, clearRuntimeCache } from './core/localData.js';
import { activeShape, resetGlobals } from './core/resetAll.js';
import { cleanSetup, isHexColor, layerLook, safeColors, knownPlaces, movedDesign } from './core/safePreset.js';
import { prepareShare } from './core/shareInfo.js';
import { createMask, paintSegment, applyMask, recount, mmToImagePx } from './core/imageEraser.js';
import { findBackground } from './core/backgroundCut.js';
import { createToneMask, paintTone, applyTone, countTone, toneOverlayPixels } from './core/toneBrush.js';
import { followAreas, followFrames, followLineEdits, followMarks } from './core/followDesign.js';
import { paperTurn, turnSettingsOf } from './core/paperTurn.js';
import { MAP_SECTION, splitScaleMode, mapTextFor } from './core/mapContext.js';
import { mapPlaceOf, PLACE_AREAS, PLACE_LABELS } from './core/mapAreas.js';
import { parseLabels, formatLabels } from './core/mapLabels.js';
import { MAP_PRESETS, getMapPreset } from './core/mapPresets.js';
import { lonLatToPixel, haversineM, makeMapView } from './core/geoProjection.js';
import { fitObject, mainObject, objectAt } from './core/mapZoom.js';
import { designProblem } from './core/designCheck.js';
import { createDemoAudio, needsAudio } from './core/audioSampler.js';
import { loadAudioFile, startRecording } from './core/audioLoader.js';
import { createSpeech } from './core/speech.js';
import { parseSTL, parseOBJ } from './core/mesh3d.js';
import { buildParts, chosenWheel, describeParts, packParts } from './core/gearSet.js';
import { partSTL, sheetSVG, sheetsPDF } from './core/gearFiles.js';
import { SeismicError, fetchTrace, findQuakes, newestDay } from './core/seismicFetch.js';
import { packTrace, traceKey, unpackTrace } from './core/seismicTrace.js';
import { loadPresetDem, loadPresetOsm, fetchDem, fetchOsm, searchPlace, readMapFiles } from './core/mapFetcher.js';

const STORAGE_KEY = 'penplotter-generator:v1';
const LAST_IMAGE_KEY = 'penplotter-generator:lastImage';
const MARGIN_KEYS = ['marginTopMm', 'marginRightMm', 'marginBottomMm', 'marginLeftMm'];
const CROP_KEYS = ['cropLeftPct', 'cropRightPct', 'cropTopPct', 'cropBottomPct'];

// ---------------------------------------------------------------- tilstand
const state = loadState();
let result = null; // { paper, layers, stats, timing } – med linjeviskelæret brukt
let rawResult = null; // det generatoren ga, før linjeviskelæret
let stageNotice = ''; // beskjed fra kartet (se setStageNotice)
let p5inst = null;
let recomputeQueued = false;
const client = new PlotWorkerClient();
let currentImage = null; // { id, name, data, width, height, thumbnail }
let imageRemoved = false; // brukeren har fjernet bildet: demobildet hentes ikke inn av seg selv
let imageCanvas = null; // for bilde-underlaget i forhåndsvisningen
let busyTimer = null;
// Kart: lastede data (ikke lagret mellom økter, unntatt valgt område i globals)
let mapData = null; // { id, name, dem, ways, tracks }
let mapFile = null; // opplastet fil: { id, name, ways, tracks }
let liveMap = null; // hentet fra nettet: { key, dem, ways, name }
let mapLoading = null;
// Lyd (lydgeneratorene): demolyd til en fil lastes opp eller tas opp
let currentAudio = null;
let currentModel = null; // { id, name, triangles: Float32Array }
let currentVector = null; // { id, name, kind, layers, notes, gcode? } fra en annen maskin
let calendarDesign = null; // design lagt inn i kalenderen eller plakaten: { id, name, kind: 'svg' | … | 'setup' | 'sheet', layers?, preset?, more? }
let suggestion = null; // forslag ut fra bildet: { generatorId, imageId, text, undo: { params, globals } }
let recording = null;

/** Innstillingene en ny tegning starter med: papiret følger tegningen til brukeren velger retningen selv. */
function freshGlobals() {
  return { ...defaultGlobals(), autoPaper: true };
}

function loadState() {
  const base = {
    generatorId: GENERATORS[0].meta.id,
    paramsByGenerator: {},
    globals: freshGlobals(),
    stack: null, // lagstabel: [{ generatorId, params, enabled }]
    activeLayer: 0,
    locks: {}, // låste innstillinger per algoritme: { id: [nøkler] }
    userSet: {}, // innstillinger brukeren selv har endret: { id: [nøkler] }
    keepOnSwitch: false,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved) {
      base.paramsByGenerator = saved.paramsByGenerator || {};
      const at = movedDesign({ generatorId: saved.generatorId || base.generatorId, params: base.paramsByGenerator[saved.generatorId] });
      base.generatorId = at.generatorId;
      const leaves = movedDesign({ generatorId: 'leafVeins', params: base.paramsByGenerator.leafVeins });
      if (leaves.generatorId !== 'leafVeins') {
        base.paramsByGenerator[leaves.generatorId] ??= leaves.params;
        delete base.paramsByGenerator.leafVeins;
      }
      const old = saved.globals && !('drawTimes' in saved.globals);
      base.globals = { ...base.globals, ...splitScaleMode(oldTiles(oldStrokes({ ...(saved.globals || {}) }), saved.generatorId)) };
      // Lagret før lange linjer ble standard: det som sto urørt, får den nye standarden
      if (old && base.globals.penLiftMode === 'ends') base.globals.penLiftMode = 'even';
      if (old && base.globals.drawTimes === '1') base.globals.drawTimes = 'auto';
      // Lagret før papiret kunne snu seg selv: liggende ark er valgt med vilje, og blir liggende
      if (saved.globals && !('autoPaper' in saved.globals)) base.globals.autoPaper = saved.globals.orientation !== 'landscape';
      // Tegninger som er flyttet til UrticaOpenDrawing: resten av arket åpnes her, og en beskjed viser veien (core/moved.js)
      const parts = splitMoved({ generatorId: base.generatorId, params: base.paramsByGenerator[base.generatorId], globals: base.globals, stack: Array.isArray(saved.stack) ? saved.stack.map(movedDesign) : undefined });
      for (const [id, params] of Object.entries(base.paramsByGenerator)) if (isMoved({ generatorId: id, params })) delete base.paramsByGenerator[id];
      if (parts.moved) {
        base.moved = parts.moved;
        saved.stack = parts.rest?.stack;
        base.generatorId = parts.rest?.generatorId ?? GENERATORS[0].meta.id;
        if (parts.rest) base.paramsByGenerator[base.generatorId] = parts.rest.params;
      }
      base.locks = saved.locks || {};
      base.userSet = saved.userSet || {};
      base.keepOnSwitch = !!saved.keepOnSwitch;
      base.handFill = !!saved.handFill;
      base.autoCrop = saved.autoCrop;
      if (Array.isArray(saved.stack) && saved.stack.length) {
        base.stack = saved.stack.map(movedDesign).filter((e) => getGenerator(e.generatorId).meta.id === e.generatorId);
        base.activeLayer = Math.min(base.stack.length - 1, Math.max(0, saved.activeLayer | 0));
      }
    }
  } catch {
    /* ignorer ødelagt lagring */
  }
  // Hver økt starter med hvitt ark (Urtica 25. des.): sort eller farget papir og invertering
  // huskes ikke til neste gang. Papirfarge velges under «Papir & layout» (lenker og oppsett kan sette den).
  if (base.globals.paperBackground !== 'white' || base.globals.invert) {
    base.globals.paperBackground = 'white';
    base.globals.invert = false;
    base.globals.paperBeforeInvert = undefined;
  }
  // TSP-kunst styres nå av linjeavstanden (Urtica 25. des.: «for groft»). Det gamle antallet punkter
  // brukes bare når et lagret oppsett eller en delt lenke hentes fram igjen.
  for (const p of [base.paramsByGenerator.tspArt, ...(base.stack || []).filter((e) => e.generatorId === 'tspArt').map((e) => e.params)]) {
    if (!p) continue;
    delete p.pointCount;
    Object.assign(p, getGenerator('tspArt').upgradeParams(p)); // linjen ble delt i biter som standard (28. des.)
  }
  // Korssting fikk farger og avstand (Urtica 26. des.): de gamle målene brukes bare i lagrede oppsett og lenker
  for (const p of [base.paramsByGenerator.crossStitch, ...(base.stack || []).filter((e) => e.generatorId === 'crossStitch').map((e) => e.params)]) {
    if (p) {
      delete p.cellMm;
      delete p.stitchInset;
    }
  }
  // Knuten hadde sitt eget fyll en kort tid: nå er det samme fyll som «Fyll og skravering»
  {
    const knots = (base.stack || []).filter((e) => e.generatorId === 'celticKnot').map((e) => e.params);
    Object.assign(base.globals, moveKnotFill(knots, base.globals));
    moveKnotFill([base.paramsByGenerator.celticKnot], {});
  }
  // «Håndtegnet» ble standardfyllet (Urtica 28. des.). Tegningen som er i gang, og fyll brukeren har valgt, blir stående
  if (!base.handFill) {
    const inUse = new Set([base.generatorId, ...(base.stack || []).map((e) => e.generatorId)]);
    renewFills(base.paramsByGenerator, base.userSet, inUse, (id) => defaultParams(getGenerator(id)));
    if (base.globals.fillShow === 'design' && base.globals.fillPattern === 'parallel') base.globals.fillPattern = 'hand';
    base.handFill = true;
  }
  // Små glipper lukkes fra start (Urtica 29. des.). Tegningen som er i gang, og det brukeren har stilt selv, blir stående
  if (!base.closedGaps) {
    const inUse = new Set([base.generatorId, ...(base.stack || []).map((e) => e.generatorId)]);
    renewFills(base.paramsByGenerator, base.userSet, inUse, (id) => defaultParams(getGenerator(id)), OLD_GAPS);
    for (const id of inUse) if (base.paramsByGenerator[id]) base.paramsByGenerator[id] = withOldGaps(id, base.paramsByGenerator[id]);
    for (const e of base.stack || []) if (e.params) e.params = withOldGaps(e.generatorId, e.params);
    base.closedGaps = true;
  }
  for (const g of GENERATORS) {
    base.paramsByGenerator[g.meta.id] = { ...defaultParams(g), ...(base.paramsByGenerator[g.meta.id] || {}) };
  }
  knownPlacesInState(base);
  if (!base.stack || !base.stack.length) {
    base.stack = [{ generatorId: base.generatorId, params: { ...base.paramsByGenerator[base.generatorId] }, enabled: true }];
    base.activeLayer = 0;
  }
  // Det aktive laget redigeres via generatorvalget og parameterpanelet
  const act = base.stack[base.activeLayer];
  const g = getGenerator(act.generatorId);
  base.generatorId = g.meta.id;
  base.paramsByGenerator[g.meta.id] = { ...defaultParams(g), ...act.params };
  return base;
}

/** Oppsett med et sted som ikke lenger er på listen, beholder koordinatene som eget sted. */
function knownPlacesInState(s) {
  knownPlaces(s.globals, MAP_SECTION.params);
  for (const g of GENERATORS) knownPlaces(s.paramsByGenerator[g.meta.id], g.meta.params);
  for (const e of s.stack || []) knownPlaces(e.params, getGenerator(e.generatorId).meta.params);
}

let skipSave = false; // settes når brukeren har bedt om å glemme lagrede data
function saveState() {
  recordHistory();
  updateShapeChip();
  if (skipSave) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* lagring er valgfritt */
  }
}

const currentGenerator = () => getGenerator(state.generatorId);
const currentParams = () => state.paramsByGenerator[state.generatorId];

// ---------------------------------------------------------------- lagstabel
/** Skriver det som redigeres nå tilbake til det aktive laget i stabelen. */
function syncActiveLayer() {
  const e = state.stack[state.activeLayer];
  e.generatorId = state.generatorId;
  e.params = { ...currentParams() };
}

const enabledStack = () => state.stack.filter((e) => e.enabled !== false);

/** Bruker noe i stabelen (eller det aktive laget) lyd? */
function stackUsesAudio() {
  // Også når forstyrrelsen «Lyd» er valgt under Streker
  const fxAudio = [1, 2, 3].some((k) => state.globals[`fx${k}Type`] === 'audio');
  return fxAudio || needsAudio(currentGenerator().meta, currentParams()) || enabledStack().some((e) => needsAudio(getGenerator(e.generatorId).meta, e.params));
}

/** Innstillingene til seismografene som tegner en egen dato. */
function seismicParams() {
  const all = [{ generatorId: state.generatorId, params: currentParams() }, ...enabledStack()];
  return all.filter((e) => e.params && getGenerator(e.generatorId).meta.usesSeismic && e.params.source === 'date').map((e) => e.params);
}

/** Bruker noe i stabelen (eller det aktive laget) en 3D-modell? */
function stackUsesVector() {
  return currentGenerator().meta.usesVector || enabledStack().some((e) => getGenerator(e.generatorId).meta.usesVector);
}
/** Har noe i stabelen (eller det aktive laget) plass til et innlastet design (kalenderen)? */
function stackUsesDesign() {
  return wantsDesign(currentGenerator().meta, currentParams()) || enabledStack().some((e) => wantsDesign(getGenerator(e.generatorId).meta, e.params));
}
/** Noen tegninger bruker bare et innlastet design når det er valgt i innstillingene (meta.designWhen, tapetmønstrene). */
const wantsDesign = (meta, params) => !!meta.usesDesign && (!meta.designWhen || meta.designWhen(params || {}));
function stackUsesModel() {
  return currentGenerator().meta.usesModel || enabledStack().some((e) => getGenerator(e.generatorId).meta.usesModel);
}

/** Bruker noe i stabelen (eller det aktive laget) kart? */
function stackUsesMap() {
  return currentGenerator().meta.usesMap || enabledStack().some((e) => getGenerator(e.generatorId).meta.usesMap || inMapPlace(e));
}
/** Er laget lagt i et område på kartet («bare i havet»)? Virker bare når det er flere lag. */
const inMapPlace = (e) => (state.stack.length > 1 ? mapPlaceOf(e.shapeArea) : null);
function mapNeeds() {
  const gens = [currentGenerator(), ...enabledStack().map((e) => getGenerator(e.generatorId))].filter((g) => g.meta.usesMap);
  return new Set([...gens.flatMap((g) => g.meta.needs || []), ...(enabledStack().some(inMapPlace) ? ['osm'] : [])]);
}

/** Skal bygninger tegnes? De ligger i egne filer og hentes bare når de trengs. */
function mapWantsBuildings() {
  const wants = (gen, params) => (typeof gen.meta.usesBuildings === 'function' ? gen.meta.usesBuildings({ ...defaultParams(gen), ...params }) : !!gen.meta.usesBuildings);
  return wants(currentGenerator(), currentParams()) || enabledStack().some((e) => wants(getGenerator(e.generatorId), e.params) || inMapPlace(e) === 'building');
}

/** Bruker generatoren bilde med disse innstillingene? (usesImage kan være en funksjon av innstillingene) */
function needsImage(gen, params) {
  const u = gen.meta.usesImage;
  return typeof u === 'function' ? !!u(params || {}) : !!u;
}

/** Bruker noe i stabelen (eller det aktive laget) bilde? */
function stackUsesImage() {
  return needsImage(currentGenerator(), currentParams()) || enabledStack().some((e) => needsImage(getGenerator(e.generatorId), e.params)) || fillUsesImage();
}

/** Det globale fyllet og skyggen kan følge et bilde (tetthet etter mørke). */
function fillUsesImage() {
  const g = state.globals;
  return (!!g.fillShow && g.fillShow !== 'design' && g.fillDensityVariation === 'image') || layerFillsUseImage(currentParams()) || enabledStack().some((e) => layerFillsUseImage(e.params)) || advUsesImage(g);
}

function activateLayer(i) {
  syncActiveLayer();
  state.activeLayer = Math.max(0, Math.min(state.stack.length - 1, i));
  // Er et lag valgt i «Fyll og skravering», følger valget med til det nye laget
  if (fillSub !== null) fillSub = fillItems().find((it) => it.index === state.activeLayer)?.sub ?? null;
  const e = state.stack[state.activeLayer];
  const g = getGenerator(e.generatorId);
  state.generatorId = g.meta.id;
  state.paramsByGenerator[g.meta.id] = { ...defaultParams(g), ...e.params };
  document.getElementById('generator-select').value = g.meta.id;
  buildGeneratorPanel();
  updateImagePanelVisibility();
  renderStack();
  renderFillLayers();
}

/** Former et lag i stabelen kan ha for seg selv. */
const STACK_OWN_SHAPES = ['circle', 'ellipse', 'rect', 'roundedRect', 'diamond', 'polygon', 'star', 'heart', 'drop', 'flower', 'cloud', 'text'];

/** Luft rundt et lag: linjene i lagene under klippes bort nær strekene i laget. */
function haloInput(e) {
  const box = document.createElement('select');
  box.className = 'stack-halo';
  box.title = 'Luft rundt laget: linjene i lagene under klippes bort nær strekene, så for eksempel en tekst står rent';
  const now = haloOf(e.haloMm);
  for (const mm of [...new Set([...HALO_MM, now])].sort((a, b) => a - b)) {
    const o = document.createElement('option');
    o.value = mm;
    o.textContent = mm ? tr(`Luft ${mm} mm`) : 'Ingen luft';
    box.append(o);
  }
  box.value = now;
  box.addEventListener('click', (ev) => ev.stopPropagation());
  box.addEventListener('change', () => {
    e.haloMm = haloOf(box.value) || undefined;
    saveState();
    scheduleRecompute();
  });
  return box;
}

function renderStack() {
  const list = document.getElementById('stack-list');
  list.innerHTML = '';
  const multi = state.stack.length > 1;
  document.getElementById('stack').classList.toggle('multi', multi);
  if (!multi) return;
  state.stack.forEach((e, i) => {
    const li = document.createElement('li');
    li.className = i === state.activeLayer ? 'active' : '';
    const on = document.createElement('input');
    on.type = 'checkbox';
    on.checked = e.enabled !== false;
    on.title = 'Vis/skjul laget';
    on.addEventListener('click', (ev) => ev.stopPropagation());
    on.addEventListener('change', () => {
      e.enabled = on.checked;
      linkFill();
      syncShade();
      scheduleRecompute();
    });
    const name = document.createElement('span');
    name.className = 'stack-name';
    const gen = getGenerator(i === state.activeLayer ? state.generatorId : e.generatorId);
    const colorNo = gen.meta.id === 'colorLayer' ? (i === state.activeLayer ? currentParams() : e.params).colorIndex : null;
    name.textContent = `${i + 1}. ${colorNo ? tr(`Farge ${colorNo}`) + ' · ' : ''}${tr(gen.meta.name)}`;
    const mk = (txt, title, fn, disabled = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = txt;
      b.title = title;
      b.disabled = disabled;
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        fn();
      });
      return b;
    };
    const move = (d) => {
      syncActiveLayer();
      const j = i + d;
      [state.stack[i], state.stack[j]] = [state.stack[j], state.stack[i]];
      if (state.activeLayer === i) state.activeLayer = j;
      else if (state.activeLayer === j) state.activeLayer = i;
      renderStack();
      scheduleRecompute();
    };
    // Lagstabel + form: hvert lag kan tegnes inne i formen, utenfor den eller over hele området
    let area = null;
    if (state.stack.length > 1 || (state.globals.shapeType && state.globals.shapeType !== 'none')) {
      const hasShape = state.globals.shapeType && state.globals.shapeType !== 'none';
      area = document.createElement('select');
      area.className = 'stack-area';
      area.title = 'Hvor dette laget tegnes: i forhold til formen, eller i en egen form bare for dette laget';
      const opts = hasShape ? [['global', 'Som valgt i Form'], ['inside', 'Inne i formen'], ['outside', 'Utenfor formen'], ['all', 'Hele området']] : [['global', 'Hele området']];
      for (const [v, t] of opts) {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = t;
        area.append(o);
      }
      for (const [kind, label, list] of [['shape', 'Egen form for laget: inne i', STACK_OWN_SHAPES], ['shapeout', 'Egen form for laget: utenfor', ['circle', 'ellipse', 'rect', 'roundedRect']]]) {
        const grp = document.createElement('optgroup');
        grp.label = label;
        for (const t of list) {
          const o = document.createElement('option');
          o.value = `${kind}:${t}`;
          o.textContent = SHAPE_LABELS[t] || t;
          grp.append(o);
        }
        area.append(grp);
      }
      // Kartet som grunnlag: laget tegnes bare i havet, i skogen …
      const places = document.createElement('optgroup');
      places.label = 'I et område på kartet';
      for (const k of Object.keys(PLACE_AREAS)) {
        const o = document.createElement('option');
        o.value = `map:${k}`;
        o.textContent = PLACE_LABELS[k];
        places.append(o);
      }
      area.append(places);
      area.value = e.shapeArea || 'global';
      area.addEventListener('click', (ev) => ev.stopPropagation());
      area.addEventListener('change', () => {
        e.shapeArea = area.value;
        updateImagePanelVisibility();
        saveState();
        scheduleRecompute();
      });
    }
    // Hver algoritme på arket kan ha sin egen hånd (modulet «Håndtegnet uttrykk»)
    const hand = document.createElement('select');
    hand.className = 'stack-area stack-hand';
    hand.title = 'Hvilken hånd som tegner dette laget';
    for (const [v, t] of [['global', '✍ Som valgt i Velg hånd'], ...HAND_STYLES.map((k) => [k, k === 'none' ? 'Ikke håndtegnet' : HAND_LABELS[k]])]) hand.append(new Option(t, v));
    hand.value = e.hand || 'global';
    hand.addEventListener('click', (ev) => ev.stopPropagation());
    hand.addEventListener('change', () => {
      e.hand = hand.value;
      saveState();
      scheduleRecompute();
    });
    li.append(
      on,
      stackColorInput(e),
      name,
      ...(area ? [area] : []),
      hand,
      ...(i > 0 ? [haloInput(e)] : []),
      mk('▨', 'Endre fyllet i dette laget', () => {
        if (i !== state.activeLayer) activateLayer(i);
        const it = fillItems().find((q) => q.index === i);
        if (it) selectFillLayer(it);
        openFillSection();
      }, e.enabled === false),
      mk('▲', 'Flytt opp (plottes tidligere)', () => move(-1), i === 0),
      mk('▼', 'Flytt ned (plottes senere)', () => move(1), i === state.stack.length - 1),
      mk('✕', 'Fjern laget', () => {
        syncActiveLayer();
        state.stack.splice(i, 1);
        const a = state.activeLayer > i ? state.activeLayer - 1 : Math.min(state.activeLayer, state.stack.length - 1);
        state.activeLayer = -1;
        // Aktiver uten å skrive tilbake til det slettede laget
        state.activeLayer = a;
        const e2 = state.stack[a];
        const g = getGenerator(e2.generatorId);
        state.generatorId = g.meta.id;
        state.paramsByGenerator[g.meta.id] = { ...defaultParams(g), ...e2.params };
        document.getElementById('generator-select').value = g.meta.id;
        buildGeneratorPanel();
        updateImagePanelVisibility();
        renderStack();
        scheduleRecompute();
      })
    );
    li.addEventListener('click', () => {
      if (i !== state.activeLayer) activateLayer(i);
    });
    list.append(li);
  });
  paintStackColors();
}

/** Lagene i resultatet som kommer fra ett lag i lagstabelen. */
function resultLayersOf(entry, res = result) {
  const k = enabledStack().indexOf(entry);
  return k < 0 ? [] : (res?.layers || []).filter((l) => l.stackIndex === k);
}

// Sist viste farge per lag, så fargeruten er riktig også når laget er skjult
const stackColorSeen = new WeakMap();

/** Fargeruten i lagstabelen: fargen følger laget når det flyttes, og ↺ henter tilbake fargen fra algoritmen. */
function stackColorInput(entry) {
  const box = document.createElement('span');
  box.className = 'stack-color';
  const pick = document.createElement('input');
  pick.type = 'color';
  pick.title = 'Fargen på laget';
  pick.setAttribute('aria-label', 'Fargen på laget');
  pick.addEventListener('input', () => {
    entry.color = pick.value;
    // Fargen skal gjelde også om pennen er gitt en egen farge før
    const pc = penColors().slice();
    if (mergingColors()) {
      // Laget kan være samlet med andre lag: fargen avgjør hvilke, så tegningen regnes ut på nytt
      const k = enabledStack().indexOf(entry);
      for (const m of layerSources()) if (m.stackIndex === k && pc[m.layerIndex]) pc[m.layerIndex] = '';
      state.globals.penColors = pc;
      saveState();
      scheduleRecompute();
      return;
    }
    for (const l of resultLayersOf(entry)) if (pc[l.layerIndex]) pc[l.layerIndex] = '';
    state.globals.penColors = pc;
    for (const res of new Set([rawResult, result])) for (const l of resultLayersOf(entry, res)) l.color = l.autoColor = pick.value;
    applyPenColors();
    saveState();
    updateLegend();
    paintStackColors();
    p5inst?.redraw();
  });
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = '↺';
  reset.title = 'Tilbake til fargen fra algoritmen eller bildet';
  reset.addEventListener('click', () => {
    delete entry.color;
    renderStack();
    scheduleRecompute();
  });
  box.addEventListener('click', (ev) => ev.stopPropagation());
  box.append(pick, reset);
  return box;
}

function paintStackColors() {
  document.querySelectorAll('#stack-list .stack-color').forEach((box, i) => {
    const e = state.stack[i];
    if (!e) return;
    // Ensfarget design: lagene har fortsatt sine egne farger, men de brukes ikke nå
    if (state.globals.singleColor) {
      box.firstChild.disabled = true;
      if (e.color) box.firstChild.value = e.color;
      return;
    }
    const k = enabledStack().indexOf(e);
    const own = resultLayersOf(e);
    const layers = own.length || k < 0 ? own : (result?.layers || []).filter((l) => l.mergedFrom?.some((m) => m.stackIndex === k));
    const color = (layers.find((l) => l.polylines.length) || layers[0])?.color || e.color || stackColorSeen.get(e);
    if (color) stackColorSeen.set(e, color);
    box.firstChild.disabled = !color;
    if (/^#[0-9a-f]{6}$/i.test(color || '')) box.firstChild.value = color;
    box.lastChild.hidden = !e.color;
  });
}

// ---------------------------------------------------------------- bilde i flere lag
/**
 * Bygger bildet som en lagstabel: løse fargelag, lysest først, og en presis strektegning øverst.
 * Mørke lag får litt større avstand, så streken over fortsatt er lett å lese.
 */
async function buildImageLayers() {
  if (!currentImage) await ensureImage();
  if (!currentImage) return;
  if (document.getElementById('recipe-crop').checked) cropToMotif(true);
  // En tegning har én farge, blekket: da fylles de svarte partiene, og streklaget tegner strekene
  const drawing = analyzeImage(effectiveImage(), state.globals).drawing;
  const kind = drawing.dense ? null : drawing.type;
  const inked = !!kind && kind !== 'painted';
  const colors = paletteOfImage(effectiveImage(), inked ? 1 : Number(document.getElementById('recipe-colors').value));
  const colorGen = getGenerator('colorLayer');
  const lines = getGenerator('preciseLines');
  const angles = [-52, -40, -60, -46];
  state.stack = colors.map((c, i) => ({
    generatorId: 'colorLayer',
    params: { ...defaultParams(colorGen), colorCount: colors.length, colorIndex: i + 1, angleDeg: angles[i % angles.length], ...(c.lab[0] < 25 ? { spacingMm: 1.6, shade: 0.2 } : {}), ...(inked ? { spacingMm: 0.5, looseness: 0.15, spillMm: 0, shade: 0, highlights: 0, minPatchMm2: 1, thinStrokes: 'off' } : {}) },
    enabled: true,
  }));
  state.stack.push({ generatorId: 'preciseLines', params: defaultParams(lines), enabled: true });
  state.activeLayer = state.stack.length - 1;
  state.generatorId = 'preciseLines';
  state.paramsByGenerator.preciseLines = defaultParams(lines);
  // Fargene og lagene skal være de som bygges her
  state.globals.penColors = [];
  state.globals.penWidths = [];
  clearStageEdits();
  forgetCheckFixes();
  setGlobal('layerDistribution', 'generator');
  document.getElementById('generator-select').value = state.generatorId;
  buildGeneratorPanel();
  updateImagePanelVisibility();
  renderStack();
  applyAutoOrientation();
  scheduleRecompute();
  document.getElementById('stack').scrollIntoView({ block: 'nearest' });
}

/** Beskjærer til motivet. Beskjæring brukeren har valgt selv, røres ikke. */
function cropToMotif(force = false) {
  const now = CROP_KEYS.map((k) => state.globals[k] || 0).join();
  const own = now !== '0,0,0,0' && now !== state.autoCrop;
  if (own || (!force && now !== state.autoCrop)) return;
  const crop = motifCrop(effectiveImage()) || {};
  setGlobal('linkCrop', false);
  for (const k of CROP_KEYS) setGlobal(k, crop[k] || 0);
  state.autoCrop = CROP_KEYS.map((k) => state.globals[k]).join();
}

function bindStackControls() {
  document.getElementById('btn-stack-add').addEventListener('click', () => {
    syncActiveLayer();
    // Nytt lag starter som en kopi av det aktive, klart til å endres
    const cur = state.stack[state.activeLayer];
    state.stack.splice(state.activeLayer + 1, 0, { generatorId: cur.generatorId, params: { ...cur.params }, enabled: true });
    activateLayer(state.activeLayer + 1);
    document.getElementById('gen-section').open = true;
    scheduleRecompute();
  });
  document.getElementById('btn-image-layers').addEventListener('click', () => buildImageLayers());
  renderStack();
}

// ---------------------------------------------------------------- beregning
function scheduleRecompute() {
  if (recomputeQueued) return;
  recomputeQueued = true;
  requestAnimationFrame(() => {
    recomputeQueued = false;
    recompute();
  });
}

/** «Snu papiret etter tegningen»: ligger arket feil vei, regnes tegningen ut på nytt med arket snudd. */
async function turnPaper(request, first) {
  if (!request.globals.autoPaper || stackUsesImage()) return first; // bilder har sitt eget valg (autoOrientation)
  const orientation = paperTurn(first, request.globals);
  if (!orientation) return first;
  const globals = { ...request.globals, orientation };
  const turned = await client.run({ ...request, globals }, (v) => setBusy(true, v));
  if (paperTurn(turned, globals)) return first; // tegningen retter seg etter arket og passer like dårlig begge veier
  const before = snapState();
  const sameTemplate = templateBack?.after === templateSignature();
  setGlobal('orientation', orientation);
  lastRequest = { ...request, globals };
  if (sameTemplate) templateBack.after = templateSignature(); // malen er fortsatt urørt av brukeren
  if (history.last === before) history.last = snapState(); // ikke et eget steg å angre
  flashStage(orientation === 'landscape' ? 'Papiret er snudd til liggende, så tegningen får bedre plass.' : 'Papiret er snudd til stående, så tegningen får bedre plass.');
  return turned;
}

/** Et nytt motiv starter på stående ark, så et bredt motiv før det ikke bestemmer retningen. */
function restPaper() {
  if (state.globals.paperTurnWait) {
    setGlobal('autoPaper', true);
    state.globals.paperTurnWait = false;
  }
  if (state.globals.autoPaper && !stackUsesImage() && !state.globals.eraseMarks?.length && !state.globals.lineEdits?.length && !state.globals.areaFills?.length) setGlobal('orientation', 'portrait');
}

let lastRequest = null; // det siste oppdraget til workeren, som forslagene til skygge bygger på
async function recompute() {
  syncActiveLayer();
  const needsImage = stackUsesImage();
  if (needsImage && !currentImage) await ensureImage();
  await matchDemoImage();
  const needsMap = stackUsesMap();
  if (needsMap) await ensureMapData();
  const withAudio = stackUsesAudio();
  if (withAudio && !currentAudio) {
    setAudio(createDemoAudio());
    settleHistory('audio');
  }
  const multi = state.stack.length > 1;
  const request = lastRequest = {
    generatorId: state.generatorId,
    params: { ...currentParams() },
    // Flere lag oppå hverandre: alle synlige lag beregnes, hvert med sine egne innstillinger
    stack: multi
      ? enabledStack().map((e) => {
          const g = getGenerator(e.generatorId);
          return { generatorId: g.meta.id, params: { ...defaultParams(g), ...e.params }, label: g.meta.name, shapeArea: e.shapeArea || 'global', color: e.color, hand: e.hand, haloMm: haloOf(e.haloMm) };
        })
      : null,
    globals: { ...state.globals, uiLang: getLang(), ...(pickAreas ? { pickAreas } : {}) },
    image: needsImage && currentImage ? effectiveImage() : null,
    mapData: needsMap ? mapData : null,
    audioData: withAudio ? currentAudio : null,
    seismicData: seismicInput(),
    modelData: stackUsesModel() ? currentModel : null,
    vectorData: stackUsesVector() ? currentVector : null,
    designData: stackUsesDesign() ? calendarDesign : null,
    fontData: currentFontData(),
  };
  // Vis fremdrift bare hvis beregningen tar litt tid
  clearTimeout(busyTimer);
  busyTimer = setTimeout(() => setBusy(true, 0), 150);
  tracedFailed = false;
  try {
    rawResult = await turnPaper(request, await client.run(request, (v) => setBusy(true, v)));
    if (rerollIfUgly(request)) return;
    if (followDesign()) return scheduleRecompute();
    sheetQr = state.globals.qrOnSheet ? await buildSheetQr() : null;
    const waited = result?.waitingEdits || 0;
    deriveResult();
    nodeTool?.reset();
    if (result.waitingEdits > waited) flashStage(`${result.waitingEdits} av ${state.globals.lineEdits.length} endringer av noder passer ikke med disse innstillingene. De er tatt vare på og kommer tilbake når linjene er der igjen.`);
  } catch (err) {
    if (err && err.cancelled) return; // erstattet av en nyere jobb eller avbrutt
    console.error('[penplotter] Feil i generator:', err);
    result = rawResult = null;
    tracedFailed = String(err?.message).includes(TRACED_FAILED);
  }
  clearTimeout(busyTimer);
  setBusy(false);
  applyPenColors();
  paintStackColors();
  updateStats();
  scheduleProfileCheck();
  schedulePlotCheck();
  updateLegend();
  followOwnFill();
  refreshStageSel();
  renderFillLayers();
  updateFilenamePreview();
  if (needsMap) updateMapStatus();
  else renderStageNotice();
  if (document.getElementById('stage-tools')) updateStageToolsVisibility();
  saveState();
  if (p5inst) p5inst.redraw();
}

// Strekene til et motiv (core/tracedData.js) lot seg ikke hente: de hentes på nytt når nettet er tilbake
let tracedFailed = false;
window.addEventListener('online', () => { if (tracedFailed) scheduleRecompute(); });

let busyStart = 0;
let busyTick = null;
function setBusy(on, value = 0) {
  const el = document.getElementById('busy');
  if (on && el.hidden) {
    busyStart = performance.now();
    clearInterval(busyTick);
    busyTick = setInterval(() => {
      const s = (performance.now() - busyStart) / 1000;
      document.getElementById('busy-time').textContent = `${s.toFixed(0)} s`;
      document.getElementById('busy-warn').hidden = s < 4;
    }, 250);
  }
  if (!on) {
    clearInterval(busyTick);
    document.getElementById('busy-warn').hidden = true;
    document.getElementById('busy-time').textContent = '';
  }
  el.hidden = !on;
  if (on) {
    // Algoritmer som ikke melder fremdrift får en løpende stripe
    const known = value > 0;
    el.classList.toggle('indeterminate', !known);
    document.getElementById('busy-bar').style.width = known ? `${Math.round(value * 100)}%` : '35%';
    document.getElementById('busy-pct').textContent = known ? `${Math.round(value * 100)} %` : '…';
  }
}

function cancelCompute() {
  client.cancel();
  clearTimeout(busyTimer);
  setBusy(false);
  document.getElementById('stat-ms').textContent = 'avbrutt';
  saveState(); // innstillingene som vises, er de som huskes, selv om tegningen ikke ble ferdig
}

// ---------------------------------------------------------------- bilde
/** Velg stående/liggende etter bildets (beskårne) format. */
function applyAutoOrientation() {
  if (!currentImage || !state.globals.autoOrientation || !stackUsesImage()) return;
  const c = cropRect(currentImage.width, currentImage.height, state.globals);
  const want = c.w > c.h * 1.02 ? 'landscape' : 'portrait';
  if (state.globals.orientation !== want) setGlobal('orientation', want);
}

function setImage(img, orient = true) {
  currentImage = img;
  imageRemoved = false;
  suggestion = null;
  showImage(img);
  if (state.autoCrop) cropToMotif(); // beskjæringen fra forrige bilde gjelder ikke det nye
  if (orient) applyAutoOrientation();
}

/** Legger bildet på arket og i panelet, med viskelær og pensel blanke. Innstillingene røres ikke. */
function showImage(img) {
  imageCanvas = document.createElement('canvas');
  imageCanvas.width = img.width;
  imageCanvas.height = img.height;
  imageCanvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  resetEraser();
  resetTone();
  const thumb = document.getElementById('image-thumb');
  thumb.src = img.thumbnail;
  document.getElementById('image-name').textContent =
    img.name === 'demo' ? 'Demobilde: ammonitt (last opp ditt eget)' : `${img.name} · ${img.width}×${img.height}`;
  updatePhotoFix();
  updateImageButtons();
}

function updateImageButtons() {
  document.getElementById('btn-image-remove').hidden = !currentImage;
  // Uten bilde er det ingenting å rette opp
  document.getElementById('btn-photofix').disabled = imageRemoved;
}

/** «Fjern bildet»: bort fra arket, panelet og lageret på enheten. Arket er tomt til et nytt bilde velges. */
function removeImage() {
  currentImage = null;
  imageRemoved = true;
  photoFix = null;
  suggestion = null;
  woodDemoAuto = false;
  clearWoodPoints();
  // Beskjæring, viskelær og maling gjaldt bildet som er borte
  for (const k of CROP_KEYS) if (state.globals[k]) setGlobal(k, 0);
  showNoImage();
  forgetLastImage();
  buildGeneratorPanel();
  clearStageFlash();
  updateHistoryButtons();
  scheduleRecompute();
}

function showNoImage() {
  imageCanvas = null;
  cut.added = null;
  eraser.mask = eraser.canvas = eraser.cache = eraser.paperCache = eraser.last = null;
  eraser.version++;
  tone.mask = tone.cache = tone.last = null;
  tone.version++;
  updateEraserButtons();
  updateToneButtons();
  setTool('view');
  document.getElementById('image-input').value = ''; // så det samme bildet kan velges igjen
  document.getElementById('image-thumb').removeAttribute('src');
  document.getElementById('image-name').textContent = 'Ingen bilde';
  updatePhotoFix();
  updateImageButtons();
}

// --- «Rett opp bildet»: det rettede bildet erstatter bildet i programmet, og originalen beholdes ved siden av
let photoFix = null; // { id: bildet den gjelder, original: bilde eller null, png: originalen som bytes, fix }
let photoDialog = null;
const photoFixNow = () => (photoFix && currentImage && photoFix.id === currentImage.id ? photoFix : null);
function updatePhotoFix() {
  document.getElementById('photofix-status').hidden = !photoFixNow();
}
async function originalImage() {
  const now = photoFixNow();
  if (now && !now.original) now.original = await loadImageBlob(new Blob([now.png], { type: 'image/png' }), currentImage.name).catch(() => null);
  return now?.original || currentImage;
}
function usePhoto(img, fix, original) {
  woodDemoAuto = false;
  clearWoodPoints();
  // Beskjæringen gjaldt det gamle bildet
  if (!state.autoCrop) for (const k of CROP_KEYS) if (state.globals[k]) setGlobal(k, 0);
  photoFix = fix ? { id: img.id, original, fix } : null;
  setImage(img);
  if (img.name === 'demo' && !fix) forgetLastImage();
  else rememberImage(img);
  updateHistoryButtons();
  scheduleRecompute();
}
function setupPhotoDialog() {
  photoDialog = createPhotoDialog({
    control: buildControl,
    isEasy: beginner,
    apply: (fix, source, cleaned) => {
      const made = straighten(cleaned, fix);
      if (made) usePhoto(imageFromPixels(made, source.name), fix, source);
    },
  });
  const openPhoto = async (mode) => {
    if (!currentImage) await ensureImage();
    const original = await originalImage();
    photoDialog.open(original, photoFixNow()?.original ? cleanFix(photoFixNow().fix, original.width, original.height) : null, mode);
  };
  document.getElementById('btn-photofix').addEventListener('click', () => openPhoto('quad'));
  document.getElementById('btn-photoclean').addEventListener('click', () => openPhoto('flat'));
  document.getElementById('btn-photofix-original').addEventListener('click', async () => {
    const now = photoFixNow();
    const original = await originalImage();
    if (now && original !== currentImage) usePhoto(original, null, null);
  });
}

/** Sist brukte bilde huskes (også etter omlasting); ellers brukes demobildet. */
let ensuringImage = null;
// Når bildet hentes fram igjen (omlasting, lenke eller oppsett), beholdes arkretningen som er lagret. Den følger bare
// bildet når brukeren selv har byttet til en bildealgoritme.
let orientOnEnsure = false;
function ensureImage() {
  if (currentImage || imageRemoved) return Promise.resolve();
  if (!ensuringImage) {
    ensuringImage = (async () => {
      let img = null;
      let saved = null;
      try {
        saved = (await loadLastImage()) || JSON.parse(localStorage.getItem(LAST_IMAGE_KEY) || 'null');
        const name = saved?.name || 'bilde';
        if (saved?.png) img = await loadImageBlob(new Blob([saved.png], { type: 'image/png' }), name).catch(() => null);
        if (!img && saved?.dataUrl) img = await loadImageUrl(saved.dataUrl, name);
      } catch {
        img = null;
      }
      if (img && saved?.original && saved.fix) photoFix = { id: img.id, original: null, png: saved.original, fix: saved.fix };
      if (!currentImage) setImage(img || (await loadDemoImage()), orientOnEnsure);
      settleHistory('image', 'eraser', 'tone');
      orientOnEnsure = false;
      ensuringImage = null;
    })();
  }
  return ensuringImage;
}

async function rememberImage(img) {
  const entry = { name: img.name, dataUrl: img.thumbnail };
  // Tapsfri kopi av pikslene, så tegningen blir helt lik etter omlasting (JPEG-kopien alene ga små avvik)
  // Lagres som bytes, ikke Blob: WebKit (Safari) nekter å lagre Blob i privat vindu
  const png = await imageToPngBlob(img).then((b) => b && b.arrayBuffer()).catch(() => null);
  const fixed = photoFixNow()?.id === img.id ? photoFix : null;
  const original = fixed && (fixed.png || (await imageToPngBlob(fixed.original).then((b) => b && b.arrayBuffer()).catch(() => null)));
  if (currentImage !== img) return; // byttet eller glemt i mellomtiden
  // IndexedDB rommer store bilder; localStorage er reserve (og fjernes når IndexedDB virker, så plassen frigjøres)
  (png ? saveLastImage({ ...entry, png, ...(original && { original, fix: fixed.fix }) }).then((ok) => ok || saveLastImage(entry)) : saveLastImage(entry)).then((ok) => {
    try {
      if (ok) localStorage.removeItem(LAST_IMAGE_KEY);
      else localStorage.setItem(LAST_IMAGE_KEY, JSON.stringify(entry));
    } catch {
      /* for stort for lagringen: da huskes det ikke */
    }
  });
}

function forgetLastImage() {
  clearLastImage();
  try {
    localStorage.removeItem(LAST_IMAGE_KEY);
  } catch {
    /* ignorer */
  }
}

// Årringer lest fra foto trenger et bilde av treverk. Er det bare demobildet (ammonitten) som ligger inne, byttes det
// til et testbilde programmet har regnet ut, og tilbake igjen når en annen algoritme velges.
// Arket snus etter bildet bare når brukeren bytter algoritme, ikke når siden lastes på nytt (da finnes ikke noe resultat ennå).
const PHOTO_READERS = ['wood', 'treeCrown', 'spiderWeb', 'leafVeins', 'ferns', 'seedHeads', 'bulbCut', 'cones', 'cracks', 'cobbles', 'stone', 'water', 'beetleTracks', 'lichen', 'shells', 'feathers', 'skeletons', 'seaUrchins', 'rockArt', 'coins', 'woodCarving', 'marbling', 'graining', 'paintedMarble', 'inkBlot', 'bark', 'succulents', 'gills', 'textImage', 'crazing', 'pastePaper', 'shibori', 'statues', 'paintings', 'latticework']; // leser et foto av naturen eller en gjenstand, og viser hva som ble funnet
const WOOD_TESTS = [
  { cut: 'end', name: 'Testbilde av furu', make: () => endgrainDemo('pine') },
  { cut: 'end', name: 'Testbilde av bjørk', make: () => endgrainDemo('birch') },
  { cut: 'end', name: 'Testbilde med sprekker', make: () => endgrainDemo('cracked') },
  { cut: 'plank', name: 'Testbilde av planke med kvister', make: () => plankDemo('cathedral') },
  { cut: 'plank', name: 'Testbilde med stående årringer', make: () => plankDemo('quarter') },
  { cut: 'plank', name: 'Testbilde av lys planke', make: () => plankDemo('faint') },
  { cut: 'tree', name: 'Testbilde av tre uten blader', make: () => treeDemo('winter') },
  { cut: 'tree', name: 'Testbilde av tre med blader', make: () => treeDemo('summer') },
  { cut: 'tree', name: 'Testbilde av tre i disig vær', make: () => treeDemo('hazy') },
  { cut: 'web', name: 'Testbilde av nett med dugg', make: () => webDemo('dew') },
  { cut: 'web', name: 'Testbilde av nett med åpen sektor', make: () => webDemo('sector') },
  { cut: 'web', name: 'Testbilde av svakt nett', make: () => webDemo('faint') },
  { cut: 'leaf', name: 'Testbilde av grønt blad', make: () => leafDemo('green') },
  { cut: 'leaf', name: 'Testbilde av høstblad', make: () => leafDemo('autumn') },
  { cut: 'leaf', name: 'Testbilde av blad på nært hold', make: () => leafDemo('close') },
  { cut: 'fern', name: 'Testbilde av bregne', make: () => leafDemo('fern') },
  { cut: 'seeds', name: 'Testbilde av hundekjeks', make: () => seedDemo('umbel') },
  { cut: 'seeds', name: 'Testbilde av valmuekapsler', make: () => seedDemo('poppy') },
  { cut: 'seeds', name: 'Testbilde av tistel og havre i dis', make: () => seedDemo('mist') },
  { cut: 'cut', name: 'Testbilde av rødkål', make: () => cutDemo('cabbage') },
  { cut: 'cut', name: 'Testbilde av løk', make: () => cutDemo('onion') },
  { cut: 'cone', name: 'Testbilde av furukongle', make: () => coneDemo('pine') },
  { cut: 'cone', name: 'Testbilde av kongle sett rett på stilken', make: () => coneDemo('below') },
  { cut: 'cracks', name: 'Testbilde av tørr leire', make: () => surfaceDemo('mud') },
  { cut: 'cracks', name: 'Testbilde av sprekker i is', make: () => surfaceDemo('ice') },
  { cut: 'glaze', name: 'Testbilde av krakelert glasur', make: () => surfaceDemo('glaze') },
  { cut: 'glaze', name: 'Testbilde av batikk med sprekker', make: () => surfaceDemo('wax') },
  { cut: 'paste', name: 'Testbilde av klisterpapir med bølger', make: () => naturalDemo('combedPaste') },
  { cut: 'paste', name: 'Testbilde av klisterpapir med flettverk', make: () => naturalDemo('basketPaste') },
  { cut: 'dyed', name: 'Testbilde av stoff brettet i trekanter', make: () => naturalDemo('foldedCloth') },
  { cut: 'dyed', name: 'Testbilde av stoff surret rundt en stang', make: () => naturalDemo('poleCloth') },
  { cut: 'cobbles', name: 'Testbilde av brostein i buer', make: () => surfaceDemo('arches') },
  { cut: 'cobbles', name: 'Testbilde av kuppelstein', make: () => surfaceDemo('boulders') },
  { cut: 'stone', name: 'Testbilde av gneis', make: () => naturalDemo('gneiss') },
  { cut: 'stone', name: 'Testbilde av marmor', make: () => naturalDemo('marble') },
  { cut: 'stone', name: 'Testbilde av rullestein', make: () => naturalDemo('pebbles') },
  { cut: 'stone', name: 'Testbilde av tynnslip', make: () => thinDemo('gabbro') },
  { cut: 'water', name: 'Testbilde av ringer i vann', make: () => naturalDemo('drops') },
  { cut: 'water', name: 'Testbilde av trær som speiler seg', make: () => naturalDemo('posts') },
  { cut: 'beetle', name: 'Testbilde av spor etter granbarkbille', make: () => naturalDemo('tracks') },
  { cut: 'beetle', name: 'Testbilde av spor som en stjerne', make: () => naturalDemo('starTracks') },
  { cut: 'lichen', name: 'Testbilde av kartlav', make: () => naturalDemo('mapLichen') },
  { cut: 'lichen', name: 'Testbilde av bladlav', make: () => naturalDemo('leafLichen') },
  { cut: 'shell', name: 'Testbilde av kamskjell', make: () => naturalDemo('scallop') },
  { cut: 'shell', name: 'Testbilde av sneglehus', make: () => naturalDemo('snail') },
  { cut: 'feather', name: 'Testbilde av uglefjær', make: () => naturalDemo('owlFeather') },
  { cut: 'feather', name: 'Testbilde av påfuglfjær', make: () => naturalDemo('peacockFeather') },
  { cut: 'bones', name: 'Testbilde av dinosaurskalle', make: () => naturalDemo('dinoSkull') },
  { cut: 'bones', name: 'Testbilde av froskeskjelett', make: () => naturalDemo('frogBones') },
  { cut: 'urchin', name: 'Testbilde av skallet til et sjøpiggsvin', make: () => naturalDemo('urchinTest') },
  { cut: 'urchin', name: 'Testbilde av en sanddollar', make: () => naturalDemo('sandDollar') },
  { cut: 'bark', name: 'Testbilde av eikebark', make: () => naturalDemo('oakBark') },
  { cut: 'bark', name: 'Testbilde av furubark', make: () => naturalDemo('pineBark') },
  { cut: 'succulent', name: 'Testbilde av en rosett', make: () => naturalDemo('rosette') },
  { cut: 'succulent', name: 'Testbilde av fikenkaktus', make: () => naturalDemo('pearCactus') },
  { cut: 'gills', name: 'Testbilde av skiver under en hatt', make: () => naturalDemo('capGills') },
  { cut: 'gills', name: 'Testbilde av kantarell', make: () => naturalDemo('capRibs') },
  { cut: 'marbled', name: 'Testbilde av kammet marmorpapir', make: () => naturalDemo('marbledPaper') },
  { cut: 'marbled', name: 'Testbilde av steinmarmorert papir', make: () => naturalDemo('turkishPaper') },
  { cut: 'grained', name: 'Testbilde av en flate ådret som furu', make: () => naturalDemo('paintedPine') },
  { cut: 'grained', name: 'Testbilde av en flate ådret som eik', make: () => naturalDemo('paintedOak') },
  { cut: 'marbleVeins', name: 'Testbilde av hvit marmor med grå årer', make: () => naturalDemo('whiteMarble') },
  { cut: 'marbleVeins', name: 'Testbilde av svart marmor med gule årer', make: () => naturalDemo('darkMarble') },
  ...Object.entries(TEXT_DEMOS).map(([kind, name]) => ({ cut: 'text', name, make: () => textDemo(kind) })),
  { cut: 'blot', name: 'Testbilde av en skarp klatt, som fra Krita eller Procreate', make: () => naturalDemo('screenBlot') },
  { cut: 'blot', name: 'Testbilde av tusj som renner på papir', make: () => naturalDemo('paperBlot') },
  { cut: 'blot', name: 'Testbilde av en klatt fotografert i skrått lys', make: () => naturalDemo('photoBlot') },
  { cut: 'carving', name: 'Testbilde av en ristning i skrått lys', make: () => cultureDemo('carvedShip'), photoIs: 'side' },
  { cut: 'carving', name: 'Testbilde av malte figurer', make: () => cultureDemo('paintedElk'), photoIs: 'paint' },
  { cut: 'coin', name: 'Testbilde av en mynt', make: () => cultureDemo('shipCoin') },
  { cut: 'woodcut', name: 'Testbilde av en utskjæring', make: () => cultureDemo('carvedVine') },
  { cut: 'statue', name: 'Testbilde av et hode i marmor', make: () => artDemo('stoneHead') },
  { cut: 'painting', name: 'Testbilde av et malt stilleben', make: () => artDemo('paintedStill') },
  { cut: 'lattice', name: 'Testbilde av et vindu i blyglass', make: () => artDemo('leadedWindow') },
];
/** Leser algoritmen mønsteret i fotoet? (Et eget motiv i marmoreringen er et vanlig bilde.) */
const readsPhoto = (g, params) => PHOTO_READERS.includes(g.meta.id) && needsImage(g, params) && params.source !== 'motif';
/** Hva bildet skal vise i algoritmene med egne testbilder: endeved, planke, tre, edderkoppnett, blad, bregne, vinterstander, snitt, kongle, sprekker, brostein, stein, vann, barkbillespor, lav, skjell, fjær, skjelett, ristning, mynt eller utskjæring. */
const PHOTO_KINDS = { treeCrown: 'tree', spiderWeb: 'web', leafVeins: 'leaf', ferns: 'fern', seedHeads: 'seeds', bulbCut: 'cut', cones: 'cone', cracks: 'cracks', cobbles: 'cobbles', stone: 'stone', water: 'water', beetleTracks: 'beetle', lichen: 'lichen', shells: 'shell', feathers: 'feather', skeletons: 'bones', seaUrchins: 'urchin', rockArt: 'carving', coins: 'coin', woodCarving: 'woodcut', statues: 'statue', paintings: 'painting', latticework: 'lattice', marbling: 'marbled', graining: 'grained', paintedMarble: 'marbleVeins', inkBlot: 'blot', bark: 'bark', succulents: 'succulent', gills: 'gills', textImage: 'text', crazing: 'glaze', pastePaper: 'paste', shibori: 'dyed' };
// Leses på samme måte som lav, kongler og skjell, men har egne testbilder
const OWN_TESTS = { ferns: 'fern', bark: 'bark', succulents: 'succulent', gills: 'gills', crazing: 'glaze', pastePaper: 'paste', shibori: 'dyed' };
const photoKind = (id, params) => (PHOTO_KINDS[id] ? PHOTO_KINDS[id] : params?.photoCut === 'plank' ? 'plank' : 'end');
let woodDemoAuto = false;
async function matchDemoImage() {
  if (!currentImage) return;
  const woods = [{ generatorId: state.generatorId, params: currentParams() }, ...enabledStack()].filter((e) => readsPhoto(getGenerator(e.generatorId), e.params));
  if (woods.length) {
    // Et testbilde av endeved byttes når planke velges, og omvendt. Egne bilder røres ikke.
    const cut = photoKind(woods[0].generatorId, woods[0].params);
    const test = WOOD_TESTS.find((t) => t.name === currentImage.name);
    if (currentImage.name !== 'demo' && (!test || test.cut === cut)) return;
    const next = WOOD_TESTS.find((t) => t.cut === cut);
    const auto = woodDemoAuto || currentImage.name === 'demo';
    const img = imageFromPixels(next.make(), next.name);
    if (!auto) rememberImage(img);
    setImage(img, !!rawResult);
    woodDemoAuto = auto;
    settleHistory('image', 'eraser', 'tone');
  } else if (woodDemoAuto) {
    woodDemoAuto = false;
    if (stackUsesImage()) setImage(await loadDemoImage(), !!rawResult);
    else currentImage = null;
    settleHistory('image', 'eraser', 'tone');
  }
}

async function handleImageFile(file) {
  if (!file) return;
  try {
    const img = await loadImageFile(file);
    woodDemoAuto = false;
    clearWoodPoints();
    setImage(img);
    rememberImage(img);
    updateHistoryButtons();
    if (!autoSuggestForImage()) scheduleRecompute();
  } catch (err) {
    document.getElementById('image-name').textContent = err.message;
  }
  algoPicker?.refresh();
}

/** Bildet i verktøymenyen: de verktøyene som passer bildet best, med en kort grunn. Demobildet teller ikke. */
let pickerImage = null;
function imageForPicker() {
  if (!currentImage || currentImage.name === 'demo') return null;
  if (pickerImage?.id !== currentImage.id) {
    const ranked = rankAlgorithms(analyzeImage(currentImage, {})).filter((r) => GENERATORS.some((g) => g.meta.id === r.id)).slice(0, 8);
    pickerImage = { id: currentImage.id, thumb: currentImage.thumbnail, ranked };
  }
  return pickerImage;
}

function buildImagePanel() {
  const root = document.getElementById('image-params');
  root.innerHTML = '';
  for (const def of IMAGE_SECTION.params) {
    const ctrl = buildControl(def, () => state.globals[def.key], (v) => onGlobalChange(def.key, v));
    globalControls.set(def.key, ctrl);
    root.append(ctrl);
  }
  const input = document.getElementById('image-input');
  input.addEventListener('change', () => handleImageFile(input.files[0]));
  document.getElementById('btn-image-remove').addEventListener('click', removeImage);
  document.getElementById('btn-demo-image').addEventListener('click', () => {
    loadDemoImage().then((img) => {
      woodDemoAuto = false;
      clearWoodPoints();
      setImage(img);
      forgetLastImage();
      updateHistoryButtons();
      scheduleRecompute();
    });
  });
  const drop = document.getElementById('image-drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    handleImageFile(e.dataTransfer.files[0]);
  });
  // Dra et bilde rett inn på arket også
  const stage = document.getElementById('stage');
  stage.addEventListener('dragover', (e) => e.preventDefault());
  stage.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (stackUsesAudio() && f && /^audio\//.test(f.type)) handleAudioFile(f);
    else if (stackUsesMap() && f && (!/^image\//.test(f.type) || /\.tiff?$/i.test(f.name))) handleMapFiles([...e.dataTransfer.files]);
    else if (stackUsesDesign() && f && /\.(json|svg)$/i.test(f.name)) handleDesignFile(f);
    else if (stackUsesModel() && f && /\.(stl|obj)$/i.test(f.name)) handleModelFile(f);
    else if (stackUsesImage()) handleImageFile(f);
  });
}

function updateImagePanelVisibility() {
  document.getElementById('image-section').hidden = !stackUsesImage();
  document.getElementById('audio-section').hidden = !stackUsesAudio();
  document.getElementById('seismic-section').hidden = !currentGenerator().meta.usesSeismic;
  if (currentGenerator().meta.usesSeismic) refreshSeismicPanel();
  refreshGearPanel();
  document.getElementById('model-section').hidden = !stackUsesModel();
  document.getElementById('vector-section').hidden = !stackUsesVector();
  document.getElementById('design-section').hidden = !stackUsesDesign();
  document.getElementById('btn-make-poster').hidden = designForPoster();
  showDesignFile();
  document.getElementById('font-section').hidden = !stackUsesFont();
  const usesMap = stackUsesMap();
  document.getElementById('map-section').hidden = !usesMap;
  if (usesMap) {
    updateMapStatus();
    updateMapFileButton();
  }
  else setStageNotice('');
  if (document.getElementById('stage-tools')) updateStageToolsVisibility();
}

// ---------------------------------------------------------------- lyd
function setAudio(a) {
  currentAudio = a;
  const secs = a.duration < 60 ? `${a.duration.toFixed(1)} s` : `${Math.floor(a.duration / 60)} min ${Math.round(a.duration % 60)} s`;
  document.getElementById('audio-name').textContent = a.name === 'demo' ? 'Demolyd (en kort melodi)' : `${a.name} · ${secs}`;
  document.getElementById('audio-status').textContent = a.duration > 30 ? 'Velg utsnitt med «Start» og «Lengde» i parameterne.' : '';
}

async function handleAudioFile(file) {
  if (!file) return false;
  const status = document.getElementById('audio-status');
  status.textContent = 'Leser lydfilen …';
  try {
    setAudio(await loadAudioFile(file));
    scheduleRecompute();
    return true;
  } catch (err) {
    status.textContent = err.message;
    return false;
  }
}

/** «Morsekode» fra lyd: hva som ble lest, står ved lydfilen. */
function showSoundRead() {
  const read = (result?.layers || []).find((l) => l.soundRead)?.soundRead;
  if (!read) return;
  document.getElementById('audio-status').textContent = {
    code: `Lest av lyden: ${read.text}`,
    rhythm: 'Lyden er tegnet som en rytme, for det ble ikke funnet morsepip i den.',
    none: 'Lyden er for svak til å leses. Prøv et annet utsnitt eller en annen fil.',
  }[read.kind];
}

async function toggleRecording() {
  const btn = document.getElementById('btn-audio-record');
  const status = document.getElementById('audio-status');
  if (recording) {
    const r = recording;
    recording = null;
    btn.classList.remove('recording');
    btn.textContent = '● Ta opp';
    status.textContent = 'Behandler opptaket …';
    try {
      setAudio(await r.stop());
      scheduleRecompute();
    } catch (err) {
      status.textContent = `Opptaket kunne ikke leses: ${err.message}`;
    }
    return;
  }
  try {
    recording = await startRecording(30);
    btn.classList.add('recording');
    btn.textContent = '■ Stopp';
    status.textContent = 'Tar opp (høyst 30 sekunder) …';
    recording.stopped.then(() => {
      if (recording) toggleRecording();
    });
  } catch (err) {
    recording = null;
    status.textContent =
      err?.name === 'NotAllowedError' || err?.name === 'SecurityError'
        ? 'Mikrofonen er ikke tillatt her. Ta opp med en annen app og last opp filen i stedet.'
        : `Opptak er ikke mulig: ${err.message}`;
  }
}

function buildAudioPanel() {
  const input = document.getElementById('audio-input');
  input.addEventListener('change', () => {
    handleAudioFile(input.files[0]);
    input.value = '';
  });
  const drop = document.getElementById('audio-drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    handleAudioFile(e.dataTransfer.files[0]);
  });
  document.getElementById('btn-audio-record').addEventListener('click', toggleRecording);
  document.getElementById('btn-audio-demo').addEventListener('click', () => {
    setAudio(createDemoAudio());
    scheduleRecompute();
  });
}

// ---------------------------------------------------------------- seismograf
const SEISMIC_KEY = 'urtica-openplot:seismic:v1';
const SEISMIC_KEEP = 4;
const SEISMIC_MISSING = 'Målingene for denne datoen er ikke hentet ennå. Trykk «Hent målinger» under «Seismograf» (krever nett).';
const seismicTraces = loadSeismic(); // hentede målinger, de nyeste sist: traceKey → måling
let seismicJob = null;

function loadSeismic() {
  try {
    return new Map(JSON.parse(localStorage.getItem(SEISMIC_KEY) || '[]').map((x) => [x.id, unpackTrace(x)]));
  } catch {
    return new Map();
  }
}

function saveSeismic() {
  const list = [...seismicTraces.values()].slice(-SEISMIC_KEEP).map(packTrace);
  // Er det ikke plass til alle, beholdes de nyeste
  while (list.length) {
    try {
      localStorage.setItem(SEISMIC_KEY, JSON.stringify(list));
      return;
    } catch {
      list.shift();
    }
  }
}

function seismicInput() {
  const traces = {};
  for (const p of seismicParams()) {
    const id = traceKey(p);
    if (seismicTraces.has(id)) traces[id] = seismicTraces.get(id);
  }
  const ids = Object.keys(traces).sort();
  return ids.length ? { id: ids.join(), traces } : null;
}

const SEISMIC_FIELDS = { station: 'seismic-station', day: 'seismic-day', startTime: 'seismic-time', lengthMin: 'seismic-length' };

function refreshSeismicPanel() {
  const p = currentParams();
  for (const [key, id] of Object.entries(SEISMIC_FIELDS)) document.getElementById(id).value = p[key];
}

function seismicStatus(text, warn = false) {
  const el = document.getElementById('seismic-status');
  el.textContent = text;
  el.classList.toggle('warn', warn);
}

/** Endrer dato, klokkeslett, stasjon eller lengde, og går over til egen dato. */
function setSeismic(values) {
  const params = currentParams();
  // Et helt døgn med alle bølgene blir et svart felt av havbølger. Da vises de lange bølgene, der fjerne jordskjelv synes
  const long = (v) => Number(v) >= 360;
  const length = values.lengthMin ?? params.lengthMin;
  if (long(length) && (params.source !== 'date' || !long(params.lengthMin))) params.waves = 'long';
  else if (!long(length) && long(params.lengthMin) && params.waves === 'long') params.waves = 'all';
  const waves = params.waves;
  const wasKnown = params.source !== 'date';
  Object.assign(params, values, { source: 'date' });
  refreshSeismicPanel();
  if (wasKnown || genControls.get('waves')?.querySelector('select')?.value !== waves) buildGeneratorPanel();
  scheduleRecompute();
}

/** Kjører ett oppslag om gangen; et nytt trykk avbryter det forrige. */
async function seismicWork(message, work) {
  seismicJob?.abort();
  const job = new AbortController();
  seismicJob = job;
  seismicStatus(message);
  try {
    const done = await work(job.signal);
    if (seismicJob === job) seismicStatus(done);
  } catch (err) {
    if (seismicJob !== job) return;
    if (!(err instanceof SeismicError)) console.warn('[penplotter] Seismograf:', err);
    seismicStatus(err instanceof SeismicError ? err.message : 'Målingene kunne ikke leses.', true);
  }
  if (seismicJob === job) {
    seismicJob = null;
    renderStageNotice();
  }
}

function fetchSeismic() {
  const params = currentParams();
  if (!params.day) return fetchNewest();
  setSeismic({});
  const want = { station: params.station, day: params.day, startTime: params.startTime, lengthMin: params.lengthMin };
  if (seismicTraces.has(traceKey(want))) return seismicWork('', async () => 'Målingene er hentet.');
  return seismicWork('Henter målinger …', (signal) => loadTrace(want, signal));
}

async function loadTrace(want, signal) {
  const trace = await fetchTrace(want, { signal });
  if (signal.aborted) return '';
  seismicTraces.set(trace.id, trace);
  while (seismicTraces.size > 12) seismicTraces.delete(seismicTraces.keys().next().value);
  saveSeismic();
  scheduleRecompute();
  return 'Målingene er hentet.';
}

function fetchNewest() {
  const params = currentParams();
  return seismicWork('Ser etter de nyeste målingene …', async (signal) => {
    const day = await newestDay(params.station, { signal });
    if (signal.aborted || params !== currentParams()) return '';
    setSeismic({ day, startTime: '00:00', lengthMin: '1440' });
    return loadTrace({ station: params.station, day, startTime: '00:00', lengthMin: '1440' }, signal);
  });
}

function listQuakes() {
  const box = document.getElementById('seismic-quakes');
  box.replaceChildren();
  return seismicWork('Søker …', async (signal) => {
    const quakes = await findQuakes(currentParams().day, { signal });
    if (signal.aborted) return '';
    for (const q of quakes) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'link no-i18n';
      const time = new Date(q.time).toISOString();
      b.textContent = `${time.slice(11, 16)} · M ${q.magnitude.toLocaleString(LANG_LOCALES[getLang()], { maximumFractionDigits: 1 })} · ${q.place}`;
      b.addEventListener('click', () => {
        setSeismic({ day: time.slice(0, 10), startTime: time.slice(11, 16), lengthMin: '120' });
        fetchSeismic();
      });
      box.append(b);
    }
    return quakes.length ? 'Trykk på et jordskjelv for å hente målingene. Kilde: USGS.' : 'Ingen jordskjelv over styrke 4 denne dagen.';
  });
}

function buildSeismicPanel() {
  const { params } = getGenerator('seismograph').meta;
  for (const [key, id] of Object.entries(SEISMIC_FIELDS)) {
    const el = document.getElementById(id);
    const def = params.find((d) => d.key === key);
    for (const o of def.options ?? []) el.append(new Option(def.labels[o], o));
    el.addEventListener('change', () => {
      document.getElementById('seismic-quakes').replaceChildren();
      seismicJob?.abort();
      seismicJob = null;
      seismicStatus('');
      setSeismic({ [key]: el.value });
    });
  }
  document.getElementById('seismic-day').max = new Date().toISOString().slice(0, 10);
  document.getElementById('btn-seismic-fetch').addEventListener('click', fetchSeismic);
  document.getElementById('btn-seismic-newest').addEventListener('click', fetchNewest);
  document.getElementById('btn-seismic-quakes').addEventListener('click', listQuakes);
}

// ---------------------------------------------------------------- 3D-modell
async function handleModelFile(file) {
  if (!file) return;
  const status = document.getElementById('model-status');
  status.textContent = 'Leser 3D-filen …';
  try {
    const isObj = /\.obj$/i.test(file.name);
    const triangles = isObj ? parseOBJ(await file.text()) : parseSTL(await file.arrayBuffer());
    const n = triangles.length / 9;
    if (n < 1) throw new Error('Fant ingen trekanter i filen.');
    currentModel = { id: `${file.name}:${file.size}:${Date.now()}`, name: file.name, triangles };
    showModelName();
    status.textContent = n > 200000 ? 'Stor modell: beregningen kan ta litt tid. Forenkle modellen (f.eks. i Blender eller en slicer) for raskere svar.' : '';
    const params = currentParams();
    if (currentGenerator().meta.id === 'meshModel' && params.source !== 'upload') {
      params.source = 'upload';
      buildGeneratorPanel();
    }
    scheduleRecompute();
  } catch (err) {
    status.textContent = `Kunne ikke lese filen: ${err.message}`;
  }
}

function showModelName() {
  const n = currentModel && currentModel.triangles.length / 9;
  document.getElementById('model-name').textContent = currentModel ? `${currentModel.name} · ${n.toLocaleString(LANG_LOCALES[getLang()])} trekanter` : 'Ingen fil er lastet opp';
  renderStageNotice();
}

const MODEL_MISSING = 'Ingen 3D-fil er lastet opp, så et innebygd legeme vises. Trykk «Last opp din egen 3D-fil» under «Modell» i panelet.';
/** Et synlig lag skal tegne en opplastet 3D-fil, men det finnes ingen. */
const DESIGN_MISSING = 'Ingen fil er valgt, så en ranke vises i stedet. Velg en fil under «Motiv» i panelet.';
/** Et synlig lag skal bruke et eget design som motiv, men det er ikke lastet inn. */
const designMissing = () => !calendarDesign && [{ generatorId: state.generatorId, params: currentParams() }, ...enabledStack()].some((e) => getGenerator(e.generatorId).meta.designWhen?.(e.params || {}));
const modelMissing = () => !currentModel && [{ generatorId: state.generatorId, params: currentParams() }, ...enabledStack()].some((e) => getGenerator(e.generatorId).meta.usesModel && e.params?.source === 'upload');

/** iPad og iPhone kan gjøre filer grå når typen er ukjent for systemet. Der vises alle filer, og innholdet kontrolleres når filen leses. */
function openFilePickers() {
  if (installPlatform() !== 'ios') return;
  for (const id of ['model-input', 'vector-input', 'font-input', 'map-file', 'design-input']) document.getElementById(id).removeAttribute('accept');
}

function buildModelPanel() {
  openFilePickers();
  const input = document.getElementById('model-input');
  input.addEventListener('change', () => {
    handleModelFile(input.files[0]);
    input.value = '';
  });
  const drop = document.getElementById('model-drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    handleModelFile(e.dataTransfer.files[0]);
  });
}

// ---------------------------------------------------------------- kart
const MAP_NO_LAYERS = 'Last opp et kart fra QGIS under «Kart»: GeoPackage, GeoJSON eller Shapefile. Hvert lag får sin egen penn.';
const MAP_NO_DEM = 'Mangler høydedata her. Velg et av områdene i listen, eller hent eller last opp kartdata under «Andre steder».';
const MAP_NO_OSM = 'Her mangler veier, vann og bygninger. Velg et av områdene i listen, eller hent eller last opp kartdata under «Andre steder» (en .osm-fil lages på openstreetmap.org med «Eksporter»).';
const MAP_OFFLINE = 'Høydedata for området kunne ikke hentes. Kartet trenger nett første gang et område brukes: koble til, og velg algoritmen eller området på nytt.';
const MAP_OSM_OFFLINE = 'Veier, vann og stedsnavn for området kunne ikke hentes. Kartet trenger nett første gang et område brukes: koble til, og velg området på nytt.';
let mapNotice = ''; // siste feilmelding/merknad (vises til neste handling)

function mapStatus(msg, warn = false) {
  const el = document.getElementById('map-status');
  el.textContent = msg;
  el.classList.toggle('warn', warn);
}

/** Dekker høydemodellen punktet (lat, lon)? */
function demCovers(dem, lat, lon) {
  if (!dem) return false;
  const [px, py] = lonLatToPixel(lon, lat, dem.zoom);
  return px >= dem.x0 && px < dem.x0 + dem.w && py >= dem.y0 && py < dem.y0 + dem.h;
}

/** Dekker høydemodellen hele sirkelen rundt (lat, lon)? */
const demReaches = (dem, lat, lon, radiusKm) => {
  const dLat = radiusKm / 110.54;
  const dLon = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  return demCovers(dem, lat + dLat, lon - dLon) && demCovers(dem, lat - dLat, lon + dLon);
};

/**
 * Et ferdig område som dekker kartet rundt (lat, lon): brukes når et eget område ikke kan hentes fra nettet.
 * Midtpunktet og halve radien rundt må være dekket. Ellers ville kartet stoppe midt på arket uten beskjed.
 */
const presetCovering = (lat, lon) => {
  const dLat = mapRadiusKm() / 2 / 110.54;
  const dLon = mapRadiusKm() / 2 / (111.32 * Math.cos((lat * Math.PI) / 180));
  const pts = [[lat, lon], [lat - dLat, lon], [lat + dLat, lon], [lat, lon - dLon], [lat, lon + dLon]];
  return MAP_PRESETS.find((p) => pts.every(([a, b]) => demCovers(p.dem, a, b))) || null;
};

/** Radius i km for det synlige kartet (også i målestokk-modus). */
function mapRadiusKm() {
  const g = state.globals;
  if (g.mapScaleMode !== 'scale') return g.radiusKm;
  const b = result?.mapFrame?.boundsMm || result?.paper?.boundsMm || { w: 170, h: 257 };
  return Math.max(0.3, Math.min(40, (Math.min(b.w, b.h) / 2) * Number(g.scaleDenominator) / 1e6));
}

function mapKey() {
  const g = state.globals;
  const preset = g.mapPreset !== 'custom' ? getMapPreset(g.mapPreset) : null;
  const base = preset ? `p:${preset.id}` : liveMap ? `l:${liveMap.key}` : `c:${presetCovering(g.mapLat, g.mapLon)?.id || '-'}`;
  return `${base}|f:${mapFile?.id || '-'}|b:${mapWantsBuildings() ? 1 : 0}`;
}

/** Sørger for at kartdata for valgt område er lastet (ferdige områder lastes automatisk). */
async function ensureMapData() {
  const key = mapKey();
  if (mapData && mapData.id === key && !mapData.failed) return; // mislykket henting prøves på nytt neste gang
  if (mapLoading?.key === key) return mapLoading.promise;
  const promise = (async () => {
    const g = state.globals;
    const preset = g.mapPreset !== 'custom' ? getMapPreset(g.mapPreset) : null;
    let dem = null;
    let ways = [];
    let name = '';
    let failed = false;
    let extra = {};
    if (!preset && liveMap) {
      ({ dem, ways, name, extra = {} } = liveMap);
    } else {
      const base = preset || presetCovering(g.mapLat, g.mapLon);
      // Et lagret oppsett eller en ny økt med et eget område: kartdataene hentes én gang av seg selv
      const spot = `${g.mapLat},${g.mapLon}`;
      if (!base && !mapFile && spot !== autoMapSpot) {
        autoMapSpot = spot;
        setTimeout(() => state.globals.mapPreset === 'custom' && !liveMap && !mapFile && fetchLiveMap(), 0);
      }
      if (base) {
        mapStatus(`Laster kartdata for ${base.name} …`);
        try {
          dem = await loadPresetDem(base);
          if (mapNotice === MAP_OFFLINE) mapNotice = '';
        } catch (err) {
          console.warn('[penplotter] Høydedata:', err);
          mapNotice = MAP_OFFLINE;
          failed = true;
        }
        try {
          const osm = await loadPresetOsm(base, { buildings: mapWantsBuildings() });
          ways = osm.ways;
          extra = { names: osm.names, trees: osm.trees, land: osm.land };
          if (mapNotice === MAP_OSM_OFFLINE) mapNotice = '';
        } catch (err) {
          console.warn('[penplotter] Kartdata:', err);
          if (!mapNotice) mapNotice = MAP_OSM_OFFLINE;
          failed = true;
        }
        name = base.name;
      }
    }
    const ownWays = !ways.length && !!mapFile && !mapFile.layers.some((l) => l.osm);
    if (mapFile) {
      // Har filen veier (hus, vann …) selv, brukes de i stedet for områdets egne, så ingenting tegnes dobbelt
      const own = new Set(mapFile.ways.map((w) => w.kind).filter((k) => k !== 'protected' && k !== 'other'));
      ways = ways.filter((w) => !own.has(w.kind)).concat(mapFile.ways);
      // En høydemodell fra QGIS går foran de innebygde høydedataene når den dekker midten av kartet
      if (mapFile.dem && demCovers(mapFile.dem, g.mapLat, g.mapLon)) {
        dem = mapFile.dem;
        failed = false;
        if (mapNotice === MAP_OFFLINE) mapNotice = '';
      }
      if (!preset && !liveMap && mapFile.name) name = mapFile.name;
    }
    if (mapKey() === key) mapData = { id: key, name, dem, ways, ...extra, ...(mapFile?.names?.length ? { names: mapFile.names } : {}), tracks: mapFile?.tracks || [], points: mapFile?.points || [], layers: mapFile?.layers || [], fileSources: mapFile?.sources || [], ownWays, demFromFile: !!dem && dem === mapFile?.dem, failed };
  })();
  mapLoading = { key, promise };
  try {
    await promise;
  } finally {
    if (mapLoading?.key === key) mapLoading = null;
  }
}

/** Forklarer hva som er lastet, og hva som mangler for generatorene i stabelen. */
function updateMapStatus() {
  if (mapLoading) return;
  const needs = mapNeeds();
  const g = state.globals;
  const d = mapData;
  const msgs = [];
  let warn = false;
  if (mapNotice) {
    msgs.push(mapNotice);
    warn = true;
  }
  if (needs.has('dem') && !d?.dem) {
    if (!mapNotice) msgs.push(MAP_NO_DEM);
    warn = true;
  } else if (d?.dem && !demCovers(d.dem, g.mapLat, g.mapLon)) {
    msgs.push('Midtpunktet ligger utenfor høydedataene. Trykk «Hent kartdata» eller velg et område.');
    warn = true;
  }
  if (needs.has('osm') && !d?.ways?.length && !d?.points?.length && !mapNotice) {
    msgs.push(MAP_NO_OSM);
    warn = true;
  }
  if (needs.has('gpx') && !d?.tracks?.length) {
    msgs.push('Last opp en GPX-fil med turen din (fra klokke, Strava, Garmin o.l.).');
    warn = true;
  }
  if (needs.has('gis') && !d?.layers?.length) {
    msgs.push(MAP_NO_LAYERS);
    warn = true;
  }
  if (!msgs.length && d) {
    const parts = [d.name || 'Eget område'];
    if (d.dem) parts.push('høydedata');
    if (d.ways.length) parts.push(`${d.ways.length} kartlinjer`);
    if (d.names?.length) parts.push(`${d.names.length} stedsnavn`);
    if (d.tracks.length) parts.push(`${d.tracks.length} spor`);
    msgs.push(parts.join(' · '));
    if (d.mainRoads && needs.has('osm')) msgs.push('Her er det så tett med gater at bare hovedveiene er hentet. Velg en mindre radius for å få alle.');
  }
  mapStatus(msgs.join(' '), warn);
  updateMapNames();
  // Tydelig beskjed på tegneflaten når kartet mangler det viktigste (GPX-spor eller gatedata)
  let stageMsg = '';
  if (needs.has('gpx') && !d?.tracks?.length) stageMsg = 'Turkartet trenger en GPX-fil med turen din (fra klokke, Strava, Garmin o.l.). Last den opp under «Kart». Uten spor blir det bare bakgrunnskartet.';
  else if (needs.has('osm') && !d?.ways?.length) stageMsg = d?.failed ? MAP_OSM_OFFLINE : MAP_NO_OSM;
  else if (needs.has('gis') && !d?.layers?.length) stageMsg = MAP_NO_LAYERS;
  else if (d?.failed && needs.has('dem')) stageMsg = MAP_OFFLINE;
  else if (needs.has('dem') && !d?.dem) stageMsg = mapNotice || MAP_NO_DEM;
  setStageNotice(stageMsg);
}

/** Beskjed øverst på tegneflaten (vises ikke i filene). Tom tekst skjuler den. */
function setStageNotice(text) {
  stageNotice = text;
  renderStageNotice();
}

/** Kort beskjed på arket som svar på et trykk. Forsvinner av seg selv. */
let stageFlash = '';
let stageFlashTimer = null;
function flashStage(text) {
  stageFlash = text;
  renderStageNotice();
  clearTimeout(stageFlashTimer);
  stageFlashTimer = setTimeout(clearStageFlash, 4000);
}
function clearStageFlash() {
  clearTimeout(stageFlashTimer);
  stageFlash = '';
  renderStageNotice();
}

/** Er arket tomt uten en annen forklaring, sies det fra, så det ikke ser ut som om programmet har stoppet. */
function renderStageNotice() {
  const el = document.getElementById('stage-notice');
  if (!el) return;
  const empty = rawResult && !rawResult.missingImage && !rawResult.missingMap && !rawResult.layers.some((l) => l.polylines.length);
  const noImage = rawResult?.missingImage && imageRemoved ? 'Ingen bilde er valgt. Velg et bilde i panelet, eller bruk demobildet.' : '';
  const text = stageFlash || stageNotice || (tracedFailed ? TRACED_FAILED : '') || (seismicParams().some((p) => !seismicTraces.has(traceKey(p))) ? (seismicJob ? 'Henter målinger …' : SEISMIC_MISSING) : '') || noImage || (modelMissing() ? MODEL_MISSING : '') || (designMissing() ? DESIGN_MISSING : '') || (empty ? (rawResult.fillLayers?.some((it) => removedLayersOf(entryAt(it.key)?.params).includes(it.sub)) ? 'Alt i tegningen er tatt bort. Hent det tilbake i «☰ Alt på tegningen».' : stackUsesImage() ? 'Innstillingene ga ingen linjer. Bildet kan være for lyst: prøv et bilde med mer kontrast, eller trykk Angre.' : 'Innstillingene ga ingen linjer. Trykk Angre, eller nullstill algoritmen.') : '');
  el.querySelector('span').textContent = text;
  el.hidden = !text;
}

/** Henter høydedata, veier, vann, natur og navn for et eget område (krever nett). */
let liveMapTurn = 0;
let autoMapSpot = '';
async function fetchLiveMap(name = '') {
  const turn = ++liveMapTurn;
  const g = state.globals;
  const lat = g.mapLat;
  const lon = g.mapLon;
  const r = mapRadiusKm();
  mapNotice = '';
  mapStatus('Henter høydedata og kartdata …');
  const [demRes, osmRes] = await Promise.allSettled([fetchDem(lat, lon, r), fetchOsm(lat, lon, r)]);
  if (turn !== liveMapTurn) return; // brukeren har valgt noe annet imens
  const dem = demRes.status === 'fulfilled' ? demRes.value : null;
  const { ways = [], ...extra } = osmRes.status === 'fulfilled' ? osmRes.value : {};
  if (!dem && osmRes.status !== 'fulfilled') {
    const fallback = presetCovering(lat, lon);
    mapNotice =
      'Kartdata kunne ikke hentes. Sjekk at maskinen er på nett, og prøv igjen. Uten nett kan du laste opp din egen kartfil' +
      (fallback ? ` (høydedata fra «${fallback.name}» brukes).` : '.');
    liveMap = null;
  } else {
    if (!dem) mapNotice = `Høydedata kunne ikke hentes (${demRes.reason?.message || 'feil'}).`;
    else if (osmRes.status !== 'fulfilled' && mapNeeds().has('osm')) mapNotice = `Gatedata kunne ikke hentes (${osmRes.reason?.message || 'feil'}).`;
    liveMap = { key: `${lat.toFixed(4)},${lon.toFixed(4)},${r.toFixed(2)}`, radiusKm: r, dem, ways, extra, name: name || g.mapPlaceName || '' };
  }
  settleHistory('map'); // dataene hører til steget der stedet ble valgt
  setGlobal('mapPreset', 'custom');
  mapData = null;
  scheduleRecompute();
}

/** Flyttes et eget område ut av det som er hentet, hentes nye kartdata av seg selv når brukeren har sluttet å dra. */
let autoMapTimer = null;
function queueLiveMap() {
  clearTimeout(autoMapTimer);
  const g = state.globals;
  if (mapFile) return;
  const live = g.mapPreset === 'custom' && liveMap;
  if (live ? live.dem && mapRadiusKm() > live.radiusKm * (live.extra?.mainRoads ? 0.8 : 1 / 3) && demReaches(live.dem, g.mapLat, g.mapLon, mapRadiusKm()) : presetCovering(g.mapLat, g.mapLon)) return;
  autoMapTimer = setTimeout(() => {
    if (mapFile) return;
    // Et helt annet sted skal ikke hete det samme som det forrige
    if (live && !(live.dem && demCovers(live.dem, state.globals.mapLat, state.globals.mapLon))) setGlobal('mapPlaceName', '');
    fetchLiveMap();
  }, 1200);
}

function goToPlace(r) {
  clearTimeout(autoMapTimer);
  mapBeforeZoom = null;
  mapNotice = '';
  document.getElementById('map-results').innerHTML = '';
  if (r.preset) {
    setGlobal('mapPreset', r.preset);
    onGlobalChange('mapPreset', r.preset);
    return;
  }
  setGlobal('mapLat', +r.lat.toFixed(4));
  setGlobal('mapLon', +r.lon.toFixed(4));
  if (r.radiusKm) setGlobal('radiusKm', r.radiusKm);
  setGlobal('mapScaleMode', 'radius');
  liveMap = null;
  const place = r.name.split(',')[0].trim();
  setGlobal('mapPlaceName', place);
  fetchLiveMap(place);
}

let mapSearchTurn = 0;
/** Søker etter et sted. Treff og beskjeder står rett under søkefeltet. */
async function searchMap() {
  const turn = ++mapSearchTurn;
  const field = document.getElementById('map-search');
  const q = field.value.trim();
  const box = document.getElementById('map-results');
  const say = (text, warn = false) => {
    const p = document.createElement('p');
    p.className = `muted status${warn ? ' warn' : ''}`;
    p.textContent = text;
    box.replaceChildren(p);
  };
  box.innerHTML = '';
  if (!q) return field.focus();
  field.blur(); // tastaturet på telefon og nettbrett skal ikke dekke treffene
  const lq = q.toLowerCase();
  const results = MAP_PRESETS.filter((p) => p.name.toLowerCase().includes(lq) || p.id.includes(lq)).map((p) => ({ name: `${p.name} (ferdig område)`, preset: p.id }));
  say('Søker …');
  let failed = '';
  try {
    results.push(...(await searchPlace(q)));
  } catch {
    failed = 'Stedssøket svarte ikke. Sjekk at maskinen er på nett, og prøv igjen. Koordinater kan også skrives inn under «Målestokk, form og pynt».';
  }
  if (turn !== mapSearchTurn) return; // et nyere søk er i gang
  if (!results.length) return say(failed || `Fant ingen steder for «${q}» i Norge, Sverige eller Danmark.`, true);
  say('Velg stedet:');
  for (const r of results) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = r.name;
    if (!r.preset) b.classList.add('no-i18n');
    b.addEventListener('click', () => goToPlace(r));
    box.append(b);
  }
}

async function handleMapFiles(files) {
  if (!files.length) return;
  if (state.globals.mapLocked) return flashStage('Kartet er låst. Ta bort haken ved «Lås kartet som grunnlag» for å bruke et annet kart.');
  mapStatus('Leser kartfilen …');
  try {
    const f = await readMapFiles(files);
    mapFile = { id: `${files[0].name}-${Date.now().toString(36)}`, name: f.frame?.title || f.name, ways: f.ways, tracks: f.tracks, points: f.points, layers: f.layers, dem: f.dem || null, sources: f.frame?.sources || [] };
    mapNotice = '';
    // Ligger filen inne i et sted som er hentet fra nettet, beholdes det som er hentet
    const nearLive = !f.frame && state.globals.mapPreset === 'custom' && liveMap && haversineM(state.globals.mapLat, state.globals.mapLon, f.lat, f.lon) / 1000 < liveMap.radiusKm * 1.5;
    if (!nearLive) {
      liveMap = null;
      setGlobal('mapPlaceName', '');
    }
    // Ligger filen inne i det valgte faste området (for eksempel verneområder), beholdes området
    // med høydedataene, og filen legges oppå. Ellers flyttes kartet til filen.
    // Har filen en kartramme fra UrticaOpenPlot, havner kartet på nøyaktig samme sted som før.
    const pre = getMapPreset(state.globals.mapPreset);
    const inside = nearLive || (!f.frame && pre && haversineM(pre.lat, pre.lon, f.lat, f.lon) / 1000 < pre.radiusKm * 1.5);
    if (!inside) {
      const exact = (v, d) => +v.toFixed(f.frame ? d + 3 : d);
      setGlobal('mapPreset', 'custom');
      setGlobal('mapLat', exact(f.lat, 4));
      setGlobal('mapLon', exact(f.lon, 4));
      setGlobal('radiusKm', f.frame ? exact(Math.max(0.5, Math.min(30, f.radiusKm)), 1) : Math.round(f.radiusKm * 10) / 10);
      setGlobal('mapScaleMode', 'radius');
      if (f.frame) setGlobal('rotationDeg', +f.frame.rotationDeg.toFixed(2));
    }
    const lines = f.ways.length;
    const what = [];
    if (f.layers.length > 1) what.push(`${f.layers.length} lag`);
    if (lines) what.push(`${lines} linjer`);
    if (f.points.length) what.push(`${f.points.length} punkter`);
    if (f.tracks.length) what.push(`${f.tracks.length} spor`);
    if (f.dem) what.push('høydedata');
    mapFile.shown = { name: files.length > 1 ? `${files[0].name} +${files.length - 1}` : files[0].name, what: what.join(' · ') };
    const notes = [];
    if (f.skipped) notes.push(`${f.skipped} lag ble hoppet over fordi koordinatsystemet ikke støttes.`);
    if (f.open) notes.push('GeoPackage-filen ser ut til å være åpen i QGIS. Mangler noe, lukk prosjektet i QGIS og last opp filen igjen.');
    if (f.cropped) notes.push('Kartdataene dekker mer enn kartet kan vise. Flytt midtpunktet for å se andre deler.');
    mapFile.shown.notes = notes;
    showMapFile();
    mapData = null;
    scheduleRecompute();
  } catch (err) {
    console.warn('[penplotter] Kartfil:', err);
    mapNotice = `Kunne ikke lese filen: ${err.message}`;
    updateMapStatus();
  }
}

/** Navnet på kartfilen og merknadene til den, eller ingenting når det ikke er noen fil. */
function showMapFile() {
  const { name, what, notes = [] } = mapFile?.shown || {};
  document.getElementById('map-file-row').hidden = !mapFile;
  document.getElementById('map-file-name').replaceChildren(...['Fil', ': ', null, ' · ', what || ''].map((t) => {
    const el = document.createElement('span');
    if (t === null) {
      el.className = 'no-i18n';
      el.textContent = name || '';
    } else el.textContent = t;
    return el;
  }));
  const note = document.getElementById('map-file-note');
  sentenceStatus(note, notes);
  note.hidden = !notes.length;
  updateMapFileButton();
}

// --- Stedsnavn: egne tekster, skjulte navn, egne navn, og flytting ved å dra i tegningen
let labelDrag = null; // { label, mm } mens et navn dras
let mapNamesShown = ''; // det listen viser nå, så den bare bygges på nytt når noe er endret
const mapNamesOn = () => stackUsesMap() && state.globals.mapNames !== 'none';

function changeLabels(fn) {
  const l = parseLabels(state.globals.mapLabels);
  fn(l);
  setGlobal('mapLabels', formatLabels(l));
  recordNow();
  scheduleRecompute();
}
const editLabel = (label, change) =>
  changeLabels((l) => {
    if (label.own != null) {
      const o = l.own[label.own];
      if (o) Object.assign(o, change);
    } else l.edits[label.id] = { ...(l.edits[label.id] || {}), ...change };
  });

/** Feltet kartet er tegnet i: tegneområdet uten teksten under. */
const mapBounds = () => result.mapFrame?.boundsMm || result.paper.boundsMm;
function currentMapView() {
  const g = state.globals;
  return makeMapView({ lat: g.mapLat, lon: g.mapLon, radiusKm: g.radiusKm, scaleMode: g.mapScaleMode, scaleDenominator: Number(g.scaleDenominator), rotationDeg: g.rotationDeg, boundsMm: mapBounds() });
}
function mapLabelAt([x, y]) {
  if (!mapNamesOn()) return null;
  return (result?.mapLabels || []).find(({ box: q }) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) || null;
}
function moveLabel(label, mm) {
  const b = mapBounds();
  const w = label.box.w / 2 + 0.1, h = label.box.h / 2 + 0.3;
  const x = Math.max(b.x + w, Math.min(b.x + b.w - w, mm[0])), y = Math.max(b.y + h, Math.min(b.y + b.h - h, mm[1]));
  editLabel(label, { p: currentMapView().unproject(x, y) });
}
function drawLabelDrag(ctx, s) {
  if (!labelDrag?.mm) return;
  const { label, mm } = labelDrag;
  ctx.save();
  ctx.setLineDash([5 / s, 3 / s]);
  ctx.lineWidth = 1.5 / s;
  ctx.strokeStyle = '#1c6ed6';
  ctx.fillStyle = 'rgba(28,110,214,0.12)';
  ctx.fillRect(mm[0] - label.box.w / 2, mm[1] - label.box.h / 2, label.box.w, label.box.h);
  ctx.strokeRect(mm[0] - label.box.w / 2, mm[1] - label.box.h / 2, label.box.w, label.box.h);
  ctx.restore();
}

/** Listen over navnene som vises på kartet, der hvert navn kan skrives om eller tas bort. */
function updateMapNames() {
  const root = document.getElementById('map-names');
  const on = mapNamesOn();
  root.hidden = !on;
  if (!on) {
    root.replaceChildren();
    mapNamesShown = '';
    return;
  }
  const placed = result?.mapLabels || [];
  const saved = parseLabels(state.globals.mapLabels);
  const key = JSON.stringify([placed.map((l) => [l.id, l.text]), state.globals.mapLabels, getLang()]);
  if (key === mapNamesShown || root.contains(document.activeElement) && document.activeElement.matches('input[type="text"]') && document.activeElement.dataset.dirty) return;
  const openList = root.querySelector('details')?.open ?? false;
  const focused = root.contains(document.activeElement) ? document.activeElement.dataset.label : null;
  mapNamesShown = key;
  const button = (text, fn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = tr(text);
    b.addEventListener('click', fn);
    return b;
  };
  const hint = document.createElement('p');
  hint.className = 'muted';
  hint.textContent = tr('Dra et navn i tegningen for å flytte det. Skriv i listen for å endre teksten.');
  const det = document.createElement('details');
  det.className = 'sub';
  det.open = openList;
  const sum = document.createElement('summary');
  sum.textContent = tr('Rediger stedsnavnene');
  const ul = document.createElement('ul');
  // Egne navn som ligger utenfor kartutsnittet, må også kunne finnes igjen og slettes
  const out = saved.own.map((o, i) => ({ id: `#${i}`, own: i, text: o.t })).filter((o) => !placed.some((l) => l.own === o.own));
  for (const l of [...placed, ...out]) {
    const li = document.createElement('li');
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 80;
    input.value = l.text;
    input.dataset.label = l.id;
    input.setAttribute('aria-label', l.original || l.text);
    if (l.original && l.original !== l.text) input.title = l.original;
    input.addEventListener('input', () => (input.dataset.dirty = '1'));
    input.addEventListener('change', () => {
      delete input.dataset.dirty;
      const t = input.value.trim();
      if (t) editLabel(l, { t });
      else input.value = l.text;
    });
    const del = button('✕', () => (l.own != null ? changeLabels((s) => s.own.splice(l.own, 1)) : editLabel(l, { h: 1 })), 'link');
    del.title = tr('Ta bort navnet');
    del.setAttribute('aria-label', tr('Ta bort navnet'));
    li.append(input, del);
    ul.append(li);
  }
  det.append(sum, ul);
  const hidden = Object.entries(saved.edits).filter(([, e]) => e.h);
  if (hidden.length) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.append(`${tr('Tatt bort (trykk for å hente tilbake):')} `);
    for (const [name] of hidden) p.append(button(name, () => changeLabels((s) => delete s.edits[name].h), 'link no-i18n'), ' ');
    det.append(p);
  }
  const add = button('+ Skriv et eget navn på kartet', () => {
    det.open = true;
    const c = currentMapView().center;
    // Nye navn legges litt under hverandre, så de ikke havner oppå hverandre
    const n = saved.own.length % 8;
    changeLabels((s) => s.own.push({ t: tr('Eget navn'), p: [c[0] - (n * state.globals.radiusKm * 0.06) / 110.54, c[1]], s: 1 }));
  }, 'link');
  const reset = button('↺ Tilbakestill stedsnavnene', () => changeLabels((s) => { s.edits = {}; s.own = []; }), 'link');
  reset.hidden = !state.globals.mapLabels;
  root.replaceChildren(hint, det, add, reset);
  if (focused) [...root.querySelectorAll('input')].find((i) => i.dataset.label === focused)?.focus();
}

// Det som bestemmer hvor kartet ligger og hvor stort det er
const MAP_LOCK_KEYS = ['mapPreset', 'radiusKm', 'mapLat', 'mapLon', 'mapScaleMode', 'scaleDenominator', 'rotationDeg', 'maskShape', 'simplifyToleranceMm'];

/** Et låst kart kan ikke byttes, flyttes eller få ny målestokk før det låses opp. */
function refreshMapLock() {
  const on = !!state.globals.mapLocked;
  document.getElementById('map-section').classList.toggle('map-locked', on);
  const boxes = [...MAP_LOCK_KEYS.flatMap((k) => [globalControls.get(k), favControls.get(k)]), document.getElementById('map-search-box'), document.getElementById('map-more-places'), document.getElementById('map-zoom')];
  for (const box of boxes) for (const el of box?.querySelectorAll('input, select, button') || []) el.disabled = on;
}

/** Snarveien fra et annet kart til «Kart fra QGIS», når filen har egne lag. */
function updateMapFileButton() {
  const btn = document.getElementById('btn-map-file-draw');
  if (btn) btn.hidden = !mapFile?.layers.length || mapNeeds().has('gis');
}

/** Kartet som QGIS-prosjekt (zip). Gir en forklaring i stedet når tegningen ikke har koordinater. */
async function downloadQgis() {
  const say = (text) => {
    const el = document.getElementById('map-qgis-status');
    if (el) {
      el.textContent = text;
      el.hidden = !text;
    }
    if (text) setStageNotice(text);
  };
  if (!result) return;
  const frame = rawResult?.mapFrame;
  if (!frame) return say('QGIS-filen lages av kart. Velg en tegning under «Kart og landskap» først.');
  if (!frame.exact) return say('Kartet er flyttet, dreid eller kopiert på arket og passer ikke lenger med koordinatene. Nullstill plassering, symmetri og harmonisering, og prøv igjen.');
  const base = filename('x').replace(/\.x$/, '');
  const files = exportQgis({
    layers: exportLayers(await plainLayers()),
    mapFrame: frame,
    mapData,
    own: new Set(mapFile?.ways || []),
    penWidthMm: state.globals.penWidthMm,
    baseName: base,
    title: mapData?.name || titleNow(),
    tr,
  });
  say('');
  return saveFile(`${base}_qgis.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip');
}

/** Utsnittet før kartet ble zoomet inn, for «Hele området» i et eget område. */
let mapBeforeZoom = null;

/** Zoomer kartet inn, så formen (en ring med lat/lon) fyller arket. */
function zoomMapTo(ring) {
  const g = state.globals;
  const gen = getGenerator(state.generatorId);
  const b = mapBounds();
  const disc = gen.meta.labelArea?.(b, state.params);
  const fit = fitObject(ring, {
    boundsMm: b,
    rotationDeg: g.rotationDeg,
    round: !!disc || g.maskShape !== 'rectangle',
    roundMm: disc?.r ?? (Math.min(b.w, b.h) / 2) * (g.maskShape === 'hexagon' ? 0.86 : 1),
  });
  mapBeforeZoom ||= { mapLat: g.mapLat, mapLon: g.mapLon, radiusKm: mapRadiusKm() };
  setGlobal('mapScaleMode', 'radius');
  setGlobal('mapLat', +fit.lat.toFixed(5));
  setGlobal('mapLon', +fit.lon.toFixed(5));
  setGlobal('radiusKm', +fit.radiusKm.toFixed(3));
  onGlobalChange('radiusKm', state.globals.radiusKm);
  refreshGlobalRelevance();
}

/** «Pek ut noe i kartet»: neste trykk på tegningen velger det som skal fylle arket. */
let mapPick = false;
function setMapPick(on) {
  mapPick = on;
  const btn = document.getElementById('btn-map-pick');
  btn.classList.toggle('active', on);
  btn.setAttribute('aria-pressed', String(on));
  document.getElementById('canvas-holder').classList.toggle('picking', on);
  if (!on) clearStageFlash();
  else flashStage('Trykk på det i kartet som skal fylle arket.');
}
function pickInMap(mm) {
  setMapPick(false);
  const b = mapBounds();
  const inside = mm[0] >= b.x && mm[0] <= b.x + b.w && mm[1] >= b.y && mm[1] <= b.y + b.h;
  const ring = inside && objectAt(mapData, ...currentMapView().unproject(mm[0], mm[1]));
  if (ring) zoomMapTo(ring);
  else flashStage('Her fant kartet ingen avgrenset ting. Prøv en øy, innsjø, skog, park eller bygning.');
}
function fillWithPlace() {
  const g = state.globals;
  const ring = mainObject(mapData, g.mapLat, g.mapLon, mapRadiusKm());
  // En liten holme midt i et stort kart er ikke stedet kartet viser
  if (ring && fitObject(ring, { boundsMm: mapBounds(), rotationDeg: g.rotationDeg }).radiusKm > mapRadiusKm() * 0.15) zoomMapTo(ring);
  else setMapPick(true);
}
/** Tilbake til hele det ferdige området, eller til utsnittet før zoomen i et eget område. */
function wholeMapArea() {
  setMapPick(false);
  const g = state.globals;
  if (g.mapPreset !== 'custom') return onGlobalChange('mapPreset', g.mapPreset);
  if (!mapBeforeZoom) return flashStage('Bruk skyveren for radius for å zoome ut.');
  for (const [k, v] of Object.entries(mapBeforeZoom)) setGlobal(k, v);
  mapBeforeZoom = null;
  setGlobal('mapScaleMode', 'radius');
  onGlobalChange('radiusKm', state.globals.radiusKm);
}

function buildMapPanel() {
  const boxes = { place: document.getElementById('map-place'), text: document.getElementById('map-text'), more: document.getElementById('map-params') };
  const search = document.getElementById('map-search-box');
  for (const b of Object.values(boxes)) b.innerHTML = '';
  for (const def of MAP_SECTION.params) {
    if (def.hidden) continue;
    const ctrl = buildControl(def, () => state.globals[def.key], (v) => {
      mapNotice = '';
      onGlobalChange(def.key, v);
    });
    if (def.key) globalControls.set(def.key, ctrl);
    boxes[def.group || 'more'].append(ctrl);
    if (def.key === 'mapPreset') boxes.place.append(search); // søket står rett under «Område»
  }
  refreshGlobalRelevance();
  refreshMapLock();
  document.getElementById('btn-map-fill').addEventListener('click', fillWithPlace);
  document.getElementById('btn-map-pick').addEventListener('click', () => setMapPick(!mapPick));
  document.getElementById('btn-map-whole').addEventListener('click', wholeMapArea);
  document.getElementById('btn-map-search').addEventListener('click', searchMap);
  document.getElementById('map-search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchMap();
  });
  document.getElementById('btn-map-fetch').addEventListener('click', () => fetchLiveMap());
  const input = document.getElementById('map-file');
  input.addEventListener('change', () => {
    handleMapFiles([...input.files]);
    input.value = '';
  });
  document.getElementById('btn-map-file-clear').addEventListener('click', () => {
    mapNotice = '';
    mapFile = null;
    mapData = null;
    showMapFile();
    scheduleRecompute();
  });
  document.getElementById('btn-map-file-draw').addEventListener('click', () => {
    const sel = document.getElementById('generator-select');
    sel.value = 'qgisMap';
    sel.dispatchEvent(new Event('change'));
  });
  document.getElementById('btn-map-qgis').addEventListener('click', downloadQgis);
}

// ---------------------------------------------------------------- UI-bygging
/** Tall med desimaltegnet språket bruker. */
const numText = (v) => numberText(v, getLang() !== 'en');
/** Skrivefelt for tall. Vanlig tekstfelt, fordi type=number avviser komma i noen nettlesere. */
function numberInput() {
  const el = document.createElement('input');
  el.type = 'text';
  el.inputMode = 'decimal';
  el.autocomplete = 'off';
  el.className = 'number-input no-i18n';
  el.addEventListener('focus', () => el.select());
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') el.blur();
  });
  return el;
}

/** Overskrift som åpner og lukker feltene under seg (se fold i core/relevance.js). Åpen eller lukket huskes til siden lastes på nytt. */
const openFolds = new Set();
function foldHeading(h) {
  const key = `${state.generatorId} ${h._def.label}`;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fold-btn';
  btn.textContent = h._def.label;
  const paint = () => {
    h._open = openFolds.has(key);
    btn.setAttribute('aria-expanded', String(h._open));
  };
  btn.addEventListener('click', () => {
    if (!openFolds.delete(key)) openFolds.add(key);
    paint();
    refreshGenRelevance();
  });
  h.replaceChildren(btn);
  paint();
  return h;
}

/** Valg med et lite bilde på hver knapp. */
function pictureSelect(def, value, onChange) {
  const wrap = document.createElement('div');
  wrap.className = 'field picture-field';
  wrap.dataset.key = def.key;
  wrap._def = def;
  const title = document.createElement('span');
  title.textContent = def.label;
  const grid = document.createElement('div');
  grid.className = 'picture-grid';
  grid.setAttribute('role', 'group');
  const { w, h } = PICTURE_BOX;
  for (const opt of def.options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.value = opt;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', hatchPicture(opt));
    svg.append(path);
    b.append(svg);
    const name = document.createElement('small');
    name.textContent = def.labels?.[opt] ?? opt;
    b.append(name);
    b.addEventListener('click', () => {
      wrap._set(opt);
      onChange(opt);
    });
    grid.append(b);
  }
  wrap._set = (v) => {
    for (const b of grid.children) b.setAttribute('aria-pressed', String(b.dataset.value === String(v)));
  };
  wrap._set(value);
  wrap.append(title, grid);
  if (def.help) attachHelp(wrap, title, def, value);
  return wrap;
}

/** Detaljnivået som trinnløs glidebryter, med navnet på nivået under. Se core/gradualDetail.js. */
function levelControl(def, getValue, onChange) {
  const note = document.createElement('small');
  note.className = 'level-note';
  const towards = document.createElement('span');
  towards.textContent = 'På vei mot:';
  const name = document.createElement('span');
  const paint = (v) => {
    towards.hidden = Number.isInteger(Number(v));
    name.textContent = def.labels?.[Math.ceil(Number(v))] ?? '';
  };
  const wrap = buildControl(levelSlider(def), () => Number(getValue()), (v) => {
    paint(v);
    onChange(storedLevel(def, v));
  });
  wrap._def = def;
  const set = wrap._set;
  wrap._set = (v) => {
    set(Number(v));
    paint(v);
  };
  note.append(towards, ' ', name);
  wrap.querySelector('input[type=range]').after(note);
  paint(getValue());
  return wrap;
}

function buildControl(def, getValue, onChange) {
  const wrap = document.createElement('label');
  wrap.className = 'field';
  wrap.dataset.key = def.key;
  wrap._def = def;
  const title = document.createElement('span');
  title.textContent = def.label;

  if (def.type === 'heading') {
    const h = document.createElement('h3');
    h.className = 'param-heading';
    h.textContent = def.label;
    h._def = def;
    return def.fold ? foldHeading(h) : h;
  }
  if (def.pictures) return pictureSelect(def, getValue(), onChange);
  if (hasLevels(def)) return levelControl(def, getValue, onChange);
  const value = getValue();
  let input;
  if (def.type === 'range') {
    const out = document.createElement('output');
    input = document.createElement('input');
    input.type = 'range';
    // Fint og lave tall til venstre, grovt og høye tall til høyre. Se core/sliderScale.js for dem som er lagret motsatt.
    const scale = sliderScale(def);
    let current = value;
    const show = (v) => {
      current = v;
      out.textContent = formatShown(def, v);
      if (def.flip) input.setAttribute('aria-valuetext', out.textContent);
    };
    input.min = scale.min;
    input.max = scale.max;
    input.step = scale.step;
    input.value = scale.toPos(value);
    show(value);
    input.addEventListener('input', () => {
      const v = scale.fromPos(parseFloat(input.value));
      show(v);
      onChange(v);
    });
    wrap.append(title, out, input);
    const fill = () => {
      const mn = parseFloat(input.min);
      const mx = parseFloat(input.max);
      input.style.setProperty('--fill', `${((parseFloat(input.value) - mn) / (mx - mn || 1)) * 100}%`);
    };
    input.addEventListener('input', fill);
    const extend = (v) => {
      // Verdier utenfor spennet utvider slideren, så den fortsatt kan brukes
      const at = scale.toPos(v);
      if (at < parseFloat(input.min)) input.min = at;
      if (at > parseFloat(input.max)) input.max = at;
    };
    wrap._set = (v) => {
      extend(v);
      input.value = scale.toPos(v);
      show(v);
      fill();
    };
    // Trykk på tallet for å skrive inn en eksakt verdi (også utenfor slider-spennet)
    out.title = 'Trykk for å skrive inn en verdi';
    out.classList.add('editable');
    out.addEventListener('click', (e) => {
      e.preventDefault();
      if (wrap.querySelector('input.value-edit')) return;
      const ed = document.createElement('input');
      ed.type = 'number';
      ed.className = 'value-edit';
      ed.step = 'any';
      ed.inputMode = 'decimal';
      ed.value = def.flip ? formatShown(def, current) : input.value;
      const before = ed.value;
      out.hidden = true;
      wrap.insertBefore(ed, input);
      ed.focus();
      ed.select();
      let done = false;
      const commit = (save) => {
        if (done) return;
        done = true;
        const v = fromShown(def, parseFloat(String(ed.value).replace(',', '.')));
        ed.remove();
        out.hidden = false;
        // Et vist tall kan være avrundet. Er det ikke endret, skal den lagrede verdien stå.
        if (!save || !Number.isFinite(v) || (def.flip && ed.value === before)) return;
        wrap._set(v);
        onChange(v);
      };
      ed.addEventListener('keydown', (k) => {
        if (k.key === 'Enter') commit(true);
        if (k.key === 'Escape') commit(false);
      });
      ed.addEventListener('blur', () => commit(true));
    });
    if (value < def.min || value > def.max) {
      extend(value);
      input.value = scale.toPos(value);
    }
    fill();
  } else if (def.type === 'number') {
    // Tall som skrives inn, med komma eller punktum. Vanlige verdier ligger som knapper under.
    let current = value;
    const quick = [];
    const note = document.createElement('small');
    note.className = 'number-note';
    note.hidden = true;
    input = numberInput();
    input.setAttribute('aria-label', tr(def.label));
    const paint = (v) => {
      current = v;
      input.value = numText(v);
      for (const b of quick) b.setAttribute('aria-pressed', String(b._value === v));
    };
    const take = (v) => {
      paint(v);
      onChange(v);
    };
    input.addEventListener('change', () => {
      const n = readNumber(input.value);
      const v = Number.isFinite(n) ? clampNumber(n, def.min, def.max, def.decimals) : null;
      // Tallet ble rettet eller avvist: si hvorfor
      note.hidden = v != null && n >= def.min && n <= def.max;
      note.textContent = `Skriv et tall fra ${numText(def.min)} til ${numText(def.max)}.`;
      if (v == null) paint(current);
      else take(v);
    });
    wrap.append(title, input);
    if (def.quick) {
      const row = document.createElement('div');
      row.className = 'number-quick no-i18n';
      for (const q of def.quick) {
        const b = document.createElement('button');
        b.type = 'button';
        b._value = q;
        b.textContent = numText(q);
        b.addEventListener('click', (e) => {
          e.preventDefault();
          note.hidden = true;
          take(q);
        });
        quick.push(b);
        row.append(b);
      }
      wrap.append(row);
    }
    wrap.append(note);
    wrap._set = (v) => {
      for (const b of quick) b.textContent = numText(b._value);
      paint(v);
    };
    paint(value);
  } else if (def.type === 'select') {
    input = document.createElement('select');
    const choice = (opt) => {
      const o = document.createElement('option');
      o.value = String(opt);
      o.textContent = def.labels?.[opt] ?? String(opt);
      input.append(o);
    };
    def.options.forEach(choice);
    // Et valg som er tatt ut av menyen, vises bare når et eldre oppsett bruker det
    const show = (v) => {
      if (def.legacy?.includes(v) && ![...input.options].some((o) => o.value === String(v))) choice(v);
      input.value = String(v);
    };
    show(value);
    input.addEventListener('change', () => {
      const raw = input.value;
      const v = typeof def.options[0] === 'number' ? parseFloat(raw) : raw;
      onChange(v);
    });
    wrap.append(title, input);
    wrap._set = show;
  } else if (def.type === 'text') {
    if (def.singleLine) {
      input = document.createElement('input');
      input.type = 'text';
      input.autocapitalize = 'off';
      input.autocomplete = 'off';
    } else {
      input = document.createElement('textarea');
      input.rows = Math.min(6, Math.max(2, String(value ?? '').split('\n').length + 1));
    }
    input.spellcheck = false;
    input.className = 'param-text';
    input.value = String(value ?? '');
    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => onChange(input.value), 600);
    });
    input.addEventListener('change', () => {
      clearTimeout(timer);
      onChange(input.value);
    });
    wrap.append(title, input);
    if (def.speech) wrap.append(speechButton(input, (txt) => onChange(txt), def.soundFile));
    if (def.drafts) wrap.append(draftTools(input, (txt) => onChange(txt)));
    wrap._set = (v) => (input.value = String(v ?? ''));
  } else if (def.type === 'checkbox') {
    wrap.classList.add('checkbox');
    input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!value;
    input.addEventListener('change', () => onChange(input.checked));
    wrap.append(input, title);
    wrap._set = (v) => (input.checked = !!v);
  }
  if (def.help || def.helpByValue) attachHelp(wrap, title, def, value);
  return wrap;
}

// Forklaringene er lukket fra start og åpnes én og én med «?», eller alle samlet med ❔ øverst.
// Valget huskes ikke, så de kan ikke bli borte for godt av et uheldig trykk.
let allHelpOpen = false;
const SHOW_HELP = 'Vis forklaringen';
const HIDE_HELP = 'Skjul forklaringen';

/** Hjelpetekst under et felt, bak et «?» ved navnet. `helpByValue` gir en tekst per valgt verdi (for valglister). */
function attachHelp(wrap, title, def, value) {
  const help = document.createElement('small');
  help.className = 'field-help';
  // span og ikke button: feltet er en <label>, og en knapp foran feltet ville tatt over trykk på navnet
  const btn = document.createElement('span');
  btn.className = 'help-btn';
  btn.textContent = '?';
  btn.setAttribute('role', 'button');
  btn.tabIndex = 0;
  let open = allHelpOpen;
  const paint = () => {
    btn.hidden = !help.textContent;
    help.hidden = !open || !help.textContent;
    btn.setAttribute('aria-expanded', String(open));
    btn.title = open ? HIDE_HELP : SHOW_HELP;
  };
  const setText = (v) => {
    help.textContent = def.helpByValue?.[v] ?? def.help ?? '';
    paint();
  };
  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    open = !open;
    paint();
  };
  btn.addEventListener('click', toggle);
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') toggle(e);
  });
  btn._setOpen = (on) => {
    open = on;
    paint();
  };
  setText(value);
  title.append(' ', btn);
  wrap.append(help);
  const set = wrap._set;
  wrap._set = (v) => {
    set?.(v);
    setText(v);
  };
  wrap.addEventListener('change', (e) => {
    const t = e.target;
    setText(t.type === 'checkbox' ? t.checked : t.value);
  });
}

/** Legger en fast forklaring i en lukket boks. Beskjeder om feil og status skal ikke hit, de må synes. */
function explainBox(el, title = 'Forklaring') {
  const d = document.createElement('details');
  d.className = 'explain';
  d.open = allHelpOpen;
  const sm = document.createElement('summary');
  sm.textContent = title;
  d.append(sm, el);
  return d;
}

const globalControls = new Map();

/** En underdel i en seksjon i panelet. */
function buildPanelPart(label, open = false) {
  const part = document.createElement('details');
  part.className = 'sub panel-part';
  part.open = open;
  const sm = document.createElement('summary');
  sm.textContent = label;
  part.append(sm);
  return part;
}
const statusLine = (id) => {
  const p = document.createElement('p');
  p.id = id;
  p.className = 'muted status';
  return p;
};
const buildTravelStatus = () => statusLine('travel-status');
function buildPenUsageList() {
  const ul = document.createElement('ul');
  ul.id = 'pen-usage';
  ul.className = 'pen-usage';
  return ul;
}

function buildGlobalPanel() {
  const root = document.getElementById('global-params');
  root.innerHTML = '';
  globalSections.length = 0;
  const byTitle = new Map();
  GLOBAL_SECTIONS.forEach((section, i) => {
    const det = document.createElement('details');
    det.className = 'group';
    det.open = false; // alt er lukket fra start
    const sum = document.createElement('summary');
    sum.textContent = section.title;
    det.append(sum);
    det._section = section;
    globalSections.push(det);
    if (section.about) {
      const about = document.createElement('p');
      about.className = 'muted';
      about.textContent = section.about;
      det.append(explainBox(about));
    }
    if (section.params.some((d) => d.key === 'fillShow')) det.append(buildFillLayerBox());
    // Underdeler («part») samler feltene som følger, og åpnes hver for seg
    det._parts = [];
    let box = det;
    for (const def of section.params) {
      if (def.type === 'part') {
        box = buildPanelPart(def.label, def.open);
        det._parts.push(box);
        det.append(box);
        continue;
      }
      const ctrl = buildControl(def, () => state.globals[def.key], (v) => {
        onGlobalChange(def.key, v);
        refreshGlobalRelevance();
      });
      globalControls.set(def.key, ctrl);
      if (def.key && def.type !== 'heading') addFavStar(ctrl, def.key);
      box.append(ctrl);
      if (def.key === 'layerDistribution') box.append(buildPenColorSection());
      if (def.key === 'shapeType') box.append(buildCustomShapeRow());
      if (def.key === 'signatureSource') box.append(buildSignatureRow());
      if (def.key === 'penInkMeters') box.append(buildPenUsageList());
      if (def.key === 'showPenUpTravel') box.append(buildTravelStatus());
      if (def.key === 'showNodes') box.append(buildMarksOffRow());
      if (def.key === 'handParts') box.append(buildHandRow());
      if (def.key === 'simMode') box.append(buildSimRow());
    }
    const rs = document.createElement('button');
    rs.type = 'button';
    rs.className = 'link section-reset';
    rs.textContent = '↺ Nullstill seksjonen';
    rs.addEventListener('click', () => {
      const defs = freshGlobals();
      for (const def of section.params) if (def.key && def.key in defs) setGlobal(def.key, defs[def.key]);
      // Feltene for hånden går tilbake til hånden som er valgt, ikke til en annen hånd
      const hand = handPreset(state.globals.handStyle);
      for (const def of section.params) if (def.key in hand) setGlobal(def.key, hand[def.key]);
      if (section.params.some((d) => d.key === 'fillShow')) linkFill();
      if (section.params.some((d) => d.key === 'advSource')) syncShade('globals');
      if (section.params.some((d) => d.key === 'shapeType')) state.globals.customShape = null;
      if (section.params.some((d) => d.key === 'layerDistribution')) {
        state.globals.penColors = [];
        state.globals.penWidths = [];
      }
      applyPenColors();
      saveState();
      scheduleRecompute();
    });
    det.append(rs);
    if (section.title === 'Filnavn') {
      const help = document.createElement('p');
      help.className = 'muted filename-help';
      help.innerHTML = 'Felt du kan bruke: <code>{algoritme}</code> <code>{stil}</code> <code>{format}</code> <code>{retning}</code> <code>{seed}</code> <code>{dato}</code> <code>{tid}</code> <code>{lag}</code> <code>{navn}</code> (lagret oppsett), <code>{tittel}</code>, <code>{år}</code>, <code>{penn}</code>, <code>{papir}</code> og <code>{id}</code>. Tomme felt hoppes over. Velg «Egen mal» for å skrive din egen.';
      const prev = document.createElement('p');
      prev.id = 'filename-preview';
      prev.className = 'filename-preview';
      const mod = document.createElement('p');
      mod.className = 'muted';
      mod.textContent = 'Algoritmen er alltid med i filnavnet, og arten eller typen når den er valgt. Blir navnet langt, forkortes alt annet først. Lim inn et filnavn i søkefeltet på hovedsiden for å finne algoritmen igjen.';
      const text = document.createElement('div');
      text.append(mod, help);
      det.insertBefore(explainBox(text), rs);
      det.insertBefore(prev, rs);
      det.addEventListener('toggle', updateFilenamePreview);
    }
    if (section.title === 'Papir & layout')
      det.insertBefore(buildKeyProfileBox({ store: paperStore, id: 'paper', title: 'Mine papirformater', placeholder: 'Navn, for eksempel «Mitt A4 med 15 mm marg»', saveText: 'Lagre papiret', saveTitle: 'Lagrer format, retning, marger og papirtype', filePrefix: 'papir' }), det.querySelector('.field') || rs);
    if (section.title === 'Avansert skyggelegging') {
      // Sier fra når tegningen ikke har noe å legge skygge på
      const note = document.createElement('p');
      note.id = 'shade-note';
      note.className = 'pen-notes';
      note.hidden = true;
      note.textContent = 'Fant ingen flater å legge skygge på. Velg «Hele tegneområdet», eller en form under «Form».';
      det.insertBefore(note, det.querySelector('.field')?.nextSibling || rs);
      det.insertBefore(buildShadeIdeasRow(), det.querySelector('.field'));
    }
    if (section.params.some((d) => d.key === 'penType')) {
      const dip = globalControls.get('dipEnabled').parentElement;
      const pn = document.createElement('p');
      pn.id = 'pen-notes';
      pn.className = 'pen-notes';
      pn.hidden = true;
      det._parts[0].before(pn); // rådene om pennen skal synes uansett hvilken del som er åpen
      const fit = document.createElement('button');
      fit.type = 'button';
      fit.className = 'link dip-fit';
      fit.textContent = '⇲ Gjør plass til karene i margen';
      fit.title = 'Øker margen på siden der karene står, så de får plass utenfor tegningen';
      fit.addEventListener('click', () => {
        const g = state.globals;
        const side = { top: 'marginTopMm', bottom: 'marginBottomMm', left: 'marginLeftMm', right: 'marginRightMm' }[g.dipWellPlacement];
        if (!side) return;
        if (g.linkMargins) setGlobal('linkMargins', false);
        setGlobal(side, Math.min(120, (g.dipWellSizeMm ?? 30) + 10));
        saveState();
        scheduleRecompute();
      });
      dip.append(fit);
      const clean = document.createElement('button');
      clean.type = 'button';
      clean.className = 'link dip-clean';
      clean.id = 'btn-clean-brush';
      clean.textContent = '⬇ Last ned rengjøringsfil (vasker penselen i vannkaret)';
      clean.title = 'En egen kort SVG som rører penselen rundt i vannkaret, stryker av og er ferdig. Plott den mellom øktene.';
      clean.addEventListener('click', () => {
        const paper = result?.paper;
        if (!paper) return;
        const { layers } = cleaningLayers(state.globals, paper, state.globals.dipRepeats ?? 3);
        if (!layers.length) return;
        const svg = exportSVG({ layers, paper, penWidthMm: state.globals.penWidthMm, background: null, meta: { title: documentTitle(tr('Rengjøring av penselen')), app: 'UrticaOpenPlot' } });
        saveFile(documentFile(tr('Rengjøring av penselen'), '', 'svg'), new Blob([svg], { type: 'image/svg+xml' }), 'image/svg+xml');
      });
      dip.append(clean);
      dip.append(buildKeyProfileBox({ store: brushStore, id: 'brush', title: 'Mine pensler og dyppepenner', placeholder: 'Navn på penselen', saveText: 'Lagre penselen', saveTitle: 'Lagrer penntype, bredde, dypping, bevegelse i karet og fart', filePrefix: 'pensel' }));
      const profile = buildProfileSection();
      det._parts.push(profile);
      det.insertBefore(profile, rs);
    }
    if (section === EXPORT_SECTION) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btn-export-other';
      btn.className = 'primary export-other';
      btn.textContent = 'Last ned i valgt format';
      btn.addEventListener('click', () => (state.globals.exportFormat === 'pdf' ? downloadOther() : checkFirst(() => downloadOther())));
      // Knappen for samlet nedlasting legges under avkrysningene for formatene
      const all = document.createElement('button');
      all.type = 'button';
      all.id = 'btn-export-bundle';
      all.className = 'primary export-other';
      all.textContent = 'Last ned valgte formater samlet (zip)';
      all.addEventListener('click', () => downloadBundle());
      const series = document.createElement('button');
      series.type = 'button';
      series.id = 'btn-export-series';
      series.className = 'export-other';
      series.textContent = 'Serie: 10 varianter med ulik seed (zip)';
      series.title = 'Lager ti SVG-filer med seed, seed + 1, … og samler dem i én zip, med et oversiktsark i PNG';
      series.addEventListener('click', () => downloadSeries(10, series));
      det.append(btn);
      det.append(all);
      det.append(series);
    }
    if (section.title === 'Sømløst mønster') det.insertBefore(buildTileRow(), rs);
    if (section === MAKER_SECTION) buildMakerControls(det);
    if (section.title === 'Plotter-optimalisering') {
      const ns = document.createElement('p');
      ns.id = 'node-status';
      ns.className = 'muted node-status';
      const os = document.createElement('p');
      os.id = 'one-line-status';
      os.className = 'muted node-status';
      os.hidden = true;
      det.append(os, ns);
    }
    byTitle.set(section.title, det);
  });
  arrangeThemes(root, byTitle);
  document.getElementById('gen-section').after(buildFavSection());
  refreshGlobalRelevance();
}

/** Panelet i to nivåer (Urtica 25. des.): temaer med blå overskrift, og seksjonene under hvert tema.
 *  Det viktigste står øverst; lagrede oppsett står nederst. */
const PANEL_THEMES = [
  { id: 'paper', title: 'Papir og penn', sections: ['Papir & layout', 'Penner og lag', 'Harmoniske proporsjoner'] },
  { id: 'lines', title: 'Form, streker og fyll', sections: ['Form (avgrens mønsteret)', 'Konform bøyning', 'Streker: forstyrrelser, hjørner og noder', 'Fyll og skravering', 'Avansert skyggelegging'] },
  { id: 'hand', title: 'Håndtegnet uttrykk', sections: ['Velg hånd', 'Hånden: strekens liv', 'Hånden: hjørner og ender', 'Hånden: luft og gjentakelser', 'Hånden: krøller og påfunn'] },
  { id: 'seamless', title: 'Sømløse mønstre', sections: ['Sømløst mønster'] },
  { id: 'frame', title: 'Ramme, signatur og kopier', sections: ['Ramme & merker', 'Signatur', 'Flere kopier på arket'] },
  { id: 'plot', title: 'Plotting og eksport', sections: ['Plotter-optimalisering', 'Kontroll før nedlasting', 'Filnavn', 'Eksport til andre formater', 'Eksperimentelt: andre makerspace-maskiner'] },
  { id: 'help', title: 'Hjelp og program', ids: ['faq-section', 'theme-section', 'privacy-section', 'feedback-section', 'offline-section', 'credits-section'] },
  { id: 'save', title: 'Lagring og deling', ids: ['preset-section'] },
];
function arrangeThemes(root, byTitle) {
  const placed = new Set();
  for (const t of PANEL_THEMES) {
    const box = document.createElement('section');
    box.className = 'theme';
    box.id = `theme-${t.id}`;
    const h = document.createElement('h2');
    h.className = 'theme-head';
    h.textContent = t.title;
    box.append(h);
    for (const title of t.sections || []) {
      const det = byTitle.get(title);
      if (!det) continue;
      box.append(det);
      placed.add(title);
    }
    for (const id of t.ids || []) {
      const el = document.getElementById(id);
      if (el) box.append(el);
    }
    root.append(box);
  }
  // Seksjoner som ikke står i listen, havner under «Papir og penn» så ingenting forsvinner
  for (const [title, det] of byTitle) if (!placed.has(title)) document.getElementById('theme-paper').append(det);
}

// ---------------------------------------------------------------- favoritter (★)
const FAV_KEY = 'penplotter-generator:favorites:v1';
const favControls = new Map();
function readFavs() {
  try {
    const v = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function writeFavs(list) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(list));
  } catch {
    /* ikke lagret */
  }
}
function addFavStar(ctrl, key) {
  const star = document.createElement('span');
  star.className = 'fav-star';
  star.setAttribute('role', 'button');
  star.tabIndex = 0;
  const paint = () => {
    const on = readFavs().includes(key);
    star.textContent = on ? '★' : '☆';
    star.title = on ? 'Fjern fra favoritter' : 'Legg til i favoritter (vises øverst)';
    star.classList.toggle('on', on);
  };
  paint();
  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const list = readFavs();
    const i = list.indexOf(key);
    if (i >= 0) list.splice(i, 1);
    else list.push(key);
    writeFavs(list);
    for (const s of document.querySelectorAll(`.fav-star[data-fav="${key}"]`)) s._paint?.();
    const old = document.getElementById('fav-section');
    const open = old?.open;
    const fresh = buildFavSection();
    if (old) old.replaceWith(fresh);
    refreshMapLock();
    if (open || i < 0) fresh.open = true;
  };
  star.dataset.fav = key;
  star._paint = paint;
  star.addEventListener('click', toggle);
  star.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') toggle(e);
  });
  ctrl.firstChild?.after(star);
}
function buildFavSection() {
  favControls.clear();
  const det = document.createElement('details');
  det.className = 'group fav-section';
  det.id = 'fav-section';
  const sum = document.createElement('summary');
  sum.textContent = '★ Favoritter';
  det.append(sum);
  const keys = readFavs();
  const defs = new Map(GLOBAL_SECTIONS.flatMap((sec) => sec.params).filter((d) => d.key).map((d) => [d.key, d]));
  let n = 0;
  for (const key of keys) {
    const def = defs.get(key);
    if (!def) continue;
    const ctrl = buildControl(def, () => state.globals[key], (v) => {
      globalControls.get(key)?._set?.(v);
      onGlobalChange(key, v);
      refreshGlobalRelevance();
    });
    favControls.set(key, ctrl);
    addFavStar(ctrl, key);
    det.append(ctrl);
    n++;
  }
  if (!n) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'Trykk ☆ ved en innstilling for å samle den her.';
    det.append(p);
  }
  return det;
}

const globalSections = [];
let uiLevel = getUiLevel();
const beginner = () => uiLevel === 'beginner';
// Seksjoner der brukeren har trykket «vis alle» i enkel visning (gjelder til siden lastes på nytt)
const revealed = new Set();
const FIELDS_HIDDEN = [(n) => (n === 1 ? '1 innstilling er skjult – vis den' : `${n} innstillinger er skjult – vis alle`), 'Vis færre innstillinger'];
const SECTIONS_HIDDEN = [(n) => (n === 1 ? '1 seksjon er skjult – vis den' : `${n} seksjoner er skjult – vis alle`), 'Vis færre seksjoner'];

/** Knappen nederst i en seksjon som sier hvor mye enkel visning skjuler, og viser det. */
function paintLevelMore(box, n, [more, less], refresh) {
  let btn = box.querySelector(':scope > .level-more');
  const open = beginner() && revealed.has(box);
  if (!btn) {
    if (!n && !open) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'link level-more';
    btn.addEventListener('click', () => {
      if (!revealed.delete(box)) revealed.add(box);
      refresh();
    });
    box.append(btn);
  }
  btn.hidden = !n && !open;
  btn.setAttribute('aria-expanded', String(open));
  const text = open ? less : more(n);
  if (btn._text !== text) btn.textContent = btn._text = text;
}

/** Valglister som følger verktøyet: «Innstilling som endres» viser tallene som gjelder nå. */
function refreshDynamicSelects() {
  let defs = null;
  for (const [key, wrap] of globalControls) {
    if (wrap._def?.dynamic !== 'ranges') continue;
    if (!defs) {
      const seen = new Set();
      defs = state.stack
        .map((e, i) => (i === state.activeLayer ? { ...e, generatorId: state.generatorId, params: currentParams() } : e))
        .filter((e) => e.enabled !== false)
        .flatMap((e) => changeable({ generator: getGenerator(e.generatorId), params: e.params })).filter((d) => !seen.has(d.key) && seen.add(d.key));
    }
    const input = wrap.querySelector('select');
    const list = [...wrap._def.options.map((o) => [o, wrap._def.labels[o]]), ...defs.map((d) => [d.key, d.label])];
    const sig = JSON.stringify(list);
    if (wrap._list !== sig) {
      wrap._list = sig;
      input.replaceChildren(...list.map(([v, text]) => Object.assign(document.createElement('option'), { value: v, textContent: text })));
    }
    // Finnes ikke innstillingen i dette verktøyet, vises det som brukes i stedet
    const want = String(state.globals[key]);
    input.value = list.some(([v]) => v === want) ? want : wrap._def.options[0];
  }
}

function refreshGlobalRelevance() {
  refreshDynamicSelects();
  for (const det of globalSections) {
    const whole = !!det._section?.advanced;
    const hide = beginner() && !whole ? (d) => isAdvanced(d) : null;
    let n = 0;
    for (const root of [det, ...det._parts]) n += refreshRelevance(root, state.globals, revealed.has(det) ? null : hide);
    det.classList.toggle('level-hidden', whole && beginner() && !revealed.has(det.parentElement));
    paintLevelMore(det, hide ? n : 0, FIELDS_HIDDEN, refreshGlobalRelevance);
  }
  // Hele seksjoner som er skjult, meldes nederst i temaet de hører til
  for (const id of ['map-place', 'map-text', 'map-params']) refreshRelevance(document.getElementById(id), state.globals);
  const boxes = new Set(globalSections.filter((d) => d._section?.advanced && d.parentElement).map((d) => d.parentElement));
  for (const box of boxes) paintLevelMore(box, box.querySelectorAll(':scope > details.level-hidden').length, SECTIONS_HIDDEN, refreshGlobalRelevance);
  const fit = document.querySelector('.dip-fit');
  if (fit) fit.hidden = !state.globals.dipEnabled || state.globals.dipWellPlacement === 'custom';
}

/** Enkel visning (nybegynner) eller alle innstillinger. */
function applyUiLevel(level) {
  uiLevel = level;
  setUiLevel(level);
  document.body.classList.toggle('ui-beginner', level === 'beginner');
  for (const b of document.querySelectorAll('[data-uilevel]')) b.setAttribute('aria-pressed', String(b.dataset.uilevel === level));
  refreshGlobalRelevance();
  refreshGenRelevance();
}
function bindUiLevel() {
  for (const b of document.querySelectorAll('[data-uilevel]')) b.addEventListener('click', () => applyUiLevel(b.dataset.uilevel));
  applyUiLevel(uiLevel);
}

/** Hjelpetekster under innstillingene: kan skjules for et mer kompakt panel. Huskes på enheten. */
/** ❔ øverst åpner eller lukker alle forklaringene, unntatt «Om algoritmen», som bare lukkes. */
function bindHelpToggle() {
  const btn = document.getElementById('btn-help-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    allHelpOpen = !allHelpOpen;
    btn.setAttribute('aria-pressed', String(allHelpOpen));
    btn.title = allHelpOpen ? 'Skjul alle forklaringene' : 'Vis alle forklaringene';
    for (const b of document.querySelectorAll('.help-btn')) b._setOpen(allHelpOpen);
    // «Om algoritmen» åpnes bare med et trykk på den selv
    for (const d of document.querySelectorAll('details.explain')) d.open = allHelpOpen && d.id !== 'about-algo';
  });
}

/** Søk i innstillingene: viser bare feltene som passer, og åpner seksjonene de står i. */
function bindSettingsSearch() {
  const input = document.getElementById('settings-search');
  if (!input) return;
  const status = document.getElementById('settings-search-status');
  let opened = null;
  const themes = () => [...document.querySelectorAll('#global-params > .theme')];
  const others = () => [document.getElementById('fav-section'), ...document.querySelectorAll('#global-params > .theme > details')].filter((d) => d && !globalSections.includes(d));
  const run = () => {
    const q = input.value.trim().toLowerCase();
    const panel = document.getElementById('panel');
    const fields = [...panel.querySelectorAll('#gen-params .field[data-key], #global-params .field[data-key]')];
    const groups = [document.getElementById('gen-section'), ...globalSections];
    document.body.classList.toggle('searching', !!q);
    const parts = globalSections.flatMap((g) => g._parts);
    if (!q) {
      for (const f of fields) f.classList.remove('search-miss');
      for (const g of [...groups, ...parts, ...themes(), ...others()]) g.classList.remove('search-miss');
      if (opened) for (const [g, was] of opened) g.open = was;
      opened = null;
      if (status) status.textContent = '';
      return;
    }
    if (!opened) opened = [...groups, ...parts].map((g) => [g, g.open]);
    let hits = 0;
    for (const g of groups) {
      let any = false;
      for (const f of g.querySelectorAll('[data-key].field')) {
        if (f.closest('#fav-section') && g.id !== 'fav-section') continue;
        // Navn, forklaring og valgene i nedtrekkslister, så «G-code» finner formatvalget
        const text = [...f.querySelectorAll('span, .field-help, option, .picture-grid small')].map((el) => el.textContent).join(' ');
        const ok = text.toLowerCase().includes(q) && !f.hidden;
        f.classList.toggle('search-miss', !ok);
        if (ok) {
          any = true;
          hits++;
        }
      }
      g.classList.toggle('search-miss', !any);
      g.open = any;
    }
    for (const part of parts) {
      part.open = !!part.querySelector('.field[data-key]:not(.search-miss):not([hidden])');
      part.classList.toggle('search-miss', !part.open);
    }
    // Temaer og seksjoner uten treff tas bort, så treffene står rett under søkefeltet
    for (const g of others()) g.classList.add('search-miss');
    for (const t of themes()) t.classList.toggle('search-miss', !t.querySelector('.field[data-key]:not(.search-miss)'));
    if (status) status.textContent = hits ? `${hits} treff` : 'Ingen treff';
    // Ingen innstilling heter slik, men kartet er i bruk: kanskje det er et sted (f.eks. «Bergen»)
    const mapSec = document.getElementById('map-section');
    if (!hits && status && mapSec && !mapSec.hidden && q.length >= 2) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'link';
      btn.textContent = 'Søk etter stedet';
      btn.addEventListener('click', () => {
        const ms = document.getElementById('map-search');
        ms.value = input.value.trim();
        input.value = '';
        run();
        mapSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        searchMap();
      });
      status.replaceChildren('Ingen treff. ', btn);
    }
  };
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      run();
    }
  });
}

function onGlobalChange(key, value) {
  const was = state.globals[key];
  state.globals[key] = value;
  if (key in FILL_DEFAULTS) ownFillChanged(key, value, was);
  if (key.startsWith('adv')) advShadeChanged(key, value, was);
  syncSharedFill(key);
  if (/^fxCenter[XY]Pct$/.test(key)) showFocusCross({ key, type: 'range', min: 0 }, value, state.globals);
  favControls.get(key)?._set?.(value);
  zoomControls.get(key)?._set?.(value);
  if (key === 'handStyle') useHand(handPreset(value));
  if (key === 'fileNamePreset' && value !== 'custom' && FILENAME_PRESETS[value]) setGlobal('fileNameTemplate', FILENAME_PRESETS[value]);
  if (key === 'fileNameTemplate' || key === 'fileNamePreset' || key === 'fileTitle' || key === 'designVersions') updateFilenamePreview();
  if (key === 'layerCount') refreshGenRelevance();
  if (/^fx[123]Type$/.test(key) || key === 'fillDensityVariation' || key === 'fillShow') updateImagePanelVisibility();

  if (key === 'paperType' && PAPER_TYPES[value]?.color) setGlobal('paperBackground', PAPER_TYPES[value].color);
  if (key === 'penInkMeters') updateStats();
  if (key === 'penType') {
    const t = PEN_TYPES[value];
    if (t?.width) setGlobal('penWidthMm', t.width);
    if (t?.minStroke != null) setGlobal('penMinStrokeMm', t.minStroke);
    if (t?.passes) setGlobal('drawTimes', t.passes > 1 ? String(t.passes) : 'auto');
    if (t?.dip) {
      setGlobal('dipEnabled', true);
      setGlobal('dipEveryMm', t.dipEvery);
      if (value === 'brush') {
        setGlobal('dipWater', true);
        setGlobal('dipSequence', 'rinse-on-layer');
      }
    } else if (value !== 'none') setGlobal('dipEnabled', false);
    if (t && t.reverse === false && state.globals.penStrokeDirection === 'any') setGlobal('penStrokeDirection', 'down');
  }
  if (key === 'orientation' || key === 'autoPaper') {
    if (key === 'orientation') setGlobal('autoPaper', false); // valgt for hånd: papiret blir liggende slik
    state.globals.paperTurnWait = false;
  }
  if (key === 'paperFormat') {
    // Standardmarg per format (A5 15, A4 20, A3 25 mm)
    const m = defaultMargin(value);
    for (const k of MARGIN_KEYS) setGlobal(k, m);
  }
  if (state.globals.linkMargins && MARGIN_KEYS.includes(key)) {
    for (const k of MARGIN_KEYS) if (k !== key) setGlobal(k, value);
  }
  if (key === 'linkMargins' && value) {
    for (const k of MARGIN_KEYS) setGlobal(k, state.globals.marginTopMm);
  }

  // Låst beskjæring: alle fire sider følger den som endres
  if (state.globals.linkCrop && CROP_KEYS.includes(key)) {
    for (const k of CROP_KEYS) if (k !== key) setGlobal(k, value);
  }
  if (key === 'linkCrop' && value) {
    const v = Math.max(...CROP_KEYS.map((k) => state.globals[k] || 0));
    for (const k of CROP_KEYS) setGlobal(k, v);
  }

  // Inverter = hvit penn på sort papir: arket blir sort og strekene hvite
  if (key === 'invert') {
    if (value) {
      if (!isDarkPaper()) state.globals.paperBeforeInvert = state.globals.paperBackground;
      setGlobal('paperBackground', 'black');
    } else if (isDarkPaper()) {
      setGlobal('paperBackground', state.globals.paperBeforeInvert || 'white');
    }
    updateLegend();
  }

  if (key === 'autoOrientation' || key.startsWith('crop') || key === 'linkCrop') applyAutoOrientation();

  // Ferdig område: midtpunkt og radius følger området
  if (key === 'mapPreset' && value !== 'custom') {
    liveMapTurn++;
    mapBeforeZoom = null;
    setGlobal('mapPlaceName', '');
    const p = getMapPreset(value);
    if (p) {
      setGlobal('mapLat', p.lat);
      setGlobal('mapLon', p.lon);
      setGlobal('radiusKm', p.radiusKm);
      setGlobal('mapScaleMode', 'radius');
    }
  }

  if (['mapPreset', 'mapLat', 'mapLon', 'radiusKm', 'mapScaleMode', 'scaleDenominator'].includes(key)) queueLiveMap();

  if (key === 'mapLocked') refreshMapLock();
  if (key === 'shapeType') renderStack();
  if ((key === 'shapeImageThreshold' || key === 'shapeImagePart') && (shapeSourceImage || shapeSourceSvg)) {
    if (shapeSourceImage) traceShapeImage();
    else if (key === 'shapeImagePart') traceShapeSvg();
    return;
  }

  if (key === 'penWidthMm') paintWidthRead();
  if (/^checkMax|^plotMachine$|^plotReach|^layerCodes$|^penWidthMm$|^splitPlotMinutes$|^paperBackground$/.test(key)) schedulePlotCheck();
  if (PREVIEW_ONLY_KEYS.has(key) && !(key === 'penWidthMm' && widthShapesLines(state.globals))) {
    saveState();
    updateLegend();
    p5inst?.redraw();
  } else {
    scheduleRecompute();
  }
}

/** Pennebredden er oftest bare utseende, men disse innstillingene lager linjer eller råd ut fra den. */
const widthShapesLines = (g) => !!g.fixThin || !!g.fixWorn || (g.fxThickMm ?? 0) > 0 || (g.fxNodeType && g.fxNodeType !== 'none') || (g.penType && g.penType !== 'none') || (g.harmony && g.harmony !== 'none') || !!g.qrOnSheet;

let relevanceQueued = false;
function setGlobal(key, value) {
  state.globals[key] = value;
  globalControls.get(key)?._set(value);
  syncSharedFill(key);
  favControls.get(key)?._set?.(value);
  zoomControls.get(key)?._set?.(value);
  if (!relevanceQueued) {
    relevanceQueued = true;
    queueMicrotask(() => {
      relevanceQueued = false;
      refreshGlobalRelevance();
    });
  }
}

// ---------------------------------------------------------------- forslag ut fra bildet

async function suggestFromImage() {
  const gen = currentGenerator();
  if (!currentImage) await ensureImage();
  if (!currentImage) throw new Error('Ingen bilde er valgt.');
  const st = analyzeImage(effectiveImage(), state.globals);
  const b = result?.paper?.boundsMm || { w: 170, h: 257 };
  const s = suggestSettings(gen, st, b);
  const params = currentParams();
  // Låste innstillinger er brukerens eget valg. Er samme verktøy lagt i flere lag, skal lagene fortsatt dele bildet likt
  const locked = keySet(state.locks, gen.meta.id);
  const shared = new Set(state.stack.length > 1 ? gen.meta.params.filter((d) => d.stackShared || d.key === 'colorIndex').map((d) => d.key) : []);
  let kept = 0;
  for (const k of Object.keys(s.params)) {
    if (locked.has(k)) {
      if (params[k] !== s.params[k]) kept++;
      delete s.params[k];
    } else if (shared.has(k)) delete s.params[k];
  }
  // Et forslag snudde forrige bilde (lyse streker på mørk bunn): neste bilde skal ikke arve det
  if (state.autoInvert && !s.globals.invert) s.globals.invert = false;
  const undo = { params: { ...params }, autoInvert: state.autoInvert, globals: Object.fromEntries(Object.keys(s.globals).map((k) => [k, state.globals[k]])) };
  if (s.globals.invert && !state.globals.invert) state.autoInvert = true;
  else if (!s.globals.invert) state.autoInvert = false;
  Object.assign(params, s.params);
  for (const [k, v] of Object.entries(s.globals)) setGlobal(k, v);
  // Hver bit og hver setning får sin egen tekstnode, så oversettelsen finner dem (Fase 12)
  const parts = ['Bildet:', describeImageBits(st).join(' · '), ...s.notes];
  if (kept) parts.push('Låste innstillinger er ikke endret.');
  // De andre bildealgoritmene: hvilke passer dette bildet best? (Urtica 25. des.)
  const ranked = rankAlgorithms(st);
  const mine = ranked.find((r) => r.id === gen.meta.id);
  const alts = ranked.filter((r) => r.id !== gen.meta.id && GENERATORS.some((g) => g.meta.id === r.id)).slice(0, 4);
  if (alts.length && (!mine || mine.score < alts[0].score - 0.15)) parts.push('Denne algoritmen passer mindre godt for dette bildet. Prøv heller en av dem under.');
  suggestion = { generatorId: gen.meta.id, imageId: currentImage?.id, parts, undo, alts };
  buildGeneratorPanel();
  scheduleRecompute();
}

function undoSuggestion() {
  if (!suggestion) return;
  const params = state.paramsByGenerator[suggestion.generatorId];
  if (params) {
    for (const k of Object.keys(params)) delete params[k];
    Object.assign(params, suggestion.undo.params);
  }
  for (const [k, v] of Object.entries(suggestion.undo.globals)) setGlobal(k, v);
  state.autoInvert = suggestion.undo.autoInvert;
  suggestion = null;
  buildGeneratorPanel();
  scheduleRecompute();
}

function buildSuggestRow(gen) {
  const wrap = document.createElement('div');
  wrap.className = 'suggest-row';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '✨ Foreslå innstillinger ut fra bildet';
  btn.addEventListener('click', () => {
    btn.disabled = true;
    btn.textContent = 'Leser bildet …';
    suggestFromImage().catch((e) => {
      btn.disabled = false;
      btn.textContent = `Kunne ikke lese bildet: ${e.message}`;
    });
  });
  wrap.append(btn);
  if (IMAGE_NEEDS[gen.meta.id]) {
    const need = document.createElement('p');
    need.className = 'muted image-need';
    need.textContent = IMAGE_NEEDS[gen.meta.id];
    wrap.append(explainBox(need));
  }
  // Fagtekster: om prikkekunst og om å forberede bildet (lukket til man åpner dem)
  if (DOT_ART_IDS.includes(gen.meta.id)) wrap.append(aboutBox(ABOUT_DOT_ART));
  if (gen.meta.usesImage) wrap.append(aboutBox(PREPARE_IMAGE));
  if (suggestion && suggestion.generatorId === gen.meta.id) {
    const note = document.createElement('p');
    note.className = 'muted suggest-note';
    appendNoteParts(note, suggestion.parts);
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'link';
    undo.textContent = 'Angre forslaget';
    undo.addEventListener('click', undoSuggestion);
    wrap.append(note, undo);
    if (suggestion.alts?.length) {
      const box = document.createElement('div');
      box.className = 'suggest-alts';
      const h = document.createElement('p');
      h.className = 'muted';
      h.textContent = 'Passer også godt for dette bildet:';
      box.append(h);
      for (const a of suggestion.alts) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'suggest-alt';
        const nm = document.createElement('strong');
        nm.textContent = getGenerator(a.id).meta.name;
        const why = document.createElement('span');
        why.textContent = a.why;
        b.append(nm, why);
        b.title = 'Bytt til denne algoritmen og foreslå innstillinger';
        b.addEventListener('click', () => {
          switchGenerator(a.id);
          document.getElementById('generator-select').value = a.id;
          suggestFromImage().catch(() => {});
        });
        box.append(b);
      }
      wrap.append(box);
    }
  }
  return wrap;
}

function updateSeedNote() {
  const el = document.getElementById('seed-note');
  if (!el) return;
  const gens = [[currentGenerator(), currentParams()], ...(state.stack.length > 1 ? enabledStack().map((e) => [getGenerator(e.generatorId), e.params || {}]) : [])];
  // Seed virker hvis minst én generator bruker den (seedless kan avhenge av innstillingene)
  const seedless = ([g, p]) => (typeof g.meta.seedless === 'function' ? g.meta.seedless({ ...defaultParams(g), ...p }) : g.meta.seedless);
  el.hidden = !gens.every(seedless);
}

const keySet = (obj, id) => new Set(obj[id] || []);
function setKey(obj, id, key, on) {
  const set = keySet(obj, id);
  if (on) set.add(key);
  else set.delete(key);
  obj[id] = [...set];
}

function heavyNote(wrap, def, v) {
  const heavy = isHeavyValue(def, v);
  wrap.classList.toggle('heavy', heavy);
  let note = wrap.querySelector('.heavy-note');
  if (heavy && !note) {
    note = document.createElement('small');
    note.className = 'heavy-note';
    note.textContent = '⚠ Krevende verdi: beregningen kan ta tid';
    wrap.append(note);
  } else if (!heavy && note) note.remove();
}

// Forrige kast (så samme oppskrift ikke kommer to ganger på rad), og hvor mange ganger programmet selv kan kaste på nytt
let lastRoll = { id: null, recipe: null };
let diceCheck = null;

/** Ble tegningen etter et kast nesten tom, en liten klatt eller svart? Da kastes terningen på nytt, høyst tre ganger. */
function rerollIfUgly(request) {
  const check = diceCheck;
  diceCheck = null;
  if (!check || request.stack || check.params !== state.paramsByGenerator[request.generatorId] || !rawResult?.paper) return false;
  if (check.left < 1 || !designProblem(singleLines(rawResult.layers), rawResult.paper.boundsMm)) return false;
  rollDice(check.left - 1);
  return true;
}

/** Terningen: et nytt design fra oppskriftene i core/diceRecipes.js. Låste og egne endringer beholdes. */
function rollDice(retries = 3) {
  const gen = currentGenerator();
  const id = gen.meta.id;
  const keep = new Set([...keySet(state.locks, id), ...keySet(state.userSet, id)]);
  const hidden = beginner() && !revealed.has(document.getElementById('gen-params')) ? advancedKeys(gen.meta) : new Set();
  const rule = state.globals.propDice !== false && state.globals.propRule && state.globals.propRule !== 'none' ? state.globals.propRule : null;
  const avoid = lastRoll.id === id ? lastRoll.recipe : null;
  // En opplastet skrift er brukerens eget valg, også når den ble valgt av opplastingen
  if (currentParams().fontStyle === 'uploaded') keep.add('fontStyle');
  const res = harmonize(gen.meta, currentParams(), { keep, hidden, rule, avoid });
  lastRoll = { id, recipe: res.recipe };
  diceCheck = { params: res.params, left: retries };
  // Et nytt design viser alle lagene sine, med likt fyll i alle feltene
  delete res.params.removedLayers;
  delete state.globals.areaFills;
  state.paramsByGenerator[id] = res.params;
  forgetCheckFixes();
  buildGeneratorPanel();
  const note = document.getElementById('dice-note');
  if (note) {
    const kept = keep.size ? ` ${keep.size} innstilling${keep.size === 1 ? '' : 'er'} du har låst eller endret, ble beholdt.` : '';
    note.textContent = `Nye innstillinger${res.preset ? ` med stilen «${gen.meta.params.find((d) => d.preset)?.labels?.[res.preset] || res.preset}»` : ''}.${kept}`;
  }
  scheduleRecompute();
}

// Egne startpunkter per algoritme («mitt standardoppsett»), lagret i nettleseren
const USER_DEFAULTS_KEY = 'penplotter-generator:userdefaults:v1';
function readUserDefaults() {
  try {
    const v = JSON.parse(localStorage.getItem(USER_DEFAULTS_KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function userDefaultFor(id) {
  return readUserDefaults()[id] || null;
}
function setUserDefault(id, params) {
  const all = readUserDefaults();
  if (params) all[id] = params;
  else delete all[id];
  try {
    localStorage.setItem(USER_DEFAULTS_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
/** Standardverdier for algoritmen: mitt eget standardoppsett hvis det finnes, ellers appens. */
function startParams(gen) {
  const mine = { ...(userDefaultFor(gen.meta.id) || {}) };
  if (gen.meta.sharedFill) moveKnotFill([mine], {});
  return knownPlaces({ ...defaultParams(gen), ...mine }, gen.meta.params);
}

function resetGenerator() {
  const gen = currentGenerator();
  state.paramsByGenerator[gen.meta.id] = startParams(gen);
  if (gen.meta.sharedFill) {
    // Fyllvalgene i panelet nullstilles også, siden de vises her
    const defs = defaultGlobals();
    for (const k of SHARED_FILL_KEYS) setGlobal(k, defs[k]);
    updateImagePanelVisibility();
  }
  if (OWN_FILLS[gen.meta.id] && ownFillLinked(state.globals)) for (const [k, v] of Object.entries(FILL_DEFAULTS)) setGlobal(k, v);
  state.locks[gen.meta.id] = [];
  state.userSet[gen.meta.id] = [];
  buildGeneratorPanel();
  scheduleRecompute();
}

const PLACEMENT_KEYS = new Set(PLACEMENT_PARAMS.map((d) => d.key));

// Veien tilbake fra en mal (et utgangspunkt i «Kom i gang» eller et lagret oppsett): { kind, snap, userSet, after }.
let templateBack = null;

/** Tegningen som brukeren har valgt den. Det aktive laget i stabelen følger først etter neste beregning, så det holdes utenfor. */
const templateSignature = () =>
  JSON.stringify([state.generatorId, currentParams(), state.globals, state.activeLayer, state.stack.map((e, i) => (i === state.activeLayer ? e.generatorId : e))]);

/** Bruker en mal og husker tegningen fra før. Prøves flere maler etter hverandre uten endringer, huskes den første. */
function useTemplate(kind, apply) {
  const snap = snapState();
  const browsing = templateBack?.kind === kind && templateBack.after === templateSignature();
  const before = browsing ? templateBack : { kind, snap, userSet: JSON.stringify(state.userSet) };
  templateBack = before;
  apply();
  before.after = templateSignature();
  showTemplateBack();
}

/** Tilbake til tegningen fra før malen ble valgt. Kan angres med «Angre». */
function leaveTemplate() {
  const from = templateBack;
  if (!from) return;
  templateBack = null;
  clearTimeout(history.timer);
  pushPast(snapState());
  state.userSet = JSON.parse(from.userSet);
  restoreSnapshot(from.snap, { withKept: false }); // designene i plakaten blir liggende til den neste
  if (from.kind === 'preset') {
    document.getElementById('preset-select').value = '';
    presetStatus('');
  }
  showTemplateBack();
}

function showTemplateBack() {
  document.getElementById('btn-preset-back').hidden = templateBack?.kind !== 'preset';
  document.getElementById('btn-poster-back').hidden = templateBack?.kind !== 'poster' || state.generatorId !== 'poster';
  const start = document.querySelector('#gen-section .start-box .template-back');
  if (start) start.hidden = templateBack?.kind !== `start:${state.generatorId}`;
}

/** «Kom i gang»: ferdige utgangspunkt med ett trykk (bare algoritmer som har meta.starts). */
function pickStart(gen, start) {
  const id = gen.meta.id;
  useTemplate(`start:${id}`, () => {
    Object.assign(currentParams(), applyStart(gen.meta, currentParams(), start, keySet(state.locks, id), PLACEMENT_KEYS));
    state.userSet[id] = [];
    syncActiveLayer();
    restPaper();
    buildGeneratorPanel();
    scheduleRecompute();
  });
}

/** Et valg kan gi et eget utgangspunkt (f.eks. superellipse = ett avrundet kvadrat); låste verdier står. */
function applyOnPick(gen, params, def, v) {
  const locked = keySet(state.locks, gen.meta.id);
  for (const [k, val] of Object.entries(def.onPick[v])) {
    if (locked.has(k)) continue;
    // Tekst som brukeren har skrevet selv, byttes aldri ut av en mal
    const pd = gen.meta.params.find((d) => d.key === k);
    if (pd?.type === 'text') {
      const known = [pd.default, ...Object.values(def.onPick).map((o) => o[k])].filter((x) => x != null);
      if (!known.includes(params[k]) && !known.map((x) => tr(x)).includes(params[k])) continue;
      params[k] = tr(val);
      continue;
    }
    // { min: 6 } hever tallet, men lar et høyere tall stå
    params[k] = val?.min != null ? Math.max(params[k], val.min) : val;
  }
}

/** Nivå fire i velgeren: samme virkning som å velge varianten i feltet i panelet. */
function pickVariant(v) {
  const gen = currentGenerator();
  if (v.start) return pickStart(gen, v.start);
  const params = currentParams();
  const def = gen.meta.params.find((d) => d.key === v.key);
  Object.assign(params, variantParams(gen.meta, params, v));
  setKey(state.userSet, gen.meta.id, v.key, true);
  if (def.preset && gen.meta.presets?.[v.value]) Object.assign(params, gen.meta.presets[v.value]);
  else if (def.onPick?.[v.value]) applyOnPick(gen, params, def, v.value);
  syncActiveLayer();
  restPaper();
  buildGeneratorPanel();
  updateImagePanelVisibility();
  scheduleRecompute();
}

function buildStartRow(gen) {
  const id = gen.meta.id;
  const box = document.createElement('div');
  box.className = 'brush-box start-box';
  const head = document.createElement('div');
  head.className = 'param-heading';
  head.textContent = 'Kom i gang';
  const row = document.createElement('div');
  row.className = 'brush-row';
  // Har tegningen mange utgangspunkt (meta.startsShown), ligger resten i en lukket boks
  const shown = gen.meta.startsShown ?? gen.meta.starts.length;
  const moreRow = row.cloneNode();
  gen.meta.starts.forEach((start, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = startLatin(gen.meta, start);
    b.addEventListener('click', () => pickStart(gen, start));
    (i < shown ? row : moreRow).append(b);
  });
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'back-btn template-back';
  back.textContent = '‹ Tilbake til det du hadde';
  back.hidden = templateBack?.kind !== `start:${id}`;
  back.addEventListener('click', leaveTemplate);
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = 'Velg et utgangspunkt, og endre det du vil i feltene under. «Alle innstillinger» har de samme feltene og alle de andre.';
  box.append(head, row, ...(moreRow.childElementCount ? [explainBox(moreRow, 'Flere ferdige oppsett')] : []), back, explainBox(hint));
  return box;
}

function buildDiceRow() {
  const row = document.createElement('div');
  row.className = 'dice-row';
  const dice = document.createElement('button');
  dice.type = 'button';
  dice.className = 'dice-btn';
  dice.textContent = '🎲 Tilfeldig design';
  dice.title = 'Nye, harmoniske innstillinger. Det du har låst (🔒) eller endret selv, beholdes.';
  dice.addEventListener('click', () => rollDice());
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = '↺ Nullstill';
  reset.title = 'Tilbake til standardinnstillingene for denne algoritmen';
  reset.addEventListener('click', resetGenerator);
  const forget = document.createElement('button');
  forget.type = 'button';
  forget.className = 'link';
  forget.textContent = 'Glem mine endringer';
  forget.title = 'Terningen kan da endre alt som ikke er låst';
  forget.addEventListener('click', () => {
    state.userSet[state.generatorId] = [];
    buildGeneratorPanel();
    saveState();
  });
  const note = document.createElement('p');
  note.id = 'dice-note';
  note.className = 'muted dice-note';
  const n = keySet(state.userSet, state.generatorId).size + keySet(state.locks, state.generatorId).size;
  note.textContent = n ? `Terningen beholder ${n} innstilling${n === 1 ? '' : 'er'} du har låst eller endret (merket med prikk).` : 'Trykk 🔒 ved en innstilling for å låse den.';
  // Mitt standardoppsett for denne algoritmen
  const mine = document.createElement('button');
  mine.type = 'button';
  mine.className = 'link';
  mine.id = 'btn-user-default';
  const hasMine = !!userDefaultFor(state.generatorId);
  mine.textContent = hasMine ? 'Glem mitt standardoppsett' : 'Lagre som mitt standardoppsett';
  mine.title = hasMine ? '«Nullstill» går da tilbake til appens standard' : '«Nullstill» går da tilbake til disse innstillingene i stedet for appens standard';
  mine.addEventListener('click', () => {
    const id = state.generatorId;
    if (userDefaultFor(id)) setUserDefault(id, null);
    else {
      const { layerCount, ...params } = currentParams();
      setUserDefault(id, params);
    }
    buildGeneratorPanel();
  });
  reset.title = hasMine ? 'Tilbake til mitt standardoppsett for denne algoritmen' : reset.title;
  row.append(dice, reset, forget, mine, note);
  return row;
}

/** Sammenleggbar fagtekst med lenker til kildene. */
function aboutBox({ title, items }) {
  const d = document.createElement('details');
  d.className = 'about-box';
  const sm = document.createElement('summary');
  sm.textContent = title;
  d.append(sm);
  const ul = document.createElement('ul');
  for (const [text, link] of items) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = text;
    li.append(span);
    if (link) {
      const a = document.createElement('a');
      a.href = link[1];
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = link[0];
      li.append(' ', a);
    }
    ul.append(li);
  }
  d.append(ul);
  return d;
}

/** «Slik bruker du den» i «Om algoritmen». Trinnene regnes ut (core/toolHelp.js), så nye algoritmer får dem også. */
function paintHowTo(gen = currentGenerator()) {
  const root = document.getElementById('generator-how');
  if (!root) return;
  const { source, fields } = howToUse(gen, currentParams(), needsImage(gen, currentParams()));
  const head = document.createElement('strong');
  head.textContent = 'Slik bruker du den';
  const ol = document.createElement('ol');
  const step = (text) => {
    const li = document.createElement('li');
    const s = document.createElement('span');
    s.textContent = text;
    li.append(s);
    ol.append(li);
    return li;
  };
  if (source) step(source);
  if (fields.length) {
    const li = step('Prøv disse innstillingene først:');
    li.append(' ');
    for (const f of fields) {
      const s = document.createElement('span');
      s.className = 'how-field';
      s.textContent = f;
      li.append(s);
    }
  }
  step('Trykk på terningen for å få et tilfeldig forslag.');
  root.replaceChildren(head, ol);
}

/** «?» på tegningen: hva knappene som vises nå, gjør. Teksten er knappens egen title, som ikke kan leses på en berøringsskjerm. */
let helpButtons = []; // knappene forklaringen viser; på mobil skjules de når vinduet åpnes
function fillStageHelp() {
  const list = document.getElementById('stage-help-list');
  list.replaceChildren();
  const seen = new Set();
  for (const b of helpButtons) {
    const text = b.dataset.tip || b.title;
    const name = b.textContent.trim();
    if (!text || seen.has(name)) continue;
    seen.add(name);
    const dt = document.createElement('dt');
    dt.textContent = name;
    const dd = document.createElement('dd');
    dd.textContent = text;
    list.append(dt, dd);
  }
}

function bindStageHelp() {
  const dlg = document.getElementById('stage-help');
  document.getElementById('btn-stage-help')?.addEventListener('click', () => {
    helpButtons = [...document.querySelectorAll('#stage-tools button')].filter((b) => b.id !== 'btn-stage-help' && b.getClientRects().length);
    fillStageHelp();
    dlg.showModal();
  });
  document.getElementById('btn-stage-help-close')?.addEventListener('click', () => dlg.close());
  dlg?.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
}

function buildGeneratorPanel() {
  linkFill();
  syncShade();
  if (fillBoxGen !== state.generatorId) queueMicrotask(renderFillLayers);
  updateSeedNote();
  const gen = currentGenerator();
  const id = gen.meta.id;
  document.getElementById('gen-title').textContent = gen.meta.name;
  updateStageTitle();
  paintAlgoCard();
  paintGenFav();
  refreshPresetNameSuggestion();
  const desc = document.getElementById('generator-desc');
  if (desc) desc.textContent = DESCRIPTIONS[id] || '';
  paintHowTo(gen);
  // Lukket igjen for hver ny algoritme, også når den forrige sto åpen
  const about = document.getElementById('about-algo');
  if (about && about.dataset.gen !== id) {
    about.open = false;
    about.dataset.gen = id;
  }
  const cred = document.getElementById('generator-credits');
  if (cred) {
    cred.innerHTML = '';
    const list = creditsFor(id);
    if (list.length) {
      cred.append('Bygger på: ');
      list.forEach((c, i) => { if (i) cred.append(' · '); cred.append(creditLink(c)); });
    }
    if (MOTIF_EXAMPLES[id]) {
      cred.append(document.createElement('br'), document.createElement('br'), EXAMPLES_INTRO);
      for (const c of MOTIF_EXAMPLES[id]) cred.append(document.createElement('br'), '• ', creditLink(c));
    }
  }
  const root = document.getElementById('gen-params');
  parkUploads();
  root.innerHTML = '';
  sharedFillControls.clear();
  genControls.clear();
  if (gen.meta.starts) root.append(buildStartRow(gen));
  root.append(buildDiceRow());
  if (needsImage(gen, currentParams()) && !gen.meta.readsRawImage) root.append(buildSuggestRow(gen));
  if (gen.meta.suggestGlobals) root.append(buildSuggestGlobalsRow(gen));
  const params = currentParams();
  const locks = keySet(state.locks, id);
  const userSet = keySet(state.userSet, id);
  for (const def of gen.meta.params) {
    if (gen.meta.sharedFill && gen.meta.sharedFill.before === def.key) root.append(...buildSharedFill(gen.meta.sharedFill));
    if (gen.meta.sharedHand && def === PLACEMENT_PARAMS[0]) root.append(...buildSharedHand());
    if (def.hidden) continue;
    const ctrl = buildControl(def, () => params[def.key], (v) => {
      const filled = ownFillOn(id, params);
      params[def.key] = v;
      // Innstillinger som må være like i alle lag av samme slag (fargelagene deler bildet mellom seg)
      if (def.stackShared) for (const e of state.stack) if (e.generatorId === id) e.params[def.key] = v;
      if (def.key === 'colorIndex') renderStack();
      setKey(state.userSet, id, def.key, true);
      ctrl.classList.add('user-set');
      if (def.type === 'range') heavyNote(ctrl, def, v);
      if (def.type === 'range') showFocusCross(def, v, params);
      // Stil-presets fyller inn mange parametere på én gang
      if (def.preset && gen.meta.presets?.[v]) {
        Object.assign(params, gen.meta.presets[v]);
        buildGeneratorPanel();
      } else if (def.onPick?.[v]) {
        applyOnPick(gen, params, def, v);
        buildGeneratorPanel();
      } else {
        // Fyllet i mønsteret vises også i «Fyll og skravering»
        if (OWN_FILLS[id]) {
          panelFillChanged(id, params, def.key);
          linkFill(!filled && ownFillOn(id, params));
          renderFillLayers();
        }
        ownShadeChanged(def.key, v);
        refreshGenRelevance();
        if (def.type === 'select') paintAlgoPlace();
        // Lyden er et valg i noen verktøy: da kommer og går lydpanelet
        if (typeof gen.meta.usesAudio === 'function') {
          syncActiveLayer();
          updateImagePanelVisibility();
        }
        if (gen.meta.usesFont && def.key === 'fontStyle') {
          parkUploads();
          placeUploads();
        }
        if (gen.meta.designWhen && def.key === 'motif') {
          syncActiveLayer();
          updateImagePanelVisibility();
          renderStageNotice();
          if (gen.meta.designWhen(params) && !calendarDesign) openUpload('design-section');
        }
        if (gen.meta.usesModel && def.key === 'source') {
          renderStageNotice();
          if (v === 'upload' && !currentModel) openUpload('model-section');
        }
      }
      scheduleRecompute();
    });
    if (def.key && def.type !== 'heading') {
      genControls.set(def.key, ctrl);
      const lock = document.createElement('button');
      lock.type = 'button';
      lock.className = 'lock-btn';
      const paint = () => {
        const on = keySet(state.locks, id).has(def.key);
        lock.textContent = on ? '🔒' : '🔓';
        lock.title = on ? 'Låst: terningen endrer ikke denne' : 'Lås, så terningen ikke endrer denne';
        ctrl.classList.toggle('locked', on);
      };
      lock.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        setKey(state.locks, id, def.key, !keySet(state.locks, id).has(def.key));
        paint();
        saveState();
      });
      paint();
      ctrl.prepend(lock);
      if (userSet.has(def.key)) ctrl.classList.add('user-set');
      if (locks.has(def.key)) ctrl.classList.add('locked');
      if (def.type === 'range') heavyNote(ctrl, def, params[def.key]);
    }
    root.append(ctrl);
    if (def.key && OWN_FILLS[id] && def.key === Object.keys(OWN_FILLS[id].setAngle(0))[0]) root.append(buildHandFill((p) => ownFillOn(id, p) && ownFillOf(id, p).pattern(p) === 'hand' && ownFillLinked(state.globals)), moreFillButton({ key: 'ownFillMore', basic: true, showIf: (p) => ownFillOn(id, p) }));
  }
  if (id === 'inkBlot') root.append(buildBlotShapeRow());
  if (id === 'penTest') root.append(buildWidthReadRow());
  refreshGenRelevance();
  placeUploads();
}

// Opplastingene som hører til verktøyet, står der filen velges, ikke nederst under alle innstillingene
const UPLOAD_SECTIONS = ['gear-section', 'model-section', 'vector-section', 'font-section', 'audio-section'];
/** Setter opplastingene tilbake under verktøyet. Må gjøres før panelet tømmes. */
function parkUploads() {
  document.getElementById('gen-section').after(...UPLOAD_SECTIONS.map((s) => document.getElementById(s)));
  // Kalenderen og plakaten har designet sitt øverst, over innstillingene
  document.getElementById('theme-algo').before(document.getElementById('design-section'));
}
/** Flytter opplastingene til det aktive verktøyet opp til valget de hører til, eller øverst når verktøyet bare tegner filen. */
function placeUploads() {
  const { meta } = currentGenerator();
  const top = document.getElementById('gen-params').querySelector(':scope > .field, :scope > .param-heading');
  const put = (section, before) => before?.parentElement.insertBefore(document.getElementById(section), before);
  if (meta.usesGears) put('gear-section', genControls.get('show').nextElementSibling);
  if (meta.designWhen) put('design-section', genControls.get('motif').nextElementSibling);
  if (meta.usesModel) put('model-section', genControls.get('source').nextElementSibling);
  if (meta.usesVector) put('vector-section', top);
  // Er lyden ett av flere valg, står den ved valget
  if (meta.usesAudio) put('audio-section', typeof meta.usesAudio === 'function' ? genControls.get('source').nextElementSibling : top);
  if (meta.usesFont && ['uploaded', 'hand'].includes(currentParams().fontStyle)) put('font-section', genControls.get('fontStyle').nextElementSibling);
}
/** Viser opplastingen, og åpner filvelgeren når nettleseren tillater det. */
function openUpload(section) {
  const box = document.getElementById(section);
  const drop = box.querySelector('.drop');
  box.scrollIntoView({ block: 'center' });
  drop.classList.remove('point-out');
  void drop.offsetWidth; // så animasjonen starter på nytt
  drop.classList.add('point-out');
  drop.querySelector('input[type="file"]').click();
}


/** Testarket: bredden som leses av på papiret, blir pennetykkelsen i alle designene. */
function buildWidthReadRow() {
  const box = document.createElement('div');
  box.className = 'brush-box';
  box.id = 'width-read';
  box.innerHTML = '<h4>Les av strekbredden</h4><p class="hint">Plott arket. Finn det bredeste feltet uten hvitt mellom strekene, og velg tallet som står under. Da blir det pennetykkelsen i «Penner og lag».</p><div id="width-read-pens"></div>';
  return box;
}
function paintWidthRead() {
  const box = document.getElementById('width-read');
  if (!box) return;
  const p = currentParams();
  box.hidden = p.testType === 'full-sheet' ? p.showWidth === false : p.testType !== 'line-width';
  const pens = p.testType === 'line-width' ? Math.round(p.widthPens) : 1;
  const root = document.getElementById('width-read-pens');
  const focus = root.contains(document.activeElement) ? document.activeElement.dataset.pen : null;
  root.replaceChildren(...Array.from({ length: box.hidden ? 0 : pens }, (_, i) => {
    const row = document.createElement('label');
    row.className = 'field';
    const name = document.createElement('span');
    name.textContent = pens > 1 ? `Bredde på penn ${i + 1} (mm)` : 'Pennetykkelse (mm)';
    const sel = document.createElement('select');
    sel.dataset.pen = i;
    const now = penWidthAt(i) ?? state.globals.penWidthMm;
    const list = testWidths(p.widthRange);
    // Bredden som gjelder nå, står også når den ikke er et av feltene på arket
    for (const v of list.includes(now) ? list : [now, ...list]) {
      const o = new Option(numText(v), v);
      o.className = 'no-i18n';
      sel.add(o);
    }
    sel.value = now;
    sel.addEventListener('change', () => {
      const v = Number(sel.value);
      if (pens > 1) setPenWidth(i, v);
      else {
        // Én penn: hovedbredden. En egen bredde på penn 1 ville ellers gått foran
        if (penWidthAt(0)) setPenWidth(0, null);
        setGlobal('penWidthMm', v);
        onGlobalChange('penWidthMm', v);
      }
      buildPenColorRows(true);
    });
    row.append(name, sel);
    return row;
  }));
  if (focus != null) root.querySelector(`[data-pen="${focus}"]`)?.focus();
}

/** «Blekk-klatt»: klatten på arket blir formen som andre mønstre tegnes inni («Form»). */
function buildBlotShapeRow() {
  const box = document.createElement('div');
  box.className = 'brush-box';
  box.innerHTML = '<p class="hint">Klatten kan være rammen rundt et annet mønster. Først lagres den som «Egen form» under «Form», og så velges mønsteret.</p><div class="brush-row"><button type="button" id="btn-blot-shape">Bruk klatten som form for et annet mønster</button></div>';
  box.querySelector('button').addEventListener('click', () => {
    const rings = normalizeRings((result?.layers || []).find((l) => l.blot)?.blot.rings || []);
    if (!rings.length) return;
    useCustomShape(tr('Blekk-klatt'), 'blot', rings);
    algoPicker?.open();
  });
  return box;
}

/** Anbefalte fellesinnstillinger for algoritmen (f.eks. pensel og dypping for maling). Brukes bare når du trykker. */
function buildSuggestGlobalsRow(gen) {
  const wrap = document.createElement('div');
  wrap.className = 'suggest-globals';
  const p = document.createElement('p');
  p.className = 'hint';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-suggest-globals';
  const want = gen.meta.suggestGlobals;
  const paint = () => {
    const done = Object.entries(want).every(([k, v]) => state.globals[k] === v);
    p.textContent = done
      ? 'Pensel, dypping, skylling og tørkepause er slått på. Juster karene under «Penner og lag».'
      : 'Til maling passer pensel, dypping i kar, skylling i vann og tørkepause mellom lagene.';
    btn.textContent = 'Slå på anbefalte maleinnstillinger';
    btn.hidden = done;
  };
  btn.addEventListener('click', () => {
    for (const [k, v] of Object.entries(want)) setGlobal(k, v);
    saveState();
    paint();
    scheduleRecompute();
  });
  paint();
  wrap.append(p, btn);
  return wrap;
}

/** Fargene i tegningen, med blandingsråd (maleverktøyene). Tom når tegningen ikke har noen fargenøkkel. */
function paintKeyItems() {
  const seen = new Map();
  for (const l of result?.layers || []) for (const it of l.paintKeys || (l.paintKey ? [l.paintKey] : [])) if (!seen.has(it.n)) seen.set(it.n, it);
  return [...seen.values()].sort((a, b) => a.n - b.n);
}

/** Fargenøkkel for maling: nummer, farge og blandingsråd. I «Maling etter tall» kan nøkkelen velges (core/paintKeyBox.js). */
function updatePaintKey() {
  const items = paintKeyItems();
  let box = document.getElementById('paint-key');
  if (!items.length) {
    if (box) box.remove();
    return;
  }
  if (!box) {
    box = document.createElement('div');
    box.id = 'paint-key';
    box.className = 'paint-key';
    document.getElementById('gen-params')?.after(box);
  }
  // Med flere tegninger oppå hverandre gjelder valgene laget som redigeres nå
  const at = state.stack.length > 1 ? enabledStack().indexOf(state.stack[state.activeLayer]) : null;
  const preview = state.generatorId === 'paintByNumber' ? (result.layers.find((l) => l.paintPreview && (at === null || l.stackIndex === at))?.paintPreview ?? null) : null;
  const params = currentParams();
  renderPaintKey(box, {
    preview,
    items,
    params: preview ? params : {},
    onChange: (change) => {
      for (const [k, v] of Object.entries(change)) {
        params[k] = v;
        setKey(state.userSet, state.generatorId, k, true);
      }
      updatePaintKey();
      scheduleRecompute();
    },
    onDownload: (list, info) => saveFile(documentFile(tr('Fargenøkkel'), moduleNamesFor(getLang()).get(state.generatorId)?.full || state.generatorId, 'svg'), new Blob([paintKeySheet(list, info)], { type: 'image/svg+xml' }), 'image/svg+xml'),
  });
}

/** Skjuler innstillinger som ikke gjelder for det som er valgt. Antall lag (globalt) tas med. */
// Felles innstillinger som også vises i algoritmens panel: fyllet i knuten og hånden det tegnes med
const sharedFillControls = new Map();
let sharedFillQueued = false;
/** En felles innstilling er endret: er den også vist i algoritmens panel, følger den med. */
function syncSharedFill(key) {
  if (!sharedFillControls.has(key) && !(sharedFillControls.size && SHARED_FILL_KEYS.includes(key))) return;
  sharedFillControls.get(key)?._set(state.globals[key]);
  sharedFillControls.get('knotFillArea')?._set(knotAreaOf(state.globals));
  if (sharedFillQueued) return;
  sharedFillQueued = true;
  queueMicrotask(() => {
    sharedFillQueued = false;
    refreshGenRelevance();
  });
}

/** Bygger de felles fyllvalgene inn i algoritmens panel, med en knapp til resten av valgene. */
function buildSharedFill(shared) {
  const out = [];
  for (const def of KNOT_FILL_CONTROLS) {
    const own = { ...def, showIf: (p) => isRelevant(shared, p) && isRelevant(def, p) };
    const area = def.key === 'knotFillArea';
    const ctrl = buildControl(own, () => (area ? knotAreaOf(state.globals) : state.globals[def.key]), (v) => {
      const change = area ? knotAreaChange(v, state.globals, defaultGlobals()) : { [def.key]: v };
      for (const [k, val] of Object.entries(change)) {
        setGlobal(k, val);
        onGlobalChange(k, val);
      }
    });
    if (def.type !== 'heading') sharedFillControls.set(def.key, ctrl);
    out.push(ctrl);
  }
  out.push(buildHandFill((p) => isRelevant(shared, p) && p.fillShow !== 'design' && p.fillPattern === 'hand'));
  out.push(moreFillButton({ key: 'knotFillMore', basic: true, showIf: shared.showIf }));
  return out;
}

/** Strøkene i «Håndtegnet», rett under fyllet i algoritmens panel. Resten av valgene er foldet sammen. */
function buildHandFill(showIf) {
  const box = document.createElement('div');
  box.className = 'hand-fill';
  box._def = { key: 'handFill', basic: true, showIf };
  const [style, ...more] = HAND_FILL_DEFS;
  for (const def of [style, { type: 'heading', fold: true, label: 'Endre strøkene' }, ...more]) {
    const ctrl = buildControl(def, () => state.globals[def.key], (v) => {
      onGlobalChange(def.key, v);
      globalControls.get(def.key)?._set(v);
    });
    if (def.key) sharedFillControls.set(def.key, ctrl);
    box.append(ctrl);
  }
  return box;
}

/** «Håndtegnet» rett i algoritmens panel: de samme valgene som under «Håndtegnet uttrykk». */
const SHARED_HAND = GLOBAL_SECTIONS.flatMap((s) => s.params).filter((d) => ['handStyle', 'handAmountPct', 'handVariant'].includes(d.key));
function buildSharedHand() {
  const out = [buildControl({ type: 'heading', fold: true, label: 'Håndtegnet' })];
  for (const def of SHARED_HAND) {
    const ctrl = buildControl({ ...def, basic: true, showIf: () => isRelevant(def, state.globals) }, () => state.globals[def.key], (v) => {
      onGlobalChange(def.key, v);
      setGlobal(def.key, v);
    });
    sharedFillControls.set(def.key, ctrl);
    out.push(ctrl);
  }
  return out;
}

/** Knappen i algoritmens panel som åpner «Fyll og skravering». */
function moreFillButton(def) {
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'link shared-fill-more';
  more.textContent = 'Flere valg for fyllet';
  more._def = def;
  more.addEventListener('click', openFillSection);
  return more;
}

// Mønstre med eget fyll (se core/ownFill.js): fyllet vises og endres både i panelet og i «Fyll og skravering»
const genControls = new Map();
/** Lagene i stabelen, der det aktive er det som redigeres nå. */
const fillEntries = () => state.stack.map((e, i) => (i === state.activeLayer ? { generatorId: state.generatorId, params: currentParams(), enabled: e.enabled } : e));

/** Alle lagene i mønsteret som har eget fyll, har sitt eget valg (core/layerFill.js): det felles fyllet rører dem ikke. */
function keepsOwnFill(e, i) {
  if (!Object.keys(e.params?.layerFills || {}).some((sub) => layerFillOf(e.params, sub)?.fillSource === 'own')) return false;
  return fillItems().filter((it) => it.index === i && it.own).every((it) => layerFillOf(e.params, it.sub));
}
const sharedEntries = () => fillEntries().map((e, i) => (keepsOwnFill(e, i) ? { ...e, params: {}, enabled: false } : e));

/** Får «Fyll og skravering» til å vise fyllet i mønsteret. was: verdier fra før siste endring. */
function linkFill(force = false, was = {}) {
  const entries = sharedEntries();
  const change = linkOwnFill(entries, entries[state.activeLayer], { ...state.globals, ...was }, force);
  for (const [k, v] of Object.entries(change)) if (state.globals[k] !== v) setGlobal(k, v);
  if ('fillShow' in change || 'fillDensityVariation' in change) updateImagePanelVisibility();
  // Valg som bare gjelder mønstre med eget fyll, vises bare da
  const show = (key, on) => {
    for (const ctrl of [globalControls.get(key), favControls.get(key)]) {
      const opt = ctrl?.querySelector('option[value="own"]');
      if (opt) opt.hidden = opt.disabled = !on;
    }
  };
  show('fillSource', entries.some((e) => ownFillOf(e.generatorId, e.params)));
  show('fillPattern', state.globals.fillPattern === 'own');
}

/** Et valg i «Fyll og skravering» er endret: det skrives til mønsteret når fyllet er mønsterets eget. */
function ownFillChanged(key, value, was) {
  const entries = sharedEntries();
  const res = ownFillFromShared(key, value, was, state.globals, entries, entries[state.activeLayer], fillItems().length > 1);
  const wasLinked = ownFillLinked({ ...state.globals, [key]: was });
  for (const [k, v] of Object.entries(res.globals)) setGlobal(k, v);
  entries.forEach((e, i) => {
    const change = res.params(e);
    if (!change) return;
    const active = i === state.activeLayer;
    Object.assign(active ? currentParams() : state.stack[i].params, change);
    for (const [k, v] of Object.entries(change)) {
      setKey(state.userSet, e.generatorId, k, true);
      if (!active) continue;
      genControls.get(k)?._set?.(v);
      genControls.get(k)?.classList.add('user-set');
    }
  });
  // Når fyllet slås på herfra, hentes mønster, avstand og vinkel fra mønsteret
  if (!ownFillLinked(state.globals)) linkFill();
  else if (wasLinked) linkFill(false, { [key]: was });
  else linkFill('keep', { fillSource: 'faces' });
  refreshGenRelevance();
}

// Avansert skyggelegging og «Lys og skygge» i mønsteret er samme skygge (se core/advShade.js)
/** Holder de to like. from: 'globals' når endringen kom fra «Avansert skyggelegging». */
function syncShade(from = 'params') {
  const entries = state.stack.map((e, i) => {
    const active = i === state.activeLayer;
    return { meta: active ? currentGenerator().meta : getGenerator(e.generatorId).meta, params: active ? currentParams() : e.params, active };
  });
  const { globals, params, own } = linkShade(state.globals, entries, from);
  for (const [k, v] of Object.entries({ ...globals, advOwn: own })) if (state.globals[k] !== v) setGlobal(k, v);
  for (const [e, change] of params) {
    Object.assign(e.params, change);
    if (e.active) for (const [k, v] of Object.entries(change)) genControls.get(k)?._set?.(v);
  }
}

/** Et valg i «Avansert skyggelegging» er endret. */
function advShadeChanged(key, value, was) {
  if (key === 'advLook') for (const [k, v] of Object.entries(lookChanges(value))) setGlobal(k, v);
  else if (LOOK_KEYS.has(key) && state.globals.advLook !== 'own') setGlobal('advLook', 'own');
  // Når skyggen slås på, beholdes den som mønsteret allerede har
  syncShade(key === 'advSource' && !advOn({ advSource: was }) ? 'params' : 'globals');
  if (key === 'advSource') updateImagePanelVisibility();
  refreshGenRelevance();
}

/** Knappen som foreslår skygge tilpasset det valgte designet. */
let shadeIdeasBox = null;
function buildShadeIdeasRow() {
  const row = document.createElement('div');
  row.className = 'marks-off-row';
  const b = document.createElement('button');
  b.type = 'button';
  b.id = 'btn-shade-ideas';
  b.textContent = '✨ Foreslå skygge til designet';
  b.title = 'Måler flatene i tegningen og viser flere varianter der avstand og strøk er tilpasset dem. Du velger den du liker.';
  b.addEventListener('click', () => {
    shadeIdeasBox ??= createShadeIdeas({
      request: () => (result ? plainRequest() : null),
      metaOf: (id) => getGenerator(id).meta,
      draw: (layers, paper) => renderLayersCanvas(layers.map((l) => ({ ...l, color: layerColor(l.layerIndex) })), paper, 640 / Math.max(paper.widthMm, paper.heightMm), paperHex(), Math.max(0.3, Number(state.globals.penWidthMm) || 0.4)),
      apply: useShadeIdea,
    });
    shadeIdeasBox.open();
  });
  row.append(b);
  return row;
}
function useShadeIdea(globals) {
  for (const [k, v] of Object.entries(globals)) if (state.globals[k] !== v) setGlobal(k, v);
  syncShade('globals');
  updateImagePanelVisibility();
  refreshGenRelevance();
  saveState();
  scheduleRecompute();
}

// ---------------------------------------------------------------- eget fyll i hvert lag (core/layerFill.js)
// Laget velges i «Fyll og skravering», med ▨ i lagstabelen eller ved å trykke på det i tegningen. Det
// valgte laget er alltid i det aktive laget i stabelen, så bare nummeret inne i mønsteret huskes her.
let fillSub = null; // null: alle lag
let fillFlash = 0;
let fillBox = null;
let fillBoxGen = null; // mønsteret feltene er bygget for
let fillFields = null; // { sub, controls }

/** Lagene i tegningen som kan få sitt eget fyll: { key, sub, index (plass i stabelen), name, color, own, ownCount }. */
function fillItems() {
  const stack = enabledStack();
  const entries = fillEntries();
  const out = [];
  for (const it of rawResult?.fillLayers || []) {
    const index = state.stack.indexOf(stack[it.stackIndex]);
    if (index < 0) continue;
    const e = entries[index];
    if (removedLayersOf(e.params).includes(it.sub)) continue;
    out.push({ ...it, index });
    // Keltisk knute: båndet og rommene mellom kan ha hvert sitt fyll
    if (e.generatorId !== 'celticKnot') continue;
    const v = layerFillValues(e, it.sub, state.globals, it.own);
    if (it.sub === '0' && v.fillShow !== 'design' && v.fillSource === 'bandholes')
      for (const [sub, name] of [['band', 'Fyll i båndet'], ['holes', 'Fyll mellom båndene']]) out.push({ ...it, key: `${it.stackIndex}:${sub}`, sub, name, color: null, index, own: false });
  }
  // Er knuten det eneste laget, er det bare båndet og rommene som skiller seg
  const lone = out.filter((it) => !isPart(it.sub));
  if (out.length > 1 && lone.length === 1 && !layerFillOf(entries[lone[0].index].params, lone[0].sub)) return out.filter((it) => isPart(it.sub));
  return out;
}
const hasOwnChoice = (it) => !!layerFillOf(fillEntries()[it.index].params, it.sub);
const selectedFillItem = () => (fillSub === null ? null : fillItems().find((it) => it.index === state.activeLayer && it.sub === fillSub) || null);

function openFillSection() {
  const det = globalControls.get('fillShow').closest('details');
  det.open = true;
  // På mobil står tegningen fast øverst og ville dekket listen over lag
  const stage = document.getElementById('stage');
  det.style.scrollMarginTop = getComputedStyle(stage).position === 'sticky' ? `${stage.offsetHeight + 8}px` : '';
  det.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** sel: det som ble valgt på tegningen (stageSel), når det er mer enn laget med fyllet. */
function selectFillLayer(it, sel = null) {
  if (it && it.index !== state.activeLayer) activateLayer(it.index);
  fillSub = it ? it.sub : null;
  const layer = it && !sel ? result?.layers.find((l) => l.fillKey === it.key) || result?.layers.find((l) => l.fillKey === `${it.stackIndex}:0`) : null;
  stageSel = sel || (layer ? selectLayer(layer, { fill: true }) : null);
  clearTimeout(fillFlash);
  fillFlash = stageSel?.layerIndex != null ? setTimeout(() => { fillFlash = 0; requestRedraw(); }, 1400) : 0;
  renderFillLayers();
  if (stageSel) document.getElementById('stage-tools').scrollLeft = 0; // på mobil ligger verktøyene på én rad
  requestRedraw();
}

/** Mønsteret la fyllet sitt i et annet lag enn strekene: valget flyttes dit fyllet er. */
function followOwnFill() {
  const it = selectedFillItem();
  if (!it || it.own || isPart(it.sub)) return;
  const params = currentParams();
  const fill = layerFillOf(params, it.sub);
  const to = fill?.fillSource === 'own' && fillItems().find((q) => q.index === it.index && q.own && !layerFillOf(params, q.sub));
  if (!to) return;
  params.layerFills = withLayerFill({ layerFills: withLayerFill(params, it.sub, null) }, to.sub, fill);
  fillSub = to.sub;
  syncActiveLayer();
  if (Object.keys(fill).length > 2) scheduleRecompute();
}

function fillLayerColor(it) {
  const own = result?.layers.find((l) => l.fillKey === it.key);
  return own ? layerColor(own.layerIndex) : it.color || null;
}

/** Endrer fyllet i det valgte laget. value null: tilbake til det felles fyllet. */
function setLayerFill(key, value) {
  const it = selectedFillItem();
  if (!it) return;
  const params = currentParams();
  if (key === null) params.layerFills = withLayerFill(params, it.sub, null);
  else {
    const items = fillItems().filter((q) => q.index === it.index && !isPart(q.sub));
    const res = changeLayerFill({ generatorId: state.generatorId, params }, it.sub, key, value, state.globals, { own: it.own, single: !it.own || it.ownCount === 1, solo: items.length === 1 });
    Object.assign(params, res.params);
    params.layerFills = withLayerFill(params, it.sub, res.fill);
    for (const [k, v] of Object.entries(res.params)) {
      setKey(state.userSet, state.generatorId, k, true);
      genControls.get(k)?._set?.(v);
      genControls.get(k)?.classList.add('user-set');
    }
  }
  linkFill();
  refreshGenRelevance();
  updateImagePanelVisibility();
  renderFillLayers();
  saveState();
  scheduleRecompute();
}

/** Et valg i mønsteret er endret. Slås skyggen av der, slås den av begge steder. */
function ownShadeChanged(key, value) {
  if (state.globals.advSource === 'auto' && key === 'shade' && value === 'none') {
    currentParams().shadeByAdv = false;
    setGlobal('advSource', 'none');
  }
  const g = { ...state.globals };
  syncShade();
  if (state.globals.advLook !== 'own' && [...LOOK_KEYS].some((k) => g[k] !== state.globals[k])) setGlobal('advLook', 'own');
}

function buildFillLayerBox() {
  fillBox = document.createElement('div');
  fillBox.id = 'fill-layers';
  fillBox.hidden = true;
  const title = document.createElement('strong');
  title.textContent = 'Fyllet gjelder';
  const list = document.createElement('div');
  list.className = 'fill-layer-list';
  const help = document.createElement('p');
  help.className = 'muted';
  help.textContent = 'Velg et lag her, eller trykk på det i tegningen, for å gi det sitt eget fyll. Et lag med eget fyll (✎) følger ikke det som velges for alle lag.';
  const fields = document.createElement('div');
  fields.className = 'fill-layer-fields';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'link';
  back.textContent = '↺ Bruk samme fyll som alle lag';
  back.addEventListener('click', () => setLayerFill(null));
  fillBox.append(title, list, explainBox(help), fields, back);
  Object.assign(fillBox, { _list: list, _fields: fields, _back: back });
  fillFields = null;
  return fillBox;
}

/** Viser lagene og feltene for det som er valgt, og merket på tegningen. */
function renderFillLayers() {
  if (!fillBox) return;
  fillBoxGen = state.generatorId;
  const items = fillItems();
  const it = selectedFillItem();
  const shown = items.length > 1 || items.some(hasOwnChoice);
  fillBox.hidden = !shown;
  fillBox.closest('details')?.classList.toggle('one-layer', shown && !!it);
  const button = (text, on, color, mark, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
    if (color) {
      const sw = document.createElement('i');
      sw.className = 'swatch';
      sw.style.background = color;
      b.append(sw);
    }
    const name = document.createElement('span');
    name.textContent = text;
    b.append(name);
    if (mark) {
      const m = document.createElement('span');
      m.textContent = '✎';
      m.title = 'Laget har sitt eget fyll';
      b.append(m);
    }
    b.addEventListener('click', fn);
    return b;
  };
  const focus = [...fillBox._list.children].indexOf(document.activeElement);
  const label = (q) => `${(result?.layers.find((l) => l.fillKey === q.key)?.layerIndex ?? q.layerIndex) + 1}. ${tr(q.name || getGenerator(state.stack[q.index].generatorId).meta.name).replace(/ \([^)]*\)/g, '')}`;
  fillBox._list.replaceChildren(button('Alle lag', !it, null, false, () => selectFillLayer(null)), ...items.map((q) => button(label(q), q.key === it?.key, fillLayerColor(q), hasOwnChoice(q), () => selectFillLayer(q))));
  if (focus >= 0) fillBox._list.children[focus]?.focus();
  // Merket på tegningen
  if (stageSel?.fill && !it) stageSel = null;
  else if (it && !stageSel?.label && stageSel?.key !== it.key && !isPart(it.sub)) {
    const l = result?.layers.find((q) => q.fillKey === it.key);
    stageSel = l ? selectLayer(l, { fill: true }) : null;
  }
  renderStageSel();

  fillBox._back.hidden = !it || !hasOwnChoice(it);
  if (!it) {
    fillBox._fields.replaceChildren();
    fillFields = null;
    return;
  }
  const entry = fillEntries()[it.index];
  const values = layerFillValues(entry, it.sub, state.globals, it.own);
  if (!fillFields || fillFields.sub !== it.key || fillFields.id !== entry.generatorId) {
    const controls = new Map();
    fillBox._fields.replaceChildren(...(isPart(it.sub) ? PART_DEFS : LAYER_FILL_DEFS).map((def) => {
      const ctrl = buildControl(def, () => values[def.key], (v) => setLayerFill(def.key, v));
      if (def.key) controls.set(def.key, ctrl);
      return ctrl;
    }));
    fillFields = { sub: it.key, id: entry.generatorId, controls };
  } else for (const [k, ctrl] of fillFields.controls) if (!ctrl.contains(document.activeElement) || ctrl.querySelector('select, [type="checkbox"]')) ctrl._set?.(values[k]);
  const option = (key, value, on) => {
    const opt = fillFields.controls.get(key)?.querySelector(`option[value="${value}"]`);
    if (opt) opt.hidden = opt.disabled = !on;
  };
  const solo = items.filter((q) => q.index === it.index && !isPart(q.sub)).length === 1;
  option('fillSource', 'own', values.fillSource === 'own' || (!!ownFillOf(entry.generatorId, entry.params) && (it.own || solo)));
  for (const k of ['faces', 'closed', 'shape', 'area']) option('fillSource', k, !it.fillOnly || values.fillSource === k);
  for (const k of ['band', 'holes', 'bandholes']) option('fillSource', k, entry.generatorId === 'celticKnot');
  option('fillPattern', 'own', values.fillPattern === 'own' || (values.fillSource === 'own' && it.ownCount > 1 && ownFillOf(entry.generatorId, entry.params)?.pattern(entry.params) === 'own'));
  refreshRelevance(fillBox._fields, values, beginner() && !revealed.has(fillBox.closest('details')) ? (d) => isAdvanced(d) : null);
}

// ---------------------------------------------------------------- ta bort og endre alt i designvinduet (core/stageEdits.js)
// Et trykk på tegningen velger laget. I linjen «Valgt» kan valget snevres inn til feltet eller streken
// som ble truffet. «☰ Alt på tegningen» viser resten: det som ikke kan treffes, og det som er tatt bort.
let stageSel = null; // { scope: 'layer' | 'area' | 'line', layerIndex, key, name, fill, mm, line, area } eller { label }
let pickAreas = false; // feltene må regnes ut for å kunne velges

const isPatternKey = (key) => /^\d+:\d+$/.test(key || '');
/** Fyll med egen penn i et lag har samme nøkkel som laget, men er ikke selve laget. */
const isFillOf = (l) => isPatternKey(l.fillKey) && /^Fyll \d+$/.test(l.name || '');
const layerTitle = (l) => tr(l.name || (l.stackIndex != null && enabledStack()[l.stackIndex] ? getGenerator(enabledStack()[l.stackIndex].generatorId).meta.name : `Lag ${l.layerIndex + 1}`)).replace(/ \([^)]*\)/g, '');
const selectLayer = (l, more = {}) => ({ scope: 'layer', layerIndex: l.layerIndex, key: l.fillKey, name: l.name, ...more });
const entryAt = (key) => {
  const e = enabledStack()[Number(String(key).split(':')[0])];
  const index = state.stack.indexOf(e);
  return index < 0 ? null : { index, sub: String(key).split(':')[1], generatorId: index === state.activeLayer ? state.generatorId : e.generatorId, params: index === state.activeLayer ? currentParams() : e.params };
};

/** Lagene i tegningen med hver strek for seg, også når pennen går over alt flere ganger (core/lineEdits.js). */
const strokeLayers = () => (result?.layers || []).map((l) => singleLayer(result.singles?.find((q) => q.layerIndex === l.layerIndex && q.name === l.name) || l, result.redraw));

/** Streken nærmest punktet. Like nær: laget som ligger øverst. */
function nearestStroke(mm, s) {
  let best = null, bd = 30 / s;
  for (const l of strokeLayers()) {
    if (hiddenLayers.has(l.layerIndex)) continue;
    for (const pl of l.polylines) {
      for (let i = pl.length > 1 ? 1 : 0; i < pl.length; i++) {
        const d = segDist(mm, pl[Math.max(0, i - 1)], pl[i]);
        if (d < bd || (best && d < 2 / s && d <= bd + 1 / s && l !== best.layer)) { bd = Math.min(d, bd); best = { layer: l, pl }; }
      }
    }
  }
  return best && { ...best, d: bd };
}

/** Ramme, signatur og merker som deler lag med mønsteret, når det er dem som ble truffet. */
function itemAt(mm, d) {
  const tol = d + 0.05;
  return (rawResult?.itemLines || []).find((it) => it.polylines.some((pl) => pl.some((q, i) => segDist(mm, pl[Math.max(0, i - 1)], q) <= tol)))?.id || null;
}

/** Trykk på tegningen: laget med den nærmeste streken velges. Et trykk utenfor tegningen velger ikke noe. */
function pickOnStage(mm) {
  if (!result || simActive()) return;
  const hit = nearestStroke(mm, viewTransform().s);
  if (!hit) return selectFillLayer(null);
  const l = hit.layer;
  const id = itemAt(mm, hit.d);
  if (id) return selectFillLayer(null, selectLayer(l, { mm, line: hit.pl, item: id }));
  const items = fillItems();
  const it = items.length > 1 ? items.find((q) => q.key === l.fillKey) || null : null;
  selectFillLayer(it, selectLayer(l, { mm, line: hit.pl, fill: !!it }));
}

function pickLabel(label) {
  selectFillLayer(null, { label });
}

/** Etter en ny beregning: finner det valgte igjen, eller slipper det hvis det er borte. */
function refreshStageSel() {
  if (!stageSel) return;
  if (stageSel.label) {
    const l = (result?.mapLabels || []).find((q) => q.id === stageSel.label.id);
    stageSel = l ? { label: l } : null;
    return;
  }
  const l = result?.layers.find((q) => q.fillKey === stageSel.key && q.name === stageSel.name) || (isPatternKey(stageSel.key) ? result?.layers.find((q) => q.fillKey === stageSel.key) : null);
  // Et felt kan være det siste i laget sitt: da står valget, så fyllet kan hentes tilbake
  if (!l && stageSel.scope !== 'area') { stageSel = null; return; }
  if (stageSel.item && !STAGE_ITEMS.find((it) => it.id === stageSel.item).on(state.globals)) { stageSel = null; return; }
  if (l) Object.assign(stageSel, { layerIndex: l.layerIndex, name: l.name });
  if (stageSel.line && !strokeLayers().some((q) => q.polylines.includes(stageSel.line))) stageSel.line = null;
  if (stageSel.scope === 'line' && !stageSel.line) stageSel.scope = 'layer';
  if (stageSel.scope === 'area') findArea();
}

function findArea() {
  const all = rawResult?.fillAreas;
  if (!all) return;
  const [x, y] = stageSel.mm;
  const mine = all.filter((a) => a.key === stageSel.key || a.key === 'all' || a.key.split(':')[0] === String(stageSel.key || '').split(':')[0]);
  stageSel.area = smallestAt(mine, x, y) || smallestAt(all, x, y);
  if (stageSel.area) return;
  stageSel.scope = 'layer';
  flashStage('Her er det ikke noe fylt felt. Trykk inni et felt med fyll, og velg «Feltet» på nytt.');
}

function setSelScope(scope) {
  if (!stageSel || stageSel.label) return;
  if (scope === 'line' && !stageSel.line) return flashStage('Trykk på streken du vil velge.');
  if (scope === 'area') {
    if (!stageSel.mm) return flashStage('Trykk på feltet du vil velge.');
    if (rawResult && !rawResult.fillAreas && pickAreas) return flashStage('Enkeltfelt kan ikke velges når tegningen gjentas på arket (kopier eller fliser).');
  }
  stageSel.scope = scope;
  if (scope === 'area') {
    if (rawResult?.fillAreas) findArea();
    else {
      pickAreas = true;
      scheduleRecompute();
    }
  }
  renderStageSel();
  requestRedraw();
}

const areaEditNow = () => (stageSel?.area ? areaFillsOf(state.globals).find((a) => a.key === stageSel.area.key && insideRings(stageSel.area.rings, a.x, a.y)) || null : null);
/** Endrer fyllet i det valgte feltet. null: tilbake til fyllet i resten av tegningen. */
function setAreaFill(change) {
  if (!stageSel?.area) return;
  const { area, mm } = stageSel;
  let next = change;
  if (change && !change.off) {
    const old = areaEditNow();
    next = Object.fromEntries(Object.entries({ fillPattern: old?.fillPattern, fillSpacingMm: old?.fillSpacingMm, fillAngleDeg: old?.fillAngleDeg, ...change }).filter(([, v]) => v !== undefined && v !== ''));
    if (!Object.keys(next).length) next = null;
  }
  state.globals.areaFills = withAreaFill(state.globals, area, area.key, mm, next);
  state.globals.handFrames ||= rawResult?.fit?.frames;
  if (!state.globals.areaFills.length) delete state.globals.areaFills;
  saveState();
  renderStageSel();
  scheduleRecompute();
}

/** Slår av en innstilling på samme måte som i panelet. */
function changeSettings(values) {
  for (const [k, v] of Object.entries(values)) {
    if (state.globals[k] === v) continue;
    onGlobalChange(k, v);
    setGlobal(k, v);
  }
  linkFill();
  saveState();
  renderFillLayers();
  requestRedraw();
  refreshStageList();
}

const REMOVED_HINT = 'Tatt bort. Trykk «Angre», eller hent det tilbake i «☰ Alt på tegningen».';
/** Er dette laget en del av et låst kart? */
const isLockedMap = (e) => !!state.globals.mapLocked && !!getGenerator(e.generatorId).meta.usesMap;

function setLayerRemoved(key, on) {
  const e = entryAt(key);
  if (!e) return false;
  if (on && isLockedMap(e)) {
    flashStage('Kartet er låst. Ta bort haken ved «Lås kartet som grunnlag» for å ta bort deler av det.');
    return false;
  }
  const list = withRemovedLayer(e.params, e.sub, on);
  if (list) e.params.removedLayers = list;
  else delete e.params.removedLayers;
  saveState();
  scheduleRecompute();
  return true;
}

/** Tar bort et helt lag i tegningen, uansett hvor det kommer fra. */
function removeLayer(l) {
  if (l.removed || l.mergedFrom?.length > 1) return openStageList(); // flere lag er samlet i én farge: velg hvilket i listen
  if (isFillOf(l)) {
    const it = fillItems().find((q) => q.key === l.fillKey);
    if (!it) return;
    selectFillLayer(it);
    setLayerFill('fillShow', 'design');
    return selectFillLayer(null);
  }
  if (isPatternKey(l.fillKey)) {
    if (!setLayerRemoved(l.fillKey, true)) return;
  } else {
    const items = itemsOfLayer(l, state.globals);
    if (items.length > 1) return openStageList(); // for eksempel overskrift, målestokk og nordpil i samme lag
    if (items.length) changeSettings(items[0].off());
    else {
      state.globals.removedPens = [...removedPensOf(state.globals), l.layerIndex];
      saveState();
      scheduleRecompute();
    }
  }
  selectFillLayer(null);
  flashStage(REMOVED_HINT);
}

/** Et punkt på streken som ligger lengst mulig fra de andre strekene i laget, så bare denne blir truffet. */
function lonelyPoint(pl, layer) {
  const others = layer.polylines.filter((q) => q !== pl);
  const pts = [];
  const step = Math.max(1, Math.floor(pl.length / 12));
  for (let i = pl.length > 1 ? 1 : 0; i < pl.length; i += step) for (const t of [0.31, 0.68]) {
    const a = pl[Math.max(0, i - 1)], b = pl[i];
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  let best = pts[0], far = -1;
  for (const p of pts) {
    let d = Infinity;
    for (const q of others) for (let i = q.length > 1 ? 1 : 0; i < q.length && d > far; i++) d = Math.min(d, segDist(p, q[Math.max(0, i - 1)], q[i]));
    if (d > far) { far = d; best = p; }
  }
  return best;
}

function removeStroke() {
  const layer = strokeLayers().find((l) => l.layerIndex === stageSel.layerIndex);
  if (!layer || !stageSel.line) return;
  if (stageSel.line.mapFixed && state.globals.mapLocked) return flashStage('Kartet er låst. Ta bort haken ved «Lås kartet som grunnlag» for å ta bort deler av det.');
  const p = lonelyPoint(stageSel.line, layer);
  const marks = state.globals.eraseMarks || [];
  lineEraseHistory.push(erasedNow());
  state.globals.handFrames ||= rawResult?.fit?.frames;
  state.globals.eraseMarks = [...marks, [Number(p[0].toFixed(3)), Number(p[1].toFixed(3)), 0.03, 1, layer.layerIndex]];
  selectFillLayer(null);
  refreshAfterErase();
  updateLegend();
  saveState();
  flashStage(REMOVED_HINT);
}

function removeSelected() {
  if (!stageSel) return;
  if (stageSel.label) {
    const l = stageSel.label;
    if (l.own != null) changeLabels((s) => s.own.splice(l.own, 1));
    else editLabel(l, { h: 1 });
    selectFillLayer(null);
    return flashStage('Navnet er tatt bort. Trykk «Angre», eller hent det tilbake under «Stedsnavn på kartet».');
  }
  if (stageSel.scope === 'area') return stageSel.area ? setAreaFill(areaEditNow()?.off ? null : { off: true }) : undefined;
  if (stageSel.scope === 'line') return removeStroke();
  if (stageSel.item) {
    changeSettings(STAGE_ITEMS.find((it) => it.id === stageSel.item).off());
    selectFillLayer(null);
    return flashStage(REMOVED_HINT);
  }
  const l = result?.layers.find((q) => q.layerIndex === stageSel.layerIndex);
  if (l) removeLayer(l);
}

/** Ruller til noe i panelet. På mobil ligger tegningen og snarveiene fast øverst og ville dekket det. */
function scrollInPanel(el) {
  if (!document.body.classList.contains('compact')) return el.scrollIntoView({ block: el.matches('details') ? 'start' : 'center' });
  const fixed = ['stage', 'panel-tabs'].map((id) => document.getElementById(id)).filter((q) => getComputedStyle(q).position === 'sticky');
  el.style.scrollMarginTop = `${fixed.reduce((h, q) => h + q.offsetHeight, 0) + 16}px`;
  el.scrollIntoView({ block: 'start' });
}

/** Åpner feltet i panelet der noe endres, også når det er skjult i «Enkel» visning. */
function openSetting(key) {
  const wrap = globalControls.get(key);
  if (!wrap) return;
  const section = globalSections.find((d) => d.contains(wrap));
  if (section) {
    revealed.add(section);
    revealed.add(section.parentElement);
    refreshGlobalRelevance();
  }
  for (let d = wrap.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
  scrollInPanel(wrap);
  wrap.classList.add('found');
  setTimeout(() => wrap.classList.remove('found'), 2500);
  wrap.querySelector('select, input')?.focus({ preventScroll: true });
}

/** Innstillingene til det valgte: mønsteret laget kommer fra, eller feltet som styrer det. */
function openSelected() {
  if (!stageSel) return;
  if (stageSel.label) {
    const root = document.getElementById('map-names');
    for (let d = root.querySelector('details'); d; d = d.parentElement?.closest('details')) d.open = true;
    const input = [...root.querySelectorAll('input')].find((i) => i.dataset.label === stageSel.label.id);
    if (input) scrollInPanel(input);
    input?.focus({ preventScroll: true });
    return;
  }
  if (stageSel.item) return openSetting(STAGE_ITEMS.find((it) => it.id === stageSel.item).open);
  const e = isPatternKey(stageSel.key) ? entryAt(stageSel.key) : null;
  if (!e) {
    const items = itemsOfLayer({ name: stageSel.name, fillKey: stageSel.key }, state.globals);
    if (items.length === 1) return openSetting(items[0].open);
    if (items.length) return openStageList();
    return openSetting('layerDistribution');
  }
  if (e.index !== state.activeLayer) activateLayer(e.index);
  const det = document.getElementById('gen-title').closest('details');
  if (det) det.open = true;
  scrollInPanel(det || document.getElementById('gen-title'));
}

/** Linjen «Valgt» på tegningen. */
function renderStageSel() {
  const tools = document.getElementById('stage-tools');
  if (!tools) return;
  const $ = (id) => document.getElementById(id);
  const sel = stageSel;
  tools.classList.toggle('has-fill-layer', !!sel);
  if (!sel) return;
  const layer = sel.label ? null : result?.layers.find((l) => l.layerIndex === sel.layerIndex);
  const item = selectedFillItem();
  $('fill-layer-name').textContent = sel.label ? sel.label.text : sel.item && sel.scope !== 'line' ? tr(STAGE_ITEMS.find((it) => it.id === sel.item).name) : item && isPart(item.sub) ? tr(item.name) : layer ? `${layer.layerIndex + 1}. ${layerTitle(layer)}` : '';
  $('fill-layer-name').classList.toggle('no-i18n', !!sel.label);
  $('sel-scope').hidden = !!sel.label || (!sel.mm && !sel.line);
  for (const b of $('sel-scope').children) {
    b.classList.toggle('on', b.dataset.scope === sel.scope);
    b.setAttribute('aria-pressed', String(b.dataset.scope === sel.scope));
  }
  const whole = !sel.label && sel.scope === 'layer';
  $('sel-color').hidden = !whole || !layer;
  if (layer && document.activeElement !== $('sel-color')) $('sel-color').value = hex6(layer.color);
  $('sel-scope').querySelector('[data-scope="area"]').hidden = !!sel.item;
  $('btn-fill-layer').hidden = !whole || !!sel.item || !isPatternKey(sel.key);
  $('btn-sel-open').hidden = !(whole || sel.label);
  const area = sel.scope === 'area' ? sel.area : null;
  $('area-fields').hidden = !area;
  const edit = area && areaEditNow();
  if (area) {
    const set = (id, v) => { if (document.activeElement !== $(id) || $(id).matches('select')) $(id).value = v; };
    set('area-pattern', edit?.fillPattern || '');
    set('area-spacing', Math.round((edit?.fillSpacingMm ?? area.fill.fillSpacingMm ?? 1.5) * 100) / 100);
    set('area-angle', Math.round(edit?.fillAngleDeg ?? area.fill.fillAngleDeg ?? 0));
    for (const id of ['area-pattern', 'area-spacing', 'area-angle']) $(id).disabled = !!edit?.off;
  }
  $('btn-sel-remove').textContent = edit?.off ? '↺ Fyll igjen' : '🗑 Ta bort';
  $('btn-sel-remove').disabled = sel.scope === 'area' && !area;
}

const hex6 = (c) => (/^#[0-9a-f]{3}$/i.test(c || '') ? `#${[...c.slice(1)].map((x) => x + x).join('')}` : /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#111111');

/** Omrisset av det valgte feltet, eller den valgte streken, tydelig oppå tegningen. */
function drawStageSel(ctx, s) {
  if (!stageSel) return;
  const { scope, line, area, label } = stageSel;
  ctx.save();
  ctx.strokeStyle = '#1c6ed6';
  ctx.lineJoin = ctx.lineCap = 'round';
  const path = (pts) => pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  if (label) {
    ctx.lineWidth = 1.5 / s;
    ctx.strokeRect(label.box.x, label.box.y, label.box.w, label.box.h);
  } else if (scope === 'line' && line) {
    ctx.lineWidth = 4 / s;
    ctx.beginPath();
    path(line);
    ctx.stroke();
  } else if (scope === 'area' && area) {
    ctx.beginPath();
    for (const r of area.rings) { path(r); ctx.closePath(); }
    ctx.fillStyle = 'rgba(28,110,214,0.14)';
    ctx.fill('evenodd');
    ctx.lineWidth = 2 / s;
    ctx.stroke();
  }
  ctx.restore();
}

function bindStageSel() {
  const $ = (id) => document.getElementById(id);
  $('area-pattern').append(new Option('Som resten', ''), ...FILL_PATTERNS.map((k) => new Option(FILL_LABELS[k], k)));
  for (const b of $('sel-scope').children) b.addEventListener('click', () => setSelScope(b.dataset.scope));
  $('sel-color').addEventListener('input', (e) => stageSel?.layerIndex != null && setPenColor(stageSel.layerIndex, e.target.value));
  $('btn-sel-open').addEventListener('click', openSelected);
  $('btn-sel-remove').addEventListener('click', removeSelected);
  $('area-pattern').addEventListener('change', (e) => setAreaFill({ fillPattern: e.target.value }));
  for (const [id, key] of [['area-spacing', 'fillSpacingMm'], ['area-angle', 'fillAngleDeg']]) {
    $(id).addEventListener('change', (e) => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v)) setAreaFill({ [key]: Math.max(Number(e.target.min), Math.min(Number(e.target.max), v)) });
    });
  }
  window.addEventListener('keydown', (e) => {
    if (!stageSel || !['Delete', 'Backspace', 'Escape'].includes(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target instanceof Element ? e.target : null;
    if (el && (el.matches('textarea, select, input') || el.isContentEditable || document.querySelector('dialog[open], .compare-modal:not([hidden])'))) return;
    if (tool !== 'view') return;
    e.preventDefault();
    if (e.key === 'Escape') selectFillLayer(null);
    else removeSelected();
  });
  $('btn-stage-list').addEventListener('click', openStageList);
  $('btn-stage-list-close').addEventListener('click', () => $('stage-list').close());
  $('stage-list').addEventListener('click', (e) => { if (e.target === $('stage-list')) $('stage-list').close(); });
}

// ---------------------------------------------------------------- «☰ Alt på tegningen»
function openStageList() {
  // På mobil ligger knappen i «Verktøy», som ellers blir stående foran tegningen
  const sheet = document.getElementById('btn-phone-tools');
  if (sheet?.getAttribute('aria-expanded') === 'true') sheet.click();
  renderStageList();
  const dlg = document.getElementById('stage-list');
  if (!dlg.open) dlg.showModal();
}

function refreshStageList() {
  if (document.getElementById('stage-list')?.open) renderStageList();
}
function renderStageList() {
  const root = document.getElementById('stage-list-items');
  if (!root) return;
  const dlg = document.getElementById('stage-list');
  const layers = layerSources();
  const row = ({ name, color, onColor, edit, remove, removeText = '🗑 Ta bort', back, plain }) => {
    const li = document.createElement('li');
    if (color) {
      const c = document.createElement('input');
      c.type = 'color';
      c.value = hex6(color);
      c.title = 'Fargen på pennen til laget';
      c.setAttribute('aria-label', 'Fargen på pennen til laget');
      c.addEventListener('change', () => onColor(c.value));
      li.append(c);
    }
    const span = document.createElement('span');
    span.className = `stage-list-name${plain ? ' no-i18n' : ''}`;
    span.textContent = name;
    li.append(span);
    const button = (text, fn, cls = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = text;
      b.setAttribute('aria-label', `${tr(text.replace(/^\S+ /, ''))}: ${tr(name)}`);
      b.addEventListener('click', fn);
      li.append(b);
    };
    if (edit) button('✎ Endre', () => { dlg.close(); edit(); });
    if (remove) button(removeText, remove);
    if (back) button('↺ Hent tilbake', back);
    return li;
  };
  const groups = [];
  const group = (title, rows) => { if (rows.length) groups.push([title, rows]); };

  // Lagene fra mønstrene
  group('Tegningen', layers.filter((l) => !l.removed && l.polylines?.length !== 0 && !itemsOfLayer(l, state.globals).length).map((l) => row({
    name: `${l.layerIndex + 1}. ${layerTitle(l)}`,
    color: state.globals.singleColor ? null : penColors()[l.layerIndex] || l.color || layerColor(l.layerIndex),
    onColor: (c) => setPenColor(l.layerIndex, c),
    edit: () => {
      const it = fillItems().find((q) => q.key === l.fillKey);
      const drawn = result.layers.find((q) => q.layerIndex === l.layerIndex) || l;
      selectFillLayer(it && fillItems().length > 1 ? it : null, selectLayer(drawn.fillKey === l.fillKey ? drawn : l, { fill: fillItems().length > 1 && !!it }));
      openSelected();
    },
    remove: () => removeLayer({ ...l, mergedFrom: null }),
  })));
  // Det som er lagt til gjennom innstillinger
  const now = stageItemsNow(state.globals, result?.layers, stackUsesMap());
  // Har tingen sin egen penn, kan fargen endres her
  const setting = (it) => {
    const own = it.screen || state.globals.singleColor ? null : layers.find((l) => it.layer?.includes(l.name) && !isPatternKey(l.fillKey));
    return row({ name: it.name, color: own && (penColors()[own.layerIndex] || own.color), onColor: (c) => setPenColor(own.layerIndex, c), edit: () => openSetting(it.open), remove: () => changeSettings(it.off()) });
  };
  group('Lagt til på arket', now.filter((it) => !it.screen).map(setting));
  const screen = now.filter((it) => it.screen).map(setting);
  if (stackUsesImage() && currentImage && imageShown()) screen.unshift(row({ name: 'Bildet bak strekene', edit: () => setTool('image'), remove: () => { toggleImageShown(); renderStageList(); } }));
  if (coalData() && coalRun.view !== 'lines') screen.unshift(row({ name: 'Kullstrekene', remove: () => { document.querySelector('[data-coal-view="lines"]').click(); renderStageList(); } }));
  group('Vises bare på skjermen', screen);

  // Det som er tatt bort
  const gone = [];
  for (const it of rawResult?.fillLayers || []) {
    const e = entryAt(it.key);
    if (e && removedLayersOf(e.params).includes(it.sub)) gone.push(row({ name: `${it.layerIndex + 1}. ${layerTitle({ ...it, stackIndex: it.stackIndex })}`, back: () => setLayerRemoved(it.key, false) }));
  }
  if (state.globals.layerDistribution && state.globals.layerDistribution !== 'generator') for (const n of removedPensOf(state.globals)) gone.push(row({ name: `Lag ${n + 1}`, back: () => {
    state.globals.removedPens = removedPensOf(state.globals).filter((q) => q !== n);
    saveState();
    scheduleRecompute();
  } }));
  // Hjelpestrekene til en algoritme med sin egen hånd har ikke noe eget felt i panelet
  if (state.globals.handGuidesOff && state.stack.some((e) => e.hand && !['global', 'none'].includes(e.hand))) gone.push(row({ name: 'Hjelpestreker', back: () => {
    delete state.globals.handGuidesOff;
    saveState();
    scheduleRecompute();
  } }));
  const areas = areaFillsOf(state.globals).length;
  if (areas) gone.push(row({ name: areas === 1 ? '1 felt med eget fyll' : `${areas} felt med eget fyll`, back: () => {
    delete state.globals.areaFills;
    saveState();
    scheduleRecompute();
  } }));
  if (state.globals.lineEdits?.length) gone.push(row({ name: 'Endringer av noder', back: () => { document.getElementById('btn-node-clear').click(); renderStageList(); } }));
  if (state.globals.eraseMarks?.length) gone.push(row({ name: 'Viskede streker', back: () => { lineEraseClear(); updateLegend(); } }));
  group('Tatt bort eller endret for hånd', gone);

  const top = root.scrollTop;
  root.replaceChildren(...groups.flatMap(([title, rows]) => {
    const h = document.createElement('h3');
    h.textContent = title;
    const ul = document.createElement('ul');
    ul.append(...rows);
    return [h, ul];
  }));
  if (!groups.length) root.textContent = 'Arket er tomt.';
  root.scrollTop = top;
}

/** En ny tegning starter uten det som var tatt bort for hånd i den forrige. */
function clearStageEdits() {
  for (const k of ['areaFills', 'removedPens', 'handGuidesOff']) delete state.globals[k];
  for (const k of ['eraseMarks', 'lineEdits']) if (state.globals[k]?.length) state.globals[k] = [];
  forgetLineErase();
  stageSel = null;
}

/** Fyllet i hvert lag til PDF-en med innstillinger. */
function layerFillSections(i) {
  const e = fillEntries()[i];
  return fillItems().filter((it) => it.index === i && hasOwnChoice(it)).map((it) => ({
    title: `Fyll i laget: ${tr(it.name || getGenerator(e.generatorId).meta.name)}`,
    rows: paramRows(isPart(it.sub) ? PART_DEFS : LAYER_FILL_DEFS, layerFillValues(e, it.sub, state.globals, it.own)),
  }));
}

function refreshGenRelevance() {
  paintHowTo();
  paintWidthRead();
  const root = document.getElementById('gen-params');
  const gid = state.generatorId;
  const hide = uiLevel === 'beginner' ? (d) => isAdvanced(d, gid) : null;
  const n = !root ? 0 : refreshRelevance(root, { layerCount: state.globals.layerCount, ...(currentGenerator().meta.sharedFill ? { ...state.globals, knotFillArea: knotAreaOf(state.globals) } : {}), ...currentParams() }, revealed.has(root) ? null : hide);
  for (const box of root?.querySelectorAll('.hand-fill') ?? []) refreshRelevance(box, state.globals);
  if (root) paintLevelMore(root, n, FIELDS_HIDDEN, refreshGenRelevance);
  const sg = document.querySelector('#gen-params .suggest-globals');
  const cond = currentGenerator().meta.suggestGlobalsIf;
  if (sg) sg.hidden = !!cond && !cond(currentParams());
  updateSeedNote();
  refreshDynamicSelects();
}

/** Alle algoritmene i det skjulte nedtrekket. Velgeren (core/algoPicker.js) er det brukeren ser. */
function fillGeneratorOptions() {
  const sel = document.getElementById('generator-select');
  sel.innerHTML = '';
  for (const m of buildAreas(GENERATORS.map((g) => g.meta)).flatMap((a) => a.groups).flatMap((g) => g.items)) sel.add(new Option(m.name, m.id));
  sel.value = state.generatorId;
}

function switchGenerator(newId) {
  if (newId === state.generatorId) return;
  addRecentGen(newId);
  if (!currentImage) orientOnEnsure = true;
  if (state.keepOnSwitch) {
    // Behold det forrige som lag: den nye algoritmen legges oppå i stabelen
    forgetCheckFixes();
    syncActiveLayer();
    const g = getGenerator(newId);
    state.stack.splice(state.activeLayer + 1, 0, { generatorId: g.meta.id, params: { ...(state.paramsByGenerator[g.meta.id] || defaultParams(g)) }, enabled: true });
    activateLayer(state.activeLayer + 1);
    applyAutoOrientation();
    scheduleRecompute();
    return;
  }
  fillSub = null;
  state.generatorId = newId;
  // Mitt standardoppsett brukes når algoritmen ikke er endret ennå
  {
    const g = getGenerator(newId);
    const mine = userDefaultFor(g.meta.id);
    const cur = state.paramsByGenerator[g.meta.id];
    if (mine && (!cur || !keySet(state.userSet, g.meta.id).size)) state.paramsByGenerator[g.meta.id] = startParams(g);
  }
  // Viskede linjer hører til tegningen som var; ny algoritme starter uten
  clearStageEdits();
  forgetCheckFixes();
  for (const [k, v] of Object.entries(mapTextFor(currentGenerator().meta, state.globals))) setGlobal(k, v);
  syncActiveLayer();
  buildGeneratorPanel();
  renderStack();
  updateImagePanelVisibility();
  restPaper();
  applyAutoOrientation();
  // Verktøyene til den valgte algoritmen åpnes
  const genDet = document.getElementById('gen-title')?.closest('details');
  if (genDet) genDet.open = true;
  if (!autoSuggestForImage()) scheduleRecompute();
}

/** Bruker «Foreslå innstillinger» av seg selv første gang et opplastet bilde møter en bildealgoritme. */
const autoTuned = new Set();
function autoSuggestForImage() {
  const gen = currentGenerator();
  if (woodDemoAuto || gen.meta.readsRawImage || !needsImage(gen, currentParams()) || state.globals.imageAutoSuggest === false || !currentImage || currentImage.name === 'demo') return false;
  const key = `${currentImage.id}:${gen.meta.id}`;
  if (autoTuned.has(key)) return false;
  autoTuned.add(key);
  suggestFromImage();
  return true;
}

/** Navneforslag for nye oppsett (Urtica 25. des.): «<Algoritme> N», første ledige nummer. Kan overskrives. */
function suggestPresetName() {
  const design = String(state.globals.designName || '').trim();
  const taken = new Set(listPresets().map((p) => (typeof p === 'string' ? p : p.name)));
  // Designnavnet foreslås først (Urtica 25. des.)
  if (design && !taken.has(design)) return design;
  const base = design || tr(currentGenerator().meta.name);
  let n = 1;
  while (taken.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}
function refreshPresetNameSuggestion() {
  const input = document.getElementById('preset-name');
  if (!input) return;
  try {
    input.placeholder = suggestPresetName();
  } catch {
    /* lagringen er utilgjengelig */
  }
}

/** Algoritmens navn i den tomme toppkanten av tegneflaten. */
function updateStageTitle() {
  const el = document.getElementById('stage-title');
  if (!el) return;
  const gen = currentGenerator();
  el.textContent = gen.meta.name;
  el.title = DESCRIPTIONS[gen.meta.id] || '';
}

/** Knapp «↑ Til toppen» i panelet: vises når panelet er rullet ned (alle skjermer). */
function bindPanelTop() {
  const btn = document.getElementById('btn-panel-top');
  const panel = document.getElementById('panel');
  if (!btn || !panel) return;
  const scroller = () => (panel.scrollHeight > panel.clientHeight + 4 && getComputedStyle(panel).overflowY !== 'visible' ? panel : document.scrollingElement);
  const update = () => btn.classList.toggle('show', scroller().scrollTop > 400);
  panel.addEventListener('scroll', update, { passive: true });
  window.addEventListener('scroll', update, { passive: true });
  btn.addEventListener('click', () => {
    scroller().scrollTo({ top: 0, behavior: 'smooth' });
    panel.scrollTo?.({ top: 0, behavior: 'smooth' });
    document.getElementById('btn-algo-open')?.focus({ preventScroll: true });
  });
  update();
}

/** Små forklaringer ved pekeren (title) kan slås av under «Utseende». Huskes på enheten.
 *  Avslått: title flyttes til data-tip, også for elementer som lages senere. */
const TIPS_KEY = 'penplotter-generator:tooltips';
let tipsOff = false;
let tipsObserver = null;
function stripTitles(root) {
  const els = root.querySelectorAll ? root.querySelectorAll('[title]') : [];
  for (const el of [root, ...els]) {
    if (!el.getAttribute || !el.hasAttribute('title')) continue;
    if (el.closest?.('svg')) continue;
    el.dataset.tip = el.getAttribute('title');
    el.removeAttribute('title');
  }
}
function applyTooltips(on) {
  tipsOff = !on;
  document.body.classList.toggle('no-tips', tipsOff);
  if (tipsOff) {
    stripTitles(document.body);
    if (!tipsObserver) {
      tipsObserver = new MutationObserver((muts) => {
        if (!tipsOff) return;
        for (const m of muts) {
          if (m.type === 'attributes') stripTitles(m.target);
          else for (const n of m.addedNodes) if (n.nodeType === 1) stripTitles(n);
        }
      });
    }
    tipsObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });
  } else {
    tipsObserver?.disconnect();
    for (const el of document.querySelectorAll('[data-tip]')) {
      el.setAttribute('title', el.dataset.tip);
      delete el.dataset.tip;
    }
  }
}
function bindTooltipToggle() {
  const box = document.getElementById('tooltips-toggle');
  let on = true;
  try {
    on = localStorage.getItem(TIPS_KEY) !== 'off';
  } catch {
    /* standard: på */
  }
  if (box) {
    box.checked = on;
    box.addEventListener('change', () => {
      try {
        localStorage.setItem(TIPS_KEY, box.checked ? 'on' : 'off');
      } catch {
        /* ikke lagret */
      }
      applyTooltips(box.checked);
    });
  }
  if (!on) applyTooltips(false);
}

const GEN_FAV_KEY = 'penplotter-generator:fav-generators:v1';
function readGenFavs() {
  try {
    const v = JSON.parse(localStorage.getItem(GEN_FAV_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
// Sist brukte algoritmer, vist i velgeren
const GEN_RECENT_KEY = 'penplotter-generator:recent-generators:v1';
function readRecentGens() {
  try {
    const v = JSON.parse(localStorage.getItem(GEN_RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter((id) => getGenerator(id).meta.id === id) : [];
  } catch {
    return [];
  }
}
let recentGone = []; // det som er tatt bort fra listen, så Angre kan hente det tilbake
function saveRecentGens(list) {
  try {
    localStorage.setItem(GEN_RECENT_KEY, JSON.stringify(list));
  } catch {
    /* ikke lagret */
  }
}
function addRecentGen(id) {
  const [list, gone] = useRecent(readRecentGens(), recentGone, id);
  recentGone = gone;
  saveRecentGens(list);
}
/** Tar bort én eller flere fra «Sist brukt». Ett steg å angre. */
function dropRecentGens(ids) {
  if (history.last !== snapState()) recordNow();
  const [list, gone] = dropRecent(readRecentGens(), recentGone, ids);
  recentGone = gone;
  saveRecentGens(list);
  recordNow();
  updateHistoryButtons();
}
function toggleGenFav(id) {
  const list = readGenFavs();
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1);
  else list.push(id);
  try {
    localStorage.setItem(GEN_FAV_KEY, JSON.stringify(list));
  } catch {
    /* ikke lagret */
  }
  paintGenFav();
}
/** Kortet øverst i panelet: bildet, navnet og gruppen til algoritmen som er valgt. */
function paintAlgoCard() {
  const { meta } = currentGenerator();
  document.getElementById('algo-current-pic').replaceChildren(algoThumb(meta.id));
  document.getElementById('algo-current-name').textContent = meta.name;
  paintAlgoPlace();
}
const algoTree = buildTree(GENERATORS.map((g) => g.meta));
/** «Område › Gruppe › Variant» på kortet. Settes sammen av oversatte navn, så den må tegnes på nytt når språket byttes. */
function paintAlgoPlace() {
  const { meta } = currentGenerator();
  const variant = currentVariant(meta, currentParams());
  document.getElementById('algo-current-place').textContent = nodePath(nodeOf(algoTree, meta.id)?.up)
    .map((n) => groupLabel(n.name, tr))
    .concat(variant ? speciesName(tr(variant.name)) : [])
    .join(' › ');
}
function paintGenFav() {
  const btn = document.getElementById('btn-gen-fav');
  if (!btn) return;
  const on = readGenFavs().includes(state.generatorId);
  btn.textContent = on ? '★' : '☆';
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-pressed', String(on));
  btn.title = on ? 'Fjern algoritmen fra favoritter' : 'Legg algoritmen til i favoritter (vises øverst i listen)';
}

let algoPicker = null;
let mobile = null; // mobilvisningen (core/mobileLayout.js)
/** Første gang programmet åpnes på en enhet, vises velgeren som startside. Ikke når en lenke åpner en ferdig tegning. */
const CLOUD_KEY = 'penplotter-generator:overview-cloud:v1';
const START_KEY = 'penplotter-generator:start-shown:v1';
function showStartPage() {
  if (/[#&]k=/.test(location.hash)) return;
  try {
    if (localStorage.getItem(START_KEY)) return;
    localStorage.setItem(START_KEY, '1');
  } catch {
    return; // kan ikke huskes: ikke vis den hver gang
  }
  algoPicker.open({ start: true });
}

const showKeepOnSwitch = () => (document.getElementById('keep-on-switch').checked = !!state.keepOnSwitch);
function buildGeneratorSelect() {
  const sel = document.getElementById('generator-select');
  fillGeneratorOptions();
  document.getElementById('btn-gen-fav').addEventListener('click', () => toggleGenFav(state.generatorId));
  sel.addEventListener('change', () => switchGenerator(sel.value));
  algoPicker = createAlgoPicker({
    metas: GENERATORS.map((g) => g.meta),
    tr,
    current: () => state.generatorId,
    favorites: readGenFavs,
    recent: readRecentGens,
    dropRecent: dropRecentGens,
    undo: undoHistory,
    toggleFavorite: toggleGenFav,
    // Et helt filnavn eller en forkortelse fra et filnavn finner algoritmen, uansett språk
    findNamed: modulesInFilename,
    image: imageForPicker,
    pickImage: () => document.getElementById('image-input').click(),
    startCloud: () => {
      try {
        return localStorage.getItem(CLOUD_KEY) === '1';
      } catch {
        return false;
      }
    },
    keepCloud: (on) => {
      try {
        localStorage.setItem(CLOUD_KEY, on ? '1' : '0');
      } catch {
        /* lagring er av */
      }
    },
    chosen: () => currentVariant(currentGenerator().meta, currentParams())?.id || '',
    choose: (id, variant) => {
      sel.value = id;
      switchGenerator(id);
      if (variant) pickVariant(variant);
      mobile?.nextStep(); // neste steg på mobil
    },
    upload: (id) => {
      sel.value = id;
      switchGenerator(id);
      mobile?.nextStep();
      openUpload('model-section');
    },
  });
  document.getElementById('btn-algo-open').addEventListener('click', () => algoPicker.open({ atCurrent: true }));
  document.getElementById('btn-algo-change').addEventListener('click', () => algoPicker.open());
  document.getElementById('btn-home').addEventListener('click', () => algoPicker.open());
  document.getElementById('btn-stage-back').addEventListener('click', () => algoPicker.open({ atCurrent: true }));
  document.getElementById('btn-algo-search').addEventListener('click', () => algoPicker.open({ withSearch: true }));
  document.getElementById('btn-algo-cloud').addEventListener('click', () => algoPicker.open({ asCloud: true }));
  const keep = document.getElementById('keep-on-switch');
  showKeepOnSwitch();
  keep.addEventListener('change', () => {
    state.keepOnSwitch = keep.checked;
    saveState();
  });
}

// ---------------------------------------------------------------- utseende

const THEME_KEY = 'penplotter-theme';
function loadTheme() {
  try {
    // Bare et tema brukeren selv har valgt huskes; ellers er lyst tema standard
    const t = JSON.parse(localStorage.getItem(THEME_KEY));
    return t && t.chosen ? t : { id: 'light', custom: t?.custom };
  } catch {
    return { id: 'light' };
  }
}
function applyTheme(t) {
  const vars = themeVars(themeColors(t.id, t.custom));
  for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty(k, v);
  document.documentElement.dataset.scheme = vars['color-scheme'] || 'light';
}
applyTheme(loadTheme());

/** Lenke (eller ren tekst) til en kilde: [tekst, url]. */
function creditLink([text, url]) {
  if (!url) return document.createTextNode(text);
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = text;
  return a;
}

// Takk og kilder: alle algoritmer, felles motorer og data med lenker.
function buildCreditsSection() {
  const root = document.getElementById('credits-list');
  if (!root) return;
  const add = (title, items) => {
    const h = document.createElement('h3');
    h.textContent = title;
    const ul = document.createElement('ul');
    for (const it of items) {
      const li = document.createElement('li');
      if (it.name) { const b = document.createElement('b'); b.textContent = it.name; li.append(b, ': '); it.items.forEach((c, i) => { if (i) li.append(' · '); li.append(creditLink(c)); }); if (it.examples) { li.append(' ', EXAMPLES_INTRO, ' '); it.examples.forEach((c, i) => { if (i) li.append(' · '); li.append(creditLink(c)); }); } }
      else li.append(creditLink(it));
      ul.append(li);
    }
    root.append(h, ul);
  };
  add('Data og kode fra andre', DATA_CREDITS);
  add('Felles byggesteiner', ENGINE_CREDITS);
  add('Designlære: proporsjoner og farger', DESIGN_CREDITS);
  const algos = GENERATORS.filter((g) => ALGO_CREDITS[g.meta.id]).map((g) => ({ name: g.meta.name, items: ALGO_CREDITS[g.meta.id], examples: MOTIF_EXAMPLES[g.meta.id] }));
  add('Algoritmene', algos);
}

// Personvern: slett alt programmet har lagret i nettleseren (to trykk for å bekrefte).
function buildPrivacySection() {
  const btn = document.getElementById('btn-forget-local');
  const status = document.getElementById('privacy-status');
  if (!btn) return;
  let armed = false;
  btn.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      btn.textContent = 'Trykk igjen for å slette innstillinger, lagrede oppsett, tekstutkast, skrifter, håndskrift, tema og siste bilde';
      setTimeout(() => { armed = false; btn.textContent = 'Glem alt som er lagret på denne enheten'; }, 6000);
      return;
    }
    const n = clearOwnKeys(localStorage);
    clearOwnKeys(sessionStorage);
    clearLastImage();
    saveCalendarDesign(null);
    clearRuntimeCache();
    skipSave = true;
    status.textContent = `Slettet ${n} lagrede elementer. Siden lastes på nytt …`;
    setTimeout(() => location.reload(), 900);
  });
}

function buildThemeSection() {
  const sel = document.getElementById('theme-select');
  const box = document.getElementById('theme-custom');
  if (!sel) return;
  for (const [id, t] of [...Object.entries(THEMES), ['custom', { label: 'Egne farger' }]]) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = t.label;
    sel.append(o);
  }
  let theme = loadTheme();
  const inputs = [...box.querySelectorAll('input[type=color]')];
  const paint = (save = true) => {
    sel.value = theme.id;
    box.hidden = theme.id !== 'custom';
    const c = themeColors(theme.id, theme.custom);
    for (const inp of inputs) inp.value = c[inp.dataset.k];
    applyTheme(theme);
    if (!save) return;
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify({ ...theme, chosen: true }));
    } catch {}
  };
  sel.addEventListener('change', () => {
    // Egne farger starter fra temaet du hadde
    theme = sel.value === 'custom' ? { id: 'custom', custom: { ...themeColors(theme.id, theme.custom) } } : { id: sel.value, custom: theme.custom };
    paint();
  });
  for (const inp of inputs)
    inp.addEventListener('input', () => {
      theme = { id: 'custom', custom: { ...themeColors(theme.id, theme.custom), [inp.dataset.k]: inp.value } };
      paint();
    });
  paint(false);
}

function setSeed(seed) {
  const s = Math.max(1, Math.min(999999, Math.round(seed) || 1));
  state.globals.seed = s;
  document.getElementById('seed-input').value = s;
  scheduleRecompute();
}

function bindTopControls() {
  const seedInput = document.getElementById('seed-input');
  seedInput.value = state.globals.seed;
  seedInput.addEventListener('change', () => setSeed(parseInt(seedInput.value, 10)));
  document.getElementById('btn-seed-prev').addEventListener('click', () => setSeed(state.globals.seed - 1));
  document.getElementById('btn-seed-next').addEventListener('click', () => setSeed(state.globals.seed + 1));
  document.getElementById('btn-seed-random').addEventListener('click', () => {
    // Algoritmer uten tilfeldighet: terningen gir nye harmoniske innstillinger i stedet
    if (!document.getElementById('seed-note').hidden) rollDice();
    else setSeed(randomSeed());
  });
  document.getElementById('btn-reset-params').addEventListener('click', resetGenerator);
  document.getElementById('btn-svg').addEventListener('click', () => checkFirst(downloadSVG));
  document.getElementById('btn-png').addEventListener('click', downloadPNG);
  document.getElementById('btn-pdf').addEventListener('click', downloadPDF);
  document.getElementById('btn-cancel').addEventListener('click', cancelCompute);

  window.addEventListener('keydown', (e) => {
    // Snarveier bare når man ikke skriver i et felt (tekstfelt, tekstområde, nedtrekk, redigerbart)
    const el = e.target instanceof Element ? e.target : document.activeElement;
    const tag = el?.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;
    if (tag === 'INPUT' && el.type !== 'range' && el.type !== 'checkbox') return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    if (e.key === 'r' || e.key === 'R') setSeed(randomSeed());
    // Urtica 25. des.: 1 = SVG, 2 = PDF med innstillinger, 3 = PNG.
    // Både tallrekken og talltastaturet (e.code Numpad1–3 virker også når Num Lock er av).
    const num = { Digit1: '1', Numpad1: '1', Digit2: '2', Numpad2: '2', Digit3: '3', Numpad3: '3' }[e.code] || e.key;
    if (e.key === 's' || e.key === 'S' || num === '1') { e.preventDefault(); checkFirst(downloadSVG); }
    else if (num === '2') { e.preventDefault(); downloadPDF(); }
    else if (num === '3') { e.preventDefault(); downloadPNG(); }
  });
  bindExportMenu();
  bindPlotCheck();
}

/** «Mer ▾» øverst: alle formater samlet på ett sted. */
function bindExportMenu() {
  const btn = document.getElementById('btn-export-more');
  const menu = document.getElementById('export-menu');
  if (!btn || !menu) return;
  const close = () => {
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.hidden = !menu.hidden;
    btn.setAttribute('aria-expanded', String(!menu.hidden));
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !menu.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) close();
  });
  menu.addEventListener('click', (e) => {
    const item = e.target.closest('[data-export]');
    if (!item) return;
    close();
    const k = item.dataset.export;
    if (k.startsWith('gear-')) downloadGears(k.slice(5));
    else if (k === 'svg') checkFirst(downloadSVG);
    else if (k === 'pdfSettings') downloadPDF();
    else if (k === 'png') downloadPNG();
    else if (k === 'bundle') checkFirst(downloadBundle);
    else if (k === 'qgis') downloadQgis();
    else if (k === 'pdf') downloadOther(k);
    else checkFirst(() => downloadOther(k));
  });
}

// ---------------------------------------------------------------- statistikk
function updateStats() {
  const $ = (id) => document.getElementById(id);
  if (!result) {
    for (const id of ['stat-lines', 'stat-lifts', 'stat-draw', 'stat-travel', 'stat-time']) $(id).textContent = '–';
    $('stat-ms').textContent = 'feil – se konsollen';
    return;
  }
  if (currentGenerator().meta.usesGears) refreshGearPanel();
  const t = result.stats.total;
  $('stat-lines').textContent = t.polylines.toLocaleString(LANG_LOCALES[getLang()]);
  $('stat-lifts').textContent = t.penLifts.toLocaleString(LANG_LOCALES[getLang()]);
  $('stat-draw').textContent = (t.drawMm / 1000).toFixed(1);
  $('stat-travel').textContent = (t.travelMm / 1000).toFixed(1);
  $('stat-time').textContent = formatDuration(t.seconds);
  $('stat-ms').textContent = `${Math.round(result.timing.generateMs + result.timing.postMs)} ms`;
  const ns = $('node-status');
  if (ns && t.nodesBefore != null) {
    const fmtN = (n) => String(n);
    const parts = [`Noder i tegningen: ${fmtN(t.nodesAfter)}.`];
    if (t.nodesBefore > t.nodesAfter) parts.push(`Før forenkling og sammenslåing: ${fmtN(t.nodesBefore)}.`);
    sentenceStatus(ns, parts);
  }
  const sn = $('shade-note');
  if (sn) sn.hidden = !result?.noShade;
  updateTileInfo();
  updateOneLineInfo();
  sentenceStatus($('travel-status'), [`Pennen flytter seg ${numText((t.travelMm / 1000).toFixed(1))} m i luften og løftes ${t.penLifts} ganger.`]);
  updatePenUsage();
  const pn = $('pen-notes');
  if (pn) {
    const notes = [...(result.notes || [])];
    if (t.dips) notes.unshift(`Pennen dyppes ${t.dips} ganger.`);
    pn.textContent = notes.join(' ');
    pn.hidden = !notes.length;
  }
}

// ---------------------------------------------------------------- sømløse mønstre
const TILE_TEXTS = {
  wrap: 'Mønsteret fortsetter rett over kanten, så skjøten ikke finnes.',
  motif: 'Tegningen gjentas som motiv.',
  mirror: 'Tegningen er speilet i kantene, så linjene møtes.',
  off: 'Dette verktøyet kan ikke gjøres sømløst, fordi tegningen hører til hele arket.',
};
/** Under innstillingene: hvordan mønsteret ble sømløst, og flisen som filer. */
function buildTileRow() {
  const box = document.createElement('div');
  box.id = 'tile-row';
  const status = document.createElement('p');
  status.id = 'tile-status';
  status.className = 'muted node-status';
  status.setAttribute('aria-live', 'polite');
  box.append(status);
  for (const [id, fmt, text, title] of [
    ['btn-tile-svg', 'svg', '⬇ Last ned flisen som SVG', 'Én flis i riktig størrelse, uten marg. Til plotter, Inkscape og Affinity'],
    ['btn-tile-png', 'png', '⬇ Last ned flisen som PNG', 'Én flis som bilde, klar til å gjentas på stoff, papir og skjerm'],
  ]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = id;
    btn.className = 'export-other';
    btn.textContent = text;
    btn.title = title;
    btn.addEventListener('click', () => downloadTile(fmt));
    box.append(btn);
  }
  const note = document.createElement('p');
  note.className = 'muted';
  note.textContent = 'Flisen har ingen marg, ramme eller signatur. Det som er visket ut eller flyttet for hånd på arket, er ikke med i den.';
  box.append(explainBox(note));
  return box;
}

function updateTileInfo() {
  const status = document.getElementById('tile-status');
  if (!status) return;
  const tile = result?.tile;
  const mm = (v) => numText(v.toFixed(1).replace('.0', ''));
  sentenceStatus(status, tile ? [TILE_TEXTS[tile.method], ...(tile.w ? [`Flisen er ${mm(tile.w)} × ${mm(tile.h)} mm.`] : [])] : []);
  document.getElementById('tile-row').hidden = !tile;
  for (const id of ['btn-tile-svg', 'btn-tile-png']) document.getElementById(id).hidden = !tile?.w;
  // Bare feltene som gjelder måten som er i bruk
  const show = (keys, on) => keys.forEach((k) => globalControls.get(k)?.classList.toggle('not-this-tile', !!tile && !on));
  show(['motifAcross', 'motifLayout', 'motifTurn', 'motifGapMm'], tile?.method === 'motif');
  show(['motifAirMm'], tile?.method === 'motif' && (state.stack.length > 1 ? enabledStack().map((e) => getGenerator(e.generatorId)) : [currentGenerator()]).some((g) => g.meta.traced));
  show(['tileAcross', 'tileShape'], tile?.method === 'mirror' || tile?.method === 'wrap');
  show(['tileFill', 'tileEdges'], tile?.method !== 'off');
}

/** Én flis som fil. Den regnes ut for seg, med de samme innstillingene som arket. */
async function downloadTile(fmt) {
  if (!result?.tile?.w || !lastRequest) return;
  const g = lastRequest.globals;
  // Bildet får litt ekstra rundt, så halve pennestreken fra naboflisen også kommer med. Det skjæres bort igjen
  const bleed = fmt === 'png' ? 3 : 0;
  let made;
  try {
    setBusy(true, 0);
    made = await client.run({ ...lastRequest, globals: oneTileGlobals(g, bleed) }, (v) => setBusy(true, v));
  } catch (err) {
    if (err?.cancelled) return;
    console.error('[penplotter] Feil i flisen:', err);
    return flashStage('Flisen kunne ikke lages. Prøv igjen.');
  } finally {
    setBusy(false);
  }
  colorLayers(made.layers);
  const layers = exportLayers(made.layers).filter((l) => l.baseName !== 'Fokuspunkt');
  const [w, h] = [made.tile.w, made.tile.h];
  const name = filename(fmt).replace(/(\.[^.]+)$/, `_${tr('flis')}$1`);
  if (fmt === 'svg') {
    const svg = exportSVG({ layers, paper: made.paper, penWidthMm: g.penWidthMm, meta: exportMeta(), background: exportBackground(), nodeType: g.svgNodeType });
    return saveFile(name, new Blob([svg], { type: 'image/svg+xml' }), 'image/svg+xml');
  }
  const dpi = Math.max(72, Math.min(600, Number(g.pngDpi) || 300));
  const px = Math.min(dpi / 25.4, 12000 / Math.max(w, h));
  // Hele piksler, ellers blir det en tynn stripe i skjøten
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.max(1, Math.round(w * px)), Math.max(1, Math.round(h * px))];
  const ctx = canvas.getContext('2d');
  if (!g.pngTransparent) {
    ctx.fillStyle = paperHex();
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.scale(canvas.width / w, canvas.height / h);
  ctx.translate(-bleed, -bleed);
  const seen = g.monochromePreview ? layers.map((l) => ({ ...l, color: isDarkPaper() ? '#ffffff' : '#111111' })) : layers;
  paintLayers(ctx, seen, px, Number(g.penWidthMm) || 0.4);
  const blob = await canvasToPng(canvas, px * 25.4);
  if (blob) return saveFile(name, blob, 'image/png');
}

/** «Én lang linje»: hva det ga, både ved knappen på tegningen og under innstillingen. */
function updateOneLineInfo() {
  syncViewToggles();
  const one = result?.stats.oneLine;
  const even = result?.stats.even;
  const info = document.getElementById('one-line-info');
  const status = document.getElementById('one-line-status');
  let short = '', parts = [];
  if (one?.blocked) {
    short = 'Virker ikke med denne pennen';
    parts = ['Pennen eller retningen på strekene er satt til å tegne bare én vei, så linjene kan ikke bindes sammen til én lang linje.'];
  } else if (one) {
    const pct = Math.round((100 * one.retraceMm) / Math.max(1, result.stats.total.drawMm - one.retraceMm));
    short = `${one.after} penneløft, før ${Math.max(one.before, one.after)}`;
    parts = [`Penneløft nå: ${one.after}.`, `Penneløft uten én lang linje: ${Math.max(one.before, one.after)}.`, `Tegnes to ganger: ${pct} % av strekene.`];
    if (even) parts.splice(2, 1, `Hver strek tegnes ${even.passes} ganger.`);
  } else if (even) {
    const lifts = result.stats.total.penLifts;
    parts = [even.passes > 1 ? `Hver strek tegnes ${even.passes} ganger.` : 'Hver strek tegnes én gang.', `Penneløft nå: ${lifts}.`, `Penneløft uten lange linjer: ${Math.max(even.before, lifts)}.`];
  }
  if (info) { info.textContent = short; info.title = parts.map(tr).join(' '); info.hidden = !short; }
  if (status) { sentenceStatus(status, parts); status.hidden = !parts.length; }
}

/** Meter strek for hver penn, og hvor mye av en ny penn det er når rekkevidden er oppgitt. */
function updatePenUsage() {
  const ul = document.getElementById('pen-usage');
  if (!ul) return;
  ul.replaceChildren(...penUsage(result?.layers || [], Number(state.globals.penInkMeters) || 0).map((u) => {
    const li = document.createElement('li');
    const m = numText(u.meters.toFixed(1));
    if (u.share == null) li.textContent = `Penn ${u.idx + 1} tegner ${m} m.`;
    else if (u.pens > 1) li.textContent = `Penn ${u.idx + 1} tegner ${m} m. Ha ${u.pens} penner klare.`;
    else li.textContent = `Penn ${u.idx + 1} tegner ${m} m, ${u.share < 0.01 ? 'under 1' : Math.round(u.share * 100)} % av en ny penn.`;
    li.classList.toggle('warn', u.pens > 1);
    return li;
  }));
}

function formatDuration(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} t ${m % 60} min`;
}

const isDarkPaper = () => DARK_PAPERS.has(state.globals.paperBackground);

/** Lag for eksport: på mørkt papir blir sort/standard strek hvit. */
/** Fokuspunktet til algoritmen (eller strekeffekten) i mm, eller null når algoritmen ikke har noe midtpunkt. */
function currentFocusMm() {
  const params = { layerCount: state.globals.layerCount, ...currentParams() };
  const g = state.globals;
  const cands = [
    ...currentGenerator().meta.params.filter((d) => d.key && isRelevant(d, params)).map((d) => [d, params]),
    ...GLOBAL_SECTIONS.flatMap((sec) => sec.params).filter((d) => d.key && /^fxCenterXPct$/.test(d.key) && isRelevant(d, g)).map((d) => [d, g]),
  ];
  for (const [d, src] of cands) {
    if (!/X/.test(d.key)) continue;
    const fr = focusFraction(d, src[d.key], src);
    if (!fr || !result?.paper) continue;
    const b = result.paper.boundsMm;
    return { x: b.x + b.w * fr.fx, y: b.y + b.h * fr.fy, arm: Math.max(4, Math.min(b.w, b.h) * 0.05) };
  }
  return null;
}

function exportLayers(from = result.layers) {
  const layers = forPlotter(from.filter((l) => !l.screenOnly), state.globals);
  // Fokuskrysset kommer bare med i filen når det er krysset av (Urtica 25. des.)
  if (state.globals.focusMarkInFile) {
    const f = currentFocusMm();
    if (f) {
      const idx = Math.max(-1, ...from.map((l) => l.layerIndex)) + 1;
      layers.push({ layerIndex: idx, name: 'Fokuspunkt', color: '#d81e1e', polylines: [[[f.x - f.arm, f.y], [f.x + f.arm, f.y]], [[f.x, f.y - f.arm], [f.x, f.y + f.arm]]] });
    }
  }
  // Lagnavnene i filen skrives på valgt språk
  for (let i = 0; i < layers.length; i++) if (layers[i].name) layers[i] = { ...layers[i], baseName: layers[i].name, name: isOwnLayerName(layers[i].name) ? layers[i].name : tr(layers[i].name) };
  if (!isDarkPaper()) return layers;
  return layers.map((l) => ({ ...l, color: l.color === '#111111' || l.color === '#000000' ? '#ffffff' : l.color }));
}

/** Oppdraget til workeren, men med hver strek for seg og tegnet én gang. */
const plainRequest = () => lastRequest && { ...lastRequest, globals: { ...lastRequest.globals, penLiftMode: 'ends', drawTimes: '1' } };
let plainClient = null;
/**
 * Lagene til alt annet enn pennen: kutting, fresing, broderi, QGIS og plakat. De lange linjene er laget for pennen, og
 * går på tvers av former som skal være lukkede. Derfor regnes tegningen ut en gang til, med strekene hver for seg.
 */
async function plainLayers() {
  if (!result.layers.some((l) => l.passes) || !plainRequest()) return result.layers;
  const raw = await (plainClient ??= new PlotWorkerClient()).run(plainRequest());
  const { layers } = withEdits(raw);
  colorLayers(layers);
  return layers;
}

const exportBackground = () => (isDarkPaper() ? PAPER_BACKGROUNDS[state.globals.paperBackground] : null);

function layerColor(idx) {
  const bg = state.globals.paperBackground;
  const dark = DARK_PAPERS.has(bg);
  if (state.globals.monochromePreview) return dark ? '#f1f1f1' : '#111111';
  const layer = result?.layers.find((l) => l.layerIndex === idx);
  const c = layer?.color || DEFAULT_LAYER_COLORS[idx % DEFAULT_LAYER_COLORS.length];
  if (dark && (c === '#111111' || c === '#000000')) return '#f1f1f1';
  return c;
}

// ---------------------------------------------------------------- egen form
// Kildebildet for en egen form holdes i minnet, så terskel og invertering kan endres etterpå
let shapeSourceImage = null;

function setShapeStatus(text) {
  const el = document.getElementById('custom-shape-status');
  if (el) el.textContent = text;
}

function describeCustomShape() {
  const cs = state.globals.customShape;
  if (!cs?.rings?.length) return 'Ingen egen form lastet opp ennå.';
  const pts = cs.rings.reduce((n, r) => n + r.length, 0);
  return `Egen form: ${cs.name} (${cs.rings.length} ${cs.rings.length === 1 ? 'omriss' : 'omriss'}, ${pts} punkter)`;
}

function useCustomShape(name, source, rings) {
  if (!rings.length) {
    setShapeStatus('Fant ingen form. Prøv en annen terskel eller en fil med tydelig silhuett.');
    return;
  }
  state.globals.customShape = { name, source, rings };
  setGlobal('shapeType', 'custom');
  setShapeStatus(describeCustomShape());
  scheduleRecompute();
}

let shapeSourceSvg = null;
function traceShapeSvg() {
  if (!shapeSourceSvg) return;
  const rings = ringsFromSvgText(shapeSourceSvg.text);
  // «Det hvite er formen»: alt rundt figurene (innenfor rammen rundt dem) blir formen
  if (state.globals.shapeImagePart === 'light' && rings.length) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const m = 0.06;
    rings.unshift([[x0 - m, y0 - m], [x1 + m, y0 - m], [x1 + m, y1 + m], [x0 - m, y1 + m]]);
  }
  useCustomShape(shapeSourceSvg.name, 'svg', rings);
}

function traceShapeImage() {
  if (!shapeSourceImage) return;
  const rings = ringsFromImage(shapeSourceImage, { threshold: state.globals.shapeImageThreshold ?? 0.5, invert: state.globals.shapeImagePart === 'light' });
  useCustomShape(shapeSourceImage.name || 'bilde', 'image', rings);
}

async function handleShapeFile(file) {
  try {
    setShapeStatus('Leser formen …');
    if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) {
      const text = await file.text();
      shapeSourceImage = null;
      shapeSourceSvg = { name: file.name.replace(/\.[^.]+$/, ''), text };
      traceShapeSvg();
    } else {
      shapeSourceSvg = null;
      shapeSourceImage = await loadImageFile(file, 1200);
      traceShapeImage();
    }
  } catch (err) {
    console.error(err);
    setShapeStatus('Kunne ikke lese filen: ' + (err?.message || err));
  }
}

/** Opplasting av håndskrevet signatur og knapper for plassering, størrelse og vinkel. */
function buildSignatureRow() {
  const wrap = document.createElement('div');
  wrap.className = 'signature-row';
  const up = document.createElement('label');
  up.className = 'link sig-upload';
  up.textContent = 'Last opp håndskrevet signatur (SVG)';
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.svg,image/svg+xml';
  inp.hidden = true;
  const status = document.createElement('small');
  status.className = 'field-help sig-status';
  const showStatus = () => {
    const sv = state.globals.signatureSvg;
    status.textContent = sv ? `Bruker «${sv.name}» (${sv.lines.length} streker).` : 'Ingen håndskrevet signatur lastet opp ennå.';
  };
  inp.addEventListener('change', async () => {
    const file = inp.files[0];
    inp.value = '';
    if (!file) return;
    try {
      const rings = ringsFromSvgText(await file.text(), document, { raw: true });
      const sig = normalizeSignature(rings, file.name.replace(/\.[^.]+$/, ''));
      if (!sig) throw new Error('Fant ingen streker i filen');
      state.globals.signatureSvg = sig;
      setGlobal('signatureSource', 'svg');
      setGlobal('showSignature', true);
      showStatus();
      saveState();
      scheduleRecompute();
    } catch (err) {
      status.textContent = 'Kunne ikke lese filen: ' + (err?.message || err);
    }
  });
  up.append(inp);
  const pad = document.createElement('div');
  pad.className = 'sig-pad';
  const nudge = (key, delta, min, max) => () => {
    const v = Math.max(min, Math.min(max, Math.round(((state.globals[key] ?? 0) + delta) * 10) / 10));
    setGlobal(key, v);
    saveState();
    scheduleRecompute();
  };
  const buttons = [
    ['←', 'Flytt til venstre', nudge('signatureOffsetXMm', -1, -100, 100)],
    ['→', 'Flytt til høyre', nudge('signatureOffsetXMm', 1, -100, 100)],
    ['↑', 'Flytt opp', nudge('signatureOffsetYMm', -1, -100, 100)],
    ['↓', 'Flytt ned', nudge('signatureOffsetYMm', 1, -100, 100)],
    ['−', 'Mindre', nudge('signatureSizeMm', -0.5, 1, 40)],
    ['+', 'Større', nudge('signatureSizeMm', 0.5, 1, 40)],
    ['⟲', 'Roter mot klokka', nudge('signatureAngleDeg', -3, -90, 90)],
    ['⟳', 'Roter med klokka', nudge('signatureAngleDeg', 3, -90, 90)],
    ['◎', 'Tilbake til utgangspunktet', () => {
      for (const k of ['signatureOffsetXMm', 'signatureOffsetYMm', 'signatureAngleDeg']) setGlobal(k, 0);
      saveState();
      scheduleRecompute();
    }],
  ];
  for (const [txt, title, fn] of buttons) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = txt;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', fn);
    pad.append(b);
  }
  wrap.append(up, status, pad);
  wrap._def = { type: 'custom', showIf: { showSignature: true } };
  showStatus();
  return wrap;
}

function buildCustomShapeRow() {
  const wrap = document.createElement('div');
  wrap.className = 'custom-shape';
  const up = document.createElement('label');
  up.className = 'link';
  up.textContent = 'Last opp egen form (SVG eller bilde)';
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.svg,image/svg+xml,image/*';
  inp.hidden = true;
  inp.addEventListener('change', () => {
    if (inp.files[0]) handleShapeFile(inp.files[0]);
    inp.value = '';
  });
  up.append(inp);
  const fromImg = document.createElement('button');
  fromImg.type = 'button';
  fromImg.className = 'link';
  fromImg.textContent = 'Bruk bildet fra Bilde-seksjonen som form';
  fromImg.addEventListener('click', async () => {
    if (!currentImage) await ensureImage();
    if (!currentImage) return setShapeStatus('Ingen bilde er valgt.');
    shapeSourceImage = effectiveImage();
    shapeSourceSvg = null;
    traceShapeImage();
  });
  const st = document.createElement('div');
  st.id = 'custom-shape-status';
  st.className = 'hint';
  st.textContent = describeCustomShape();
  wrap.append(up, fromImg, st);
  return wrap;
}

// ---------------------------------------------------------------- pennefarger
// Egne pennefarger per lag (også hvit, gull, sølv og kobber). Endrer bare fargen i
// forhåndsvisning og eksport, ikke linjene, så tegningen regnes ikke ut på nytt.
const PEN_COLORS = [
  ['', 'Automatisk'],
  ['#111111', 'Sort'],
  ['#555555', 'Grå'],
  ['#d6336c', 'Rosa'],
  ['#e03131', 'Rød'],
  ['#f08c00', 'Oransje'],
  ['#f2c200', 'Gul'],
  ['#2b8a3e', 'Grønn'],
  ['#0c8599', 'Turkis'],
  ['#1c7ed6', 'Blå'],
  ['#1b2a6b', 'Marineblå'],
  ['#7048e8', 'Lilla'],
  ['#8b5a2b', 'Brun'],
  ['#ffffff', 'Hvit'],
  ['#d4af37', 'Gull'],
  ['#c0c0c0', 'Sølv'],
  ['#b87333', 'Kobber'],
];
const PEN_PALETTES = {
  metallic: { label: 'Gull, sølv og kobber på sort', colors: ['#d4af37', '#c0c0c0', '#b87333', '#ffffff'], paper: 'black' },
  white: { label: 'Hvit penn på mørkeblått', colors: ['#ffffff', '#d4af37', '#c0c0c0'], paper: 'navy' },
  cmy: { label: 'Turkis, rosa og gul', colors: ['#0c8599', '#d6336c', '#f2c200', '#111111'], paper: 'white' },
};

function penColors() {
  return Array.isArray(state.globals.penColors) ? state.globals.penColors : [];
}

const editCache = createEditCache();
/** Bruker linjeviskelærets merker og endringene av noder på det generatoren ga (raskt, uten ny beregning). */
function deriveResult() {
  if (rawResult) result = withEdits(rawResult);
}
function withEdits(raw) {
  const marks = state.globals.eraseMarks || [];
  const qr = state.globals.qrOnSheet && sheetQr ? sheetQr : null;
  const edits = state.globals.lineEdits;
  const edited = marks.length || edits?.length ? editCache(raw.layers, marks, edits, raw.redraw) : null;
  if (!edited && !qr) return raw;
  let layers = edited ? edited.layers : raw.layers;
  if (qr) {
    const idx = Math.min(11, layers.reduce((m, l) => Math.max(m, l.layerIndex), -1) + 1);
    layers = [...layers, { layerIndex: idx, name: 'QR-kode med innstillingene', color: '#111111', polylines: qr }];
  }
  const out = { ...raw, layers, singles: edited?.singles, waitingEdits: edited?.waiting.length || 0, stats: computeStats(layers.filter((l) => !l.screenOnly), state.globals.plotSpeedMmPerSec ?? 50) };
  const one = raw.stats.oneLine;
  if (one) out.stats.oneLine = { ...one, after: out.stats.total.polylines };
  if (raw.stats.even) out.stats.even = raw.stats.even;
  return out;
}

// QR-kode på selve arket: lenke med innstillingene, tegnet som korte vannrette streker per mørk rute
let sheetQr = null;
async function buildSheetQr() {
  const g = state.globals;
  const paper = rawResult?.paper;
  if (!g.qrOnSheet || !paper) return null;
  let text;
  try {
    text = g.qrContent === 'code' ? await currentCode() : await currentShareLink();
  } catch {
    return null;
  }
  let qr;
  try {
    qr = qrcode(0, 'L');
    qr.addData(text, 'Byte');
    qr.make();
  } catch {
    return null;
  }
  const n = qr.getModuleCount();
  const size = Math.max(10, Number(g.qrSizeMm) || 25);
  const m = size / n;
  const edge = 5;
  const corner = g.qrCorner || 'br';
  const x0 = corner === 'tl' || corner === 'bl' ? edge : paper.widthMm - edge - size;
  const y0 = corner === 'tl' || corner === 'tr' ? edge : paper.heightMm - edge - size;
  const pen = Math.max(0.15, Number(g.penWidthMm) || 0.4);
  const lines = Math.max(1, Math.ceil(m / pen));
  const out = [];
  for (let r = 0; r < n; r++)
    for (let k = 0; k < lines; k++) {
      const y = y0 + r * m + ((k + 0.5) * m) / lines;
      let c = 0;
      while (c < n) {
        if (!qr.isDark(r, c)) { c++; continue; }
        let e = c;
        while (e < n && qr.isDark(r, e)) e++;
        // Pennen er rund: trekk endene inn en halv pennebredde så rutene ikke vokser
        const a = x0 + c * m + pen / 2, b = x0 + e * m - pen / 2;
        out.push(b > a ? [[a, y], [b, y]] : [[a, y], [a + 0.01, y]]);
        c = e;
      }
    }
  return out;
}

function applyPenColors() {
  if (result?.layers) colorLayers(result.layers);
}
function colorLayers(layers) {
  const pc = state.globals.singleColor ? [state.globals.singleColorHex] : penColors();
  for (const l of layers) {
    if (l.autoColor === undefined) l.autoColor = l.color;
    l.color = pc[l.layerIndex] || l.autoColor;
    const w = penWidthAt(l.layerIndex);
    if (w) l.penWidthMm = w;
    else delete l.penWidthMm;
  }
}

/** Samles lag med samme farge? Da må tegningen regnes ut på nytt når en farge endres. */
const mergingColors = () => mergesColors(state.globals, penAllowsReverse(state.globals));
/** Lagene slik de var før lag med samme farge ble samlet. */
const layerSources = () => (result?.layers || []).flatMap((l) => l.mergedFrom || [l]);

/** Pennens egen bredde, eller null når den følger hovedbredden. */
const penWidthAt = (idx) => cleanWidth(Array.isArray(state.globals.penWidths) ? state.globals.penWidths[idx] : null);
function setPenWidth(idx, width) {
  const pw = Array.isArray(state.globals.penWidths) ? state.globals.penWidths.slice() : [];
  while (pw.length <= idx) pw.push(null);
  pw[idx] = width;
  state.globals.penWidths = pw.some(Boolean) ? pw : [];
  applyPenColors();
  saveState();
  penRowCount = penRowKey(); // feltet viser allerede riktig verdi, så radene bygges ikke på nytt
  updateLegend();
  paintWidthRead();
  scheduleProfileCheck();
  p5inst?.redraw();
  // Lag med samme farge samles bare når pennene er like brede
  if ((mergingColors() && !state.globals.singleColor) || state.globals.fixThin || state.globals.fixWorn) scheduleRecompute();
  else schedulePlotCheck();
}

function setPenColor(idx, color) {
  if (state.globals.singleColor) {
    setSingleColor(color);
    return;
  }
  const pc = penColors().slice();
  while (pc.length <= idx) pc.push('');
  pc[idx] = color || '';
  state.globals.penColors = pc;
  applyPenColors();
  saveState();
  updateLegend();
  paintStackColors();
  p5inst?.redraw();
  if (mergingColors()) scheduleRecompute();
}
/** Fargen til «Ensfarget design». Tom = sort. */
function setSingleColor(color) {
  state.globals.singleColorHex = color || '#111111';
  applyPenColors();
  saveState();
  updateLegend();
  p5inst?.redraw();
}

let penRowCount = -1;
function penRowN() {
  if (state.globals.singleColor) return 1;
  const maxIdx = [...layerSources(), ...(result?.layers || [])].reduce((m, l) => Math.max(m, l.layerIndex), -1);
  return Math.min(12, Math.max(Math.round(state.globals.layerCount ?? 1), maxIdx + 1, 1));
}
/** Hele designet i én farge (Urtica 25. des.): alle lag får samme pennefarge. Lagene beholdes, så de kan fortsatt plottes hver for seg. */
function setOnePenColor(color) {
  state.globals.penColors = Array.from({ length: penRowN() }, () => color);
  applyPenColors();
  paintStackColors();
  saveState();
  updateLegend();
  p5inst?.redraw();
  if (mergingColors()) scheduleRecompute();
}
const penRowKey = () => [penRowN(), layerSources().map((l) => l.name).join(','), state.globals.singleColor ? state.globals.singleColorHex : penColors().join(','), JSON.stringify(state.globals.penWidths || []), state.globals.penWidthMm, getLang()].join('|');
function buildPenColorRows(force = false) {
  const root = document.getElementById('pen-colors');
  if (!root) return;
  const n = penRowN();
  const single = !!state.globals.singleColor;
  const names = new Map((single ? result?.layers || [] : [...layerSources(), ...(result?.layers || [])]).map((l) => [l.layerIndex, l.name]));
  const key = penRowKey();
  if (!force && key === penRowCount) return;
  penRowCount = key;
  root.innerHTML = '';
  const pc = single ? [state.globals.singleColorHex] : penColors();
  for (let i = 0; i < n; i++) {
    const row = document.createElement('div');
    row.className = 'pen-row';
    const lab = document.createElement('span');
    lab.className = 'pen-label';
    lab.textContent = `Penn ${i + 1}${names.get(i) ? ' · ' + names.get(i) : ''}`;
    const sel = document.createElement('select');
    const cur = pc[i] || '';
    for (const [hex, name] of PEN_COLORS) {
      const o = document.createElement('option');
      o.value = hex;
      o.textContent = name;
      sel.append(o);
    }
    if (cur && !PEN_COLORS.some(([h]) => h === cur)) {
      const o = document.createElement('option');
      o.value = cur;
      o.textContent = 'Egen farge';
      sel.append(o);
    }
    sel.value = cur;
    const pick = document.createElement('input');
    pick.type = 'color';
    pick.title = 'Velg en egen farge';
    pick.value = cur || layerColor(i);
    sel.addEventListener('change', () => {
      setPenColor(i, sel.value);
      pick.value = sel.value || layerColor(i);
    });
    pick.addEventListener('input', () => setPenColor(i, pick.value));
    pick.addEventListener('change', () => buildPenColorRows(true));
    const wide = numberInput();
    wide.title = 'Pennens egen bredde i mm. La feltet stå tomt for å bruke pennetykkelsen over.';
    wide.setAttribute('aria-label', tr(`Bredde på penn ${i + 1} (mm)`));
    wide.placeholder = numText(state.globals.penWidthMm);
    const own = penWidthAt(i);
    wide.value = own ? numText(own) : '';
    wide.addEventListener('change', () => {
      const n = readNumber(wide.value);
      // Tomt felt = følg hovedbredden. Er det ikke et tall, står den forrige bredden.
      const v = wide.value.trim() ? (Number.isFinite(n) ? clampNumber(n, PEN_WIDTH_MIN, PEN_WIDTH_MAX) : penWidthAt(i)) : null;
      wide.value = v ? numText(v) : '';
      setPenWidth(i, v);
    });
    const unit = document.createElement('span');
    unit.className = 'pen-unit no-i18n';
    unit.textContent = 'mm';
    row.append(lab, sel, pick, wide, unit);
    root.append(row);
  }
  // Hele designet i én farge: velg en farge (fargesirkelen åpnes), og alle lag får den
  const one = document.createElement('div');
  one.className = 'pen-row pen-one-color';
  const oneLab = document.createElement('span');
  oneLab.className = 'pen-label';
  oneLab.textContent = 'Hele designet i én farge';
  const onePick = document.createElement('input');
  onePick.type = 'color';
  onePick.title = 'Velg én farge for alle lag';
  onePick.value = pc[0] || layerColor(0);
  onePick.addEventListener('input', () => setOnePenColor(onePick.value));
  onePick.addEventListener('change', () => buildPenColorRows(true));
  one.append(oneLab, onePick);
  if (n > 1) root.append(one);
}

function applyPenPalette(id) {
  const pal = PEN_PALETTES[id];
  if (state.globals.singleColor) state.globals.singleColorHex = pal?.colors[0] || '#111111';
  if (id === 'reset') {
    state.globals.penColors = [];
  } else if (pal) {
    state.globals.penColors = pal.colors.slice();
    if (pal.paper) setGlobal('paperBackground', pal.paper);
  }
  applyPenColors();
  buildPenColorRows(true);
  saveState();
  updateLegend();
  p5inst?.redraw();
  if (mergingColors()) scheduleRecompute();
}

function buildPenColorSection() {
  const wrap = document.createElement('div');
  wrap.className = 'pen-colors-wrap';
  const title = document.createElement('div');
  title.className = 'param-heading';
  title.textContent = 'Pennefarger og bredder (forhåndsvisning og filer)';
  const rows = document.createElement('div');
  rows.id = 'pen-colors';
  const pal = document.createElement('select');
  pal.className = 'pen-palette';
  const first = document.createElement('option');
  first.value = '';
  first.textContent = 'Ferdige pennesett …';
  pal.append(first);
  for (const [id, p] of Object.entries(PEN_PALETTES)) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = p.label;
    pal.append(o);
  }
  const r = document.createElement('option');
  r.value = 'reset';
  r.textContent = 'Tilbake til automatiske farger';
  pal.append(r);
  pal.addEventListener('change', () => {
    if (pal.value) applyPenPalette(pal.value);
    pal.value = '';
  });
  wrap.append(title, rows, pal, buildColorHelp());
  return wrap;
}

// Offline-versjonen viser hvilken versjon den er, i stedet for nedlastingslenken
/** Installerbar nett-app (Urtica 25. des.): tjenestearbeider (sw.js) lagrer programmet i nettleseren,
 *  og «Installer» gir eget ikon. Uten støtte (offline-filen, testsiden i Claude, Firefox) vises veiledning og nedlasting. */
let installPrompt = null;
const isStandalone = () => matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
function setInstallStatus(text) {
  const el = document.getElementById('install-status');
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
}
/** Hvilken nettleser og hvilket system siden kjører i, slik at Installer-knappen kan vise riktig fremgangsmåte. */
function installPlatform() {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return 'ios';
  if (/Android/i.test(ua)) {
    if (/Firefox\//.test(ua)) return 'firefox-android';
    if (/SamsungBrowser/.test(ua)) return 'samsung';
    if (/EdgA\//.test(ua)) return 'edge-android';
    return 'chrome-android';
  }
  if (/Firefox\//.test(ua)) return /Windows/.test(ua) ? 'firefox-win' : 'firefox-other';
  if (/Edg\//.test(ua)) return 'edge';
  if (/OPR\//.test(ua)) return 'other';
  if (/Chrome\/|Chromium\//.test(ua)) return 'chrome';
  if (/Macintosh/.test(ua) && /Safari\//.test(ua)) return 'safari-mac';
  return 'other';
}
const INSTALL_HOW = {
  ios: 'Trykk Del-knappen (firkant med pil opp), velg «Legg til på Hjem-skjerm» og la «Åpne som nett-app» stå på hvis valget vises.',
  'chrome-android': 'Trykk menyen ⋮ › «Legg til på startskjermen» › «Installer».',
  'firefox-android': 'Trykk menyen ⋮ › «Installer».',
  samsung: 'Trykk installasjonsikonet i adressefeltet, eller menyen ☰ › «Legg til side på» › «Startskjerm».',
  'edge-android': 'Trykk menyen … › «Legg til på telefonen».',
  chrome: 'Trykk installasjonsikonet til høyre i adressefeltet, eller menyen ⋮ › «Cast, lagre og del» › «Installer siden som app».',
  edge: 'Trykk installasjonsikonet i adressefeltet, eller menyen … › «Apper» › «Installer dette nettstedet som en app».',
  'safari-mac': 'Velg menyen Arkiv › «Legg til i Dock» (macOS 14 Sonoma og nyere).',
  'firefox-win': 'Trykk knappen «Legg til fane på oppgavelinjen» til høyre i adressefeltet. Appen får UrticaOpenPlot-ikonet på oppgavelinjen og i Start-menyen. Vises ikke knappen, oppdater Firefox.',
  'firefox-other': 'Firefox på Mac og Linux kan ikke installere nett-apper. Last ned zip-filen under, som gir eget ikon, eller bruk Chrome, Edge eller Safari.',
  other: 'Se etter et installasjonsikon i adressefeltet eller i menyen. Finnes det ikke, last ned zip-filen under, som gir eget ikon.',
};
function showInstallHere() {
  const el = document.getElementById('install-here');
  if (!el) return;
  const text = isStandalone() || globalThis.__PP_OFFLINE__ ? '' : INSTALL_HOW[installPlatform()];
  el.textContent = text ? `${tr('I denne nettleseren:')} ${tr(text)}` : '';
  el.hidden = !text;
}
function openInstallSection() {
  const sec = document.getElementById('offline-section');
  if (!sec) return;
  sec.open = true;
  showInstallHere();
  const how = document.getElementById('install-how');
  if (how && !installPrompt) how.open = true;
  sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// Brukerveiledningen som PDF (Urtica 25. des.): én fil per språk i assets/guide (core/documentTitle.js), lagret i appen for bruk uten nett
function markGuideLang() {
  for (const b of document.querySelectorAll('[data-guide]')) b.setAttribute('aria-current', String(b.dataset.guide === getLang()));
}
// Skillelinjen mellom panelet og tegningen kan dras med mus, finger eller penn (Urtica 25. des.).
// Bredden huskes på denne enheten. Dobbeltklikk (eller dobbelttrykk) gir vanlig bredde igjen.
const PANEL_W_KEY = 'urtica-openplot:panel-w';
function panelWidthLimits() {
  return [220, Math.max(260, Math.round(window.innerWidth * 0.65))];
}
function setPanelWidth(px, save = false) {
  const root = document.documentElement;
  if (px == null) {
    root.style.removeProperty('--panel-user');
    try { localStorage.removeItem(PANEL_W_KEY); } catch {}
  } else {
    const [lo, hi] = panelWidthLimits();
    const w = Math.round(Math.max(lo, Math.min(hi, px)));
    root.style.setProperty('--panel-user', `${w}px`);
    if (save) try { localStorage.setItem(PANEL_W_KEY, String(w)); } catch {}
  }
  // Tegneflaten følger med (p5 lytter på resize)
  window.dispatchEvent(new Event('resize'));
}
function bindPanelResizer() {
  const handle = document.getElementById('panel-resizer');
  const panel = document.getElementById('panel');
  if (!handle || !panel) return;
  try {
    const saved = parseFloat(localStorage.getItem(PANEL_W_KEY));
    if (saved > 0) setPanelWidth(saved);
  } catch {}
  let drag = null;
  let raf = 0;
  let lastTap = 0;
  handle.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    if (now - lastTap < 350) {
      lastTap = 0;
      setPanelWidth(null);
      return;
    }
    lastTap = now;
    try { handle.setPointerCapture(e.pointerId); } catch {}
    drag = { id: e.pointerId, x0: e.clientX, w0: panel.getBoundingClientRect().width, w: null };
    handle.classList.add('dragging');
    document.body.classList.add('resizing');
  });
  handle.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    drag.w = drag.w0 + (e.clientX - drag.x0);
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (drag?.w != null) setPanelWidth(drag.w); });
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.w != null && Math.abs(drag.w - drag.w0) > 2) {
      setPanelWidth(drag.w, true);
      lastTap = 0;
    }
    drag = null;
    handle.classList.remove('dragging');
    document.body.classList.remove('resizing');
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  handle.addEventListener('dblclick', () => setPanelWidth(null));
  // Hold bredden innenfor skjermen når vinduet endres eller iPad-en snus
  window.addEventListener('orientationchange', () => setTimeout(() => {
    const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--panel-user'));
    if (cur > 0) setPanelWidth(cur);
  }, 300));
}

function bindGuide() {
  const status = document.getElementById('guide-status');
  for (const b of document.querySelectorAll('[data-guide]')) {
    b.addEventListener('click', async () => {
      const file = GUIDE_FILES[b.dataset.guide];
      const rel = `assets/guide/${file}`;
      try {
        if (location.protocol === 'file:') throw new Error('file');
        const res = await fetch(rel);
        if (!res.ok) throw new Error(String(res.status));
        await saveFile(file, await res.blob(), 'application/pdf');
        if (status) status.textContent = tr('Veiledningen er lastet ned.');
      } catch {
        // Offline-filen på egen datamaskin: PDF-ene ligger i mappen «veiledning» i zip-filen, ellers hentes de fra nettadressen
        if (status) status.textContent = tr('PDF-ene ligger også i mappen «veiledning» i offline-zip-filen.');
        const a = document.createElement('a');
        a.href = (PUBLIC_URL || '') + rel;
        a.target = '_blank';
        a.rel = 'noopener';
        a.click();
      }
    });
  }
  markGuideLang();
  showInstallHere();
  // Ikonfilene, til å gi en snarvei på skrivebordet UrticaOpenPlot-ikonet
  const iconStatus = document.getElementById('icon-status');
  for (const b of document.querySelectorAll('[data-iconfile]')) {
    b.addEventListener('click', async () => {
      const file = b.dataset.iconfile;
      const rel = `assets/icon/${file}`;
      try {
        if (location.protocol === 'file:') throw new Error('file');
        const res = await fetch(rel);
        if (!res.ok) throw new Error(String(res.status));
        await saveFile(file, await res.blob(), file.endsWith('.ico') ? 'image/x-icon' : 'image/png');
        if (iconStatus) iconStatus.textContent = tr('Ikonfilen er lastet ned.');
      } catch {
        if (iconStatus) iconStatus.textContent = tr('Ikonfilene ligger også i offline-zip-filen.');
        const a = document.createElement('a');
        a.href = (PUBLIC_URL || '') + rel;
        a.target = '_blank';
        a.rel = 'noopener';
        a.click();
      }
    });
  }
}
function bindInstall() {
  const top = document.getElementById('btn-install-top');
  const btn = document.getElementById('btn-install');
  if (globalThis.__PP_OFFLINE__ || isStandalone()) {
    if (top) top.hidden = true;
    if (isStandalone()) setInstallStatus('Appen er installert og kjører i eget vindu. Den virker uten nett.');
  }
  const ask = async () => {
    if (!installPrompt) return openInstallSection();
    installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    if (btn) btn.hidden = true;
    if (choice?.outcome === 'accepted') setInstallStatus('Appen installeres. Se etter ikonet UrticaOpenPlot.');
  };
  top?.addEventListener('click', ask);
  btn?.addEventListener('click', ask);
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    if (btn) btn.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    if (btn) btn.hidden = true;
    if (top) top.hidden = true;
    setInstallStatus('Appen er installert. Den virker uten nett.');
  });
  registerServiceWorker();
}
function registerServiceWorker() {
  if (globalThis.__PP_OFFLINE__ || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  // Testsiden i Claude ligger i en ramme der appen ikke kan installeres; da brukes bare vanlig nett
  if (window.top !== window.self) return;
  const hadController = !!navigator.serviceWorker.controller;
  // ?v=utgave: en ny utgave får en ny adresse, så et gammelt mellomlager hos GitHub Pages ikke kan gi en eldre sw.js
  navigator.serviceWorker
    .register(`sw.js?v=${APP_VERSION}`)
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      if (!hadController && !isStandalone()) setInstallStatus('Programmet er lagret i nettleseren og kan nå også brukes uten nett.');
    })
    .catch(() => {
      /* uten tjenestearbeider virker appen som vanlig nettside */
    });
  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    if (!hadController) return;
    // Samme utgave som siden allerede kjører (for eksempel bare ny adresse til sw.js): ingenting å gjøre
    const v = await swVersion();
    if (v && v === APP_VERSION) return;
    // Ny utgave er klar. Har du ikke rukket å gjøre noe ennå, lastes den inn med en gang (høyst én gang
    // i minuttet); ellers kommer en beskjed, så ingenting du holder på med, går tapt.
    let last = 0;
    try { last = Number(sessionStorage.getItem('urtica-openplot:reloaded')) || 0; } catch {}
    if (!userActed && Date.now() - last > 60000) {
      try { sessionStorage.setItem('urtica-openplot:reloaded', String(Date.now())); } catch {}
      location.reload();
    } else showUpdateToast();
  });
}
/** Utgaven til tjenestearbeideren som styrer siden nå (eller null). */
function swVersion() {
  return new Promise((resolve) => {
    const c = navigator.serviceWorker.controller;
    if (!c) return resolve(null);
    const done = (e) => {
      if (e.data?.type !== 'version') return;
      navigator.serviceWorker.removeEventListener('message', done);
      resolve(e.data.version);
    };
    navigator.serviceWorker.addEventListener('message', done);
    c.postMessage('version');
    setTimeout(() => { navigator.serviceWorker.removeEventListener('message', done); resolve(null); }, 1500);
  });
}

// Har brukeren gjort noe siden siden ble åpnet? (Da lastes en ny utgave ikke inn automatisk.)
let userActed = false;
for (const ev of ['pointerdown', 'keydown', 'input']) window.addEventListener(ev, () => { userActed = true; }, { capture: true, once: true });

/** Ser etter en nyere utgave på nett (ved oppstart og når appen kommer fram igjen, høyst hvert 10. minutt). */
let lastUpdateCheck = 0;
async function checkForUpdate() {
  if (window.top !== window.self || !navigator.onLine) return;
  const now = Date.now();
  if (now - lastUpdateCheck < 10 * 60 * 1000) return;
  lastUpdateCheck = now;
  const offline = !!globalThis.__PP_OFFLINE__ || location.protocol === 'file:';
  const base = offline ? PUBLIC_URL : '';
  if (offline && !base) return;
  try {
    const res = await fetch(`${base}version.json?t=${now}`, { cache: 'no-store' });
    if (!res.ok) return;
    const info = await res.json();
    if (!info?.version || info.version === APP_VERSION) return;
    if (offline) {
      // Offline-filen oppdateres ikke av seg selv: si fra at en nyere finnes
      if (!info.built || !APP_BUILT || info.built > APP_BUILT) showUpdateToast('offline', info.built);
      return;
    }
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      // Installerer den nye utgaven i bakgrunnen; controllerchange laster inn eller viser beskjed
      navigator.serviceWorker.register(`sw.js?v=${info.version}`).catch(() => showUpdateToast());
    } else {
      showUpdateToast();
    }
  } catch {
    /* uten nett: prøv igjen senere */
  }
}
function bindUpdateCheck() {
  setTimeout(checkForUpdate, 4000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });
  showAppVersion();
}
const formatBuilt = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p2 = (n) => String(n).padStart(2, '0');
  return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
function showAppVersion() {
  const el = document.getElementById('app-version');
  if (!el) return;
  el.querySelector('.v').textContent = `${formatBuilt(APP_BUILT)} (${APP_VERSION.slice(0, 7)})`;
}
function showUpdateToast(kind = 'web', built = '') {
  if (document.getElementById('update-toast')) return;
  const t = document.createElement('div');
  t.id = 'update-toast';
  t.className = 'update-toast';
  t.setAttribute('role', 'status');
  const txt = document.createElement('span');
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'primary';
  if (kind === 'offline') {
    txt.textContent = tr('En nyere utgave av UrticaOpenPlot finnes på nett. Last ned offline-versjonen på nytt for å få den.');
    go.textContent = tr('Åpne nettsiden');
    go.addEventListener('click', () => window.open(PUBLIC_URL, '_blank', 'noopener'));
    if (built) txt.title = formatBuilt(built);
  } else {
    txt.textContent = tr('En ny utgave av UrticaOpenPlot er klar. Innstillingene dine beholdes.');
    go.textContent = tr('Last inn på nytt');
    go.addEventListener('click', () => location.reload());
  }
  const later = document.createElement('button');
  later.type = 'button';
  later.textContent = tr('Senere');
  later.addEventListener('click', () => t.remove());
  t.append(txt, go, later);
  document.body.append(t);
}

const FF_PDF_HIDE_KEY = 'urtica-openplot:firefox-pdf-note';
const FF_PDF_TEXT = 'Firefox lagrer PDF-en i Nedlastinger og åpner den i tillegg i en ny fane. Det er Firefox sin egen innstilling, som siden ikke kan endre. Vil du at PDF-er bare skal lagres: Innstillinger › Generelt › Programmer › PDF › «Lagre fil».';
/** Beskjed etter PDF-nedlasting i Firefox: én gang per økt, og ikke igjen etter «Ikke vis igjen». */
function bindFirefoxPdfNote() {
  let shown = false;
  window.addEventListener('urtica:firefox-pdf', () => {
    if (shown || document.getElementById('pdf-toast')) return;
    try { if (localStorage.getItem(FF_PDF_HIDE_KEY) === '1') return; } catch {}
    shown = true;
    const t = document.createElement('div');
    t.id = 'pdf-toast';
    t.className = 'update-toast';
    t.setAttribute('role', 'status');
    const txt = document.createElement('span');
    txt.textContent = tr(FF_PDF_TEXT);
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'primary';
    ok.textContent = tr('Skjønner');
    ok.addEventListener('click', () => t.remove());
    const never = document.createElement('button');
    never.type = 'button';
    never.textContent = tr('Ikke vis igjen');
    never.addEventListener('click', () => {
      try { localStorage.setItem(FF_PDF_HIDE_KEY, '1'); } catch {}
      t.remove();
    });
    t.append(txt, ok, never);
    document.body.append(t);
  });
}

function setupOfflineSection() {
  if (!globalThis.__PP_OFFLINE__) return;
  for (const el of document.querySelectorAll('.offline-online')) el.hidden = true;
  const note = document.getElementById('offline-note');
  if (note) note.hidden = false;
}

// Fargehjelp: harmoni ut fra penn 1, ferdige paletter og råd ut fra lagene
const paperHex = () => PAPER_BACKGROUNDS[state.globals.paperBackground] || '#ffffff';
function penRowTotal() {
  const maxIdx = result?.layers?.filter((l) => !l.screenOnly).reduce((m, l) => Math.max(m, l.layerIndex), -1) ?? -1;
  return Math.min(12, Math.max(Math.round(state.globals.layerCount ?? 1), maxIdx + 1, 1));
}
function setAllPenColors(colors, paper) {
  state.globals.penColors = colors.slice();
  if (paper) setGlobal('paperBackground', paper);
  applyPenColors();
  buildPenColorRows(true);
  saveState();
  updateLegend();
  p5inst?.redraw();
}
function buildColorHelp() {
  const box = document.createElement('div');
  box.className = 'color-help';
  const h = document.createElement('div');
  h.className = 'param-heading';
  h.textContent = 'Fargehjelp';
  const row = document.createElement('div');
  row.className = 'color-help-row';
  const kind = document.createElement('select');
  kind.id = 'harmony-kind';
  for (const id of HARMONY_IDS) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = HARMONY_LABELS[id];
    kind.append(o);
  }
  kind.value = 'triad';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-harmony';
  btn.textContent = 'Lag harmoni ut fra penn 1';
  btn.addEventListener('click', () => {
    let base = penColors()[0] || layerColor(0);
    const [, sat, l] = rgbToHsl(hexToRgb(base));
    // Sort, grå og hvit har ingen fargetone: start fra blått
    if (sat < 0.18 || l < 0.08 || l > 0.94) base = '#1c7ed6';
    setAllPenColors(snapIfWanted(harmonyColors(base, kind.value, Math.max(2, penRowTotal()), paperHex())));
  });
  row.append(kind, btn);
  const pal = document.createElement('select');
  pal.id = 'color-palette';
  const first = document.createElement('option');
  first.value = '';
  first.textContent = 'Paletter: Itten, Albers, natur og ekte penner …';
  pal.append(first);
  const groups = new Map();
  for (const p of COLOR_PALETTES) {
    if (!groups.has(p.group)) {
      const g = document.createElement('optgroup');
      g.label = p.group;
      groups.set(p.group, g);
      pal.append(g);
    }
    const o = document.createElement('option');
    o.value = p.id;
    o.textContent = p.label;
    groups.get(p.group).append(o);
  }
  pal.addEventListener('change', () => {
    const p = COLOR_PALETTES.find((x) => x.id === pal.value);
    // Paletter uten eget papir hører til lyst papir
    if (p) setAllPenColors(snapIfWanted(p.colors), p.paper || (isDarkPaper() ? 'white' : null));
    pal.value = '';
  });
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = 'Fargene i paletter for ekte penner er omtrentlige skjermfarger. Gjør en prøvestripe på papiret ditt.';
  const advice = document.createElement('ul');
  advice.id = 'color-advice';
  advice.className = 'color-advice';
  box.append(h, row, pal, buildImageColorRow(), explainBox(note), buildPenSetBox(), buildColorBlindRow(), advice);
  return box;
}

/** «Farger fra bildet»: de viktigste fargene i et bilde blir pennefarger (nærmeste penn i settet hvis valgt). */
function buildImageColorRow() {
  const wrap = document.createElement('div');
  wrap.className = 'color-help-row';
  const fromCurrent = document.createElement('button');
  fromCurrent.type = 'button';
  fromCurrent.id = 'btn-colors-from-image';
  fromCurrent.textContent = 'Farger fra bildet';
  fromCurrent.title = 'Henter de viktigste fargene i bildet som er lastet opp, eller ber om et bilde';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/*';
  file.hidden = true;
  const status = document.createElement('span');
  status.className = 'muted status';
  status.id = 'image-colors-status';
  const use = (img) => {
    const n = Math.max(2, penRowTotal());
    const cols = imageColors(img, n, { paperHex: paperHex() });
    if (!cols.length) return (status.textContent = 'Fant ingen farger i bildet.');
    setAllPenColors(snapIfWanted(cols.map((c) => c.hex)));
    status.textContent = `${cols.length} farger fra bildet, størst flate først.`;
  };
  fromCurrent.addEventListener('click', () => {
    if (currentImage) use(currentImage);
    else file.click();
  });
  file.addEventListener('change', async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    try {
      use(await loadImageFile(f, 600));
    } catch (err) {
      status.textContent = `Kunne ikke lese bildet: ${err.message}`;
    }
  });
  wrap.append(fromCurrent, file, status);
  return wrap;
}

/** Forhåndsvisning for fargeblindhet (bare på skjermen). */
function buildColorBlindRow() {
  const wrap = document.createElement('label');
  wrap.className = 'field';
  const t = document.createElement('span');
  t.textContent = 'Vis som ved fargeblindhet (bare på skjermen)';
  const sel = document.createElement('select');
  sel.id = 'colorblind-view';
  for (const [v, l] of [['', 'Vanlig fargesyn'], ['protan', 'Protanopi (rødblind)'], ['deutan', 'Deuteranopi (grønnblind, vanligst)'], ['tritan', 'Tritanopi (blåblind)'], ['achro', 'Gråtoner (ingen fargesyn)']]) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = l;
    sel.append(o);
  }
  sel.addEventListener('change', () => {
    const st = document.getElementById('stage');
    for (const c of ['cb-protan', 'cb-deutan', 'cb-tritan', 'cb-achro']) st?.classList.remove(c);
    if (sel.value) st?.classList.add('cb-' + sel.value);
  });
  wrap.append(t, sel);
  return wrap;
}
// Egne pennesett: pennene du eier, med navn, farge og tykkelse
function penSetStatus(text) {
  const el = document.getElementById('penset-status');
  if (el) el.textContent = text;
}
function currentPenColors() {
  return Array.from({ length: Math.max(1, penRowTotal(), penColors().length) }, (_, i) => penColors()[i] || layerColor(i));
}
const currentPenWidths = () => currentPenColors().map((_, i) => penWidthAt(i) || Number(state.globals.penWidthMm) || 0.4);
function snapIfWanted(colors) {
  const box = document.getElementById('penset-snap');
  const set = box?.checked && getPenSet(document.getElementById('penset-select')?.value || '');
  if (!set) return colors;
  const r = snapToPens(colors, set);
  penSetStatus('Nærmeste penner: ' + r.matches.map((m, i) => `${i + 1} ${m.pen.name}`).join(', ') + '.');
  return r.colors;
}
function refreshPenSetList(selectName) {
  const sel = document.getElementById('penset-select');
  if (!sel) return;
  const keep = selectName ?? sel.value;
  sel.innerHTML = '';
  const first = document.createElement('option');
  first.value = '';
  first.textContent = 'Mine pennesett …';
  sel.append(first);
  for (const set of listPenSets()) {
    const o = document.createElement('option');
    o.value = set.name;
    o.textContent = `${set.name} (${set.pens.length})`;
    o.className = 'no-i18n';
    sel.append(o);
  }
  sel.value = listPenSets().some((x) => x.name === keep) ? keep : '';
  renderPenSetSwatches();
}
function renderPenSetSwatches() {
  const wrap = document.getElementById('penset-swatches');
  if (!wrap) return;
  wrap.innerHTML = '';
  const set = getPenSet(document.getElementById('penset-select')?.value || '');
  if (!set) return;
  for (const pen of set.pens) {
    const sw = document.createElement('span');
    sw.className = 'penset-swatch no-i18n';
    sw.title = `${pen.name}, ${numText(pen.widthMm)} mm`;
    const dot = document.createElement('i');
    dot.style.background = pen.color;
    const t = document.createElement('span');
    t.textContent = pen.name;
    sw.append(dot, t);
    wrap.append(sw);
  }
}
function applyPenSet(set) {
  setAllPenColors(set.pens.map((p) => p.color));
  // Like brede penner: én hovedbredde. Ulike: hver penn får sin egen.
  const widths = set.pens.map((p) => p.widthMm);
  state.globals.penWidths = new Set(widths).size > 1 ? widths : [];
  setGlobal('penWidthMm', widths[0]);
  applyPenColors();
  saveState();
  updateLegend();
  if (widthShapesLines(state.globals)) scheduleRecompute();
  p5inst?.redraw();
}
function buildPenSetBox() {
  const box = document.createElement('div');
  box.className = 'penset-box';
  const h = document.createElement('div');
  h.className = 'param-subheading';
  h.textContent = 'Mine pennesett';
  const row1 = document.createElement('div');
  row1.className = 'preset-row';
  const sel = document.createElement('select');
  sel.id = 'penset-select';
  sel.setAttribute('aria-label', 'Mine pennesett');
  const use = document.createElement('button');
  use.type = 'button';
  use.id = 'btn-penset-use';
  use.textContent = 'Bruk';
  use.title = 'Gi lagene fargene og breddene fra settet';
  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Slett';
  row1.append(sel, use, del);
  const swatches = document.createElement('div');
  swatches.id = 'penset-swatches';
  swatches.className = 'penset-swatches';
  const snap = document.createElement('label');
  snap.className = 'field checkbox';
  const snapBox = document.createElement('input');
  snapBox.type = 'checkbox';
  snapBox.id = 'penset-snap';
  const snapText = document.createElement('span');
  snapText.textContent = 'Harmonier og paletter bruker bare pennene i settet (nærmeste farge)';
  snap.append(snapBox, snapText);
  const row2 = document.createElement('div');
  row2.className = 'preset-row two';
  const name = document.createElement('input');
  name.type = 'text';
  name.id = 'penset-name';
  name.placeholder = 'Navn på settet';
  name.setAttribute('aria-label', 'Navn på settet');
  const save = document.createElement('button');
  save.type = 'button';
  save.id = 'btn-penset-save';
  save.textContent = 'Lagre pennene';
  save.title = 'Lagre fargene i lagene og pennetykkelsen som et sett';
  row2.append(name, save);
  const names = document.createElement('input');
  names.type = 'text';
  names.id = 'penset-pen-names';
  names.className = 'penset-names';
  names.placeholder = 'Navn på pennene, med komma (valgfritt): Blå, Sort, Rød';
  names.setAttribute('aria-label', 'Navn på pennene');
  const row3 = document.createElement('div');
  row3.className = 'preset-row files';
  const down = document.createElement('button');
  down.type = 'button';
  down.className = 'link';
  down.textContent = 'Last ned sett';
  const upLabel = document.createElement('label');
  upLabel.className = 'link';
  upLabel.textContent = 'Last opp sett (.json)';
  const up = document.createElement('input');
  up.type = 'file';
  up.accept = '.json,application/json';
  up.hidden = true;
  upLabel.append(up);
  row3.append(down, upLabel);
  const status = document.createElement('p');
  status.id = 'penset-status';
  status.className = 'muted status';
  const swatchBtn = document.createElement('button');
  swatchBtn.type = 'button';
  swatchBtn.id = 'btn-penset-swatch';
  swatchBtn.className = 'wide';
  swatchBtn.textContent = 'Lag fargeprøve-ark med pennene';
  swatchBtn.title = 'Ett lag per penn: strek, flater med ulik tetthet og blanding med neste penn';
  box.append(h, row1, swatches, snap, row2, names, swatchBtn, row3, status);
  swatchBtn.addEventListener('click', () => {
    const set = sel.value && getPenSet(sel.value);
    if (set) applyPenSet(set);
    const n = Math.min(12, set ? set.pens.length : currentPenColors().length);
    const g = getGenerator('penTest');
    state.paramsByGenerator.penTest = { ...(state.paramsByGenerator.penTest || defaultParams(g)), testType: 'color-swatch', swatchPens: n };
    const keep = state.keepOnSwitch;
    state.keepOnSwitch = false;
    if (state.generatorId === 'penTest') {
      buildGeneratorPanel();
      scheduleRecompute();
    } else switchGenerator('penTest');
    state.keepOnSwitch = keep;
    const gs = document.getElementById('generator-select');
    if (gs) gs.value = 'penTest';
    penSetStatus(`Fargeprøve med ${n} penner. Plott den på papiret du skal bruke.`);
  });

  sel.addEventListener('change', renderPenSetSwatches);
  use.addEventListener('click', () => {
    const set = sel.value && getPenSet(sel.value);
    if (!set) return penSetStatus('Velg et sett i listen.');
    applyPenSet(set);
    penSetStatus(`Bruker «${set.name}».`);
  });
  del.addEventListener('click', () => {
    const set = sel.value && getPenSet(sel.value);
    if (!set) return penSetStatus('Velg et sett å slette.');
    if (set.builtin) return penSetStatus('Ferdige sett kan ikke slettes.');
    deletePenSet(set.name);
    refreshPenSetList('');
    penSetStatus(`Slettet «${set.name}».`);
  });
  save.addEventListener('click', () => {
    const n = name.value.trim();
    if (!n) {
      penSetStatus('Skriv inn et navn først.');
      name.focus();
      return;
    }
    const set = makePenSet(n, currentPenColors(), currentPenWidths(), names.value);
    if (savePenSet(set)) {
      refreshPenSetList(set.name);
      name.value = '';
      names.value = '';
      penSetStatus(`Lagret «${set.name}» med ${set.pens.length} ${set.pens.length === 1 ? 'penn' : 'penner'}.`);
    } else penSetStatus('Kunne ikke lagre i nettleseren. Bruk «Last ned sett».');
  });
  down.addEventListener('click', () => {
    const set = (sel.value && getPenSet(sel.value)) || makePenSet(name.value.trim() || tr('Mine penner'), currentPenColors(), currentPenWidths(), names.value);
    saveFile(documentFile('pennesett', set.name, 'json'), new Blob([penSetJson(set)], { type: 'application/json' }), 'application/json');
  });
  up.addEventListener('change', async () => {
    const file = up.files[0];
    up.value = '';
    if (!file) return;
    try {
      const set = parsePenSetText(await file.text());
      savePenSet(set);
      refreshPenSetList(set.name);
      penSetStatus(`Lastet opp «${set.name}» med ${set.pens.length} penner.`);
    } catch (err) {
      penSetStatus(`Kunne ikke laste opp: ${err.message}`);
    }
  });
  queueMicrotask(() => refreshPenSetList());
  return box;
}
/** Boks for navngitte oppsett av en gruppe innstillinger (pensler, papirformater). */
function buildKeyProfileBox({ store, id, title, placeholder, saveText, saveTitle, filePrefix }) {
  const box = document.createElement('div');
  box.className = 'penset-box keyprofile-box';
  box.id = `${id}-profiles`;
  const h = document.createElement('div');
  h.className = 'param-subheading';
  h.textContent = title;
  const row1 = document.createElement('div');
  row1.className = 'preset-row';
  const sel = document.createElement('select');
  sel.id = `${id}-profile-select`;
  sel.setAttribute('aria-label', title);
  const use = document.createElement('button');
  use.type = 'button';
  use.textContent = 'Bruk';
  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Slett';
  row1.append(sel, use, del);
  const row2 = document.createElement('div');
  row2.className = 'preset-row two';
  const name = document.createElement('input');
  name.type = 'text';
  name.id = `${id}-profile-name`;
  name.placeholder = placeholder;
  name.setAttribute('aria-label', placeholder);
  const save = document.createElement('button');
  save.type = 'button';
  save.id = `btn-${id}-profile-save`;
  save.textContent = saveText;
  save.title = saveTitle;
  row2.append(name, save);
  const row3 = document.createElement('div');
  row3.className = 'preset-row files';
  const down = document.createElement('button');
  down.type = 'button';
  down.className = 'link';
  down.textContent = 'Last ned';
  const upLabel = document.createElement('label');
  upLabel.className = 'link';
  upLabel.textContent = 'Last opp (.json)';
  const up = document.createElement('input');
  up.type = 'file';
  up.accept = '.json,application/json';
  up.hidden = true;
  upLabel.append(up);
  row3.append(down, upLabel);
  const status = document.createElement('p');
  status.className = 'muted status';
  status.id = `${id}-profile-status`;
  box.append(h, row1, row2, row3, status);
  const say = (t) => (status.textContent = t);
  const refresh = (pick = sel.value) => {
    sel.innerHTML = '';
    const ph = document.createElement('option');
    ph.value = '';
    ph.textContent = '– velg –';
    sel.append(ph);
    for (const p of store.list()) {
      const o = document.createElement('option');
      o.value = p.name;
      o.textContent = p.name;
      if (!p.builtin) o.className = 'no-i18n';
      sel.append(o);
    }
    sel.value = pick && store.get(pick) ? pick : '';
  };
  const apply = (p) => {
    for (const [k, v] of Object.entries(p.values)) setGlobal(k, v);
    if ('orientation' in p.values) Object.assign(state.globals, { paperTurnWait: false });
    if ('orientation' in p.values && !('autoPaper' in p.values)) setGlobal('autoPaper', false);
    if ('penWidthMm' in p.values) state.globals.penWidths = [];
    applyPenColors();
    refreshGlobalRelevance();
    saveState();
    scheduleRecompute();
  };
  use.addEventListener('click', () => {
    const p = sel.value && store.get(sel.value);
    if (!p) return say('Velg i listen først.');
    apply(p);
    say(`Bruker «${p.name}».`);
  });
  del.addEventListener('click', () => {
    const p = sel.value && store.get(sel.value);
    if (!p) return say('Velg i listen først.');
    if (p.builtin) return say('Ferdige oppsett kan ikke slettes.');
    store.remove(p.name);
    refresh('');
    say(`Slettet «${p.name}».`);
  });
  save.addEventListener('click', () => {
    const n = name.value.trim();
    if (!n) {
      say('Skriv inn et navn først.');
      name.focus();
      return;
    }
    const p = store.capture(n, state.globals);
    if (store.save(p)) {
      refresh(p.name);
      name.value = '';
      say(`Lagret «${p.name}».`);
    } else say('Kunne ikke lagre i nettleseren. Bruk «Last ned».');
  });
  down.addEventListener('click', () => {
    const p = (sel.value && store.get(sel.value)) || store.capture(name.value.trim() || title, state.globals);
    saveFile(documentFile(filePrefix, p.name, 'json'), new Blob([store.toJson(p)], { type: 'application/json' }), 'application/json');
  });
  up.addEventListener('change', async () => {
    const file = up.files[0];
    up.value = '';
    if (!file) return;
    try {
      const p = store.parse(await file.text());
      store.save(p);
      refresh(p.name);
      say(`Lastet opp «${p.name}». Trykk «Bruk» for å ta det i bruk.`);
    } catch (err) {
      say(`Kunne ikke laste opp: ${err.message}`);
    }
  });
  queueMicrotask(() => refresh());
  return box;
}

function updateColorAdvice() {
  const ul = document.getElementById('color-advice');
  if (!ul || !result?.layers) return;
  const layers = result.layers.map((l) => ({ ...l, color: layerColor(l.layerIndex) }));
  const a = analyzeColors(layers, { paperHex: paperHex(), penWidthMm: Number(state.globals.penWidthMm) || 0.4, boundsMm: result.paper?.boundsMm });
  ul.innerHTML = '';
  for (const n of a.notes) {
    const li = document.createElement('li');
    li.className = 'advice-' + n.kind;
    const t = document.createElement('span');
    t.textContent = n.text;
    li.append(t);
    if (n.label) {
      const lab = document.createElement('span');
      lab.textContent = ' ' + n.label;
      li.append(lab);
    }
    if (n.extra) {
      const ex = document.createElement('b');
      ex.className = 'no-i18n';
      ex.textContent = ' ' + n.extra;
      li.append(ex);
    }
    ul.append(li);
  }
}

/** Farge for et merke på skjermen, med gjennomsiktighet. */
function markColor(key, fallback, alpha) {
  const hex = MARK_COLORS[state.globals[key]] || MARK_COLORS[fallback];
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
/** Knapp som slår av alle merker på skjermen på én gang: marg-guide, luftbevegelser og noder. */
/** Skriver verdiene for en hånd inn i feltene i modulet «Håndtegnet uttrykk». */
function useHand(values) {
  for (const [key, v] of Object.entries(values)) setGlobal(key, v);
}
/** Knappene i «Velg hånd»: en tilfeldig hånd, og tilbake til hånden slik den var. */
function buildHandRow() {
  const row = document.createElement('div');
  row.className = 'marks-off-row hand-row';
  const add = (text, title, values) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.title = title;
    b.addEventListener('click', () => {
      useHand(values());
      saveState();
      scheduleRecompute();
    });
    row.append(b);
  };
  add('🎲 Overrask meg', 'Lager en tilfeldig hånd ved å blande to av hendene. Selve tegningen er den samme.', () => randomHand(Math.random));
  add('↺ Hånden slik den var', 'Setter alle feltene for hånden tilbake til hånden som er valgt', () => ({ ...handPreset(state.globals.handStyle), handAmountPct: 100, handVariant: 1 }));
  return row;
}

function buildMarksOffRow() {
  const row = document.createElement('div');
  row.className = 'marks-off-row';
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = '⊘ Slå av alle merker på skjermen';
  b.title = 'Skjuler marg-guide, luftbevegelser og noder. Tegningen og filen endres ikke.';
  b.addEventListener('click', () => {
    for (const k of ['showMarginGuide', 'showPenUpTravel', 'showNodes']) setGlobal(k, false);
    saveState();
    requestRedraw();
  });
  row.append(b);
  return row;
}

/** Lag som er skjult på skjermen (Urtica 25. des.). Gjelder bare visningen i denne økten; filen får alle lag. */
const hiddenLayers = new Set();
/** Lagnavn fra en fil brukeren har lastet opp, oversettes ikke. */
const isOwnLayerName = (name) => !!name && stackUsesVector() && !!currentVector && (name === currentVector.name || currentVector.layers.some((l) => l.name === name));

function updateLegend() {
  refreshStageList();
  buildPenColorRows();
  updateColorAdvice();
  updatePaintKey();
  showSoundRead();
  updateThreadBox();
  updateCoalBox();
  updateWoodBox();
  updateBrushBox();
  updateZoomBox();
  const el = document.getElementById('layer-legend');
  el.innerHTML = '';
  // Med bare ett lag er det ingen knapp å vise det igjen med
  if (result && result.layers.length < 2 && hiddenLayers.size) {
    hiddenLayers.clear();
    settleHistory('hidden');
  }
  mobile?.setLayerCount(result?.layers.length ?? 0);
  if (!result || result.layers.length < 2) return;
  const gone = [...hiddenLayers].filter((idx) => !result.layers.some((l) => l.layerIndex === idx));
  for (const idx of gone) hiddenLayers.delete(idx);
  if (gone.length) settleHistory('hidden');
  for (const layer of result.layers) {
    const s = document.createElement('button');
    s.type = 'button';
    s.className = 'legend-item';
    const off = hiddenLayers.has(layer.layerIndex);
    s.classList.toggle('off', off);
    s.setAttribute('aria-pressed', String(!off));
    s.title = off ? 'Vis laget på skjermen' : 'Skjul laget på skjermen (filen får alltid alle lag)';
    // Navn og farge kan komme fra en delingslenke eller en fil, så de settes som tekst og stil, aldri som HTML
    const eye = document.createElement('span');
    eye.className = 'eye';
    eye.setAttribute('aria-hidden', 'true');
    eye.textContent = off ? '○' : '●';
    const swatch = document.createElement('i');
    swatch.className = 'swatch';
    swatch.style.background = layerColor(layer.layerIndex);
    const label = document.createElement('span');
    label.textContent = layer.name || 'Lag ' + (layer.layerIndex + 1);
    if (isOwnLayerName(layer.name)) label.className = 'no-i18n';
    s.append(eye, swatch, `${layer.layerIndex + 1} `, label, ` · ${layer.polylines.length}`);
    s.addEventListener('click', () => {
      if (hiddenLayers.has(layer.layerIndex)) hiddenLayers.delete(layer.layerIndex);
      else hiddenLayers.add(layer.layerIndex);
      updateLegend();
      saveState();
      requestRedraw();
    });
    el.append(s);
  }
}

/** Fokuspunkt mens en glidebryter for midtpunkt dras: brøkdel av arket (0–1). Ryddes litt etter slipp. */
let focusCross = null;
let focusTimer = 0;
const FOCUS_KEYS = /^(focusCenter|center|fxCenter)([XY])(Ratio|Pct)?$/;
function focusFraction(def, v, all) {
  const m = FOCUS_KEYS.exec(def.key);
  // Bare glidebrytere som beskriver en plass på arket (0–1, eller 0–100 %); ikke fraktalens koordinater
  if (!m || def.type !== 'range' || (def.min ?? 0) < 0) return null;
  const scale = m[3] === 'Pct' ? 100 : 1;
  const f = (x) => Math.max(0, Math.min(1, Number(x) / scale));
  const partner = `${m[1]}${m[2] === 'X' ? 'Y' : 'X'}${m[3] || ''}`;
  const other = all?.[partner] == null ? 0.5 : f(all[partner]);
  return m[2] === 'X' ? { fx: f(v), fy: other } : { fx: other, fy: f(v) };
}
function showFocusCross(def, v, all) {
  const fr = focusFraction(def, v, all);
  if (!fr) return;
  focusCross = fr;
  clearTimeout(focusTimer);
  focusTimer = setTimeout(() => {
    focusCross = null;
    requestRedraw();
  }, 900);
  requestRedraw();
}

// ---------------------------------------------------------------- eksport
function exportMeta() {
  const g = state.globals;
  // Personvern: uten metadata får filen bare tittel og appnavn (ingen steder, tekster eller innstillinger).
  if (g.exportMetadata === false) return { title: 'UrticaOpenPlot', app: 'UrticaOpenPlot' };
  return {
    title: titleNow(),
    generator: state.generatorId,
    seed: g.seed,
    params: currentParams(),
    stack: state.stack.length > 1 ? state.stack.map((e) => ({ generatorId: e.generatorId, params: e.params, enabled: e.enabled !== false, shapeArea: e.shapeArea, color: e.color, hand: e.hand, haloMm: haloOf(e.haloMm) || undefined })) : undefined,
    globals: g,
    created: new Date().toISOString(),
    app: 'UrticaOpenPlot',
  };
}

/** Tittelen på tegningen, på valgt språk: i SVG, i PDF og på forsiden av PDF-en. */
function titleNow() {
  const entries = state.stack.length > 1 ? state.stack.filter((e) => e.enabled !== false) : [];
  const modules = (entries.length ? entries : [{ generatorId: state.generatorId, params: currentParams() }]).map((e) => {
    const gen = getGenerator(e.generatorId);
    return { name: tr(gen.meta.name), variant: tr(variantLabel(gen.meta, { ...defaultParams(gen), ...e.params })) };
  });
  return drawingTitle({ designName: designNameNow(), modules, seed: state.globals.seed });
}

function filenameFields() {
  const entries = state.stack.length > 1 ? state.stack.filter((e) => e.enabled !== false) : [{ generatorId: state.generatorId }];
  const all = moduleNamesFor(getLang());
  const names = (entries.length ? entries : [{ generatorId: state.generatorId }]).map((e) => all.get(e.generatorId) || getGenerator(e.generatorId).meta.name);
  // Arten eller typen gjelder én delmodul, så med flere ulike i samme tegning utelates den
  const gen = currentGenerator();
  const single = entries.every((e) => e.generatorId === state.generatorId);
  const style = single ? variantSlug(gen.meta, { ...defaultParams(gen), ...currentParams() }, tr) : '';
  const used = result?.layers ? result.layers.filter((l) => l.polylines?.length).length : 0;
  const g = state.globals;
  return {
    names,
    style,
    layers: used,
    setupName: document.getElementById('preset-select')?.value || '',
    title: g.fileTitle || '',
    pen: g.penType && g.penType !== 'none' ? PEN_TYPES[g.penType]?.label.split(/[ (/]/)[0] : '',
    paperType: PAPER_TYPES[g.paperType]?.label.split(/[ (/,]/)[0] || '',
  };
}

// ---------------------------------------------------------------- designnavn og versjoner
const designNameNow = () => String(state.globals.designName || '').trim();
const versionsOn = () => state.globals.designVersions !== false;
/** Bildet som tegningen bygger på (navn, størrelse, viskelær og pensel), så et nytt bilde gir ny versjon. */
function designImageId() {
  const entries = state.stack.length > 1 ? state.stack.filter((e) => e.enabled !== false) : [{ generatorId: state.generatorId }];
  const design = calendarDesign && entries.some((e) => getGenerator(e.generatorId).meta.usesDesign) ? calendarDesign.id : '';
  if (!currentImage || !entries.some((e) => getGenerator(e.generatorId).meta.usesImage)) return design;
  return `${design}${currentImage.name}:${currentImage.width}x${currentImage.height}:${eraser.version}:${tone.version}${photoFixNow() ? JSON.stringify(photoFix.fix) : ''}`;
}
const currentDesignHash = () => designHash(currentPreset(), designImageId());
/** Versjonsnummeret til filnavnet. peek = bare se (forhåndsvisningen), ellers lagres en ny versjon når designet er endret. */
function designVersion(peek) {
  const name = designNameNow();
  if (!name || !versionsOn()) return 0;
  const hash = currentDesignHash();
  const next = peekVersion(name, hash);
  if (peek || !next.isNew) return next.v;
  const v = registerVersion(name, hash, { setup: compactPreset(currentPreset(), genDefaults, defaultGlobals()), thumb: thumbnailDataUrl(72) });
  queueMicrotask(updateDesignVersionInfo);
  return v;
}

function updateDesignVersionInfo() {
  const info = document.getElementById('design-version');
  const box = document.getElementById('design-versions');
  if (!info) return;
  const name = designNameNow();
  if (!name) {
    info.textContent = tr('Står feltet tomt, brukes navnet på algoritmen i filnavnet.');
  } else if (!versionsOn()) {
    info.textContent = tr('Automatiske versjoner er slått av under «Filnavn».');
  } else {
    const p = peekVersion(name, currentDesignHash());
    info.textContent = p.isNew ? tr(`Neste nedlasting blir ${versionLabel(p.v)}.`) : tr(`Samme som ${versionLabel(p.v)}: nye nedlastinger får samme nummer.`);
  }
  renderVersionList();
  const list = document.getElementById('design-names');
  if (list) list.replaceChildren(...listDesigns().map((d) => Object.assign(document.createElement('option'), { value: d.name })));
  if (box) box.hidden = !name || !listVersions(name).length;
}

function renderVersionList() {
  const ul = document.getElementById('design-version-list');
  if (!ul) return;
  const name = designNameNow();
  const versions = name ? listVersions(name).slice().reverse() : [];
  ul.replaceChildren(
    ...versions.map((x) => {
      const li = document.createElement('li');
      if (x.thumb) {
        const img = document.createElement('img');
        img.src = x.thumb;
        img.alt = '';
        li.append(img);
      }
      const label = document.createElement('span');
      label.className = 'no-i18n';
      const d = new Date(x.created);
      label.textContent = `${versionLabel(x.v)} · ${d.toLocaleDateString(LANG_LOCALES[getLang()])} ${d.toLocaleTimeString(LANG_LOCALES[getLang()], { hour: '2-digit', minute: '2-digit' })}`;
      const load = document.createElement('button');
      load.type = 'button';
      load.className = 'link';
      load.textContent = tr('Hent fram');
      load.addEventListener('click', () => {
        recordNow();
        const old = keepHere(expandPreset(x.setup, genDefaults, defaultGlobals()));
        if (!old) return;
        applyPreset(old, { keepSeed: false, keepName: true });
        const st = document.getElementById('design-status');
        if (st) st.textContent = tr(`${versionLabel(x.v)} er hentet fram. Har den et bilde, last det inn på nytt om tegningen ser feil ut.`);
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'link';
      del.textContent = tr('Slett');
      del.addEventListener('click', () => {
        removeVersion(name, x.v);
        updateDesignVersionInfo();
      });
      li.append(label, load, del);
      return li;
    })
  );
}

function bindDesignName() {
  const input = document.getElementById('design-name');
  if (!input) return;
  input.value = state.globals.designName || '';
  input.addEventListener('input', () => {
    state.globals.designName = input.value;
    updateFilenamePreview();
    refreshPresetNameSuggestion();
    saveState();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) input.blur();
  });
  updateDesignVersionInfo();
}

function filename(ext, { peek = false } = {}) {
  return buildFilename({
    generatorId: state.generatorId,
    format: state.globals.paperFormat,
    orientation: state.globals.orientation,
    seed: state.globals.seed,
    ext,
    date: new Date(),
    // Ferdige maler leses alltid fra listen, så eldre lagrede maler (med stående/liggende) ikke henger igjen
    template: (state.globals.fileNamePreset !== 'custom' && FILENAME_PRESETS[state.globals.fileNamePreset]) || state.globals.fileNameTemplate || DEFAULT_FILENAME_TEMPLATE,
    ...filenameFields(),
    designName: designNameNow(),
    version: designVersion(peek),
  });
}

/** Viser hvordan filnavnet blir, under malen i «Filnavn». */
function updateFilenamePreview() {
  const el = document.getElementById('filename-preview');
  if (!el) return;
  // Ordet «Eksempel» oversettes; selve filnavnet står i et eget element som ikke oversettes
  const label = document.createElement('span');
  label.textContent = 'Eksempel';
  const name = document.createElement('code');
  name.className = 'no-i18n';
  name.textContent = filename('svg', { peek: true });
  el.replaceChildren(label, ': ', name);
  updateDesignVersionInfo();
}

// Samlet nedlasting: mens «collector» er en liste, samles filene der i stedet for å lastes ned én og én
let collector = null;
function save(name, blob, mime) {
  if (collector) {
    collector.push({ name, data: blob });
    return true;
  }
  return saveFile(name, blob, mime);
}

/** Alle valgte formater (topp og sidepanel) i én zip-fil. */
const BUNDLE_FORMATS = [
  ['bundleSvg', () => downloadSVG()],
  ['bundlePng', () => downloadPNG()],
  ['bundlePdfSettings', () => downloadPDF()],
  ['bundlePdf', () => downloadOther('pdf')],
  ['bundleSvgLayers', () => downloadOther('svg-layers')],
  ['bundleGcode', () => downloadOther('gcode')],
  ['bundleHpgl', () => downloadOther('hpgl')],
  ['bundleDxf', () => downloadOther('dxf')],
];
async function downloadBundle() {
  if (!result) return;
  const g = state.globals;
  const chosen = BUNDLE_FORMATS.filter(([k]) => g[k]);
  if (!chosen.length) return;
  collector = [];
  try {
    for (const [, run] of chosen) await run();
    const files = [];
    const used = new Set();
    for (const f of collector) {
      let name = f.name;
      for (let i = 2; used.has(name); i++) name = f.name.replace(/(\.[^.]+)$/, `_${i}$1`);
      used.add(name);
      const data = f.data instanceof Blob ? new Uint8Array(await f.data.arrayBuffer()) : f.data;
      files.push({ name, data });
    }
    collector = null;
    const base = filename('x').replace(/\.x$/, '');
    await saveFile(`${base}_samlet.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip');
  } finally {
    collector = null;
  }
}

/** Serie-eksport: n varianter med seed, seed + 1, … i én zip, med et lite oversiktsark. */
async function downloadSeries(n = 10, btn = null) {
  if (!result) return;
  const start = state.globals.seed;
  const label = btn?.textContent;
  const files = [];
  const thumbs = [];
  try {
    for (let i = 0; i < n; i++) {
      if (btn) btn.textContent = `Lager variant ${i + 1} av ${n} …`;
      state.globals.seed = Math.max(1, Math.min(999999, start + i));
      document.getElementById('seed-input').value = state.globals.seed;
      await recompute();
      if (!result) continue;
      files.push({ name: filename('svg'), data: exportSVG({ layers: exportLayers(), paper: result.paper, penWidthMm: state.globals.penWidthMm, meta: exportMeta(), background: exportBackground(), nodeType: state.globals.svgNodeType }) });
      thumbs.push({ seed: state.globals.seed, url: thumbnailDataUrl(240) });
    }
  } finally {
    state.globals.seed = start;
    document.getElementById('seed-input').value = start;
    await recompute();
    if (btn) btn.textContent = label;
  }
  if (!files.length) return;
  // Oversiktsark: alle variantene med seed under
  const cols = 5, cell = 240, pad = 28;
  const rows = Math.ceil(thumbs.length / cols);
  const sheet = document.createElement('canvas');
  sheet.width = cols * cell;
  sheet.height = rows * (cell + pad);
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.fillStyle = '#333333';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < thumbs.length; i++) {
    const t = thumbs[i];
    const x = (i % cols) * cell, y = Math.floor(i / cols) * (cell + pad);
    if (t.url) {
      const img = new Image();
      await new Promise((r) => {
        img.onload = r;
        img.onerror = r;
        img.src = t.url;
      });
      const k = Math.min((cell - 12) / img.width, (cell - 12) / img.height);
      ctx.drawImage(img, x + (cell - img.width * k) / 2, y + 6, img.width * k, img.height * k);
    }
    ctx.fillText(`seed ${t.seed}`, x + cell / 2, y + cell + 18);
  }
  const png = await new Promise((r) => sheet.toBlob(r, 'image/png'));
  const base = filename('x').replace(/\.x$/, '');
  if (png) files.push({ name: `${base}_oversikt.png`, data: new Uint8Array(await png.arrayBuffer()) });
  await saveFile(`${base}_serie-${n}.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip');
}

function downloadSVG() {
  if (!result) return;
  // Lange plott: flere filer på høyst valgt antall minutter, i en zip
  const splitMin = Number(state.globals.splitPlotMinutes) || 0;
  if (splitMin > 0 && !collector) {
    const parts = splitByTime(exportLayers(), splitMin, state.globals.plotSpeedMmPerSec ?? 50);
    if (parts.length > 1) {
      const base = filename('x').replace(/\.x$/, '');
      const files = parts.map((part, i) => ({
        name: `${base}_del${i + 1}av${parts.length}_${Math.max(1, Math.round(part.seconds / 60))}min.svg`,
        data: exportSVG({ layers: part.layers, paper: result.paper, penWidthMm: state.globals.penWidthMm, meta: exportMeta(), background: exportBackground(), nodeType: state.globals.svgNodeType }),
      }));
      return saveFile(`${base}_${parts.length}-deler.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip');
    }
  }
  const svg = exportSVG({
    layers: exportLayers(),
    paper: result.paper,
    penWidthMm: state.globals.penWidthMm,
    meta: exportMeta(),
    background: exportBackground(),
    nodeType: state.globals.svgNodeType,
  });
  save(filename('svg'), new Blob([svg], { type: 'image/svg+xml' }), 'image/svg+xml');
}

/** G-code, HPGL, DXF eller én SVG per lag (zip), etter valget i «Eksport til andre formater». */
function downloadOther(fmt) {
  if (!result) return;
  const g = { ...state.globals, exportFormat: typeof fmt === 'string' ? fmt : state.globals.exportFormat };
  const layers = exportLayers();
  const paper = result.paper;
  const base = filename('x').replace(/\.x$/, '');
  // I en samlet nedlasting legges filene rett i den store zip-filen
  const zip = (files) => (collector ? files.forEach((f) => collector.push(f)) : saveFile(`${base}.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip'));
  if (g.exportFormat === 'gcode') {
    const pen = {
      servo: [`M3 S${g.gcodePenUpS}`, `M3 S${g.gcodePenDownS}`],
      z: ['G0 Z5', 'G1 Z0 F1000'],
      spindle: ['M5', 'M3'],
      marlin: [`M280 P0 S${g.gcodePenUpS}`, `M280 P0 S${g.gcodePenDownS}`],
      klipper: [`SET_SERVO SERVO=pen ANGLE=${g.gcodePenUpS}`, `SET_SERVO SERVO=pen ANGLE=${g.gcodePenDownS}`],
    }[g.gcodePenMode] || ['M3 S0', 'M3 S90'];
    const flavor = { marlin: 'Marlin', klipper: 'Klipper' }[g.gcodePenMode] || 'GRBL';
    const opts = { flavor, pauseCommand: flavor === 'Klipper' ? 'PAUSE' : 'M0', penUpCommand: pen[0], penDownCommand: pen[1], penDelayMs: g.gcodePenDelayMs, drawFeed: g.gcodeDrawFeed, travelFeed: g.gcodeTravelFeed, flipY: g.gcodeFlipY };
    const used = layers.filter((l) => l.polylines.length);
    if (g.gcodeLayers === 'files' && used.length > 1) {
      return zip(used.map((l) => ({ name: `${base}_lag${l.layerIndex + 1}.gcode`, data: exportGcode([l], paper, { ...opts, layerPause: false }) })));
    }
    return save(`${base}.gcode`, new Blob([exportGcode(layers, paper, { ...opts, layerPause: true })], { type: 'text/plain' }), 'text/plain');
  }
  if (g.exportFormat === 'pdf') {
    const bytes = exportPDF({ layers, paper, penWidthMm: g.penWidthMm, title: titleNow(), drawingOnly: true, background: exportBackground() });
    return save(collector ? `${base}_bare-tegningen.pdf` : `${base}.pdf`, new Blob([bytes], { type: 'application/pdf' }), 'application/pdf');
  }
  if (g.exportFormat === 'hpgl') return save(`${base}.plt`, new Blob([exportHPGL(layers, paper)], { type: 'text/plain' }), 'text/plain');
  if (g.exportFormat === 'dxf') return save(`${base}.dxf`, new Blob([exportDXF(layers, paper)], { type: 'application/dxf' }), 'application/dxf');
  const files = exportLayerSVGs(layers, paper, { penWidthMm: g.penWidthMm, meta: exportMeta(), background: exportBackground(), baseName: base, nodeType: g.svgNodeType });
  if (files.length === 1) return save(files[0].name, new Blob([files[0].data], { type: 'image/svg+xml' }), 'image/svg+xml');
  return zip(files);
}

// ---------------------------------------------------------------- tannhjulsettet: delene i full størrelse
function gearPlates(params, kerfMm) {
  const [w, h] = params.plate === 'custom' ? [params.plateWmm, params.plateHmm] : params.plate.split('x').map(Number);
  return { w, h, sheets: packParts(buildParts(params, { kerfMm }), w, h, params.partGapMm) };
}
const gearParams = () => ({ ...defaultParams(currentGenerator()), ...currentParams() });

/** Listen over delene, og om de får plass på platen. */
function refreshGearPanel() {
  const on = !!currentGenerator().meta.usesGears;
  document.getElementById('gear-section').hidden = !on;
  for (const b of document.querySelectorAll('[data-export^="gear-"]')) b.hidden = !on;
  if (!on) return;
  const p = gearParams();
  const d = describeParts(p);
  const chosen = chosenWheel(p);
  const { sheets } = gearPlates(p, p.kerfMm);
  const big = sheets.filter((s) => s.tooBig).length;
  const notes = [sheets.length === 1 ? 'Alle delene får plass på én plate.' : `Delene fordeles på ${sheets.length} plater.`];
  if (big) notes.push('Minst én del er større enn platen. Velg en større plate, færre tenner eller mindre tenner.');
  if (d.ringMoved) notes.push(`Ringen har fått ${d.ring.outerTeeth} tenner på utsiden, det laveste som holder.`);
  if (!chosen) notes.push('Ingen av hjulene får plass inni ringen, så bare delene vises. Et hjul må ha minst 10 færre tenner enn ringen.');
  document.getElementById('gear-status').replaceChildren(...notes.flatMap((n) => [Object.assign(document.createElement('span'), { textContent: n }), ' ']));
  const mm = (v) => numText(Math.round(v * 10) / 10);
  const row = (cells, now) => {
    const tr2 = document.createElement('tr');
    if (now) tr2.setAttribute('aria-current', 'true');
    tr2.append(...cells.map((c) => Object.assign(document.createElement('td'), { textContent: c })));
    return tr2;
  };
  const { ring } = d;
  document.getElementById('gear-list').replaceChildren(
    row([tr('Ring'), ring.outerTeeth ? `${ring.teeth} / ${ring.outerTeeth}` : ring.teeth, mm(ring.mm), '', '', '']),
    ...d.wheels.map((w, i) => {
      const fig = chosen?.outside ? w.outside : w.inside;
      return row([tr(`Hjul ${i + 1}`), w.teeth, mm(w.mm), w.holes, fig?.points ?? '–', fig?.turns ?? '–'], chosen?.z === w.teeth);
    })
  );
}

/** Delene som filer: én SVG per plate, én PDF med en side per plate, eller én STL per del. */
function downloadGears(kind) {
  const p = gearParams();
  const base = `${filename('x').replace(/\.x$/, '')}_deler`;
  const title = [exportMeta().title, tr('Delene til laserkutting og 3D-print')].join(' – ');
  const zip = (files) => saveFile(`${base}-${kind}.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip');
  if (kind === 'stl') {
    // Platen og laserstrålen gjelder ikke for 3D-print
    return zip(buildParts(p).map((part) => ({ name: part.kind === 'ring' ? `ring-${part.teeth}${part.outerTeeth ? `-${part.outerTeeth}` : ''}.stl` : `hjul-${part.teeth}.stl`, data: partSTL(part, p.thickMm) })));
  }
  const { w, h, sheets } = gearPlates(p, p.kerfMm);
  if (kind === 'pdf') return saveFile(`${base}.pdf`, new Blob([sheetsPDF(sheets, w, h, title)], { type: 'application/pdf' }), 'application/pdf');
  const files = sheets.map((s, i) => ({ name: `plate-${i + 1}.svg`, data: sheetSVG(s, w, h, tr, sheets.length > 1 ? `${title} ${i + 1}/${sheets.length}` : title) }));
  if (files.length === 1) return saveFile(`${base}.svg`, new Blob([files[0].data], { type: 'image/svg+xml' }), 'image/svg+xml');
  return zip(files);
}
for (const b of document.querySelectorAll('[data-gear]')) b.addEventListener('click', () => downloadGears(b.dataset.gear));

// ---------------------------------------------------------------- Eksperimentelt: makerspace-maskiner
/** Statuslinje: hver setning i sitt eget element, så hver setning oversettes for seg. */
/** Setter sammen en merknad av setninger; etiketter i «» blir egne tekstnoder så de oversettes hver for seg. */
function appendNoteParts(el, parts) {
  for (const part of parts) {
    const span = document.createElement('span');
    const bits = String(part).split(/(«[^»]*»)/);
    for (const b of bits) {
      if (!b) continue;
      const m = b.match(/^«([^»]*)»$/);
      if (m) span.append('«', document.createTextNode(m[1]), '»');
      else span.append(document.createTextNode(b));
    }
    span.append(' ');
    el.append(span);
  }
}

function sentenceStatus(el, parts, warn = false) {
  if (!el) return;
  el.textContent = '';
  for (const part of [].concat(parts).filter(Boolean)) {
    const span = document.createElement('span');
    span.textContent = part + ' ';
    el.append(span);
  }
  el.classList.toggle('warn', warn);
}
function makerStatus(parts, warn = false) {
  sentenceStatus(document.getElementById('maker-status'), parts, warn);
}

function buildMakerControls(det) {
  const intro = document.createElement('p');
  intro.className = 'muted';
  intro.textContent = 'Eksperimentelt: filene er laget etter vanlige oppsett, men maskiner og program er forskjellige. Test alltid først (i luft, på skrapmateriale eller med en prøvelapp).';
  det.insertBefore(intro, det.children[1] || null);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-maker-export';
  btn.className = 'primary export-other';
  btn.textContent = 'Last ned for valgt maskin';
  btn.addEventListener('click', () => downloadMaker());
  const status = document.createElement('p');
  status.id = 'maker-status';
  status.className = 'muted status';
  det.append(btn, status);
}

/** Tegner lagene som PNG til trykk (print and cut). */
async function renderPrintPNG(layers, paper, dpi, marks, { crop = null, transparent = false } = {}) {
  const pxPerMm = dpi / 25.4;
  // crop: bare et utsnitt av arket (mm), f.eks. nøyaktig rundt kuttkonturen
  const ox = crop ? crop.x0 : 0;
  const oy = crop ? crop.y0 : 0;
  const w = Math.max(1, Math.round((crop ? crop.x1 - crop.x0 : paper.widthMm) * pxPerMm));
  const h = Math.max(1, Math.round((crop ? crop.y1 - crop.y0 : paper.heightMm) * pxPerMm));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!transparent) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.translate(-ox * pxPerMm, -oy * pxPerMm);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const l of layers) {
    ctx.lineWidth = Math.max(1, widthOf(l, state.globals.penWidthMm) * pxPerMm);
    ctx.strokeStyle = l.color && l.color !== '#ffffff' ? l.color : '#111111';
    ctx.beginPath();
    for (const pl of l.polylines) {
      if (pl.length < 2) continue;
      ctx.moveTo(pl[0][0] * pxPerMm, pl[0][1] * pxPerMm);
      for (let i = 1; i < pl.length; i++) ctx.lineTo(pl[i][0] * pxPerMm, pl[i][1] * pxPerMm);
    }
    ctx.stroke();
  }
  if (marks) {
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 0.5 * pxPerMm;
    ctx.lineCap = 'butt';
    for (const f of marks.fills) {
      ctx.beginPath();
      f.forEach(([x, y], i) => (i ? ctx.lineTo(x * pxPerMm, y * pxPerMm) : ctx.moveTo(x * pxPerMm, y * pxPerMm)));
      ctx.closePath();
      ctx.fill();
    }
    for (const pl of marks.lines) {
      ctx.beginPath();
      pl.forEach(([x, y], i) => (i ? ctx.lineTo(x * pxPerMm, y * pxPerMm) : ctx.moveTo(x * pxPerMm, y * pxPerMm)));
      ctx.stroke();
    }
  }
  const blob = await canvasToPng(canvas, dpi);
  return new Uint8Array(await blob.arrayBuffer());
}

async function downloadMaker() {
  if (!result) return;
  const g = state.globals;
  // Bare pennen i en Silhouette skal gå flere ganger over strekene. Kniv, laser, fres og sting går én gang
  const sketchPen = g.makerMachine === 'silhouette' && g.silUse === 'sketch';
  const paper = result.paper;
  const base = filename('x').replace(/\.x$/, '');
  const fmt = (v, d = 0) => Number(v).toLocaleString(LANG_LOCALES[getLang()], { maximumFractionDigits: d });
  const txt = (name, text, mime = 'text/plain') => save(name, new Blob([text], { type: mime }), mime);
  try {
    const layers = sketchPen ? exportLayers() : exportLayers(await plainLayers());
    if (g.makerMachine === 'laser') {
      const { groups, stats } = Maker.laserGroups(layers, { assign: g.laserAssign, cutLayer: g.laserCutLayer });
      if (g.laserFormat === 'dxf') txt(`${base}_laser.dxf`, Maker.groupsToDXF(groups, paper), 'application/dxf');
      else txt(`${base}_laser.svg`, Maker.groupsToSVG(groups, paper, { title: titleNow() }), 'image/svg+xml');
      const msg = [`Laserfil: ${fmt(stats.cut)} kutt (rødt) og ${fmt(stats.score)} riller (blått).`];
      if (stats.openOnCut) msg.push(`${fmt(stats.openOnCut)} åpne linjer ligger på kuttlaget; de kutter bare et snitt, ikke en bit.`);
      if (!stats.cut && g.laserAssign !== 'all-score') msg.push('Ingen lukkede former ble funnet, så ingenting kuttes ut.');
      return makerStatus(msg, !!stats.openOnCut || (!stats.cut && g.laserAssign !== 'all-score'));
    }
    if (g.makerMachine === 'vinyl') {
      const { paths, stats } = Maker.vinylPaths(layers, paper, { source: g.vinylSource, minAreaMm2: g.vinylMinAreaMm2, overcutMm: g.vinylOvercutMm, weedBox: g.vinylWeedBox, weedMarginMm: g.vinylWeedMarginMm, weedLines: g.vinylWeedLines });
      const group = [{ name: 'Kutt', color: '#000000', dxfName: 'KUTT', aci: 7, polylines: paths }];
      if (g.vinylFormat === 'hpgl') txt(`${base}_vinyl.plt`, Maker.pathsToHPGL(paths, paper));
      else if (g.vinylFormat === 'dxf') txt(`${base}_vinyl.dxf`, Maker.groupsToDXF(group, paper), 'application/dxf');
      else txt(`${base}_vinyl.svg`, Maker.groupsToSVG(group, paper, { strokeMm: 0.1, title: titleNow() }), 'image/svg+xml');
      const msg = [`Vinylfil: ${fmt(stats.closed - stats.removedSmall)} lukkede former.`];
      if (stats.removedSmall) msg.push(`${fmt(stats.removedSmall)} små biter er fjernet.`);
      if (g.vinylSource === 'closed' && stats.open) msg.push(`${fmt(stats.open)} åpne linjer er utelatt.`);
      if (!stats.closed) msg.push('Tegningen har ingen lukkede former. Velg en algoritme med former, eller «Alle linjer».');
      return makerStatus(msg, !stats.closed);
    }
    if (g.makerMachine === 'printcut') {
      makerStatus('Lager kontur og PNG …');
      await new Promise((r) => setTimeout(r, 0));
      const contour = Maker.printCutContour(layers, paper, { bleedMm: g.pncBleedMm, penWidthMm: widestOf(layers, g.penWidthMm), outerOnly: g.pncOuterOnly });
      const marks = g.pncMarks ? Maker.cornerMarks(paper) : null;
      const groups = [{ name: 'Kuttkontur', color: '#ff0000', polylines: contour }];
      if (marks) groups.push({ name: 'Hjørnemerker (bare for trykk)', color: '#000000', polylines: marks.lines, fills: marks.fills, strokeMm: 0.5 });
      const png = await renderPrintPNG(layers, paper, g.pncDpi, marks);
      const print = exportSVG({ layers, paper, penWidthMm: g.penWidthMm, meta: null, background: null });
      const files = [
        { name: `${base}_trykk.png`, data: png },
        { name: `${base}_trykk.svg`, data: print },
        { name: `${base}_kuttkontur.svg`, data: Maker.groupsToSVG(groups, paper, { title: titleNow() }) },
      ];
      if (collector) files.forEach((f) => collector.push(f));
      else await saveFile(`${base}_print-and-cut.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip');
      const msg = [`Print and cut: ${fmt(contour.length)} kuttkonturer, PNG i ${g.pncDpi} dpi og trykkfil som SVG (zip).`];
      // Merkene må stå fritt: sjekk at tegningen ikke går inn i hjørnene der merkene ligger
      const zone = 35;
      const W = paper.widthMm;
      const H = paper.heightMm;
      const near = marks && contour.some((pl) => pl.some(([x, y]) => (x < zone && y < zone) || (x > W - zone && y < zone) || (x < zone && y > H - zone)));
      if (near) msg.push('Tegningen går inn i hjørnene der merkene står. Øk margen, eller gjør tegningen mindre, så kutteren kan lese merkene.');
      if (!contour.length) msg.push('Fant ingen tegning å lage kontur rundt.');
      return makerStatus(msg, !contour.length || near);
    }
    if (g.makerMachine === 'silhouette') {
      const asSvg = g.silFormat === 'svg';
      const ext = asSvg ? 'svg' : 'dxf';
      const write = (groups) => (asSvg ? Maker.groupsToSVG(groups, paper, { strokeMm: 0.1, title: titleNow() }) : Maker.groupsToDXF(groups, paper));
      const mime = asSvg ? 'image/svg+xml' : 'application/dxf';
      const sizeNote = (b) => (b ? `Størrelse: ${fmt(b.w, 1)} × ${fmt(b.h, 1)} mm. Sjekk at målene stemmer i Silhouette Studio etter åpning.` : '');
      if (g.silUse === 'printcut') {
        makerStatus('Lager kontur og PNG …');
        await new Promise((r) => setTimeout(r, 0));
        const contour = Maker.printCutContour(layers, paper, { bleedMm: g.silBleedMm, penWidthMm: widestOf(layers, g.penWidthMm), outerOnly: g.silOuterOnly });
        const b = Maker.pathsBounds(contour);
        if (!b) return makerStatus('Fant ingen tegning å lage kontur rundt.', true);
        // PNG-en er klippet nøyaktig til kuttkonturens ytre mål, så de to kan midtstilles oppå hverandre i Studio
        const png = await renderPrintPNG(layers, paper, g.silDpi, null, { crop: b, transparent: true });
        const files = [
          { name: `${base}_silhouette_trykk.png`, data: png },
          { name: `${base}_silhouette_kuttkontur.${ext}`, data: write([{ name: 'Kuttkontur', color: '#ff0000', dxfName: 'KUTT', aci: 1, polylines: contour }]) },
        ];
        if (collector) files.forEach((f) => collector.push(f));
        else await saveFile(`${base}_silhouette_print-and-cut.zip`, new Blob([buildZip(files)], { type: 'application/zip' }), 'application/zip');
        return makerStatus([
          `Silhouette print and cut: ${fmt(contour.length)} kuttkonturer og PNG i ${g.silDpi} dpi (zip).`,
          sizeNote(b),
          'I Studio: åpne kuttkonturen, dra inn PNG-en, merk begge og midtstill dem. Slå på registreringsmerker under Sideoppsett, og hold tegningen utenfor det skraverte feltet.',
        ].filter(Boolean));
      }
      const { groups, stats } = Maker.silhouetteGroups(layers, { use: g.silUse, source: g.silSource, minAreaMm2: g.silMinAreaMm2 });
      const all = groups.flatMap((gr) => gr.polylines);
      txt(`${base}_silhouette_${g.silUse === 'sketch' ? 'penn' : 'kutt'}.${ext}`, write(groups), mime);
      const b = Maker.pathsBounds(all);
      if (g.silUse === 'sketch') {
        const msg = [`Silhouette Sketch-penn: ${fmt(stats.lines)} linjer på ${fmt(stats.pens)} lag (ett lag per penn).`, sizeNote(b)];
        if (!stats.lines) msg.push('Tegningen er tom.');
        return makerStatus(msg.filter(Boolean), !stats.lines);
      }
      const msg = [`Silhouette-kuttfil: ${fmt(stats.closed - stats.removedSmall)} lukkede former.`, sizeNote(b)];
      if (stats.removedSmall) msg.push(`${fmt(stats.removedSmall)} små biter er fjernet.`);
      if (g.silSource === 'closed' && stats.open) msg.push(`${fmt(stats.open)} åpne linjer er utelatt.`);
      if (!stats.closed && g.silSource === 'closed') msg.push('Tegningen har ingen lukkede former. Velg en algoritme med former, «Alle linjer», eller «Tegne med Sketch-penn».');
      return makerStatus(msg.filter(Boolean), !stats.closed && g.silSource === 'closed');
    }
    if (g.makerMachine === 'cnc') {
      const opts = { depthMm: g.cncDepthMm, depthStepMm: g.cncDepthStepMm, passDepthMm: g.cncPassDepthMm, safeZMm: g.cncSafeZMm, feed: g.cncFeed, plunge: g.cncPlunge, spindle: g.cncSpindle, origin: g.cncOrigin };
      if (g.cncFormat === 'dxf') {
        txt(`${base}_fres.dxf`, Maker.cncDXF(layers, paper, opts), 'application/dxf');
        return makerStatus('DXF med ett lag per dybde (navnet på laget sier dybden).');
      }
      const { text, stats } = Maker.exportCncGcode(layers, paper, opts);
      txt(`${base}_fres.nc`, text);
      return makerStatus(`G-code for fres: dybder ${stats.depths.map((d) => fmt(d, 2)).join(', ')} mm, omtrent ${fmt(stats.cutMm / 1000, 1)} m fresing, cirka ${fmt(Math.max(1, stats.minutes))} min uten flytting.`);
    }
    if (g.makerMachine === 'embroidery' && g.embFormat.startsWith('svg')) {
      const opts = { gapMm: g.threadGapMm, minMm: g.threadMinMm };
      const { groups, stats: st } = g.embFormat === 'svgLines' ? threadLines(layers, opts) : threadShapes(layers, { ...opts, minAreaMm2: g.threadMinAreaMm2, withLines: g.threadOpen, cut: g.threadCut });
      if (g.embFormat === 'svgShapes' && !st.shapes) return makerStatus('Fant ingen lukkede former å fylle. Velg SVG med enkle linjer, eller en tegning med lukkede former.', true);
      if (!st.lines && !st.shapes) return makerStatus('Ingen linjer igjen. Velg mindre luft eller kortere linjer.', true);
      txt(`${base}_broderi.svg`, threadSVG(groups, paper, { title: titleNow() }), 'image/svg+xml');
      const msg = [`Broderi-SVG: ${fmt(st.shapes)} flater, ${fmt(st.lines)} linjer og ${fmt(st.threads)} trådfarger. Stingene lages i broderiprogrammet.`];
      if (st.removedMm >= 10) msg.push(`Fjernet ${fmt(st.removedMm / 1000, 2)} m linje som lå for tett eller var for kort.`);
      if (st.tiny) msg.push(`Fjernet ${fmt(st.tiny)} små flater og hull.`);
      if (st.narrow) msg.push(`Flater som er smalere enn 1,5 mm: ${fmt(st.narrow)}. De kan passe bedre som linjer.`);
      if (st.crowded) msg.push(`Steder på 1 × 1 mm der tråden går mer enn fire ganger: ${fmt(st.crowded)}. Prøv mer luft eller en enklere tegning.`);
      return makerStatus(msg, st.crowded > 20);
    }
    if (g.makerMachine === 'embroidery') {
      const pat = Maker.makeStitches(layers, { stitchMm: g.embStitchMm, type: g.embStitchType, passes: Number(g.embBeanPasses) || 3, satinMm: g.embSatinMm, satinGapMm: g.embSatinGapMm, tie: g.embTie, tieCount: g.embTieCount, tieMm: g.embTieMm, trimMm: g.embTrimMm, hoop: g.embHoop, fitToHoop: g.embHoop !== 'free' });
      const name = (state.globals.fileTitle || currentGenerator().meta.id || 'design').slice(0, 16);
      const bytes = g.embFormat === 'dst' ? Maker.exportDST(pat, name) : g.embFormat === 'exp' ? Maker.exportEXP(pat) : g.embFormat === 'jef' ? Maker.exportJEF(pat) : Maker.exportPES(pat, name);
      const mime = 'application/octet-stream';
      save(`${base}.${g.embFormat}`, new Blob([bytes], { type: mime }), mime);
      const st = pat.stats;
      const msg = [`Broderifil: ${fmt(st.stitches)} sting, ${fmt(st.colors)} trådfarger, ${fmt(st.widthMm)} × ${fmt(st.heightMm)} mm, cirka ${fmt(Math.max(1, st.minutes))} min ved 600 sting/min.`];
      if (st.scale < 0.999 && g.embHoop !== 'free') msg.push(`Tegningen er skalert til ${fmt(st.scale * 100)} % for å passe i rammen.`);
      if (st.stitches > 60000) msg.push('Svært mange sting: velg en enklere tegning eller lengre sting.');
      if (!st.fits) msg.push('Designet er større enn rammen.');
      if (g.embFormat === 'jef' && st.stitches) {
        const h = Maker.jefHoop(st);
        if (h.turned) msg.push('Tegningen er dreid 90° så den passer i rammen.');
        msg.push(h.fits ? `Ramme i filen: ${h.hoop[0]} × ${h.hoop[1]} mm.` : 'JEF har ingen ramme som er stor nok (største er 200 × 200 mm). Sjekk at maskinen din godtar filen.');
      }
      return makerStatus(msg, !st.fits || st.stitches > 60000);
    }
  } catch (err) {
    console.error(err);
    makerStatus(`Kunne ikke lage filen: ${err.message}`, true);
  }
}

// ---------------------------------------------------------------- fil fra en annen maskin
async function handleVectorFile(file) {
  if (!file) return;
  const status = document.getElementById('vector-status');
  status.textContent = 'Leser filen …';
  status.classList.remove('warn');
  try {
    if (file.size > 30 * 1024 * 1024) throw new Error('Filen er større enn 30 MB.');
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const kind = detectKind(file.name, head);
    if (!kind) throw new Error('Ukjent filtype. Bruk SVG, DXF, G-code, HPGL, DST, EXP, JEF eller PES.');
    const parsed = BINARY_KINDS.has(kind) ? parseVectorFile(file.name, { bytes: new Uint8Array(await file.arrayBuffer()) }) : parseVectorFile(file.name, { text: await file.text() });
    currentVector = { id: `${file.name}:${file.size}:${Date.now()}`, ...parsed, fileName: file.name, fileKind: kind };
    showVectorName();
    const z = parsed.gcode?.zLevels?.length > 1 ? `${parsed.gcode.zLevels.length} Z-høyder.` : '';
    sentenceStatus(status, [...(parsed.notes || []), z.trim()]);
    scheduleRecompute();
  } catch (err) {
    status.textContent = `Kunne ikke lese filen: ${err.message}`;
    status.classList.add('warn');
  }
}

function showVectorName() {
  const v = currentVector;
  const n = v && v.layers.reduce((sum, l) => sum + (l.travel ? 0 : l.polylines.length), 0);
  const kindName = { svg: 'SVG', dxf: 'DXF', gcode: 'G-code', hpgl: 'HPGL', dst: 'DST', exp: 'EXP', jef: 'JEF', pes: 'PES' }[v?.fileKind];
  document.getElementById('vector-name').textContent = v ? `${v.fileName} · ${kindName} · ${n.toLocaleString(LANG_LOCALES[getLang()])} linjer` : 'Ingen fil: viser et eksempel (tannhjul og blad)';
}

function buildVectorPanel() {
  const input = document.getElementById('vector-input');
  input.addEventListener('change', () => {
    handleVectorFile(input.files[0]);
    input.value = '';
  });
  const drop = document.getElementById('vector-drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    handleVectorFile(e.dataTransfer.files[0]);
  });
}

// ---------------------------------------------------------------- design i kalenderen og plakaten
/** Gjør et oppsett klart til å regnes ut i et felt: alle verdier på plass, og bare algoritmer som klarer seg uten andre filer. */
function setupForField(preset) {
  const layers = (preset.stack?.length > 1 ? preset.stack.filter((e) => e.enabled !== false) : [preset]).map((e) => {
    const gen = getGenerator(e.generatorId);
    if (gen.meta.id !== e.generatorId) throw new Error(`Ukjent generator: ${e.generatorId}`);
    const own = defaultParams(gen);
    const params = { ...own, ...safeColors(upgradeParams(gen, e.params), own) };
    const u = gen.meta.usesImage;
    if ((typeof u === 'function' ? u(params) : u) || gen.meta.usesMap || needsAudio(gen.meta, params) || gen.meta.usesModel || gen.meta.usesVector) {
      throw new Error('Designet bygger på et foto, et kart, lyd eller en annen fil. Åpne det, last det ned som SVG, og last inn SVG-filen her.');
    }
    return { generatorId: e.generatorId, params: knownPlaces(params, gen.meta.params), ...layerLook(e) };
  });
  if (!layers.length) throw new Error('Filen er ikke et gyldig oppsett');
  const globals = { ...defaultGlobals(), ...splitScaleMode(safeColors(preset.globals, defaultGlobals())) };
  Object.assign(globals, moveKnotFill(layers.filter((e) => e.generatorId === 'celticKnot').map((e) => e.params), globals));
  globals.penColors = (Array.isArray(globals.penColors) ? globals.penColors : []).map((c) => (isHexColor(c) ? c : ''));
  return { generatorId: layers[0].generatorId, params: layers[0].params, stack: layers.length > 1 ? layers : null, globals };
}

const MAX_DESIGNS = 6;
/** Gjelder designfeltet plakaten (flere design) eller kalenderen (ett design)? */
const designForPoster = () => designHome() === 'poster';
const designHome = () => (posterIsHome() ? 'poster' : currentGenerator().meta.designWhen || (!currentGenerator().meta.usesDesign && !enabledStack().some((e) => e.generatorId === 'calendar') && enabledStack().some((e) => getGenerator(e.generatorId).meta.designWhen)) ? 'wallpaper' : 'calendar');
const posterIsHome = () => state.generatorId === 'poster' || (!currentGenerator().meta.usesDesign && enabledStack().some((e) => e.generatorId === 'poster'));

function designTitle(d) {
  const n = d.layers?.reduce((sum, l) => sum + (l.travel ? 0 : l.polylines.length), 0);
  const name = d.kind === 'sheet' ? `${tr('Tegningen fra arket')}: ${d.name || tr(getGenerator(d.from).meta.name)}` : d.name;
  return d.kind === 'setup' ? `${name} · ${tr(getGenerator(d.preset.generatorId).meta.name)}`
    : `${name}${d.kind === 'sheet' ? '' : ` · ${d.kind.toUpperCase()}`} · ${tr(`${n.toLocaleString(LANG_LOCALES[getLang()])} linjer`)}`;
}

function showDesignFile() {
  const all = allDesigns(calendarDesign), poster = designForPoster();
  for (const el of document.querySelectorAll('[data-design-for]')) el.hidden = el.dataset.designFor !== designHome();
  document.getElementById('design-input').multiple = poster;
  const name = document.getElementById('design-file-name');
  const named = !poster && all.length > 0;
  name.classList.toggle('no-i18n', named);
  name.textContent = named ? designTitle(all[0])
    : designHome() === 'wallpaper' ? 'Ingen fil: en ranke vises i stedet'
    : !poster ? 'Ingen fil: kalenderen vises uten design'
    : all.length ? 'Legg til et design til' : 'Ingen fil: plakaten får et ferdig motiv';
  document.getElementById('btn-design-remove').hidden = poster || !all.length;
  const list = document.getElementById('design-list');
  list.hidden = !poster || !all.length;
  list.replaceChildren(...(poster ? all : []).map((d, i) => {
    const li = document.createElement('li'), text = document.createElement('span'), btn = document.createElement('button');
    text.className = 'no-i18n';
    text.textContent = designTitle(d);
    btn.type = 'button';
    btn.textContent = '✕';
    btn.title = tr('Fjern designet');
    btn.setAttribute('aria-label', `${tr('Fjern designet')}: ${designTitle(d)}`);
    btn.addEventListener('click', () => storeDesigns(all.filter((_, k) => k !== i)));
    li.append(text, btn);
    return li;
  }));
}

let designCount = 0;
/** Lagrer designene samlet: det første, med resten i «more». Ny id, så utregningen får dem på nytt. */
function storeDesigns(list, { forPoster = designForPoster() } = {}) {
  const [first, ...more] = list;
  calendarDesign = first ? { ...first, id: `${first.name}:${Date.now()}:${designCount++}`, more, forPoster } : null;
  saveCalendarDesign(calendarDesign);
  showDesignFile();
  renderStageNotice();
  scheduleRecompute();
}

/** Tar i bruk et design. Plakaten samler flere; kalenderen har ett, og får en plass til det om den mangler. */
function setCalendarDesign(design) {
  const entry = { ...design, id: `${design.name}:${Date.now()}:${designCount++}` };
  const poster = designForPoster();
  const before = poster && calendarDesign?.forPoster ? allDesigns(calendarDesign).map(({ more, ...d }) => d) : [];
  if (before.length >= MAX_DESIGNS) throw new Error('Plakaten har plass til seks design. Fjern ett først.');
  syncActiveLayer();
  if (designHome() === 'calendar') {
    const active = currentGenerator().meta.usesDesign;
    const params = active ? currentParams() : enabledStack().find((e) => getGenerator(e.generatorId).meta.usesDesign)?.params;
    if (params && (params.artPlace || 'none') === 'none') {
      params.artPlace = params.layout === 'circle' ? 'center' : 'top';
      if (active) buildGeneratorPanel();
    }
  }
  storeDesigns([...before, entry]);
}

/** Innstillinger som hører til tegningen og ikke til arket, pennen eller filene. De settes tilbake når tegningen blir en plakat. */
const DRAWING_GLOBALS = /^(shape|fx|fill|knotFill|sym|prop|harmony|exhibit|multiUp|tile|series|frame|showFrame|cornerTick|registrationMarks|regMark|cropMark|centerMarks|fold|hole|cutLine|cutMarks|qr|showSignature|dipEnabled|layerCount|layerDistribution|eraseMarks|lineEdits|areaFills|removedPens|handFrames|fix[A-Z]|penColors|penWidths|hand[A-Z]|adv[A-Z]|penLiftMode|resumePct)/;
const SHEET_LAYERS = new Set(['Signatur', 'Skjæremerker', 'Merker']);

/** «Lag plakat av tegningen»: strekene slik de står på arket blir et design i plakaten, også når de kommer fra foto eller kart. */
async function makePoster() {
  const status = document.getElementById('design-file-status');
  if (!result) return;
  const layers = (await plainLayers()).filter((l) => !l.screenOnly && !l.charcoal && !SHEET_LAYERS.has(l.name) && l.polylines.length)
    .map((l) => ({ name: l.name, color: layerColor(l.layerIndex), polylines: l.polylines }));
  if (!layers.length) return;
  const from = state.generatorId, name = designNameNow();
  if (calendarDesign?.forPoster && allDesigns(calendarDesign).length >= MAX_DESIGNS) {
    const old = allDesigns(calendarDesign).map(({ more, ...d }) => d);
    storeDesigns(old.slice(1), { forPoster: true });
  }
  if (history.last !== snapState()) recordNow();
  useTemplate('poster', () => posterFrom({ name, from, kind: 'sheet', layers }));
  status.classList.remove('warn');
  status.textContent = allDesigns(calendarDesign).length > 1 ? 'Tegningen er lagt i plakaten, sammen med designene som lå der fra før.' : 'Tegningen er lagt i plakaten.';
  document.getElementById('gen-section').open = true;
}

/** Bytter til plakaten med designet i, og uten form, ramme og skygge fra tegningen. */
function posterFrom(design) {
  const fresh = defaultGlobals();
  for (const k of new Set([...Object.keys(state.globals), ...Object.keys(fresh)])) if (DRAWING_GLOBALS.test(k)) {
    if (k in fresh) state.globals[k] = fresh[k]; else delete state.globals[k];
  }
  state.generatorId = 'poster';
  state.paramsByGenerator.poster ||= defaultParams(getGenerator('poster'));
  state.stack = [{ generatorId: 'poster', params: { ...state.paramsByGenerator.poster }, enabled: true }];
  state.activeLayer = 0;
  setCalendarDesign(design);
  restPaper();
  refreshAllFromState();
}

async function handleDesignFile(file) {
  if (!file) return;
  const status = document.getElementById('design-file-status');
  status.textContent = 'Leser filen …';
  status.classList.remove('warn');
  try {
    if (file.size > 30 * 1024 * 1024) throw new Error('Filen er større enn 30 MB.');
    const text = await file.text();
    if (/\.json$/i.test(file.name) || text.trimStart().startsWith('{')) {
      let preset;
      try {
        const read = parsePresetText(text);
        if (!keepHere(read)) {
          status.textContent = '';
          return false;
        }
        preset = cleanSetup(splitMoved(read).rest, getGenerator);
      } catch {
        throw new Error('Filen er ikke et gyldig oppsett');
      }
      setCalendarDesign({ name: file.name, kind: 'setup', preset: setupForField(preset) });
      status.textContent = '';
    } else {
      const parsed = parseVectorFile(file.name, { text });
      setCalendarDesign({ name: file.name, kind: parsed.kind, layers: parsed.layers });
      sentenceStatus(status, parsed.notes || []);
    }
    return true;
  } catch (err) {
    status.textContent = `Kunne ikke lese filen: ${err.message}`;
    status.classList.add('warn');
    return false;
  }
}

/** Flere filer på én gang gjelder plakaten. En fil som ikke kan leses, stopper resten, så meldingen blir stående. */
async function handleDesignFiles(files) {
  for (const f of designForPoster() ? files : files.slice(0, 1)) if (!(await handleDesignFile(f))) return;
}

function refreshSavedDesigns() {
  const sel = document.getElementById('design-saved');
  const names = listPresets();
  document.getElementById('design-saved-row').hidden = !names.length;
  sel.replaceChildren(new Option(tr('Velg oppsett …'), ''), ...names.map((n) => new Option(n, n)));
}

function buildDesignPanel() {
  const input = document.getElementById('design-input');
  input.addEventListener('change', () => {
    handleDesignFiles([...input.files]);
    input.value = '';
  });
  const drop = document.getElementById('design-drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    handleDesignFiles([...e.dataTransfer.files]);
  });
  const sel = document.getElementById('design-saved');
  sel.addEventListener('change', () => {
    const preset = sel.value && keepHere(getPreset(sel.value));
    if (!preset) return;
    const status = document.getElementById('design-file-status');
    status.textContent = '';
    status.classList.remove('warn');
    try {
      setCalendarDesign({ name: sel.value, kind: 'setup', preset: setupForField(preset) });
    } catch (err) {
      status.textContent = err.message;
      status.classList.add('warn');
    }
    sel.value = '';
  });
  document.getElementById('btn-design-remove').addEventListener('click', () => {
    document.getElementById('design-file-status').textContent = '';
    storeDesigns([]);
  });
  document.getElementById('btn-make-poster').addEventListener('click', makePoster);
  document.getElementById('btn-poster-back').addEventListener('click', leaveTemplate);
  refreshSavedDesigns();
  showDesignFile();
  // Designet fra forrige besøk
  loadCalendarDesign().then((d) => {
    if (!d || calendarDesign) return;
    // Design i plakaten som er flyttet til UrticaOpenDrawing, kan ikke tegnes her lenger
    const all = allDesigns(d);
    const [first, ...more] = all.filter((x) => x.kind !== 'setup' || splitMoved(x.preset).rest);
    if (1 + more.length < all.length) keepHere(all.find((x) => x.kind === 'setup' && !splitMoved(x.preset).rest).preset);
    if (!first) return;
    if (1 + more.length < all.length) d = { ...first, id: d.id, more, forPoster: d.forPoster };
    calendarDesign = d;
    settleHistory('design');
    showDesignFile();
    if (stackUsesDesign()) scheduleRecompute();
  });
}

// ---------------------------------------------------------------- skrift fra fil og egen håndskrift (steg 7)
const FONTS_KEY = 'urtica-openplot:fonts:v1';
const HAND_KEY = 'urtica-openplot:hand:v1';
const HAND_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅabcdefghijklmnopqrstuvwxyzæøåÄÖÜäöüß0123456789.,:;!?-–\'"()&/+@';
let fontStore = { active: null, list: [] };
let handFont = { name: 'Min håndskrift', kind: 'strokes', glyphs: {}, rev: 0 };

function loadFontStores() {
  try {
    const f = JSON.parse(localStorage.getItem(FONTS_KEY) || 'null');
    if (f && Array.isArray(f.list)) fontStore = f;
  } catch {}
  try {
    const h = JSON.parse(localStorage.getItem(HAND_KEY) || 'null');
    if (h && h.glyphs) handFont = { ...handFont, ...h, kind: 'strokes' };
  } catch {}
}
function saveFontStore() {
  // Eldste skrifter ryker først hvis nettleseren går tom for plass
  while (fontStore.list.length) {
    try {
      localStorage.setItem(FONTS_KEY, JSON.stringify(fontStore));
      return true;
    } catch {
      if (fontStore.list.length <= 1) break;
      fontStore.list.shift();
    }
  }
  return false;
}
function saveHandFont() {
  handFont.rev = handRev = Math.max(handRev, handFont.rev || 0) + 1; // aldri det samme tallet for to utgaver, heller ikke etter «Angre»
  handKept = null;
  storeHandFont();
  updateHandStatus();
  scheduleRecompute();
}
function storeHandFont() {
  try {
    localStorage.setItem(HAND_KEY, JSON.stringify(handFont));
  } catch {}
}
let handRev = 0;
let handKept = null; // håndskriften som tekst, for historikken
const handText = () => (handKept ??= JSON.stringify(handFont));
const activeFont = () => fontStore.list.find((f) => f.id === fontStore.active) || null;

/** Bruker noe i stabelen skrift fra fil eller egen håndskrift? */
function stackUsesFont() {
  return currentGenerator().meta.usesFont || enabledStack().some((e) => getGenerator(e.generatorId).meta.usesFont);
}
function currentFontData() {
  if (!stackUsesFont()) return null;
  const up = activeFont();
  const hand = Object.keys(handFont.glyphs || {}).length ? handFont : null;
  if (!up && !hand) return null;
  return { id: `${up?.id || '-'}|${hand ? hand.rev : '-'}`, uploaded: up, hand };
}

function fillFontSelect() {
  const sel = document.getElementById('font-saved');
  sel.textContent = '';
  for (const f of fontStore.list) {
    const o = document.createElement('option');
    o.value = f.id;
    o.textContent = f.name;
    o.className = 'no-i18n';
    sel.append(o);
  }
  sel.value = fontStore.active || '';
  document.getElementById('font-saved-row').hidden = !fontStore.list.length;
  const a = activeFont();
  const nameEl = document.getElementById('font-name');
  nameEl.textContent = a ? a.name : 'Ingen skriftfil lastet';
  nameEl.classList.toggle('no-i18n', !!a);
}

async function handleFontFile(file) {
  if (!file) return;
  const status = document.getElementById('font-status');
  status.classList.remove('warn');
  status.textContent = 'Leser skriften …';
  try {
    if (file.size > 15 * 1024 * 1024) throw new Error('Skriftfilen er større enn 15 MB.');
    const { parseFontFile } = await import('./core/fontOutline.js');
    const fd = parseFontFile(await file.arrayBuffer(), file.name);
    const n = Object.keys(fd.glyphs).length;
    if (n < 10) throw new Error('Fant nesten ingen bokstaver i filen.');
    fontStore.list = fontStore.list.filter((f) => f.id !== fd.id).concat(fd);
    fontStore.active = fd.id;
    const ok = saveFontStore();
    fillFontSelect();
    const lic = fd.license ? ` ${tr('Lisens i skriftfilen:')} ${fd.license.slice(0, 140)}` : '';
    status.textContent = `${tr(`${n} tegn klare.`)}${ok ? '' : ' ' + tr('Nettleseren har ikke plass til å huske skriften til neste gang.')}${lic}`;
    // Velg skriften i algoritmen med en gang
    if (currentGenerator().meta.usesFont && currentParams()) {
      currentParams().fontStyle = 'uploaded';
      buildGeneratorPanel();
    }
    scheduleRecompute();
  } catch (err) {
    status.textContent = `${tr('Kunne ikke lese skriften:')} ${tr(err.message)}`;
    status.classList.add('warn');
  }
}

function updateHandStatus() {
  const n = Object.values(handFont.glyphs || {}).filter((g) => g.contours?.length).length;
  document.getElementById('hand-status').textContent = n ? tr(`${n} tegn er tegnet.`) : tr('Ingen bokstaver tegnet ennå.');
}

function buildFontPanel() {
  loadFontStores();
  fillFontSelect();
  updateHandStatus();
  const input = document.getElementById('font-input');
  input.addEventListener('change', () => {
    handleFontFile(input.files[0]);
    input.value = '';
  });
  const drop = document.getElementById('font-drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    handleFontFile(e.dataTransfer.files[0]);
  });
  document.getElementById('font-saved').addEventListener('change', (e) => {
    fontStore.active = e.target.value;
    saveFontStore();
    fillFontSelect();
    scheduleRecompute();
  });
  document.getElementById('btn-font-delete').addEventListener('click', () => {
    fontStore.list = fontStore.list.filter((f) => f.id !== fontStore.active);
    fontStore.active = fontStore.list.length ? fontStore.list[fontStore.list.length - 1].id : null;
    saveFontStore();
    fillFontSelect();
    scheduleRecompute();
  });
  document.getElementById('btn-hand-open').addEventListener('click', openHandPad);
  document.getElementById('btn-hand-close').addEventListener('click', () => (document.getElementById('hand-modal').hidden = true));
  document.getElementById('btn-hand-export').addEventListener('click', () => {
    const { rev, ...data } = handFont;
    saveFile('UrticaOpenPlot-haandskrift.json', new Blob([JSON.stringify(data)], { type: 'application/json' }), 'application/json');
  });
  document.getElementById('hand-import').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || typeof data.glyphs !== 'object') throw new Error('bad');
      // Bare tall i strøkene, ingenting annet tas med
      const glyphs = {};
      for (const [ch, g] of Object.entries(data.glyphs)) {
        if ([...ch].length !== 1 || !Array.isArray(g?.contours)) continue;
        const contours = g.contours.map((c) => (Array.isArray(c) ? c.filter((pt) => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite)) : [])).filter((c) => c.length > 1);
        glyphs[ch] = { adv: Number.isFinite(g.adv) ? g.adv : 0.6, contours };
      }
      handFont = { name: String(data.name || 'Min håndskrift').slice(0, 60), kind: 'strokes', glyphs, rev: handFont.rev };
      saveHandFont();
    } catch {
      document.getElementById('hand-status').textContent = 'Filen ser ikke ut som en håndskrift fra UrticaOpenPlot.';
    }
  });
  buildHandPad();
}

// Tegneflaten: grunnlinjen ved 70 % av høyden, versalhøyden er 1 enhet = 40 % av høyden
let handChar = 'A';
let handStroke = null;
let handSteps = []; // [tegn, slik det var] siden vinduet ble åpnet, for «Angre strek»
function handGeom(cv) {
  const u = cv.height * 0.4;
  return { u, ox: cv.width * 0.12, oy: cv.height * 0.7 };
}
function drawHandPad() {
  const cv = document.getElementById('hand-pad');
  const c = cv.getContext('2d');
  const { u, ox, oy } = handGeom(cv);
  c.fillStyle = '#fff';
  c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = '#9db4d0';
  c.lineWidth = 1.5;
  for (const y of [oy, oy - u]) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(cv.width, y);
    c.stroke();
  }
  c.setLineDash([6, 6]);
  for (const y of [oy - u * 0.62, oy + u * 0.4]) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(cv.width, y);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(ox, 0);
  c.lineTo(ox, cv.height);
  c.stroke();
  c.setLineDash([]);
  // Forrige tegn svakt til venstre som hjelp til størrelsen
  const g = handFont.glyphs[handChar];
  c.strokeStyle = '#111';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const pl of [...(g?.contours || []), ...(handStroke ? [handStroke] : [])]) {
    c.beginPath();
    pl.forEach(([x, y], i) => (i ? c.lineTo(ox + x * u, oy + y * u) : c.moveTo(ox + x * u, oy + y * u)));
    c.stroke();
  }
  if (g?.contours?.length) {
    c.strokeStyle = '#e8590c';
    c.setLineDash([3, 5]);
    c.beginPath();
    c.moveTo(ox + g.adv * u, 0);
    c.lineTo(ox + g.adv * u, cv.height);
    c.stroke();
    c.setLineDash([]);
  }
  document.querySelectorAll('#hand-chars button').forEach((b) => {
    b.classList.toggle('active', b.dataset.ch === handChar);
    b.classList.toggle('done', !!handFont.glyphs[b.dataset.ch]?.contours?.length);
  });
}
function finishGlyph(ch) {
  const g = handFont.glyphs[ch];
  if (!g) return;
  g.contours = g.contours.filter((c) => c.length > 1);
  if (!g.contours.length) {
    delete handFont.glyphs[ch];
    return;
  }
  // Bredden: høyre kant av tegnet pluss litt luft
  const maxX = Math.max(...g.contours.flat().map((p) => p[0]));
  g.adv = Math.round((Math.max(0.15, maxX) + 0.12) * 1000) / 1000;
}
function buildHandPad() {
  const box = document.getElementById('hand-chars');
  for (const ch of HAND_CHARS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ch;
    b.dataset.ch = ch;
    b.className = 'no-i18n';
    b.addEventListener('click', () => {
      handChar = ch;
      drawHandPad();
    });
    box.append(b);
  }
  const cv = document.getElementById('hand-pad');
  const toUnits = (e) => {
    const r = cv.getBoundingClientRect();
    const { u, ox, oy } = handGeom(cv);
    const x = ((e.clientX - r.left) / r.width) * cv.width;
    const y = ((e.clientY - r.top) / r.height) * cv.height;
    return [Math.round(((x - ox) / u) * 1000) / 1000, Math.round(((y - oy) / u) * 1000) / 1000];
  };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    handStroke = [toUnits(e)];
    drawHandPad();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!handStroke) return;
    const p = toUnits(e);
    const q = handStroke[handStroke.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.012) {
      handStroke.push(p);
      drawHandPad();
    }
  });
  const end = () => {
    if (!handStroke) return;
    if (handStroke.length === 1) handStroke.push([handStroke[0][0] + 0.01, handStroke[0][1]]);
    handSteps.push([handChar, structuredClone(handFont.glyphs[handChar])]);
    const g = handFont.glyphs[handChar] || (handFont.glyphs[handChar] = { adv: 0.6, contours: [] });
    g.contours.push(simplifyStroke(handStroke, 0.006));
    handStroke = null;
    finishGlyph(handChar);
    saveHandFont();
    drawHandPad();
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  const step = (d) => {
    const i = HAND_CHARS.indexOf(handChar);
    handChar = [...HAND_CHARS][(i + d + HAND_CHARS.length) % HAND_CHARS.length];
    drawHandPad();
  };
  document.getElementById('btn-hand-prev').addEventListener('click', () => step(-1));
  document.getElementById('btn-hand-next').addEventListener('click', () => step(1));
  document.getElementById('btn-hand-undo').addEventListener('click', () => {
    const step = handSteps.pop();
    const g = handFont.glyphs[handChar];
    if (step) {
      handChar = step[0]; // også når et annet tegn er valgt siden, så man ser hva som ble angret
      if (step[1]) handFont.glyphs[handChar] = step[1];
      else delete handFont.glyphs[handChar];
    } else if (g) {
      g.contours.pop();
      finishGlyph(handChar);
    } else return;
    saveHandFont();
    drawHandPad();
  });
  document.getElementById('btn-hand-clear').addEventListener('click', () => {
    if (!handFont.glyphs[handChar]) return;
    handSteps.push([handChar, handFont.glyphs[handChar]]);
    delete handFont.glyphs[handChar];
    saveHandFont();
    drawHandPad();
  });
}
function openHandPad() {
  document.getElementById('hand-modal').hidden = false;
  handSteps = [];
  drawHandPad();
  // Velg håndskriften i algoritmen
  const params = currentGenerator().meta.usesFont ? currentParams() : null;
  if (params && params.fontStyle !== 'hand') {
    params.fontStyle = 'hand';
    buildGeneratorPanel();
    scheduleRecompute();
  }
}
/** Ramer–Douglas–Peucker: færre punkter i et håndtegnet strøk uten å endre formen. */
function simplifyStroke(pl, tol) {
  if (pl.length < 3) return pl;
  const keep = new Uint8Array(pl.length);
  keep[0] = keep[pl.length - 1] = 1;
  const stack = [[0, pl.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pl[a], [bx, by] = pl[b];
    const L = Math.hypot(bx - ax, by - ay);
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      // Lukket strøk (start = slutt): avstand til startpunktet i stedet for til linjen
      const d = L < 1e-6 ? Math.hypot(pl[i][0] - ax, pl[i][1] - ay) : Math.abs((bx - ax) * (ay - pl[i][1]) - (ax - pl[i][0]) * (by - ay)) / L;
      if (d > best) (best = d), (bi = i);
    }
    if (best > tol) {
      keep[bi] = 1;
      stack.push([a, bi], [bi, b]);
    }
  }
  return pl.filter((_, i) => keep[i]);
}

// ---------------------------------------------------------------- tekstutkast og flettefelt
const DRAFTS_KEY = 'urtica-openplot:drafts:v1';
const VARIABLES = ['{dato}', '{år}', '{mottaker}', '{avsender}'];
function listDrafts() {
  try {
    return JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]');
  } catch {
    return [];
  }
}
/** Verktøylinje under et tekstfelt: flettefelt, større felt og utkast som huskes. */
function draftTools(input, onChange) {
  const bar = document.createElement('div');
  bar.className = 'draft-tools';
  for (const v of VARIABLES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.append(Object.assign(document.createElement('span'), { className: 'no-i18n', textContent: v }));
    b.title = 'Sett inn flettefeltet';
    b.addEventListener('click', () => {
      const s = input.selectionStart ?? input.value.length;
      const e2 = input.selectionEnd ?? s;
      input.value = input.value.slice(0, s) + v + input.value.slice(e2);
      input.focus();
      input.selectionStart = input.selectionEnd = s + v.length;
      onChange(input.value);
    });
    bar.append(b);
  }
  if (input.tagName === 'TEXTAREA') {
    const big = document.createElement('button');
    big.type = 'button';
    big.className = 'chip';
    big.textContent = '⤢ Større felt';
    big.addEventListener('click', () => {
      const on = !input.classList.toggle('big');
      input.rows = on ? 4 : 16;
    });
    bar.append(big);
  }
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'chip';
  save.textContent = '💾 Lagre utkast';
  const sel = document.createElement('select');
  sel.className = 'draft-select';
  const fill = () => {
    sel.textContent = '';
    const o0 = document.createElement('option');
    o0.value = '';
    o0.textContent = 'Utkast …';
    sel.append(o0);
    listDrafts().forEach((d, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.className = 'no-i18n';
      o.textContent = d.title;
      sel.append(o);
    });
    sel.hidden = sel.options.length < 2;
  };
  save.addEventListener('click', () => {
    const txt = input.value;
    if (!txt.trim()) return;
    const title = `${txt.split(/\r?\n/).find((l) => l.trim())?.trim().slice(0, 32) || '…'} · ${new Date().toLocaleDateString()}`;
    const list = listDrafts().filter((d) => d.text !== txt);
    list.unshift({ title, text: txt });
    try {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(list.slice(0, 30)));
    } catch {}
    fill();
    save.textContent = '✓ Lagret';
    setTimeout(() => (save.textContent = tr('💾 Lagre utkast')), 1500);
  });
  sel.addEventListener('change', () => {
    const d = listDrafts()[+sel.value];
    if (d) {
      input.value = d.text;
      onChange(d.text);
    }
    sel.value = '';
  });
  fill();
  bar.append(save, sel);
  return bar;
}

function formatParam(def, value) {
  if (def.type === 'checkbox') return tr(value ? 'Ja' : 'Nei');
  if (hasLevels(def) && !def.options.includes(String(value))) return `${tr('Nivå')} ${numText(Number(value))}`;
  if (def.type === 'select') return tr(String(def.labels?.[value] ?? value));
  if (def.type === 'number') return numText(value);
  if (typeof value === 'number') return formatShown(def, value);
  return String(value ?? '');
}

function paramRows(defs, values) {
  const ctx = { layerCount: state.globals.layerCount, ...values };
  return defs.filter((d) => d.key && !d.previewOnly && !d.noPrint && isRelevant(d, ctx)).map((d) => [tr(d.label), formatParam(d, values[d.key])]);
}

/** Dekningen i logoen fra toppen av siden, til forsiden på PDF-en. Uten logo lages PDF-en likevel. */
let pdfLogo = null;
async function logoForPdf() {
  if (pdfLogo) return pdfLogo;
  try {
    const img = document.querySelector('.brand-logo');
    await img.decode();
    const { naturalWidth: width, naturalHeight: height } = img;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const alpha = ctx.getImageData(0, 0, width, height).data.filter((_, i) => i % 4 === 3);
    let bytes = new Uint8Array(alpha);
    const deflated = typeof CompressionStream === 'function';
    if (deflated) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    pdfLogo = { alpha: bytes, width, height, deflated };
  } catch (err) {
    console.warn(err);
  }
  return pdfLogo;
}

async function downloadPDF() {
  if (!result) return;
  const gen = currentGenerator();
  const g = state.globals;
  const t = result.stats.total;
  const sections = [];
  // Kort innstillingskode som kan limes inn igjen under «Lagrede oppsett», så designet kan gjentas
  let code = '';
  try { code = await currentCode(); } catch (err) { console.warn(err); }
  if (code) sections.push({ title: 'Innstillingskode', text: 'Kopier koden og lim den inn under «Lagrede oppsett» > «Bruk koden» for å lage samme design igjen. Mellomrom og linjeskift i koden gjør ingenting.', lines: chunkCode(code, 64) });
  const trRows = (rows) => rows.map(([a, b]) => [tr(a), tr(b)]);
  const num = (n) => n.toLocaleString(LANG_LOCALES[getLang()]);
  sections.push({
    title: 'Plott',
    rows: trRows([
      ['Generator', gen.meta.name],
      ['Seed', String(g.seed)],
      ['Papir', `${g.paperFormat === 'custom' ? 'Eget format' : g.paperFormat} ${g.orientation === 'landscape' ? 'liggende' : 'stående'} (${result.paper.widthMm} × ${result.paper.heightMm} mm)`],
      ['Tegneområde', `${result.paper.boundsMm.w.toFixed(1)} × ${result.paper.boundsMm.h.toFixed(1)} mm`],
      ['Linjer / penneløft', `${num(t.polylines)} / ${num(t.penLifts)}`],
      ['Tegnelengde', `${(t.drawMm / 1000).toFixed(1)} m (luft ${(t.travelMm / 1000).toFixed(1)} m)`],
      ['Estimert plottetid', `${formatDuration(t.seconds)} ved ${g.plotSpeedMmPerSec} mm/s`],
      ...result.layers.map((l) => [`Lag ${l.layerIndex + 1}`, `${l.name || 'Lag ' + (l.layerIndex + 1)} · ${l.polylines.length} linjer`]),
      ['SVG-fil', filename('svg')],
    ]),
  });
  let image = null;
  if (stackUsesImage() && currentImage) {
    const d = describeImage(currentImage);
    image = { jpeg: dataUrlToBytes(currentImage.thumbnail), width: currentImage.width, height: currentImage.height };
    sections.push({
      title: 'Originalbilde',
      image: true,
      text: d.summary,
      rows: trRows([
        ['Fil', currentImage.name === 'demo' ? 'Demobilde' : currentImage.name],
        ['Gj.snitt lysstyrke', `${Math.round(d.meanBrightness * 100)} %`],
        ['Kontrast (std.avvik)', d.contrast.toFixed(2)],
        ['Mørke partier', `${Math.round(d.darkShare * 100)} % av bildet`],
        ['Lyse partier', `${Math.round(d.lightShare * 100)} % av bildet`],
      ]),
    });
    sections.push({ title: 'Bilde & forbehandling', rows: paramRows(IMAGE_SECTION.params, g) });
  }
  if (state.stack.length > 1) {
    syncActiveLayer();
    state.stack.forEach((e, i) => {
      const sg = getGenerator(e.generatorId);
      const off = e.enabled === false ? ' (skjult)' : '';
      sections.push({ title: `Stabel-lag ${i + 1}${off}: ${sg.meta.name}`, rows: paramRows(sg.meta.params, { ...defaultParams(sg), ...e.params }) });
      sections.push(...layerFillSections(i));
    });
  } else {
    sections.push({ title: `Parametere: ${gen.meta.name}`, rows: paramRows(gen.meta.params, currentParams()) });
    sections.push(...layerFillSections(0));
  }
  const paintKey = paintKeyItems();
  if (paintKey.length) sections.push({ title: 'Fargenøkkel og blandingsråd', rows: paintKey.map((it) => [`${it.n}   ${it.hex}`, translateMix(it.mix)]) });
  for (const sec of GLOBAL_SECTIONS) sections.push({ title: sec.title, rows: paramRows(sec.params, g) });

  // Hele PDF-en skrives på språket som er valgt i generatoren
  for (const sec of sections) {
    sec.title = tr(sec.title);
    if (sec.text) sec.text = tr(sec.text);
  }
  const bytes = exportPDF({
    layers: exportLayers(),
    paper: result.paper,
    penWidthMm: g.penWidthMm,
    title: titleNow(),
    subtitle: `${tr('Laget med UrticaOpenPlot.')} ${tr('Side 2 er vektortegningen.')} ${new Date().toLocaleString(LANG_LOCALES[getLang()])}`,
    sections,
    image,
    coverLabel: tr('PDF med innstillinger'),
    logo: await logoForPdf(),
    tr,
  });
  save(filename('pdf'), new Blob([bytes], { type: 'application/pdf' }), 'application/pdf');
}

// ---------------------------------------------------------------- lagrede oppsett
// Tilbakemelding: e-post med algoritmens navn og brukerens egen overskrift (adressen står i feedback.config.js)
function bindFeedback() {
  const st = (msg) => { const el = document.getElementById('fb-status'); if (el) el.textContent = msg; };
  document.getElementById('btn-fb-shot')?.addEventListener('click', () => {
    downloadPNG();
    st('Bildet er lastet ned. Legg det ved e-posten.');
  });
  document.getElementById('btn-fb-mail')?.addEventListener('click', async () => {
    const gen = currentGenerator();
    const own = document.getElementById('fb-title').value.trim();
    const subject = `${gen.meta.name}${own ? ' – ' + own : ''}`;
    let code = '';
    try { code = await currentCode(); } catch { /* uten kode */ }
    const body = [document.getElementById('fb-text').value.trim(), '', '---', `Algoritme: ${gen.meta.name}`, `Seed: ${state.globals.seed}`, code ? `Innstillingskode: ${code}` : '', `Nettleser: ${navigator.userAgent}`].filter((x) => x !== '').join('\n');
    location.href = `mailto:${FEEDBACK_EMAIL || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    st('E-postprogrammet åpnes. Husk å legge ved bildet.');
  });
}

function bindShareControls() {
  const input = document.getElementById('code-input');
  const status = (msg) => presetStatus(msg);
  document.getElementById('btn-code-apply')?.addEventListener('click', async () => {
    if (!input.value.trim()) return status('Lim inn en kode først.');
    try {
      status((await applyCode(input.value)) ? 'Koden er brukt.' : '');
    } catch (err) {
      status(`Koden virket ikke: ${err.message}`);
    }
  });
  const copy = async (text, okMsg) => {
    try {
      await navigator.clipboard.writeText(text);
      status(okMsg);
    } catch {
      input.value = text;
      input.select();
      status('Kunne ikke kopiere automatisk. Teksten står i feltet: kopier den selv.');
    }
  };
  document.getElementById('btn-code-copy')?.addEventListener('click', async () => copy(await currentCode(), 'Innstillingskoden er kopiert.'));
  // Deling går alltid gjennom vinduet, så det synes hva som følger med
  for (const id of ['btn-share-link', 'btn-share-qr', 'btn-share']) document.getElementById(id).addEventListener('click', openShare);
  bindShareDialog();
}

// ---------------------------------------------------------------- del tegningen
const PRIVATE_LABELS = { place: 'Sted og koordinater', date: 'Dato og klokkeslett', text: 'Navn og tekst du har skrevet' };
/** Lenken lages når vinduet åpnes. Safari åpner bare delemenyen når den er klar med en gang man trykker. */
const share = { drop: [], link: '', job: 0, from: null };

/** Det i tegningen som ikke ligger i innstillingene, og derfor ikke kan bli med i en lenke. */
function notInLink(left) {
  const out = [];
  if (stackUsesImage() && currentImage && currentImage.name !== 'demo' && !WOOD_TESTS.some((t) => t.name === currentImage.name)) out.push('Bildet. Send det ved siden av. Uten det vises et eksempelbilde.');
  if (stackUsesMap() && (mapFile || (liveMap && state.globals.mapPreset === 'custom'))) out.push('Kartdata du har hentet eller lastet opp. De må hentes på nytt.');
  if (stackUsesAudio() && currentAudio && currentAudio.name !== 'demo') out.push('Lyden. Send den ved siden av.');
  if (stackUsesModel() && currentModel) out.push('3D-modellen. Send den ved siden av.');
  if (stackUsesVector() && currentVector) out.push('Tegningen du har lastet opp. Send den ved siden av.');
  if (stackUsesDesign() && calendarDesign) out.push(designHome() === 'wallpaper' ? 'Filen med motivet. Send den ved siden av.' : 'Designet i kalenderen. Send det ved siden av.');
  if (currentFontData() && [currentParams(), ...enabledStack().map((e) => e.params)].some((p) => ['uploaded', 'hand'].includes(p.fontStyle))) out.push('Din egen skrift. En innebygd skrift brukes i stedet.');
  if (left.length) out.push('Egne former, viskede streker eller tekster som er for store for en lenke. De blir med i filen.');
  return out;
}

const shareStatus = (msg) => { document.getElementById('share-status').textContent = msg; };

/** Lager lenken på nytt og viser hva som følger med. */
async function refreshShare() {
  const job = ++share.job;
  share.link = '';
  const buttons = ['btn-share-send', 'btn-share-copy', 'btn-share-qr-save'].map((id) => document.getElementById(id));
  for (const b of buttons) b.disabled = true;
  document.getElementById('qr-preview').hidden = true;
  document.getElementById('share-link').hidden = true;
  shareStatus('');

  const source = sharedPreset();
  // Listen viser alt som finnes, også det som er krysset bort
  const { found } = prepareShare(source, getGenerator);
  const left = [];
  compactPreset(prepareShare(source, getGenerator, share.drop).preset, genDefaults, defaultGlobals(), left);
  const missing = notInLink(left);
  document.getElementById('share-missing').hidden = !missing.length;
  document.getElementById('btn-share-file').hidden = !left.length;
  document.getElementById('share-missing-list').replaceChildren(...missing.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  document.getElementById('share-private').hidden = !found.length;
  const list = document.getElementById('share-private-list');
  const focused = list.contains(document.activeElement) ? document.activeElement.dataset.kind : null;
  list.replaceChildren(...Object.keys(PRIVATE_LABELS).filter((k) => found.some((f) => f.kind === k)).map((kind) => {
    const row = document.createElement('label');
    row.className = 'share-kind';
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !share.drop.includes(kind) });
    box.dataset.kind = kind;
    box.addEventListener('change', () => {
      share.drop = box.checked ? share.drop.filter((k) => k !== kind) : [...share.drop, kind];
      refreshShare();
    });
    const text = document.createElement('span');
    const values = document.createElement('small');
    values.className = 'muted no-i18n';
    values.textContent = found.filter((f) => f.kind === kind).map((f) => `${tr(f.label)}: ${shortText(tr(f.value))}`).join('\n');
    text.append(Object.assign(document.createElement('span'), { textContent: PRIVATE_LABELS[kind] }), values);
    row.append(box, text);
    return row;
  }));
  if (focused) list.querySelector(`[data-kind="${focused}"]`)?.focus();

  try {
    const link = await currentShareLink(share.drop);
    if (job !== share.job) return;
    share.link = link;
    for (const b of buttons) b.disabled = false;
  } catch (err) {
    console.warn(err);
    if (job === share.job) shareStatus('Lenken kunne ikke lages. Bruk «Eksporter som fil» under «Lagrede oppsett».');
  }
}
const shortText = (t) => (t.length > 80 ? `${t.slice(0, 80)}…` : t).replace(/\s+/g, ' ');

function openShare(e) {
  share.drop = [];
  share.from = e?.currentTarget || null;
  // På mobil og nettbrett åpnes enhetens egen delemeny. På PC er det enklere å lime inn lenken
  const menu = !!navigator.share && matchMedia('(pointer: coarse)').matches;
  document.getElementById('btn-share-send').hidden = !menu;
  document.getElementById('btn-share-copy').classList.toggle('primary', !menu);
  document.getElementById('share-modal').hidden = false;
  document.getElementById('btn-share-close').focus();
  refreshShare();
}

function closeShare() {
  document.getElementById('share-modal').hidden = true;
  share.job++;
  share.from?.focus();
}

function bindShareDialog() {
  const modal = document.getElementById('share-modal');
  document.getElementById('btn-share-close').addEventListener('click', closeShare);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeShare(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeShare(); });
  document.getElementById('btn-share-file').addEventListener('click', () => document.getElementById('btn-preset-export').click());
  document.getElementById('btn-share-send').addEventListener('click', async () => {
    try {
      await navigator.share({ title: 'UrticaOpenPlot', url: share.link });
      shareStatus('Lenken er delt.');
    } catch (err) {
      if (err?.name !== 'AbortError') shareStatus('Delemenyen kunne ikke åpnes. Bruk «Kopier lenken».');
    }
  });
  document.getElementById('btn-share-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(share.link);
      shareStatus('Lenken er kopiert. Lim den inn der du vil dele den.');
    } catch {
      const field = document.getElementById('share-link');
      field.value = share.link;
      field.hidden = false;
      field.select();
      shareStatus('Lenken kunne ikke kopieres automatisk. Den står i feltet under: kopier den selv.');
    }
  });
  document.getElementById('btn-share-qr-save').addEventListener('click', async () => {
    const c = qrCanvas(share.link);
    if (!c) return shareStatus('Innstillingene er for mange til én QR-kode. Bruk lenken i stedet.');
    const img = document.getElementById('qr-preview');
    img.src = c.toDataURL('image/png');
    img.hidden = false;
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    save(filename('png').replace(/\.png$/, '_qr.png'), blob, 'image/png');
    shareStatus('QR-koden er lastet ned. Den åpner den samme tegningen.');
  });
}

// ---------------------------------------------------------------- tegninger som er flyttet til UrticaOpenDrawing (core/moved.js)
let movedTurn = 0;
/** Beskjed øverst på tegneflaten med lenke til tegningen der den ligger nå. Den blir stående til den lukkes. */
async function showMoved(moved, text) {
  const turn = ++movedTurn;
  const box = document.getElementById('moved-note');
  const link = await drawingLink(moved, defaultGlobals()).catch(() => DRAWING_URL);
  if (turn !== movedTurn) return;
  box.querySelector('span').textContent = text;
  box.querySelector('a').href = link;
  box.hidden = false;
}
/** Det i et oppsett som kan åpnes her, eller null når hele tegningen er flyttet. Er noe flyttet, vises lenken dit. */
function keepHere(preset) {
  if (!preset) return null;
  const { moved, rest } = splitMoved(movedDesign(preset));
  if (moved) showMoved(moved, rest ? 'En del av tegningen er sporet fra en gammel bok, og ligger nå i UrticaOpenDrawing. Resten er åpnet her.' : 'Denne tegningen er sporet fra en gammel bok, og ligger nå i UrticaOpenDrawing.');
  return rest;
}
function bindMovedNote() {
  document.getElementById('moved-note').querySelector('button').addEventListener('click', () => {
    movedTurn++;
    document.getElementById('moved-note').hidden = true;
  });
  if (state.moved) showMoved(state.moved, 'Tegningen fra sist er sporet fra en gammel bok, og ligger nå i UrticaOpenDrawing.');
  delete state.moved;
}

/** Lenke med #k=…: bruk innstillingene i lenken når siden åpnes. */
async function applyCodeFromLink() {
  const m = /[#&]k=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return;
  try {
    if (!(await applyCode(m[1], { fromLink: true }))) return;
    presetStatus('Innstillingene fra lenken er brukt.');
  } catch (err) {
    console.warn(err);
    flashStage('Lenken kunne ikke åpnes. Den er kanskje ikke kopiert i sin helhet.');
  }
  window.history.replaceState?.(null, '', location.href.split('#')[0]);
}

function presetStatus(msg) {
  document.getElementById('preset-status').textContent = msg;
}

function refreshPresetList(selected = '') {
  const sel = document.getElementById('preset-select');
  sel.innerHTML = '<option value="">Velg oppsett …</option>';
  for (const name of listPresets()) {
    const o = document.createElement('option');
    o.value = name;
    o.textContent = name;
    o.className = 'no-i18n';
    sel.append(o);
  }
  sel.value = selected;
  renderPresetGallery();
  refreshSavedDesigns();
}

/** Galleri: små forhåndsbilder av de lagrede oppsettene. Trykk for å bruke. */
function renderPresetGallery() {
  const box = document.getElementById('preset-gallery');
  if (!box) return;
  box.innerHTML = '';
  const names = listPresets();
  box.hidden = !names.length;
  for (const name of names) {
    const p = getPreset(name);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gallery-item';
    if (p?.thumb) {
      const img = document.createElement('img');
      img.src = p.thumb;
      img.alt = name;
      b.append(img);
    } else {
      const ph = document.createElement('span');
      ph.className = 'gallery-empty';
      ph.textContent = splitMoved(p).rest ? getGenerator(p?.generatorId).meta.name : 'UrticaOpenDrawing';
      b.append(ph);
    }
    const cap = document.createElement('span');
    cap.className = 'gallery-name no-i18n';
    cap.textContent = name;
    b.append(cap);
    b.addEventListener('click', () => {
      const here = keepHere(p);
      if (!here) return;
      document.getElementById('preset-select').value = name;
      useTemplate('preset', () => applyPreset(here));
      presetStatus(`Bruker «${name}».`);
    });
    box.append(b);
  }
}

/** Tegner lagene på et lerret: px per mm, ekte pennetykkelse, valgfri bakgrunn (null = gjennomsiktig). */
function renderLayersCanvas(layers, paper, pxPerMm, background, penWidthMm) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(paper.widthMm * pxPerMm));
  c.height = Math.max(1, Math.round(paper.heightMm * pxPerMm));
  const ctx = c.getContext('2d');
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.scale(pxPerMm, pxPerMm);
  paintLayers(ctx, layers, pxPerMm, penWidthMm);
  return c;
}
/** Tegner lagene i mm på en flate som allerede er skalert. */
function paintLayers(ctx, layers, pxPerMm, penWidthMm) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const l of layers) {
    ctx.lineWidth = Math.max(widthOf(l, penWidthMm), 0.6 / pxPerMm);
    ctx.strokeStyle = l.color || '#111111';
    ctx.beginPath();
    for (const pl of l.polylines) {
      if (pl.length < 2) continue;
      ctx.moveTo(pl[0][0], pl[0][1]);
      for (let i = 1; i < pl.length; i++) ctx.lineTo(pl[i][0], pl[i][1]);
    }
    ctx.stroke();
  }
}

/** Lite forhåndsbilde (JPEG data-URL) av tegningen, til galleriet. */
function thumbnailDataUrl(maxPx = 140) {
  if (!result?.paper) return null;
  const paper = result.paper;
  const k = maxPx / Math.max(paper.widthMm, paper.heightMm);
  try {
    const layers = result.layers.filter((l) => !l.screenOnly).map((l) => ({ ...l, color: layerColor(l.layerIndex) }));
    return renderLayersCanvas(layers, paper, k, paperHex(), Math.max(0.3, Number(state.globals.penWidthMm) || 0.4)).toDataURL('image/jpeg', 0.75);
  } catch {
    return null;
  }
}

const genDefaults = (id) => (getGenerator(id).meta.id === id ? defaultParams(getGenerator(id)) : {});

/** Oppsettet slik det deles, før det private er tatt bort. */
function sharedPreset() {
  const preset = currentPreset();
  // Hvor langt avspillingen er kommet, hører ikke til designet (og ga ny QR-kode for hvert steg)
  preset.globals = { ...preset.globals, playbackProgress: defaultGlobals().playbackProgress };
  return preset;
}

/** Innstillingskoden for det som vises nå (bare det som er endret fra standard). drop: se core/shareInfo.js. */
async function currentCode(drop = []) {
  return encodeCode(compactPreset(prepareShare(sharedPreset(), getGenerator, drop).preset, genDefaults, defaultGlobals()));
}

/** Lenke som åpner generatoren med de samme innstillingene. */
async function currentShareLink(drop = []) {
  // Lenken skal virke for andre: den offentlige adressen, med mindre siden allerede åpnes derfra
  const here = location.href.split('#')[0];
  const base = PUBLIC_URL && !here.startsWith(PUBLIC_URL) && !/^https?:\/\/(localhost|127\.)/.test(here) ? PUBLIC_URL : here;
  return `${base}#k=${(await currentCode(drop)).slice(5)}`;
}

/** Bruker en innstillingskode (fra PDF, lenke eller QR-kode). false når hele tegningen er flyttet til UrticaOpenDrawing. */
async function applyCode(text, { fromLink = false } = {}) {
  const c = await decodeCode(text);
  const read = expandPreset(c, genDefaults, defaultGlobals());
  // En gammel lenke til en tegning som er flyttet, går rett dit. Uten nett vises en beskjed i stedet
  if (fromLink && !splitMoved(movedDesign(read)).rest && location.protocol !== 'file:' && navigator.onLine) {
    location.replace(`${DRAWING_URL}#k=${text}`);
    return false;
  }
  const here = keepHere(read);
  if (!here) return false;
  const preset = cleanSetup(here, getGenerator);
  const keep = document.getElementById('preset-keep-seed');
  const was = keep?.checked;
  if (keep) keep.checked = false;
  applyPreset(preset);
  if (keep) keep.checked = was;
  return true;
}

/** QR-kode som PNG (med hvit kant rundt), eller null hvis lenken er for lang. */
function qrCanvas(text, px = 8) {
  let qr;
  try {
    qr = qrcode(0, 'M');
    qr.addData(text, 'Byte');
    qr.make();
  } catch {
    return null;
  }
  const n = qr.getModuleCount();
  const pad = 4;
  const c = document.createElement('canvas');
  c.width = c.height = (n + pad * 2) * px;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) if (qr.isDark(r, q)) ctx.fillRect((q + pad) * px, (r + pad) * px, px, px);
  return c;
}

function currentPreset() {
  syncActiveLayer();
  return makePreset({ generatorId: state.generatorId, params: currentParams(), globals: state.globals, stack: state.stack });
}

// ---------------------------------------------------------------- angre / gjør om / nullstill alt
// Hver endring tas vare på (samlet når man drar i en glidebryter), så man kan gå tilbake når man
// har forvillet seg ut i en retning man ikke ville. «Nullstill» kan også angres.
const history = { past: [], future: [], last: null, timer: null, restoring: false };
// Det som ikke er innstillinger, men som også skal kunne angres. Nytt innhold brukeren kan bytte ut, legges til her.
const imageBytes = (img) => (img?.data?.byteLength || 0) + (img?.png?.byteLength || 0);
const keeper = createKeeper({
  image: {
    get: () => [currentImage, imageRemoved, photoFix, woodDemoAuto],
    put([img, removed, fix, auto]) {
      currentImage = img;
      imageRemoved = removed;
      photoFix = fix;
      woodDemoAuto = auto;
      suggestion = null;
      if (img) showImage(img);
      else showNoImage();
      if (img && (img.name !== 'demo' || fix)) {
        if (!auto) rememberImage(img);
      } else forgetLastImage();
    },
    size: ([img, , fix]) => imageBytes(img) + imageBytes(fix?.original) + imageBytes(fix),
  },
  eraser: { get: () => [eraser.last], put: ([stroke]) => eraser.mask && showEraserStroke(stroke), size: ([stroke]) => strokeBytes(stroke) },
  tone: { get: () => [tone.last], put: ([stroke]) => tone.mask && showToneStroke(stroke), size: ([stroke]) => strokeBytes(stroke) },
  audio: { get: () => [currentAudio], put: ([a]) => (a ? setAudio(a) : (currentAudio = null)), size: ([a]) => a?.samples?.byteLength || 0 },
  model: { get: () => [currentModel], put: ([m]) => { currentModel = m; showModelName(); }, size: ([m]) => m?.triangles?.byteLength || 0 },
  vector: { get: () => [currentVector], put: ([v]) => { currentVector = v; showVectorName(); } },
  design: { get: () => [calendarDesign], put: ([d]) => { calendarDesign = d; saveCalendarDesign(d); showDesignFile(); } },
  map: {
    get: () => [mapFile, liveMap],
    put([file, live]) {
      mapFile = file;
      liveMap = live;
      mapData = null;
      mapNotice = '';
      showMapFile();
    },
  },
  fonts: {
    get: () => [fontStore.active, ...fontStore.list],
    put([active, ...list]) {
      fontStore = { active, list };
      saveFontStore();
      fillFontSelect();
    },
  },
  hand: {
    get: () => [handText()],
    put([text]) {
      handFont = JSON.parse(text);
      handKept = text;
      storeHandFont();
      updateHandStatus();
    },
  },
  recent: {
    get: () => [recentGone],
    put([gone]) {
      saveRecentGens(swapGone(readRecentGens(), recentGone, gone));
      recentGone = gone;
    },
  },
  hidden: {
    get: () => [[...hiddenLayers].sort((a, b) => a - b).join()],
    put([list]) {
      hiddenLayers.clear();
      for (const i of list.split(',').filter(Boolean)) hiddenLayers.add(Number(i));
      updateLegend();
    },
  },
});
const strokeBytes = (stroke) => (stroke?.mask?.part.byteLength || 0) + (stroke?.cut?.byteLength || 0);
const HISTORY_BYTES = 160e6; // bilder og masker i historikken: eldste steg ryker først, så en iPad ikke går tom for minne

const snapState = () =>
  JSON.stringify({ kept: keeper.tokens(), locks: state.locks, autoCrop: state.autoCrop || '', keepOnSwitch: !!state.keepOnSwitch, generatorId: state.generatorId, paramsByGenerator: state.paramsByGenerator, globals: state.globals, stack: state.stack, activeLayer: state.activeLayer });

function pushPast(snap) {
  history.past.push(snap);
  history.future.length = 0;
  if (history.past.length > 80) history.past.shift();
  trimKept();
}
function trimKept() {
  const prune = () => keeper.prune([...history.past, ...history.future, history.last, compareState.a?.snap, compareState.b?.snap]);
  prune();
  while (history.past.length > 1 && keeper.held() > HISTORY_BYTES) {
    history.past.shift();
    prune();
  }
}

/**
 * Noe programmet hentet av seg selv (bildet fra sist, demolyden, kartdata til stedet som er valgt) er ikke et eget steg:
 * det legges inn i det siste steget. Er innstillingene også endret, blir alt sammen ett nytt steg.
 */
function settleHistory(...kinds) {
  if (!history.last) return;
  const now = snapState();
  if (settingsOf(now) !== settingsOf(history.last)) return;
  const [kept, cur] = [keptOf(history.last), keptOf(now)];
  for (const k of kinds) kept[k] = cur[k];
  history.last = withKept(history.last, kept);
}

function recordHistory() {
  if (history.restoring || fittingMargins) return; // «Pass inn i margene» regner flere runder, men er ett steg å angre
  clearTimeout(history.timer);
  history.timer = setTimeout(() => {
    const snap = snapState();
    if (snap === history.last) return;
    if (history.last) pushPast(history.last);
    history.last = snap;
    updateHistoryButtons();
  }, 450);
}

function restoreSnapshot(snap, { withKept: all = true } = {}) {
  const s = JSON.parse(snap);
  history.restoring = true;
  // Et kartoppslag som er på vei, hører til stedet som forlates
  liveMapTurn++;
  clearTimeout(autoMapTimer);
  autoMapSpot = '';
  state.locks = s.locks;
  state.autoCrop = s.autoCrop || undefined;
  state.keepOnSwitch = s.keepOnSwitch;
  showKeepOnSwitch();
  state.generatorId = s.generatorId;
  state.paramsByGenerator = s.paramsByGenerator;
  state.globals = s.globals;
  state.stack = s.stack;
  state.activeLayer = s.activeLayer;
  if (history.beforeReset?.snap === snap) {
    // Låser og egne endringer ligger utenfor historikken, men «Nullstill» tok dem også
    state.locks = history.beforeReset.locks;
    state.userSet = history.beforeReset.userSet;
  }
  if (all) {
    const kept = { ...s.kept };
    const [img, removed] = keeper.value(kept.image) || [];
    // Fra før noe bilde var hentet: bildet som er der nå, kan bli
    if (!img && !removed) for (const k of ['image', 'eraser', 'tone']) delete kept[k];
    keeper.put(kept);
  }
  history.last = snapState();
  refreshAllFromState();
  history.restoring = false;
  updateHistoryButtons();
}

function undoHistory() {
  clearTimeout(history.timer);
  const now = snapState();
  if (history.last !== now) {
    // En endring som ikke er tatt vare på ennå: ta den med, så «gjør om» kan hente den tilbake
    if (history.last) pushPast(history.last);
    history.last = now;
  }
  const prev = history.past.pop();
  if (!prev) return;
  history.future.push(now);
  restoreSnapshot(prev);
}

function redoHistory() {
  const next = history.future.pop();
  if (!next) return;
  history.past.push(snapState());
  restoreSnapshot(next);
}

// ---------------------------------------------------------------- sammenlign to varianter
// Første trykk lagrer varianten som A. Etter en endring viser neste trykk A og B side om side.
const compareState = { a: null, urls: [] };
function compareCapture() {
  const layers = exportLayers();
  const svg = exportSVG({ layers, paper: result.paper, penWidthMm: state.globals.penWidthMm, meta: null, background: PAPER_BACKGROUNDS[state.globals.paperBackground] || '#ffffff' });
  const t = result.stats?.total || {};
  return { snap: snapState(), svg, stats: `${t.polylines ?? 0} linjer · ${((t.drawMm ?? 0) / 1000).toFixed(1)} m · ${Math.max(1, Math.round((t.seconds ?? 0) / 60))} min` };
}
function updateCompareButton() {
  const b = document.getElementById('btn-compare');
  if (!b) return;
  b.classList.toggle('on', !!compareState.a);
  b.textContent = compareState.a ? '⇄ Sammenlign med A' : '⇄ Sammenlign';
}
function closeCompare() {
  document.getElementById('compare-modal').hidden = true;
  for (const u of compareState.urls) URL.revokeObjectURL(u);
  compareState.urls = [];
}
function openCompare(b) {
  const show = (img, statsEl, v) => {
    const url = URL.createObjectURL(new Blob([v.svg], { type: 'image/svg+xml' }));
    compareState.urls.push(url);
    document.getElementById(img).src = url;
    document.getElementById(statsEl).textContent = v.stats;
  };
  show('compare-img-a', 'compare-stats-a', compareState.a);
  show('compare-img-b', 'compare-stats-b', b);
  compareState.b = b;
  document.getElementById('compare-modal').hidden = false;
}
function setupCompare() {
  const btn = document.getElementById('btn-compare');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (!result) return;
    const now = compareCapture();
    if (!compareState.a || compareState.a.snap === now.snap) {
      compareState.a = now;
      updateCompareButton();
      btn.title = 'Variant A er lagret. Endre noe, og trykk igjen for å se A og B side om side.';
      return;
    }
    openCompare(now);
  });
  document.getElementById('btn-compare-close').addEventListener('click', closeCompare);
  document.getElementById('compare-modal').addEventListener('click', (e) => {
    if (e.target.id === 'compare-modal') closeCompare();
  });
  document.getElementById('btn-compare-keep-b').addEventListener('click', closeCompare);
  document.getElementById('btn-compare-use-a').addEventListener('click', () => {
    const a = compareState.a;
    closeCompare();
    // Kan angres: varianten som var (B) legges i angre-historikken
    clearTimeout(history.timer);
    pushPast(snapState());
    restoreSnapshot(a.snap);
  });
  document.getElementById('btn-compare-new-a').addEventListener('click', () => {
    compareState.a = compareState.b;
    closeCompare();
    updateCompareButton();
  });
  document.getElementById('btn-compare-forget').addEventListener('click', () => {
    compareState.a = null;
    closeCompare();
    updateCompareButton();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.getElementById('compare-modal').hidden) closeCompare();
  });
}

function updateHistoryButtons() {
  const u = document.getElementById('btn-undo');
  const r = document.getElementById('btn-redo');
  if (u) u.disabled = !history.past.length && history.last === snapState();
  if (r) r.disabled = !history.future.length;
}

/** Alle felles felt viser det som gjelder nå, også kopiene under «Favoritter», og bare de som har noe å si, er synlige. */
function showGlobals() {
  for (const ctrls of [globalControls, favControls]) for (const [key, ctrl] of ctrls) ctrl._set?.(state.globals[key]);
  refreshMapLock();
  renderFillLayers();
  refreshGlobalRelevance();
  forgetLineErase();
  showBrushSizes();
}

/** Bygger hele panelet på nytt fra tilstanden (etter angre, nullstill eller innlasting). */
function refreshAllFromState() {
  document.getElementById('generator-select').value = state.generatorId;
  document.getElementById('seed-input').value = state.globals.seed;
  buildGeneratorPanel();
  renderStack();
  showGlobals();
  updateImagePanelVisibility();
  deriveResult();
  applyPenColors();
  scheduleRecompute();
  saveState();
}

/** «Nullstill» øverst: ett trykk, og «Angre» henter alt tilbake. Valgt tegning, bilde, papir og utstyr beholdes. */
function resetAll() {
  syncActiveLayer();
  if (history.last !== snapState()) recordNow();
  history.beforeReset = { snap: history.last, locks: state.locks, userSet: state.userSet };
  const id = state.generatorId;
  for (const g of GENERATORS) state.paramsByGenerator[g.meta.id] = startParams(g);
  state.globals = resetGlobals(state.globals, freshGlobals());
  Object.assign(state.globals, mapTextFor(currentGenerator().meta, state.globals));
  state.stack = [{ generatorId: id, params: { ...state.paramsByGenerator[id] }, enabled: true }];
  state.activeLayer = 0;
  state.locks = {};
  state.userSet = {};
  fillSub = null;
  refreshAllFromState();
  recordNow();
  updateHistoryButtons();
  flashStage('Alt er satt tilbake til start. Angre henter det tilbake.');
}

/** Merket over tegningen når en form klipper den, så den kan tas bort uten å lete i panelet. */
function updateShapeChip() {
  const btn = document.getElementById('btn-shape-off');
  const shape = activeShape(state.globals, state.stack, stackUsesMap());
  btn.hidden = !shape;
  if (shape) btn.querySelector('span').textContent = `Form: ${shape.label}`;
}

function removeActiveShape() {
  const shape = activeShape(state.globals, state.stack, stackUsesMap());
  if (!shape) return;
  if (shape.from === 'layer') {
    for (const e of state.stack) if (/^shape(out)?:/.test(e.shapeArea || '')) delete e.shapeArea;
    renderStack();
    updateImagePanelVisibility();
    scheduleRecompute();
  } else {
    const key = shape.from === 'map' ? 'maskShape' : 'shapeType';
    const value = shape.from === 'map' ? 'rectangle' : 'none';
    setGlobal(key, value);
    onGlobalChange(key, value);
  }
  saveState();
  flashStage('Formen er tatt bort. Angre henter den tilbake.');
}

function recordNow() {
  clearTimeout(history.timer);
  const snap = snapState();
  if (history.last && history.last !== snap) pushPast(history.last);
  history.last = snap;
  history.future.length = 0;
}

function bindHistoryControls() {
  document.getElementById('btn-undo').addEventListener('click', undoHistory);
  document.getElementById('btn-redo').addEventListener('click', redoHistory);
  document.getElementById('btn-reset-all').addEventListener('click', resetAll);
  document.getElementById('btn-shape-off').addEventListener('click', removeActiveShape);
  history.last = snapState();
  updateHistoryButtons();
  window.addEventListener('keydown', (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && el.type !== 'range' && el.type !== 'checkbox'))) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redoHistory();
      else undoHistory();
    }
  });
}

/** Oppsett laget før en algoritme fikk nye innstillinger, tolkes slik de var. */
const upgradeParams = (gen, params) => {
  const p = params && withOldFill(gen.meta.id, params);
  return withOldGaps(gen.meta.id, gen.upgradeParams && p ? gen.upgradeParams(p) : p);
};

function applyPreset(saved, opts = {}) {
  const preset = movedDesign(saved);
  const gen = getGenerator(preset.generatorId);
  if (gen.meta.id !== preset.generatorId) {
    presetStatus(`Ukjent generator: ${preset.generatorId}`);
    return;
  }
  const keepSeed = opts.keepSeed ?? document.getElementById('preset-keep-seed').checked;
  const seed = state.globals.seed;
  const designName = state.globals.designName;
  state.generatorId = gen.meta.id;
  const own = defaultParams(gen);
  fillSub = null;
  state.paramsByGenerator[gen.meta.id] = { ...own, ...safeColors(upgradeParams(gen, preset.params), own) };
  clearStageEdits(); // oppsettet har sine egne
  // Viskede partier i tegningen som var, hører ikke til oppsettet som hentes
  state.globals = { ...state.globals, eraseMarks: [], handFrames: undefined, ...FIX_OFF, ...splitScaleMode(oldTiles(oldStrokes(safeColors(preset.globals, defaultGlobals())), preset.generatorId)), ...turnSettingsOf(preset.globals) };
  const stack = (preset.stack || []).map(movedDesign).filter((e) => getGenerator(e.generatorId).meta.id === e.generatorId);
  if (stack.length > 1) {
    state.stack = stack.map((e) => ({ generatorId: e.generatorId, params: safeColors(upgradeParams(getGenerator(e.generatorId), e.params), defaultParams(getGenerator(e.generatorId))), enabled: e.enabled !== false, ...layerLook(e) }));
    state.activeLayer = 0;
    const g0 = getGenerator(state.stack[0].generatorId);
    state.generatorId = g0.meta.id;
    state.paramsByGenerator[g0.meta.id] = { ...defaultParams(g0), ...state.stack[0].params };
  } else {
    state.stack = [{ generatorId: gen.meta.id, params: { ...state.paramsByGenerator[gen.meta.id] }, enabled: true }];
    state.activeLayer = 0;
  }
  // Endringer av noder hører til tegningen i oppsettet, ikke til den som var
  state.globals.lineEdits = cleanLineEdits(preset.globals?.lineEdits);
  knownPlacesInState(state);
  // Oppsett fra da knuten hadde sitt eget fyll: fyllet flyttes til «Fyll og skravering»
  Object.assign(state.globals, moveKnotFill([
    ...state.stack.filter((e) => e.generatorId === 'celticKnot').map((e) => e.params),
    state.generatorId === 'celticKnot' ? state.paramsByGenerator.celticKnot : null,
  ], state.globals));
  if (keepSeed || !preset.globals?.seed) state.globals.seed = seed;
  // Designnavnet følger det du arbeider med, ikke oppsettet som hentes
  if (opts.keepName || !preset.globals?.designName) state.globals.designName = designName;
  const dn = document.getElementById('design-name');
  if (dn) dn.value = state.globals.designName || '';
  // Oppdater hele panelet
  document.getElementById('generator-select').value = state.generatorId;
  document.getElementById('seed-input').value = state.globals.seed;
  buildGeneratorPanel();
  renderStack();
  showGlobals();
  updateImagePanelVisibility();
  scheduleRecompute();
}

function bindPresetControls() {
  document.getElementById('btn-preset-back').addEventListener('click', leaveTemplate);
  refreshPresetList();
  bindShareControls();
  const sel = document.getElementById('preset-select');
  const nameInput = document.getElementById('preset-name');
  // Enter i navnefeltet lagrer oppsettet
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      document.getElementById('btn-preset-save').click();
    }
  });
  document.getElementById('btn-preset-save').addEventListener('click', () => {
    const name = nameInput.value.trim() || nameInput.placeholder.replace(/^Forslag: /, '').trim() || sel.value;
    if (!name) {
      presetStatus('Skriv inn et navn først.');
      nameInput.focus();
      return;
    }
    if (savePreset(name, { ...currentPreset(), thumb: thumbnailDataUrl(140) })) {
      refreshPresetList(name);
      nameInput.value = '';
      refreshPresetNameSuggestion();
      presetStatus(`Lagret «${name}».`);
    } else presetStatus('Kunne ikke lagre i nettleseren. Bruk «Eksporter som fil».');
  });
  document.getElementById('btn-preset-load').addEventListener('click', () => {
    if (!getPreset(sel.value)) return presetStatus('Velg et oppsett i listen.');
    const p = keepHere(getPreset(sel.value));
    if (!p) return presetStatus('');
    useTemplate('preset', () => applyPreset(p));
    presetStatus(`Bruker «${sel.value}».`);
  });
  sel.addEventListener('change', () => {
    if (sel.value) nameInput.placeholder = `Lagre over «${sel.value}», eller nytt navn`;
  });
  document.getElementById('btn-preset-delete').addEventListener('click', () => {
    if (!sel.value) return presetStatus('Velg et oppsett å slette.');
    const name = sel.value;
    deletePreset(name);
    refreshPresetList();
    presetStatus(`Slettet «${name}».`);
  });
  document.getElementById('btn-preset-export').addEventListener('click', () => {
    const name = sel.value || nameInput.value.trim() || `${state.generatorId}-oppsett`;
    const data = JSON.stringify({ ...currentPreset(), name }, null, 2);
    saveFile(documentFile('oppsett', sel.value || nameInput.value.trim() || moduleNamesFor(getLang()).get(state.generatorId)?.full || state.generatorId, 'json'), new Blob([data], { type: 'application/json' }), 'application/json');
  });
  document.getElementById('btn-preset-export-all').addEventListener('click', () => {
    if (!listPresets().length) return presetStatus('Ingen lagrede oppsett å eksportere.');
    saveFile('UrticaOpenPlot-oppsett.json', new Blob([allPresetsText()], { type: 'application/json' }), 'application/json');
  });
  const imp = document.getElementById('preset-import');
  imp.addEventListener('change', async () => {
    const file = imp.files[0];
    imp.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const all = parseAllPresets(text);
      if (all) {
        const taken = new Set(listPresets());
        let count = 0;
        let other = 0;
        for (const { name, preset, thumb } of all) {
          const { moved, rest } = splitMoved(movedDesign(preset));
          if (moved) other++;
          if (!rest) continue;
          const free = freeName(name, taken);
          if (!savePreset(free, { ...cleanSetup(rest, getGenerator), thumb })) break;
          taken.add(free);
          count++;
        }
        refreshPresetList();
        if (other) return presetStatus(`Importerte ${count} oppsett. ${other} av oppsettene i filen har tegninger som er sporet fra gamle bøker. De ligger nå i UrticaOpenDrawing.`);
        return presetStatus(count === all.length ? `Importerte ${count} oppsett.` : `Det ble fullt i nettleseren. Importerte ${count} av ${all.length} oppsett.`);
      }
      const read = parsePresetText(text);
      const here = keepHere(read);
      if (!here) return presetStatus('');
      const preset = cleanSetup(here, getGenerator);
      const name = String(read.name || file.name.replace(/\.[^.]+$/, '')).slice(0, 120);
      savePreset(name, preset);
      refreshPresetList(name);
      useTemplate('preset', () => applyPreset(preset));
      presetStatus(`Importerte og bruker «${name}».`);
    } catch (err) {
      presetStatus(`Kunne ikke importere: ${err.message}`);
    }
  });
}

// ---------------------------------------------------------------- profil for penn og papir
// Profilen samler papir og penn. Tegningen sjekkes mot profilen etter hver beregning, og
// forslagene vises med to knapper hver gang: «Bruk forslagene» eller «Bare råd».
const profileUi = { dismissed: '', timer: null, last: null };

function profileStatus(msg) {
  const el = document.getElementById('profile-status');
  if (el) el.textContent = msg;
}

function refreshProfileList(selected = '') {
  const sel = document.getElementById('profile-select');
  if (!sel) return;
  sel.innerHTML = '';
  const ph = document.createElement('option');
  ph.value = '';
  ph.textContent = 'Velg profil …';
  sel.append(ph);
  for (const p of listProfiles()) {
    const o = document.createElement('option');
    o.value = p.name;
    o.textContent = p.builtin ? `${p.name} (ferdig)` : p.name;
    if (!p.builtin) o.className = 'no-i18n';
    sel.append(o);
  }
  sel.value = selected;
}

function applyProfile(profile) {
  const defs = defaultGlobals();
  const before = state.globals.paperFormat;
  const autoBefore = state.globals.autoPaper;
  const values = profileValues(profile.values);
  for (const k of PROFILE_KEYS) {
    const v = k in values ? values[k] : defs[k];
    if (v !== undefined) setGlobal(k, v);
  }
  // Profiler fra før papiret kunne snu seg selv: bare liggende ark er et bevisst valg
  if (!('autoPaper' in profile.values)) setGlobal('autoPaper', profile.values.orientation === 'landscape' ? false : autoBefore);
  state.globals.penWidths = Array.isArray(profile.values.penWidths) ? profile.values.penWidths.slice() : [];
  if (state.globals.paperFormat !== before) {
    // Standardmarg for det nye formatet
    const m = defaultMargin(state.globals.paperFormat);
    for (const k of MARGIN_KEYS) setGlobal(k, m);
  }
  updateLegend();
  profileUi.dismissed = '';
  recordNow();
  saveState();
  scheduleRecompute();
}

function buildProfileSection() {
  const det = buildPanelPart('Profil for penn og papir');
  det.id = 'profile-section';
  const intro = document.createElement('p');
  intro.className = 'muted';
  intro.textContent = 'En profil husker papir (format, type, farge) og penn (type og tykkelse). Tegningen sjekkes mot profilen, og du velger hver gang om forslagene bare er råd eller skal brukes.';
  det.append(explainBox(intro));
  const row1 = document.createElement('div');
  row1.className = 'preset-row';
  const sel = document.createElement('select');
  sel.id = 'profile-select';
  sel.setAttribute('aria-label', 'Profil for penn og papir');
  const use = document.createElement('button');
  use.type = 'button';
  use.textContent = 'Bruk';
  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Slett';
  del.title = 'Slett valgt profil';
  row1.append(sel, use, del);
  const row2 = document.createElement('div');
  row2.className = 'preset-row two';
  const name = document.createElement('input');
  name.type = 'text';
  name.id = 'profile-name';
  name.placeholder = 'Navn på profil';
  name.setAttribute('aria-label', 'Navn på profil');
  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.textContent = 'Lagre';
  saveBtn.title = 'Lagre papir og penn slik de er innstilt nå';
  row2.append(name, saveBtn);
  const row3 = document.createElement('div');
  row3.className = 'preset-row files';
  const down = document.createElement('button');
  down.type = 'button';
  down.className = 'link';
  down.textContent = 'Last ned profil';
  const upLabel = document.createElement('label');
  upLabel.className = 'link';
  upLabel.textContent = 'Last opp profil (.json)';
  const up = document.createElement('input');
  up.type = 'file';
  up.accept = '.json,application/json';
  up.hidden = true;
  upLabel.append(up);
  row3.append(down, upLabel);
  const status = document.createElement('p');
  status.id = 'profile-status';
  status.className = 'muted status';
  const auto = document.createElement('label');
  auto.className = 'field checkbox';
  const autoBox = document.createElement('input');
  autoBox.type = 'checkbox';
  autoBox.id = 'profile-auto';
  autoBox.checked = state.globals.profileCheck !== false;
  const autoText = document.createElement('span');
  autoText.textContent = 'Sjekk tegningen mot penn og papir etter hver endring';
  auto.append(autoBox, autoText);
  const check = document.createElement('div');
  check.id = 'profile-check';
  check.className = 'profile-check';
  det.append(row1, row2, row3, status, auto, check);

  use.addEventListener('click', () => {
    const p = sel.value && getProfile(sel.value);
    if (!p) return profileStatus('Velg en profil i listen.');
    applyProfile(p);
    profileStatus(`Bruker «${p.name}».`);
  });
  del.addEventListener('click', () => {
    const p = sel.value && getProfile(sel.value);
    if (!p) return profileStatus('Velg en profil å slette.');
    if (p.builtin) return profileStatus('Ferdige profiler kan ikke slettes.');
    deleteProfile(p.name);
    refreshProfileList();
    profileStatus(`Slettet «${p.name}».`);
  });
  saveBtn.addEventListener('click', () => {
    const n = name.value.trim() || (sel.value && !getProfile(sel.value)?.builtin ? sel.value : '');
    if (!n) {
      profileStatus('Skriv inn et navn først.');
      name.focus();
      return;
    }
    if (saveProfile(makeProfile(n, state.globals))) {
      refreshProfileList(n);
      name.value = '';
      profileStatus(`Lagret «${n}».`);
    } else profileStatus('Kunne ikke lagre i nettleseren. Bruk «Last ned profil».');
  });
  down.addEventListener('click', () => {
    const chosen = sel.value && getProfile(sel.value);
    const p = chosen || makeProfile(name.value.trim() || tr('Min profil'), state.globals);
    const data = JSON.stringify({ type: 'penplotter-profile', version: 1, name: p.name, values: p.values }, null, 2);
    saveFile(documentFile('profil', p.name, 'json'), new Blob([data], { type: 'application/json' }), 'application/json');
  });
  up.addEventListener('change', async () => {
    const file = up.files[0];
    up.value = '';
    if (!file) return;
    try {
      const p = parseProfileText(await file.text());
      saveProfile(p);
      refreshProfileList(p.name);
      applyProfile(p);
      profileStatus(`Lastet opp og bruker «${p.name}».`);
    } catch (err) {
      profileStatus(`Kunne ikke laste opp: ${err.message}`);
    }
  });
  autoBox.addEventListener('change', () => {
    state.globals.profileCheck = autoBox.checked;
    saveState();
    if (autoBox.checked) runProfileCheck();
    else renderProfileCheck(null);
  });
  det.addEventListener('toggle', () => {
    if (det.open) runProfileCheck();
  });
  queueMicrotask(() => refreshProfileList());
  return det;
}

function scheduleProfileCheck() {
  clearTimeout(profileUi.timer);
  if (state.globals.profileCheck === false) return;
  profileUi.timer = setTimeout(runProfileCheck, 60);
}

/** Målingen av tegningen, felles for profilsjekken og kontrollen før nedlasting. */
const analysis = { of: null, key: '', value: null };
function drawingAnalysis() {
  const key = `${state.globals.penWidthMm}|${JSON.stringify(state.globals.penWidths || '')}`;
  if (analysis.of !== result || analysis.key !== key) Object.assign(analysis, { of: result, key, value: analyzeDrawing(singleLines(result.layers), result.paper, state.globals.penWidthMm) });
  return analysis.value;
}

function runProfileCheck() {
  if (!result || state.globals.profileCheck === false) return renderProfileCheck(null);
  const gen = currentGenerator();
  const a = drawingAnalysis();
  const ev = evaluateProfile(a, state.globals, gen, currentParams(), result.stats?.total?.seconds || 0);
  renderProfileCheck(ev);
}

function renderProfileCheck(ev) {
  const box = document.getElementById('profile-check');
  if (!box) return;
  box.innerHTML = '';
  profileUi.last = ev;
  if (!ev) return;
  const badge = document.createElement('p');
  badge.className = `profile-badge ${ev.level}`;
  badge.textContent = ev.level === 'good' ? '✓ Passer godt' : ev.level === 'ok' ? '◐ OK' : '⚠ Advarsel';
  box.append(badge);
  const ul = document.createElement('ul');
  ul.className = 'profile-items';
  for (const it of ev.items) {
    const li = document.createElement('li');
    li.className = it.level;
    li.textContent = it.text;
    ul.append(li);
  }
  box.append(ul);
  if (!ev.suggestions.length) return;
  const sig = JSON.stringify(ev.suggestions);
  const head = document.createElement('p');
  head.className = 'profile-sugg-head';
  head.textContent = 'Forslag:';
  box.append(head);
  const sl = document.createElement('ul');
  sl.className = 'profile-suggestions';
  const fmt = (v) => (typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v));
  for (const sg of ev.suggestions) {
    const li = document.createElement('li');
    const lab = document.createElement('span');
    lab.textContent = sg.label;
    const val = document.createElement('span');
    val.className = 'no-i18n';
    val.textContent = `: ${fmt(sg.from)} → ${fmt(sg.to)}`;
    li.append(lab, val);
    sl.append(li);
  }
  box.append(sl);
  if (profileUi.dismissed === sig) {
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = 'Forslagene vises bare som råd.';
    box.append(note);
    return;
  }
  const ask = document.createElement('p');
  ask.className = 'muted';
  ask.textContent = 'Skal forslagene brukes, eller bare være råd?';
  const row = document.createElement('div');
  row.className = 'preset-row two';
  const apply = document.createElement('button');
  apply.type = 'button';
  apply.className = 'primary';
  apply.textContent = 'Bruk forslagene';
  const advice = document.createElement('button');
  advice.type = 'button';
  advice.textContent = 'Bare råd';
  row.append(apply, advice);
  box.append(ask, row);
  apply.addEventListener('click', () => {
    const params = currentParams();
    let genChanged = false;
    for (const sg of ev.suggestions) {
      if (sg.scope === 'gen') {
        params[sg.key] = sg.to;
        genChanged = true;
      } else setGlobal(sg.key, sg.to);
    }
    if (genChanged) buildGeneratorPanel();
    recordNow();
    saveState();
    profileStatus('Forslagene er brukt. Trykk Angre for å gå tilbake.');
    scheduleRecompute();
  });
  advice.addEventListener('click', () => {
    profileUi.dismissed = sig;
    renderProfileCheck(ev);
  });
}

function downloadPNG() {
  const g = state.globals;
  if ((g.pngMode || 'sheet') === 'sheet' && result?.paper) {
    // Hele arket i valgt oppløsning med ekte pennetykkelse, eventuelt gjennomsiktig
    const dpi = Math.max(72, Math.min(600, Number(g.pngDpi) || 300));
    let pxPerMm = dpi / 25.4;
    const maxSide = 12000;
    const big = Math.max(result.paper.widthMm, result.paper.heightMm) * pxPerMm;
    if (big > maxSide) pxPerMm *= maxSide / big;
    // Lag som er skjult i oversikten (bare på skjermen, filen får alle lag)
    const layers = exportLayers()
      .filter((l) => !hiddenLayers.has(l.layerIndex))
      .map((l) => ({ ...l, color: g.monochromePreview ? (isDarkPaper() ? '#ffffff' : '#111111') : l.color }));
    const canvas = renderLayersCanvas(layers, result.paper, pxPerMm, g.pngTransparent ? null : paperHex(), Number(g.penWidthMm) || 0.4);
    return canvasToPng(canvas, pxPerMm * 25.4).then((blob) => blob && save(filename('png'), blob, 'image/png'));
  }
  if (!p5inst) return;
  const canvas = p5inst.canvas || document.querySelector('#canvas-holder canvas');
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob && save(filename('png'), blob, 'image/png')), 'image/png'));
}

// Gjør nyttige funksjoner tilgjengelige for testing i konsollen
window.penplotter = {
  checkForUpdate: () => { lastUpdateCheck = 0; return checkForUpdate(); },
  get result() {
    return result;
  },
  state,
  buildSVG: () =>
    result && exportSVG({ layers: exportLayers(), paper: result.paper, penWidthMm: state.globals.penWidthMm, meta: exportMeta(), background: exportBackground(), nodeType: state.globals.svgNodeType }),
  setSeed,
  /** Variantene i nivå fire av velgeren (for tools/build-guide-images.mjs og tester) */
  variants: () => variantLists(currentGenerator().meta).flatMap((l) => l.items),
  pickVariant,
  client,
  cancel: cancelCompute,
  /** mm på arket → punkt i tegneflaten (for tester og hjelpeverktøy) */
  mmToScreen: (x, y) => {
    const { s, ox, oy } = viewTransform();
    return [ox + x * s, oy + y * s];
  },
};

// ---------------------------------------------------------------- p5-forhåndsvisning
function createSketch(holder) {
  return new p5((p) => {
    p.setup = () => {
      p.pixelDensity(window.devicePixelRatio || 1);
      p.createCanvas(holder.clientWidth, holder.clientHeight);
      p.noLoop();
    };

    p.windowResized = () => {
      p.resizeCanvas(holder.clientWidth, holder.clientHeight);
      p.redraw();
    };

    p.draw = () => {
      p.clear();
      if (!result) return;
      const { paper, layers } = result;
      const g = state.globals;
      const { s, ox, oy } = viewTransform();
      const ctx = p.drawingContext;

      p.push();
      p.translate(ox, oy);
      p.scale(s); // fra her: 1 enhet = 1 mm

      // Ark med skygge
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;
      p.noStroke();
      p.fill(PAPER_BACKGROUNDS[g.paperBackground] || '#ffffff');
      p.rect(0, 0, paper.widthMm, paper.heightMm);
      ctx.restore();

      // Bilde-underlag (kun skjerm): ligger nøyaktig der bildemotoren sampler
      // Med bildet slått av vises bare merkene til viskelæret og penselen
      const photo = imageShown();
      const eraserTool = tool === 'erase' || tool === 'restore';
      if ((photo || eraserTool || toneTool()) && imageCanvas && stackUsesImage()) {
        const b = paper.boundsMm;
        const cr = cropRect(imageCanvas.width, imageCanvas.height, g);
        const at = imageFrame();
        const pl = woodReading()?.place ?? computePlacement(cr.w, cr.h, at.b, at.g);
        ctx.save();
        ctx.beginPath();
        ctx.rect(b.x, b.y, b.w, b.h);
        ctx.clip();
        ctx.beginPath();
        ctx.rect(at.b.x, at.b.y, at.b.w, at.b.h);
        ctx.clip();
        ctx.globalAlpha = imageToolActive() ? 0.5 : simActive() ? 0.08 : 0.3;
        if (pl.flip) {
          ctx.translate(pl.x + pl.w, pl.y);
          ctx.scale(-1, 1);
        } else {
          ctx.translate(pl.x, pl.y);
        }
        if (photo) ctx.drawImage(imageCanvas, cr.x, cr.y, cr.w, cr.h, 0, 0, pl.w, pl.h);
        // Visket område: rødt mens viskelæret er i bruk, ellers papirfarget (som resultatet)
        if ((photo || eraserTool) && eraser.mask && eraser.mask.count > 0) {
          ctx.globalAlpha = eraserTool ? 0.55 : 1;
          ctx.drawImage(eraserTool ? eraser.canvas : eraser.paperCanvas(g), cr.x, cr.y, cr.w, cr.h, 0, 0, pl.w, pl.h);
        }
        // Penselen: blått = forsterket, gult = dempet (bare mens penselen er valgt)
        if (toneTool() && tone.mask && tone.mask.count > 0) {
          ctx.globalAlpha = 0.85;
          const m = tone.mask;
          ctx.drawImage(toneOverlay(), cr.x * m.sx, cr.y * m.sy, cr.w * m.sx, cr.h * m.sy, 0, 0, pl.w, pl.h);
        }
        ctx.restore();
      }
      // Originalen bak en tegning fra «Gamle naturplansjer» (kun skjerm): samme knapp, «🖼 Vis bildet»
      if (photo) for (const l of result?.layers || []) if (l.plate) drawPlateBehind(ctx, l.plate, paper);

      // Stiplet marg-guide (kun på skjerm, eksporteres aldri)
      if (g.showMarginGuide) {
        const b = paper.boundsMm;
        p.noFill();
        p.stroke(120, 150, 255, 150);
        p.strokeWeight(1 / s);
        ctx.setLineDash([4 / s, 4 / s]);
        p.rect(b.x, b.y, b.w, b.h);
        ctx.setLineDash([]);
      }

      p.noFill();
      p.strokeCap(p.ROUND);
      p.strokeJoin(p.ROUND);
      if (simActive()) drawSimulation(p, ctx, layers, g, s);
      else {
        const lit = fillFlash && stageSel ? stageSel.layerIndex : null;
        const shown = drawCharcoal(ctx, paper);
        for (const layer of layers) {
          // Støttet kulltegning, tur for tur: gruppene plotteren ikke har kommet til, er skjult
          if (layer.turn > shown.lines || shown.own || shown.hide) continue;
          const c = p.color(layerColor(layer.layerIndex));
          // Laget som nettopp er valgt, vises tydelig et øyeblikk
          c.setAlpha(lit != null && layer.layerIndex !== lit ? 40 : shown.dim(layer) ? 90 : 225);
          p.stroke(c);
          p.strokeWeight(screenWidth(layer, g, s));
          for (const pl of layer.polylines) {
            p.beginShape();
            for (const pt of pl) p.vertex(pt[0], pt[1]);
            p.endShape();
          }
        }
      }

      // Luftbevegelser (pen-up): røde stiplede linjer, hvert lag starter i origo.
      // Under simuleringen tegner drawSimulation bare dem pennen har gjort.
      if (g.showPenUpTravel && !simActive()) {
        p.stroke(markColor('markTravelColor', 'red', 0.67));
        p.strokeWeight(Math.max(0.15, 1 / s));
        ctx.setLineDash([2.5 / s, 2.5 / s]);
        for (const layer of layers) {
          let pos = [0, 0];
          for (const pl of layer.polylines) {
            p.line(pos[0], pos[1], pl[0][0], pl[0][1]);
            pos = pl[pl.length - 1];
          }
        }
        ctx.setLineDash([]);
      }

      // Dyppekar (bare på skjermen): vann blått, maling i lagets farge
      if (g.dipEnabled) {
        const wells = dipWells(g, paper, layers).list;
        ctx.save();
        ctx.font = `${Math.max(2.2, 11 / s)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        for (const w of wells) {
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
          ctx.fillStyle = w.kind === 'water' ? 'rgba(90,150,230,0.25)' : 'rgba(200,120,60,0.18)';
          if (w.kind === 'paint' && w.layer != null) {
            const c = p.color(layerColor(w.layer));
            c.setAlpha(60);
            ctx.fillStyle = c.toString();
          }
          ctx.fill();
          ctx.lineWidth = 1 / s;
          ctx.strokeStyle = 'rgba(60,90,160,0.8)';
          ctx.stroke();
          ctx.fillStyle = 'rgba(30,40,70,0.9)';
          ctx.fillText(tr(w.label), w.x, w.y + w.r + Math.max(3, 13 / s));
        }
        ctx.restore();
      }

      // Noder: punktene linjene består av (grønn = start, rød = slutt, blå = punkter underveis).
      // De skjules under simuleringen, for de dekker forskjellen på tegnet og ikke tegnet.
      syncViewToggles();
      if (g.showNodes && tool !== 'nodes' && !simActive()) {
        const total = result.stats.total.points || 0;
        const all = total <= 80000;
        const r = Math.max(0.12, 1.6 / s);
        ctx.save();
        for (const layer of layers) {
          for (const pl of layer.polylines) {
            if (all) {
              ctx.fillStyle = markColor('markNodeColor', 'blue', 0.75);
              ctx.beginPath();
              for (let i = 1; i < pl.length - 1; i++) {
                ctx.moveTo(pl[i][0] + r * 0.7, pl[i][1]);
                ctx.arc(pl[i][0], pl[i][1], r * 0.7, 0, Math.PI * 2);
              }
              ctx.fill();
            }
            ctx.fillStyle = markColor('markStartColor', 'green', 0.9);
            ctx.beginPath();
            ctx.arc(pl[0][0], pl[0][1], r, 0, Math.PI * 2);
            ctx.fill();
            const z = pl[pl.length - 1];
            ctx.fillStyle = markColor('markEndColor', 'red', 0.9);
            ctx.beginPath();
            ctx.arc(z[0], z[1], r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Fokuspunkt: rødt, tykt kryss mens en glidebryter for midtpunkt flyttes (bare på skjermen)
      if (focusCross) {
        const b = paper.boundsMm;
        const fx = b.x + b.w * focusCross.fx;
        const fy = b.y + b.h * focusCross.fy;
        const arm = Math.max(4, Math.min(b.w, b.h) * 0.05);
        p.stroke(220, 30, 30, 235);
        p.strokeWeight(Math.max(0.8, 3.5 / s));
        p.line(fx - arm, fy, fx + arm, fy);
        p.line(fx, fy - arm, fx, fy + arm);
      }

      drawStageSel(p.drawingContext, s);
      drawLabelDrag(p.drawingContext, s);
      drawWoodPhoto(p.drawingContext, s);
      if (tool === 'light') drawLight(p.drawingContext, s);
      if (tool === 'nodes' && !simActive()) nodeTool.draw(p.drawingContext, s);

      // Trådene mellom fargeklattene (Sammenhengende skisse): stiplet, med lengde, bare på skjermen
      if (threadsEditable() && (tool === 'threads' || threadSel)) {
        const ctx2 = p.drawingContext;
        const sel = selectedThread();
        ctx2.save();
        ctx2.lineCap = 'round';
        for (const t of allThreads()) {
          const on = sel && sameThread(t, sel);
          if (tool !== 'threads' && !on) continue;
          const path = on && threadDrag ? [t.path[0], threadDrag, t.path[t.path.length - 1]] : t.path;
          ctx2.setLineDash([6 / s, 4 / s]);
          ctx2.lineWidth = (on ? 4 : 2.2) / s;
          ctx2.strokeStyle = on ? 'rgba(20,20,20,0.95)' : 'rgba(255,255,255,0.9)';
          ctx2.beginPath();
          path.forEach((q, i) => (i ? ctx2.lineTo(q[0], q[1]) : ctx2.moveTo(q[0], q[1])));
          ctx2.stroke();
          ctx2.lineWidth = (on ? 2.2 : 1.3) / s;
          ctx2.strokeStyle = on ? '#ffd400' : t.color;
          ctx2.stroke();
          ctx2.setLineDash([]);
          const mid = path[Math.floor(path.length / 2)];
          ctx2.font = `${11 / s}px system-ui, sans-serif`;
          ctx2.fillStyle = 'rgba(255,255,255,0.85)';
          const label = `${t.lengthMm} mm`;
          const tw = ctx2.measureText(label).width;
          ctx2.fillRect(mid[0] + 3 / s, mid[1] - 12 / s, tw + 4 / s, 14 / s);
          ctx2.fillStyle = '#222';
          ctx2.fillText(label, mid[0] + 5 / s, mid[1] - 1 / s);
        }
        // Klatter som er tatt ut, og klattene man kan koble til
        for (const l of result.layers) {
          for (const d of l.droppedPatches || []) {
            ctx2.strokeStyle = 'rgba(200,30,30,0.9)';
            ctx2.lineWidth = 2 / s;
            const r = 5 / s;
            ctx2.beginPath();
            ctx2.moveTo(d.c[0] - r, d.c[1] - r); ctx2.lineTo(d.c[0] + r, d.c[1] + r);
            ctx2.moveTo(d.c[0] + r, d.c[1] - r); ctx2.lineTo(d.c[0] - r, d.c[1] + r);
            ctx2.stroke();
          }
          if (threadRelink && sel && l.patches?.length && l.patches[0].L === sel.L) {
            for (const pc of l.patches) {
              ctx2.strokeStyle = 'rgba(20,120,220,0.95)';
              ctx2.lineWidth = 2 / s;
              ctx2.beginPath();
              ctx2.arc(pc.c[0], pc.c[1], 6 / s, 0, Math.PI * 2);
              ctx2.stroke();
            }
          }
        }
        ctx2.restore();
      }

      // Penselmarkør for viskelæret
      if (brushCursor && (tool === 'erase' || tool === 'restore' || tool === 'erase-lines' || tool === 'erase-whole')) {
        p.noFill();
        p.stroke(tool === 'restore' ? 'rgba(40,140,220,0.9)' : 'rgba(220,40,40,0.9)');
        p.strokeWeight(1.5 / s);
        p.circle(brushCursor[0], brushCursor[1], brushMm());
      }
      if (brushCursor && toneTool()) {
        p.noFill();
        p.stroke(tool === 'tone-down' ? 'rgba(230,140,0,0.95)' : tool === 'tone-erase' ? 'rgba(90,90,90,0.9)' : 'rgba(28,110,214,0.95)');
        p.strokeWeight(1.5 / s);
        p.circle(brushCursor[0], brushCursor[1], toneSizeMm());
        // Myk kant: indre ring der full styrke slutter
        const hard = 1 - toneSoftness() * 0.95;
        if (hard < 0.97) {
          ctx.setLineDash([2 / s, 2 / s]);
          p.circle(brushCursor[0], brushCursor[1], toneSizeMm() * hard);
          ctx.setLineDash([]);
        }
      }
      if (!simActive()) drawCheckSpots(p, s);
      p.pop();
    };
  }, holder);
}

// ---------------------------------------------------------------- kontroll før nedlasting (core/plotCheck.js)
const plotCheck = { timer: 0, of: null, report: null, spots: null, go: null };

function runPlotCheck(pens = false) {
  clearTimeout(plotCheck.timer);
  if (!result) return null;
  const g = state.globals;
  const key = `${g.fixThin}|${JSON.stringify(g.penWidths || '')}|${g.penType}|${g.paperType}|${g.paperBackground}|${g.splitPlotMinutes}|${g.checkMaxMinutes}|${g.checkMaxLifts}|${g.penWidthMm}|${g.profileCheck}|${g.plotMachine}|${g.plotReachXMm}|${g.plotReachYMm}|${g.layerCodes}`;
  if (plotCheck.of === result && plotCheck.key === key && (plotCheck.pens || !pens)) return plotCheck.report;
  const seconds = result.stats?.total?.seconds || 0;
  const profile = g.profileCheck === false ? null : evaluateProfile(drawingAnalysis(), g, currentGenerator(), currentParams(), seconds);
  plotCheck.of = result;
  plotCheck.key = key;
  plotCheck.pens = pens;
  plotCheck.report = checkPlot({ layers: result.layers, paper: result.paper, globals: g, stats: result.stats?.total, profile, pens });
  return plotCheck.report;
}

function schedulePlotCheck() {
  clearTimeout(plotCheck.timer);
  if (plotCheck.spots) showCheckSpots(null);
  plotCheck.timer = setTimeout(updateCheckButton, 250);
}

function updateCheckButton() {
  const btn = document.getElementById('btn-plot-check');
  const report = runPlotCheck();
  btn.hidden = !report || report.items[0].id === 'empty';
  if (btn.hidden) return;
  btn.classList.remove('good', 'ok', 'warn');
  btn.classList.add(report.level);
  btn.querySelector('.mark').textContent = { good: '✓', ok: '✓', warn: '⚠' }[report.level];
  btn.querySelector('.n').textContent = report.warnings ? String(report.warnings) : '';
}

/** Røde ringer i tegningen der kontrollen fant noe, med valgene ved siden av. Bare på skjermen, aldri i filen. */
function showCheckSpots(it) {
  plotCheck.spots = it?.spots ?? null;
  const bar = document.getElementById('check-bar');
  bar.hidden = !it;
  if (it) {
    bar.querySelector('p').textContent = tr('Ringene viser stedene.');
    const button = (label, cls, run) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = tr(label);
      b.addEventListener('click', run);
      return b;
    };
    bar.querySelector('.row').replaceChildren(
      ...it.fixes.slice(0, 1).map((fix) => button(fix.label, 'fix', () => useCheckFix(it, fix))),
      button('Alle valg', '', () => openPlotCheck(plotCheck.go)),
      button('Skjul ringene', '', () => showCheckSpots(null)),
    );
  }
  requestRedraw();
}

function openPlotCheck(go = null) {
  const dialog = document.getElementById('check-dialog');
  const report = runPlotCheck(true);
  if (!report) return;
  plotCheck.go = go;
  document.getElementById('btn-check-go').hidden = !go;
  document.getElementById('btn-check-close').textContent = tr(go ? 'Avbryt' : 'Lukk');
  const button = (label, run) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = tr(label);
    b.addEventListener('click', () => {
      dialog.close();
      run();
    });
    return b;
  };
  document.getElementById('check-verdict').textContent = tr(CHECK_VERDICT[report.level]);
  document.getElementById('check-verdict').className = `check-verdict ${report.level}`;
  document.getElementById('check-list').replaceChildren(...report.items.map((it) => {
    const li = document.createElement('li');
    li.className = it.level;
    const mark = document.createElement('span');
    mark.className = 'mark no-i18n';
    mark.textContent = { good: '✓', ok: 'i', warn: '⚠', done: '✓' }[it.level];
    const body = document.createElement('div');
    const line = (cls, text) => {
      const e = document.createElement('p');
      e.className = cls;
      e.textContent = tr(text);
      body.append(e);
    };
    line('what', it.text);
    if (it.effect) line('effect', it.effect);
    if (CHECK_TAGS[it.level]) line('tag', CHECK_TAGS[it.level]);
    const row = document.createElement('div');
    row.className = 'row';
    it.fixes.forEach((fix, k) => {
      const b = button(fix.label, () => (fix.undo ? undoHistory() : useCheckFix(it, fix)));
      if (!k && it.level !== 'done' && !fix.quiet) b.className = 'fix';
      row.append(b);
    });
    if (it.spots?.length) row.append(button('Vis på tegningen', () => showCheckSpots(it)));
    if (row.childElementCount) body.append(row);
    li.append(mark, body);
    return li;
  }));
  if (!dialog.open) dialog.showModal();
}

const CHECK_VERDICT = {
  good: 'Klar til nedlasting.',
  ok: 'Du trenger ikke gjøre noe. Tegningen kan lastes ned og plottes som den er.',
  warn: 'Se på det som er merket med rødt før du plotter.',
};
const CHECK_TAGS = { ok: 'Trenger ikke gjøre noe', warn: 'Bør rettes' };

/** Bruker en rettelse fra kontrollen, og viser før og etter. Ingenting beholdes uten at brukeren har sett det. */
async function useCheckFix(it, fix) {
  const go = plotCheck.go;
  if (history.last !== snapState()) recordNow();
  const before = result;
  const width = state.globals.penWidthMm;
  const params = Object.entries(fix.params || {});
  if (params.length) {
    Object.assign(currentParams(), fix.params);
    buildGeneratorPanel();
  }
  for (const [k, v] of Object.entries(fix.set || {})) setGlobal(k, v);
  recordNow();
  updateHistoryButtons();
  if (fix.quiet || it.level === 'done' || !before) {
    // Ingenting å sammenligne: grensen er endret, eller en rettelse er tatt tilbake
    await recompute();
    openPlotCheck(go);
    return;
  }
  const dialog = document.getElementById('fix-dialog');
  dialog.classList.add('busy');
  document.getElementById('fix-title').textContent = tr(fix.label);
  plotCheck.result = ['Retter tegningen …'];
  showFixResult();
  for (const id of ['fix-before', 'fix-after']) document.getElementById(id).width = 0;
  plotCheck.back = go;
  dialog.showModal();
  await recompute();
  dialog.classList.remove('busy');
  if (!dialog.open || !result?.paper) return dialog.close();
  const report = runPlotCheck();
  const left = report.items.find((i) => i.id === it.id) || (['dense', 'crowded'].includes(it.id) && report.items.find((i) => ['dense', 'crowded'].includes(i.id)));
  const lines = [left ? `Etter rettelsen: ${left.text}` : 'Dette er rettet.'];
  const time = (r) => Math.max(1, Math.round((r.stats?.total?.seconds || 0) / 60));
  if (time(before) !== time(result)) lines.push(`Plottet tar omtrent ${time(result)} minutter. Før: ${time(before)}.`);
  plotCheck.result = lines;
  showFixResult();
  const at = fix.whole ? null : busiestSpot(it.spots, before.paper);
  document.getElementById('fix-zoom').hidden = !at;
  drawFixView(document.getElementById('fix-before'), before, width, at);
  drawFixView(document.getElementById('fix-after'), result, state.globals.penWidthMm, at);
}

/** Setningene om rettelsen settes sammen, så de skrives på nytt når språket byttes. */
function showFixResult() {
  document.getElementById('fix-result').textContent = plotCheck.result.map((l) => tr(l)).join(' ');
}

const FIX_VIEW_MM = 36;
/** Utsnittet der kontrollen fant mest, eller null når hele arket skal vises. */
function busiestSpot(spots, paper) {
  if (!spots?.length) return null;
  const r = FIX_VIEW_MM / 2;
  const near = (p) => spots.reduce((n, q) => n + (Math.abs(q[0] - p[0]) < r && Math.abs(q[1] - p[1]) < r), 0);
  const best = spots.reduce((a, p) => { const n = near(p); return n > a.n ? { p, n } : a; }, { p: spots[0], n: 0 }).p;
  const inside = (v, size) => Math.min(Math.max(v, Math.min(r, size / 2)), Math.max(size - r, size / 2));
  return [inside(best[0], paper.widthMm), inside(best[1], paper.heightMm)];
}

/** Tegner arket, eller et forstørret utsnitt rundt at, med ekte pennebredde. */
function drawFixView(canvas, r, penWidthMm, at) {
  const [w, h] = at ? [FIX_VIEW_MM, FIX_VIEW_MM] : [r.paper.widthMm, r.paper.heightMm];
  const k = 560 / Math.max(w, h);
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PAPER_BACKGROUNDS[state.globals.paperBackground] || '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(k, k);
  if (at) ctx.translate(w / 2 - at[0], h / 2 - at[1]);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const l of r.layers) {
    if (l.screenOnly) continue;
    ctx.strokeStyle = layerColor(l.layerIndex);
    ctx.lineWidth = widthOf(l, penWidthMm);
    ctx.beginPath();
    for (const pl of l.polylines) pl.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
}

/** Rettelsene fra kontrollen hører til tegningen som var. Et nytt motiv starter uten, så ingen streker forsvinner uten at brukeren har bedt om det. */
function forgetCheckFixes() {
  for (const k of FIX_KEYS) if (state.globals[k] !== undefined && state.globals[k] !== FIX_OFF[k]) setGlobal(k, FIX_OFF[k]);
}

/** Filer til plotteren: spør først når brukeren har slått det på og noe bør sjekkes. */
function checkFirst(download) {
  if (state.globals.checkAsk && runPlotCheck()?.ask) openPlotCheck(download);
  else download();
}

function bindPlotCheck() {
  const dialog = document.getElementById('check-dialog');
  document.getElementById('btn-plot-check').addEventListener('click', () => openPlotCheck());
  document.getElementById('btn-check-close').addEventListener('click', () => dialog.close());
  document.getElementById('btn-check-go').addEventListener('click', () => {
    dialog.close();
    plotCheck.go?.();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  const fixed = document.getElementById('fix-dialog');
  const done = (undo) => {
    fixed.close();
    if (undo) undoHistory();
    else openPlotCheck(plotCheck.back);
  };
  document.getElementById('btn-fix-keep').addEventListener('click', () => done(false));
  document.getElementById('btn-fix-undo').addEventListener('click', () => done(true));
}

function drawCheckSpots(p, s) {
  if (!plotCheck.spots) return;
  p.noFill();
  // Mange ringer tegnes tynnere, så tegningen synes gjennom
  const many = plotCheck.spots.length > 40;
  p.stroke(216, 30, 30, many ? 130 : 220);
  p.strokeWeight((many ? 1 : 2) / s);
  for (const [x, y] of plotCheck.spots) p.circle(x, y, many ? Math.max(4, 8 / s) : Math.max(5, 14 / s));
}

// ---------------------------------------------------------------- kull på skjermen (Støttet kulltegning)
// Viser de brede kullstrekene under blyantlinjene, og spiller av turene: plotteren tegner en gruppe,
// du fyller den med kull, plotteren tegner neste.
// view: 'coal' = bare den ferdige kulltegningen, 'lines' = bare strekene plotteren tegner, 'both' = begge
const coalRun = { view: 'coal', turn: null, timer: null };
const coalData = () => (result?.charcoal?.length ? result.charcoal : null);
/** Tegner kullet, og gir hvilke grupper som vises nå. */
function drawCharcoal(ctx, paper) {
  const coal = coalData();
  if (!coal) return { lines: Infinity, dim: () => false };
  const { view } = coalRun;
  // Der kullet er lagt på, er blyanten svakere, så tegningen kan bedømmes
  const now = { ...shownAt(coalRun.turn), dim: (l) => view === 'both' && l.turn <= now.coal };
  now.hide = view === 'coal';
  if (view !== 'lines' && now.coal > 0) ctx.drawImage(charcoalCanvas(coal, paper, now.coal), 0, 0, paper.widthMm, paper.heightMm);
  // Lag etter tone har alle gruppene i seg: vis da midten av strekene i gruppene plotteren har kommet til
  now.own = coalRun.turn != null && !result.layers.some((l) => l.turn);
  if (now.own && !now.hide) {
    ctx.beginPath();
    for (const c of coal) if (c.group <= now.lines) for (const pl of c.polylines) pl.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.save();
    ctx.strokeStyle = '#1c7ed6';
    ctx.stroke();
    ctx.restore();
  }
  return now;
}
function setCoalTurn(t) {
  const coal = coalData();
  const max = coal ? turnCount(coal) : 0;
  coalRun.turn = t == null || t > max ? null : Math.max(1, t);
  // Turene viser både strekene og kullet
  if (coalRun.turn != null) coalRun.view = 'both';
  if (coalRun.turn == null) stopCoal();
  updateCoalTools();
  requestRedraw();
}
function stopCoal() {
  clearInterval(coalRun.timer);
  coalRun.timer = null;
}
function playCoal() {
  if (coalRun.timer) stopCoal();
  else {
    if (simRun.on) simStop();
    setCoalTurn(coalRun.turn ?? 1);
    coalRun.timer = setInterval(() => setCoalTurn(coalRun.turn + 1), 1400);
  }
  updateCoalTools();
}
function updateCoalTools() {
  const coal = coalData();
  document.getElementById('stage-tools').classList.toggle('has-coal', !!coal);
  if (!coal) {
    stopCoal();
    coalRun.turn = null;
    return;
  }
  const max = turnCount(coal);
  if (coalRun.turn > max) coalRun.turn = null;
  for (const b of document.querySelectorAll('[data-coal-view]')) {
    b.classList.toggle('on', b.dataset.coalView === coalRun.view);
    b.setAttribute('aria-pressed', String(b.dataset.coalView === coalRun.view));
  }
  document.getElementById('btn-coal-play').textContent = coalRun.timer ? tr('⏸ Pause') : tr('▶ Tur for tur');
  const t = coalRun.turn == null ? null : turnOf(coalRun.turn);
  document.getElementById('coal-info').textContent = !t
    ? tr('Ferdig tegning')
    : tr(t.plotter ? `Plotteren tegner gruppe ${t.group}` : `Du tegner gruppe ${t.group} med kull`);
}

/** Liste i panelet: hver gruppe med antall streker, bredde og hvor langt det er mellom dem. */
function updateCoalBox() {
  let box = document.getElementById('coal-box');
  const layers = (result?.layers || []).filter((l) => l.turnInfo);
  if (!layers.length) {
    box?.remove();
    return;
  }
  if (!box) {
    box = document.createElement('div');
    box.id = 'coal-box';
    box.className = 'paint-key thread-box';
    document.getElementById('gen-params')?.after(box);
  }
  box.innerHTML = '';
  const h = document.createElement('div');
  h.className = 'param-heading';
  h.textContent = tr('Gruppene');
  const ul = document.createElement('ul');
  const mm = (v) => (Math.round(v * 10) / 10).toLocaleString(LANG_LOCALES[getLang()]);
  for (const l of layers) {
    const q = l.turnInfo;
    const li = document.createElement('li');
    const sw = document.createElement('i');
    sw.className = 'swatch';
    sw.style.background = l.color;
    const b = document.createElement('b');
    b.textContent = ` ${tr(`Gruppe ${l.turn}`)} `;
    const txt = document.createElement('span');
    txt.textContent = [
      tr(`${q.count} streker`),
      tr(q.minWidth === q.maxWidth ? `${mm(q.minWidth)} mm brede` : `${mm(q.minWidth)}–${mm(q.maxWidth)} mm brede`),
      tr(q.gapTypical >= q.wantMm ? `vanligvis over ${mm(q.wantMm)} mm mellom dem` : `vanligvis ${mm(q.gapTypical)} mm mellom dem`),
    ].join(' · ');
    li.append(sw, b, txt);
    ul.append(li);
  }
  box.append(h, ul);
  const total = layers.reduce((a, l) => a + l.turnInfo.count, 0), crowded = layers.reduce((a, l) => a + l.turnInfo.crowded, 0);
  if (total && crowded / total > 0.5) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = tr('Mange streker ligger nærmere hverandre enn du ønsker. Flere grupper, bredere streker eller et enklere bilde gir større avstand.');
    box.append(p);
  }
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = tr('Trykk «▶ Tur for tur» under tegningen for å se hvordan dere bytter på. Kullet vises bare på skjermen. Filen har bare de tynne blyantlinjene.');
  box.append(explainBox(note));
}

// ---------------------------------------------------------------- simulering av plottet (steg 8)
const simRun = { on: false, playing: false, last: 0, key: null, tl: null, dKey: null, density: null };
const simActive = () => !!result && (simRun.on || (state.globals.playbackProgress ?? 100) < 100);

function simTimeline() {
  const g = state.globals;
  const key = [result, g.plotSpeedMmPerSec, g.simLayer].join('|');
  if (simRun.tl && simRun.key === key && simRun.res === result) return simRun.tl;
  simRun.res = result;
  simRun.key = key;
  simRun.tl = buildTimeline(result.layers, { drawSpeed: g.plotSpeedMmPerSec ?? 50, onlyLayer: g.simLayer && g.simLayer !== 'all' ? Number(g.simLayer) : null });
  return simRun.tl;
}
function simDensity() {
  const g = state.globals;
  if (simRun.density && simRun.dRes === result && simRun.dKey === `${g.penWidthMm}|${g.simLayer}`) return simRun.density;
  simRun.dRes = result;
  simRun.dKey = `${g.penWidthMm}|${g.simLayer}`;
  const only = g.simLayer && g.simLayer !== 'all' ? Number(g.simLayer) : null;
  const ls = result.layers.filter((l) => only == null || l.layerIndex === only);
  const pb = result.paper;
  simRun.density = densityGrid(ls, { x: 0, y: 0, w: pb.widthMm, h: pb.heightMm }, Math.max(0.5, (g.penWidthMm ?? 0.4) * 1.5));
  return simRun.density;
}

/** Strekbredden på skjermen: pennens egen, men aldri tynnere enn en halv piksel, så svært tynne penner synes. */
const screenWidth = (layer, g, s, k = 1) => Math.max(widthOf(layer, g.penWidthMm) * k, 0.5 / s);

function drawSimulation(p, ctx, layers, g, s) {
  const tl = simTimeline();
  const mode = g.simMode || 'pen';
  const t = ((g.playbackProgress ?? 100) / 100) * tl.total;
  const idx = eventIndexAt(tl, t);
  document.getElementById('sim-clock').textContent = `${formatClock(t)} / ${formatClock(tl.total)}`;
  const dark = DARK_PAPERS?.has?.(g.paperBackground) || false;
  // Resten av tegningen tonet ned i bakgrunnen: tynt, og i en dekkende farge nær papiret,
  // så tette områder ikke blir mørkere der strekene krysser hverandre
  if (g.simGhost || mode === 'density') {
    p.stroke(ghostColor(paperHex(), dark));
    for (const layer of layers) {
      p.strokeWeight(Math.min(screenWidth(layer, g, s), 1 / s));
      for (const pl of layer.polylines) {
        p.beginShape();
        for (const pt of pl) p.vertex(pt[0], pt[1]);
        p.endShape();
      }
    }
  }
  if (mode === 'density') {
    const d = simDensity();
    ctx.save();
    for (let r = 0; r < d.rows; r++) for (let c = 0; c < d.cols; c++) {
      const v = d.counts[r * d.cols + c];
      if (v < 2) continue;
      // 2 ganger = gul, 3 = oransje, 4 eller flere = rød
      ctx.fillStyle = v >= 4 ? 'rgba(220,30,30,0.75)' : v === 3 ? 'rgba(245,130,20,0.65)' : 'rgba(250,200,30,0.55)';
      ctx.fillRect(d.x0 + c * d.cell, d.y0 + r * d.cell, d.cell, d.cell);
    }
    ctx.restore();
    setSimStatus(`${tr('Overlapp:')} ${Math.round(d.overlapShare * 100)} % ${tr('av streken går over en annen strek. Mest:')} ${d.max}×`);
    return;
  }
  const look = mode === 'ink' ? inkLook(g.penType) : null;
  ctx.save();
  if (look?.multiply && !dark) ctx.globalCompositeOperation = 'multiply';
  const widths = new Map(layers.map((l) => [l.layerIndex, look ? screenWidth(l, g, s, look.widthK) : Math.max(screenWidth(l, g, s), 1.2 / s)]));
  const colorFor = (e) => {
    if (mode === 'order') {
      const c = p.color(`hsl(${Math.round(230 - (230 * e.n) / Math.max(1, tl.drawCount - 1))}, 80%, 45%)`);
      return c;
    }
    const c = p.color(layerColor(e.layer));
    if (look) c.setAlpha(Math.round(255 * look.alpha));
    return c;
  };
  const end = Math.min(idx, tl.events.length - 1);
  for (let i = 0; i <= end; i++) {
    const e = tl.events[i];
    if (e.type !== 'draw') continue;
    const f = i < idx ? 1 : Math.max(0, Math.min(1, (t - e.t0) / Math.max(1e-9, e.t1 - e.t0)));
    if (f <= 0) continue;
    const pl = f >= 1 ? e.pl : partialPolyline(e.pl, f);
    const c = colorFor(e);
    const w = widths.get(e.layer) ?? screenWidth(null, g, s);
    p.stroke(c);
    p.strokeWeight(w);
    p.beginShape();
    for (const pt of pl) p.vertex(pt[0], pt[1]);
    p.endShape();
    // Blekkdråpe der pennen settes ned (fyllepenn, pensel, tusj)
    if (look?.blob) {
      p.noStroke();
      c.setAlpha(Math.round(255 * look.alpha * 0.6));
      p.fill(c);
      p.circle(e.pl[0][0], e.pl[0][1], w * (1 + look.blob));
      p.noFill();
    }
  }
  ctx.restore();
  const pen = penAt(tl, t);
  // Det pennen nettopp har gjort (omtrent det siste halve sekundet på skjermen)
  const recent = recentParts(tl, t, 0.5 * (Number(g.simSpeed) || 30));
  if (mode === 'pen' || mode === 'lines') {
    // Ferske streker lyser oransje, med selve streken oppå
    const trail = (color, extra) => {
      for (const e of recent) {
        if (e.type !== 'draw') continue;
        p.stroke(color ?? colorFor(e));
        p.strokeWeight((widths.get(e.layer) ?? screenWidth(null, g, s)) + extra);
        p.beginShape();
        for (const pt of e.pl) p.vertex(pt[0], pt[1]);
        p.endShape();
      }
    };
    trail('rgb(255,170,60)', 7 / s);
    trail(null, 0);
  }
  if (mode === 'pen' || mode === 'ink') {
    // Luftbevegelsene pennen nettopp har gjort, og den som pågår. Med «⇢ Luft» på vises alle som er gjort.
    ctx.save();
    p.stroke(markColor('markTravelColor', 'red', 0.35));
    p.strokeWeight(Math.max(0.12, 0.8 / s));
    ctx.setLineDash([2 / s, 2.5 / s]);
    if (mode === 'pen') for (const e of g.showPenUpTravel ? tl.events.slice(0, idx) : recent) {
      if (e === tl.events[idx]) continue;
      if (e.type === 'travel' && e.mm > 0.01) p.line(e.pl[0][0], e.pl[0][1], e.pl[1][0], e.pl[1][1]);
    }
    const cur = tl.events[idx];
    if (cur?.type === 'travel') {
      p.stroke(markColor('markTravelColor', 'red', 0.9));
      p.strokeWeight(1.6 / s);
      p.line(cur.pl[0][0], cur.pl[0][1], pen.x, pen.y);
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (simRun.on || (g.playbackProgress ?? 100) < 100) {
    // Pennen: en ring som er lett å finne, med en prikk ved spissen. Rød når den tegner, hvit når den er løftet.
    const ring = (d, color, w) => {
      p.stroke(color);
      p.strokeWeight(w / s);
      p.circle(pen.x, pen.y, d / s);
    };
    p.noFill();
    ring(30, 'rgba(255,255,255,0.95)', 6);
    ring(30, pen.down ? 'rgb(210,40,20)' : 'rgb(70,70,70)', 3);
    p.fill(pen.down ? 'rgb(210,40,20)' : 'rgb(255,255,255)');
    ring(8, pen.down ? 'rgb(255,255,255)' : 'rgb(70,70,70)', 1.5);
    p.noFill();
  }
  const layerName = pen.layer != null ? `${tr('Lag')} ${pen.layer + 1}` : '';
  setSimStatus(`${formatClock(t)} / ${formatClock(tl.total)} · ${layerName} · ${tr('Strek')} ${Math.min(tl.drawCount, pen.drawn + (pen.down ? 1 : 0))} / ${tl.drawCount} · ${pen.down ? tr('pennen tegner') : tr('pennen er løftet')}`);
}

let simStatusText = '';
function setSimStatus(txt) {
  if (txt === simStatusText) return;
  simStatusText = txt;
  const el = document.getElementById('sim-status');
  if (el) el.textContent = txt;
}

function simSetProgress(v) {
  state.globals.playbackProgress = Math.max(0, Math.min(100, v));
  globalControls.get('playbackProgress')?._set?.(state.globals.playbackProgress);
  requestRedraw();
}
function simTick(ts) {
  if (!simRun.playing) return;
  const dt = simRun.last ? Math.min(0.25, (ts - simRun.last) / 1000) : 0;
  simRun.last = ts;
  const tl = result ? simTimeline() : null;
  if (!tl || !tl.total) return simPause();
  const v = (state.globals.playbackProgress ?? 0) + ((dt * (Number(state.globals.simSpeed) || 30)) / tl.total) * 100;
  simSetProgress(v);
  if (v >= 100) {
    // Ferdig: tilbake til vanlig visning av hele tegningen
    simRun.on = false;
    return simPause();
  }
  requestAnimationFrame(simTick);
}
function simPlay() {
  if (!result) return;
  stopCoal();
  if (coalRun.turn != null) setCoalTurn(null);
  updateCoalTools();
  simRun.on = true;
  if ((state.globals.playbackProgress ?? 100) >= 100) simSetProgress(0);
  simRun.playing = true;
  simRun.last = 0;
  updateSimButtons();
  requestAnimationFrame(simTick);
}
function simPause() {
  simRun.playing = false;
  updateSimButtons();
  saveState();
}
function simStop() {
  simRun.playing = false;
  simRun.on = false;
  simSetProgress(100);
  setSimStatus('');
  simStatusText = '';
  const el = document.getElementById('sim-status');
  if (el) el.textContent = tr('Trykk ▶ for å se plottet bli tegnet.');
  updateSimButtons();
  saveState();
}
function simJumpLayer(dir) {
  const tl = result ? simTimeline() : null;
  if (!tl || !tl.perLayer.length) return;
  simRun.on = true;
  const t = ((state.globals.playbackProgress ?? 0) / 100) * tl.total;
  const starts = tl.perLayer.map((l) => l.t0);
  let target;
  if (dir > 0) target = starts.find((x) => x > t + 0.01) ?? tl.total;
  else target = [...starts].reverse().find((x) => x < t - 0.5) ?? 0;
  simSetProgress((target / tl.total) * 100);
  updateSimButtons();
}
function updateSimButtons() {
  const b = document.getElementById('btn-sim-play');
  for (const x of [b, document.getElementById('btn-sim-toggle')]) if (x) x.textContent = simRun.playing ? tr('⏸ Pause') : tr('▶ Spill av');
  const st = document.getElementById('btn-stage-sim');
  if (st) {
    st.textContent = simRun.playing ? tr('⏸ Simulering') : tr('▶ Simuler');
  }
}
function simRestart() {
  simRun.on = true;
  simSetProgress(0);
  updateSimButtons();
}
/** Linjen under tegningen mens simuleringen er i gang. Samme innstillinger som i panelet. */
function setupSimTools() {
  const $ = (id) => document.getElementById(id);
  $('btn-sim-toggle').addEventListener('click', () => (simRun.playing ? simPause() : simPlay()));
  $('btn-sim-restart').addEventListener('click', simRestart);
  $('btn-stage-sim-stop').addEventListener('click', simStop);
  $('sim-progress').addEventListener('input', (e) => {
    simRun.on = true;
    simSetProgress(Number(e.target.value));
  });
  $('sim-progress').addEventListener('change', () => saveState());
  const speed = $('sim-speed');
  const def = GLOBAL_SECTIONS.flatMap((x) => x.params).find((x) => x.key === 'simSpeed');
  speed.append(...def.options.map((v) => new Option(`${v}×`, v)));
  speed.addEventListener('change', () => {
    state.globals.simSpeed = Number(speed.value);
    globalControls.get('simSpeed')?._set?.(state.globals.simSpeed);
    saveState();
    requestRedraw();
  });
}
function buildSimRow() {
  const row = document.createElement('div');
  row.className = 'sim-row';
  const mk = (id, txt, title, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (id) b.id = id;
    b.textContent = txt;
    b.title = title;
    b.addEventListener('click', fn);
    return b;
  };
  row.append(
    mk('btn-sim-play', '▶ Spill av', 'Spill av plottet i valgt fart', () => (simRun.playing ? simPause() : simPlay())),
    mk(null, '⏮', 'Til start', simRestart),
    mk(null, '◀ Lag', 'Til starten av laget (eller forrige lag)', () => simJumpLayer(-1)),
    mk(null, 'Lag ▶', 'Til neste lag', () => simJumpLayer(1)),
    mk(null, '⏹ Ferdig', 'Avslutt simuleringen og vis hele tegningen', simStop),
  );
  const st = document.createElement('p');
  st.id = 'sim-status';
  st.className = 'muted sim-status no-i18n';
  st.textContent = tr('Trykk ▶ for å se plottet bli tegnet.');
  const wrap = document.createElement('div');
  wrap.append(row, st);
  return wrap;
}

// ---------------------------------------------------------------- visning, zoom og bildeverktøy
// Zoom/flytt forhåndsvisningen (to fingre, musehjul eller knapper), flytt/zoom selve bildet,
// og viskelær som maler bort deler av bildet før det går til generatorene.
const view = { zoom: 1, panX: 0, panY: 0, locked: false };
const clampZoom = (z) => (view.locked ? view.zoom : Math.max(0.5, Math.min(24, z)));
let tool = 'view'; // 'view' | 'image' | 'erase' | 'restore' | 'erase-lines' | 'erase-whole' | 'tone-up' | 'tone-down' | 'tone-erase' | 'nodes'
const TONE_TOOLS = new Set(['tone-up', 'tone-down', 'tone-erase']);
const toneTool = () => TONE_TOOLS.has(tool);
let brushCursor = null; // [xMm, yMm]
let redrawQueued = false;

function requestRedraw() {
  if (redrawQueued || !p5inst) return;
  redrawQueued = true;
  requestAnimationFrame(() => {
    redrawQueued = false;
    p5inst.redraw();
  });
}

/** Skjerm <-> mm. Uten zoom er arket sentrert med 28 px luft rundt (10 på mobil). */
function viewTransform() {
  const p = p5inst;
  const paper = result?.paper;
  if (!p || !paper) return { s: 1, ox: 0, oy: 0 };
  const pad = document.body.classList.contains('compact') ? 10 : 28;
  const s0 = Math.min((p.width - pad * 2) / paper.widthMm, (p.height - pad * 2) / paper.heightMm);
  const ox0 = (p.width - paper.widthMm * s0) / 2;
  const oy0 = (p.height - paper.heightMm * s0) / 2;
  return { s: s0 * view.zoom, ox: ox0 * view.zoom + view.panX, oy: oy0 * view.zoom + view.panY };
}

const screenToMm = (x, y) => {
  const t = viewTransform();
  return [(x - t.ox) / t.s, (y - t.oy) / t.s];
};

function zoomViewAt(fx, fy, newZoom) {
  if (view.locked) return hintZoomLock();
  const z = clampZoom(newZoom);
  view.panX = fx - ((fx - view.panX) * z) / view.zoom;
  view.panY = fy - ((fy - view.panY) * z) / view.zoom;
  view.zoom = z;
  updateZoomLabel();
  requestRedraw();
}

/** Låst zoom: musehjul, knip, taster og zoomknapper gjør ingenting. Arket kan fortsatt flyttes. */
function setZoomLock(on) {
  view.locked = on;
  const b = document.getElementById('btn-zoom-lock');
  b.textContent = on ? '🔒 Zoom låst' : '🔓 Lås zoom';
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  for (const id of ['btn-zoom-out', 'btn-zoom-in', 'btn-zoom-fit', 'btn-zoom-page']) document.getElementById(id).disabled = on;
}

/** Noen prøver å zoome mens zoomen er låst: låseknappen blinker, så det er lett å se hvorfor ingenting skjer. */
function hintZoomLock() {
  const b = document.getElementById('btn-zoom-lock');
  if (b.classList.contains('hint')) return;
  b.classList.add('hint');
  setTimeout(() => b.classList.remove('hint'), 700);
}

function resetView() {
  if (view.locked) return hintZoomLock();
  view.zoom = 1;
  view.panX = 0;
  view.panY = 0;
  updateZoomLabel();
  requestRedraw();
}

/** Zoomer så selve tegningen (alle linjer) fyller visningen. */
function fitToDrawing() {
  if (view.locked) return hintZoomLock();
  if (!result || !p5inst) return;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const l of result.layers) {
    for (const pl of l.polylines) {
      for (const [x, y] of pl) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (!(x1 > x0 && y1 > y0)) return resetView();
  // Grunnskala (zoom 1) og ønsket skala med litt luft
  view.zoom = 1;
  view.panX = 0;
  view.panY = 0;
  const t = viewTransform();
  const pad = 24;
  const want = Math.min((p5inst.width - pad * 2) / (x1 - x0), (p5inst.height - pad * 2) / (y1 - y0));
  const z = Math.max(0.5, Math.min(24, want / t.s));
  view.zoom = z;
  // Midten av tegningen i sentrum av visningen
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  view.panX = p5inst.width / 2 - (t.ox + cx * t.s) * z;
  view.panY = p5inst.height / 2 - (t.oy + cy * t.s) * z;
  updateZoomLabel();
  requestRedraw();
}

/**
 * «Pass inn i margene»: hele designet blir så stort det kan være uten at noe kuttes ved margen.
 * Bruker de vanlige innstillingene for plassering, så det kan angres og finjusteres i panelet.
 * Noen algoritmer regner tegningen ut på nytt i den nye størrelsen, så målingen gjentas et par ganger.
 */
let fittingMargins = false;
async function fitToMargins() {
  if (fittingMargins || !rawResult?.fit) return;
  fittingMargins = true;
  const btn = document.getElementById('btn-fit-margins');
  btn.disabled = true;
  let changed = false;
  try {
    for (let round = 0; round < 4 && rawResult?.fit; round++) {
      if (!fitOnce(round === 0)) break;
      changed = true;
      await recompute();
    }
  } finally {
    fittingMargins = false;
    btn.disabled = false;
  }
  if (changed) {
    buildGeneratorPanel();
    recordNow();
    updateHistoryButtons();
  }
  flashStage(changed ? 'Designet er passet inn i margene. Angre henter det tilbake.' : 'Designet ligger allerede innenfor margene.');
}

/** Én runde: setter nye innstillinger, og sier om noe ble endret. */
function fitOnce(first) {
  syncActiveLayer();
  const fit = rawResult.fit;
  const globals = { ...(first && stackUsesImage() && currentImage ? fitImage(state.globals) : null), ...fitShape(fit, state.globals) };
  for (const [k, v] of Object.entries(globals)) setGlobal(k, v);
  const entries = state.stack.length > 1 ? enabledStack() : [{ generatorId: state.generatorId, params: currentParams() }];
  const placed = fitPlacement(fit, entries.map((e) => ({ ...defaultParams(getGenerator(e.generatorId)), ...e.params })));
  placed?.forEach((p, i) => {
    Object.assign(entries[i].params, p);
    if (entries[i] === state.stack[state.activeLayer]) Object.assign(currentParams(), p);
    for (const k of Object.keys(p)) setKey(state.userSet, entries[i].generatorId, k, true);
  });
  return !!placed || Object.keys(globals).length > 0;
}

function updateZoomLabel() {
  const el = document.getElementById('zoom-level');
  if (el) el.textContent = `${Math.round(view.zoom * 100)} %`;
}

// Originalbildene til «Gamle naturplansjer», hentet første gang de skal vises
const plateImages = new Map();
function plateImageFor(src) {
  if (!plateImages.has(src)) {
    const img = new Image();
    img.onload = () => requestRedraw();
    img.src = globalThis.__PP_PLATES__?.[src] || src;
    plateImages.set(src, img);
  }
  const img = plateImages.get(src);
  return img.complete && img.naturalWidth ? img : null;
}
/** Tegner originalen der strekene ligger. `corners` er bildets hjørner på arket: oppe til venstre, oppe til høyre, nede til venstre. */
function drawPlateBehind(ctx, plate, paper) {
  const img = plateImageFor(plate.src);
  if (!img) return;
  const [[ax, ay], [bx, by], [cx, cy]] = plate.corners;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, paper.widthMm, paper.heightMm);
  ctx.clip();
  ctx.globalAlpha = 0.45;
  ctx.transform((bx - ax) / img.naturalWidth, (by - ay) / img.naturalWidth, (cx - ax) / img.naturalHeight, (cy - ay) / img.naturalHeight, ax, ay);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

const imageToolActive = () => tool !== 'view' && !!currentImage && stackUsesImage();
/** Verktøyene viser bildet av seg selv. Slås det av mens et verktøy er i bruk, er det av til «Visning» velges. */
let imageOffInTool = false;
const imageShown = () => (imageToolActive() ? !imageOffInTool : !!state.globals.showImageUnderlay);
function toggleImageShown() {
  const on = !imageShown();
  imageOffInTool = !on && imageToolActive();
  setGlobal('showImageUnderlay', on);
  saveState();
  syncViewToggles();
  requestRedraw();
}

// --- viskelær
const eraser = {
  mask: null,
  canvas: null, // rød markering av visket område (bildets piksler)
  last: null, // siste strøk: { mask, cut, prev }
  version: 0,
  cache: null,
  paperCache: null,
  paperCanvas(g) {
    // Visket område tegnet i papirfargen, så underlaget viser resultatet
    const col = PAPER_BACKGROUNDS[g.paperBackground] || '#ffffff';
    if (this.paperCache && this.paperCache.version === this.version && this.paperCache.col === col) return this.paperCache.canvas;
    const c = document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const x = c.getContext('2d');
    x.drawImage(this.canvas, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, c.width, c.height);
    this.paperCache = { version: this.version, col, canvas: c };
    return c;
  },
};

function resetEraser() {
  if (!currentImage) return;
  cut.added = null;
  eraser.mask = createMask(currentImage.width, currentImage.height);
  eraser.canvas = document.createElement('canvas');
  eraser.canvas.width = currentImage.width;
  eraser.canvas.height = currentImage.height;
  eraser.last = { mask: packMask(eraser.mask.data), cut: null, keep: cut.keep, prev: null };
  eraser.version++;
  eraser.cache = null;
  updateEraserButtons();
}

/** Bildet slik generatorene ser det: visket område er hvitt, og penselen har forsterket eller dempet. */
function effectiveImage() {
  const img = currentImage;
  const base = erasedImage(img);
  if (!tone.mask || tone.mask.count === 0 || tone.mask.imgW !== img.width || tone.mask.imgH !== img.height) return base;
  if (!tone.cache || tone.cache.version !== tone.version || tone.cache.baseId !== base.id) {
    tone.cache = {
      version: tone.version,
      baseId: base.id,
      image: { id: `${base.id}:pensel${tone.version}`, data: applyTone(base.data, img.width, img.height, tone.mask), width: img.width, height: img.height, brush: { w: tone.mask.w, h: tone.mask.h, data: tone.mask.data.slice() } },
    };
  }
  return tone.cache.image;
}

function erasedImage(img) {
  if (!eraser.mask || eraser.mask.count === 0) return { id: img.id, data: img.data, width: img.width, height: img.height };
  if (!eraser.cache || eraser.cache.version !== eraser.version || eraser.cache.imgId !== img.id) {
    eraser.cache = {
      version: eraser.version,
      imgId: img.id,
      image: { id: `${img.id}:visket${eraser.version}`, data: applyMask(img.data, eraser.mask), width: img.width, height: img.height },
    };
  }
  return eraser.cache.image;
}

// --- pensel som forsterker eller demper (Urtica 25. des.). Masken følger bildet, også når algoritmen byttes.
const tone = { mask: null, cov: null, canvas: null, last: null, version: 0, cache: null, overlayVersion: -1 };
const toneSizeMm = () => state.globals.toneSizeMm ?? 10;
const toneStrength = () => state.globals.toneStrength ?? 0.5;
const toneSoftness = () => state.globals.toneSoftness ?? 0.6;

function resetTone() {
  if (!currentImage) return;
  tone.mask = createToneMask(currentImage.width, currentImage.height);
  tone.cov = new Float32Array(tone.mask.data.length);
  tone.canvas = document.createElement('canvas');
  tone.canvas.width = tone.mask.w;
  tone.canvas.height = tone.mask.h;
  tone.last = { mask: packMask(tone.mask.data), prev: null };
  tone.version++;
  tone.cache = null;
  updateToneButtons();
}

function toneOverlay() {
  if (tone.overlayVersion !== tone.version) {
    tone.canvas.getContext('2d').putImageData(new ImageData(toneOverlayPixels(tone.mask), tone.mask.w, tone.mask.h), 0, 0);
    tone.overlayVersion = tone.version;
  }
  return tone.canvas;
}

function paintToneAt(aMm, bMm, snap, pressure = 1) {
  if (!result || !currentImage || !tone.mask) return;
  const { b, g } = imageFrame();
  const A = mmToImagePx(aMm[0], aMm[1], currentImage.width, currentImage.height, b, g);
  const B = mmToImagePx(bMm[0], bMm[1], currentImage.width, currentImage.height, b, g);
  const r = (toneSizeMm() / 2) * (A.pxPerMmX + A.pxPerMmY) / 2;
  const mode = tool === 'tone-down' ? 'down' : tool === 'tone-erase' ? 'erase' : 'up';
  paintTone(tone.mask, tone.cov, snap, A.x, A.y, B.x, B.y, r, { mode, strength: toneStrength(), softness: toneSoftness(), pressure });
  tone.version++;
}

/** Malingen er endret: tas vare på, så den kan angres både her og øverst. */
function keepToneStroke() {
  tone.last = addStroke(tone.last, { mask: packMask(tone.mask.data) });
  updateToneButtons();
  updateHistoryButtons();
}
function showToneStroke(stroke) {
  tone.last = stroke;
  unpackMask(stroke.mask, tone.mask.data);
  countTone(tone.mask);
  tone.version++;
  updateToneButtons();
}

function toneUndo() {
  if (!tone.last?.prev) return;
  showToneStroke(tone.last.prev);
  updateHistoryButtons();
  requestRedraw();
  scheduleRecompute();
}

function toneClear() {
  if (!tone.mask || tone.mask.count === 0) return;
  tone.mask.data.fill(0);
  tone.mask.count = 0;
  tone.version++;
  keepToneStroke();
  requestRedraw();
  scheduleRecompute();
}

function updateToneButtons() {
  const u = document.getElementById('btn-tone-undo');
  const c = document.getElementById('btn-tone-clear');
  if (u) u.disabled = !tone.last?.prev;
  if (c) c.disabled = !tone.mask || tone.mask.count === 0;
}

/** Tegner maskecanvaset på nytt fra masken (etter angre/nullstill). */
function rebuildEraserCanvas() {
  const { width: W, height: H, data } = eraser.mask;
  const id = new ImageData(W, H);
  for (let i = 0; i < data.length; i++) {
    if (data[i]) {
      id.data[i * 4] = 230;
      id.data[i * 4 + 1] = 40;
      id.data[i * 4 + 2] = 40;
      id.data[i * 4 + 3] = 255;
    }
  }
  eraser.canvas.getContext('2d').putImageData(id, 0, 0);
}

const brushMm = () => state.globals.eraserSizeMm ?? 6;

function paintAt(aMm, bMm, value) {
  if (!result || !currentImage || !eraser.mask) return;
  const { b, g } = imageFrame();
  const A = mmToImagePx(aMm[0], aMm[1], currentImage.width, currentImage.height, b, g);
  const B = mmToImagePx(bMm[0], bMm[1], currentImage.width, currentImage.height, b, g);
  const rx = (brushMm() / 2) * A.pxPerMmX;
  const ry = (brushMm() / 2) * A.pxPerMmY;
  paintSegment(eraser.mask, A.x, A.y, B.x, B.y, rx, ry, value);
  const ctx = eraser.canvas.getContext('2d');
  ctx.save();
  ctx.globalCompositeOperation = value ? 'source-over' : 'destination-out';
  ctx.strokeStyle = 'rgb(230,40,40)';
  ctx.fillStyle = 'rgb(230,40,40)';
  ctx.lineCap = 'round';
  ctx.lineWidth = rx + ry;
  ctx.beginPath();
  ctx.moveTo(A.x, A.y);
  ctx.lineTo(B.x + 0.01, B.y);
  ctx.stroke();
  ctx.restore();
  eraser.version++;
}

let nodeTool = null; // «✥ Flytt noder», lages i bindStageTools
const lineEraseHistory = []; // { marks, frames }
/** Viskemerkene nå, og hvor motivet ligger, så de kan hentes fram igjen også etter at motivet er flyttet. */
const erasedNow = () => ({ marks: (state.globals.eraseMarks || []).slice(), frames: rawResult?.fit?.frames });
function restoreErased({ marks, frames }) {
  const follow = followFrames(frames, rawResult?.fit?.frames);
  state.globals.eraseMarks = follow ? followMarks(marks, follow) : marks;
}

/**
 * Viskede partier, felt med eget fyll og egne tråder følger motivet: er papiret byttet eller snudd, eller designet flyttet, dreid
 * eller skalert siden sist, flyttes de etter. handFrames sier hvor motivet lå, og lagres sammen med dem, så
 * «Angre» får med begge. Gir true når tegningen må regnes ut på nytt.
 */
function followDesign() {
  const g = state.globals;
  const frames = rawResult?.fit?.frames;
  if (!frames) return false;
  const threaded = enabledStack().map((e, k) => [e, k]).filter(([e]) => e.generatorId === 'connectedSketch' && e.params?.threadEdits);
  if (!g.eraseMarks?.length && !g.lineEdits?.length && !g.areaFills?.length && !threaded.length) {
    delete g.handFrames;
    return false;
  }
  const before = snapState();
  const was = g.handFrames;
  g.handFrames = frames;
  const follow = followFrames(was, frames);
  if (follow && g.eraseMarks?.length) g.eraseMarks = followMarks(g.eraseMarks, follow);
  if (follow && g.lineEdits?.length) g.lineEdits = followLineEdits(g.lineEdits, follow);
  let again = false;
  if (follow && stageSel?.mm) stageSel.mm = follow(stageSel.mm).at;
  if (follow && g.areaFills?.length) {
    // Feltene finnes igjen med et punkt inni dem, og fylles i pipelinen
    g.areaFills = followAreas(g.areaFills, follow);
    again = true;
  }
  for (const [e, k] of threaded) {
    const move = followFrames(was, frames, `raw:${k}:connectedSketch`);
    if (!move) continue;
    const at = (q) => q && move(q).at;
    e.params.threadEdits = parseThreadEdits(e.params.threadEdits).map((t) => formatThreadEdit({ ...t, a: at(t.a), b: at(t.b), via: at(t.via) })).join(';');
    if (e === state.stack[state.activeLayer]) currentParams().threadEdits = e.params.threadEdits;
    again = true;
  }
  if (history.last === before) history.last = snapState(); // ikke et eget steg å angre
  return again;
}

/** En annen tegning er hentet fram: «Angre» i viskelæret gjelder ikke strøk fra den forrige. */
function forgetLineErase() {
  lineEraseHistory.length = 0;
  updateEraserButtons();
}
const lineTool = () => tool === 'erase-lines' || tool === 'erase-whole';

function addEraseMark(mm, refresh = true) {
  const marks = (state.globals.eraseMarks ||= []);
  state.globals.handFrames ||= rawResult?.fit?.frames;
  const whole = tool === 'erase-whole';
  // Klikk for hele linjer: liten treffsone (minst 1,5 mm) så det er lett å treffe én linje
  const r = whole ? Math.max(0.75, brushMm() / 4) : brushMm() / 2;
  marks.push([Number(mm[0].toFixed(2)), Number(mm[1].toFixed(2)), Number(r.toFixed(2)), whole ? 1 : 0]);
  if (refresh) refreshAfterErase();
}

function refreshAfterErase() {
  deriveResult();
  applyPenColors();
  updateStats();
  updateEraserButtons();
  requestRedraw();
}

function lineEraseUndo() {
  const prev = lineEraseHistory.pop();
  if (!prev) return;
  restoreErased(prev);
  refreshAfterErase();
  saveState();
}

function lineEraseClear() {
  if (!state.globals.eraseMarks?.length) return;
  lineEraseHistory.push(erasedNow());
  state.globals.eraseMarks = [];
  refreshAfterErase();
  saveState();
}

/**
 * «✂ Fjern bakgrunn» (Urtica 27. des.): motivet finnes av seg selv, og alt rundt viskes bort med viskelærets maske.
 * cut.added er pikslene knappen selv visket bort, så et nytt trykk gir akkurat dem tilbake.
 */
const cut = { added: null, keep: 0.5 }; // keep: «Behold lyse partier», 0–1
function cutBackgroundOn() {
  if (!cut.added || !eraser.mask || cut.added.length !== eraser.mask.data.length) return false;
  const m = eraser.mask.data;
  for (let i = 0; i < m.length; i++) if (cut.added[i] && m[i]) return true;
  cut.added = null; // angret eller nullstilt
  return false;
}
function backgroundToCut() {
  const found = findBackground(currentImage, cut.keep);
  if (found.ok) return found.data;
  flashStage(found.reason === 'busy' ? 'Bakgrunnen er for urolig til å fjernes automatisk. Bruk «Viskelær» i stedet.' : 'Fant ikke noe motiv mot en jevn bakgrunn. Bruk «Viskelær» i stedet.');
  return null;
}
function showCutKeep(value = cut.keep) {
  const el = document.getElementById('cut-keep');
  const percent = Math.round(value * 100);
  el.value = percent;
  el.style.setProperty('--fill', `${percent}%`);
  document.getElementById('cut-keep-out').textContent = `${percent} %`;
}
/** «Behold lyse partier»: bare det som blir annerledes, endres, så det som er rettet for hånd, står. */
function changeCutKeep(keep) {
  cut.keep = keep;
  if (!currentImage || !eraser.mask || !cutBackgroundOn()) return;
  const next = backgroundToCut();
  if (!next) return;
  const m = eraser.mask.data;
  const was = cut.added;
  const added = was.slice();
  for (let i = 0; i < m.length; i++) {
    if (was[i] && !next[i]) m[i] = added[i] = 0;
    else if (!was[i] && next[i] && !m[i]) m[i] = added[i] = 1;
  }
  cut.added = added;
  recount(eraser.mask);
  rebuildEraserCanvas();
  eraser.version++;
  keepEraserStroke();
  requestRedraw();
  scheduleRecompute();
  saveState();
}
function toggleCutBackground() {
  if (!currentImage || !eraser.mask) return;
  const m = eraser.mask.data;
  const wasOn = cutBackgroundOn();
  let added = null;
  if (!wasOn) {
    added = backgroundToCut();
    if (!added) return;
    for (let i = 0; i < m.length; i++) if (m[i]) added[i] = 0;
  }
  if (wasOn) {
    for (let i = 0; i < m.length; i++) if (cut.added[i]) m[i] = 0;
    cut.added = null;
  } else {
    for (let i = 0; i < m.length; i++) if (added[i]) m[i] = 1;
    cut.added = added;
  }
  recount(eraser.mask);
  rebuildEraserCanvas();
  eraser.version++;
  keepEraserStroke();
  flashStage(wasOn ? 'Bakgrunnen er tilbake.' : 'Bakgrunnen er fjernet. Trykk igjen for å få den tilbake.');
  requestRedraw();
  scheduleRecompute();
  saveState();
}

/** Masken er endret: tas vare på, så den kan angres både her og øverst. */
function keepEraserStroke() {
  eraser.last = addStroke(eraser.last, { mask: packMask(eraser.mask.data), cut: cut.added, keep: cut.keep });
  updateEraserButtons();
  updateHistoryButtons();
}
function showEraserStroke(stroke) {
  eraser.last = stroke;
  cut.added = stroke.cut;
  cut.keep = stroke.keep;
  showCutKeep();
  unpackMask(stroke.mask, eraser.mask.data);
  recount(eraser.mask);
  rebuildEraserCanvas();
  eraser.version++;
  updateEraserButtons();
}

function eraserUndo() {
  if (lineTool()) return lineEraseUndo();
  if (!eraser.last?.prev) return;
  showEraserStroke(eraser.last.prev);
  updateHistoryButtons();
  requestRedraw();
  scheduleRecompute();
}

/** Viskelæret krymper området (Urtica 25. des.): bildet beskjæres til det som ikke er visket bort. */
function eraserShrink() {
  if (lineTool() || !eraser.mask || eraser.mask.count === 0 || !currentImage) return;
  const { width: W, height: H, data } = eraser.mask;
  const g = state.globals;
  const l0 = Math.floor((W * (g.cropLeftPct || 0)) / 100), r0 = W - Math.floor((W * (g.cropRightPct || 0)) / 100);
  const t0 = Math.floor((H * (g.cropTopPct || 0)) / 100), b0 = H - Math.floor((H * (g.cropBottomPct || 0)) / 100);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = t0; y < b0; y++)
    for (let x = l0; x < r0; x++) {
      if (data[y * W + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  if (x1 < 0) return;
  const pct = (v) => Math.max(0, Math.min(45, Math.round(v * 2) / 2));
  if (g.linkCrop) setGlobal('linkCrop', false);
  setGlobal('cropLeftPct', pct((x0 / W) * 100));
  setGlobal('cropRightPct', pct(((W - 1 - x1) / W) * 100));
  setGlobal('cropTopPct', pct((y0 / H) * 100));
  setGlobal('cropBottomPct', pct(((H - 1 - y1) / H) * 100));
  saveState();
  requestRedraw();
  scheduleRecompute();
}

function eraserClear() {
  if (lineTool()) return lineEraseClear();
  if (!eraser.mask || eraser.mask.count === 0) return;
  eraser.mask.data.fill(0);
  eraser.mask.count = 0;
  rebuildEraserCanvas();
  eraser.version++;
  keepEraserStroke();
  requestRedraw();
  scheduleRecompute();
}

function updateEraserButtons() {
  const cutBtn = document.getElementById('btn-cut-background');
  if (cutBtn) {
    const on = cutBackgroundOn();
    cutBtn.setAttribute('aria-pressed', String(on));
    cutBtn.classList.toggle('on', on);
    document.getElementById('stage-tools').classList.toggle('has-cut', on);
  }
  const u = document.getElementById('btn-erase-undo');
  const c = document.getElementById('btn-erase-clear');
  if (lineTool()) {
    const k = document.getElementById('btn-erase-shrink');
    if (k) k.hidden = true;
    if (u) u.disabled = !lineEraseHistory.length;
    if (c) c.disabled = !state.globals.eraseMarks?.length;
    return;
  }
  if (u) u.disabled = !eraser.last?.prev;
  if (c) c.disabled = !eraser.mask || eraser.mask.count === 0;
  const k = document.getElementById('btn-erase-shrink');
  if (k) {
    k.hidden = false;
    k.disabled = !eraser.mask || eraser.mask.count === 0;
  }
}

/** Glidebryterne for viskelær og pensel viser det som gjelder, også etter «Angre» og når et oppsett hentes. */
const brushSliders = [];
const showBrushSizes = () => brushSliders.forEach((show) => show());

/** Styrke, størrelse og myk kant for penselen, og angre/fjern alt. */
function bindToneControls() {
  const sliders = [
    ['tone-size', 'toneSizeMm', toneSizeMm, (v) => `${v} mm`],
    ['tone-strength', 'toneStrength', toneStrength, (v) => `${Math.round(v * 100)} %`],
    ['tone-soft', 'toneSoftness', toneSoftness, (v) => `${Math.round(v * 100)} %`],
  ];
  for (const [id, key, get, fmt] of sliders) {
    const el = document.getElementById(id);
    const out = document.getElementById(`${id}-out`);
    if (!el) continue;
    const fill = () => el.style.setProperty('--fill', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
    const show = () => {
      el.value = get();
      out.textContent = fmt(get());
      fill();
    };
    show();
    brushSliders.push(show);
    el.addEventListener('input', () => {
      fill();
      state.globals[key] = parseFloat(el.value);
      out.textContent = fmt(parseFloat(el.value));
      saveState();
      requestRedraw();
    });
  }
  document.getElementById('btn-tone-undo')?.addEventListener('click', toneUndo);
  document.getElementById('btn-tone-clear')?.addEventListener('click', toneClear);
  updateToneButtons();
}

function setTool(t) {
  tool = t;
  threadRelink = false;
  if (t === 'view') imageOffInTool = false;
  if (t === 'light') openLight();
  for (const b of document.querySelectorAll('#stage-tools [data-tool], #brush-box [data-tool], #zoom-box [data-tool]')) b.classList.toggle('on', b.dataset.tool === t);
  document.getElementById('stage-tools').dataset.tool = t;
  document.getElementById('canvas-holder')?.classList.toggle('knot-cursor', t === 'knot' || t === 'pith' || t === 'bark' || t === 'light');
  brushCursor = null;
  nodeTool?.reset();
  updateEraserButtons();
  if (woodPhotoOn()) updateWoodTools();
  requestRedraw();
}

/** Keltiske knuter med rutenett: kryssene kan slås av og på ved å trykke på arket. */
/** Knappene «▶ Simuler», «⇢ Luft», «• Noder», «🖼 Vis bildet», «Én linje» og «Én farge» på tegningen viser om valgene er på. */
const VIEW_TOGGLES = { 'btn-show-travel': 'showPenUpTravel', 'btn-show-nodes': 'showNodes' };
function syncViewToggles() {
  // Nodene vises ikke under simuleringen, og linjen med pause, spoling og fart trengs bare da
  const sim = simActive();
  document.getElementById('btn-show-nodes').disabled = sim;
  document.getElementById('stage-tools').classList.toggle('has-sim', sim);
  if (sim) {
    const at = document.getElementById('sim-progress');
    at.value = state.globals.playbackProgress ?? 100;
    at.style.setProperty('--fill', `${at.value}%`);
    document.getElementById('sim-speed').value = String(state.globals.simSpeed ?? 30);
  }
  const shown = Object.entries(VIEW_TOGGLES).map(([id, key]) => [id, !!state.globals[key]]);
  for (const [id, on] of [...shown, ['btn-stage-sim', sim], ['btn-show-image', imageShown()], ['btn-one-line', oneLineOn(state.globals)], ['btn-one-color', !!state.globals.singleColor]]) {
    const b = document.getElementById(id);
    if (!b || b.getAttribute('aria-pressed') === String(on)) continue;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}

// ---------------------------------------------------------------- tråder i «Sammenhengende skisse»
// Trådene mellom fargeklattene vises stiplet, og kan beholdes, flyttes (dra), kobles om eller fjernes.
let threadSel = null; // { L, a, b } for valgt tråd
let threadRelink = false; // venter på trykk på en annen klatt
let threadDrag = null; // [x, y] i mm mens en tråd dras
const threadsEditable = () => currentGenerator().meta.id === 'connectedSketch' && !!result;
function allThreads() {
  const out = [];
  for (const l of result?.layers || []) for (const t of l.threads || []) out.push({ ...t, color: l.color, layerName: l.name, layerIndex: l.layerIndex });
  return out;
}
const sameThread = (t, q) => q && t.L === q.L && ((dist2(t.a, q.a) < 36 && dist2(t.b, q.b) < 36) || (dist2(t.a, q.b) < 36 && dist2(t.b, q.a) < 36));
function dist2(p, q) {
  return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
}
function selectedThread() {
  return threadSel ? allThreads().find((t) => sameThread(t, threadSel)) || null : null;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function threadAt(mm, tolMm) {
  let best = null, bd = tolMm;
  for (const t of allThreads()) {
    for (let i = 1; i < t.path.length; i++) {
      const d = segDist(mm, t.path[i - 1], t.path[i]);
      if (d < bd) { bd = d; best = t; }
    }
  }
  return best;
}
/** Lagrer en endring for tråden (act: move, remove, relink, keep, eller reset for å ta den bort). */
function editThread(t, act, extra = {}) {
  if (!t) return;
  const params = currentParams();
  const list = String(params.threadEdits || '').split(';').filter(Boolean).filter((txt) => {
    const e = parseThreadEdits(txt)[0];
    return !e || !sameThread(e, t);
  });
  if (act !== 'reset') list.push(formatThreadEdit({ L: t.L, a: t.a, b: t.b, act, ...extra }));
  params.threadEdits = list.join(';');
  setKey(state.userSet, currentGenerator().meta.id, 'threadEdits', true);
  recordNow();
  if (act === 'remove') threadSel = null;
  threadRelink = false;
  scheduleRecompute();
  updateThreadTools();
}
function updateThreadTools() {
  const info = document.getElementById('thread-info');
  if (!info) return;
  const t = selectedThread();
  const edits = parseThreadEdits(currentParams().threadEdits || '');
  info.textContent = threadRelink
    ? tr('Trykk på klatten tråden skal kobles til.')
    : t
      ? `${tr('Valgt tråd:')} ${tr(t.layerName)}, ${t.lengthMm} mm`
      : tr('Trykk på en stiplet tråd for å velge den, eller dra den dit den skal gå.');
  for (const id of ['btn-thread-keep', 'btn-thread-relink', 'btn-thread-remove', 'btn-thread-layer']) {
    const b = document.getElementById(id);
    if (b) b.disabled = !t;
  }
  const reset = document.getElementById('btn-thread-reset');
  if (reset) reset.disabled = !t || !t.edit;
  const clear = document.getElementById('btn-thread-clear');
  if (clear) clear.disabled = !edits.length;
}

/** Liste i panelet: hvert lag med trådene sine, lengder, og om laget er én sammenhengende linje. */
function updateThreadBox() {
  let box = document.getElementById('thread-box');
  const layers = threadsEditable() ? (result?.layers || []).filter((l) => l.threads) : [];
  if (!layers.length) {
    if (box) box.remove();
    return;
  }
  if (!box) {
    box = document.createElement('div');
    box.id = 'thread-box';
    box.className = 'paint-key thread-box';
    document.getElementById('gen-params')?.after(box);
  }
  box.innerHTML = '';
  const h = document.createElement('div');
  h.className = 'param-heading';
  h.textContent = tr('Tråder mellom klattene');
  box.append(h);
  const ul = document.createElement('ul');
  for (const l of layers) {
    const li = document.createElement('li');
    const sw = document.createElement('i');
    sw.className = 'swatch';
    sw.style.background = l.color;
    const name = document.createElement('b');
    name.textContent = ` ${tr(l.name)} `;
    const ok = l.polylines.length === 1;
    const total = Math.round(l.threads.reduce((a, t) => a + t.lengthMm, 0));
    const txt = document.createElement('span');
    txt.textContent = ok
      ? tr(`én sammenhengende linje, ${l.threads.length} tråder, ${total} mm`)
      : tr('henger ikke sammen');
    if (!ok) txt.className = 'warn';
    li.append(sw, name, txt);
    if (l.droppedPatches?.length) {
      const d = document.createElement('span');
      d.className = 'muted';
      d.textContent = ` · ${tr(`${l.droppedPatches.length} klatter tatt ut`)}`;
      li.append(d);
    }
    const sub = document.createElement('div');
    sub.className = 'thread-list';
    l.threads.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'link';
      const tag = t.edit === 'move' ? ' ✎' : t.edit === 'relink' ? ' ⇄' : t.edit === 'keep' ? ' ✓' : '';
      b.textContent = `${i + 1}: ${t.lengthMm} mm${tag}`;
      if (sameThread(t, threadSel)) b.classList.add('on');
      b.addEventListener('click', () => {
        threadSel = { L: t.L, a: t.a, b: t.b };
        threadRelink = false;
        setTool('threads');
        updateThreadTools();
        updateThreadBox();
      });
      sub.append(b);
    });
    li.append(sub);
    ul.append(li);
  }
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = tr('Trykk «🧵 Tråder» på tegningen for å se trådene stiplet. Velg en tråd for å beholde, flytte, koble om eller fjerne den.');
  box.append(ul, explainBox(note));
}

/** «Forstør og flytt bildet» øverst i panelet for algoritmer som har meta.zoomInPanel. Samme verdier som under «Bildejustering». */
const zoomControls = new Map();
const ZOOM_FIELDS = { zoom: 'Forstør bildet (ganger)', offsetXMm: 'Flytt bildet sidelengs (mm)', offsetYMm: 'Flytt bildet opp/ned (mm)' };
function updateZoomBox() {
  const old = document.getElementById('zoom-box');
  if (!currentGenerator().meta.zoomInPanel || !currentImage) {
    old?.remove();
    zoomControls.clear();
    return;
  }
  if (old) return;
  const box = document.createElement('div');
  box.id = 'zoom-box';
  box.className = 'brush-box';
  const h = document.createElement('div');
  h.className = 'param-heading';
  h.textContent = 'Forstør og flytt bildet';
  box.append(h);
  for (const [key, label] of Object.entries(ZOOM_FIELDS)) {
    const def = { ...IMAGE_SECTION.params.find((d) => d.key === key), label };
    const ctrl = buildControl(def, () => state.globals[key], (v) => {
      globalControls.get(key)?._set(v); // samme glidebryter under «Bildejustering»
      onGlobalChange(key, v);
    });
    zoomControls.set(key, ctrl);
    box.append(ctrl);
  }
  const row = document.createElement('div');
  row.className = 'brush-row';
  const drag = document.createElement('button');
  drag.type = 'button';
  drag.dataset.tool = 'image';
  drag.textContent = 'Flytt bildet';
  drag.classList.toggle('on', tool === 'image');
  drag.addEventListener('click', () => setTool(tool === 'image' ? 'view' : 'image'));
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Vis hele bildet';
  reset.addEventListener('click', () => {
    setGlobal('zoom', 1);
    setGlobal('offsetXMm', 0);
    setGlobal('offsetYMm', 0);
    scheduleRecompute();
  });
  row.append(drag, reset);
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = 'Motivet blir større og får flere kryss, og det som havner utenfor tegneområdet, blir ikke med. Med «Flytt bildet» kan bildet dras rett på arket, og klyping eller musehjul forstørrer det.';
  box.append(row, explainBox(note));
  document.getElementById('gen-params')?.before(box);
}

// ---------------------------------------------------------------- lyskilden: en sol som dras på arket
/** Hvor lyset bestemmes: i mønsteret (core/light.js), i «Avansert skyggelegging», eller null når ingen av dem kan brukes nå. */
function lightHome() {
  if (!result) return null;
  if (hasOwnShade(currentGenerator().meta, currentParams())) return { own: true, p: currentParams(), deg: 'lightDeg', height: 'lightHeightDeg' };
  return advOn(state.globals) && !advUsesImage(state.globals) ? { own: false, p: state.globals, deg: 'advLightDeg', height: 'advLightHeightDeg' } : null;
}
/** Midten av arket er rett mot arket. Jo lenger ut, jo lavere står lyset. */
function lightRing() {
  const b = result.paper.boundsMm;
  return { x: b.x + b.w / 2, y: b.y + b.h / 2, r: Math.min(b.w, b.h) * 0.48 };
}
function openLight() {
  const home = lightHome();
  if (!home) return;
  if (home.own && currentParams().shade === 'none' && (!advOn(state.globals) || advUsesImage(state.globals))) {
    currentParams().shade = 'form';
    setKey(state.userSet, currentGenerator().meta.id, 'shade', true);
    endLight();
  }
  showLightInfo();
}
function showLightInfo() {
  const info = document.getElementById('light-info');
  const { p, deg, height } = lightHome();
  if (info) info.textContent = `${Math.round(p[deg])}°, ${tr('høyde')} ${Math.round(p[height])}°`;
}
function moveLight([x, y]) {
  const c = lightRing();
  const [dx, dy] = [x - c.x, y - c.y];
  const far = Math.min(1, Math.hypot(dx, dy) / c.r);
  const { own, p, deg, height } = lightHome();
  if (far > 0.02) p[deg] = (Math.round((Math.atan2(dx, -dy) * 180) / Math.PI) + 360) % 360;
  p[height] = Math.max(5, Math.min(90, Math.round((Math.acos(far) * 180) / Math.PI)));
  if (own) for (const key of ['lightDeg', 'lightHeightDeg']) setKey(state.userSet, currentGenerator().meta.id, key, true);
  // Skjelettene fra plansjer har originalens skygge til lyset flyttes
  if (own && p.plateTone === 'plate') {
    p.plateTone = 'light';
    setKey(state.userSet, currentGenerator().meta.id, 'plateTone', true);
  }
  showLightInfo();
  requestRedraw();
}
/** Når sola slippes: feltene i panelet følger med, og tegningen regnes ut på nytt. */
function endLight() {
  if (lightHome() && !lightHome().own) {
    for (const key of ['advLightDeg', 'advLightHeightDeg']) setGlobal(key, state.globals[key]);
    syncShade('globals');
  }
  recordNow();
  buildGeneratorPanel();
  scheduleRecompute();
}
function drawLight(ctx, s) {
  const home = lightHome();
  if (!home) return;
  const c = lightRing();
  const far = Math.cos((home.p[home.height] * Math.PI) / 180) * c.r;
  const a = (home.p[home.deg] * Math.PI) / 180;
  const [x, y] = [c.x + Math.sin(a) * far, c.y - Math.cos(a) * far];
  ctx.save();
  ctx.lineWidth = 1.5 / s;
  ctx.strokeStyle = 'rgba(224,138,0,0.7)';
  ctx.setLineDash([6 / s, 5 / s]);
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.moveTo(x, y);
  ctx.lineTo(c.x, c.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 3 / s;
  ctx.strokeStyle = '#e08a00';
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const [u, v] = [Math.cos((k * Math.PI) / 4) / s, Math.sin((k * Math.PI) / 4) / s];
    ctx.moveTo(x + u * 15, y + v * 15);
    ctx.lineTo(x + u * 22, y + v * 22);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 11 / s, 0, Math.PI * 2);
  ctx.fillStyle = '#ffc83d';
  ctx.fill();
  ctx.lineWidth = 2 / s;
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- årringer fra foto: marg, bark og før/etter
let woodSplit = 0; // så stor del av tegningen som viser bildet i stedet (0–1), bare på skjermen
let woodDrag = null; // { mm, i } mens et punkt dras (i = -1 for margen)
const woodPhotoOn = () => readsPhoto(currentGenerator(), currentParams()) && !!result && !!currentImage;
const woodReading = () => (woodPhotoOn() ? (result.layers || []).find((l) => l.photo)?.photo || null : null);

/**
 * Området bildet er lagt i, og innstillingene som gjelder der: et design som er forminsket, forstørret
 * eller flyttet, tar bildet med seg. k: størrelsen (1 = hele tegneområdet).
 */
function imageFrame() {
  const reads = (e) => needsImage(getGenerator(e.generatorId), e.params);
  const current = { generatorId: state.generatorId, params: currentParams() };
  const params = (reads(current) ? current : enabledStack().find(reads))?.params;
  const k = (params?.designScalePct ?? 100) / 100;
  return { b: designBounds(result.paper.boundsMm, params), g: scaledImageSettings(state.globals, k), k };
}

/** Hvor bildet ligger på arket. */
function imagePlacement() {
  const g = state.globals;
  const cr = cropRect(currentImage.width, currentImage.height, g);
  const own = woodReading()?.place; // med en fiktiv del er fotoet mindre enn arket
  if (own) return { cr, pl: own };
  const at = imageFrame();
  return { cr, pl: computePlacement(cr.w, cr.h, at.b, at.g) };
}
/** Punkt på arket (mm) → andel av hele bildet, eller null utenfor bildet. */
function mmToImageFraction([x, y]) {
  const { cr, pl } = imagePlacement();
  let u = (x - pl.x) / pl.w;
  const v = (y - pl.y) / pl.h;
  if (pl.flip) u = 1 - u;
  if (u < 0 || v < 0 || u > 1 || v > 1) return null;
  return [(cr.x + u * cr.w) / currentImage.width, (cr.y + v * cr.h) / currentImage.height];
}
function setWoodPoints(key, list) {
  currentParams()[key] = formatPoints(list);
  setKey(state.userSet, 'wood', key, true);
  recordNow();
  scheduleRecompute();
  updateWoodTools();
}
/** Punktene hører til ett bilde. */
function clearWoodPoints() {
  const params = state.paramsByGenerator.wood;
  if (params) Object.assign(params, { photoPithPoint: '', photoBarkPoints: '' });
}
/** Punktet som ligger under fingeren: -1 for margen, 0… for barken, null for ingen. */
function woodPointAt(mm, tolMm) {
  const read = woodReading();
  if (!read || read.plank || read.tree || read.web || read.leaf || read.seeds || read.cut || read.cone || read.cracks || read.cobbles || read.stone || read.water || read.beetle || read.lichen || read.shell || read.feather || read.bones || read.urchin || read.culture || read.marbled || read.grained || read.marbleVeins || read.blot || read.text || read.text) return null;
  const near = (q) => Math.hypot(q[0] - mm[0], q[1] - mm[1]) < tolMm;
  if (tool === 'pith') return near(read.pith) ? -1 : null;
  const i = read.bark.findIndex(near);
  return i < 0 ? null : i;
}
function woodTap(mm, hit) {
  const at = mmToImageFraction(mm);
  if (tool === 'pith') {
    if (at) setWoodPoints('photoPithPoint', [at]);
    return;
  }
  const list = parsePoints(currentParams().photoBarkPoints);
  if (hit != null) list.splice(hit, 1); // trykk på et punkt tar det bort
  else if (at) list.push(at);
  setWoodPoints('photoBarkPoints', list);
}
function woodMove(mm, i) {
  const at = mmToImageFraction(mm);
  if (!at) return;
  if (i < 0) return setWoodPoints('photoPithPoint', [at]);
  const list = parsePoints(currentParams().photoBarkPoints);
  list[i] = at;
  setWoodPoints('photoBarkPoints', list);
}

/** Bildet foran tegningen (før/etter), og punktene mens de settes. */
function drawWoodPhoto(ctx, s) {
  const read = woodReading();
  if (!read) return;
  const b = result.paper.boundsMm;
  if (woodSplit > 0 && imageCanvas) {
    const { cr, pl } = imagePlacement();
    const x = b.x + b.w * woodSplit;
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w * woodSplit, b.h);
    ctx.clip();
    ctx.save();
    ctx.translate(pl.flip ? pl.x + pl.w : pl.x, pl.y);
    if (pl.flip) ctx.scale(-1, 1);
    ctx.drawImage(imageCanvas, cr.x, cr.y, cr.w, cr.h, 0, 0, pl.w, pl.h);
    ctx.restore();
    ctx.restore();
    ctx.save();
    for (const [w, c] of [[4, 'rgba(255,255,255,0.9)'], [1.5, 'rgba(20,20,20,0.9)']]) {
      ctx.lineWidth = w / s;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, b.y);
      ctx.lineTo(x, b.y + b.h);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (read.plank || read.tree || read.web || read.leaf || read.seeds || read.cut || read.cone || read.cracks || read.cobbles || read.stone || read.water || read.beetle || read.lichen || read.shell || read.feather || read.bones || read.urchin || read.culture || read.marbled || read.grained || read.marbleVeins || read.blot || read.text || (tool !== 'pith' && tool !== 'bark')) return;
  ctx.save();
  const dot = ([x, y], r, color) => {
    ctx.beginPath();
    ctx.arc(x, y, r / s, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2 / s;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  };
  read.bark.forEach((q, i) => dot(woodDrag?.i === i ? woodDrag.mm : q, 7, '#1c6ed6'));
  const c = woodDrag?.i === -1 ? woodDrag.mm : read.pith;
  dot(c, 8, read.ownPith ? '#c62828' : '#e08a00');
  ctx.restore();
}

function updateWoodTools() {
  const params = currentParams();
  const reset = document.getElementById('btn-wood-reset');
  if (reset) reset.disabled = !params.photoPithPoint && !params.photoBarkPoints;
  const info = document.getElementById('wood-info');
  if (!info) return;
  info.textContent = tool === 'pith'
    ? 'Trykk midt i margen.'
    : tool === 'bark'
      ? 'Trykk rett innenfor barken, gjerne flere steder rundt. Trykk på et punkt for å ta det bort.'
      : '';
}

/** Øverst i panelet: hva som ble lest, og testbildene programmet lager selv. */
function updateWoodBox() {
  const read = woodReading();
  let box = document.getElementById('wood-box');
  if (!read) {
    if (!readsPhoto(currentGenerator(), currentParams())) box?.remove();
    return;
  }
  // Norsk tekst her; core/i18nDom.js oversetter den og bytter når språket byttes
  if (!box) {
    box = document.createElement('div');
    box.id = 'wood-box';
    box.className = 'brush-box wood-box';
    box.innerHTML = '<p class="wood-found"></p><p class="hint wood-help"></p><div class="param-heading">Prøv med et testbilde</div><div class="brush-row"></div><details class="explain"><summary>Forklaring</summary><p class="hint">Testbildene er regnet ut av programmet. Ingen foto er kopiert.</p></details>';
    document.getElementById('gen-params')?.before(box);
  }
  const own = OWN_TESTS[state.generatorId];
  const cut = own ? own : read.beetle ? 'beetle' : read.lichen ? 'lichen' : read.shell ? 'shell' : read.feather ? 'feather' : read.bones ? 'bones' : read.culture ? read.culture : read.urchin ? 'urchin' : read.marbled ? 'marbled' : read.grained ? 'grained' : read.marbleVeins ? 'marbleVeins' : read.blot ? 'blot' : read.text ? 'text' : read.stone ? 'stone' : read.water ? 'water' : read.cracks ? 'cracks' : read.cobbles ? 'cobbles' : read.cut ? 'cut' : read.cone ? 'cone' : read.leaf ? 'leaf' : read.seeds ? 'seeds' : read.web ? 'web' : read.tree ? 'tree' : read.plank ? 'plank' : 'end';
  if (box.dataset.cut !== cut) {
    box.dataset.cut = cut;
    const row = box.querySelector('.brush-row');
    row.innerHTML = '';
    for (const t of WOOD_TESTS.filter((q) => q.cut === cut)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = t.name;
      b.addEventListener('click', () => {
        const img = imageFromPixels(t.make(), t.name);
        woodDemoAuto = false;
        clearWoodPoints();
        if (t.photoIs && currentParams().photoIs !== t.photoIs) {
          currentParams().photoIs = t.photoIs;
          buildGeneratorPanel();
        }
        setImage(img);
        rememberImage(img);
        scheduleRecompute();
      });
      row.append(b);
    }
  }
  const clear = `Tydelighet: ${Math.round(read.clarity * 100)} %`;
  if (read.thin) {
    box.querySelector('.wood-found').textContent = `Fant ${read.grains} korn.`;
    const note = box.querySelector('.wood-help');
    note.classList.remove('warn');
    note.textContent = 'Er korn slått sammen, dras «Svake linjer» mot venstre. Er det for mange korn, dras den mot høyre, eller «Minste korn» økes.';
    return;
  }
  if (read.leaf || read.seeds || read.cut || read.cone || read.cracks || read.cobbles || read.stone || read.water || read.beetle || read.lichen || read.shell || read.feather || read.bones || read.urchin || read.culture || read.marbled || read.grained || read.marbleVeins || read.blot || read.text || read.text) {
    box.querySelector('.wood-found').textContent = read.colours ? `Fant ${read.veins} farger.` : read.text ? `Fant ${read.words} ord på ${read.lines} linjer. Spalter: ${read.columns}. ${clear}` : read.blot ? `Fant ${read.veins} klatter og ${read.drops} dråper. ${clear}` : read.areas ? `Fant ${read.veins} malte figurer. ${clear}` : read.forms ? `Fant ${read.veins} former. ${clear}` : read.leaf ? `Fant ${read.veins} kraftige nerver. ${clear}` : read.cut || read.cone || read.cracks || read.cobbles || read.stone || read.water || read.beetle || read.lichen || read.shell || read.feather || read.bones || read.urchin || read.culture || read.marbled || read.grained || read.marbleVeins || read.blot || read.text ? `Fant ${read.veins} tydelige linjer. ${clear}` : `Fant ${read.branches} stilker og ${read.shapes} frø eller kapsler. ${clear}`;
    const note = box.querySelector('.wood-help');
    const weak = read.clarity < (read.leaf ? 0.3 : read.cut || read.cone || read.cracks || read.cobbles ? 0.45 : read.stone || read.water || read.beetle || read.lichen || read.shell || read.feather || read.bones || read.urchin || read.culture || read.marbled || read.grained || read.marbleVeins || read.blot || read.text ? 0.25 : 0.6);
    note.classList.toggle('warn', weak);
    if (read.text) note.textContent = weak
      ? 'Teksten skiller seg lite fra papiret. Ta bildet i jevnt lys og tett på, eller øk «Hjelp til svake streker».'
      : 'Er siden fotografert på skrå, brukes «Rett opp bildet» først. Rusk fjernes med «Viskelær» på tegningen.';
    else if (read.blot) note.textContent = weak
      ? 'Blekket skiller seg lite fra papiret. Ta bildet i jevnt lys, beskjær det tettere, eller flytt «Grense mellom blekk og papir».'
      : 'Er noe av papiret med, økes «Grense mellom blekk og papir». Rusk fjernes med «Viskelær» på tegningen.';
    else if (read.leaf) note.textContent = weak
      ? 'Nervene er utydelige i dette bildet. Hold bladet mot lyset, beskjær bildet tettere, eller dra «Svake nerver» mot venstre.'
      : 'Mangler det fine nettet, velges nivå 4. Rusk fjernes med «Viskelær» på tegningen.';
    else if (read.cut || read.cone || read.cracks || read.cobbles || read.stone || read.water || read.beetle || read.lichen || read.shell || read.feather || read.bones || read.urchin || read.culture || read.marbled || read.grained || read.marbleVeins || read.blot || read.text || read.text) note.textContent = weak
      ? 'Linjene er utydelige i dette bildet. Ta det i jevnt lys mot en rolig bakgrunn, beskjær det tettere, eller dra «Svake linjer» mot venstre.'
      : 'Dra «Foto / tegning» for å se bildet mot tegningen. Skygger og flekker fjernes med «Viskelær» på tegningen.';
    else note.textContent = weak
      ? 'Plantene skiller seg lite fra bakgrunnen. Et foto mot lys himmel eller snø virker best.'
      : 'Dra «Foto / tegning» for å se bildet mot tegningen. Rusk fjernes med «Viskelær» på tegningen.';
    return;
  }
  if (read.web) {
    box.querySelector('.wood-found').textContent = `Fant ${read.spokes} eiker. ${clear}`;
    const note = box.querySelector('.wood-help');
    note.classList.toggle('warn', read.clarity < 0.6);
    note.textContent = read.clarity < 0.6
      ? 'Trådene er utydelige i dette bildet. Beskjær det tettere rundt nettet, eller prøv en annen tykkelse på tråden under «Alle innstillinger».'
      : 'Strå og kvister fjernes med «Viskelær» på tegningen. Dra «Foto / tegning» for å se bildet mot tegningen.';
    return;
  }
  if (read.tree) {
    box.querySelector('.wood-found').textContent = currentParams().style === 'silhouette' ? `Fant ${read.holes} lysåpninger. ${clear}` : `Fant ${read.branches} greiner. ${clear}`;
    const note = box.querySelector('.wood-help');
    note.classList.toggle('warn', read.clarity < 0.6);
    note.textContent = read.clarity < 0.6
      ? 'Treet skiller seg lite fra bakgrunnen. Hus og andre trær bak kan tas bort med «Viskelær» på tegningen, eller bildet kan beskjæres tettere.'
      : 'Hus, stolper og andre trær fjernes med «Viskelær» på tegningen. Dra «Foto / tegning» for å se bildet mot tegningen.';
    return;
  }
  box.querySelector('.wood-found').textContent = read.plank ? `Fant ${read.rings} linjer. ${clear}` : `Fant ${read.rings} årringer. ${clear}`;
  const help = box.querySelector('.wood-help');
  const weak = read.clarity < 0.6;
  help.classList.toggle('warn', weak);
  if (read.plank) {
    help.textContent = weak
      ? 'Fibrene er utydelige i dette bildet. Beskjær det tettere, sett fiberretningen selv, eller velg jevne linjer langs fibrene.'
      : 'Skygger, råte og merkelapper fjernes med «Viskelær» på tegningen. Dra «Foto / tegning» for å se bildet mot tegningen.';
  } else {
    help.textContent = weak
      ? 'Årringene er utydelige i dette bildet, så noen linjer kan være feil. Sett margen selv med «◎ Marg» på tegningen, beskjær bildet tettere, eller prøv den blå kanalen under «Alle innstillinger».'
      : 'Sitter margen eller barken feil, trykker du «◎ Marg» eller «◌ Bark» på tegningen og setter punktene selv. Dra «Foto / tegning» for å se bildet mot tegningen.';
  }
}

/** Forsterk og Demp øverst i panelet for algoritmer som har meta.brushInPanel, så de er lette å finne. */
function updateBrushBox() {
  const old = document.getElementById('brush-box');
  if (!currentGenerator().meta.brushInPanel || !currentImage) {
    old?.remove();
    return;
  }
  if (old) return;
  // Norsk tekst her; core/i18nDom.js oversetter den og bytter når språket byttes
  const box = document.createElement('div');
  box.id = 'brush-box';
  box.className = 'brush-box';
  const h = document.createElement('div');
  h.className = 'param-heading';
  h.textContent = 'Forsterk eller demp deler av tegningen';
  const row = document.createElement('div');
  row.className = 'brush-row';
  for (const [t, label] of [['tone-up', '✚ Forsterk'], ['tone-down', '− Demp'], ['tone-erase', '○ Fjern maling']]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tool = t;
    b.textContent = label;
    b.classList.toggle('on', tool === t);
    b.addEventListener('click', () => setTool(tool === t ? 'view' : t));
    row.append(b);
  }
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = 'Velg et verktøy og mal rett på tegningen. Bare området du maler på, endres. Størrelse, styrke og myk kant stilles under tegningen.';
  box.append(h, row, explainBox(note));
  document.getElementById('gen-params')?.before(box);
}

function knotEditable() {
  const gen = currentGenerator();
  if (gen.meta.id !== 'celticKnot') return false;
  const l = currentParams().layout;
  return l !== 'spiral' && l !== 'key';
}

/** Kan originalen vises bak tegningen? meta.plateBehind er sann, eller en funksjon av innstillingene. */
const hasPlate = (g, p) => (typeof g?.meta.plateBehind === 'function' ? g.meta.plateBehind(p ?? {}) : !!g?.meta.plateBehind);

function updateStageToolsVisibility() {
  const el = document.getElementById('stage-tools');
  const img = stackUsesImage() && !imageRemoved;
  el.classList.toggle('has-image', img);
  // «Gamle naturplansjer» har originalen med seg: da vises bare knappen «🖼 Vis bildet» fra bilderaden
  el.classList.toggle('has-plate', !img && (hasPlate(currentGenerator(), currentParams()) || enabledStack().some((e) => hasPlate(getGenerator(e.generatorId), e.params))));
  const knot = knotEditable();
  el.classList.toggle('has-knot', knot);
  const kc = document.getElementById('knot-edit-count');
  if (kc) {
    const n = String(currentParams().tapEdits || '').split(';').filter(Boolean).length;
    kc.textContent = n ? `${n} endret` : '';
    document.getElementById('btn-knot-clear').disabled = !n;
  }
  if (!img && (tool === 'image' || tool === 'erase' || tool === 'restore' || toneTool())) setTool('view');
  if (!knot && tool === 'knot') setTool('view');
  const thr = threadsEditable();
  el.classList.toggle('has-threads', thr);
  if (!thr && tool === 'threads') setTool('view');
  if (thr) updateThreadTools();
  updateCoalTools();
  const lit = lightHome();
  el.classList.toggle('has-light', !!lit);
  if (!lit && tool === 'light') setTool('view');
  const wood = woodPhotoOn();
  el.classList.toggle('has-wood', wood);
  const plank = currentParams().photoCut === 'plank' || !!PHOTO_KINDS[currentGenerator().meta.id];
  el.classList.toggle('has-plank', wood && plank);
  if ((!wood || plank) && (tool === 'pith' || tool === 'bark')) setTool('view');
  if (wood) updateWoodTools();
}

/** Trykk på et kryss: bruddet slås av eller på (trykk igjen for å angre, eller bruk Angre). */
function knotTap(mm) {
  if (!result || !knotEditable()) return;
  const params = currentParams();
  const b = result.paper.boundsMm;
  const key = celticEdgeAt(params, b, mm, shapeWallFor(state.globals, b, state.globals.seed >>> 0, true));
  if (!key) return;
  const list = String(params.tapEdits || '').split(';').filter(Boolean);
  const i = list.indexOf(key);
  if (i >= 0) list.splice(i, 1);
  else list.push(key);
  params.tapEdits = list.join(';');
  setKey(state.userSet, currentGenerator().meta.id, 'tapEdits', true);
  scheduleRecompute();
}

function bindStageTools() {
  const holder = document.getElementById('canvas-holder');
  const pointers = new Map();
  let gesture = null;

  const local = (e) => {
    const r = holder.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const pinchInfo = () => {
    const pts = [...pointers.values()];
    const [a, b] = pts;
    return { d: Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  };

  nodeTool = createNodeTool({
    result: () => result,
    // Strekene hver for seg, også når pennen går flere ganger over dem
    layers: () => (result ? (result.singles || result.layers).map((l) => singleLayer(l, result.redraw)) : []),
    globals: () => state.globals,
    scale: () => viewTransform().s,
    hidden: (idx) => hiddenLayers.has(idx),
    active: () => tool === 'nodes',
    view: () => {
      const [x0, y0] = screenToMm(0, 0), [x1, y1] = screenToMm(holder.clientWidth, holder.clientHeight);
      return { x0, y0, x1, y1 };
    },
    refresh: refreshAfterErase,
    save: () => {
      if (state.globals.lineEdits?.length) state.globals.handFrames ||= rawResult?.fit?.frames;
      saveState();
    },
    redraw: requestRedraw,
    flash: flashStage,
    nodeColors: () => ({ node: markColor('markNodeColor', 'blue', 1), start: markColor('markStartColor', 'green', 1), end: markColor('markEndColor', 'red', 1) }),
  });
  nodeTool.bind();

  const startSingle = (pt, e) => {
    const panButton = e.pointerType === 'mouse' && (e.button === 1 || e.button === 2);
    if (mapPick && !panButton) {
      gesture = { type: 'map-pick', start: pt, last: pt };
      return;
    }
    const label = tool === 'view' && !panButton ? mapLabelAt(screenToMm(pt[0], pt[1])) : null;
    if (label) {
      gesture = { type: 'label-drag', start: pt, label, moved: false };
      return;
    }
    if (tool === 'view' || panButton) {
      // Et kort trykk uten å dra velger laget (se pickOnStage)
      gesture = { type: 'pan', last: pt, start: pt, tap: !panButton };
    } else if (tool === 'nodes') {
      // Dra i en node flytter den. Ellers flyttes visningen, og et kort trykk velger et sted på en linje.
      const mm = screenToMm(pt[0], pt[1]), touch = e.pointerType === 'touch';
      const grabbed = !nodeTool.onSpot(mm, touch) && nodeTool.down(mm, touch);
      gesture = { type: grabbed ? 'node' : 'node-tap', start: pt, last: pt, touch, moved: false };
    } else if (tool === 'threads') {
      const mm = screenToMm(pt[0], pt[1]);
      const { s: sc } = viewTransform();
      const hit = threadAt(mm, 10 / sc);
      if (threadRelink) gesture = { type: 'thread-relink', start: pt, last: pt };
      else if (hit) gesture = { type: 'thread-drag', t: hit, start: pt, last: pt, moved: false };
      else gesture = { type: 'knot-tap', start: pt, last: pt, threads: true };
    } else if (tool === 'light') {
      const { lightDeg, lightHeightDeg } = currentParams();
      gesture = { type: 'light', start: pt, last: pt, before: { lightDeg, lightHeightDeg } };
      moveLight(screenToMm(pt[0], pt[1]));
    } else if (tool === 'pith' || tool === 'bark') {
      const hit = woodPointAt(screenToMm(pt[0], pt[1]), 14 / viewTransform().s);
      gesture = { type: 'wood-point', start: pt, last: pt, hit, moved: false };
    } else if (tool === 'knot') {
      // Et kort trykk endrer krysset; drar man, flyttes visningen i stedet
      gesture = { type: 'knot-tap', start: pt, last: pt };
    } else if (tool === 'image') {
      gesture = { type: 'move-image', start: pt, ox: state.globals.offsetXMm ?? 0, oy: state.globals.offsetYMm ?? 0, changed: false };
    } else if (tool === 'erase-lines' || tool === 'erase-whole') {
      const mm = screenToMm(pt[0], pt[1]);
      const before = erasedNow();
      gesture = { type: 'line-erase', last: mm, before };
      addEraseMark(mm);
      brushCursor = mm;
      requestRedraw();
    } else if (toneTool()) {
      if (!tone.mask) return;
      const snapshot = tone.mask.data.slice();
      tone.cov.fill(0);
      const mm = screenToMm(pt[0], pt[1]);
      const pressure = penPressure(e);
      gesture = { type: 'tone', last: mm, snapshot };
      paintToneAt(mm, mm, snapshot, pressure);
      brushCursor = mm;
      requestRedraw();
    } else {
      if (!eraser.mask) return;
      const snapshot = eraser.mask.data.slice();
      const mm = screenToMm(pt[0], pt[1]);
      gesture = { type: 'paint', last: mm, snapshot, value: tool === 'erase' ? 1 : 0 };
      paintAt(mm, mm, gesture.value);
      brushCursor = mm;
      requestRedraw();
    }
  };

  const ERASING_TOOLS = new Set(['erase', 'restore', 'erase-lines', 'erase-whole', 'tone-up', 'tone-down', 'tone-erase']);
  // Apple Pencil: trykket styrer styrken (lett trykk = svakere). Finger og mus gir full styrke.
  const penPressure = (e) => (e?.pointerType === 'pen' && e.pressure > 0 ? Math.min(1, 0.25 + e.pressure * 0.9) : 1);
  const commitPending = () => {
    if (gesture?.type !== 'pending') return;
    clearTimeout(gesture.timer);
    const { start, ev } = gesture;
    gesture = null;
    if (pointers.size === 1) startSingle(start, ev);
  };

  holder.addEventListener('contextmenu', (e) => e.preventDefault());
  holder.addEventListener('pointerdown', (e) => {
    if (!result) return;
    try { holder.setPointerCapture?.(e.pointerId); } catch {}
    const pt = local(e);
    pointers.set(e.pointerId, pt);
    if (pointers.size === 1) {
      // Berøring med viskeverktøy: vent litt før noe viskes, så en finger nummer to (klyping for zoom)
      // rekker å komme. Da viskes ingenting.
      if (e.pointerType === 'touch' && ERASING_TOOLS.has(tool)) {
        const ev = { pointerType: e.pointerType, button: e.button, pressure: e.pressure };
        gesture = { type: 'pending', start: pt, ev, timer: setTimeout(() => commitPending(), 160) };
      } else startSingle(pt, e);
    } else if (pointers.size === 2) {
      // To fingre: avbryt et påbegynt visk eller penselstrøk og start klyping
      if (gesture?.type === 'pending') clearTimeout(gesture.timer);
      if (gesture?.type === 'node') nodeTool.up(true);
      if (gesture?.type === 'line-erase') {
        restoreErased(gesture.before);
        refreshAfterErase();
      }
      if (gesture?.type === 'paint') {
        eraser.mask.data.set(gesture.snapshot);
        recount(eraser.mask);
        rebuildEraserCanvas();
        eraser.version++;
      }
      if (gesture?.type === 'tone') {
        tone.mask.data.set(gesture.snapshot);
        countTone(tone.mask);
        tone.version++;
      }
      if (gesture?.type === 'light') {
        Object.assign(currentParams(), gesture.before);
        showLightInfo();
      }
      // Et punkt eller en tråd som var på vei et annet sted, blir liggende der den lå
      woodDrag = null;
      threadDrag = null;
      const { d, m } = pinchInfo();
      gesture =
        tool === 'image'
          ? { type: 'pinch-image', d0: d, m0: m, zoom0: state.globals.zoom ?? 1, ox: state.globals.offsetXMm ?? 0, oy: state.globals.offsetYMm ?? 0 }
          : { type: 'pinch-view', d0: d, m0: m, zoom0: view.zoom, panX0: view.panX, panY0: view.panY };
      brushCursor = null;
      requestRedraw();
    }
  });

  holder.addEventListener('pointermove', (e) => {
    const pt = local(e);
    if ((tool === 'erase' || tool === 'restore' || toneTool()) && result) {
      brushCursor = screenToMm(pt[0], pt[1]);
      if (!gesture) requestRedraw();
    }
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, pt);
    if (gesture?.type === 'pending' && Math.hypot(pt[0] - gesture.start[0], pt[1] - gesture.start[1]) > 10) commitPending();
    if (!gesture || gesture.type === 'pending') return;
    const { s } = viewTransform();
    if (['knot-tap', 'node-tap', 'thread-relink', 'map-pick'].includes(gesture.type) && Math.hypot(pt[0] - gesture.start[0], pt[1] - gesture.start[1]) > 8) {
      gesture = { type: 'pan', last: gesture.last };
    }
    if (gesture.type === 'node') {
      gesture.moved ||= Math.hypot(pt[0] - gesture.start[0], pt[1] - gesture.start[1]) > (gesture.touch ? 6 : 3);
      if (gesture.moved) nodeTool.move(screenToMm(pt[0], pt[1]));
      return;
    }
    if (gesture.type === 'light') {
      moveLight(screenToMm(pt[0], pt[1]));
      return;
    }
    if (gesture.type === 'wood-point') {
      if (Math.hypot(pt[0] - gesture.start[0], pt[1] - gesture.start[1]) > 8) gesture.moved = true;
      if (gesture.moved && gesture.hit == null) gesture = { type: 'pan', last: gesture.last };
      else if (gesture.moved) {
        woodDrag = { mm: screenToMm(pt[0], pt[1]), i: gesture.hit };
        requestRedraw();
        return;
      }
    }
    if (gesture.type === 'label-drag') {
      if (Math.hypot(pt[0] - gesture.start[0], pt[1] - gesture.start[1]) > 6) gesture.moved = true;
      if (gesture.moved) {
        const a = screenToMm(gesture.start[0], gesture.start[1]), c = screenToMm(pt[0], pt[1]);
        labelDrag = { label: gesture.label, mm: [gesture.label.box.x + gesture.label.box.w / 2 + c[0] - a[0], gesture.label.box.y + gesture.label.box.h / 2 + c[1] - a[1]] };
        requestRedraw();
      }
      return;
    }
    if (gesture.type === 'thread-drag') {
      if (Math.hypot(pt[0] - gesture.start[0], pt[1] - gesture.start[1]) > 6) gesture.moved = true;
      if (gesture.moved) {
        threadDrag = screenToMm(pt[0], pt[1]);
        requestRedraw();
      }
      return;
    }
    if (gesture.type === 'pan') {
      if (gesture.tap && Math.hypot(pt[0] - gesture.start[0], pt[1] - gesture.start[1]) <= 6) return;
      gesture.tap = false;
      view.panX += pt[0] - gesture.last[0];
      view.panY += pt[1] - gesture.last[1];
      gesture.last = pt;
      requestRedraw();
    } else if (gesture.type === 'move-image') {
      const sign = 1;
      setGlobal('offsetXMm', gesture.ox + (sign * (pt[0] - gesture.start[0])) / (s * imageFrame().k));
      setGlobal('offsetYMm', gesture.oy + (pt[1] - gesture.start[1]) / (s * imageFrame().k));
      gesture.changed = true;
      requestRedraw();
    } else if (gesture.type === 'line-erase') {
      const mm = screenToMm(pt[0], pt[1]);
      // Fyll inn merker langs strøket så det ikke blir hull
      const step = Math.max(0.3, brushMm() / 4);
      const d = Math.hypot(mm[0] - gesture.last[0], mm[1] - gesture.last[1]);
      if (d >= step) {
        const n = Math.ceil(d / step);
        for (let k = 1; k <= n; k++) addEraseMark([gesture.last[0] + ((mm[0] - gesture.last[0]) * k) / n, gesture.last[1] + ((mm[1] - gesture.last[1]) * k) / n], false);
        gesture.last = mm;
        refreshAfterErase();
      }
      brushCursor = mm;
      requestRedraw();
    } else if (gesture.type === 'paint') {
      const mm = screenToMm(pt[0], pt[1]);
      paintAt(gesture.last, mm, gesture.value);
      gesture.last = mm;
      requestRedraw();
    } else if (gesture.type === 'tone') {
      const mm = screenToMm(pt[0], pt[1]);
      paintToneAt(gesture.last, mm, gesture.snapshot, penPressure(e));
      gesture.last = mm;
      brushCursor = mm;
      requestRedraw();
    } else if (gesture.type === 'pinch-view' && pointers.size >= 2) {
      const { d, m } = pinchInfo();
      const z = clampZoom(gesture.zoom0 * (d / gesture.d0));
      if (view.locked && Math.abs(d / gesture.d0 - 1) > 0.25) hintZoomLock();
      // Punktet under fingrene ved start følger fingrene
      const qx = (gesture.m0[0] - gesture.panX0) / gesture.zoom0;
      const qy = (gesture.m0[1] - gesture.panY0) / gesture.zoom0;
      view.zoom = z;
      view.panX = m[0] - qx * z;
      view.panY = m[1] - qy * z;
      updateZoomLabel();
      requestRedraw();
    } else if (gesture.type === 'pinch-image' && pointers.size >= 2) {
      const { d, m } = pinchInfo();
      setGlobal('zoom', Math.max(0.2, Math.min(8, gesture.zoom0 * (d / gesture.d0))));
      setGlobal('offsetXMm', gesture.ox + (m[0] - gesture.m0[0]) / (s * imageFrame().k));
      setGlobal('offsetYMm', gesture.oy + (m[1] - gesture.m0[1]) / (s * imageFrame().k));
      gesture.changed = true;
      requestRedraw();
    }
  });

  const end = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size > 0) {
      // Fra to fingre til én: fortsett som panorering (ikke mal ved et uhell)
      if (gesture && gesture.type.startsWith('pinch')) {
        const imageGesture = gesture.type === 'pinch-image';
        gesture = imageGesture ? { type: 'idle-image', changed: true } : { type: 'idle' };
      }
      return;
    }
    // Et kort trykk med ett viskeverktøy: visk på stedet
    if (gesture?.type === 'pending') {
      const start = gesture.start;
      clearTimeout(gesture.timer);
      gesture = null;
      if (e.type === 'pointerup') startSingle(start, { pointerType: 'touch', button: 0 });
    }
    if (gesture?.type === 'node') nodeTool.up(e.type !== 'pointerup');
    if (gesture?.type === 'node-tap' && e.type === 'pointerup') nodeTool.tap(screenToMm(gesture.start[0], gesture.start[1]), gesture.touch);
    if (gesture?.type === 'map-pick' && e.type === 'pointerup') pickInMap(screenToMm(gesture.start[0], gesture.start[1]));
    if (gesture?.type === 'knot-tap') {
      if (gesture.threads) {
        threadSel = null;
        updateThreadTools();
        updateThreadBox();
        requestRedraw();
      } else knotTap(screenToMm(gesture.start[0], gesture.start[1]));
    }
    if (gesture?.type === 'label-drag') {
      if (labelDrag && e.type === 'pointerup') moveLabel(labelDrag.label, labelDrag.mm);
      else if (!gesture.moved && e.type === 'pointerup') pickLabel(gesture.label);
      labelDrag = null;
      requestRedraw();
    }
    if (gesture?.type === 'pan' && gesture.tap && e.type === 'pointerup') pickOnStage(screenToMm(gesture.start[0], gesture.start[1]));
    if (gesture?.type === 'light') endLight();
    if (gesture?.type === 'wood-point') {
      if (woodDrag) woodMove(woodDrag.mm, woodDrag.i);
      else woodTap(screenToMm(gesture.start[0], gesture.start[1]), gesture.hit);
      woodDrag = null;
      requestRedraw();
    }
    if (gesture?.type === 'thread-drag') {
      const t = gesture.t;
      threadSel = { L: t.L, a: t.a, b: t.b };
      if (gesture.moved && threadDrag) editThread(t, 'move', { via: threadDrag });
      threadDrag = null;
      updateThreadTools();
      updateThreadBox();
      requestRedraw();
    }
    if (gesture?.type === 'thread-relink') {
      const t = selectedThread();
      if (t) editThread(t, 'relink', { via: screenToMm(gesture.start[0], gesture.start[1]) });
      threadRelink = false;
      updateThreadTools();
    }
    if (gesture?.type === 'line-erase') {
      lineEraseHistory.push(gesture.before);
      if (lineEraseHistory.length > 30) lineEraseHistory.shift();
      updateEraserButtons();
      saveState();
    }
    if (gesture?.type === 'tone') {
      countTone(tone.mask);
      keepToneStroke();
      scheduleRecompute();
    }
    if (gesture?.type === 'paint') {
      keepEraserStroke();
      scheduleRecompute();
    }
    if ((gesture?.type === 'move-image' || gesture?.type === 'pinch-image' || gesture?.type === 'idle-image') && gesture.changed) {
      saveState();
      scheduleRecompute();
    }
    gesture = null;
  };
  holder.addEventListener('pointerup', end);
  holder.addEventListener('pointercancel', end);
  holder.addEventListener('pointerleave', () => {
    if (!pointers.size && brushCursor) {
      brushCursor = null;
      requestRedraw();
    }
  });

  holder.addEventListener(
    'wheel',
    (e) => {
      if (!result) return;
      e.preventDefault();
      const [fx, fy] = local(e);
      const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      if (tool === 'image') {
        setGlobal('zoom', Math.max(0.2, Math.min(8, (state.globals.zoom ?? 1) * f)));
        requestRedraw();
        clearTimeout(bindStageTools.wheelTimer);
        bindStageTools.wheelTimer = setTimeout(() => {
          saveState();
          scheduleRecompute();
        }, 250);
      } else {
        zoomViewAt(fx, fy, view.zoom * f);
      }
    },
    { passive: false }
  );

  const center = () => [holder.clientWidth / 2, holder.clientHeight / 2];
  document.getElementById('btn-zoom-in').addEventListener('click', () => zoomViewAt(...center(), view.zoom * 1.4));
  document.getElementById('btn-zoom-out').addEventListener('click', () => zoomViewAt(...center(), view.zoom / 1.4));
  document.getElementById('btn-zoom-lock').addEventListener('click', () => setZoomLock(!view.locked));
  document.getElementById('btn-fit-margins').addEventListener('click', fitToMargins);
  // + og − på tastaturet zoomer mot musepekeren, eller mot midten når den er utenfor arket
  let mouse = null;
  holder.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') mouse = local(e); });
  holder.addEventListener('pointerleave', () => { mouse = null; });
  window.addEventListener('keydown', (e) => {
    const dir = { '+': 1, '=': 1, '-': -1, '−': -1 }[e.key] || { NumpadAdd: 1, NumpadSubtract: -1 }[e.code];
    if (!dir || !result || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const el = e.target instanceof Element ? e.target : null;
    if (el && (el.matches('textarea, select, input:not([type=range]):not([type=checkbox])') || el.isContentEditable)) return;
    if (document.querySelector('dialog[open], .compare-modal:not([hidden])')) return;
    e.preventDefault();
    zoomViewAt(...(mouse || center()), view.zoom * (dir > 0 ? 1.2 : 1 / 1.2));
  });
  document.getElementById('btn-zoom-fit').addEventListener('click', fitToDrawing);
  document.getElementById('btn-zoom-page').addEventListener('click', resetView);
  // Visningsvalg på tegningen: samme innstillinger som «Vis luftbevegelser» og «Vis noder» i panelet
  for (const [id, key] of Object.entries(VIEW_TOGGLES)) {
    document.getElementById(id)?.addEventListener('click', () => {
      setGlobal(key, !state.globals[key]);
      saveState();
      syncViewToggles();
      requestRedraw();
    });
  }
  document.getElementById('btn-show-image')?.addEventListener('click', toggleImageShown);
  document.getElementById('btn-cut-background')?.addEventListener('click', toggleCutBackground);
  const keep = document.getElementById('cut-keep');
  showCutKeep();
  keep.addEventListener('input', () => showCutKeep(keep.value / 100));
  keep.addEventListener('change', () => changeCutKeep(keep.value / 100));
  // Når designet er ferdig (Urtica 27. des.): én lang linje av alt som berører hverandre, og én farge
  document.getElementById('btn-one-line')?.addEventListener('click', () => {
    const on = oneLineOn(state.globals);
    if (!on) setGlobal('enableLineJoining', true);
    setGlobal('penLiftMode', on ? 'even' : 'one-line');
    saveState();
    syncViewToggles();
    scheduleRecompute();
  });
  document.getElementById('btn-one-color')?.addEventListener('click', () => {
    setGlobal('singleColor', !state.globals.singleColor);
    saveState();
    syncViewToggles();
    scheduleRecompute();
  });
  document.getElementById('btn-stage-sim')?.addEventListener('click', () => {
    if (simRun.playing) return simPause();
    simPlay();
    // På mobil og nettbrett dekker verktøyarket tegningen: lukk det, linjen med pause og fart står igjen
    if (document.body.classList.contains('sheet-tools')) document.getElementById('btn-phone-tools').click();
  });
  setupSimTools();
  for (const b of document.querySelectorAll('#stage-tools [data-tool]')) b.addEventListener('click', () => setTool(b.dataset.tool));
  const size = document.getElementById('eraser-size');
  const sizeOut = document.getElementById('eraser-size-out');
  const sizeFill = () => size.style.setProperty('--fill', `${((size.value - size.min) / (size.max - size.min)) * 100}%`);
  const showSize = () => {
    size.value = brushMm();
    sizeOut.textContent = `${brushMm()} mm`;
    sizeFill();
  };
  showSize();
  brushSliders.push(showSize);
  size.addEventListener('input', () => {
    sizeFill();
    state.globals.eraserSizeMm = parseFloat(size.value);
    sizeOut.textContent = `${size.value} mm`;
    saveState();
    requestRedraw();
  });
  bindToneControls();
  document.getElementById('btn-erase-undo').addEventListener('click', eraserUndo);
  document.getElementById('btn-erase-clear').addEventListener('click', eraserClear);
  document.getElementById('btn-erase-shrink')?.addEventListener('click', eraserShrink);
  document.getElementById('btn-erase-done').addEventListener('click', () => setTool('view'));
  const thrBtn = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
  thrBtn('btn-thread-keep', () => editThread(selectedThread(), 'keep'));
  thrBtn('btn-thread-remove', () => editThread(selectedThread(), 'remove', { drop: 'drop' }));
  thrBtn('btn-thread-layer', () => editThread(selectedThread(), 'remove', { drop: 'layer' }));
  thrBtn('btn-thread-reset', () => editThread(selectedThread(), 'reset'));
  thrBtn('btn-thread-relink', () => {
    if (!selectedThread()) return;
    threadRelink = true;
    updateThreadTools();
    requestRedraw();
  });
  thrBtn('btn-thread-clear', () => {
    currentParams().threadEdits = '';
    threadSel = null;
    threadRelink = false;
    recordNow();
    scheduleRecompute();
    updateThreadTools();
  });
  document.getElementById('wood-split')?.addEventListener('input', (e) => {
    woodSplit = e.target.value / 100;
    requestRedraw();
  });
  document.getElementById('btn-wood-reset')?.addEventListener('click', () => {
    clearWoodPoints();
    recordNow();
    scheduleRecompute();
    updateWoodTools();
  });
  document.getElementById('btn-knot-clear')?.addEventListener('click', () => {
    if (!knotEditable()) return;
    currentParams().tapEdits = '';
    scheduleRecompute();
  });
  document.getElementById('btn-fill-layer')?.addEventListener('click', openFillSection);
  document.getElementById('btn-fill-all')?.addEventListener('click', () => selectFillLayer(null));
  bindStageSel();
  updateZoomLabel();
  updateEraserButtons();
  updateStageToolsVisibility();
}

// ---------------------------------------------------------------- oppstart
function init() {
  // Egen fargesirkel for alle fargevalg (Urtica 25. des.)
  installColorWheel(tr);
  setupPhotoDialog();
  if (typeof window.p5 !== 'function') {
    document.getElementById('canvas-holder').innerHTML =
      '<p style="padding:2rem;color:#f88">Klarte ikke å laste p5.js. Last siden på nytt.</p>';
  }
  buildThemeSection();
  buildPrivacySection();
  buildCreditsSection();
  setupOfflineSection();
  setupCompare();
  buildGeneratorSelect();
  buildGeneratorPanel();
  buildGlobalPanel();
  buildImagePanel();
  buildMapPanel();
  buildAudioPanel();
  buildSeismicPanel();
  buildModelPanel();
  buildVectorPanel();
  buildDesignPanel();
  buildFontPanel();
  updateImagePanelVisibility();
  bindTopControls();
  bindPresetControls();
  bindFeedback();
  showStartPage();
  bindMovedNote();
  applyCodeFromLink();
  bindHistoryControls();
  bindUiLevel();
  bindHelpToggle();
  bindStageHelp();
  bindSettingsSearch();
  bindStackControls();
  bindStageTools();
  document.getElementById('coal-view').addEventListener('click', (e) => {
    const b = e.target.closest('[data-coal-view]');
    if (!b) return;
    if (simRun.on) simStop();
    coalRun.view = b.dataset.coalView;
    updateCoalTools();
    requestRedraw();
  });
  document.getElementById('btn-coal-prev').addEventListener('click', () => {
    stopCoal();
    const coal = coalData();
    if (coal) setCoalTurn(coalRun.turn == null ? turnCount(coal) : coalRun.turn - 1);
  });
  document.getElementById('btn-coal-next').addEventListener('click', () => {
    stopCoal();
    setCoalTurn(coalRun.turn == null ? 1 : coalRun.turn + 1);
  });
  document.getElementById('btn-coal-play').addEventListener('click', playCoal);
  bindLanguage();
  bindPanelTop();
  bindTooltipToggle();
  bindInstall();
  bindGuide();
  bindUpdateCheck();
  bindFirefoxPdfNote();
  bindDesignName();
  bindPanelResizer();
  mobile = setupMobileLayout();
  if (typeof window.p5 === 'function') p5inst = createSketch(document.getElementById('canvas-holder'));
  recompute();
}

/** Språkvalg øverst: norsk, dansk, engelsk, svensk eller tysk. Huskes på enheten. */
function bindLanguage() {
  let lang = 'nb';
  try {
    lang = localStorage.getItem('penplotter-lang') || (navigator.language || '').slice(0, 2);
  } catch {}
  if (lang === 'no' || lang === 'nn') lang = 'nb';
  if (!LANGS.includes(lang)) lang = 'nb';
  setLang(lang);
  bindLangPicks();
  window.addEventListener('pick-language', (e) => switchLanguage(e.detail));
  applyLanguage(lang);
}

/** Bytter språk midt i arbeidet. Tegningen, innstillingene, åpne vinduer og stedet i panelet blir stående. */
function switchLanguage(lang) {
  if (lang === getLang()) return;
  try {
    localStorage.setItem('penplotter-lang', lang);
  } catch {}
  // Tekstene har ulik lengde: det som står øverst i panelet nå, skal stå der etterpå også
  const panel = document.getElementById('panel');
  const own = getComputedStyle(panel).overflowY !== 'visible' && panel.scrollHeight > panel.clientHeight + 4;
  const edge = document.body.classList.contains('stacked') ? document.getElementById('stage').getBoundingClientRect().bottom : panel.getBoundingClientRect().top;
  const scroller = own ? panel : document.scrollingElement;
  const mark = scroller.scrollTop > 0 && [...panel.querySelectorAll('summary, .param, .theme-head, button')].find((el) => el.getClientRects().length && el.getBoundingClientRect().top >= edge);
  const was = mark && mark.getBoundingClientRect().top;
  applyLanguage(lang);
  if (mark?.isConnected) scroller.scrollTop += mark.getBoundingClientRect().top - was;
  // Måneder, bildetekster og dato i signaturen er en del av tegningen
  if (drawingUsesLang(state.globals, [currentGenerator(), ...enabledStack().map((e) => getGenerator(e.generatorId))].map((g) => g.meta))) scheduleRecompute();
}

function applyLanguage(lang) {
  setLang(lang);
  document.documentElement.lang = lang;
  translateDocument();
  if (result) {
    updateCoalTools();
    updateCoalBox();
    showDesignFile();
  }
  markGuideLang();
  showInstallHere();
  paintAlgoPlace();
  // Tallene skrives med komma eller punktum etter språket
  for (const [key, ctrl] of globalControls) if (ctrl._def?.type === 'number') ctrl._set(state.globals[key]);
  buildPenColorRows();
  markLang();
  // Lister og vinduer der teksten er satt sammen av flere deler, lages på nytt
  renderStack();
  renderFillLayers();
  updateDesignVersionInfo();
  if (currentGenerator().meta.usesGears) refreshGearPanel();
  algoPicker?.relabel();
  if (!document.getElementById('share-modal').hidden) refreshShare();
  if (document.getElementById('stage-help').open) fillStageHelp();
  if (document.getElementById('check-dialog').open) openPlotCheck(plotCheck.go);
  if (document.getElementById('fix-dialog').open) showFixResult();
  if (result) {
    updateFilenamePreview();
    updateStats();
    updateLegend();
    updateCheckButton();
    updatePaintKey();
  }
}

init();

/** «🎤 Snakk inn» under et tekstfelt, og «🎵 Last inn lydfil» i verktøy som kan tegne lyd. Selve inntalingen, og hva som skjer på iPad, står i core/speech.js. */
function speechButton(input, onText, soundFile = null) {
  const box = document.createElement('div');
  box.className = 'speech-row';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'speech-btn';
  btn.textContent = '🎤 Snakk inn';
  const note = document.createElement('div');
  note.className = 'speech-note';
  note.setAttribute('role', 'status');
  const speech = createSpeech({
    input,
    lang: () => LANG_LOCALES[getLang()] || 'nb-NO',
    onText,
    onNote: (text) => (note.textContent = text),
    onActive: (on) => {
      btn.textContent = on ? '⏹ Stopp' : '🎤 Snakk inn';
      btn.classList.toggle('active', on);
    },
  });
  btn.addEventListener('click', () => speech.toggle());
  const privacy = document.createElement('div');
  privacy.className = 'speech-note';
  privacy.textContent = 'Personvern: talegjenkjenningen sender lyden til nettleserens leverandør (Google, Microsoft eller Apple). Ingen lyd lagres i appen.';
  box.append(btn, note, ...(soundFile ? [soundFileButton(soundFile)] : []), privacy);
  return box;
}

/** «🎵 Last inn lydfil» ved et tekstfelt: velger en fil og går over til å tegne den. `values`: innstillingene som gjør det. */
function soundFileButton(values) {
  const box = document.createElement('div');
  box.className = 'speech-row';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'speech-btn sound-file-btn';
  btn.textContent = '🎵 Last inn lydfil';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = document.getElementById('audio-input').accept;
  input.hidden = true;
  const note = document.createElement('div');
  note.className = 'speech-note';
  note.setAttribute('role', 'status');
  btn.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const [file, id] = [input.files[0], state.generatorId];
    input.value = '';
    if (!file) return;
    note.textContent = 'Leser lydfilen …';
    const ok = await handleAudioFile(file);
    note.textContent = ok ? '' : document.getElementById('audio-status').textContent;
    if (!ok || state.generatorId !== id) return;
    Object.assign(currentParams(), values);
    buildGeneratorPanel();
    updateImagePanelVisibility();
    scheduleRecompute();
  });
  box.append(btn, input, note);
  return box;
}
