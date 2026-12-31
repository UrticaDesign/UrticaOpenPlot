# User guide

UrticaOpenPlot makes drawings that a pen plotter can draw. You choose an algorithm, adjust it until you like the result, and download a file in the right size. Everything happens in your browser.

If you are new, read chapter 1 and make your first drawing. The other chapters can be read when you need them. Names of buttons and settings are in **bold** and are the same as in the program.

## Make your first drawing {#start}

1. Open [urticadesign.github.io/UrticaOpenPlot](https://urticadesign.github.io/UrticaOpenPlot/).
2. Choose your language in the 🌐 menu at the top.
3. The first time, the program asks what you want to draw. Tap an area, for example [[Geometriske mønstre]], and then a picture. Later you get there with the green button [[Velg hva du vil tegne]]. [[gen:mathCurves]] is a good place to start.
4. Press [[🎲 Tilfeldig design]] a few times until you see something you like.
5. Drag two or three sliders under [[Juster tegningen]] and watch what happens on the sheet.
6. Press [[▶ Simuler]] below the drawing to see how the plotter will draw it.
7. Press [[Eksporter SVG]]. The file is saved with your downloads.
8. Open the file in Inkscape and plot it. The steps are in [Plot with iDraw and Inkscape](#plott).

> A4 paper and a ballpoint pen are a good place to start.

### How the screen is laid out {#skjermen}

{{shot:overview}}

| No. | Part | What you do there |
|---|---|---|
| 1 | Start here | Press [[Velg hva du vil tegne]] to choose what to draw. 🔍 goes straight to the search, and ☆ makes the algorithm a favourite. |
| 2 | Settings | Everything that can be adjusted. Press a heading to open a section. |
| 3 | The sheet | Shows the drawing as it will be on paper. The dashed line is the margin. |
| 4 | Tools on the sheet | Zoom, simulation, comparison and eraser. The buttons change with the algorithm you use. |
| 5 | Plot figures | Number of lines and pen lifts, metres drawn and estimated plot time. |
| 6 | Download | SVG, PDF and PNG. [[Mer ▾]] shows all the formats. |

Pinch with two fingers or use the mouse wheel to zoom. The + and − keys zoom towards the mouse pointer. When the view is the way you want it, press [[🔓 Lås zoom]]. The zoom then cannot change by accident, but you can still move the sheet. Press the button again to unlock. [[Hele arket]] shows the whole sheet again. Drag the divider between the panel and the sheet to change the width of the panel, and double-click it to get the normal width back. On a phone the drawing is at the top, and the ⇕ button changes its height. All the settings are below each other, as on a computer. The five tabs below the drawing are shortcuts: [[Velg]], [[Juster]], [[Papir]], [[Form]] and [[Mer]] each jump to their own part, and the highlighted tab shows where you are. The tools on the sheet are behind [[🛠 Verktøy]], and [[Lag]] shows the layers when the drawing has several. All the file formats are under [[⬇ Last ned]]. Figures about the plot, saved setups and help are under [[Mer]]. Change the language with 🌐 below the drawing. On a tablet the same tabs are in the panel beside the drawing.

You can change the language at any time with 🌐, also inside the windows and in the menu where you choose a drawing. The drawing, the settings and your place are kept. What you have written yourself is not translated.

### Simple or all settings {#niva}

At the top of the panel you choose [[🌱 Enkel]] or [[🛠 Alle innstillinger]]. Simple shows the most important settings for each algorithm, and [[Plassering på arket]] with rotation, size and position. The drawing is the same, and nothing is lost when you switch.

The algorithms in “Nature” and “Culture and crafts” also have [[Kom i gang]] at the top: Press a starting point, and all the fields are set for you. Then change what you like. [[🛠 Alle innstillinger]] has the same fields as [[🌱 Enkel]], and all the others. If you do not like the result, [[‹ Tilbake til det du hadde]] brings back the drawing from before. The button also appears when you use a saved setup.

At the bottom of each section you see how many settings are hidden. Click there to show them without switching view. If you cannot find a setting mentioned in this guide, click there, search for it or switch to [[🛠 Alle innstillinger]]. The dice can also change hidden settings, but never the ones you have locked or changed yourself.

The explanations are closed from the start. Press the “?” next to the name of a setting to read its explanation, and press again to close it. The ❔ button at the top opens or closes them all at once. If you are looking for something specific, type it in the [[Søk i innstillingene]] field. The search also finds settings that are hidden.

The [[Om algoritmen]] box also tells you how to use the algorithm and which settings to try first. The box only opens when you press it, and closes again when you switch algorithm. The blue “?” button on the drawing explains the buttons there.

## Choose and adjust an algorithm {#algoritme}

### Find the right algorithm {#finn}

Press [[Velg hva du vil tegne]] and choose an area: [[Spiraler, kurver og 3D]], [[Geometriske mønstre]], [[Organiske mønstre]], [[Natur]], [[Kultur og håndverk]], [[Foto til tegning]], [[Kart og landskap]], [[Pensel og maling]] or [[Tekst, kalender og lyd]]. Then choose a group, then a drawing, and finally a variant, for example the species in [[gen:skeletons]]. Drawings without variants open right away. [[Åpne uten å velge]] keeps the settings the drawing had. Where there is a lot to choose from, there are more levels on the way, for example [[Natur]] › [[Planter]] › [[Trær]] › [[gen:treeCrown]] › [[Løvtrær]], and then the species. The row at the top shows where you are, and [[Bytt]] takes you back to a level. [[‹ Tilbake]] goes one step back, both in the overview and above the drawing. [[Vis alle i området]] shows all the groups together. Press the picture of the current drawing to see others in the same group. The search finds algorithms by name or by what they do, groups by name, and variants and species by their name in your language, in Norwegian or in Latin. Your favourites and the ones you used recently are below the areas. Under [[Sist brukt]], ✕ removes one drawing and [[Fjern alle]] empties the list. [[Angre]] brings it back. The button [[🏠 Hovedside]] above the drawing always takes you back to the overview. [All the algorithms](#alle) are shown together, with example pictures.

| You want | Try |
|---|---|
| A calm, mathematical figure | [[gen:mathCurves]], [[gen:harmonograph]], [[gen:spirograph]] |
| Rosettes and bands from old drawing machines | [[gen:hootNanny]], [[gen:roseEngine]], [[gen:geometricChuck]] |
| Ellipses, enlarged copies and waves from old instruments | [[gen:ellipsograph]], [[gen:pantograph]], [[gen:harmonicSynth]] |
| Sound, vibration and liquids as patterns | [[gen:eidophone]], [[gen:faraday]], [[gen:ferrofluid]] |
| A pattern that fills the sheet | [[gen:truchet]], [[gen:celticKnot]], [[gen:voronoi]] |
| A motif repeated as wallpaper, also your own | [[gen:wallpaper]] |
| Points joined like constellations | [[gen:starNet]] |
| Thick bands that pass over and under each other | [[gen:noodles]] |
| Something organic | [[gen:flowField]], [[gen:differentialGrowth]], [[gen:phyllotaxis]] |
| Growth rings in a tree trunk or a board | [[gen:wood]] |
| The rings of a log or board you have photographed | [[gen:wood]] |
| A tree by species, or a tree photographed against the sky | [[gen:treeCrown]] |
| A spider web, with or without dew | [[gen:spiderWeb]] |
| A leaf with all its veins | [[gen:leafVeins]] |
| A stinging nettle from an old woodcut | [[gen:nettles]] |
| A wild plant from an old woodcut | [[gen:wildPlants]] |
| A fern frond | [[gen:ferns]] |
| Bark of a tree | [[gen:bark]] |
| A succulent or cactus | [[gen:succulents]] |
| The underside of a mushroom | [[gen:gills]] |
| Dry plants, umbels and seed capsules | [[gen:seedHeads]] |
| Slices of onion and red cabbage | [[gen:bulbCut]] |
| Cones with spirals | [[gen:cones]] |
| Cracks in clay, ice and frost | [[gen:cracks]] |
| Cobblestones in arches and fans | [[gen:cobbles]] |
| Stone: gneiss, marble and granite | [[gen:stone]] |
| Rings, waves and reflections in water | [[gen:water]] |
| An earthquake, recorded by a real seismograph | [[gen:seismograph]] |
| Galleries left by bark beetles | [[gen:beetleTracks]] |
| Lichen on stone | [[gen:lichen]] |
| Shells, snails and nautilus | [[gen:shells]] |
| Ink on water in rings, as in suminagashi | [[gen:suminagashi]] |
| Marbled paper with combed waves, fans and curls | [[gen:marbling]] |
| Painted wood grain on doors, chests and veneer | [[gen:graining]] |
| Marble painted on columns, floors, walls and table tops | [[gen:paintedMarble]] |
| Cracks in the glaze on vases and plates, and in the wax on batik | [[gen:crazing]] |
| Paste paper with comb, fingers and stamps | [[gen:pastePaper]] |
| Shibori: cloth that is folded, bound and dyed | [[gen:shibori]] |
| A pattern made from a name, for cards and gifts | [[gen:nameSashiko]] |
| Ink blots, splashes, drips and folded blots | [[gen:inkBlot]] |
| Feathers from birds and feathered dinosaurs | [[gen:feathers]] |
| Skeletons, skulls and fossils | [[gen:skeletons]] |
| Sea urchins, sand dollars and sea lilies | [[gen:seaUrchins]] |
| Starfish, crabs, Norway lobster, prawn and seaweeds after old drawings | [[gen:seaLife]] |
| Birds traced from old wood engravings | [[gen:birds]] |
| Fox, badger, squirrel and other mammals traced from old wood engravings | [[gen:mammals]] |
| Bumblebees, beetles, a bug, a dragonfly and spiders traced from old books | [[gen:insects]] |
| Old natural history plates traced from the original | [[gen:oldPlates]] |
| Wings of dragonflies and butterflies | [[gen:wings]] |
| Fur of zebra, giraffe, tiger and leopard | [[gen:coats]] |
| Skin and scales of snakes, lizards and fish | [[gen:scales]] |
| Turtle shells | [[gen:turtleShell]] |
| Honeycombs, wasp nests and bumblebee nests | [[gen:combs]] |
| Corals, from brain coral to eye coral | [[gen:corals]] |
| Moon jellyfish and other jellyfish | [[gen:jellyfish]] |
| Rock carvings: ships, animals, wheels and foot soles | [[gen:rockArt]] |
| Old coins and gold bracteates | [[gen:coins]] |
| Chip carving, acanthus and interlaced animals | [[gen:woodCarving]] |
| Statues: Degas’s Little Dancer, Rodin’s Thinker, the rhinoceros outside the Musée d’Orsay and more, drawn from real sculptures | [[gen:statues]] |
| Paintings and murals | [[gen:paintings]] |
| Wrought-iron gates, leaded glass and lace | [[gen:latticework]] |
| A photo as a drawing | [[gen:photoSketch]], [[gen:stippling]], [[gen:crossHatching]] |
| A photo drawn with straight lines | [[gen:squiggleCam]] |
| A map of a place you know | [[gen:topoContours]], [[gen:streetMap]], [[gen:circleMap]] |
| The path of a planet seen from Earth | [[gen:planetLoops]] |
| Text, a letter or a card | [[gen:textFrame]] |
| A poster with a heading and your own designs | [[gen:poster]] |
| A word cloud or a pattern of words | [[gen:wordPattern]] |
| Something to paint with a brush | [[gen:brushStrokes]], [[gen:paintFromImage]] |

### Adjust with the sliders {#glidebrytere}

- The sliders have fine, detailed and low numbers on the left, and coarse, simple and high numbers on the right. Where the number is a count, such as lines or points, there are few on the left and many on the right.
- [[Detaljnivå]] is stepless in every tool that has it. On the far left all the details are included, and towards the right they gradually become fewer, until only the main shape is left. The name of the level is shown below the slider.
- Press the number to type a value. It can also be outside the range of the slider.
- ⚠ below a setting means that the value makes the calculation heavy.
- ☆ next to a setting collects it under [[★ Favoritter]].
- [[↶ Angre]] goes one step back, ↷ goes forward again. Undo covers everything you do to the drawing, including the image, cleaning, the eraser, the brush, uploaded files and fonts.
- [[⟲ Nullstill]] at the top sets everything back to the start with one press: shape, frame, symmetry, effects, layers and the settings for the drawing. The drawing you have chosen, the image, the paper, the place on the map and the pen are kept. [[↶ Angre]] brings everything back.
- [[⤢ Pass inn i margene]] below the drawing makes the whole design as large as it can be without anything being cut off at the margin. If the image has been enlarged or moved, the whole image is put back in place. [[↶ Angre]] brings the old version back.

### The dice and the seed {#seed}

Many algorithms use randomness, and you can control it in two ways:

- **The dice** ([[🎲 Tilfeldig design]]) gives a new design. Every tool has several tried and tested combinations, and the dice picks one of them and varies the numbers within what goes together. If the drawing comes out almost empty or completely black, the program rolls again by itself. Whatever you have locked with 🔒 or changed yourself is kept. [[Glem mine endringer]] releases them again, except for the locked ones.
- **The seed** is the number that starts the randomness. A new number gives a new variant in the same style. The same seed and the same settings always give exactly the same drawing.

Some algorithms are pure mathematics or follow an image. There the seed changes nothing, and the program tells you so.

### Compare two variants {#sammenlign}

Press [[⇄ Sammenlign]] to keep the drawing as variant A. Change something and press again to see A and the new one side by side. Then choose which one to use.

### Place several drawings on top of each other {#lagstabel}

1. Make the first drawing.
2. Press [[+ Legg til lag oppå]] and choose a new algorithm.
3. Press a layer in the list to edit it. The tick box turns the layer on and off.
4. Under [[Plassering på arket]] each layer can be moved, rotated and made smaller, so several designs can stand side by side.

When a text or another drawing lies on top of a pattern, the layer can be given space around it. Choose for example [[Luft 1.5 mm]] at the layer in the list. The lines in the layers beneath are then cut away close to the strokes, so the text stands out clearly.

Each layer gets its own layer number in the file and can be plotted with its own pen. When **[[Behold forrige algoritme som lag når du bytter]]** is ticked, a new algorithm is placed on top instead of replacing the old one.

### Tips for some algorithms {#tips}

- **[[gen:celticKnot]]:** Choose a [[Stil]] first. Press [[✂ Endre knuten]] below the drawing, and press a crossing to turn it into a bend. Press once more to undo it.
- **[[gen:noodles]]:** Choose a [[Stil]], such as [[Slanger]] or [[Tau]]. [[Rutestørrelse (mm)]] sets how big the bands are, and [[Lengste bånd (ruter)]] how far they can grow. Choose a shape under [[Form]], and the bands stay inside it. [[Antall linjer inni båndene]] fills them with lines along the band, and [[Avstand fra kanten til det som er inni (mm)]] keeps lines, pattern and fill away from the edge. [[Støy i kantene (%)]] makes the bands uneven. The other choices are in groups that open with a tap.
- **[[gen:maze]]:** Choose [[Sekskantede ruter]] or [[Trekantede ruter]] under [[Form]] in the panel for the maze. If a shape such as a heart or circle is chosen for the whole drawing, the maze is built inside it. [[Tegn løsningen på eget lag]] shows the way in a colour of its own.
- **[[gen:spaceFilling]]:** Start with few levels. Each level makes the line much longer.
- **[[gen:wood]]:** Choose [[Treslag]] and [[Detaljgrad]] first. With [[Kreativt: fyll valgte deler med mønster]] you can fill only the heartwood, for example. Increase [[Minste avstand mellom linjene (mm)]] if the ink runs together. Use [[Snitt]] to choose end grain or a board. In a board, [[Lengde på buene]] and [[Avstand fra margen]] control the cathedral pattern, and the rings bend around the knots. [[Stående årringer (skåret gjennom margen)]] gives straight lines, with ray flecks in oak and beech. Under [[Tørkesprekker]] you can let the rings break, and [[Etikett med latinsk navn og antall årringer]] writes the name at the bottom of the sheet.
- **[[gen:wood]] from a photo:** Choose [[Leses fra et foto]] under [[Årringene kommer fra]], and upload a photo of end grain, taken straight from above in even light. The program finds the pith, the bark and the rings, and tells you how clear they are. If the pith is in the wrong place, press [[◎ Marg]] on the drawing and tap the middle of it. With [[◌ Bark]] you set points just inside the bark. Drag [[Foto / tegning]] to compare the image with the drawing. Choose the blue channel under [[Les årringene i]] if the rings are faint. If the image shows a board, choose that under [[Bildet viser]]. The rings are then followed along the grain, also around knots. [[Jevne linjer langs fibrene]] makes faint woods look good too. Under [[Tegningen viser]] you choose whether only the photo is drawn, or whether the wood continues in a fictional part. The fictional part uses the ring widths from the photo and lies in its own layers. Drag [[Fra virkelighet til fantasi (%)]] to make it wilder.
- **[[gen:treeCrown]]:** Choose [[Art]], and a tree grows with the crown shape and branches of that species. [[Variant av trærne]] gives a new tree of the same species, and [[Fra virkelighet til fantasi (%)]] gives curls, angles or a twisting trunk. With [[Legg til]] the tree gets leaves, roots or rings in their own layer. Choose [[Leses fra et foto]] under [[Treet kommer fra]] to use your own picture of a tree against a bright sky. With [[Tegn treet som]], branches give one line per branch and an outline for the trunk, which suits trees without leaves. A silhouette gives a closed outline with openings for the light, which suits trees with leaves and cutting machines. Fill the silhouette with [[Fyll i treet]]. [[Detaljnivå]] goes from only the main shape to every twig. Under [[Tegningen viser]] the twigs can keep growing, or the tree can get leaves, roots or rings in their own layers.
- **[[gen:spiderWeb]]:** Choose [[Art]], and the web is drawn the way that spider builds it. [[Duggdråper]] puts dew on the threads in its own layer, and [[Vind og slitasje]] makes holes. [[Fra virkelighet til fantasi (%)]] turns the web into arcs, a flower, a star or a swirl. With [[Nettet kommer fra]] set to a photo, spokes, capture thread and drops are read from your own picture. Take it straight from the front against a dark background. The dome web is traced stroke for stroke from an old book on spiders.
- **[[gen:leafVeins]]:** The first fourteen choices in [[Art]] are real tree leaves, traced from prints in Alois Pokorny's book of 1864: the outline and veins are the leaf's own. With [[Nerver (alle ← → bare de bredeste)]] the veins come in gradually, from the widest to the finest net. The leaves can be made smaller, turned and mirrored, but not reshaped. The other leaves are computed and have all the choices below. [[Detaljnivå]] decides whether only the main vein is drawn, or also the side veins, the cross veins and the fine net. Several leaves can lie in rows, scattered, in a wreath or on a twig. With [[Bladet kommer fra]] set to a photo, the veins are read from your own leaf. Hold the leaf against the light when you take the picture. [[Ulikhet mellom de to halvdelene (% av det vanlige for arten)]] controls how symmetrical the leaf is: 0 gives two equal halves. [[Lokale skjevheter (% av det vanlige for arten)]] adds small flaws here and there, and [[Bølger i bladet (%)]] lifts the edge. [[Naturlige ulikheter (%)]] makes each leaf an individual, and [[Gnag og hull (%)]] gives worn leaves. With [[Fra virkelighet til fantasi (%)]] you also choose [[Fantasien går mot]]: curls, spikes, frills or deep lobes. Ginkgo, horse chestnut, monstera and white water lily are included too: the veins of ginkgo fork in two, and monstera gets slits and holes.
- **[[gen:nettles]]:** Each drawing is traced line by line from an old woodcut or wood engraving, and nothing is computed. Choose [[Brennesle]]: common nettle or small nettle as a whole plant with root (Leonhart Fuchs, 1542), shoots with flowers, male flower, female flower, flower cluster, fruit or stinging hairs seen in a microscope. [[Detaljnivå]] removes small, loose groups of lines, and level 3 needs a thin pen. Place the drawing with [[Størrelse (% av arket)]] and [[Drei tegningen (°)]]. Under [[Hull mellom streker]] you choose whether small breaks from the print stay as they are, are closed where the scan shows ink, or whether the lines are made continuous. The joins are in a layer of their own. A link to each original is under “About the algorithm”.
- **[[gen:wildPlants]]:** Common wild plants, traced line by line in the same way as the nettles. Choose [[Plante]] among 50 drawings: black nightshade, coltsfoot, great mullein, dark mullein, elder, dandelion, greater plantain, ribwort plantain, daisy, heather, wild strawberry, common poppy and cornflower as a whole plant (Leonhart Fuchs, 1542), or shoots of black nightshade and bittersweet with flowers and berries (W. H. Fitch, 1880), or cloudberry, dwarf cornel, cowberry, wood crane’s-bill, herb-Paris, bog bilberry, rosebay willowherb, May lily, bog arum, germander speedwell, yellow iris, wood anemone, dog-rose and ragged-robin as copper engravings from Flora Danica (1761–1771). The copper engravings have a great many fine lines and need a thin pen. Paper specks outside the plant have been removed. With [[Streker]] you can choose “Outline only” for them: then only the edge of the shape is drawn, with few lines. The newest are reinterpreted from painted plates in C. A. M. Lindman’s “Billeder af Nordens Flora” (1901 and 1917): oxeye daisy, bilberry, marsh marigold, wood anemone, common ragwort, goldenrod, guelder-rose, cowslip, meadow buttercup, liverleaf, globeflower, columbine, wood-sorrel, common bird's-foot-trefoil, red clover, raspberry, stone bramble, purple-loosestrife, lily of the valley, bog asphodel and lady's-slipper orchid. Under the colour there are printed black lines. They have been followed and joined, so the pen is seldom lifted. The darkest shading is left out. In the picker they are grouped by habitat. [[Detaljnivå]], [[Størrelse (% av arket)]], [[Drei tegningen (°)]] and [[Hull mellom streker]] work as in [[gen:nettles]]. The elder and the heather have a great many lines and take the longest to draw. A link to each original is under “About the algorithm”.
- **[[gen:ferns]]:** Ferns divided into pinnae and pinnules, in twelve species. Six species are traced stroke for stroke from Newman's wood engravings of 1854: male fern (Dryopteris filix-mas), bracken (Pteridium aquilinum) with rhizome and young shoots, lady fern (Athyrium filix-femina), polypody (Polypodium vulgare), hard fern (Struthiopteris spicant) and maidenhair spleenwort (Asplenium trichomanes). Four are reinterpreted from painted plates in Lindman (1917): beech fern (Phegopteris connectilis), hart's-tongue (Asplenium scolopendrium), royal fern (Osmunda regalis) and wall-rue (Asplenium ruta-muraria). The built versions of these are no longer in the list. [[Hvor utrullet bregna er (%)]] curls the tip like a young fern, and [[Vis undersiden med sporehoper]] draws the spores in their own layer.
- **[[gen:bark]]:** Choose a tree under [[Slags tre]]. Oak and ash get lengthwise ridges, pine and spruce get plates and scales, plane gets flakes, and birch, cherry and beech get horizontal marks. [[Hvor mye barken har sprukket eller skallet av (%)]] makes the tree older.
- **[[gen:succulents]]:** Rosettes and ball-shaped cacti are seen straight from above. [[Se planten på skrå (0° = rett ovenfra)]] tilts them. [[Tett i et bed, i ulike størrelser]] fills the whole sheet. [[Blomster (%)]] puts flowers in their own layer.
- **[[gen:gills]]:** The underside of eight kinds of mushroom, with gills, ridges, pores or spines. If the ink runs together at the stem, increase [[Minste avstand mellom skivene ved stilken (mm)]]. The drawing cannot be used to decide whether a mushroom is edible.
- **[[gen:seedHeads]]:** Choose [[Art]] and [[Antall planter]], and let [[Vind]] bend them. The stems are single lines, while seeds and capsules are closed shapes that can be filled. [[Når noe går foran noe annet]] decides whether what is behind is hidden or shown. [[Dråper]] puts dew or rime on the ends. Your own photos work best against a bright sky or snow. The sheaf of corn is traced stroke for stroke from an old handbook of ornament.
- **[[gen:bulbCut]]:** Choose [[Snitt]]: red cabbage, onion or leek, cut lengthwise or crosswise. [[Folder (%)]] controls how much the leaves crinkle, and [[Vekstpunkter i løken]] gives several shoots with rings around each. If the ink runs together, raise [[Minste avstand mellom linjene (mm)]]. With [[Snittet kommer fra]] set to a photo, the layers are read from your own cut. Wipe off the moisture and take the picture straight from above.
- **[[gen:cones]]:** Choose [[Art]] and drag [[Hvor åpen kongla er (%)]]. With 90° in [[Se kongla fra (0° = siden, 90° = stilken)]] you see the scales as a rosette. [[Naturlige ulikheter (%)]] makes the scales differ, and under “Shape of the cone” the cone can bend, open unevenly and lose scales. [[Fantasien går mot]] gives curls, petals, spikes or a twisted cone. [[Tegn spiralene]] shows the crossing spirals, for example 8 one way and 13 the other. [[Fyll i skjellene]] can fill every other spiral. Your own photos work best with one cone against a calm background.
- **[[gen:cracks]]:** Under [[Slags]] you choose dry clay, ice or frost on a window. [[Ganger leira har vært våt og tørr]] changes the junctions: right angles the first time, hexagons after more rounds. With [[Bredde på sprekkene (mm)]] at 0, each crack is drawn as one line. With [[Sprekkene kommer fra]] set to a photo, you can choose whether the cracks are drawn as lines or the flakes as closed shapes.
- **[[gen:cobbles]]:** Choose [[Leggemønster]] and [[Bredde på steinene (mm)]]. [[Slitte hjørner (%)]] makes the stones old, and [[Gress i fugene (%)]] adds small tufts in their own layer. Drag [[Fra virkelighet til fantasi (%)]] to let the stones dissolve towards the top. Take your own photos straight from above in low light from the side.
- **[[gen:stone]]:** Under [[Slags stein]] you choose gneiss, quartz veins, bare rock, marble, granite or pebbles. In gneiss, [[Folder (%)]] controls how much the layers bend, and [[Antall øyne av feltspat]] adds large crystals. [[Fyll]] gives the dark layers tone. In your own photos of banded stone, the borders between light and dark are read; for marble, choose veins under [[Tegn det som er lest, som]]. Under [[Steinen sees]] the stone can be shown in a microscope, as a thin section. Choose [[Bergart i tynnslipet]], mix the minerals yourself or draw named samples of each mineral. [[Drei bordet i mikroskopet (°)]] makes some grains dark and others light, and each colour is in its own layer. In your own microscope photos, the grains are read by colour.
- **[[gen:water]]:** Under [[Vannet viser]] you choose rings from drops, ripples, a reflection or the light pattern on the bottom. Where rings meet, the waves add up. In the reflection, [[Uro i vannet (%)]] breaks up the trunks. [[Fyll]] hatches the wave crests. Your own photos work best when the water has clear light and dark areas.
- **[[gen:seismograph]]:** Choose a well-known earthquake under [[Jordskjelv]], and it works offline too. For your own date, choose [[Seismograf]], [[Dato (UTC)]], [[Klokkeslett (UTC)]] and [[Lengde]] and press [[Hent målinger]]. [[Nyeste dag]] gets the latest full day the station has delivered, usually a few days old, and [[Finn jordskjelv denne dagen]] shows what happened. The recordings go back to 1988. Under [[Tegnes som]] you choose a paper drum, ridge lines, a spiral, three directions or the path of the ground. The source is written on the sheet by itself and should stay there when the drawing is shared or sold.
- **[[gen:beetleTracks]]:** Choose [[Slags barkbille]]. Each species has its own pattern: a star, a walking stick, a gull or a fan. [[Lengde på larvegangene (%)]] and [[Antall larver (%)]] make the pattern denser. Level 4 also draws the wood grain, on a layer of its own. Take your own photos straight towards the bark in low light from the side.
- **[[gen:lichen]]:** Under [[Slags lav]] you choose map lichen, ring lichen or leafy lichen. [[Hvor mye av steinen som er dekket (%)]] decides whether the patches grow together into a map. [[Bredde på den svarte kanten (mm)]] makes the borders thicker. Closed patches can be filled with [[Fyll]].
- **[[gen:shells]]:** Mussels and snails from the copper engravings in Thomas Pennant’s natural history book from 1777, traced stroke by stroke from the scan of the original. Choose [[Slags skjell]], for example great scallop, common whelk or Roman snail. Press [[🖼 Vis bildet]] above the sheet to see the original behind the drawing. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] and [[Mørke partier (som originalen ← → lysere)]] are faithful to the original at the far left. The strokes of the engraving lie very close together. With an ordinary pen, or when the shell is small, move [[Luft mellom strekene (mm, alle strekene ← → færre)]] to the right: then a stroke is only included where there is room for it. [[Ulike skjell og snegler på samme ark]] gives a collection, and [[Plassering]] puts them in rows or scattered as on a beach. The nautilus is not in the book and is calculated. Your own photos work best with one shell against a calm background. The source and links to the pages in the book are under [[Om algoritmen]].
- **[[gen:suminagashi]]:** Choose the number of [[Steder det dryppes blekk]] and [[Blekkringer på hvert sted]]. [[Pust over vannet (%)]] bends the rings, and [[Drag gjennom ringene]] pulls them out as with a hair or a fan. The rings never cross each other. Choose the photo under [[Ringene viser]] to get more lines where the picture is dark.
- **[[gen:marbling]]:** Choose a named pattern under [[Mønster]], such as nonpareil, peacock or French curl. [[Størrelse på dråpene (mm)]] and [[Avstand mellom tennene i kammen (mm)]] give coarse or fine patterns, and [[Hvor langt kammen drar fargen (%)]] makes the arches deeper. Each colour gets its own layer. Under [[Mønsteret kommer fra]] the pattern can be read from a photo of marbled paper, or your own photo can be drawn with the lines. [[Antall linjer i hver dråpe]] gives more lines and a darker colour. Under [[Linjene i dråpene]] the lines can get space towards the edge, a varying number and noise.
- **[[gen:graining]]:** Choose [[Treslag eller pynt]] and what [[Ådringen ligger på]], such as a door, a chest of drawers or mirrored veneer. [[Avstand mellom årene (mm)]] gives coarse or fine graining, and [[Slitt kam (%)]] leaves small gaps in the lines. Under [[Ådringen kommer fra]] the grain can be read from a photo of a grained surface, or your own photo can be drawn with the grain.
- **[[gen:paintedMarble]]:** Choose [[Slags marmor]] and what [[Marmoren er malt på]], such as columns, a chequered floor or a table top. [[Den andre marmoren]] is used in plinths, frames and every other tile. [[Slør i bunnen (%)]] makes the ground lighter or darker. Under [[Marmoren kommer fra]] the veins can be read from a photo of marble, or your own photo can be drawn in the marble.
- **[[gen:crazing]]:** Under [[Slags]] you choose glaze with large and small cracks, raku, snowflakes or batik. The glaze is placed on a plate, a bowl, a jar, a vase or the whole sheet with [[Glasuren ligger på]]. [[Avstand mellom sprekkene (mm)]] and [[Fine sprekker mellom de store (%)]] decide how dense it gets. For batik you choose [[Figurer på stoffet]], and [[Krøllet i én retning (%)]] lays the cracks along the creases. Under [[Sprekkene kommer fra]] the cracks can be read from a photo.
- **[[gen:pastePaper]]:** Choose [[Mønster]], such as waves, basket weave, fans or pulled paper. [[Tenner på kammen]] and [[Avstand mellom tennene (mm)]] decide how wide the comb is, and a few wide teeth look like fingers. [[Stempel]] places figures on top, and they wipe out what was underneath. [[Penselstrøk i bunnen]] shows the paste where the comb has not been. Under [[Mønsteret kommer fra]] the tracks can be read from a photo, or your own photo can be drawn in the pattern.
- **[[gen:shibori]]:** Choose [[Måte]]: folded, wrapped around a pole, bound or stitched. [[Størrelse på mønsteret (mm)]] is the width of the folds or the distance between the circles, and [[Hvor langt fargen trekker inn (%)]] decides how much stays white. When folding, the cloth can be clamped with a block under [[Klemt med]], and [[Tegn brettene]] shows where to fold. Under [[Mønsteret kommer fra]] the pattern can be read from a photo of dyed cloth, or your own photo can control where the dye gets in.
- **[[gen:wallpaper]]:** Choose [[Slik gjentas motivet]]: There are exactly seventeen ways, and each has a name that says what it looks like. Choose [[Flagg (viser best hva som skjer)]] under [[Motiv]] to see how the motif is moved and mirrored, then change to another motif, [[Egne bokstaver]] or [[Eget design fra en fil]]. Motifs larger than a hundred per cent are cut at the edge of their area, so the lines meet in the mirrors.
- **[[gen:starNet]]:** [[Naboer hvert punkt bindes til]] decides whether you get an open constellation or a dense web. Choose where [[Punktene ligger]], and turn on [[Bind sammen alle gruppene]] if everything should hang together.
- **[[gen:nameSashiko]]:** Type a [[Navn eller ord]]. Vowels and consonants decide whether each row starts with a stitch or a gap, so the name becomes a pattern. Names with the same rhythm get the same pattern. Choose [[Fem sting for hver bokstav (helt eget mønster)]] under [[Bokstavene leses som]] if the name should have its own. With [[Eget ord på langs]] two names become one pattern.
- **[[gen:squiggleCam]]:** Under [[Linjene]] you choose [[Rette linjer der bildet er mørkt nok]] for a clean look that suits a ballpoint pen. [[Tegn der bildet er mørkere enn]] decides how much of the picture is included, and [[Gråtoner]] how many steps there are from light to dark.
- **[[gen:inkBlot]]:** Choose [[Slags klatt]], such as a drop, running ink or folded paper. [[Fyll i klatten]] can follow the depth of the ink, with most lines where it is dark. [[Ringer rundt klatten]] and [[Mønster i bakgrunnen]] make the rest of the picture, also around a completely white blot. Under [[Klatten kommer fra]] your own shape is read from Krita, Procreate, paper or a photo, and [[Grense mellom blekk og papir]] decides how much is included. [[Bruk klatten som form for et annet mønster]] turns the blot into a frame for anything else.
- **[[gen:feathers]]:** Choose [[Art]], from jay and tawny owl to peacock and Microraptor. [[Tegnemåte]] switches between a lifelike feather, with the vane in small tufts and soft down, and a simple one with a closed outline. [[Plassering]] places several feathers in rows, in a fan, in a wreath or scattered. [[Slitasje og glipper i fanen (%)]] makes the feather look more used. Under [[Slags fantasi]], the ends can curl into spirals, or the vane can get peacock eyes.
- **[[gen:skeletons]]:** Choose [[Art]], and the whole skeleton or a part under [[Vis]]. All the species are traced line by line from old plates: eight dinosaurs, the early bird Archaeopteryx, an ichthyosaur, rock dove, cat, cobra, adder, common flying dragon, frog and three fish. [[Detaljnivå]] decides whether only the edges are drawn, or the shading strokes and the shortest strokes too. [[Ytterkanten av skjelettet]] can be drawn as one continuous line. Choose different species on the same sheet for a sheet of skulls. The shadow is the strokes from the plate, but under [[Skyggen på knoklene]] it can also follow the light, which is moved with “☀ Light” on the drawing. Under [[🛠 Alle innstillinger]] the skeleton can be set in a stone slab, like a find. [[Avtrykk av fjærene]] shows Archaeopteryx as in the well-known Berlin fossil, with spread wings and feathers along the tail. Drawings saved with the older, built-up skeletons open as before.
- **[[gen:seaUrchins]]:** Choose [[Art]]. The list has sea urchins, heart urchins, a sand dollar and fossil sea lilies. The starfish and brittle stars have moved to [[gen:seaLife]], where they are traced from real drawings. [[Pigger på skallet]] shows the animal with spines or as an empty shell. From the start the shell has no spines. With [[Skyggelegging]] you can move the light. Under [[🛠 Alle innstillinger]] you choose how [[Skallet sees]], and can set fossils in a stone slab. With [[Slags fantasi]] the animals get another number of rays, twigs or spirals.
- **[[gen:seaLife]]:** Every motif is traced stroke by stroke from an old drawing in a book. The echinoderms are from Edward Forbes (1841). The seaweeds and the other animals are from William Henry Harvey (1849). The crustaceans are from K. Stephensen (1910). Nothing is computed. Choose [[Dyr eller alge]]: starfish, brittle stars, a Gorgon's head, a young feather star, a sea urchin, a sea cucumber, a sea pen, a tube worm, six seaweeds and nine crustaceans: edible crab, harbour crab, masked crab, great spider crab, long-legged spider crab, hermit crab, squat lobster, Norway lobster and northern prawn. The names are the ones used today, in every language. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] and [[Mørke partier (som originalen ← → lysere)]] are faithful to the original at the far left. All the strokes need a thin pen and plenty of time. With [[Størrelse (% av arket)]] and [[Drei tegningen (°)]] you place the drawing. A link to each original is under [[Om algoritmen]].
- **[[gen:birds]]:** Birds from the wood engravings in William Yarrell’s 19th century bird book, traced stroke by stroke from the scan of the original. Choose [[Art]], for example tufted duck, Eurasian eagle-owl or northern lapwing. Turn off [[Omgivelsene i bildet]] to draw the bird alone. Press [[🖼 Vis bildet]] above the sheet to see the original behind the drawing. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] and [[Mørke partier (som originalen ← → lysere)]] are faithful to the original at the far left. The drawings are made for a thin pen, about 0.3 mm on A4. With a wider pen, move [[Mørke partier (som originalen ← → lysere)]] to the right. The source and a link to the page in the book are under [[Om algoritmen]].
- **[[gen:mammals]]:** Whole animals from the wood engravings in Thomas Bell’s book on mammals from 1874 and in Brehm’s work on animal life (reindeer from 1877 and elk from 1891), traced stroke by stroke from the scan of the original. Choose [[Art]]: red fox, Eurasian badger, European hedgehog, red squirrel, brown hare, mountain hare, common seal, Eurasian otter, red deer, roe deer, reindeer or elk. From the start the animal is drawn alone on a clean background. Turn on [[Omgivelsene i bildet]] to include plants, ground and sky, which gives many more pen lifts. Press [[🖼 Vis bildet]] above the sheet to see the original behind the drawing. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] and [[Mørke partier (som originalen ← → lysere)]] are faithful to the original at the far left. The drawings are made for a thin pen, about 0.3 mm on A4. With a wider pen, move [[Mørke partier (som originalen ← → lysere)]] to the right. The source and a link to the page in the book are under [[Om algoritmen]].
- **[[gen:insects]]:** Whole animals from nineteenth-century books: beetles from Spry and Shuckard, bumblebees and a dragonfly from Shuckard and Brehm, and spiders from Brehm and Blackwall, traced stroke by stroke from the scan of the original. Choose [[Art]]. The list has bumblebees, beetles, a firebug, a dragonfly and spiders, and the giant and the common house spider are separate species. Some of the originals are coloured by hand. There only the print is included, not the colour. Press [[🖼 Vis bildet]] above the sheet to see the original behind the drawing. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] and [[Mørke partier (som originalen ← → lysere)]] are faithful to the original at the far left. The drawings are made for a thin pen, about 0.3 mm on A4. With a wider pen, move [[Mørke partier (som originalen ← → lysere)]] to the right. The source and a link to the page in the book are under [[Om algoritmen]].
- **[[gen:oldPlates]]:** Drawings from old natural history plates that are out of copyright: fish from Bloch, twelve fish from Cornwall in John Ray and a bird skeleton from Eyton. The lines are traced from the scan of the original, stroke by stroke, and nothing is redrawn. Choose [[Motiv fra plansjen]]. The motif carries today's name and today's Latin name. The name printed on the plate is in the list of sources. Press [[🖼 Vis bildet]] above the sheet to see the original behind the drawing. Three sliders decide how close to the original the drawing stays, and at the far left all three are faithful to it. [[Sammenheng (som originalen ← → mest sammenhengende)]] closes small gaps, fastens loose ends and evens the strokes. [[Detaljer (alle strekene ← → bare de store linjene)]] removes the smallest strokes first. [[Mørke partier (som originalen ← → lysere)]] thins out where the strokes lie closest. [[Ferdig valg]] sets all three at once. The connections across gaps are in a layer of their own, so they can be drawn with their own pen or removed. For a freer look, choose a hand under [[Håndtegnet uttrykk]]. The source and a link to the whole plate are under [[Om algoritmen]].
- **[[gen:wings]]:** Choose [[Art]], and under [[Vis]] whether you want the whole animal or a single wing. The large veins are fixed for the species, while the small cells are new for every [[Variant av vingene]], as they are in nature. [[Størrelse på cellene i vingenettet (%) (fin ← → grov)]] makes the net finer or coarser. With the species Dione the wing veins are drawn stroke for stroke after a drawing from 1898.
- **[[gen:coats]]:** Choose [[Dyr]]. The pattern is drawn with small hairs that follow the fur, or as outlines under [[Mønsteret tegnes med]]. [[Størrelse på mønsteret (mm)]] controls the spots and stripes, and [[Avstand mellom hårene (mm)]] how dense it gets. Many hairs take a long time to plot.
- **[[gen:scales]]:** Choose [[Art]]. Under [[Vis]], snakes can lie coiled or winding as whole animals, or be shown as skin across the sheet. Fish and lizards are shown as skin. [[Skyggelegging]] gives the scales depth.
- **[[gen:turtleShell]]:** Choose [[Art]], or a collection. Every plate has rings from its growth, and [[Avstand mellom vekstringene (mm)]] sets how close they are. The right and left sides are never quite alike.
- **[[gen:combs]]:** Choose [[Slags bol]]. In the honeycomb the brood is in the middle, then pollen and then honey. [[Celler med innhold (%)]] at 0 gives an empty comb. Under [[🛠 Alle innstillinger]], [[Andel store celler (%)]] controls how many cells get five or seven sides.
- **[[gen:corals]]:** Choose [[Slags korall]] and [[Størrelse på daler, kopper og greiner (mm)]]. Brain, star and mushroom corals are round, while staghorn coral, sea fan and eye coral grow upwards. [[Hvor tett den vokser (%)]] gives more branches or cups.
- **[[gen:jellyfish]]:** Each jellyfish is traced line by line from an old pen drawing in “Nordisches Plankton” (1903 and 1906). Nothing is computed. Choose [[Manet]]: moon jellyfish from the side or from below, lion's mane jellyfish from above, barrel jellyfish, helmet jellyfish or a young sea gooseberry. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] and [[Mørke partier (som originalen ← → lysere)]] are faithful to the original at the far left. To the right, small gaps from the print are closed, and the joins are in a layer of their own. Place the drawing with [[Størrelse (% av arket)]] and [[Drei maneten (°)]]. The source and a link to each original are under [[Om algoritmen]].
- **[[gen:rockArt]]:** Choose a [[Motiv]]: Bronze Age farmers, Stone Age hunters, one figure alone, or the rock at Tegneby in Tanum, traced edge by edge from Oscar Montelius’ drawing of 1906 and kept as it stands on the rock. Under [[Slik er de laget]] you choose pecked, outline, one line per groove or painted in red. [[Slitasje (%)]] lets wind and weather take parts of the figures, and [[Slags fantasi]] gives spirals, repeated outlines or ships with legs. With a photo you choose [[Fotoet viser]]: in side light every groove becomes one line, and painted figures are read as areas. Rock carvings are protected, so do not walk on them and do not use chalk.
- **[[gen:coins]]:** Choose a [[Type]], and write your own [[Tekst rundt kanten]]. [[Bord rundt motivet]] gives beads, a twisted cord or stamped triangles. Under [[🛠 Alle innstillinger]] you can wear the coins down, cut them in two or four and turn them. If you have a photo of a coin, choose under [[Formene tegnes som]] whether you want outlines or one line along the middle.
- **[[gen:woodCarving]]:** Choose the [[Slags skjæring]]. Chip carving can sit on a board, a long mangle board or a round lid, chosen under [[Form på treet]]. [[Størrelse på mønsteret (mm)]] decides how many rosettes or spirals there is room for. [[Slags fantasi]] mirrors the pattern as in a kaleidoscope, swirls it or makes the wood ripple. Two acanthus scrolls are traced stroke for stroke from an old handbook of ornament. Two interlaced animals are traced from Salin's book on Germanic animal ornament (1904).
- **[[gen:statues]]:** Choose a [[Statue]]: each one is drawn from a free photo of a real sculpture, and the sources are listed under “About the algorithm”. Then choose what it is [[Tegnes med]]: engraving where the lines follow the form, waves, horizontal slices or dots. Light and shadow are as in the photo. [[Detaljnivå]] adds more line directions in the shadow and the fine features. Under [[🛠 Alle innstillinger]] you find [[Speilvend statuen]] and a niche as background. Your own photo of a statue is drawn in the same way. Under “Go on from the traced drawing” you choose whether [[Hull mellom streker]] are closed, a [[Håndtegnet uttrykk]], a detail with [[Utsnitt: forstørr (%)]] and whether to [[Legg til eget lys]].
- **[[gen:paintings]]:** Choose a [[Motiv]] and [[Slik er det malt]]. Each colour gets its own layer, and [[Antall farger]] decides how many pens you need. Draw the lightest first. Choose outlines and closed areas for colouring in, and add a [[Border rundt bildet]]. [[Sprekker og avflassing (%)]] makes the mural old. A painting is protected until 70 years after the artist died, so use your own pictures or paintings that are out of copyright.
- **[[gen:latticework]]:** Choose the [[Type]] and [[Størrelse på feltene (mm)]]. Turn on [[Fyll]] and each glass colour gets its own layer, while [[Felt uten farge (%)]] leaves some panes clear. [[Rammeverket tegnes som]] gives outlines, one line or dark lead. [[Slags fantasi]] makes the latticework swirl, ripple or grow leaves. A photo of a window works best from inside in daylight.
- **Latin names:** In the nature tools, the Latin name is in brackets after the name of the species, for example “Betula pendula” after the birch. If the choice is a whole genus or a group, the name of that is shown. Some choices are too broad to have one name, such as thistle and brain coral.
- **Light and shadow in the nature patterns:** Press “☀ Light” on the drawing, and drag the sun to where the light should come from. Near the middle the light is high, and along the circle it is low. The shading gets its own layer. It works for shells, feathers, skeletons, sea urchins and starfish, cones, winter seed heads, onion and cabbage, cobbles, pebbles, dry clay, bark beetle tracks, lichen, leaves, trees, rings and ripples in water, and for your own photos of most of them.
- **[[gen:moire]]:** Begin with one of the setups under “Get started”; all 25 have a small picture in the picker. A moiré pattern appears when two dense patterns that are almost alike lie on top of each other. Choose a [[Mønster]] for layer 1 and a different one in [[Mønster i lag 2]], for example rays over circles. [[Som lag 1]] gives both the same pattern. The smaller the angle, the larger the bands, so change [[Rotasjon per lag (°)]] a little at a time. The group [[Bare lag 2]] has the settings of that layer: spacing, angle, position and mirroring. Keep the lines about equally far apart in all layers, and at least two to three times the pen width, so the paper shows between the strokes. Patterns with many small shapes take a long time to plot.
- **[[gen:harmonograph]]:** Choose [[Twin-elliptisk (en pendel under en pendel)]] under [[Pendler]] to get loops like a rosette. Small changes in the tuning give completely new figures. Under [[Flere bevegelser]] the amplitude can wave, the swing can be skewed and the frequency can glide. The swing plane can also turn, the pendulums can take turns and the sheet can slide under the pen. Try one at a time first.
- **[[gen:hootNanny]]:** Each machine has the same parts as the real one. Change [[Tenner på hjul 1]] and [[Tenner på hjul 2]] to get a new figure. Some gears need many turns before the line closes. Increase [[Flest runder]] if the line stops too early.
- **[[gen:roseEngine]]:** Choose [[Kamhjul]] first, then drag [[Bølger på kamhjulet]]. [[Rosetten vris]] decides whether the rings form a basket pattern, a swirl or arcs.
- **[[gen:tideMachine]]:** Choose [[Slags tidevann]] and [[Fra dato (år-måned-dag)]]. With [[Et ekte sted i Norge]] you choose [[Sted]], from Oslo to Svalbard. The other choices are examples. Never use the drawing at sea.
- **[[gen:eidophone]]:** Type [[Toner]] such as A4 C5 E5, or choose [[Leses fra lyden]] and upload a sound. High notes give more petals.
- **[[gen:sandTable]]:** The whole drawing is one line with no pen lifts. Increase [[Avstand mellom sporene (mm)]] if the centre becomes too dark.
- **[[gen:landscape]] and the other fictional worlds:** Change the seed until you like the place. Then adjust the details.
- **[[gen:physarum]] and [[gen:reactionDiffusion]]:** These take a while to calculate. Find the look with low detail, and increase the detail at the end.
- **[[gen:jigsaw]] and [[gen:calendar]]:** Can be placed as a layer on top of another design.
- **[[gen:jigsaw]]:** Choose a shape under [[Form]] and the pieces follow it: the edge of the shape becomes the edge of the puzzle, and several shapes give several puzzles. If you rotate, move or scale the design itself, the rectangular puzzle is cut off by the shape instead. So use the settings for the shape to rotate and move it.
- **[[gen:calendar]]:** Choose a [[Oppsett]], for example [[Rund årskalender]] or [[Ukeplan]], and a [[Kant rundt kalenderen]]. Add a design of your own in [[Design i kalenderen]] as an SVG file or a saved setup (JSON). Under [[Plass til et design]] you choose where it goes. Without a file the area stays empty, so you can draw in it by hand. A design based on a photo or a map has to be loaded as SVG.
- **[[gen:poster]]:** Choose a [[Oppsett]], and write [[Overskrift (flere linjer går fint)]] and the text below. Press [[🖼 Lag plakat av tegningen]] to put the drawing on your sheet into the poster; this also works when it is based on a photo or a map. In [[Design i plakaten]] you add more, as SVG files from other projects or saved setups (JSON), up to six in total. Without a design the poster gets a ready-made motif. Choose large sheets under [[Format]].

## From image to drawing {#bilde}

{{shot:image}}

1. Choose the area [[Foto til tegning]] and an algorithm.
2. Press the field under [[Bilde]] and choose an image, or drag the image there. The latest image is remembered on your device.
3. Press [[✨ Foreslå innstillinger ut fra bildet]]. The program reads the image and sets suitable starting values. Below the button it says why, and which other algorithms also fit. If the image is a line drawing, only the lines are drawn, with no hatching over them. If the image is an old, grainy print, the grain is smoothed into tones first. If the subject is almost as light as the paper, ribs, folds and outlines are brought out with [[Lokal kontrast]]. Settings you have locked are not changed.
4. Fine-tune with the sliders.
5. Zoom in and look at the lines, and check the plot time at the top.
6. Download the SVG.

### Choose an algorithm for your image {#bildevalg}

| Your image | Algorithms that fit | Avoid |
|---|---|---|
| Line drawing, engraving or handwriting | [[gen:centerline]] | Blurred photos and noise |
| Text: book page, blackletter, screenshot | [[gen:textImage]] | Images where the subject is more than text |
| Portrait or subject in the middle | [[gen:photoSketch]], [[gen:spiralPortrait]], [[gen:concentricRings]] | Small details far from the centre |
| Clear light and shadow | [[gen:stippling]], [[gen:halftone]], [[gen:tspArt]] | Grey background with a lot of texture |
| A large, clear subject for a pattern | [[gen:photoTiles]] | Busy pictures |
| Soft transitions | [[gen:crossHatching]], [[gen:flowHatching]], [[gen:imageFlow]] | Flat, grey images |
| Clear areas of colour or a logo | [[gen:vectorize]], [[gen:connectedSketch]] | Many almost identical colours |
| Simple subject with dark outlines | [[gen:stringArt]], [[gen:greedyLines]] | Many small details |
| One distinct subject with clear colours | [[gen:crossStitch]] | Highly detailed photos |

You can also let the program choose for you: press “📷 Upload a picture” at the top of the overview “What do you want to draw?”. The tools that suit the picture best are then shown, with a short reason under each. Choose one and see the picture drawn. The picture stays with you when you go back to the overview and try another.

### Colour a photo in several layers {#fargelag}

A photo can become a precise line drawing with loose colours underneath, one layer per colour.

1. Choose [[gen:preciseLines]] and load the image.
2. Choose [[Antall fargelag]] and press [[Bygg bildet i lag]]. The layers you already had are replaced. [[↶ Angre]] brings them back.
3. Click a layer in the list to change its settings. The colour box next to the name changes the colour of the layer, and ↺ brings back the colour from the image.
4. Use ▲ and ▼ to change the order. The layer at the bottom of the list is drawn last and lies on top on the paper.

| You want | Change this |
|---|---|
| More or less detail in the line | [[Detaljer (mange ← → få)|short]] and [[Fineste detalj (fin ← → grov; mm)]] |
| Looser or tighter colour | [[Hvor løst det fargelegges (presist ← → løst)]] |
| Denser colour | [[Avstand mellom strøkene (mm)]] |
| Colour that sits slightly beside the line | [[Forskyv fargen sidelengs (mm)]] |

A sharp photo with an even background gives the best result. Plot light colours first and the line last.

If the picture is a drawing with strokes on paper, it is read as a drawing: [[gen:preciseLines]] follows the middle of each stroke, so there is one line per stroke, and [[gen:colorLayer]] fills only the strokes and the black parts. The paper inside the figure is left open. Under [[Hva linjene følger]] you choose between the middle of the strokes, the outline of the strokes and the edges in a photo.

### Draw a photo with four printing colours {#trykkfarger}

Four pens can mix every colour in the picture, as a newspaper does: cyan, magenta, yellow and black.

1. Choose [[gen:crossHatching]], [[gen:squiggleCam]], [[gen:spiralPortrait]], [[gen:halftone]] or [[gen:photoTiles]], and load the picture.
2. Choose [[CMYK: fire penner (cyan, magenta, gul, sort)]] under [[Farger]]. If you only have two pens, choose [[Sort + én farge]].
3. Adjust [[Farger: styrke]] and [[Sort: styrke]] until the picture looks right.
4. Plot yellow first, then cyan and magenta, and black last. Each colour is a layer of its own.

In [[gen:photoTiles]] you choose [[Stil]]: squares that get smaller where the picture has detail, or tiles with lines that join up.

### Make cross-stitch in colours from the image {#korssting}

The image becomes crosses as in embroidery, with one layer per colour. Each colour can have its own pen.

1. Choose [[gen:crossStitch]] and load the image.
2. Set [[Antall farger fra bildet (lag)]]. The colours come from the image, and each of them can be changed under pen colours.
3. Drag [[Forstør bildet (ganger)]] if the subject is small. [[Flytt bildet]] lets you drag it into place on the sheet, and [[Vis hele bildet]] goes back.
4. Set [[Størrelse på kryssene (mm)]] and [[Avstand mellom kryssene (mm)]]. At 0 the crosses meet in the same point.

| You want | Change this |
|---|---|
| More detail | Smaller [[Størrelse på kryssene (mm)]] or larger [[Forstør bildet (ganger)]] |
| More space and faster plotting | [[Avstand mellom kryssene (mm)]] |
| Fewer stray crosses | [[Fjern enslige sting (minste gruppe, antall sting)]] |
| Half and double crosses by the light | [[Kryssene i hver farge]] |
| One pen | [[Farger]]: [[Én farge, etter lys og mørke]] |

### Prepare the image {#bildeklar}

Open [[Bildejustering (beskjæring, bakgrunn, tone …)]] below the image.

- **Crop** to the subject, so it fills the sheet.
- **Background:** [[Fjern bakgrunn (papirtone, skygger)]] helps when the background is light and even.
- **Tone:** Dark areas get many lines. If the drawing is too dark, increase [[Hvitpunkt: så mye av det lyseste blir helt hvitt|short]]. If it is too pale, increase [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]].
- **Details:** [[Lokal kontrast]] brings out folds, ribs and outlines in light and dark parts. Use it when light parts of the subject disappear, or when dark parts become one even area.
- **Check:** The [[🖼 Vis bildet]] button by the drawing turns the photo behind the lines on and off. So does [[Vis bildet under (kun skjerm)]] in the settings. The drawing does not change, and the photo is not included in the SVG file.
- **Inverting** gives white lines on black paper. Use a white gel pen or another opaque pen.
- **Remove:** [[✕ Fjern bildet]] takes the image off the sheet and out of the storage on the device. Your image file is not touched.

### Straighten a slanted photo {#rettopp}

If the photo was taken at an angle, press [[📐 Rett opp bildet …]] below the image. The points are set on the photo, and the result is shown beside it.

1. Choose [[Hva skal rettes opp?]]. [[Skjev flate: sett fire hjørner]] suits book pages, frames and floors. [[Rund ting sett fra siden: sett en oval]] suits plates, coins and cup marks.
2. Drag the points into place. A magnifier shows the spot under your finger. The arrow keys move the selected point a little at a time.
3. Press [[Bruk bildet]]. All image algorithms now use the straightened image. [[Hent originalbildet]] goes back.

Height and width are worked out from the perspective. If the image has been cropped, the ratio may be slightly off. Correct it with [[Høyde i forhold til bredde (%)]] under [[🛠 Alle innstillinger]].

There you will also find:

- [[Buet flate: sett ni punkter]] for a rock face or wall that curves a little.
- [[Vase eller søyle: brett ut mønsteret]] flattens the pattern around a vase.
- [[Kanten brettet ut til en rett frise]] turns the rim of a plate into a straight border. [[Rett bord: legg den i en ring]] does the opposite.
- [[Dybde på skålen (°)]] and [[Sett midten for seg]] give a truer shape for deep bowls and close-ups.

Each way has a test image, so it can be tried without your own photo. Straighten the image before you use the eraser or brush, because they start over.

### Clean an image {#rensbilde}

If the image is from a book, behind glass or faded, click [[🧽 Rens bildet …]] below the image. The program suggests what kind of image it is.

- [[Fra en bok eller trykksak]] smooths out the print dots and makes the paper white.
- [[Bak glass eller av noe blankt]] fills white spots of light with the colour around them. What was underneath cannot be brought back.
- [[Svakt, falmet eller tåkete]] raises the contrast.

A detail at full size, before and after, is shown below the images. Click the photo to see another spot. Cleaning can be combined with straightening. Under [[🛠 Alle innstillinger]] each step can be adjusted separately.

### Remove something from the image {#viskelaer}

Press [[Viskelær]] below the drawing and paint over what should go. [[Gjenopprett]] paints it back. [[⤡ Krymp til det som er igjen]] crops the image to the subject. Press [[✓ Ferdig]] when you are done. The drawing is calculated again from the erased image.

[[✂ Fjern bakgrunn]] finds the subject by itself and erases everything around it, including frame and text. It works best when the background is calm and even, such as paper, a wall or a cloth. Press once more to get the background back, or adjust the result with [[Viskelær]] and [[Gjenopprett]]. If a light part of the subject is missing, drag [[Behold lyse partier]] to the right. If too much of the background remains, drag it to the left. The image stays on the device.

To remove lines in the drawing itself, use [[Visk linjer]] or [[Fjern hele linjer]] in an algorithm without an image. What you have erased follows the subject when you change the paper size, turn the sheet, or move, scale and rotate the design.

### Move nodes {#noder}

If the lines do not meet as they should, press [[✥ Flytt noder]] below the drawing and zoom in. It works in every algorithm.

- **By hand:** Drag a node to where it should be. It snaps to nearby nodes and lines when [[🧲 Fest]] is on. With [[🔗 Flytt sammen]], all lines that meet there come along. Tap a node or line to use [[＋ Ny node]], [[✕ Slett node]] and [[✂ Del linjen]].
- **Semi-automatic:** [[✨ Finn feil]] puts a ring around ends that stop short, scattered junctions, hooks and stubs. Tap a ring to fix it.
- **Automatic:** [[Rett alle]] fixes all the rings at once. [[Rekkevidde]] sets how close things must be to belong together.

The changes are kept in saved setups. Decide size and placement first: if the node no longer exists when you change a setting, the change waits until the line is there again. In knots and weaves the gaps are there on purpose, so do not fix all of them.

### Bring out or soften an area {#tone}

If an area turns out almost empty, or too dense, you can paint on it:

- [[✚ Forsterk]] gives more lines or dots where you paint.
- [[− Demp]] gives fewer.
- [[○ Fjern maling]] removes what you have painted.

The algorithm draws the area again in the same style as the rest. Set [[Størrelse]], [[Styrke]] and [[Myk kant]] at the bottom. On iPad, Apple Pencil paints right away, while two fingers zoom and move. The painting stays when you change algorithm, but disappears when you load a new image. In [[gen:centerline]] and [[gen:imageTopography]] the tool has little effect.

### Centreline: line drawings and engravings {#midtlinje}

[[gen:centerline]] places one line in the middle of each stroke. Choose [[Bildetype]] first, for example clean line drawing, photo of a book page or engraving. The algorithm can also add new hatching on a layer of its own:

- Choose hatching or cross-hatching under [[Skravering]].
- [[Mengde skravering]] and [[Tonekontrast]] decide how dark it gets.
- [[Vinkelvariasjon (°)|short]], [[Håndskjelving (mm)|short]] and [[Bue i strøkene]] make the hatching look more hand-drawn. With the value 0 it is even and mechanical.

Short strokes that belong to a pattern are kept even when they are shorter than [[Min. linjelengde (mm)|short]]. Dots and dust lying alone are removed. Untick [[Behold korte streker nær andre (fjern bare de løse)]] to remove everything shorter than the limit.

### Charcoal drawing in turns with the plotter {#kulltegning}

[[gen:charcoalGuide]] turns an image into thin pencil lines. Each line stands for a thick charcoal stroke that you draw over by hand. The number at the line is the tone: 1 is the lightest, and the highest is the darkest.

1. Try the charcoal stick on a loose sheet, and set [[Bredeste kullstrek (mm)|short]] and [[Smaleste kullstrek (mm)|short]] to what you measure.
2. Choose [[Antall toner eller farger]]. With [[Fargede kritt (farger fra bildet)]], each number is a colour. [[Detaljer fra bildet (mange ← → få)|short]] sets how much of eyes, edges and patterns is included. More detail gives more small strokes.
3. Choose [[Antall grupper]]. The smallest strokes come first, and the strokes in a group are as far apart as there is room for. The list in the panel shows the distance. More groups give more space.
4. Switch between [[● Kulltegningen]], [[✎ Strekene under]] and [[◐ Begge]] below the drawing. Press [[▶ Tur for tur]] to see how you take turns.
5. Download the SVG. Each group is a separate layer. Plot layer 1, fill the strokes with charcoal, and plot the next layer on the same sheet. Keep the sheet fixed until all the groups are done.

The charcoal is only shown on the screen. The file only has the pencil lines. [[Pause før hver gruppe]] works in the AxiDraw extension. Test it on a loose sheet if you use another plotter.

### One connected line {#sammenhengende}

[[gen:connectedSketch]] turns each colour in the image into a layer where all the lines are connected. It suits line embroidery, and plotting with almost no pen lifts.

1. Choose [[Antall farger fra bildet (lag)]]. The lightest colour counts as paper.
2. Set [[Minste avstand mellom linjene, i mørke områder (mm)|short]] so dark areas do not get too dense, and [[Største avstand mellom linjene, i lyse områder (mm)|short]] so light areas also get lines.
3. Under [[Trådene går]], choose whether the threads between the patches of colour follow the contours, run hidden under darker colours or take the shortest way.
4. Press [[🧵 Tråder]] below the drawing to see the threads as dashed lines, with their length. Press a thread to select it, or drag it to where it should go. You can also connect it to another patch or remove it.
5. To bring in more of the image, press “Fine details” or “Very fine details” at the top of the settings. Then adjust with [[Fine streker fra bildet (alle ← → ingen)|short]], [[Linjene følger lys og skygge i klatten]] and [[Detalj (fin ← → grov; mm per rute)|short]]. Fine details mean far more line, so use a thin pen and expect a longer plotting time.

The panel shows whether each layer is one connected line. The result is downloaded as SVG. If you want the whole image as one line with no crossings, use [[gen:tspArt]].

In [[gen:tspArt]], [[Finhet (fin ← → grov; mm mellom linjene i det mørkeste)|short]] sets how close together the line runs. About 1.5 times the width of your pen often works well. [[Kanter og detaljer (tydelige ← → som ellers)|short]] brings out eyes and outlines. With [[✚ Forsterk]] and [[− Demp]] at the top of the settings you paint parts of the drawing stronger or lighter. The rest keeps its density. The image becomes one unbroken line that goes around the white areas. Parts that stand entirely on their own are joined where the white is narrowest. [[Utjevning (kantete ← → myk)|short]] makes the line angular or soft. If you prefer several lines, or want to lift the pen over the white, choose that in [[Antall linjer]].

## Maps and trips {#kart}

### Make a map {#kartlag}

1. Choose the area [[Kart og landskap]] and a map algorithm.
2. Choose a place under [[Område]] in the [[Kart]] section. The ready-made areas come with elevation data, roads, water, buildings, nature and place names.
3. Under [[Tekst på kartet]] you write your own heading and choose how many place names are shown. Open [[Målestokk, form og pynt]] for the scale, the shape and the scale bar.
4. If you want another place, see [A map of another place](#andresteder).

**Edit the place names:** Choose [[De viktigste]], [[Flere]] or [[Alle]] under [[Stedsnavn på kartet]]. Then you can drag a name in the drawing to move it, and rewrite, remove or add names under [[Rediger stedsnavnene]]. The names come from OpenStreetMap, and the source is written on the map.

| Map | Data it needs |
|---|---|
| [[gen:topoContours]], [[gen:terrainJoy]], [[gen:reliefMap]], [[gen:riverMap]] | Elevation data, included with the ready-made areas |
| [[gen:streetMap]], [[gen:figureGround]], [[gen:mapFill]] | Street data, included with the ready-made areas |
| [[gen:gpxTrack]] | A GPX file from a trip |
| [[gen:qgisMap]] | One or more layers from QGIS |
| [[gen:orienteeringMap]] | Elevation data and street data, included with the ready-made areas |
| [[gen:seaChart]] | A coastal area. Not for navigation |
| [[gen:worldMap]] | Nothing, everything is included |

### Zoom in, and choose what the map shows {#kartinnhold}

**Fill the whole sheet:** Press [[🔍 Fyll arket med stedet]] in the [[Kart]] section. The island on the map becomes as large as there is room for. With [[👆 Pek ut noe i kartet]] you tap a lake, forest, park or building, and it fills the sheet. [[↺ Hele området]] goes back.

**Remove or change what is drawn:** In [[gen:orienteeringMap]] everything has its own setting. Turn off [[Fyll i havet (blå bakgrunn)]] to remove the blue lines. Under forest, open land, scrub, marsh, water and buildings you choose [[Mønster]], for example lines, dots or sashiko. The blue vertical lines are north lines. Set [[Nordlinjer (mm mellom, 0 = av)]] to 0 to remove them.

The forest is shown with small trees. If you want it white, as on ordinary orienteering maps, turn off [[Skog (trær)]]. Patterns can also be chosen in [[gen:coastline]], [[gen:seaChart]] and [[gen:circleMap]].

### A map of another place {#andresteder}

You can make a map of any place in Norway, Sweden and Denmark. You need no account, but the computer must be online. This is how to do it with Råbjerg Mile, the large moving dune in northern Jutland:

1. Choose the area [[Kart og landskap]] and the drawing [[gen:topoContours]].
2. Find the search box [[Søk etter et annet sted]] in the [[Kart]] section, right below [[Område]].
3. Type `Råbjerg Mile` in the search box, press [[Søk]] and choose the result in the list.
4. Wait a few seconds. Elevation data, roads, water, buildings, nature and place names are fetched automatically.
5. Adjust [[Radius (km)]] until the place fills the sheet. If you go far outside what has been fetched, new data is fetched automatically.
6. Switch to [[gen:streetMap]] or another map if you like. The data comes along. In large cities only the main roads are fetched when the radius is large, so choose a smaller radius if you want every street.

**Is the place not in the search?** Search for a town nearby, or open [[Målestokk, form og pynt]] and enter the latitude and longitude. The map data is fetched when you stop moving the map.

| Country | Elevation data that is fetched | Download it yourself |
|---|---|---|
| Denmark | Danmarks Højdemodel, Klimadatastyrelsen | [Dataforsyningen](https://dataforsyningen.dk/data/930), needs a free user account |
| Norway | Terrain data from Kartverket | [Høydedata, Kartverket](https://hoydedata.no/) |
| Sweden | Markhöjdmodell, Lantmäteriet | [Lantmäteriet](https://www.lantmateriet.se/en/geodata/geodata-products/product-list/elevation-model-download) |

Roads, water, buildings, nature and place names come from OpenStreetMap, through Overture Maps.

**If fetching does not work:**

1. Check that the computer is online, wait a little and press [[Hent kartdata]].
2. If only the elevations are missing, download an elevation model as GeoTIFF from the table above and upload it with [[Last opp kartfil (QGIS, GPX, OSM)]].
3. If only the roads are missing, see [Get street data yourself](#osm). Both files can be uploaded at the same time.

**Offline:** A place you have searched for is not saved on the computer. Export the drawing while you are online. Map files you upload yourself also work offline.

**The source on the map:** The names of those who made the data are written at the bottom automatically. Leave the text on when you share or sell the map, because the licences require it. If you use your own file, write the source yourself.

> The elevations were measured from an aircraft on a particular day. Råbjerg Mile moves several metres a year, so the dune may lie slightly differently today.

### Use the map as a base for patterns {#kartgrunnlag}

[[gen:mapFill]] fills each area of a real map with its own pattern: sea, lakes, forest, fields, meadow, marsh, sand, buildings and the rest of the land. The coast, houses and roads always stay where the map says. Only the patterns change when you press the dice.

1. Choose the place under [[Kart]].
2. Choose [[Mønster]] and [[Mønsterstørrelse (mm; fin ← → grov)|short]] for each area. Eleven of the patterns are sashiko, traditional Japanese embroidery. They are also in [[Fyll og skravering]] and in other algorithms with fill.
3. [[Sy mønstrene med sting]] splits the lines into short stitches. Turn it off for unbroken lines, which are much faster to draw.
4. Turn on [[🔒 Lås kartet som grunnlag]] when the map sits the way you want. Then the place and size cannot be changed by accident.

You can also put any other drawing into the map: press [[+ Legg til lag oppå]], choose the algorithm, and choose the area under [[I et område på kartet]] next to the layer. Flow lines can, for example, lie only in the sea. First set the pattern in the same area to [[Ingen (åpent)]].

### Get street data yourself {#osm}

The ready-made areas already have street data. For other places, when [[Hent kartdata]] does not work, you can download a file and use that. See [A map of another place](#andresteder) first.

1. Go to [openstreetmap.org](https://www.openstreetmap.org/) and find the place.
2. Choose export in the menu at the top, and select the area manually if you need to.
3. Download the file `map.osm`. If the area is too large (more than 50,000 points), choose a smaller one or use [overpass-turbo.eu](https://overpass-turbo.eu/).
4. In UrticaOpenPlot, choose the ready-made area that covers the place, so you get elevation data too.
5. Press [[Last opp kartfil (QGIS, GPX, OSM)]] and choose the file.

In overpass-turbo, paste this query, run it and export the result as GeoJSON or raw OSM data. Remove the line with `building` if the area is larger than a few kilometres.

```
[out:json][timeout:90];
(
  way["highway"]({{bbox}});
  way["railway"]({{bbox}});
  way["waterway"]({{bbox}});
  way["natural"~"^(water|coastline)$"]({{bbox}});
  relation["natural"="water"]({{bbox}});
  way["leisure"="park"]({{bbox}});
  way["building"]({{bbox}});
);
out geom;
```

### Draw a trip {#gpx}

1. Export the trip as GPX from your tracking app, for example Strava, Garmin Connect or Komoot.
2. Choose [[gen:gpxTrack]] and upload the file. The map moves to the trip.
3. Choose [[Bakgrunn]]: contour lines, streets or coastline.
4. Turn [[Høydeprofil nederst]] on or off.

> Cut off the start and the end of the track before you share the map, if the trip began at home.

### Use an old map or an aerial photo {#kartbilde}

Choose [[gen:mapFromImage]] and upload the image under [[Bilde]]. Each colour becomes a layer. Narrow strokes become one line, and areas get outlines and fill. If two things end up in the same colour, increase the number of colours. Scan or photograph from straight above, without glare.

### Your own data and QGIS {#qgis}

Maps and your own data can go both ways between QGIS and UrticaOpenPlot.

**From QGIS**

1. Right-click the layer in QGIS, choose export and save as GeoPackage. Several layers can be in the same file. Save the style in the file too, and the colours come along.
2. Choose [[gen:qgisMap]] and press [[Last opp kartfil (QGIS, GPX, OSM)]]. Each layer gets its own pen.
3. If you are using another map, you can press [[Tegn hvert lag med egen penn]] next to the file name.

GeoJSON, Shapefile and GPX also work. Select .shp, .dbf and .prj at the same time, or put them in a zip file. The coordinates can be in WGS 84, UTM, NTM, SWEREF 99 or DKTM. An elevation model is saved as GeoTIFF and used by the maps with contour lines. Write who made the data in [[Kilde for kartdataene (skrives nederst på kartet)]].

**To QGIS**

1. Make a map and press [[Åpne kartet i QGIS (zip)]]. You also find it under [[Mer ▾]].
2. Unpack the zip file and open the file ending in .qgs in QGIS 3.
3. The drawing is in the right place, with one layer per pen. The map data and the elevation model are in a group you can turn on.

**Back again**

Upload the zip file, or the layers you have changed together with the map frame. Everything then ends up in the same place on the sheet. If you move or rotate the map frame in QGIS, the map follows.

> The file for QGIS contains exact coordinates. Think about that before you share a map of where you live.

A finished map from QGIS can also be exported as SVG and opened with [[gen:vectorImport]].

| Data | Source |
|---|---|
| Protected areas in Norway | [Miljødirektoratet](https://kartkatalog.miljodirektoratet.no/MapService/Details/vern) |
| Species records in Norway | [Artskart, Artsdatabanken](https://artskart.artsdatabanken.no/) |
| Elevation data in Norway | [Høyde DTM1, Kartverket](https://data.norge.no/en/datasets/1a7327eb-1fa5-3432-8dea-fc198a5ede13/hoyde-dtm1) |
| Nature and environment in Denmark | [Danmarks Miljøportal](https://miljoeportal.dk/en/danmarks-miljoeportal-s-systems/arealdata) |

Do not publish exact locations of rare species. Check the licence of each data set, and write the source on the map. The source text for OpenStreetMap and elevation data is added automatically and should stay on when the map is shared or sold.

## Stars, sound and Morse {#stjerner}

### The night sky on a certain day {#stjernekart}

Choose [[gen:starMap]] and set the place, date, time and time zone. The map shows the sky as you see it lying on your back, with north up and east to the left. The place and date are written below the map. Everything is calculated without internet.

### Planet loops for a period {#planetlokker}

Choose [[gen:planetLoops]] and a [[Planet]]. The Earth itself goes around the Sun, so seen from here the planets move in loops. Under [[Hvor lenge]] you choose [[Til mønsteret går opp]], [[Fra en dato til i dag]] or [[Mellom to datoer]], for example from the day you were born. [[Løkkene på himmelen, én om gangen]] shows each time the planet turns in the sky, with the date. Everything is calculated without internet.

### Draw a sound {#lyd}

1. Choose [[gen:audioWave]].
2. Upload an audio file under [[Lyd]], or press [[● Ta opp]].
3. Choose [[Uttrykk]], for example sound wave, spiral, spectrogram or rhythm dots.
4. Choose which part of the sound to draw with [[Start (sekunder)|short]] and [[Lengde (sekunder)|short]].

[[Del lyden i farger (1 = hele lyden i én)|short]] splits a sound wave, a vinyl wave or radial bars into, for example, bass, midrange and treble. Each colour gets its own layer and can be drawn with its own pen. Under [[Fargene ligger]], choose whether the colours lie on top of, between or beside each other.

Sound can also make waves in the lines of other algorithms. Choose the sound type under [[Streker: forstyrrelser, hjørner og noder]].

### Write in Morse code {#morse}

Choose [[gen:morseCode]] and type the text. It can be placed in rows, rings or a spiral. With [[🎤 Snakk inn]] you can say the text instead, in browsers that support it. The sound is then sent to the maker of the browser to be interpreted. On iPad and iPhone the button opens the keyboard: tap the microphone there and speak.

[[Avstand mellom prikker og streker (× prikk)]] gives the code more or less space. The gaps between letters and words follow along, so it can still be read.

With [[🎵 Last inn lydfil]] a sound is drawn instead of a text, at most the first 2 minutes. Morse beeps are read as letters, and what was read is shown under [[Lyd]]. Speech and music cannot be read as words. They become a rhythm where short sounds are dots and long sounds are dashes. The sound stays in the browser.

## Text, handwriting and letters {#tekst}

All of this is found in [[gen:textFrame]].

### Write a text {#skriv}

Type in the text field and choose [[Skrift]]. The built-in fonts have one stroke per letter and are made for plotters. Place the text on top of another design with [[+ Legg til lag oppå]].

### Use your own font file {#skriftfil}

1. Choose font from file under [[Skrift]].
2. Upload a TTF, OTF or WOFF file under [[Skrift og håndskrift]].
3. Choose [[Fyll i bokstavene]], for example parallel lines. The outline around the letters can be turned off.

Only use fonts you are allowed to use. Fonts with the SIL Open Font License, for example from Google Fonts, can be used freely in your own drawings.

### Use your own handwriting {#handskrift}

1. Press [[✍ Tegn din egen håndskrift]].
2. Draw each letter between the guide lines with a finger, pen or mouse.
3. Choose your own handwriting under [[Skrift]].
4. If you want joined-up writing, turn it on. It looks best when each letter starts at the baseline on the left and ends on the right.

Download the handwriting as a file, so you keep it safe and can use it on another computer.

### Letters, cards and envelopes {#brev}

Choose a [[Mal]]. Fill in the sender, recipient and greeting, and they are placed correctly. The fields `{dato}`, `{år}`, `{mottaker}` and `{avsender}` are replaced with the content. Envelopes are paper formats (C4, C5, C6 and DL) under [[Papir & layout]].

### Make a word cloud or a pattern of words {#ordsky}

1. Choose [[gen:wordPattern]], and write the words in [[Ordene dine]] with commas between them. A number after a word makes it larger, for example “sea 10”.
2. Choose [[Mønster]]: word cloud, lines, waves, spiral, rings or along the edge of a shape.
3. Choose which shape the words should fill under [[Ordene fyller]]. To use your own shape, upload it under [[Form]].
4. Try [[Variant av mønsteret]] until the words are placed the way you like.

You can also paste in a whole poem. In the word cloud, words that are repeated become the largest. In the other patterns the words stand in the same order as in the poem, over and over until the area is full. Large, medium and small words are in separate layers, so each can have its own pen. If someone else wrote the text, you need permission to use it.

### Turn an image of text into lines {#tekstfrabilde}

1. Choose [[gen:textImage]], and upload a photo of a book page, old lettering, a screenshot or handwriting. You can also press one of the test images.
2. If the page was photographed at an angle, press [[📐 Rett opp bildet …]] under the image first. Small tilts are corrected automatically.
3. If the page has several columns, choose the one you want with [[Spalte (0 = hele siden)]].
4. Choose [[Bokstavene tegnes som]]: outlines, fill, several strokes, one line, waves or white lettering in a pattern.
5. Choose [[Teksten står]]. The page can stay as it is or bend into an arch, and the words can be laid out in new lines, rings or a spiral.

If the ink is faint or worn, [[Hjelp til svake streker (%)]] and [[Lapp slitte bokstaver (%)]] help. If the loops in e and a fill in, move [[Grense mellom blekk og papir]] to the right.

The letters are shapes. The program does not read what the text says, and the image is not sent anywhere. A text or a typeface made by others may be protected even when it is drawn again. Signatures and handwriting can show who someone is, so think about that before you share the drawing.

## Paper, pen and colours {#papir}

### Choose paper {#papirvalg}

Under [[Papir & layout]] you choose the format, portrait or landscape, margins and paper type. You can also type your own format in millimetres. When [[Snu papiret etter tegningen]] is on, wide drawings get a landscape sheet and tall drawings a portrait sheet. If you choose the orientation yourself, the paper stays that way. The paper colour is shown on screen, so you can see how the pen colours work. The program always starts with a white sheet.

### Choose a pen {#pennvalg}

Everything about the pens is gathered under [[Penner og lag]]. First choose what is in the plotter under [[Penntype]]. The choice sets suitable values and gives advice. Then type the width in [[Pennetykkelse (mm)]], from 0.001 to 100 mm with up to three decimals. It is a good idea to measure a test line.

The [[⇢ Luft]] button by the drawing shows where the pen moves without drawing. It is the same switch as [[Vis luftbevegelser (pen-up)]] in [[Penner og lag]], so you only need to turn it on or off in one place.

If you know how far the pen lasts, type it in [[Så langt rekker en ny penn (meter strek, 0 = ikke oppgitt)|short]]. You then see how much of each pen the drawing uses.

[[Profil for penn og papir]] remembers paper and pen together. Choose a ready-made profile or save your own. When the check is turned on, the program tells you if the lines are too close together for the pen or the paper.

The [[Kontroll]] button above the drawing tells you if something should be fixed before plotting. A red sign means that something can damage the paper or the plotter. Everything else is just good to know, and the drawing can be plotted as it is. Each point tells you what happens on paper if you do nothing, and has a button that fixes it. [[Vis på tegningen]] shows where with red rings, and the same buttons are below the drawing:

- **Short strokes:** [[Fjern de korte strekene]] removes what would only become dots.
- **Strokes too close together:** [[Fjern strekene som ligger for tett]] thins out the shading. You can also choose a thinner pen or a larger sheet.
- **Too much ink:** [[Fjern strekene som blir for mye]] spares the paper where many strokes cross.
- **The pen goes back and forth on the spot:** [[Rett ut stedene]].

After each fix you see pictures of before and after, and choose [[Behold]] or [[Angre]]. You can also take the fix back later in the same box. No strokes are removed until you press, and a new design starts without fixes. Under [[Kontroll før nedlasting]] you set the limits for time and pen lifts, and can have the program ask before a file is downloaded.

### Use several colours {#farger}

1. Increase [[Antall lag]] under [[Penner og lag]].
2. Choose a colour for each layer, or choose a ready-made pen set.
3. If the pens have different widths, type the width next to the colour. An empty box means the same width as in [[Pennetykkelse (mm)]].
4. Choose [[Lagfordeling (hvilken penn tegner hva)]] if the colours should be divided in another way, for example every other line or in zones.
5. Turn on [[Registreringsmerker (på hvert lag)]] under [[Ramme & merker]] if the pens must line up exactly.

Press a layer in the overview on the sheet to hide it on screen. The file always includes all the layers.

[[Fargehjelp]] suggests colours that go together, takes colours from an image and warns you about colours that will be hard to see on the paper. Light colours should be plotted before dark ones.

### Choose a colour in the colour wheel {#fargesirkel}

Press a colour field to open the colour wheel:

- Drag in the wheel to choose a colour, and use [[Lysstyrke]] to make it lighter or darker.
- If you have a colour code, type it in the [[Fargekode (hex)]] field.
- Press [[Kopier farge]], open another colour field and press [[Lim inn farge]] to use the same colour there.
- [[Ferdig]] keeps the colour, and [[Avbryt]] goes back to the one you had.

[[Hele designet i én farge]] gives all the layers the same colour. The layers are still separate in the SVG file.

### Harmonic proportions {#proporsjoner}

Under [[Harmoniske proporsjoner]] you can place and shape the drawing by the golden section, the rule of thirds and several other rules. The guide lines are only shown on screen. Here you also find [[Symmetri]], which mirrors or repeats the drawing around the centre.

## Shape, strokes and fill {#form}

### Draw the pattern inside a shape {#formvalg}

1. Open [[Form (avgrens mønsteret)]] and choose a shape, for example a heart, a leaf or a word.
2. Choose whether the pattern is drawn inside the shape, outside it or both.
3. Choose [[Ved formens kant]]: the lines can be clipped, or turn and follow the edge.
4. Adjust the size, rotation and position.

You can use your own shape from an SVG file or an image. A black shape on a white background works best. [[Mange former på arket]] gives a grid or a scatter of shapes.

The shape stays on when you choose another drawing. That is why it is shown at the top by the drawing, for example as “Shape: Circle ✕”. Press it to remove the shape.

### Make it look hand-drawn {#handtegnet}

[[Håndtegnet uttrykk]] is a module of its own in the panel. It works on everything that is drawn, whatever the algorithm: pattern, fill, shading, text and frame.

1. Open [[Velg hånd]] and choose under [[Tegnet med]].
2. Adjust [[Hvor håndtegnet (%)]]. [[Variant av hånden]] gives the same lines in a slightly different way, and [[🎲 Overrask meg]] mixes two hands.
3. Under [[🛠 Alle innstillinger]] everything can be adjusted separately.

| Hand | What the lines look like |
|---|---|
| [[Rolig hånd]] | A little life, and the corners almost meet |
| [[Rask skisse]] | Run past the corners, and many are drawn twice |
| [[Leken og løs]] | Sway, have gaps where the pen lifts, and get a curl here and there |
| [[Arkitektskisse]] | Straight, cross at the corners, with thin construction lines in their own layer |
| [[Rask gest]] | Round corners, fewer details and a hook where the pen lifts |
| [[Barnetegning]] | Big wobbles and shapes that do not quite close |
| [[Skjelvende hånd]] | Tight, fine tremor and short strokes |
| [[Fjærpenn og blekk]] | Widest in the middle of the stroke |

The other parts of the module are [[Hånden: strekens liv]], [[Hånden: hjørner og ender]], [[Hånden: luft og gjentakelser]] and [[Hånden: krøller og påfunn]]. [[Hva som tegnes for hånd]] can be everything, only the lines, or only fill and shading. With [[Hvor det er løsest]] the drawing can go from precise to loose across the sheet.

When several drawings lie on top of each other, each can have its own hand. Choose it in the list of layers.

Loose, open shading is a separate choice. [[Løse, åpne strøk]], [[Sikksakk uten å løfte pennen]] and [[Lekne løkker og krøller]] are found both under [[Skyggelegging]] in the nature patterns and under [[Fyllmønster]] in [[Fyll og skravering]].

> Quick sketch and quill use more ink and take longer, because many lines are drawn twice. Use [[Rolig hånd]] or [[Av]] when the lines will be cut or must fit together exactly.

### Change the strokes {#streker}

[[Streker: forstyrrelser, hjørner og noder]] works on all the algorithms.

| You want to | Use |
|---|---|
| Get a hand-drawn look | [[Håndtegnet uttrykk]] |
| Bend the whole drawing | Waves, swirl, lens or ripples in water |
| Round off sharp corners | [[Avrunding av hjørner]] |
| Get a thicker line than the pen gives | [[Tykkere strek]] |
| Draw each line twice | [[Doble og flere streker]] |
| Put dots or rings in the corners | [[Noder i streken]] |

Up to three disturbances can be combined. They can be limited to part of the sheet.

### Fill areas with a pattern {#fyll}

1. Open [[Fyll og skravering]] and choose design and fill, or only fill, under [[Vis]].
2. Choose [[Hva fylles]]: the spaces between the lines, closed shapes, the shape or the whole area.
3. Choose [[Fyllmønster]], [[Avstand (mm)]] and [[Vinkel (°)]].
4. Under [[Tetthet]] the fill can be denser in some places than in others.

The fill gets its own layer. If it is slow, increase [[Minste form som fylles (mm²)]].

[[Håndtegnet (ekte pennestrøk)]] is the standard fill. The strokes are traced from old drawing books, and right below the fill you choose between twelve kinds of [[Strøkene]]. Under [[Endre strøkene]] you set the length, the pressure and how uneven the hand is, and [[Variant av strøkene]] draws the same fill with other strokes. For straight lines, choose [[Parallelle linjer]]. Setups and links you already have keep their fill.

In [[gen:celticKnot]] you can choose [[Inni båndet]], [[Rommene mellom båndene]] or both. The most important options are also in the panel for the knot. It is the same fill in both places, so a change in one shows in the other.

Patterns with their own fill work the same way, for example [[gen:truchet]], [[gen:mondrian]], [[gen:schotter]], [[gen:voronoi]] and [[gen:lowPoly]]. Turn on the fill in the panel for the pattern, and press [[Flere valg for fyllet]] to leave a gap towards the edge, vary the density or fill only some of the areas. [[Hva fylles]] is then set to [[Mønsterets egne felt (fliser, ruter, celler …)]].

If there are several layers, each layer can have its own fill. Click the layer in the drawing, or choose it under [[Fyllet gjelder]] at the top of [[Fyll og skravering]]. Press [[▨ Endre fyllet]], and the options apply to that layer only. Layers with their own fill are marked with ✎. [[↺ Bruk samme fyll som alle lag]] brings back the shared fill. In [[gen:celticKnot]] the band and the spaces between the bands can have different fills.

> The distance between the fill lines should not be smaller than the width of the pen. Otherwise the paper can become wet and worn.

### Add advanced shading to the drawing {#skygge}

[[Avansert skyggelegging]] shades any drawing, including those that have no [[Lys og skygge]] of their own.

If you would rather not choose everything yourself, press [[✨ Foreslå skygge til designet]]. The program measures the surfaces in the drawing and shows six versions with spacing and strokes to suit them, with the approximate drawing time. Press the one you like.

1. Open [[Avansert skyggelegging]] and choose [[Finn det ut av tegningen]] under [[Legg skygge på]].
2. Choose a [[Ferdig uttrykk]], for example [[Myk blyant]] or [[Radering med krysskravering]].
3. Press [[☀ Lys]] on the drawing and drag the sun to where the light should come from.
4. Adjust the rest: [[Mellomtoner (%)]], [[Gjenskinn i skyggen (%)]], [[Antall toner (0 = myk overgang)]] and [[Form på flatene]].

| You want to | Choose |
|---|---|
| Give the whole drawing the form of a cushion or a figure | [[Hele tegneområdet]] or [[Formen fra Form-seksjonen]] |
| Shade from a photo | [[Lys og mørke i et bilde]] |
| Use three pens for the shading | [[Tre lag: lys, mellom og mørk tone]] |

Nature patterns such as cobblestones, shells and skeletons have their own shading. It is then the same shading in both places: change one, and the other follows.

In [[gen:meshModel]], the shading is drawn with real pen strokes, traced from two drawing books from 1900 and 1903. Under [[Strøkene]], choose between thirteen ways of drawing, including [[Lange, rolige strøk]], [[Grove, løse strøk]], [[Kryssede strøk]], [[Flekker i flere retninger]] and [[Prikker]]. [[For hånd, uten å løfte pennen så ofte]] is the fastest on the plotter, and dots take the longest. [[Variant av strøkene]] gives you the same shading with other strokes. Under [[Kombiner med et slag til]], two kinds of strokes can be drawn together: one in the light areas and one in the dark, on top of each other, or on every other face. Length, unevenness, pressure, density and angle are set for each kind. If you want the edges to look hand-drawn too, choose a hand in [[Håndtegnet uttrykk]].

You can also draw your own 3D model. Choose [[Opplastet STL eller OBJ]] under [[Modell]], and tap [[⬆ Last opp din egen 3D-fil]] right below.

To make the shading look engraved or hand-drawn, choose the kind of line under [[Skyggelegging]]. The fields under [[Strøkene]] change with your choice:

| You want | Choose | Adjust |
|---|---|---|
| Copperplate engraving | [[Gravering med svulmende streker]] | [[Bredeste strek (mm)]] |
| Banknote | [[Bølgelinjer, som på pengesedler]] | [[Høyde på bølgene (mm)]] |
| Woodcut | [[Tresnitt med kileformede streker]] | [[Spisse ender (%)]] |
| Pen drawing | [[Buede strøk rundt formen]] | [[Bue på strøkene (%)]] |
| Sketch with quick strokes | [[Felt av strøk i ulike retninger]] | [[Spredning i retningen (°)]] |

[[Skjelving i strekene (%)]] makes the shading more uneven, whichever kind of line you use. Dense shading takes a long time to plot. Increase [[Tetteste avstand i skyggen (mm)]] when you are in a hurry.

### Remove and change what you see {#endrealt}

Tap something in the drawing to select it. The row below the drawing shows what is selected:

- [[Laget]] is everything drawn with the same pen. Change the colour with the colour box, press [[▨ Endre fyllet]] or [[⚙ Innstillinger]], or press [[🗑 Ta bort]].
- [[Feltet]] is only the surface you tapped. Its fill can be removed, or given another pattern, spacing or angle.
- [[Streken]] is only the line you tapped.

[[☰ Alt på tegningen]] shows everything in one list, including what is hard to hit: frame, signature, marks, text on maps, paper colour and guide lines. Each item has [[✎ Endre]] and [[🗑 Ta bort]]. What you have removed is at the bottom with [[↺ Hent tilbake]]. [[↶ Angre]] works too.

Single areas cannot be selected when the drawing is repeated on the sheet as copies or tiles. A locked map must be unlocked before parts of it can be removed.

## Frame, marks, signature and copies {#ramme}

- **Frame:** Turn on [[Vis ramme]] under [[Ramme & merker]] and choose [[Rammestil]]. The frame can go around the design or along the edge of the sheet.
- **Marks:** The same section has crop marks, fold marks, holes for ring binders, a cut line and a QR code with the settings. Try scanning the QR code before you plot a lot.
- **Signature:** Turn on [[Skriv signatur i margen]] under [[Signatur]]. `{år}`, `{dato}` and `{seed}` are filled in. You can also upload your own signature as SVG.
- **Several copies:** [[Flere kopier på arket]] arranges the drawing in rows and columns, for example for cards. Each copy can be the same or a new variant. The cutting marks are on a layer of their own.
- **A series on one sheet:** [[Serie: hver kopi viser]] in [[Flere kopier på arket]] makes one cell for each step: more and more fantasy, new species, new variants or new levels of detail. The name of the step is written under each drawing, on a layer of its own.
- **Little by little:** the copies in [[Flere kopier på arket]] can become gradually smaller and turn a little more each time. Choose [[Størrelse på den siste kopien (%)]] and [[Den siste kopien er dreid (°)]]. Under [[Oppstilling]] you also find [[Spiral inn mot midten]] and [[Inni hverandre]], where each copy sits in an opening in the one before.
- **A sample sheet of settings:** choose [[En innstilling som endres gradvis]] in [[Serie: hver kopi viser]]. The sheet then shows the same design with different values, and the value is written under each drawing. Choose [[Enda en innstilling som endres]] as well to see every combination of two.
- **Harmonise the drawing:** [[Harmonisering]] in [[Harmoniske proporsjoner]] gives softer curves, more even weight and clear main lines. Turn on [[Vis den rå tegningen bak (bare på skjermen)]] to compare. With [[Rå tegning, uendret]] everything is as before.
- **Tiles:** [[Lag en flis]] in [[Flere kopier på arket]] turns the pattern into a tile that can be repeated without the seam showing. Choose the number in [[Fliser i bredden]]: one to use the tile in another program, more to see them together.
- **Thick and thin strokes:** [[Tykkelsen langs streken]] in [[Streker: forstyrrelser, hjørner og noder]] can give thick main lines and thin small strokes, or a line that varies as if drawn by hand. Set [[Strektykkelse (mm, 0 = pennens egen)]] first.
- **Exhibition:** [[Utstilling og vegg]] under [[Papir & layout]] gives a mount, optical centre and several panels on the same sheet.

## Brush and paint {#maling}

1. Choose brush, brush pen or dip pen as [[Penntype]] under [[Penner og lag]].
2. Turn on [[Dypp pennen i kar med maling eller blekk]].
3. Choose how often the plotter should dip. 40 to 80 mm of line suits a dip pen, and 100 to 250 mm a brush with watercolour.
4. Choose where the wells stand. They must be within reach of the plotter but outside the drawing. [[⇲ Gjør plass til karene i margen]] increases the margin just enough.
5. Turn on [[Tegn plasseringen av karene på eget lag]], and plot that layer first with a pencil. Put the wells on the marks.
6. Try a test sheet before you use good paper.

Light colours are painted first. You can ask for a pause before each layer, so the paint can dry. The pause and the speed are written as codes in the layer name, see [Codes in the layer names](#koder).

**[[gen:paintFromImage]]** divides an image into a few paint colours, one per layer, with strokes that follow the shape. **[[gen:paintByNumber]]** draws outlines and numbers for you to paint, or lets the plotter paint the areas. Both give a colour key with mixing advice.

In [[gen:paintByNumber]] you can choose a colour key from small pictures of the drawing: harmonious colours such as [[Nabofarger]] and [[Motfarger]], [[Jordfarger]], or [[Mine farger]], where you choose for yourself. Tap a colour in the list to change only that number. Under [[Malingene mine]], tick the paints you have, and the mixing advice uses only those. [[Hvorfor passer fargene sammen?]] shows the key on the colour wheel.

## Prepare and simulate the plot {#klargjor}

### Make the plot shorter {#optimaliser}

Under [[Plotter-optimalisering]] the most important things are on from the start: duplicate lines are removed, lines that meet are joined, and the order is made as short as possible. Leave this on. If the plot still takes a long time, try this:

- Choose fewer lines or a larger distance in the algorithm.
- Leave [[Linjer som henger sammen]] on [[Lange linjer med færrest løft]], so the pen is lifted less often. See [Long lines and several times](#langelinjer).
- Choose the thorough version of [[Sortering]].
- Split a long plot into several files with [[Del opp lange plott: høyst minutter per fil (0 = av)|short]].

[[Plottehastighet (mm/s)]] only affects the estimated time, not the speed of the plotter. Set it to what you use, and the time will be more accurate.

### Long lines and several times {#langelinjer}

The strokes in the design stay as they are, but those that touch are drawn as long lines. To avoid lifts, the pen can go over the strokes several times. All strokes in the design are then drawn the same number of times, so none gets darker than the others.

Choose the number in [[Hvor mange ganger hver strek tegnes]] under [[Penner og lag]]:

| Choice | Result |
|---|---|
| [[Automatisk]] | Twice when it takes no longer, otherwise once |
| [[Én gang]] | Lightest stroke and least ink |
| [[To ganger]] | No lifts inside anything that is connected, and a darker stroke |
| [[Fire ganger]] | Like twice, and darker still. A place to start with [[Evighetsblyant (metallspiss)]] |

With three or five times, the pen has to be lifted where the strokes end, as often as with once. [[Plotter-optimalisering]] shows how many times the strokes are drawn now and how many lifts there are.

> More times means more ink. Choose [[Én gang]] when the paper is thin or the drawing is very dense.

### Draw everything as one long line {#enlinje}

When the design is finished, everything that is connected or touches can be drawn as one long line:

1. Press [[〰 Én linje]] by the drawing. Layers with the same colour are merged, so the line can run across them.
2. Press [[◑ Én farge]] if the design has several colours and everything should be drawn with one pen. Press again to get the colours back.
3. The number by the buttons shows pen lifts now and before. Parts that touch nothing get a line of their own.

In some places the pen has to go back over a stroke it has drawn. [[Plotter-optimalisering]] shows how much is drawn twice. There you also decide what happens to [[Lag med samme farge]].

### Fewer pen lifts: close small gaps {#glipper}

When a stroke stops just before a stroke it should have met, the pen has to lift for no reason. That takes time and wears the plotter. [[Lukk små glipper (mm, av ← → store glipper)]] carries the stroke all the way. The number is the largest gap that is closed.

The setting is in every tool under [[🛠 Alle innstillinger]]. It is on from the start where the gaps are mistakes, for example in [[gen:fantasyMap]] and [[gen:scales]]. In tiles, dashed lines and sashiko it is off, because there the gaps belong to the pattern.

Traced drawings such as [[gen:birds]] use [[Sammenheng (som originalen ← → mest sammenhengende)]] instead. Drag it to 20 or lower to get the strokes as they are in the original.

### See the plot before you start {#simuler}

{{shot:sim}}

Press [[▶ Simuler]]. The dot shows the pen: red when it is drawing and white when it is lifted. What the pen has just drawn glows orange. What remains is toned down, and the nodes are hidden until you press [[⏹ Ferdig]]. The row below the drawing has [[⏸ Pause]], [[⏮ Til start]], the speed and a slider for moving forwards and backwards. Under [[Simulering av plottet]] you choose speed, layer and view:

- **Air movements** show where the pen moves without drawing.
- **Ink on paper** shows roughly what the pen will look like.
- **The order in colours** goes from blue first to red last.
- **Density** shows where the pen passes the same place several times. A lot of red means the paper may get wet or worn. Increase the distance between the lines.

## Download {#lastned}

| Key | Button | Use it for |
|---|---|---|
| 1 | [[Eksporter SVG]] | Plotting from Inkscape. Correct size in millimetres and one layer per pen. |
| 2 | [[PDF med innstillinger]] | Archive. The cover has the name UrticaOpenPlot, the logo and «PDF» on an orange field, so the file is easy to find among the small pictures in the folder. The drawing is on page 2, followed by all the settings and a settings code. |
| 3 | [[PNG]] | Showing or sharing. |

[[Mer ▾]] has more formats: PDF with only the drawing, one SVG per layer, G-code, HPGL, DXF and several files together in a zip. The settings for these are under [[Eksport til andre formater]].

On iPad and iPhone you find the files in the Files app. If you have installed the program, the share sheet opens, where you can save to Files. Firefox opens PDFs in a new tab after they are saved. This can be changed in the Firefox settings, under applications and PDF.

### Give the design a name {#navn}

Type a name in the [[Designnavn]] field below the algorithm list. If you draw a Celtic plait and call it «Bird in forest», the files are named `Bird-in-forest_celtic-knots-and-interlace_simple-plait_v01.svg`, `.pdf` and `.png`. When you change the design, the next download gets `v02`. Under [[Versjoner]] you can bring back an earlier version. The image is not saved in the version and must be loaded again.

The algorithm is always part of the file name, and so is the species or type when one is chosen. If the name gets long, everything else is shortened first. Paste a file name into [[Søk etter algoritme]] to find the algorithm again.

Without a design name, the algorithm, type, format, seed, date and time are used. You can make your own template under [[Filnavn]].

## Plot with iDraw and Inkscape {#plott}

The steps also work for AxiDraw, NextDraw and other plotters that are controlled from Inkscape.

### Before the first plot {#forste}

1. Install Inkscape and the extension that comes with the plotter. Follow the instructions from the manufacturer.
2. Plot [[gen:penTest]] with the pen and paper you are going to use. See [Read the test sheet](#testark).

### Plot a drawing {#plottsteg}

1. Choose the same paper format in UrticaOpenPlot as the sheet you put in the plotter.
2. Download the SVG and open the file in Inkscape. Check that the document has the right size.
3. Tape the sheet down at all corners. For A3 you should also tape along the edges.
4. Put the pen in the home position, usually at the top left.
5. Set the height. With the pen up it should clear the sheet, and with the pen down it should just touch.
6. Open the iDraw extension. If the drawing has several layers, choose the layers tab and enter layer number 1.
7. Plot. Change the pen, enter the next layer number and plot again without moving the sheet.

### Speed and pressure {#fart}

These are starting values. Try them on the test sheet first.

| Pen | Drawing speed | Note |
|---|---|---|
| Ballpoint pen | 25 to 40 % | Too high a speed gives broken lines |
| Fineliner and gel pen | 30 to 50 % | A pause of 50 to 100 ms after lowering gives a smoother start |
| Brush and dip pen | 10 to 20 % | Lower slowly, and wait 150 to 300 ms for the paint to flow |

On A3, long movements can cause wobble. Lower the acceleration if the lines shake.

### Codes in the layer names {#koder}

The layers have names such as `1 Lag 1`. If you use a pause or speed per layer, the name also gets codes: `!` means a pause before the layer, and `+S` followed by a number means the speed in per cent. The codes are made for the AxiDraw software. It is not confirmed that all versions of the iDraw extension understand them, so try a small sheet with two layers first.

**Choose your plotter:** Under [[Plotter]] you can choose iDraw, AxiDraw or your own size. [[Kontroll]] then tells you when the drawing is larger than the pen can reach. Sizes vary a little between models, so check them against your own machine.

### Read the test sheet {#testark}

- **Choose tests:** Under [[Tester på arket]], each test can be turned on or off. The remaining tests move up, and the sheet is quicker to plot.
- **Line width:** Find the widest patch with no white between the lines. The number below it is the width of the line. Choose that number under [[Les av strekbredden]], and it becomes the pen width in all your designs. If you have several pens, choose the test [[Strekbredde (hvor bred streken er)]] and the number of pens. Each pen then gets its own row.
- **The rulers:** Measure them with an ordinary ruler. If 100 mm is not 100 mm, the drawing has been scaled in Inkscape, or the plotter needs adjusting. The test [[Mål og rette vinkler]] also shows whether the axes are square to each other.
- **The hatching** shows how close the lines can be before the paper is saturated. Use that distance in your designs.
- **The circles** should be round and closed.
- **Backlash:** Lines that come from opposite sides should meet on the centre line.
- **Ink start:** Shows whether the pen gives ink right away on short lines.
- **Alignment:** The crosses from each pen should lie on top of each other.

## Save and share {#lagre}

- **Save on the device:** Type a name under [[Lagrede oppsett]] and press [[Lagre]]. Choose the setup and press [[Bruk]] to load it.
- **Move to another computer:** Press [[Eksporter som fil]], and import the file on the other computer. An SVG from UrticaOpenPlot can also be imported.
- **Move all setups:** Press [[Eksporter alle]], and import the file on the other device or in a new installation. Setups with the same name as one you already have get a number after the name.
- **Share with others:** Press [[🔗 Del]] at the top. [[Kopier lenken]] gives a link that opens the program with the same settings. On phones and tablets, [[Del lenken …]] opens the device's own share menu. [[Last ned QR-kode]] gives the same as an image.
- **See what is included:** The window shows places, dates and text that whoever gets the link can see. Untick anything you want to leave out. It also tells you when an image or something else you have uploaded is not included.
- **Use a code:** Paste the settings code from a PDF and press [[Bruk koden]].

The setups are only saved in the browser you use. Keep important setups as a file. Images are not included in links and codes.

## Other machines {#maskiner}

This part is experimental. Always test in the air or on a scrap piece first. Choose [[🛠 Alle innstillinger]] and open [[Eksperimentelt: andre makerspace-maskiner]].

| Machine | File | Remember |
|---|---|---|
| Laser cutter | SVG or DXF | Cuts are red and scores are blue. The width of the cut is set in the laser software. |
| Vinyl cutter | SVG, HPGL or DXF | Only closed shapes are included, so the vinyl can be weeded. |
| Stickers (print and cut) | Zip with print and cut line | Enough margin for the corner marks. |
| Silhouette Cameo | DXF or SVG | The free version of Silhouette Studio reads DXF. |
| CNC router | G-code or DXF | Each layer can have its own depth. |
| Embroidery machine | PES, JEF, DST or EXP | Simple line drawings work best. |
| Embroidery software (Ink/Stitch) | SVG with single lines or filled areas | The software makes the stitches. |

**Stitches and thread ends:** Under [[Sting]] you can choose a running stitch, bean stitch with 3, 5 or 7 threads in each stitch, or satin stitch with its own width and distance. [[Feste av trådender]] decides how the thread is locked at the start and end of every line: one full stitch back and forth, small tie stitches, a small star or not secured. Satin stitch works best for simple lines with plenty of space around them.

**Embroidery machine from Janome or Elna:** Choose JEF as [[Filformat]] and an [[Broderiramme (mm)|short]] that your machine has, for example 126 × 110 or 140 × 200 mm. If the drawing only fits sideways, it is turned 90° in the file. Sew a sample first. If your machine needs another format, a PES file can be converted with [Ink/Stitch](https://inkstitch.org/docs/import-export), a free extension for Inkscape.

**SVG for embroidery software:** If you want to make the stitches yourself, for example in [Ink/Stitch](https://inkstitch.org/docs/workflow/), choose one of the SVG versions as [[Filformat]]. Single lines suit running stitch and redwork, and filled areas suit fill stitch. Lines that run close together, short scraps and small holes are cleaned away, and areas are not placed on top of each other. The drawing on screen does not change. Below the button you can see what was removed, and whether the thread still passes the same spot many times.

To go the other way, [[gen:vectorImport]] opens a file from another machine or a drawing program and draws it with a pen. Convert text to paths first. If you control the plotter without Inkscape, there is G-code for GRBL, Marlin and Klipper under [[Eksport til andre formater]].

## Install and use offline {#installer}

Press [[📲 Installer]] at the top. It shows the steps for the browser you use. The app gets its own icon and works offline after the first start.

| Device | What to do |
|---|---|
| iPhone and iPad | Open the address in Safari, press the Share button and add it to the Home Screen |
| Android | Press the install button in Chrome |
| Windows, macOS and Linux | Press the install button in Chrome or Edge |
| Mac with Safari | Add to Dock from the File menu (macOS 14 and later) |
| Firefox on Windows | Add the tab to the taskbar from the address bar |
| Firefox on Mac and Linux | Use the zip file below |

**Without installing:** Under [[Installer som app og bruk uten nett]] you can download the whole program as one file and open it with a double-click. The zip file also makes an icon on the desktop. Unpack it and read `LES-MEG.txt`. If you use Linux, save the file in your home folder.

**On macOS 15 and later** the installer may be blocked the first time. Close the message, go to Privacy & Security in System Settings and choose to open the file anyway.

**Offline**, place search, fetching map data and map areas you have not opened before do not work. In the offline file, the ready-made map areas and the demo image are also missing when you are offline. Everything else works.

**New versions** arrive automatically when you are online. If you are in the middle of something, the program asks first. The version you use is shown at the bottom of the panel. If you downloaded the offline file, you must download it again.

## Privacy and rights {#personvern}

### What is sent out {#data}

The program has no login and no tracking. Images, sound, fonts and settings stay in the browser. There are two exceptions:

- The place search sends the search word to OpenStreetMap. Map data for other places is fetched from open map tiles at Amazon (AWS), who can see which map area you fetch.
- [[Hent målinger]] and [[Nyeste dag]] send the station and date to EarthScope's open storage at Amazon. [[Finn jordskjelv denne dagen]] sends the date to USGS.
- [[🎤 Snakk inn]] may send the sound to Google, Microsoft or Apple, depending on the browser.

### Before you share a file {#delefil}

The SVG file contains the settings, including place names, dates and text you have written. Turn off [[Lagre innstillingene inne i SVG-filen (kan inneholde steder og tekst du har skrevet)|short]] under [[Filnavn]] before you share the file publicly. Links, QR codes and PDFs with settings contain the same information.

Be careful with maps, trips and star maps that show where you live or important dates. [[Glem alt som er lagret på denne enheten]] deletes everything the program remembers.

### Images you can use {#rettigheter}

Use your own images, or images you are allowed to use. A plotter drawing made from an image counts as an adaptation of the image.

| Label | What it means |
|---|---|
| Public domain or CC0 | Can be used freely, also in things you sell |
| CC BY | Can be used and sold when you name the creator |
| CC BY-SA | As CC BY, but the drawing must be shared under the same licence |
| NC | Cannot be used commercially |
| ND | Drawings made from the image cannot be shared |
| © or no label | You need permission |

Ask people in the picture before you publish or sell. Do not use logos and trademarks on things you sell. This is general advice, not legal advice.

Good places to look, where you must check the licence of each image: [Wikimedia Commons](https://commons.wikimedia.org/), [SMK Open](https://open.smk.dk/), [Rijksmuseum](https://www.rijksmuseum.nl/), [The Met](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access), [Biodiversity Heritage Library](https://www.biodiversitylibrary.org/), [DigitaltMuseum](https://digitaltmuseum.no/) and [Openverse](https://openverse.org/).

The drawings you make are yours.

## Files and limits {#grenser}

The files you upload are read in the browser. Most have no fixed size limit, but the memory in your device sets one. Phones and tablets can handle less than a computer. If the page reloads by itself when you open a large file, the memory is probably full. Use a smaller file instead.

### Files you upload {#filgrenser}

| File | Limit | Tips |
|---|---|---|
| Image | No fixed limit. The image is reduced to 1600 pixels on the longest side. | If the subject is small, crop the image before you upload it. The subject then gets more pixels. |
| 3D model (STL or OBJ) | No fixed limit. Above 200,000 triangles you are told that it may take a while. | Save as binary STL, and simplify the model. See the advice below. |
| SVG, DXF, G-code, HPGL and embroidery files, also designs in the calendar | 30 MB | Delete layers you do not need, and simplify the lines in Inkscape. |
| Font file | 15 MB | Use TTF, OTF or WOFF. WOFF2 cannot be read. |
| Sound | The first 2 minutes are read. The excerpt can start within the first minute and last 30 seconds. Recording stops after 30 seconds. | Cut out the part you want to draw first. |
| Map file (QGIS, GPX, OSM, GeoTIFF) | No fixed limit for the files. The place must be in Scandinavia, and the map shows a radius of at most 30 km. BigTIFF cannot be read. | Choose a small area, and include only the data you need. |

### Advice on 3D models {#stlrad}

- **Binary STL:** An STL saved as text is almost four times as large, and the drawing is the same.
- **Fewer triangles:** Simplify to less than 200,000 triangles in Blender or in the program you use for 3D printing. The difference is rarely visible on A4.
- **While you experiment:** Use a simplified model until the angle, light and size are right, and then upload the detailed one.

### How long large files take {#filtid}

The times were measured with simple test files in Chrome on a powerful machine. iPhone and iPad have not been measured and probably take longer.

| File | Content | Time |
|---|---|---|
| STL, 10 MB | 200,000 triangles | 1 second |
| STL, 100 MB | 2 million triangles | 9 seconds |
| STL, 200 MB | 4 million triangles | 22 seconds |
| SVG, 29 MB | 92,000 lines | 10 seconds |
| Photo | 108 megapixels | 2 seconds |
| GPX, 48 MB | 500,000 points | 4 seconds |
| GeoJSON, 30 MB | 100,000 streets | 5 seconds |

### Other limits {#andregrenser}

| What | Limit | Tips |
|---|---|---|
| Custom paper size | 30 to 1000 mm per side | Split larger designs over several sheets. |
| Layers in the file | 12 | If there are more, the rest end up in the last layer. |
| Number of points | 30,000 in [[gen:stippling]] and 60,000 in [[gen:tspArt]] | Use few points while you experiment. |
| [[PNG]] | 12,000 pixels on the longest side. Larger sheets get a lower resolution than you chose. | 300 dpi is enough for printing. If the picture is empty on iPhone or iPad, choose a lower dpi. |
| [[Hent kartdata]] | Streets are fetched for a radius of at most 15 km, and buildings when the radius is 4 km or less. | Use a smaller radius to include all the streets. |
| Your own names on the map | 200 names of at most 80 characters | Use short names so that they fit. |
| JEF file for embroidery | 200 × 200 mm | Choose PES or DST for larger hoops. |
| [[QR-kode (PNG)]] | About 2300 characters in the link | Use [[Del lenke]] or [[Eksporter som fil]]. |
| [[↶ Angre]] | 80 steps | Save a setup before you try something completely new. Large images may give fewer steps. |
| [[Versjoner]] | 60 for each design. After that the oldest is deleted. | Export important versions as a file. |
| Storage space | About 5 MB in total for setups, versions, fonts and handwriting. Safari can delete everything after seven days without use. | If it fills up, delete old setups and versions, or use [[Eksporter som fil]]. |

## Troubleshooting {#feil}

| Problem | Try this |
|---|---|
| The sheet is empty | Read the message on the sheet. Some algorithms need an image, a map file or an audio file. Also check that the layers are not hidden. |
| The calculation takes a long time | Lower settings marked ⚠, or press [[Avbryt]]. Use low detail while you experiment. For large files, see [Files and limits](#grenser). |
| The plot takes too long | See [Make the plot shorter](#optimaliser). |
| The drawing is too dark or too dense | Increase the distance between the lines, or use [[− Demp]] on the area. |
| Light areas are empty | Use [[✚ Forsterk]], or increase [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]]. |
| The background is included | Press [[✂ Fjern bakgrunn]] below the drawing, turn on [[Fjern bakgrunn (papirtone, skygger)]], or use [[Viskelær]]. |
| The lines are broken into small pieces | Increase [[Hold svake streker sammen]] and [[Lukk glipper opp til (mm)|short]] in [[gen:centerline]]. |
| Many small specks | Increase [[Fjern flekker mindre enn (mm²)|short]]. |
| The seed changes nothing | The algorithm does not use randomness. Change the settings instead. |
| The map has no streets | Choose a ready-made area, or fetch map data, see [A map of another place](#andresteder). |
| The drawing has the wrong size in Inkscape | Check the paper format in both programs, and that the file was not scaled on import. |
| The colours do not line up | Turn on registration marks, and do not move the sheet between the layers. |
| The ballpoint pen starts without ink | Use [[Prøvestrek i margen før hvert lag]] or [[Startsløyfe for kulepenn (mm, 0 = av)|short]]. |
| The desktop icon shows the browser logo | Follow the advice under [[Installer som app og bruk uten nett]]. |

Found a bug, or missing something? Use [[Tilbakemelding]] in the panel, or write to [urticaopenplot@gmail.com](mailto:urticaopenplot@gmail.com). The settings code is included, so the design can be made again.

## All the algorithms {#alle}

The program has {{count}} algorithms in {{groups}} groups. The pictures show the default settings.

{{algorithms}}

## Useful tools {#verktoy}

| You want to make | Free tool |
|---|---|
| Cropping and contrast in images | [GIMP](https://www.gimp.org/), [Photopea](https://www.photopea.com/) |
| Shapes and signature as SVG | [Inkscape](https://inkscape.org/) |
| Shorter sound clips | [Audacity](https://www.audacityteam.org/) |
| 3D models (STL) | [Tinkercad](https://www.tinkercad.com/), [Printables](https://www.printables.com/) |
| Maps and your own map data | [QGIS](https://qgis.org/) |
| Further work on plotter files | [vpype](https://github.com/abey79/vpype) |
| Finding more plotter tools | [awesome-plotters](https://github.com/beardicus/awesome-plotters) |

## Sources and licence {#kilder}

The algorithms are written from scratch, but build on ideas, research and art from many people. Thanks to everyone below. The program itself has the licence GPL-3.0 (© 2026 Urtica design). The Urtica design logo and the UrticaOpenPlot icon are not part of the licence.

### Data and code from others {#datakilder}

{{datacredits}}

### Sources for the algorithms {#algokilder}

{{credits}}

### Read more {#litteratur}

{{literature}}
