# Brugervejledning

UrticaOpenPlot laver tegninger, som en penplotter kan tegne. Du vælger en algoritme, justerer den, til du kan lide resultatet, og downloader en fil i den rigtige størrelse. Alt sker i din browser.

Er du ny, så læs kapitel 1 og lav den første tegning. Resten af kapitlerne kan læses, når du har brug for dem. Navne på knapper og indstillinger står med **fed skrift** og er de samme som i programmet.

## Lav din første tegning {#start}

1. Åbn [urticadesign.github.io/UrticaOpenPlot](https://urticadesign.github.io/UrticaOpenPlot/).
2. Vælg sprog i menuen 🌐 øverst.
3. Første gang spørger programmet, hvad du vil tegne. Tryk på et område, for eksempel [[Geometriske mønstre]], og derefter på et billede. Senere kommer du dertil med den grønne knap [[Velg hva du vil tegne]]. [[gen:mathCurves]] er en god start.
4. Tryk på [[🎲 Tilfeldig design]] nogle gange, til du ser noget, du kan lide.
5. Træk i to eller tre skydere under [[Juster tegningen]], og se, hvad der sker på arket.
6. Tryk på [[▶ Simuler]] under tegningen for at se, hvordan plotteren vil tegne den.
7. Tryk på [[Eksporter SVG]]. Filen lægger sig blandt dine downloads.
8. Åbn filen i Inkscape, og plot den. Fremgangsmåden står i [Plot med iDraw og Inkscape](#plott).

> A4-papir og kuglepen er et godt sted at starte.

### Sådan er skærmen delt op {#skjermen}

{{shot:overview}}

| Nr. | Del | Hvad du gør der |
|---|---|---|
| 1 | Start her | Tryk på [[Velg hva du vil tegne]] for at vælge, hvad der skal tegnes. 🔍 går direkte til søgningen, og ☆ gør algoritmen til favorit. |
| 2 | Indstillinger | Alt, der kan justeres. Tryk på en overskrift for at åbne en sektion. |
| 3 | Arket | Viser tegningen, som den bliver på papiret. Den stiplede linje er margenen. |
| 4 | Værktøjer på arket | Zoom, simulering, sammenligning og viskelæder. Knapperne skifter efter, hvilken algoritme du bruger. |
| 5 | Tal om plottet | Antal linjer og penløft, meter streg og beregnet plottetid. |
| 6 | Download | SVG, PDF og PNG. [[Mer ▾]] viser alle formaterne. |

Knib med to fingre, eller brug musehjulet for at zoome. Tasterne + og − zoomer mod det sted, hvor musemarkøren er. Når udsnittet er, som du vil have det, trykker du på [[🔓 Lås zoom]]. Så ændres zoomen ikke ved et uheld, men arket kan stadig flyttes. Tryk på knappen igen for at låse op. [[Hele arket]] viser hele papiret igen. Træk i skillelinjen mellem panelet og arket for at ændre panelets bredde, og dobbeltklik på den for at få den normale bredde tilbage. På mobilen står tegningen øverst, og knappen ⇕ ændrer dens højde. Alle indstillingerne ligger under hinanden, som på PC. De fem faner under tegningen er genveje: [[Velg]], [[Juster]], [[Papir]], [[Form]] og [[Mer]] hopper til hver sin del, og den markerede fane viser, hvor du er. Værktøjerne på arket ligger bag [[🛠 Verktøy]], og [[Lag]] viser lagene, når tegningen har flere. Alle filformater ligger under [[⬇ Last ned]]. Tal om plottet, gemte opsætninger og hjælp står under [[Mer]]. Sproget skiftes med 🌐 under tegningen. På tablet står de samme faner i panelet ved siden af tegningen.

Sproget kan skiftes når som helst med 🌐, også inde i vinduerne og i menuen, hvor du vælger tegning. Tegningen, indstillingerne og stedet, du er på, bliver stående. Det, du selv har skrevet, oversættes ikke.

### Enkel eller alle indstillinger {#niva}

Øverst i panelet vælger du [[🌱 Enkel]] eller [[🛠 Alle innstillinger]]. Enkel viser de vigtigste indstillinger for hver algoritme og [[Plassering på arket]] med rotation, størrelse og flytning. Tegningen er den samme, og intet går tabt, når du skifter.

Algoritmerne i «Natur» og «Kultur og håndværk» har også [[Kom i gang]] øverst: Tryk på et udgangspunkt, og alle felterne sættes for dig. Ændr derefter det, du vil. [[🛠 Alle innstillinger]] har de samme felter som [[🌱 Enkel]], og alle de andre. Kan du ikke lide resultatet, henter [[‹ Tilbake til det du hadde]] tegningen fra før. Knappen kommer også, når du bruger en gemt opsætning.

Nederst i hver sektion står der, hvor mange indstillinger der er skjult. Tryk dér for at vise dem uden at skifte visning. Finder du ikke en indstilling fra vejledningen, så tryk dér, søg efter den, eller skift til [[🛠 Alle innstillinger]]. Terningen kan også ændre skjulte indstillinger, men aldrig dem, du har låst eller selv ændret.

Forklaringerne er lukket fra start. Tryk på »?« ved navnet på en indstilling for at læse forklaringen, og tryk igen for at lukke den. Knappen ❔ øverst åbner eller lukker alle på én gang. Leder du efter noget bestemt, så skriv det i feltet [[Søk i innstillingene]]. Søgningen finder også indstillinger, der er skjult.

Boksen [[Om algoritmen]] fortæller også, hvordan algoritmen bruges, og hvilke indstillinger du bør prøve først. Boksen åbnes kun, når du trykker på den, og lukkes igen, når du skifter algoritme. Den blå knap »?« på tegningen forklarer knapperne der.

## Vælg og justér en algoritme {#algoritme}

### Find den rigtige algoritme {#finn}

Tryk på [[Velg hva du vil tegne]], og vælg et område: [[Spiraler, kurver og 3D]], [[Geometriske mønstre]], [[Organiske mønstre]], [[Natur]], [[Kultur og håndverk]], [[Foto til tegning]], [[Kart og landskap]], [[Pensel og maling]] eller [[Tekst, kalender og lyd]]. Vælg så en gruppe, så en tegning og til sidst en variant, for eksempel arten i [[gen:skeletons]]. Tegninger uden varianter åbnes med det samme. [[Åpne uten å velge]] beholder de indstillinger, tegningen havde. Hvor der er meget at vælge imellem, er der flere niveauer på vejen, for eksempel [[Natur]] › [[Planter]] › [[Trær]] › [[gen:treeCrown]] › [[Løvtrær]], og så arten. Rækken øverst viser, hvor du er, og [[Bytt]] fører dig tilbage til et niveau. [[‹ Tilbake]] går ét trin tilbage, både i oversigten og over tegningen. [[Vis alle i området]] viser alle grupperne samlet. Tryk på billedet af den valgte tegning for at se andre i samme gruppe. Søgningen finder algoritmer efter navn eller efter det, de gør, grupper efter navn, og varianter og arter efter navn på dit sprog, på norsk eller på latin. Favoritterne og de senest brugte ligger under områderne. Under [[Sist brukt]] fjerner ✕ én tegning, og [[Fjern alle]] tømmer listen. [[Angre]] henter den tilbage. Knappen [[🏠 Hovedside]] øverst over tegningen fører dig altid tilbage til oversigten. [Alle algoritmerne](#alle) vises samlet, med eksempelbilleder.

| Du vil have | Prøv |
|---|---|
| En rolig, matematisk figur | [[gen:mathCurves]], [[gen:harmonograph]], [[gen:spirograph]] |
| Rosetter og bånd fra gamle tegnemaskiner | [[gen:hootNanny]], [[gen:roseEngine]], [[gen:geometricChuck]] |
| Ellipser, forstørrede kopier og bølger fra gamle instrumenter | [[gen:ellipsograph]], [[gen:pantograph]], [[gen:harmonicSynth]] |
| Lyd, vibration og væsker som mønster | [[gen:eidophone]], [[gen:faraday]], [[gen:ferrofluid]] |
| Et mønster, der fylder arket | [[gen:truchet]], [[gen:celticKnot]], [[gen:voronoi]] |
| Et motiv gentaget som tapet, også dit eget | [[gen:wallpaper]] |
| Punkter bundet sammen som stjernebilleder | [[gen:starNet]] |
| Tykke bånd, der går over og under hinanden | [[gen:noodles]] |
| Noget organisk | [[gen:flowField]], [[gen:differentialGrowth]], [[gen:phyllotaxis]] |
| Årringe i en træstamme eller en planke | [[gen:wood]] |
| Årringene i en stamme eller planke, du har taget billede af | [[gen:wood]] |
| Et træ efter art, eller et træ fotograferet mod himlen | [[gen:treeCrown]] |
| Et edderkoppespind, med eller uden dug | [[gen:spiderWeb]] |
| Et blad med alle nerverne | [[gen:leafVeins]] |
| En brændenælde fra et gammelt træsnit | [[gen:nettles]] |
| En vild plante fra et gammelt træsnit | [[gen:wildPlants]] |
| Et bregneblad | [[gen:ferns]] |
| Bark fra et træ | [[gen:bark]] |
| En sukkulent eller kaktus | [[gen:succulents]] |
| Undersiden af en svamp | [[gen:gills]] |
| Tørre planter, skærme og frøkapsler | [[gen:seedHeads]] |
| Skiver af løg og rødkål | [[gen:bulbCut]] |
| Kogler med spiraler | [[gen:cones]] |
| Revner i ler, is og rim | [[gen:cracks]] |
| Brosten i buer og vifter | [[gen:cobbles]] |
| Sten: gnejs, marmor og granit | [[gen:stone]] |
| Ringe, bølger og spejling i vand | [[gen:water]] |
| Et jordskælv, målt af en ægte seismograf | [[gen:seismograph]] |
| Gange efter barkbiller | [[gen:beetleTracks]] |
| Lav på sten | [[gen:lichen]] |
| Muslinger, snegle og nautil | [[gen:shells]] |
| Blæk på vand i ringe, som suminagashi | [[gen:suminagashi]] |
| Marmoreret papir med kæmmede bølger, vifter og snirkler | [[gen:marbling]] |
| Malede årer på døre, kommoder og finer | [[gen:graining]] |
| Marmor malet på søjler, gulve, vægge og bordplader | [[gen:paintedMarble]] |
| Revner i glasuren på vaser og fade, og i voksen på batik | [[gen:crazing]] |
| Klisterpapir med kam, fingre og stempler | [[gen:pastePaper]] |
| Shibori: stof der foldes, bindes og farves | [[gen:shibori]] |
| Et mønster lavet af et navn, til kort og gaver | [[gen:nameSashiko]] |
| Blækklatter, sprøjt, dryp og foldede klatter | [[gen:inkBlot]] |
| Fjer fra fugle og fjerklædte dinosaurer | [[gen:feathers]] |
| Skeletter, kranier og fossiler | [[gen:skeletons]] |
| Søpindsvin, sanddollars og søliljer | [[gen:seaUrchins]] |
| Søstjerner, krabber, jomfruhummer, reje og alger efter gamle tegninger | [[gen:seaLife]] |
| Fugle sporet fra gamle træsnit | [[gen:birds]] |
| Ræv, grævling, egern og andre pattedyr sporet fra gamle træsnit | [[gen:mammals]] |
| Humler, biller, tæge, guldsmed og edderkopper sporet fra gamle bøger | [[gen:insects]] |
| Gamle naturplancher sporet fra originalen | [[gen:oldPlates]] |
| Vinger fra guldsmede og sommerfugle | [[gen:wings]] |
| Pels fra zebra, giraf, tiger og leopard | [[gen:coats]] |
| Skind og skæl fra slanger, øgler og fisk | [[gen:scales]] |
| Skildpaddeskjolde | [[gen:turtleShell]] |
| Bikager, hvepseboer og humlebiboer | [[gen:combs]] |
| Koraller, fra hjernekoral til øjekoral | [[gen:corals]] |
| Vandmænd og andre gopler | [[gen:jellyfish]] |
| Helleristninger: skibe, dyr, hjul og fodsåler | [[gen:rockArt]] |
| Gamle mønter og guldbrakteater | [[gen:coins]] |
| Karvsnit, akantus og dyr i slyng | [[gen:woodCarving]] |
| Statuer: Degas’ lille danserinde, Rodins Tænkeren, næsehornet foran Musée d’Orsay og flere, tegnet fra ægte skulpturer | [[gen:statues]] |
| Malerier og vægmalerier | [[gen:paintings]] |
| Porte i smedejern, blyglas og blonder | [[gen:latticework]] |
| Et foto som tegning | [[gen:photoSketch]], [[gen:stippling]], [[gen:crossHatching]] |
| Et foto tegnet med lige linjer | [[gen:squiggleCam]] |
| Et kort over et sted, du kender | [[gen:topoContours]], [[gen:streetMap]], [[gen:circleMap]] |
| En planets bane set fra jorden | [[gen:planetLoops]] |
| Tekst, brev eller kort | [[gen:textFrame]] |
| Plakat med overskrift og egne design | [[gen:poster]] |
| En ordsky eller et mønster af ord | [[gen:wordPattern]] |
| Noget at male med pensel | [[gen:brushStrokes]], [[gen:paintFromImage]] |

### Justér med skyderne {#glidebrytere}

- Skyderne har det fine, detaljerede og de lave tal til venstre, og det grove, enkle og de høje tal til højre. Hvor tallet er et antal, for eksempel linjer eller punkter, er der få til venstre og mange til højre.
- [[Detaljnivå]] er trinløst i alle værktøjer, der har det. Helt til venstre er alle detaljer med, og mod højre bliver de gradvist færre, til kun hovedformen er tilbage. Navnet på niveauet står under skyderen.
- Tryk på tallet for at skrive en værdi. Den må gerne ligge uden for skyderens område.
- ⚠ under en indstilling betyder, at værdien gør beregningen tung.
- ☆ ved en indstilling samler den under [[★ Favoritter]].
- [[↶ Angre]] går ét trin tilbage, ↷ går frem igen. Fortryd gælder alt, du gør med tegningen, også billedet, rensning, viskelæder, pensel, uploadede filer og skrift.
- [[⟲ Nullstill]] øverst sætter alt tilbage til start med ét tryk: form, ramme, symmetri, effekter, lag og indstillingerne for tegningen. Tegningen, du har valgt, billedet, papiret, stedet på kortet og pennen beholdes. [[↶ Angre]] henter alt tilbage.
- [[⤢ Pass inn i margene]] under tegningen gør hele designet så stort, det kan være, uden at noget skæres af ved margenen. Er billedet forstørret eller flyttet, lægges hele billedet på plads igen. [[↶ Angre]] henter det gamle tilbage.

### Terningen og seed {#seed}

Mange algoritmer bruger tilfældighed, og du kan styre den på to måder:

- **Terningen** ([[🎲 Tilfeldig design]]) giver et nyt design. Hvert værktøj har flere afprøvede sammensætninger, og terningen vælger en af dem og varierer tallene inden for det, der passer sammen. Bliver tegningen næsten tom eller helt sort, kaster programmet selv igen. Det, du har låst med 🔒 eller selv ændret, bevares. [[Glem mine endringer]] slipper dem fri igen, bortset fra det, der er låst.
- **Seed** er tallet, der starter tilfældigheden. Et nyt tal giver en ny variant i samme stil. Samme seed og samme indstillinger giver altid nøjagtig samme tegning.

Nogle algoritmer er ren matematik eller følger et billede. Der ændrer seed ingenting, og programmet gør opmærksom på det.

### Sammenlign to varianter {#sammenlign}

Tryk på [[⇄ Sammenlign]] for at gemme tegningen som variant A. Ændr noget, og tryk igen for at se A og den nye ved siden af hinanden. Så vælger du, hvilken du vil bruge.

### Læg flere tegninger oven på hinanden {#lagstabel}

1. Lav den første tegning.
2. Tryk på [[+ Legg til lag oppå]], og vælg en ny algoritme.
3. Tryk på et lag på listen for at redigere det. Afkrydsningen slår laget til og fra.
4. Under [[Plassering på arket]] kan hvert lag flyttes, roteres og gøres mindre, så flere design kan stå side om side.

Ligger en tekst eller en anden tegning oven på et mønster, kan laget få luft omkring sig. Vælg for eksempel [[Luft 1.5 mm]] ved laget i listen. Så klippes linjerne i lagene nedenunder væk tæt på stregerne, så teksten står rent.

Hvert lag får sit eget lagnummer i filen og kan plottes med sin egen pen. Når **[[Behold forrige algoritme som lag når du bytter]]** er krydset af, lægges en ny algoritme ovenpå i stedet for at erstatte den gamle.

### Tips til nogle algoritmer {#tips}

- **[[gen:celticKnot]]:** Vælg en [[Stil]] først. Tryk på [[✂ Endre knuten]] under tegningen, og tryk på et kryds for at gøre det til en vending. Tryk en gang til for at fortryde.
- **[[gen:noodles]]:** Vælg en [[Stil]], for eksempel [[Slanger]] eller [[Tau]]. [[Rutestørrelse (mm)]] bestemmer, hvor store båndene bliver, og [[Lengste bånd (ruter)]] hvor langt de kan vokse. Vælg en form under [[Form]], så holder båndene sig inde i den. [[Antall linjer inni båndene]] fylder dem med linjer langs båndet, og [[Avstand fra kanten til det som er inni (mm)]] holder linjer, mønster og fyld væk fra kanten. [[Støy i kantene (%)]] gør båndene ujævne. Resten af valgene ligger i grupper, der åbnes med et tryk.
- **[[gen:maze]]:** Vælg [[Sekskantede ruter]] eller [[Trekantede ruter]] under [[Form]] i panelet til labyrinten. Er en form som hjerte eller cirkel valgt til hele tegningen, bygges labyrinten inde i den. [[Tegn løsningen på eget lag]] viser vejen i en egen farve.
- **[[gen:spaceFilling]]:** Start med få niveauer. Hvert niveau gør linjen meget længere.
- **[[gen:wood]]:** Vælg [[Treslag]] og [[Detaljgrad]] først. Med [[Kreativt: fyll valgte deler med mønster]] kan du for eksempel kun fylde kerneveddet. Øg [[Minste avstand mellom linjene (mm)]], hvis blækket flyder sammen. Med [[Snitt]] vælger du endetræ eller planke. I en planke styrer [[Lengde på buene]] og [[Avstand fra margen]] katedralmønstret, og årringene bøjer sig rundt om knasterne. [[Stående årringer (skåret gjennom margen)]] giver lige linjer, og i eg og bøg vises spejl. Under [[Tørkesprekker]] kan du lade årringene brydes, og [[Etikett med latinsk navn og antall årringer]] skriver navnet nederst på arket.
- **[[gen:wood]] fra foto:** Vælg [[Leses fra et foto]] under [[Årringene kommer fra]], og upload et foto af endetræ, taget lige ovenfra i jævnt lys. Programmet finder marven, barken og årringene og skriver, hvor tydelige de er. Sidder marven forkert, trykker du [[◎ Marg]] på tegningen og trykker midt i den. Med [[◌ Bark]] sætter du punkter lige inden for barken. Træk i [[Foto / tegning]] for at se billedet mod tegningen. Vælg blå kanal under [[Les årringene i]], hvis de er svage. Er billedet af en planke, vælger du det under [[Bildet viser]]. Så følges årringene langs fibrene, også rundt om knaster. Med [[Jevne linjer langs fibrene]] bliver også svage træsorter pæne. Under [[Tegningen viser]] vælger du, om kun fotoet skal tegnes, eller om træet skal fortsætte i en fiktiv del. Den fiktive del bruger årringenes bredder fra fotoet og ligger i egne lag. Træk i [[Fra virkelighet til fantasi (%)]] for at gøre den vildere.
- **[[gen:treeCrown]]:** Vælg [[Art]], så vokser der et træ frem med artens kroneform og grene. [[Variant av trærne]] giver et nyt træ af samme art, og [[Fra virkelighet til fantasi (%)]] giver krøller, kanter eller en stamme, der snor sig. Med [[Legg til]] får træet blade, rødder eller ringe i eget lag. Vælg [[Leses fra et foto]] under [[Treet kommer fra]] for at bruge dit eget billede af et træ mod lys himmel. [[Tegn treet som]] grenværk giver én streg per gren og kontur på stammen og passer til træer uden blade. Silhuet giver et lukket omrids med lysåbninger og passer til træer med blade og til skæremaskine. Fyld silhuetten med [[Fyll i treet]]. [[Detaljnivå]] går fra kun hovedformen til alle kviste. Under [[Tegningen viser]] kan kvistene vokse videre, eller træet kan få blade, rødder eller ringe i egne lag.
- **[[gen:spiderWeb]]:** Vælg [[Art]], så tegnes spindet, som den edderkop bygger det. [[Duggdråper]] lægger dug på trådene i et eget lag, og [[Vind og slitasje]] laver huller. [[Fra virkelighet til fantasi (%)]] gør spindet til buer, blomst, stjerne eller hvirvel. Med [[Nettet kommer fra]] et foto læses eger, fangtråd og dråber fra dit eget billede. Tag det lige forfra mod mørk baggrund. Kuppelspindet er sporet streg for streg efter en gammel edderkoppebog.
- **[[gen:leafVeins]]:** De første fjorten valg i [[Art]] er ægte blade fra træer, sporet fra aftryk i Alois Pokornys bog fra 1864: omrids og nerver er bladets egne. Med [[Nerver (alle ← → bare de bredeste)]] kommer nerverne gradvist til, fra de bredeste til det fineste net. Bladene kan gøres mindre, drejes og spejlvendes, men ikke formes om. De andre blade er beregnet og har alle valgene nedenfor. [[Detaljnivå]] bestemmer, om kun hovednerven tegnes, eller også sidenerverne, tværnerverne og det fine net. Flere blade kan ligge i rækker, spredt, i en krans eller på en kvist. Med [[Bladet kommer fra]] et foto læses nerverne i dit eget blad. Hold bladet mod lyset, når du tager billedet. [[Ulikhet mellom de to halvdelene (% av det vanlige for arten)]] styrer, hvor symmetrisk bladet er: 0 giver to ens halvdele. [[Lokale skjevheter (% av det vanlige for arten)]] giver små fejl her og der, og [[Bølger i bladet (%)]] løfter kanten. [[Naturlige ulikheter (%)]] gør hvert blad til sit eget individ, og [[Gnag og hull (%)]] giver slidte blade. Med [[Fra virkelighet til fantasi (%)]] vælger du også [[Fantasien går mot]]: ruller, pigge, krusninger eller dybe flige. Ginkgo, hestekastanje, monstera og hvid åkande er også med: nerverne i ginkgo deler sig i to, og monstera får spalter og huller.
- **[[gen:nettles]]:** Hver tegning er sporet streg for streg fra et gammelt træsnit eller træstik, og intet er regnet ud. Vælg [[Brennesle]]: stor nælde eller liden nælde som hel plante med rod (Leonhart Fuchs, 1542), skud med blomster, hanblomst, hunblomst, blomsterklase, frugt eller brændhår set i mikroskop. [[Detaljnivå]] fjerner små, løse grupper af streger, og niveau 3 kræver en tynd pen. Med [[Størrelse (% av arket)]] og [[Drei tegningen (°)]] placerer du tegningen. Under [[Hull mellom streker]] vælger du om små brud fra trykket skal stå som de er, lukkes hvor skanningen viser blæk, eller om linjerne skal gøres sammenhængende. Forbindelserne ligger i et eget lag. Link til hver original står under «Om algoritmen».
- **[[gen:wildPlants]]:** Almindelige vilde planter, sporet streg for streg på samme måde som brændenælderne. Vælg [[Plante]] blandt 50 tegninger: sort natskygge, følfod, filtbladet kongelys, mørk kongelys, almindelig hyld, mælkebøtte, glat vejbred, lancet-vejbred, tusindfryd, hedelyng, skov-jordbær, korn-valmue og kornblomst som hel plante (Leonhart Fuchs, 1542), eller skud af sort natskygge og bittersød natskygge med blomster og bær (W. H. Fitch, 1880), eller multebær, hønsebær, tyttebær, skov-storkenæb, firblad, mose-bølle, gederams, almindelig majblomst, kærmysse, tveskægget ærenpris, gul iris, hvid anemone, hunde-rose og trævlekrone som kobberstik fra Flora Danica (1761–1771). Kobberstikkene har rigtig mange fine streger og kræver en tynd pen. Papirpletter uden for planten er fjernet. Med [[Streker]] kan «Kun omrids» vælges for dem: så tegnes kun kanten af formen, med få linjer. De nyeste er genfortolket fra malede tavler i C. A. M. Lindmans «Billeder af Nordens Flora» (1901 og 1917): hvid okseøje, blåbær, eng-kabbeleje, hvid anemone, eng-brandbæger, almindelig gyldenris, kvalkved, hulkravet kodriver, bidende ranunkel, blå anemone, engblomme, almindelig akeleje, skovsyre, almindelig kællingetand, rødkløver, hindbær, fruebær, kattehale, liljekonval, benbræk og fruesko. Under farven ligger trykte sorte linjer. De er fulgt og bundet sammen, så pennen sjældent løftes. Den mørkeste skygge er ikke med. I vælgeren er de delt efter voksested. [[Detaljnivå]], [[Størrelse (% av arket)]], [[Drei tegningen (°)]] og [[Hull mellom streker]] virker som i [[gen:nettles]]. Hylden og hedelyngen har rigtig mange streger og tager længst tid at tegne. Link til hver original står under «Om algoritmen».
- **[[gen:ferns]]:** Bregner delt i finner og småfinner, i tolv arter. Seks arter er sporet streg for streg efter Newmans træsnit fra 1854: almindelig mangeløv (Dryopteris filix-mas), ørnebregne (Pteridium aquilinum) med jordstængel og unge skud, fjerbregne (Athyrium filix-femina), engelsød (Polypodium vulgare), kambregne (Struthiopteris spicant) og rundfinnet radeløv (Asplenium trichomanes). Fire er genfortolket fra malede tavler hos Lindman (1917): dunet egebregne (Phegopteris connectilis), hjortetunge (Asplenium scolopendrium), kongebregne (Osmunda regalis) og murrude (Asplenium ruta-muraria). De byggede udgaver af dem er taget ud af listen. [[Hvor utrullet bregna er (%)]] ruller spidsen sammen som hos en ung bregne, og [[Vis undersiden med sporehoper]] tegner sporerne i eget lag.
- **[[gen:bark]]:** Vælg træ under [[Slags tre]]. Eg og ask får ribber på langs, fyr og gran får plader og skæl, platan får flager, og birk, kirsebær og bøg får mærker på tværs. [[Hvor mye barken har sprukket eller skallet av (%)]] gør træet ældre.
- **[[gen:succulents]]:** Rosetter og kugleformede kaktusser ses lige ovenfra. [[Se planten på skrå (0° = rett ovenfra)]] lægger dem på skrå. [[Tett i et bed, i ulike størrelser]] fylder hele arket. [[Blomster (%)]] lægger blomster i eget lag.
- **[[gen:gills]]:** Undersiden af otte slags svampe med lameller, ribber, porer eller pigge. Flyder blækket sammen ved stokken, øges [[Minste avstand mellom skivene ved stilken (mm)]]. Tegningen kan ikke bruges til at afgøre, om en svamp er spiselig.
- **[[gen:seedHeads]]:** Vælg [[Art]] og [[Antall planter]], og lad [[Vind]] bøje dem. Stænglerne er enkle streger, mens frø og kapsler er lukkede former, der kan fyldes. [[Når noe går foran noe annet]] bestemmer, om det, der er bagved, skjules eller vises. [[Dråper]] lægger dug eller rim på enderne. Egne fotos virker bedst mod lys himmel eller sne. Kornbundtet er sporet streg for streg efter en gammel ornamentbog.
- **[[gen:bulbCut]]:** Vælg [[Snitt]]: rødkål, løg eller porre, skåret på langs eller på tværs. [[Folder (%)]] styrer, hvor meget bladene krøller sig, og [[Vekstpunkter i løken]] giver flere skud med ringe om hvert. Flyder blækket sammen, øger du [[Minste avstand mellom linjene (mm)]]. Med [[Snittet kommer fra]] et foto læses lagene i dit eget snit. Tør fugten af, og tag billedet lige ovenfra.
- **[[gen:cones]]:** Vælg [[Art]], og træk i [[Hvor åpen kongla er (%)]]. Med 90° i [[Se kongla fra (0° = siden, 90° = stilken)]] ser du skællene som en roset. [[Naturlige ulikheter (%)]] gør skællene forskellige, og under «Form på koglen» kan koglen bøjes, åbne sig skævt og miste skæl. [[Fantasien går mot]] giver ruller, kronblade, pigge eller en vredet kogle. [[Tegn spiralene]] viser spiralerne, der krydser hinanden, for eksempel 8 den ene vej og 13 den anden. [[Fyll i skjellene]] kan fylde hver anden spiral. Egne fotos virker bedst med én kogle mod en rolig baggrund.
- **[[gen:cracks]]:** Under [[Slags]] vælger du tørt ler, is eller rim på rude. [[Ganger leira har vært våt og tørr]] ændrer krydsene: første gang rette vinkler, efter flere runder sekskanter. Sættes [[Bredde på sprekkene (mm)]] til 0, tegnes hver revne som én streg. Med [[Sprekkene kommer fra]] et foto kan du vælge, om revnerne tegnes som streger eller flagerne som lukkede former.
- **[[gen:cobbles]]:** Vælg [[Leggemønster]] og [[Bredde på steinene (mm)]]. [[Slitte hjørner (%)]] gør stenene gamle, og [[Gress i fugene (%)]] laver små totter i et eget lag. Træk i [[Fra virkelighet til fantasi (%)]] for at lade stenene gå i opløsning mod toppen. Egne fotos tages lige ovenfra i lavt lys fra siden.
- **[[gen:stone]]:** Under [[Slags stein]] vælger du gnejs, kvartsårer, klippe, marmor, granit eller rullesten. I gnejs styrer [[Folder (%)]], hvor meget lagene bøjer sig, og [[Antall øyne av feltspat]] lægger store krystaller ind. Med [[Fyll]] får de mørke lag tone. I egne fotos af båndet sten læses grænserne mellem lyst og mørkt; til marmor vælger du årer under [[Tegn det som er lest, som]]. Under [[Steinen sees]] kan stenen vises i mikroskop, som et tyndslib. Vælg [[Bergart i tynnslipet]], bland selv mineralerne, eller tegn prøver af hvert mineral med navn. [[Drei bordet i mikroskopet (°)]] gør nogle korn mørke og andre lyse, og hver farve ligger i sit eget lag. I egne mikroskopfotos læses kornene efter farven.
- **[[gen:water]]:** Under [[Vannet viser]] vælger du ringe efter dråber, krusninger, spejling eller lysmønster på bunden. Hvor ringe mødes, lægges bølgerne sammen. I spejlingen gør [[Uro i vannet (%)]] stammerne mere opløste. Med [[Fyll]] skraveres bølgetoppene. Egne fotos virker bedst, når vandet har tydelige lyse og mørke felter.
- **[[gen:seismograph]]:** Vælg et kendt jordskælv under [[Jordskjelv]], så virker det også uden net. Til en egen dato vælger du [[Seismograf]], [[Dato (UTC)]], [[Klokkeslett (UTC)]] og [[Lengde]] og trykker på [[Hent målinger]]. [[Nyeste dag]] henter det seneste hele døgn, stationen har leveret, normalt nogle få dage gammelt, og [[Finn jordskjelv denne dagen]] viser, hvad der skete. Målingerne går tilbage til 1988. Under [[Tegnes som]] vælger du papirtromle, ryglinjer, spiral, tre retninger eller jordens vej. Kilden skrives på arket af sig selv og bør stå på, når tegningen deles eller sælges.
- **[[gen:beetleTracks]]:** Vælg [[Slags barkbille]]. Hver art har sit eget mønster: stjerne, spadserestok, måge eller vifte. [[Lengde på larvegangene (%)]] og [[Antall larver (%)]] gør mønstret tættere. Med niveau 4 tegnes også fibrene i veddet, i et eget lag. Egne fotos tages lige mod barken i lavt lys fra siden.
- **[[gen:lichen]]:** Under [[Slags lav]] vælger du landkortlav, ringlav eller bladlav. [[Hvor mye av steinen som er dekket (%)]] bestemmer, om pletterne vokser sammen til et kort. [[Bredde på den svarte kanten (mm)]] gør grænserne tykkere. Lukkede pletter kan fyldes med [[Fyll]].
- **[[gen:shells]]:** Muslinger og snegle fra kobberstikkene i Thomas Pennants naturbog fra 1777, sporet streg for streg fra skanningen af originalen. Vælg [[Slags skjell]], for eksempel stor kammusling, almindelig konk eller vinbjergsnegl. Tryk på [[🖼 Vis bildet]] over arket for at se originalen bag tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mod originalen helt til venstre. Stregerne i stikket ligger meget tæt. Med en almindelig pen, eller når skallen er lille, trækkes [[Luft mellom strekene (mm, alle strekene ← → færre)]] mod højre: så er en streg kun med, hvor den har plads. [[Ulike skjell og snegler på samme ark]] giver en samling, og [[Plassering]] lægger dem på række eller strøet ud som på en strand. Nautilen findes ikke i bogen og beregnes. Egne fotos virker bedst med én skal mod rolig baggrund. Kilde og links til siderne i bogen står under [[Om algoritmen]].
- **[[gen:suminagashi]]:** Vælg, hvor mange [[Steder det dryppes blekk]] og [[Blekkringer på hvert sted]]. [[Pust over vannet (%)]] bøjer ringene, og [[Drag gjennom ringene]] trækker dem ud som med et hårstrå eller en vifte. Ringene krydser aldrig hinanden. Vælg foto under [[Ringene viser]], så kommer der flere streger, hvor billedet er mørkt.
- **[[gen:marbling]]:** Vælg et navngivet mønster under [[Mønster]], for eksempel nonpareil, påfugl eller snirkler. [[Størrelse på dråpene (mm)]] og [[Avstand mellom tennene i kammen (mm)]] giver grove eller fine mønstre, og [[Hvor langt kammen drar fargen (%)]] gør buerne dybere. Hver farve får sit eget lag. Under [[Mønsteret kommer fra]] kan mønstret læses fra et foto af marmoreret papir, eller et eget foto tegnes med linjerne. [[Antall linjer i hver dråpe]] giver flere linjer og mørkere farve. Under [[Linjene i dråpene]] kan linjerne få luft mod kanten, forskelligt antal og støj.
- **[[gen:graining]]:** Vælg [[Treslag eller pynt]] og hvad [[Ådringen ligger på]], for eksempel en dør, en kommode eller spejlet finer. [[Avstand mellom årene (mm)]] giver grov eller fin ådring, og [[Slitt kam (%)]] giver små ophold i stregerne. Under [[Ådringen kommer fra]] kan årerne læses fra et foto af en ådret flade, eller et eget foto tegnes med årerne.
- **[[gen:paintedMarble]]:** Vælg [[Slags marmor]] og hvad [[Marmoren er malt på]], for eksempel søjler, et ternet gulv eller en bordplade. [[Den andre marmoren]] bruges i sokler, rammer og hver anden flise. [[Slør i bunnen (%)]] gør bunden lysere eller mørkere. Under [[Marmoren kommer fra]] kan årerne læses fra et foto af marmor, eller et eget foto tegnes i marmoren.
- **[[gen:crazing]]:** Under [[Slags]] vælger du glasur med store og små revner, raku, snefnug eller batik. Glasuren lægges på et fad, en skål, en krukke, en vase eller hele arket med [[Glasuren ligger på]]. [[Avstand mellom sprekkene (mm)]] og [[Fine sprekker mellom de store (%)]] bestemmer, hvor tæt det bliver. I batik vælger du [[Figurer på stoffet]], og [[Krøllet i én retning (%)]] lægger revnerne på langs af krøllerne. Under [[Sprekkene kommer fra]] kan revnerne læses fra et foto.
- **[[gen:pastePaper]]:** Vælg [[Mønster]], for eksempel bølger, fletværk, vifter eller aftræk. [[Tenner på kammen]] og [[Avstand mellom tennene (mm)]] bestemmer, hvor bred kammen er, og få, brede tænder ligner fingre. [[Stempel]] sætter figurer ovenpå, og de visker det ud, der lå under. [[Penselstrøk i bunnen]] viser klisteret, hvor kammen ikke har været. Under [[Mønsteret kommer fra]] kan sporene læses fra et foto, eller et eget foto tegnes i mønsteret.
- **[[gen:shibori]]:** Vælg [[Måte]]: foldet, viklet om en stang, bundet eller syet. [[Størrelse på mønsteret (mm)]] er bredden på folderne eller afstanden mellem ringene, og [[Hvor langt fargen trekker inn (%)]] bestemmer, hvor meget der bliver hvidt. Ved foldning kan stoffet klemmes med en klods under [[Klemt med]], og [[Tegn brettene]] viser, hvor der skal foldes. Under [[Mønsteret kommer fra]] kan mønsteret læses fra et foto af farvet stof, eller et eget foto styre, hvor farven kommer ind.
- **[[gen:wallpaper]]:** Vælg [[Slik gjentas motivet]]: Der findes præcis sytten måder, og hver af dem har et navn, der siger, hvad den ligner. Vælg [[Flagg (viser best hva som skjer)]] under [[Motiv]] for at se, hvordan motivet flyttes og spejles, og skift så til et andet motiv, [[Egne bokstaver]] eller [[Eget design fra en fil]]. Motiver større end hundrede procent klippes ved kanten af deres felt, så stregerne mødes i spejlene.
- **[[gen:starNet]]:** [[Naboer hvert punkt bindes til]] bestemmer, om det bliver et åbent stjernebillede eller et tæt spind. Vælg, hvor [[Punktene ligger]], og slå [[Bind sammen alle gruppene]] til, hvis alt skal hænge sammen.
- **[[gen:nameSashiko]]:** Skriv et [[Navn eller ord]]. Vokaler og konsonanter bestemmer, om hver række begynder med et sting eller et mellemrum, så navnet bliver til et mønster. Navne med samme rytme får samme mønster. Vælg [[Fem sting for hver bokstav (helt eget mønster)]] under [[Bokstavene leses som]], hvis navnet skal have sit eget. Med [[Eget ord på langs]] bliver to navne til ét mønster.
- **[[gen:squiggleCam]]:** Under [[Linjene]] vælger du [[Rette linjer der bildet er mørkt nok]] for et rent udtryk, som passer godt til kuglepen. [[Tegn der bildet er mørkere enn]] bestemmer, hvor meget af billedet der kommer med, og [[Gråtoner]], hvor mange trin der er fra lyst til mørkt.
- **[[gen:inkBlot]]:** Vælg [[Slags klatt]], for eksempel dråbe, rindende blæk eller foldet papir. [[Fyll i klatten]] kan følge blækkets dybde, med flest streger hvor det er mørkt. [[Ringer rundt klatten]] og [[Mønster i bakgrunnen]] laver resten af billedet, også rundt om en helt hvid klat. Under [[Klatten kommer fra]] læses en egen form fra Krita, Procreate, papir eller foto, og [[Grense mellom blekk og papir]] bestemmer, hvor meget der tages med. [[Bruk klatten som form for et annet mønster]] gør klatten til ramme for hvad som helst andet.
- **[[gen:feathers]]:** Vælg [[Art]], fra skovskade og natugle til påfugl og Microraptor. [[Tegnemåte]] vælger mellem en naturtro fjer, med fane i små totter og bløde dun, og en enkel med helt omrids. [[Plassering]] lægger flere fjer på række, i vifte, i krans eller strøet ud. [[Slitasje og glipper i fanen (%)]] gør fjeren mere brugt. Under [[Slags fantasi]] kan enderne rulle sig til spiraler, eller fanen få påfugleøjne.
- **[[gen:skeletons]]:** Vælg [[Art]], og hele skelettet eller en del under [[Vis]]. Alle arterne er sporet streg for streg fra gamle plancher: otte dinosaurer, urfuglen Archaeopteryx, en fiskeøgle, klippedue, kat, brilleslange, hugorm, Draco volans, frø og tre fisk. [[Detaljnivå]] bestemmer, om kun kanterne er med, eller også skyggestregerne og de korteste streger. [[Ytterkanten av skjelettet]] kan tegnes som en sammenhængende linje. Vælg blandede arter på samme ark for et ark med kranier. Skyggen er stregerne fra planchen, men under [[Skyggen på knoklene]] kan den også følge lyset, som flyttes med «☀ Lys» på tegningen. Under [[🛠 Alle innstillinger]] kan skelettet lægges i en stenplade, som et fund. [[Avtrykk av fjærene]] viser Archaeopteryx som i det kendte fossil fra Berlin, med spredte vinger og fjer langs halen. Tegninger, der er gemt med de ældre, opbyggede skeletter, åbnes som før.
- **[[gen:seaUrchins]]:** Vælg [[Art]]. Listen har søpindsvin, sømus, sanddollars og fossile søliljer. Søstjernerne og slangestjernerne er flyttet til [[gen:seaLife]], hvor de er sporet fra ægte tegninger. [[Pigger på skallet]] viser dyret med pigge eller som en tom skal. Fra start er skallen uden pigge. Med [[Skyggelegging]] kan du flytte lyset. Under [[🛠 Alle innstillinger]] kan du vælge, hvordan [[Skallet sees]], og lægge fossiler i en stenplade. Med [[Slags fantasi]] får dyrene andre antal stråler, kviste eller spiraler.
- **[[gen:seaLife]]:** Hvert motiv er sporet streg for streg fra en gammel tegning i en bog. Pighudene er fra Edward Forbes (1841). Algerne og de andre dyr er fra William Henry Harvey (1849). Krebsdyrene er fra K. Stephensen (1910). Intet er regnet ud. Vælg [[Dyr eller alge]]: søstjerner, slangestjerner, medusahoved, ung fjerstjerne, søpindsvin, søpølse, søfjer, kalkrørsorm, seks alger og ni krebsdyr: taskekrabbe, svømmekrabbe, maskekrabbe, sandkrabbe, stankelbenskrabbe, eremitkrebs, troldhummer, jomfruhummer og dybhavsreje. Navnene er dem, der gælder i dag, på alle sprog. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mod originalen helt til venstre. Alle stregerne kræver en tynd pen og god tid. Med [[Størrelse (% av arket)]] og [[Drei tegningen (°)]] placerer du tegningen. Link til hver original står under [[Om algoritmen]].
- **[[gen:birds]]:** Fugle fra træsnittene i William Yarrells fuglebog fra 1800-tallet, sporet streg for streg fra skanningen af originalen. Vælg [[Art]], for eksempel troldand, stor hornugle eller vibe. Slå [[Omgivelsene i bildet]] fra for at tegne fuglen alene. Tryk på [[🖼 Vis bildet]] over arket for at se originalen bag tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mod originalen helt til venstre. Tegningerne er lavet til en tynd pen, omkring 0,3 mm på A4. Med en bredere pen trækkes [[Mørke partier (som originalen ← → lysere)]] mod højre. Kilde og link til siden i bogen står under [[Om algoritmen]].
- **[[gen:mammals]]:** Hele dyr fra træsnittene i Thomas Bells bog om pattedyr fra 1874 og i Brehms dyreværk (rensdyr fra 1877 og elg fra 1891), sporet streg for streg fra skanningen af originalen. Vælg [[Art]]: ræv, grævling, pindsvin, egern, hare, snehare, spættet sæl, odder, krondyr, rådyr, rensdyr eller elg. Fra start tegnes dyret alene på ren bund. Slå [[Omgivelsene i bildet]] til for at få planter, jord og himmel med, hvilket giver mange flere penløft. Tryk på [[🖼 Vis bildet]] over arket for at se originalen bag tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mod originalen helt til venstre. Tegningerne er lavet til en tynd pen, omkring 0,3 mm på A4. Med en bredere pen trækkes [[Mørke partier (som originalen ← → lysere)]] mod højre. Kilde og link til siden i bogen står under [[Om algoritmen]].
- **[[gen:insects]]:** Hele dyr fra bøger fra 1800-tallet: biller fra Spry og Shuckard, humler og guldsmed fra Shuckard og Brehm, og edderkopper fra Brehm og Blackwall, sporet streg for streg fra skanningen af originalen. Vælg [[Art]]. Listen har humler, biller, ildtæge, guldsmed og edderkopper, og stor og lille husedderkop er hver sin art. Nogle af originalerne er håndkolorerede. Der er kun det trykte med, ikke farven. Tryk på [[🖼 Vis bildet]] over arket for at se originalen bag tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mod originalen helt til venstre. Tegningerne er lavet til en tynd pen, omkring 0,3 mm på A4. Med en bredere pen trækkes [[Mørke partier (som originalen ← → lysere)]] mod højre. Kilde og link til siden i bogen står under [[Om algoritmen]].
- **[[gen:oldPlates]]:** Tegninger fra gamle naturhistoriske plancher, som er fri for ophavsret: fisk fra Bloch, tolv fisk fra Cornwall hos John Ray og et fugleskelet fra Eyton. Stregerne er sporet fra skanningen af originalen, streg for streg, og intet er tegnet om. Vælg [[Motiv fra plansjen]]. Motivet har det nutidige navn og det nutidige latinske navn. Navnet, der står på planchen, findes i kildelisten. Tryk på [[🖼 Vis bildet]] over arket for at se originalen bag tegningen. Tre skydere bestemmer, hvor tæt på originalen tegningen holder sig, og helt til venstre er alle tre tro mod den. [[Sammenheng (som originalen ← → mest sammenhengende)]] lukker små huller, fæstner løse ender og udjævner stregerne. [[Detaljer (alle strekene ← → bare de store linjene)]] fjerner de mindste streger først. [[Mørke partier (som originalen ← → lysere)]] tynder ud, hvor stregerne ligger tættest. [[Ferdig valg]] indstiller alle tre på én gang. Forbindelserne over huller ligger i et eget lag, så de kan tegnes med egen pen eller fjernes. Vil du have et friere præg, vælger du en hånd under [[Håndtegnet uttrykk]]. Kilde og link til hele planchen står under [[Om algoritmen]].
- **[[gen:wings]]:** Vælg [[Art]], og om du vil [[Vis]] hele dyret eller kun én vinge. De store ribber er faste for arten, mens de små celler bliver nye for hver [[Variant av vingene]], som de er i naturen. [[Størrelse på cellene i vingenettet (%) (fin ← → grov)]] gør nettet finere eller grovere. Med arten Dione tegnes vingeribberne streg for streg efter en tegning fra 1898.
- **[[gen:coats]]:** Vælg [[Dyr]]. Mønstret tegnes med små hår, der følger pelsen, eller som omrids under [[Mønsteret tegnes med]]. [[Størrelse på mønsteret (mm)]] styrer pletterne og striberne, og [[Avstand mellom hårene (mm)]] hvor tæt det bliver. Mange hår tager lang tid at plotte.
- **[[gen:scales]]:** Vælg [[Art]]. Slangerne kan ligge rullet sammen eller bugte sig hele under [[Vis]], eller vises som skind over arket. Fisk og øgler vises som skind. Med [[Skyggelegging]] får skællene dybde.
- **[[gen:turtleShell]]:** Vælg [[Art]], eller en samling. Hver plade har ringe, efterhånden som den er vokset, og [[Avstand mellom vekstringene (mm)]] bestemmer, hvor tæt de ligger. Højre og venstre side bliver aldrig helt ens.
- **[[gen:combs]]:** Vælg [[Slags bol]]. I bikagen ligger ynglen i midten, så pollen og så honning. [[Celler med innhold (%)]] på 0 giver en tom kage. Under [[🛠 Alle innstillinger]] styrer [[Andel store celler (%)]], hvor mange femkantede og syvkantede celler der bliver.
- **[[gen:corals]]:** Vælg [[Slags korall]] og [[Størrelse på daler, kopper og greiner (mm)]]. Hjernekoral, stjernekoral og svampekoral er runde, mens hjortetakkoral, havvifte og øjekoral vokser opad. [[Hvor tett den vokser (%)]] giver flere grene eller kopper.
- **[[gen:jellyfish]]:** Hver gople er sporet streg for streg fra en gammel pennetegning i «Nordisches Plankton» (1903 og 1906). Intet er regnet ud. Vælg [[Manet]]: almindelig vandmand (øregople) fra siden eller nedefra, rød brandmand ovenfra, lungegople, Periphylla periphylla (norsk: kronemanet) eller en ung stikkelsbærgople. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mod originalen helt til venstre. Mod højre lukkes små huller fra trykket, og forbindelserne ligger i deres eget lag. Med [[Størrelse (% av arket)]] og [[Drei maneten (°)]] placerer du tegningen. Kilde og link til hver original står under [[Om algoritmen]].
- **[[gen:rockArt]]:** Vælg [[Motiv]]: bronzealderens bønder, stenalderens jægere, én figur alene, eller feltet på Tegneby i Tanum, som er sporet kant for kant efter Oscar Montelius’ aftegning fra 1906 og står, som det står på klippen. Under [[Slik er de laget]] vælger du hugget, omrids, én streg per fure eller malet med rødt. [[Slitasje (%)]] lader vejr og vind tage dele af figurerne, og [[Slags fantasi]] giver spiraler, gentagne omrids eller skibe med ben. Med et foto vælger du [[Fotoet viser]]: i skråt lys bliver hver fure én streg, og malede figurer læses som flader. Helleristninger er fredet, så gå ikke på dem, og brug ikke kridt.
- **[[gen:coins]]:** Vælg [[Type]], og skriv din egen [[Tekst rundt kanten]]. [[Bord rundt motivet]] giver perler, snoet snor eller stemplede trekanter. Under [[🛠 Alle innstillinger]] kan du slide mønterne, dele dem i to eller fire og dreje dem. Har du et foto af en mønt, vælger du under [[Formene tegnes som]], om du vil have omrids eller én streg langs midten.
- **[[gen:woodCarving]]:** Vælg [[Slags skjæring]]. Karvsnit kan ligge på et bræt, et langt manglebræt eller et rundt låg, valgt under [[Form på treet]]. [[Størrelse på mønsteret (mm)]] bestemmer, hvor mange rosetter eller spiraler der bliver plads til. [[Slags fantasi]] spejler mønstret som i et kalejdoskop, hvirvler det eller får træet til at bølge. To akantusranker er sporet streg for streg efter en gammel ornamentbog. To dyr i slyng er sporet efter Salins bog om germansk dyreornamentik (1904).
- **[[gen:statues]]:** Vælg [[Statue]]: hver af dem er tegnet fra et frit foto af en ægte skulptur, og kilderne står under «Om algoritmen». Vælg så, hvordan den [[Tegnes med]]: gravering, hvor stregerne følger formen, bølger, vandrette skiver eller prikker. Lys og skygge er som i fotoet. [[Detaljnivå]] lægger flere stregretninger på i skyggen og de fine træk. Under [[🛠 Alle innstillinger]] finder du [[Speilvend statuen]] og en niche som baggrund. Dit eget foto af en statue tegnes på samme måde. Under «Gå videre fra den sporede tegning» vælger du, om [[Hull mellom streker]] skal lukkes, et [[Håndtegnet uttrykk]], et udsnit med [[Utsnitt: forstørr (%)]] og om du vil [[Legg til eget lys]].
- **[[gen:paintings]]:** Vælg [[Motiv]] og [[Slik er det malt]]. Hver farve får sit eget lag, og [[Antall farger]] bestemmer, hvor mange penne du skal bruge. Tegn den lyseste først. Vælg konturer og lukkede felter til farvelægning, og læg en [[Border rundt bildet]]. [[Sprekker og avflassing (%)]] gør vægmaleriet gammelt. Et maleri er beskyttet til 70 år efter, at kunstneren døde, så brug egne billeder eller malerier, der er fri for beskyttelse.
- **[[gen:latticework]]:** Vælg [[Type]] og [[Størrelse på feltene (mm)]]. Slå [[Fyll]] til, så får hver glasfarve sit eget lag, og [[Felt uten farge (%)]] lader nogle ruder stå klare. [[Rammeverket tegnes som]] giver omrids, én streg eller mørkt bly. [[Slags fantasi]] får gitteret til at hvirvle, bølge eller få blade. Et foto af et vindue bliver bedst indefra i dagslys.
- **Latinske navne:** I naturværktøjerne står det latinske navn i parentes efter artens navn, for eksempel »Betula pendula« efter birken. Er valget en hel slægt eller en gruppe, står navnet på den. Nogle valg er for brede til at have ét navn, for eksempel tidsel og hjernekoral.
- **Lys og skygge i naturmønstrene:** Tryk på «☀ Lys» på tegningen, og træk solen derhen, hvor lyset skal komme fra. Nær midten står lyset højt, og langs cirklen er det lavt. Skyggen får sit eget lag. Den virker for muslinger og snegle, fjer, skeletter, søpindsvin og søstjerner, kogler, vinterstandere, løg og kål, brosten, rullesten, tørt ler, barkbillespor, lav, blade, træer, ringe og krusninger i vand, og for egne fotos af de fleste af dem.
- **[[gen:moire]]:** Begynd med en af opsætningerne under «Kom i gang»; alle 25 har et lille billede i vælgeren. Et moirémønster opstår, når to tætte mønstre, der er næsten ens, ligger oven på hinanden. Vælg [[Mønster]] til lag 1 og et andet i [[Mønster i lag 2]], for eksempel stråler over cirkler. [[Som lag 1]] giver samme mønster i begge. Jo mindre vinklen er, desto større bliver striberne, så skift [[Rotasjon per lag (°)]] lidt ad gangen. Gruppen [[Bare lag 2]] har lagets egne indstillinger: afstand, vinkel, placering og spejling. Lad der være omtrent lige langt mellem linjerne i alle lagene og mindst to til tre gange penbredden, så papiret ses mellem stregerne. Mønstre med mange små figurer tager lang tid at plotte.
- **[[gen:harmonograph]]:** Vælg [[Twin-elliptisk (en pendel under en pendel)]] under [[Pendler]] for at få løkker som en roset. Små ændringer i afstemningen giver helt nye figurer. Under [[Flere bevegelser]] kan udslaget bølge, svingningen gå på skrå og frekvensen glide. Der kan svingningsplanet også dreje, pendulerne skiftes og arket glide under pennen. Brug én ad gangen først.
- **[[gen:hootNanny]]:** Hver maskine har de samme dele som den ægte. Skift [[Tenner på hjul 1]] og [[Tenner på hjul 2]] for at få en ny figur. Nogle tandhjul kræver mange omgange, før linjen lukker sig. Øg [[Flest runder]], hvis linjen stopper for tidligt.
- **[[gen:roseEngine]]:** Vælg [[Kamhjul]] først, og træk så i [[Bølger på kamhjulet]]. [[Rosetten vris]] bestemmer, om ringene danner ternet mønster, hvirvel eller buer.
- **[[gen:tideMachine]]:** Vælg [[Slags tidevann]] og [[Fra dato (år-måned-dag)]]. Med [[Et ekte sted i Norge]] vælger du [[Sted]], fra Oslo til Svalbard. De andre valg er eksempler. Brug aldrig tegningen til søs.
- **[[gen:eidophone]]:** Skriv [[Toner]] som A4 C5 E5, eller vælg [[Leses fra lyden]] og upload en lyd. Høje toner giver flere blade.
- **[[gen:sandTable]]:** Hele tegningen er én linje uden penneløft. Øg [[Avstand mellom sporene (mm)]], hvis midten bliver for mørk.
- **[[gen:landscape]] og de andre fiktive verdener:** Skift seed, til du kan lide stedet. Bagefter justerer du detaljerne.
- **[[gen:physarum]] og [[gen:reactionDiffusion]]:** Regner længe. Find udtrykket med få detaljer, og øg detaljerne til sidst.
- **[[gen:jigsaw]] og [[gen:calendar]]:** Kan lægges som lag oven på et andet design.
- **[[gen:jigsaw]]:** Vælg en form under [[Form]], så følger brikkerne formen: kanten bliver kanten af puslespillet, og flere former giver flere puslespil. Drejer, flytter eller skalerer du selve designet, klippes det firkantede puslespil i stedet af formen. Brug derfor indstillingerne for formen til at dreje og flytte den.
- **[[gen:calendar]]:** Vælg en [[Oppsett]], for eksempel [[Rund årskalender]] eller [[Ukeplan]], og en [[Kant rundt kalenderen]]. Et eget design lægges ind i [[Design i kalenderen]] som SVG-fil eller som en gemt opsætning (JSON). Under [[Plass til et design]] vælger du, hvor det skal stå. Uden fil står feltet tomt, så du kan tegne i det i hånden. Bygger designet på et foto eller et kort, skal det indlæses som SVG.
- **[[gen:poster]]:** Vælg en [[Oppsett]], og skriv [[Overskrift (flere linjer går fint)]] og teksten under. Tryk på [[🖼 Lag plakat av tegningen]] for at sætte tegningen, du har på arket, ind i plakaten; det virker også, når den bygger på et foto eller et kort. I [[Design i plakaten]] tilføjer du flere, som SVG-filer fra andre projekter eller gemte opsætninger (JSON), op til seks i alt. Uden design får plakaten et færdigt motiv. Store ark vælger du under [[Format]].

## Fra billede til tegning {#bilde}

{{shot:image}}

1. Vælg området [[Foto til tegning]] og en algoritme.
2. Tryk på feltet under [[Bilde]], og vælg et billede, eller træk billedet derhen. Det seneste billede huskes på din enhed.
3. Tryk på [[✨ Foreslå innstillinger ut fra bildet]]. Programmet læser billedet og sætter passende startværdier. Under knappen står der hvorfor, og hvilke andre algoritmer der også passer. Er billedet en stregtegning, bliver kun stregerne tegnet, uden skravering over dem. Er billedet et gammelt tryk med korn, jævnes kornene ud til toner først. Er motivet næsten lige så lyst som papiret, hentes ribber, folder og omrids frem med [[Lokal kontrast]]. Indstillinger, du har låst, bliver ikke ændret.
4. Finjustér med skyderne.
5. Zoom ind, og se på stregerne, og tjek plottetiden øverst.
6. Download SVG.

### Vælg algoritme efter billedet {#bildevalg}

| Dit billede | Algoritmer, der passer | Undgå |
|---|---|---|
| Stregtegning, gravure eller håndskrift | [[gen:centerline]] | Uskarpe fotos og støj |
| Tekst: bogside, gotisk skrift, skærmbillede | [[gen:textImage]] | Billeder, hvor motivet er mere end tekst |
| Portræt eller motiv midt i billedet | [[gen:photoSketch]], [[gen:spiralPortrait]], [[gen:concentricRings]] | Små detaljer langt fra midten |
| Tydeligt lys og skygge | [[gen:stippling]], [[gen:halftone]], [[gen:tspArt]] | Grå baggrund med meget struktur |
| Stort, tydeligt motiv til et mønster | [[gen:photoTiles]] | Uro i hele billedet |
| Bløde overgange | [[gen:crossHatching]], [[gen:flowHatching]], [[gen:imageFlow]] | Flade, grå billeder |
| Klare farveflader eller logo | [[gen:vectorize]], [[gen:connectedSketch]] | Mange næsten ens farver |
| Enkelt motiv med mørke omrids | [[gen:stringArt]], [[gen:greedyLines]] | Mange små detaljer |
| Ét tydeligt motiv med klare farver | [[gen:crossStitch]] | Detaljerige fotos |

Du kan også lade programmet vælge for dig: tryk på «📷 Upload et billede» øverst i oversigten «Hvad vil du tegne?». Så vises de værktøjer, der passer bedst til billedet, med en kort begrundelse under hvert. Vælg ét og se billedet tegnet. Billedet følger med, når du går tilbage til oversigten og prøver et andet.

### Farvelæg et foto i flere lag {#fargelag}

Et foto kan blive en præcis stregtegning med løse farver under, ét lag pr. farve.

1. Vælg [[gen:preciseLines]], og indlæs billedet.
2. Vælg [[Antall fargelag]], og tryk på [[Bygg bildet i lag]]. De lag, du havde i forvejen, erstattes. [[↶ Angre]] henter dem tilbage.
3. Tryk på et lag på listen for at ændre dets indstillinger. Farvefeltet ved siden af navnet skifter lagets farve, og ↺ henter farven fra billedet tilbage.
4. Brug ▲ og ▼ til at ændre rækkefølgen. Laget nederst på listen tegnes sidst og ligger øverst på papiret.

| Du vil have | Ændr dette |
|---|---|
| Flere eller færre detaljer i stregen | [[Detaljer (mange ← → få)|short]] og [[Fineste detalj (fin ← → grov; mm)]] |
| Løsere eller strammere farve | [[Hvor løst det fargelegges (presist ← → løst)]] |
| Tættere farve | [[Avstand mellom strøkene (mm)]] |
| Farve, der ligger lidt ved siden af stregen | [[Forskyv fargen sidelengs (mm)]] |

Et skarpt foto med ensartet baggrund giver det bedste resultat. Plot lyse farver først og stregen til sidst.

Er billedet en tegning med streger på papir, bliver det læst som en tegning: [[gen:preciseLines]] følger midten af hver streg, så der bliver én linje pr. streg, og [[gen:colorLayer]] fylder kun stregerne og de sorte partier. Papiret inde i figuren står åbent. Under [[Hva linjene følger]] vælger du selv mellem midten af stregerne, omridset af stregerne og kanterne i et foto.

### Tegn et foto med fire trykfarver {#trykkfarger}

Fire penne kan blande alle farverne i billedet, som en avis gør: cyan, magenta, gul og sort.

1. Vælg [[gen:crossHatching]], [[gen:squiggleCam]], [[gen:spiralPortrait]], [[gen:halftone]] eller [[gen:photoTiles]], og indlæs billedet.
2. Vælg [[CMYK: fire penner (cyan, magenta, gul, sort)]] under [[Farger]]. Har du kun to penne, vælger du [[Sort + én farge]].
3. Juster [[Farger: styrke]] og [[Sort: styrke]], til billedet ser rigtigt ud.
4. Plot gul først, så cyan og magenta, og sort til sidst. Hver farve er et eget lag.

I [[gen:photoTiles]] vælger du [[Stil]]: felter, der bliver mindre, hvor billedet har detaljer, eller fliser med linjer, der hænger sammen.

### Lav korssting i farver fra billedet {#korssting}

Billedet bliver til krydser som i broderi, med ét lag pr. farve. Hver farve kan have sin egen pen.

1. Vælg [[gen:crossStitch]], og indlæs billedet.
2. Vælg [[Antall farger fra bildet (lag)]]. Farverne hentes fra billedet, og hver af dem kan skiftes under pennefarver.
3. Træk i [[Forstør bildet (ganger)]], hvis motivet er lille. Med [[Flytt bildet]] trækker du det på plads på arket, og [[Vis hele bildet]] går tilbage.
4. Vælg [[Størrelse på kryssene (mm)]] og [[Avstand mellom kryssene (mm)]]. Ved 0 mødes krydsene i samme punkt.

| Du vil have | Ændr dette |
|---|---|
| Flere detaljer | Mindre [[Størrelse på kryssene (mm)]] eller større [[Forstør bildet (ganger)]] |
| Mere luft og hurtigere plotning | [[Avstand mellom kryssene (mm)]] |
| Færre løse krydser | [[Fjern enslige sting (minste gruppe, antall sting)]] |
| Halve og dobbelte krydser efter lyset | [[Kryssene i hver farge]] |
| Én pen | [[Farger]]: [[Én farge, etter lys og mørke]] |

### Gør billedet klar {#bildeklar}

Åbn [[Bildejustering (beskjæring, bakgrunn, tone …)]] under billedet.

- **Beskær** til motivet, så det fylder arket.
- **Baggrund:** [[Fjern bakgrunn (papirtone, skygger)]] hjælper, når baggrunden er lys og jævn.
- **Tone:** Mørke områder får mange streger. Er tegningen for mørk, så øg [[Hvitpunkt: så mye av det lyseste blir helt hvitt|short]]. Er den for bleg, så øg [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]].
- **Detaljer:** [[Lokal kontrast]] henter folder, ribber og omrids frem i lyse og mørke dele. Brug den, når lyse dele af motivet forsvinder, eller når mørke dele bliver en jævn flade.
- **Kontrol:** Knappen [[🖼 Vis bildet]] ved tegningen slår fotoet bag stregerne til og fra. Det samme gør [[Vis bildet under (kun skjerm)]] i indstillingerne. Tegningen ændres ikke, og fotoet kommer ikke med i SVG-filen.
- **Invertering** giver hvide streger på sort papir. Brug så en hvid gelpen eller en anden dækkende pen.
- **Fjern:** [[✕ Fjern bildet]] tager billedet væk fra arket og fra lageret på enheden. Din billedfil røres ikke.

### Ret et skævt foto op {#rettopp}

Er fotoet taget på skrå, så tryk på [[📐 Rett opp bildet …]] under billedet. Punkterne sættes på fotoet, og resultatet vises ved siden af.

1. Vælg [[Hva skal rettes opp?]]. [[Skjev flate: sett fire hjørner]] passer til bogsider, rammer og gulve. [[Rund ting sett fra siden: sett en oval]] passer til fade, mønter og skålgruber.
2. Træk punkterne på plads. En lup viser stedet under fingeren. Piletasterne flytter det valgte punkt lidt ad gangen.
3. Tryk på [[Bruk bildet]]. Alle billedalgoritmerne bruger nu det oprettede billede. [[Hent originalbildet]] går tilbage.

Højde og bredde beregnes ud fra perspektivet. Er billedet beskåret, kan forholdet blive lidt forkert. Ret det så med [[Høyde i forhold til bredde (%)]] under [[🛠 Alle innstillinger]].

Der findes også:

- [[Buet flate: sett ni punkter]] til en klippe eller en væg, der buer lidt.
- [[Vase eller søyle: brett ut mønsteret]] gør mønstret rundt om en vase fladt.
- [[Kanten brettet ut til en rett frise]] gør kanten på et fad til en lige bort. [[Rett bord: legg den i en ring]] gør det modsatte.
- [[Dybde på skålen (°)]] og [[Sett midten for seg]] giver en rigtigere form på dybe skåle og nærbilleder.

Hver måde har et testbillede, så den kan prøves uden eget foto. Ret billedet op, før du bruger viskelæder eller pensel, for de begynder forfra.

### Rens et billede {#rensbilde}

Er billedet fra en bog, bag glas eller falmet, tryk [[🧽 Rens bildet …]] under billedet. Programmet foreslår, hvad slags billede det er.

- [[Fra en bok eller trykksak]] jævner trykpunkterne ud og gør papiret hvidt.
- [[Bak glass eller av noe blankt]] fylder hvide pletter af lys med farven omkring. Det, der lå under, kan ikke hentes frem.
- [[Svakt, falmet eller tåkete]] løfter kontrasten.

Under billederne vises et udsnit i fuld størrelse, før og efter. Tryk på fotoet for at se et andet sted. Rensningen kan bruges sammen med opretning. Under [[🛠 Alle innstillinger]] kan hvert trin styres for sig.

### Fjern noget fra billedet {#viskelaer}

Tryk på [[Viskelær]] under tegningen, og mal over det, der skal væk. [[Gjenopprett]] maler det tilbage. [[⤡ Krymp til det som er igjen]] beskærer billedet til motivet. Tryk på [[✓ Ferdig]], når du er klar. Tegningen beregnes på ny ud fra det viskede billede.

[[✂ Fjern bakgrunn]] finder selv motivet og visker alt omkring det væk, også ramme og tekst. Det virker bedst, når baggrunden er rolig og jævn, som papir, en væg eller en dug. Tryk en gang til for at få baggrunden tilbage, eller ret resultatet med [[Viskelær]] og [[Gjenopprett]]. Er noget lyst i motivet forsvundet, så træk [[Behold lyse partier]] mod højre. Er der for meget baggrund tilbage, så træk mod venstre. Billedet bliver på enheden.

Vil du fjerne streger i selve tegningen, så brug [[Visk linjer]] eller [[Fjern hele linjer]] i en algoritme uden billede. Det, du har visket væk, følger motivet, når du skifter papirformat, vender arket eller flytter, skalerer og drejer designet.

### Flyt noder {#noder}

Mødes linjerne ikke, som de skal, så tryk på [[✥ Flytt noder]] under tegningen og zoom ind. Det virker i alle algoritmer.

- **I hånden:** Træk en node derhen, hvor den skal være. Den hæfter sig til noder og linjer i nærheden, når [[🧲 Fest]] er slået til. Med [[🔗 Flytt sammen]] følger alle linjer, der mødes der, med. Tryk på en node eller linje for at bruge [[＋ Ny node]], [[✕ Slett node]] og [[✂ Del linjen]].
- **Halvautomatisk:** [[✨ Finn feil]] sætter en ring om ender, der ikke når frem, spredte kryds, kroge og stumper. Tryk på en ring for at rette den.
- **Automatisk:** [[Rett alle]] retter alle ringene på én gang. [[Rekkevidde]] siger, hvor tæt noget skal ligge for at høre sammen.

Ændringerne følger med i gemte opsætninger. Bestem størrelse og placering først: findes noden ikke længere, når du ændrer en indstilling, venter ændringen, til linjen er der igen. I knuder og vævning er åbningerne lavet med vilje, så der bør du ikke rette alle.

### Fremhæv eller dæmp et område {#tone}

Bliver et område næsten tomt eller for tæt, kan du male på det:

- [[✚ Forsterk]] giver flere streger eller prikker der, hvor du maler.
- [[− Demp]] giver færre.
- [[○ Fjern maling]] fjerner det, du har malet.

Algoritmen tegner området på ny i samme stil som resten. Indstil [[Størrelse]], [[Styrke]] og [[Myk kant]] nederst. På iPad maler Apple Pencil med det samme, mens to fingre zoomer og flytter. Det malede følger med, når du skifter algoritme, men forsvinder, når du indlæser et nyt billede. I [[gen:centerline]] og [[gen:imageTopography]] har værktøjet kun lille virkning.

### Midterlinje: stregtegninger og gravurer {#midtlinje}

[[gen:centerline]] lægger én linje midt i hver streg. Vælg [[Bildetype]] først, for eksempel ren stregtegning, foto af bogside eller kobberstik. Algoritmen kan også lægge ny skravering på et separat lag:

- Vælg skravering eller krydsskravering under [[Skravering]].
- [[Mengde skravering]] og [[Tonekontrast]] bestemmer, hvor mørkt det bliver.
- [[Vinkelvariasjon (°)|short]], [[Håndskjelving (mm)|short]] og [[Bue i strøkene]] gør skraveringen mere håndtegnet. Med værdien 0 bliver den jævn og mekanisk.

Korte streger, der hører til et mønster, kommer med, selv om de er kortere end [[Min. linjelengde (mm)|short]]. Prikker og støv, der ligger alene, bliver fjernet. Fjern hakket ved [[Behold korte streker nær andre (fjern bare de løse)]] for at fjerne alt, der er kortere end grænsen.

### Kultegning på skift med plotteren {#kulltegning}

[[gen:charcoalGuide]] gør et billede om til tynde blyantstreger. Hver streg står for en tyk kulstreg, som du tegner over i hånden. Tallet ved stregen er tonen: 1 er lysest, og det højeste er mørkest.

1. Prøv kulstiften på et løst ark, og indstil [[Bredeste kullstrek (mm)|short]] og [[Smaleste kullstrek (mm)|short]] efter det, du måler.
2. Vælg [[Antall toner eller farger]]. Med [[Fargede kritt (farger fra bildet)]] er hvert tal en farve. Med [[Detaljer fra bildet (mange ← → få)|short]] vælger du, hvor meget af øjne, kanter og mønstre der kommer med. Flere detaljer giver flere små streger.
3. Vælg [[Antall grupper]]. De mindste streger kommer først, og stregerne i en gruppe ligger så langt fra hinanden, som der er plads til. Listen i panelet viser afstanden. Flere grupper giver mere luft.
4. Skift mellem [[● Kulltegningen]], [[✎ Strekene under]] og [[◐ Begge]] under tegningen. Tryk [[▶ Tur for tur]] for at se, hvordan I skiftes.
5. Download SVG. Hver gruppe er et eget lag. Plot lag 1, fyld stregerne med kul, og plot næste lag på samme ark. Lad arket ligge fast, til alle grupper er færdige.

Kullet vises kun på skærmen. Filen har kun blyantstregerne. [[Pause før hver gruppe]] virker i AxiDraw-udvidelsen. Prøv den på et løst ark, hvis du bruger en anden plotter.

### Én sammenhængende linje {#sammenhengende}

[[gen:connectedSketch]] gør hver farve i billedet til et lag, hvor alle streger hænger sammen. Det passer til linjebroderi og til plotning næsten uden penløft.

1. Vælg [[Antall farger fra bildet (lag)]]. Den lyseste farve regnes som papir.
2. Indstil [[Minste avstand mellom linjene, i mørke områder (mm)|short]], så mørke områder ikke bliver for tætte, og [[Største avstand mellom linjene, i lyse områder (mm)|short]], så lyse områder også får linjer.
3. Vælg under [[Trådene går]], om trådene mellem farveklatterne skal følge konturerne, gå skjult under mørkere farver eller tage den korteste vej.
4. Tryk på [[🧵 Tråder]] under tegningen for at se trådene stiplet, med længde. Tryk på en tråd for at vælge den, eller træk den derhen, hvor den skal gå. Du kan også forbinde den med en anden klat eller fjerne den.
5. Vil du have mere af billedet med, så tryk på »Fine detaljer« eller »Meget fine detaljer« øverst i indstillingerne. Justér derefter med [[Fine streker fra bildet (alle ← → ingen)|short]], [[Linjene følger lys og skygge i klatten]] og [[Detalj (fin ← → grov; mm per rute)|short]]. Fine detaljer giver meget mere streg, så brug en tynd pen, og regn med længere plottetid.

Panelet viser, om hvert lag er én sammenhængende linje. Resultatet downloades som SVG. Vil du have hele billedet som én linje uden krydsninger, så brug [[gen:tspArt]].

I [[gen:tspArt]] bestemmer [[Finhet (fin ← → grov; mm mellom linjene i det mørkeste)|short]], hvor tæt linjen ligger. Omkring 1,5 gange pennens bredde passer ofte. [[Kanter og detaljer (tydelige ← → som ellers)|short]] får øjne og konturer frem. Med [[✚ Forsterk]] og [[− Demp]] øverst i indstillingerne maler du dele af tegningen stærkere eller svagere. Resten beholder sin tæthed. Billedet bliver én hel linje, der går uden om de hvide partier. Helt løse dele bindes sammen, hvor det hvide er smallest. [[Utjevning (kantete ← → myk)|short]] gør linjen kantet eller blød. Vil du hellere have flere linjer eller løfte pennen over det hvide, vælger du det i [[Antall linjer]].

## Kort og ture {#kart}

### Lav et kort {#kartlag}

1. Vælg området [[Kart og landskap]] og en kortalgoritme.
2. Vælg et sted under [[Område]] i sektionen [[Kart]]. Til de færdige områder følger der højdedata, veje, vand, bygninger, natur og stednavne med.
3. Under [[Tekst på kartet]] skriver du din egen overskrift og vælger, hvor mange stednavne der vises. Åbn [[Målestokk, form og pynt]] for målestok, form og målestav.
4. Vil du have et andet sted, så se [Kort over et andet sted](#andresteder).

**Rediger stednavnene:** Vælg [[De viktigste]], [[Flere]] eller [[Alle]] under [[Stedsnavn på kartet]]. Så kan du trække et navn i tegningen for at flytte det og omskrive, fjerne eller tilføje navne under [[Rediger stedsnavnene]]. Kilden til navnene er OpenStreetMap, og den står på kortet.

| Kort | Data, det kræver |
|---|---|
| [[gen:topoContours]], [[gen:terrainJoy]], [[gen:reliefMap]], [[gen:riverMap]] | Højdedata, følger med de færdige områder |
| [[gen:streetMap]], [[gen:figureGround]], [[gen:mapFill]] | Gadedata, følger med de færdige områder |
| [[gen:gpxTrack]] | En GPX-fil fra en tur |
| [[gen:qgisMap]] | Et eller flere lag fra QGIS |
| [[gen:orienteeringMap]] | Højdedata og gadedata, følger med de færdige områder |
| [[gen:seaChart]] | Et kystområde. Ikke til navigation |
| [[gen:worldMap]] | Ingenting, alt følger med |

### Zoom ind, og vælg, hvad kortet viser {#kartinnhold}

**Fyld hele arket:** Tryk på [[🔍 Fyll arket med stedet]] i sektionen [[Kart]]. Øen på kortet bliver så stor, som der er plads til. Med [[👆 Pek ut noe i kartet]] trykker du på en sø, skov, park eller bygning, og den fylder arket. [[↺ Hele området]] går tilbage.

**Fjern eller ændr det, der er tegnet:** I [[gen:orienteeringMap]] har alt sit eget valg. Slå [[Fyll i havet (blå bakgrunn)]] fra for at få de blå streger væk. Under skov, åben mark, krat, mose, vand og bygninger vælger du [[Mønster]], for eksempel streger, prikker eller sashiko. De blå lodrette streger er nordlinjer. Sæt [[Nordlinjer (mm mellom, 0 = av)]] til 0 for at få dem væk.

Skoven vises med små træer. Vil du have den hvid, som på almindelige orienteringskort, slår du [[Skog (trær)]] fra. Mønstre kan også vælges i [[gen:coastline]], [[gen:seaChart]] og [[gen:circleMap]].

### Kort over et andet sted {#andresteder}

Du kan lave kort over et hvilket som helst sted i Norge, Sverige og Danmark. Du behøver ingen konto, men maskinen skal være på nettet. Sådan gør du med Råbjerg Mile, den store vandreklit i Nordjylland:

1. Vælg området [[Kart og landskap]] og tegningen [[gen:topoContours]].
2. Find søgefeltet [[Søk etter et annet sted]] i sektionen [[Kart]], lige under [[Område]].
3. Skriv `Råbjerg Mile` i søgefeltet, tryk på [[Søk]], og vælg resultatet på listen.
4. Vent nogle sekunder. Højdedata, veje, vand, bygninger, natur og stednavne hentes af sig selv.
5. Juster [[Radius (km)]], til stedet fylder arket. Går du langt uden for det, der er hentet, hentes nye data af sig selv.
6. Skift gerne til [[gen:streetMap]] eller et andet kort. Dataene følger med. I store byer hentes kun hovedvejene, når radius er stor, så vælg en mindre radius, hvis du vil have alle gaderne.

**Findes stedet ikke i søgningen?** Søg efter en by i nærheden, eller åbn [[Målestokk, form og pynt]], og skriv breddegrad og længdegrad. Kortdataene hentes, når du holder op med at flytte kortet.

| Land | Højdedata, der hentes | Download selv |
|---|---|---|
| Danmark | Danmarks Højdemodel, Klimadatastyrelsen | [Dataforsyningen](https://dataforsyningen.dk/data/930), kræver gratis bruger |
| Norge | Terrændata fra Kartverket | [Høydedata, Kartverket](https://hoydedata.no/) |
| Sverige | Markhöjdmodell, Lantmäteriet | [Lantmäteriet](https://www.lantmateriet.se/en/geodata/geodata-products/product-list/elevation-model-download) |

Veje, vand, bygninger, natur og stednavne kommer fra OpenStreetMap gennem Overture Maps.

**Hvis hentningen ikke virker:**

1. Tjek, at maskinen er på nettet, vent lidt, og tryk på [[Hent kartdata]].
2. Mangler kun højderne, så download en højdemodel som GeoTIFF fra tabellen ovenfor, og upload den med [[Last opp kartfil (QGIS, GPX, OSM)]].
3. Mangler kun vejene, så se [Hent selv gadedata](#osm). Begge filer kan uploades samtidig.

**Uden net:** Et sted, du har søgt frem, gemmes ikke på maskinen. Eksporter tegningen, mens du er på nettet. Kortfiler, du selv uploader, virker også uden net.

**Kilden på kortet:** Navnet på dem, der har lavet dataene, skrives nederst af sig selv. Lad teksten stå, når du deler eller sælger kortet, for det kræver licenserne. Bruger du din egen fil, skriver du selv kilden.

> Højderne er målt fra fly på en bestemt dag. Råbjerg Mile flytter sig flere meter om året, så klitten kan ligge lidt anderledes i dag.

### Brug kortet som grundlag for mønstre {#kartgrunnlag}

[[gen:mapFill]] fylder hvert område på et ægte kort med sit eget mønster: hav, søer, skov, mark, eng, mose, sand, bygninger og resten af landet. Kysten, husene og vejene ligger altid der, hvor kortet siger. Kun mønstrene ændres, når du trykker på terningen.

1. Vælg stedet under [[Kart]].
2. Vælg [[Mønster]] og [[Mønsterstørrelse (mm; fin ← → grov)|short]] for hvert område. Elleve af mønstrene er sashiko, traditionelt japansk broderi. De findes også i [[Fyll og skravering]] og i andre algoritmer med fyld.
3. [[Sy mønstrene med sting]] deler stregerne i korte sting. Slå det fra for hele streger, som er meget hurtigere at tegne.
4. Slå [[🔒 Lås kartet som grunnlag]] til, når kortet ligger, som du vil have det. Så kan stedet og størrelsen ikke ændres ved et uheld.

Du kan også lægge en hvilken som helst anden tegning i kortet: tryk [[+ Legg til lag oppå]], vælg algoritmen, og vælg området under [[I et område på kartet]] ved laget. Strømlinjer kan for eksempel ligge kun i havet. Sæt mønsteret i samme område til [[Ingen (åpent)]] først.

### Hent selv gadedata {#osm}

De færdige områder har gadedata i forvejen. For andre steder, når [[Hent kartdata]] ikke virker, kan du downloade en fil og bruge den. Se [Kort over et andet sted](#andresteder) først.

1. Gå til [openstreetmap.org](https://www.openstreetmap.org/), og find stedet.
2. Vælg eksport i menuen øverst, og vælg området manuelt, hvis det er nødvendigt.
3. Download filen `map.osm`. Er området for stort (over 50.000 punkter), så vælg et mindre, eller brug [overpass-turbo.eu](https://overpass-turbo.eu/).
4. Vælg det færdige område, der dækker stedet, i UrticaOpenPlot, så får du også højdedata.
5. Tryk på [[Last opp kartfil (QGIS, GPX, OSM)]], og vælg filen.

I overpass-turbo indsætter du denne forespørgsel, kører den og eksporterer resultatet som GeoJSON eller rå OSM-data. Fjern linjen med `building`, hvis området er større end nogle få kilometer.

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

### Tegn en tur {#gpx}

1. Eksportér turen som GPX fra din turapp, for eksempel Strava, Garmin Connect eller Komoot.
2. Vælg [[gen:gpxTrack]], og upload filen. Kortet flytter sig til turen.
3. Vælg [[Bakgrunn]]: højdekurver, gader eller kystlinje.
4. Slå [[Høydeprofil nederst]] til eller fra.

> Klip starten og slutningen af sporet væk, før du deler kortet, hvis turen begyndte hjemme.

### Brug et gammelt kort eller et luftfoto {#kartbilde}

Vælg [[gen:mapFromImage]], og upload billedet under [[Bilde]]. Hver farve bliver et lag. Smalle streger bliver én linje, og flader får omrids og fyld. Havner to ting i samme farve, så øg antallet af farver. Scan eller fotografér lige ovenfra uden genskin.

### Egne data og QGIS {#qgis}

Kort og egne data kan gå begge veje mellem QGIS og UrticaOpenPlot.

**Fra QGIS**

1. Højreklik på laget i QGIS, vælg eksport, og gem som GeoPackage. Flere lag kan ligge i samme fil. Gem også stilen i filen, så følger farverne med.
2. Vælg [[gen:qgisMap]], og tryk på [[Last opp kartfil (QGIS, GPX, OSM)]]. Hvert lag får sin egen pen.
3. Bruger du et andet kort, kan du trykke på [[Tegn hvert lag med egen penn]] ved filnavnet.

GeoJSON, Shapefile og GPX virker også. Vælg .shp, .dbf og .prj på én gang, eller læg dem i en zip-fil. Koordinaterne kan være i WGS 84, UTM, NTM, SWEREF 99 eller DKTM. En højdemodel gemmes som GeoTIFF og bruges af kortene med højdekurver. Skriv, hvem der har lavet dataene, i [[Kilde for kartdataene (skrives nederst på kartet)]].

**Til QGIS**

1. Lav et kort, og tryk på [[Åpne kartet i QGIS (zip)]]. Du finder det også under [[Mer ▾]].
2. Pak zip-filen ud, og åbn filen, der ender på .qgs, i QGIS 3.
3. Tegningen ligger det rigtige sted med ét lag per pen. Kortdataene og højdemodellen ligger i en gruppe, du kan slå til.

**Tilbage igen**

Upload zip-filen, eller de lag du har ændret sammen med kortrammen. Så havner alt samme sted på arket. Flytter eller drejer du kortrammen i QGIS, følger kortet efter.

> Filen til QGIS indeholder nøjagtige koordinater. Tænk over det, før du deler et kort over dit hjemsted.

Et færdigt kort fra QGIS kan også eksporteres som SVG og åbnes med [[gen:vectorImport]].

| Data | Kilde |
|---|---|
| Beskyttede områder i Norge | [Miljødirektoratet](https://kartkatalog.miljodirektoratet.no/MapService/Details/vern) |
| Artsfund i Norge | [Artskart, Artsdatabanken](https://artskart.artsdatabanken.no/) |
| Højdedata i Norge | [Høyde DTM1, Kartverket](https://data.norge.no/en/datasets/1a7327eb-1fa5-3432-8dea-fc198a5ede13/hoyde-dtm1) |
| Natur og miljø i Danmark | [Danmarks Miljøportal](https://miljoeportal.dk/en/danmarks-miljoeportal-s-systems/arealdata) |

Offentliggør ikke nøjagtige steder for sjældne arter. Tjek licensen for hvert datasæt, og skriv kilden på kortet. Kildeteksten for OpenStreetMap og højdedata indsættes automatisk og bør blive stående, når kortet deles eller sælges.

## Stjerner, lyd og morse {#stjerner}

### Stjernehimlen på en bestemt dag {#stjernekart}

Vælg [[gen:starMap]], og angiv sted, dato, klokkeslæt og tidszone. Kortet viser himlen, som du ser den, når du ligger på ryggen, med nord opad og øst til venstre. Sted og dato skrives under kortet. Alt beregnes uden net.

### Planetsløjfer for en periode {#planetlokker}

Vælg [[gen:planetLoops]] og en [[Planet]]. Jorden går selv rundt om solen, så set herfra går planeterne i sløjfer. Under [[Hvor lenge]] vælger du [[Til mønsteret går opp]], [[Fra en dato til i dag]] eller [[Mellom to datoer]], for eksempel fra du blev født. [[Løkkene på himmelen, én om gangen]] viser hver gang planeten vender på himlen, med dato. Alt beregnes uden net.

### Tegn en lyd {#lyd}

1. Vælg [[gen:audioWave]].
2. Upload en lydfil under [[Lyd]], eller tryk på [[● Ta opp]].
3. Vælg [[Uttrykk]], for eksempel lydbølge, spiral, spektrogram eller rytmeprikker.
4. Vælg, hvilken del af lyden der skal tegnes, med [[Start (sekunder)|short]] og [[Lengde (sekunder)|short]].

[[Del lyden i farger (1 = hele lyden i én)|short]] deler en lydbølge, en vinylbølge eller radiale søjler i for eksempel bas, mellemtone og diskant. Hver farve får sit eget lag og kan tegnes med sin egen pen. Vælg under [[Fargene ligger]], om farverne skal ligge oven på, mellem eller ved siden af hinanden.

Lyd kan også lave bølger i stregerne i andre algoritmer. Vælg typen lyd under [[Streker: forstyrrelser, hjørner og noder]].

### Skriv med morse {#morse}

Vælg [[gen:morseCode]], og skriv teksten. Den kan stå i rækker, ringe eller en spiral. Med [[🎤 Snakk inn]] kan du sige teksten i stedet, i browsere der understøtter det. Så sendes lyden til browserens leverandør for at blive tolket. På iPad og iPhone åbner knappen tastaturet: tryk på mikrofonen dér, og tal.

[[Avstand mellom prikker og streker (× prikk)]] giver koden mere eller mindre luft. Afstanden mellem bogstaver og ord følger med, så den stadig kan læses.

Med [[🎵 Last inn lydfil]] tegnes en lyd i stedet for en tekst, højst de første 2 minutter. Morsebip læses som bogstaver, og det, der blev læst, står under [[Lyd]]. Tale og musik kan ikke læses som ord. De bliver til en rytme, hvor korte lyde er prikker, og lange lyde er streger. Lyden bliver i browseren.

## Tekst, håndskrift og breve {#tekst}

Alt dette findes i [[gen:textFrame]].

### Skriv en tekst {#skriv}

Skriv i tekstfeltet, og vælg [[Skrift]]. De indbyggede skrifter har én streg pr. bogstav og er lavet til plotter. Læg teksten oven på et andet design med [[+ Legg til lag oppå]].

### Brug din egen skriftfil {#skriftfil}

1. Vælg skrift fra fil under [[Skrift]].
2. Upload en TTF-, OTF- eller WOFF-fil under [[Skrift og håndskrift]].
3. Vælg [[Fyll i bokstavene]], for eksempel parallelle linjer. Kanten rundt om bogstaverne kan slås fra.

Brug kun skrifter, du har lov til at bruge. Skrifter med SIL Open Font License, for eksempel fra Google Fonts, kan bruges frit i egne tegninger.

### Brug din egen håndskrift {#handskrift}

1. Tryk på [[✍ Tegn din egen håndskrift]].
2. Tegn hvert bogstav mellem hjælpelinjerne med finger, pen eller mus.
3. Vælg egen håndskrift under [[Skrift]].
4. Vil du have sammenhængende skrift, så slå det til. Det bliver pænest, når hvert bogstav begynder ved grundlinjen til venstre og slutter til højre.

Download håndskriften som fil, så du har den i behold og kan bruge den på en anden maskine.

### Breve, kort og kuverter {#brev}

Vælg en [[Mal]]. Udfyld afsender, modtager og hilsen, så placeres de rigtigt. Felterne `{dato}`, `{år}`, `{mottaker}` og `{avsender}` erstattes med indholdet. Kuverter findes som papirformat (C4, C5, C6 og DL) under [[Papir & layout]].

### Lav en ordsky eller et mønster af ord {#ordsky}

1. Vælg [[gen:wordPattern]], og skriv ordene i [[Ordene dine]] med komma imellem. Et tal efter et ord gør det større, for eksempel »hav 10«.
2. Vælg [[Mønster]]: ordsky, linjer, bølger, spiral, ringe eller langs kanten af en form.
3. Vælg, hvilken form ordene skal fylde, under [[Ordene fyller]]. Vil du bruge din egen form, så upload den under [[Form]].
4. Prøv [[Variant av mønsteret]], til ordene ligger, som du kan lide det.

Et helt digt kan også sættes ind. I ordskyen bliver de ord, der gentages, størst. I de andre mønstre står ordene i samme rækkefølge som i digtet, igen og igen, til fladen er fuld. Store, mellemstore og små ord ligger i hvert sit lag, så de kan få hver sin pen. Er teksten skrevet af en anden, skal du have lov til at bruge den.

### Gør et billede af tekst til linjer {#tekstfrabilde}

1. Vælg [[gen:textImage]], og upload et foto af en bogside, gammel skrift, et skærmbillede eller håndskrift. Du kan også trykke på et af testbillederne.
2. Er siden fotograferet på skrå, så tryk først på [[📐 Rett opp bildet …]] under billedet. Små skævheder rettes af sig selv.
3. Har siden flere spalter, så vælg den, du vil have, med [[Spalte (0 = hele siden)]].
4. Vælg [[Bokstavene tegnes som]]: omrids, fyld, flere strøg, én streg, bølger eller hvid skrift i et mønster.
5. Vælg [[Teksten står]]. Siden kan være, som den er, eller bøjes i en bue, og ordene kan lægges i nye linjer, ringe eller en spiral.

Er blækket svagt eller slidt, hjælper [[Hjelp til svake streker (%)]] og [[Lapp slitte bokstaver (%)]]. Gror løkkerne i e og a til, så flyt [[Grense mellom blekk og papir]] mod højre.

Bogstaverne er figurer. Programmet læser ikke, hvad der står, og billedet sendes ingen steder. En tekst eller en skrift, som andre har lavet, kan være beskyttet, selv om den er tegnet på ny. Underskrifter og håndskrift kan vise, hvem nogen er, så tænk over det, før du deler tegningen.

## Papir, pen og farver {#papir}

### Vælg papir {#papirvalg}

Under [[Papir & layout]] vælger du format, stående eller liggende, margener og papirtype. Du kan også skrive dit eget format i millimeter. Når [[Snu papiret etter tegningen]] er slået til, får brede tegninger liggende ark og høje tegninger stående. Vælger du selv retningen, bliver papiret liggende sådan. Papirfarven vises på skærmen, så du ser, hvordan penfarverne virker. Programmet starter altid med et hvidt ark.

### Vælg pen {#pennvalg}

Under [[Penner og lag]] ligger alt om pennene samlet. Vælg først, hvad der sidder i plotteren under [[Penntype]]. Valget sætter passende værdier og giver råd. Skriv så bredden i [[Pennetykkelse (mm)]], fra 0,001 til 100 mm med op til tre decimaler. Mål gerne på en teststreg.

Knappen [[⇢ Luft]] ved tegningen viser, hvor pennen flytter sig uden at tegne. Den er samme kontakt som [[Vis luftbevegelser (pen-up)]] i [[Penner og lag]], så det er nok at slå den til eller fra ét sted.

Ved du, hvor langt pennen rækker, skriver du det i [[Så langt rekker en ny penn (meter strek, 0 = ikke oppgitt)|short]]. Så ser du, hvor meget af hver pen tegningen bruger.

[[Profil for penn og papir]] husker papir og pen sammen. Vælg en færdig profil, eller gem din egen. Når tjekket er slået til, giver programmet besked, hvis stregerne ligger for tæt til pennen eller papiret.

Knappen [[Kontroll]] over tegningen siger, om noget bør rettes, før du plotter. Et rødt tegn betyder, at noget kan skade papiret eller plotteren. Alt andet er bare godt at vide, og tegningen kan plottes, som den er. Hvert punkt siger, hvad der sker på papiret, hvis du ikke gør noget, og har en knap, der retter det. [[Vis på tegningen]] viser hvor med røde ringe, og de samme knapper ligger under tegningen:

- **Korte streger:** [[Fjern de korte strekene]] fjerner det, der kun ville blive til prikker.
- **For tætte streger:** [[Fjern strekene som ligger for tett]] tynder ud i skyggerne. Du kan også vælge en tyndere pen eller et større ark.
- **For meget blæk:** [[Fjern strekene som blir for mye]] skåner papiret, hvor mange streger krydser hinanden.
- **Pennen går frem og tilbage på stedet:** [[Rett ut stedene]].

Efter hver rettelse ser du billeder af før og efter og vælger [[Behold]] eller [[Angre]]. Rettelsen kan også tages tilbage senere i samme boks. Ingen streger fjernes, før du trykker, og et nyt motiv starter uden rettelser. Under [[Kontroll før nedlasting]] indstiller du grænserne for tid og penneløft og kan lade programmet spørge, før en fil downloades.

### Brug flere farver {#farger}

1. Øg [[Antall lag]] under [[Penner og lag]].
2. Vælg en farve til hvert lag, eller vælg et færdigt pennesæt.
3. Har pennene forskellig bredde, skriver du bredden ved siden af farven. Et tomt felt betyder samme bredde som i [[Pennetykkelse (mm)]].
4. Vælg [[Lagfordeling (hvilken penn tegner hva)]], hvis farverne skal fordeles på en anden måde, for eksempel hver anden linje eller i zoner.
5. Slå [[Registreringsmerker (på hvert lag)]] til under [[Ramme & merker]], hvis pennene skal ramme nøjagtigt.

Tryk på et lag i oversigten på arket for at skjule det på skærmen. Filen får altid alle lagene med.

[[Fargehjelp]] foreslår farver, der passer sammen, henter farver fra et billede og gør opmærksom på farver, der bliver svære at se på papiret. Lyse farver bør plottes før mørke.

### Vælg en farve i farvecirklen {#fargesirkel}

Tryk på et farvefelt for at åbne farvecirklen:

- Træk i cirklen for at vælge farve, og brug [[Lysstyrke]] til at gøre den lysere eller mørkere.
- Har du en farvekode, så skriv den i feltet [[Fargekode (hex)]].
- Tryk på [[Kopier farge]], åbn et andet farvefelt, og tryk på [[Lim inn farge]] for at bruke den samme farve der.
- [[Ferdig]] beholder farven, og [[Avbryt]] går tilbage til den, du havde.

[[Hele designet i én farge]] giver alle lagene samme farve. Lagene er stadig med hver for sig i SVG-filen.

### Harmoniske proportioner {#proporsjoner}

Under [[Harmoniske proporsjoner]] kan du placere og forme tegningen efter det gyldne snit, tredjedelsreglen og flere andre regler. Hjælpelinjerne vises kun på skærmen. Her finder du også [[Symmetri]], som spejler eller gentager tegningen rundt om midten.

## Form, streger og fyld {#form}

### Tegn mønsteret inde i en form {#formvalg}

1. Åbn [[Form (avgrens mønsteret)]], og vælg en form, for eksempel hjerte, blad eller et ord.
2. Vælg, om mønsteret skal tegnes inde i formen, udenfor eller begge steder.
3. Vælg [[Ved formens kant]]: Linjerne kan klippes eller vende og følge kanten.
4. Justér størrelse, rotation og placering.

Du kan bruge din egen form fra en SVG-fil eller et billede. En sort form på hvid baggrund virker bedst. [[Mange former på arket]] giver et gitter eller en spredning af former.

Formen bliver stående, når du vælger en anden tegning. Derfor står den øverst ved tegningen, for eksempel som «Form: Cirkel ✕». Tryk på den for at fjerne formen.

### Få det til at se håndtegnet ud {#handtegnet}

[[Håndtegnet uttrykk]] er et eget modul i panelet. Det virker på alt, der tegnes, uanset algoritme: mønster, fyld, skygge, tekst og ramme.

1. Åbn [[Velg hånd]], og vælg under [[Tegnet med]].
2. Juster [[Hvor håndtegnet (%)]]. [[Variant av hånden]] giver de samme streger på en lidt anden måde, og [[🎲 Overrask meg]] blander to hænder.
3. Under [[🛠 Alle innstillinger]] kan alt justeres hver for sig.

| Hånd | Sådan bliver stregerne |
|---|---|
| [[Rolig hånd]] | Lever lidt, og hjørnerne mødes næsten |
| [[Rask skisse]] | Går forbi hjørnerne, og mange tegnes to gange |
| [[Leken og løs]] | Svinger, har luft hvor pennen løftes, og får en krølle hist og her |
| [[Arkitektskisse]] | Lige, krydser i hjørnerne og har tynde hjælpestreger i et eget lag |
| [[Rask gest]] | Runde hjørner, færre detaljer og en krog, hvor pennen løftes |
| [[Barnetegning]] | Store sving og former, der ikke helt går op |
| [[Skjelvende hånd]] | Tæt, fin rysten og korte strøg |
| [[Fjærpenn og blekk]] | Bredest midt i strøget |

De andre dele af modulet er [[Hånden: strekens liv]], [[Hånden: hjørner og ender]], [[Hånden: luft og gjentakelser]] og [[Hånden: krøller og påfunn]]. [[Hva som tegnes for hånd]] kan være alt, kun stregerne eller kun fyld og skygge. Med [[Hvor det er løsest]] kan tegningen gå fra præcis til løs hen over arket.

Ligger flere tegninger oven på hinanden, kan hver af dem få sin egen hånd. Vælg den i listen over lagene.

Løs og åben skygge vælger du for sig. [[Løse, åpne strøk]], [[Sikksakk uten å løfte pennen]] og [[Lekne løkker og krøller]] findes både under [[Skyggelegging]] i naturmønstrene og under [[Fyllmønster]] i [[Fyll og skravering]].

> Hurtig skitse og fjerpen bruger mere blæk og længere tid, fordi mange streger tegnes to gange. Brug [[Rolig hånd]] eller [[Av]], når linjerne skal skæres eller passe præcist sammen.

### Ændr stregerne {#streker}

[[Streker: forstyrrelser, hjørner og noder]] virker på alle algoritmerne.

| Du vil | Brug |
|---|---|
| Få et håndtegnet præg | [[Håndtegnet uttrykk]] |
| Bøje hele tegningen | Bølger, hvirvel, linse eller ringe i vand |
| Runde skarpe hjørner af | [[Avrunding av hjørner]] |
| Få en tykkere linje, end pennen giver | [[Tykkere strek]] |
| Tegne hver linje dobbelt | [[Doble og flere streker]] |
| Sætte prikker eller ringe i hjørnerne | [[Noder i streken]] |

Op til tre forstyrrelser kan lægges oven på hinanden. De kan begrænses til en del af arket.

### Fyld flader med mønster {#fyll}

1. Åbn [[Fyll og skravering]], og vælg design og fyld eller kun fyld under [[Vis]].
2. Vælg [[Hva fylles]]: rummene mellem stregerne, lukkede former, formen eller hele området.
3. Vælg [[Fyllmønster]], [[Avstand (mm)]] og [[Vinkel (°)]].
4. Under [[Tetthet]] kan fyldet blive tættere nogle steder end andre.

Fyldet får sit eget lag. Går det langsomt, så øg [[Minste form som fylles (mm²)]].

[[Håndtegnet (ekte pennestrøk)]] er standardfyldet. Strøgene er tegnet af efter gamle tegnebøger, og lige under fyldet vælger du mellem tolv slags [[Strøkene]]. Under [[Endre strøkene]] bestemmer du længde, tryk og hvor ujævn hånden er, og [[Variant av strøkene]] tegner det samme fyld med andre strøg. Vil du have lige linjer, så vælg [[Parallelle linjer]]. Opsætninger og links, du har i forvejen, beholder deres fyld.

I [[gen:celticKnot]] kan du vælge [[Inni båndet]], [[Rommene mellom båndene]] eller begge. De vigtigste valg står også i panelet for knuden. Det er det samme fyld begge steder, så en ændring det ene sted vises det andet.

Mønstre med eget fyld virker på samme måde, for eksempel [[gen:truchet]], [[gen:mondrian]], [[gen:schotter]], [[gen:voronoi]] og [[gen:lowPoly]]. Slå fyldet til i panelet for mønsteret, og tryk på [[Flere valg for fyllet]] for at give det luft mod kanten, varierende tæthed eller kun fylde nogle af felterne. Så står [[Hva fylles]] på [[Mønsterets egne felt (fliser, ruter, celler …)]].

Er der flere lag, kan hvert lag få sit eget fyld. Tryk på laget i tegningen, eller vælg det under [[Fyllet gjelder]] øverst i [[Fyll og skravering]]. Tryk på [[▨ Endre fyllet]], så gælder valgene kun det lag. Lag med eget fyld er mærket med ✎. [[↺ Bruk samme fyll som alle lag]] henter det fælles fyld tilbage. I [[gen:celticKnot]] kan båndet og rummene mellem båndene have hver sit fyld.

> Afstanden mellem fyldstregerne bør ikke være mindre end pennens bredde. Ellers kan papiret blive vådt og slidt.

### Læg avanceret skygge på tegningen {#skygge}

[[Avansert skyggelegging]] giver skygge til alle tegninger, også dem, der ikke selv har [[Lys og skygge]].

Vil du slippe for selv at vælge, trykker du på [[✨ Foreslå skygge til designet]]. Programmet måler fladerne i tegningen og viser seks varianter, hvor afstand og strøg passer til dem, med omtrentlig tegnetid. Tryk på den, du kan lide.

1. Åbn [[Avansert skyggelegging]], og vælg [[Finn det ut av tegningen]] under [[Legg skygge på]].
2. Vælg et [[Ferdig uttrykk]], for eksempel [[Myk blyant]] eller [[Radering med krysskravering]].
3. Tryk på [[☀ Lys]] på tegningen, og træk solen derhen, hvor lyset skal komme fra.
4. Juster resten: [[Mellomtoner (%)]], [[Gjenskinn i skyggen (%)]], [[Antall toner (0 = myk overgang)]] og [[Form på flatene]].

| Du vil | Vælg |
|---|---|
| Give hele tegningen form som en pude eller en figur | [[Hele tegneområdet]] eller [[Formen fra Form-seksjonen]] |
| Skygge efter et foto | [[Lys og mørke i et bilde]] |
| Bruge tre penne til skyggen | [[Tre lag: lys, mellom og mørk tone]] |

Naturmønstre som brosten, skaller og skeletter har deres egen skygge. Så er det den samme skygge begge steder: Ændrer du den ene, følger den anden med.

I [[gen:meshModel]] er skyggen tegnet med ægte pennestrøg, sporet fra to tegnebøger fra 1900 og 1903. Under [[Strøkene]] vælger du mellem tretten måder at tegne på, blandt andet [[Lange, rolige strøk]], [[Grove, løse strøk]], [[Kryssede strøk]], [[Flekker i flere retninger]] og [[Prikker]]. [[For hånd, uten å løfte pennen så ofte]] går hurtigst på plotteren, og prikker tager længst tid. Med [[Variant av strøkene]] får du samme skygge med andre strøg. Under [[Kombiner med et slag til]] kan to slags strøg tegnes sammen: en i det lyse og en i det mørke, oven på hinanden, eller på hver anden flade. Længde, ujævnhed, tryk, tæthed og vinkel indstilles for hver slags. Vil du have, at kanterne også skal se håndtegnede ud, vælger du en hånd i [[Håndtegnet uttrykk]].

Du kan også tegne din egen 3D-model. Vælg [[Opplastet STL eller OBJ]] under [[Modell]], og tryk på [[⬆ Last opp din egen 3D-fil]] lige nedenunder.

Vil du have, at skyggen ser graveret eller håndtegnet ud, vælger du stregtypen under [[Skyggelegging]]. Felterne under [[Strøkene]] skifter efter, hvad du vælger:

| Du vil have | Vælg | Juster |
|---|---|---|
| Kobberstik | [[Gravering med svulmende streker]] | [[Bredeste strek (mm)]] |
| Pengeseddel | [[Bølgelinjer, som på pengesedler]] | [[Høyde på bølgene (mm)]] |
| Træsnit | [[Tresnitt med kileformede streker]] | [[Spisse ender (%)]] |
| Tegning med pen | [[Buede strøk rundt formen]] | [[Bue på strøkene (%)]] |
| Skitse med hurtige strøg | [[Felt av strøk i ulike retninger]] | [[Spredning i retningen (°)]] |

[[Skjelving i strekene (%)]] gør skyggen mere ujævn, uanset stregtype. Tæt skygge tager lang tid at plotte. Øg [[Tetteste avstand i skyggen (mm)]], når det haster.

### Fjern og ændr det, du ser {#endrealt}

Tryk på noget i tegningen for at vælge det. Rækken under tegningen viser, hvad der er valgt:

- [[Laget]] er alt, der tegnes med samme pen. Skift farve med farvefeltet, tryk [[▨ Endre fyllet]] eller [[⚙ Innstillinger]], eller tryk [[🗑 Ta bort]].
- [[Feltet]] er kun fladen, du trykkede i. Der kan fyldet fjernes eller få et andet mønster, en anden afstand eller en anden vinkel.
- [[Streken]] er kun stregen, du trykkede på.

[[☰ Alt på tegningen]] viser alt på én liste, også det, der er svært at ramme: ramme, signatur, mærker, tekst på kort, papirfarve og hjælpelinjer. Hver ting har [[✎ Endre]] og [[🗑 Ta bort]]. Det, du har fjernet, står nederst med [[↺ Hent tilbake]]. [[↶ Angre]] virker også.

Enkelte felter kan ikke vælges, når tegningen gentages på arket som kopier eller fliser. Et låst kort skal låses op, før dele af det kan fjernes.

## Ramme, mærker, signatur og kopier {#ramme}

- **Ramme:** Slå [[Vis ramme]] til under [[Ramme & merker]], og vælg [[Rammestil]]. Rammen kan ligge rundt om motivet eller langs arkets kant.
- **Mærker:** Samme sektion har beskæringsmærker, foldemærker, huller til ringbind, skærelinje og en QR-kode med indstillingerne. Prøv at scanne QR-koden, før du plotter meget.
- **Signatur:** Slå [[Skriv signatur i margen]] til under [[Signatur]]. `{år}`, `{dato}` og `{seed}` udfyldes. Du kan også uploade din egen underskrift som SVG.
- **Flere kopier:** [[Flere kopier på arket]] fordeler tegningen i rækker og kolonner, for eksempel til kort. Hver kopi kan være ens eller en ny variant. Skæremærkerne ligger på et separat lag.
- **Serie på ét ark:** [[Serie: hver kopi viser]] i [[Flere kopier på arket]] laver et felt til hvert trin: mere og mere fantasi, nye arter, nye varianter eller nye detaljeniveauer. Navnet på trinnet står under hver tegning, i et eget lag.
- **Lidt efter lidt:** kopierne i [[Flere kopier på arket]] kan blive gradvist mindre og drejes lidt mere for hver gang. Vælg [[Størrelse på den siste kopien (%)]] og [[Den siste kopien er dreid (°)]]. Under [[Oppstilling]] findes også [[Spiral inn mot midten]] og [[Inni hverandre]], hvor hver kopi ligger i en åbning i den forrige.
- **Prøveark med indstillinger:** vælg [[En innstilling som endres gradvis]] i [[Serie: hver kopi viser]]. Arket viser så det samme design med forskellige værdier, og værdien står under hver tegning. Vælg også [[Enda en innstilling som endres]] for at se alle blandingerne af to.
- **Harmoniser tegningen:** [[Harmonisering]] i [[Harmoniske proporsjoner]] giver blødere kurver, jævnere tyngde og tydelige hovedlinjer. Slå [[Vis den rå tegningen bak (bare på skjermen)]] til for at sammenligne. Med [[Rå tegning, uendret]] er alt som før.
- **Fliser:** [[Lag en flis]] i [[Flere kopier på arket]] gør mønstret til en flise, der kan gentages, uden at samlingen ses. Vælg antal i [[Fliser i bredden]]: én for at bruge flisen i et andet program, flere for at se dem sammen.
- **Tykke og tynde streger:** [[Tykkelsen langs streken]] i [[Streker: forstyrrelser, hjørner og noder]] kan give tykke hovedlinjer og tynde småstreger, eller en streg, der varierer, som om den er tegnet i hånden. Sæt [[Strektykkelse (mm, 0 = pennens egen)]] først.
- **Udstilling:** [[Utstilling og vegg]] under [[Papir & layout]] giver passepartout, optisk midte og flere paneler på samme ark.

## Pensel og maling {#maling}

1. Vælg pensel, penselpen eller dyppepen som [[Penntype]] under [[Penner og lag]].
2. Slå [[Dypp pennen i kar med maling eller blekk]] til.
3. Vælg, hvor ofte plotteren skal dyppe. 40 til 80 mm streg passer til dyppepen, og 100 til 250 mm til pensel med akvarel.
4. Vælg, hvor karrene står. De skal stå inden for det, plotteren kan nå, men uden for tegningen. [[⇲ Gjør plass til karene i margen]] øger margenen præcis nok.
5. Slå [[Tegn plasseringen av karene på eget lag]] til, og plot det lag først med blyant. Sæt karrene på mærkerne.
6. Prøv på et testark, før du bruger godt papir.

Lyse farver males først. Du kan bede om en pause før hvert lag, så malingen kan tørre. Pausen og hastigheden skrives som koder i lagnavnet, se [Koder i lagnavnene](#koder).

**[[gen:paintFromImage]]** deler et billede i nogle få malingsfarver, én pr. lag, med strøg, der følger formen. **[[gen:paintByNumber]]** tegner omrids og tal, som du selv maler, eller lader plotteren male fladerne. Begge giver en farvenøgle med blandingsråd.

Du kan vælge farvenøgle i [[gen:paintByNumber]] ud fra små billeder af tegningen: harmoniske farver som [[Nabofarger]] og [[Motfarger]], [[Jordfarger]] eller [[Mine farger]], hvor du selv vælger. Tryk på en farve i listen for kun at skifte det tal. Under [[Malingene mine]] sætter du kryds ved de malinger, du har, så bruger blandingsrådene kun dem. [[Hvorfor passer fargene sammen?]] viser nøglen i farvecirklen.

## Gør plottet klar, og simulér det {#klargjor}

### Gør plottet kortere {#optimaliser}

Under [[Plotter-optimalisering]] er det vigtigste slået til fra start: Dobbelte linjer fjernes, linjer, der mødes, samles, og rækkefølgen bliver kortest mulig. Lad det være slået til. Tager plottet stadig lang tid, så prøv dette:

- Vælg færre linjer eller større afstand i algoritmen.
- Lad [[Linjer som henger sammen]] stå på [[Lange linjer med færrest løft]], så pennen løftes sjældnere. Se [Lange linjer og flere gange](#langelinjer).
- Vælg den grundige udgave af [[Sortering]].
- Del et langt plot i flere filer med [[Del opp lange plott: høyst minutter per fil (0 = av)|short]].

[[Plottehastighet (mm/s)]] påvirker kun den beregnede tid, ikke plotterens hastighed. Sæt den til det, du bruger, så passer tiden bedre.

### Lange linjer og flere gange {#langelinjer}

Stregerne i designet bliver, som de er, men de, der rører hinanden, tegnes som lange linjer. For at undgå løft kan pennen gå over stregerne flere gange. Så tegnes alle streger i designet lige mange gange, så ingen bliver mørkere end de andre.

Vælg antallet i [[Hvor mange ganger hver strek tegnes]] under [[Penner og lag]]:

| Valg | Sådan bliver det |
|---|---|
| [[Automatisk]] | To gange, når det ikke tager længere tid, ellers én gang |
| [[Én gang]] | Lyseste streg og mindst blæk |
| [[To ganger]] | Ingen løft inde i det, der hænger sammen, og mørkere streg |
| [[Fire ganger]] | Som to gange, og endnu mørkere. Et sted at begynde med [[Evighetsblyant (metallspiss)]] |

Med tre eller fem gange må pennen løftes, hvor stregerne ender, lige så ofte som med én gang. Under [[Plotter-optimalisering]] står der, hvor mange gange stregerne tegnes nu, og hvor mange løft det bliver.

> Flere gange giver mere blæk. Vælg [[Én gang]], når papiret er tyndt, eller tegningen er meget tæt.

### Tegn alt som én lang linje {#enlinje}

Når designet er færdigt, kan alt, der hænger sammen eller rører hinanden, tegnes som én lang linje:

1. Tryk på [[〰 Én linje]] ved tegningen. Lag med samme farve samles, så linjen kan gå på tværs af dem.
2. Tryk på [[◑ Én farge]], hvis designet har flere farver, og alt skal tegnes med én pen. Tryk igen for at få farverne tilbage.
3. Tallet ved knapperne viser penneløft nu og før. Dele, der ikke rører noget, får hver sin linje.

Nogle steder må pennen gå tilbage over en streg, den har tegnet. Under [[Plotter-optimalisering]] står der, hvor meget der tegnes to gange. Der bestemmer du også, hvad der sker med [[Lag med samme farge]].

### Færre penneløft: luk små mellemrum {#glipper}

Når en streg stopper lige før en streg, den skulle have mødt, må pennen løftes uden grund. Det tager tid og slider på plotteren. [[Lukk små glipper (mm, av ← → store glipper)]] fører stregen helt frem. Tallet er det største mellemrum, der lukkes.

Indstillingen findes i alle værktøjer under [[🛠 Alle innstillinger]]. Den er slået til fra start, hvor mellemrummene er fejl, for eksempel i [[gen:fantasyMap]] og [[gen:scales]]. I fliser, stiplede linjer og sashiko er den slået fra, for der hører mellemrummene til mønstret.

Sporede tegninger som [[gen:birds]] bruger [[Sammenheng (som originalen ← → mest sammenhengende)]] i stedet. Træk den til 20 eller lavere for at få stregerne, som de står på originalen.

### Se plottet, før du starter {#simuler}

{{shot:sim}}

Tryk på [[▶ Simuler]]. Prikken viser pennen: rød, når den tegner, og hvid, når den er løftet. Det, pennen lige har tegnet, lyser orange. Resten er tonet ned, og knudepunkterne er skjult, indtil du trykker på [[⏹ Ferdig]]. Linjen under tegningen har [[⏸ Pause]], [[⏮ Til start]], hastighed og en skyder til at spole frem og tilbage. Under [[Simulering av plottet]] vælger du hastighed, lag og visning:

- **Luftbevægelser** viser, hvor pennen flytter sig uden at tegne.
- **Blæk på papir** viser omtrent, hvordan pennen kommer til at se ud.
- **Rækkefølgen i farver** går fra blå først til rød sidst.
- **Tæthed** viser, hvor pennen går over samme sted flere gange. Meget rødt betyder, at papiret kan blive vådt eller slidt. Øg afstanden mellem stregerne.

## Download {#lastned}

| Tast | Knap | Brug den til |
|---|---|---|
| 1 | [[Eksporter SVG]] | Plotning fra Inkscape. Rigtige mål i millimeter og ét lag pr. pen. |
| 2 | [[PDF med innstillinger]] | Arkiv. Forsiden har navnet UrticaOpenPlot, logoet og «PDF» på et orange felt, så filen er let at finde blandt de små billeder i mappen. Tegningen er på side 2, og derefter kommer alle indstillingerne og en indstillingskode. |
| 3 | [[PNG]] | At vise frem eller dele. |

[[Mer ▾]] har flere formater: PDF med kun tegningen, én SVG pr. lag, G-code, HPGL, DXF og flere filer samlet i en zip. Indstillingerne til dem ligger under [[Eksport til andre formater]].

På iPad og iPhone finder du filerne i appen Arkiver. Har du installeret programmet, åbnes delingsarket, hvor du kan arkivere filen. Firefox åbner PDF'er i en ny fane, efter at de er gemt. Det kan ændres i indstillingerne i Firefox, under programmer og PDF.

### Giv designet et navn {#navn}

Skriv et navn i feltet [[Designnavn]] under algoritmevalget. Tegner du en keltisk fletning og kalder den «Fugl i skov», hedder filerne `Fugl-i-skov_keltiske-knuder-og-fletvaerk_enkel-fletning_v01.svg`, `.pdf` og `.png`. Når du ændrer designet, får næste download `v02`. Under [[Versjoner]] kan du hente en tidligere version frem. Billedet gemmes ikke i versionen og skal indlæses igen.

Algoritmen er altid med i filnavnet, og arten eller typen, når den er valgt. Bliver navnet langt, forkortes alt andet først. Indsæt et filnavn i [[Søk etter algoritme]] for at finde algoritmen igen.

Uden designnavn bruges algoritme, type, format, seed, dato og tid. Du kan lave din egen skabelon under [[Filnavn]].

## Plot med iDraw og Inkscape {#plott}

Fremgangsmåden passer også til AxiDraw, NextDraw og andre plottere, der styres fra Inkscape.

### Før det første plot {#forste}

1. Installér Inkscape og den udvidelse, der følger med plotteren. Følg producentens vejledning.
2. Plot [[gen:penTest]] med den pen og det papir, du skal bruge. Se [Læs testarket](#testark).

### Plot en tegning {#plottsteg}

1. Vælg samme papirformat i UrticaOpenPlot som arket, du lægger i plotteren.
2. Download SVG, og åbn filen i Inkscape. Tjek, at dokumentet har den rigtige størrelse.
3. Tape arket fast i alle hjørner. På A3 bør du også tape langs kanterne.
4. Sæt pennen i hjemmepositionen, normalt øverst til venstre.
5. Indstil højden. Når pennen er oppe, skal den gå fri af arket, og når den er nede, skal den lige netop røre.
6. Åbn iDraw-udvidelsen. Har tegningen flere lag, så vælg fanen for lag, og skriv lagnummer 1.
7. Plot. Skift pen, skriv næste lagnummer, og plot igen uden at flytte arket.

### Hastighed og tryk {#fart}

Dette er startværdier. Prøv dem på testarket først.

| Pen | Tegnehastighed | Bemærk |
|---|---|---|
| Kuglepen | 25 til 40 % | For høj hastighed giver hakkede streger |
| Fineliner og gelpen | 30 til 50 % | 50 til 100 ms pause efter sænkning giver en jævnere start |
| Pensel og dyppepen | 10 til 20 % | Sænk langsomt, og vent 150 til 300 ms, så malingen slipper |

På A3 kan lange bevægelser give svaj. Sænk accelerationen, hvis linjerne ryster.

### Koder i lagnavnene {#koder}

Lagene hedder for eksempel `1 Lag 1`. Bruger du pause eller hastighed pr. lag, får navnet også koder: `!` betyder pause før laget, og `+S` efterfulgt af et tal betyder hastighed i procent. Koderne er lavet til AxiDraw-softwaren. Det er ikke bekræftet, at alle versioner af iDraw-udvidelsen forstår dem, så prøv med et lille ark med to lag først.

**Vælg din plotter:** Under [[Plotter]] kan du vælge iDraw, AxiDraw eller egne mål. Så siger [[Kontroll]] til, når tegningen er større, end pennen kan nå. Modellerne har lidt forskellige mål, så tjek dem mod din egen maskine.

### Læs testarket {#testark}

- **Vælg tests:** Under [[Tester på arket]] kan hver test slås til og fra. De tests, der er tilbage, rykker op, og arket er hurtigere at plotte.
- **Stregbredde:** Find det bredeste felt uden hvidt mellem stregerne. Tallet nedenunder er bredden på stregen. Vælg tallet under [[Les av strekbredden]], så bliver det pentykkelsen i alle designene. Har du flere penne, så vælg testen [[Strekbredde (hvor bred streken er)]] og antal penne. Så får hver pen sin egen række.
- **Linealerne:** Mål dem med en almindelig lineal. Er 100 mm ikke 100 mm, er tegningen skaleret i Inkscape, eller plotteren skal justeres. Testen [[Mål og rette vinkler]] viser også, om akserne står vinkelret på hinanden.
- **Skraveringen** viser, hvor tæt linjerne kan ligge, før papiret bliver mættet. Brug den afstand i dine design.
- **Cirklerne** skal være runde og lukke sig.
- **Slør:** Streger, der kommer fra hver sin side, skal mødes på midterlinjen.
- **Blækstart:** Viser, om pennen giver blæk med det samme på korte streger.
- **Indretning:** Krydsene fra hver pen skal ligge oven på hinanden.

## Gem og del {#lagre}

- **Gem på enheden:** Skriv et navn under [[Lagrede oppsett]], og tryk på [[Lagre]]. Vælg opsætningen, og tryk på [[Bruk]] for at hente den.
- **Flyt til en anden maskine:** Tryk på [[Eksporter som fil]], og importér filen på den anden maskine. En SVG fra UrticaOpenPlot kan også importeres.
- **Flyt alle opsætningerne:** Tryk på [[Eksporter alle]], og importér filen på den anden enhed eller i en ny installation. Opsætninger med samme navn som en, du har i forvejen, får et tal efter navnet.
- **Del med andre:** Tryk på [[🔗 Del]] øverst. [[Kopier lenken]] giver et link, der åbner programmet med de samme indstillinger. På mobil og tablet åbner [[Del lenken …]] enhedens egen delingsmenu. [[Last ned QR-kode]] giver det samme som billede.
- **Se, hvad der følger med:** Vinduet viser steder, datoer og tekst, som den, der får linket, kan se. Fjern krydset ved det, der ikke skal med. Det siger også til, når et billede eller noget andet, du har uploadet, ikke kommer med.
- **Brug en kode:** Indsæt indstillingskoden fra en PDF, og tryk på [[Bruk koden]].

Opsætningerne gemmes kun i den browser, du bruger. Gem vigtige opsætninger som fil. Billeder følger ikke med i links og koder.

## Andre maskiner {#maskiner}

Denne del er eksperimentel. Test altid i luften eller på et prøvestykke først. Vælg [[🛠 Alle innstillinger]], og åbn [[Eksperimentelt: andre makerspace-maskiner]].

| Maskine | Fil | Husk |
|---|---|---|
| Laserskærer | SVG eller DXF | Snit er røde, og riller er blå. Snitbredden indstilles i laserprogrammet. |
| Vinylskærer | SVG, HPGL eller DXF | Kun lukkede former tages med, så folien kan luges. |
| Klistermærker (print and cut) | Zip med tryk og skærelinje | Margen nok til hjørnemærkerne. |
| Silhouette Cameo | DXF eller SVG | Den gratis udgave af Silhouette Studio læser DXF. |
| CNC-fræser | G-code eller DXF | Hvert lag kan have sin egen dybde. |
| Broderimaskine | PES, JEF, DST eller EXP | Enkle stregtegninger bliver bedst. |
| Broderiprogram (Ink/Stitch) | SVG med enkle linjer eller fyldte flader | Programmet laver stingene. |

**Sting og trådender:** Under [[Sting]] vælges enkelt løbesting, bean stitch med 3, 5 eller 7 tråde i hvert sting eller satinsting med egen bredde og afstand. [[Feste av trådender]] bestemmer, hvordan tråden låses i starten og slutningen af hver linje: et helt sting frem og tilbage, små hæftesting, en lille stjerne eller uden hæftning. Satinsting passer bedst til enkle linjer med god plads omkring.

**Broderimaskine fra Janome eller Elna:** Vælg JEF som [[Filformat]] og en [[Broderiramme (mm)|short]], som maskinen har, for eksempel 126 × 110 eller 140 × 200 mm. Passer tegningen kun liggende, drejes den 90° i filen. Sy en prøve først. Har maskinen brug for et andet format, kan en PES-fil laves om med [Ink/Stitch](https://inkstitch.org/docs/import-export), en gratis udvidelse til Inkscape.

**SVG til et broderiprogram:** Vil du selv lave stingene i for eksempel [Ink/Stitch](https://inkstitch.org/docs/workflow/), så vælg en af SVG-udgaverne som [[Filformat]]. Enkle linjer passer til løbesting og redwork, og fyldte flader til fyldsting. Linjer, der ligger tæt langs hinanden, små stumper og små huller ryddes væk, og flader lægges ikke oven på hinanden. Tegningen på skærmen ændres ikke. Under knappen står der, hvad der blev fjernet, og om tråden stadig går mange gange samme sted.

Vil du den modsatte vej, åbner [[gen:vectorImport]] en fil fra en anden maskine eller et tegneprogram og tegner den med pen. Lav tekst om til kurver først. Styrer du plotteren uden Inkscape, findes G-code til GRBL, Marlin og Klipper under [[Eksport til andre formater]].

## Installér, og brug uden net {#installer}

Tryk på [[📲 Installer]] øverst. Der står fremgangsmåden for den browser, du bruger. Appen får sit eget ikon og virker uden net efter første start.

| Enhed | Sådan gør du |
|---|---|
| iPhone og iPad | Åbn adressen i Safari, tryk på Del-knappen, og føj den til hjemmeskærmen |
| Android | Tryk på installér-knappen i Chrome |
| Windows, macOS og Linux | Tryk på installér-knappen i Chrome eller Edge |
| Mac med Safari | Føj til Dock fra Arkiv-menuen (macOS 14 og nyere) |
| Firefox på Windows | Føj fanen til proceslinjen fra adressefeltet |
| Firefox på Mac og Linux | Brug zip-filen herunder |

**Uden installation:** Under [[Installer som app og bruk uten nett]] kan du downloade hele programmet som én fil og åbne den med et dobbeltklik. Zip-filen laver også et ikon på skrivebordet. Pak den ud, og læs `LES-MEG.txt`. Bruger du Linux, så gem filen i hjemmemappen.

**På macOS 15 og nyere** kan installationsfilen blive stoppet første gang. Luk beskeden, gå til Anonymitet & sikkerhed i Systemindstillinger, og vælg at åbne filen alligevel.

**Uden net** virker stedsøgning, hentning af kortdata og kortområder, du ikke har åbnet før, ikke. I offline-filen mangler også de færdige kortområder og demobilledet, når du er uden net. Alt andet virker.

**Nye udgaver** kommer af sig selv, når du er på nettet. Er du i gang med noget, spørger programmet først. Den udgave, du bruger, står nederst i panelet. Har du downloadet offline-filen, skal du downloade den igen.

## Privatliv og rettigheder {#personvern}

### Hvad der sendes ud {#data}

Programmet har ingen login og ingen sporing. Billeder, lyd, skrifter og indstillinger bliver i browseren. Der er to undtagelser:

- Stedsøgningen sender søgeordet til OpenStreetMap. Kortdata for andre steder hentes fra åbne kortfliser hos Amazon (AWS), som kan se, hvilket kortudsnit du henter.
- [[Hent målinger]] og [[Nyeste dag]] sender station og dato til EarthScopes åbne lager hos Amazon. [[Finn jordskjelv denne dagen]] sender datoen til USGS.
- [[🎤 Snakk inn]] kan sende lyden til Google, Microsoft eller Apple, afhængigt af browseren.

### Før du deler en fil {#delefil}

SVG-filen indeholder indstillingerne, også stednavne, datoer og tekst, du har skrevet. Slå [[Lagre innstillingene inne i SVG-filen (kan inneholde steder og tekst du har skrevet)|short]] fra under [[Filnavn]], før du deler filen offentligt. Links, QR-koder og PDF med indstillinger indeholder de samme oplysninger.

Vær forsigtig med kort, ture og stjernekort, der viser, hvor du bor, eller vigtige datoer. [[Glem alt som er lagret på denne enheten]] sletter alt, programmet husker.

### Billeder, du kan bruge {#rettigheter}

Brug egne billeder eller billeder, du har lov til at bruge. En plottertegning lavet ud fra et billede regnes som en bearbejdelse af billedet.

| Mærkning | Hvad det betyder |
|---|---|
| Fri (public domain) eller CC0 | Kan bruges frit, også i ting, du sælger |
| CC BY | Kan bruges og sælges, når du navngiver ophavspersonen |
| CC BY-SA | Som CC BY, men tegningen skal deles med samme licens |
| NC | Kan ikke bruges kommercielt |
| ND | Tegninger lavet ud fra billedet kan ikke deles |
| © eller ingen mærkning | Du skal have tilladelse |

Spørg personer på billedet, før du offentliggør eller sælger. Brug ikke logoer og varemærker på ting, du sælger. Dette er generelle råd, ikke juridisk rådgivning.

Gode steder at lede, hvor du skal tjekke licensen for hvert billede: [Wikimedia Commons](https://commons.wikimedia.org/), [SMK Open](https://open.smk.dk/), [Rijksmuseum](https://www.rijksmuseum.nl/), [The Met](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access), [Biodiversity Heritage Library](https://www.biodiversitylibrary.org/), [DigitaltMuseum](https://digitaltmuseum.no/) og [Openverse](https://openverse.org/).

De tegninger, du laver, er dine.

## Filer og grænser {#grenser}

De filer, du uploader, læses i browseren. De fleste har ingen fast grænse for størrelsen, men hukommelsen i enheden sætter en grænse. Mobil og tablet kan klare mindre end en computer. Genindlæser siden sig selv, når du åbner en stor fil, er hukommelsen sandsynligvis fuld. Brug så en mindre fil.

### Filer, du uploader {#filgrenser}

| Fil | Grænse | Tips |
|---|---|---|
| Billede | Ingen fast grænse. Billedet formindskes til 1600 pixels på den længste side. | Er motivet lille, så beskær billedet, før du uploader det. Så får motivet flere pixels. |
| 3D-model (STL eller OBJ) | Ingen fast grænse. Over 200.000 trekanter får du besked om, at det kan tage tid. | Gem som binær STL, og forenkl modellen. Se rådene nedenfor. |
| SVG, DXF, G-code, HPGL og broderifiler, også design i kalenderen | 30 MB | Slet lag, du ikke har brug for, og forenkl linjerne i Inkscape. |
| Skriftfil | 15 MB | Brug TTF, OTF eller WOFF. WOFF2 kan ikke læses. |
| Lyd | De første 2 minutter læses. Udsnittet kan starte i det første minut og vare 30 sekunder. Optagelse stopper efter 30 sekunder. | Klip først den del ud, du vil tegne. |
| Kortfil (QGIS, GPX, OSM, GeoTIFF) | Ingen fast grænse for filerne. Stedet skal ligge i Skandinavien, og kortet viser højst 30 km radius. BigTIFF kan ikke læses. | Vælg et lille område, og tag kun de data med, du har brug for. |

### Råd om 3D-modeller {#stlrad}

- **Binær STL:** En STL gemt som tekst er næsten fire gange så stor, og tegningen bliver den samme.
- **Færre trekanter:** Forenkl til under 200.000 trekanter i Blender eller i det program, du 3D-printer med. På A4 kan forskellen sjældent ses.
- **Mens du prøver:** Brug en forenklet model, indtil vinkel, lys og størrelse er på plads, og upload så den fine.

### Hvor lang tid store filer tager {#filtid}

Tiderne er målt med enkle testfiler i Chrome på en kraftig maskine. iPhone og iPad er ikke målt og bruger sandsynligvis længere tid.

| Fil | Indhold | Tid |
|---|---|---|
| STL, 10 MB | 200.000 trekanter | 1 sekund |
| STL, 100 MB | 2 millioner trekanter | 9 sekunder |
| STL, 200 MB | 4 millioner trekanter | 22 sekunder |
| SVG, 29 MB | 92.000 linjer | 10 sekunder |
| Foto | 108 megapixels | 2 sekunder |
| GPX, 48 MB | 500.000 punkter | 4 sekunder |
| GeoJSON, 30 MB | 100.000 gader | 5 sekunder |

### Andre grænser {#andregrenser}

| Hvad | Grænse | Tips |
|---|---|---|
| Eget papirformat | 30 til 1000 mm pr. side | Del større motiver på flere ark. |
| Lag i filen | 12 | Er der flere, havner resten i det sidste lag. |
| Antal punkter | 30.000 i [[gen:stippling]] og 60.000 i [[gen:tspArt]] | Brug få punkter, mens du prøver dig frem. |
| [[PNG]] | 12.000 pixels på den længste side. Større ark får lavere opløsning, end du valgte. | 300 dpi er nok til udskrift. Bliver billedet tomt på iPhone eller iPad, så vælg færre dpi. |
| [[Hent kartdata]] | Gader hentes for højst 15 km radius, og bygninger når radius er 4 km eller mindre. | Brug en mindre radius for at få alle gaderne med. |
| Egne navne på kortet | 200 navne på højst 80 tegn | Brug korte navne, så de får plads. |
| JEF-fil til broderi | 200 × 200 mm | Vælg PES eller DST til større rammer. |
| [[QR-kode (PNG)]] | Omkring 2300 tegn i linket | Brug [[Del lenke]] eller [[Eksporter som fil]]. |
| [[↶ Angre]] | 80 trin | Gem en opsætning, før du prøver noget helt nyt. Store billeder kan give færre trin. |
| [[Versjoner]] | 60 for hvert design. Derefter slettes den ældste. | Eksportér vigtige versioner som fil. |
| Lagerplads | Omkring 5 MB i alt til opsætninger, versioner, skrifter og håndskrift. Safari kan slette alt efter syv dage uden brug. | Bliver det fyldt, så slet gamle opsætninger og versioner, eller brug [[Eksporter som fil]]. |

## Fejlsøgning {#feil}

| Problem | Prøv dette |
|---|---|
| Arket er tomt | Læs beskeden på arket. Nogle algoritmer kræver et billede, en kortfil eller en lydfil. Tjek også, at lagene ikke er skjult. |
| Beregningen tager lang tid | Sænk indstillinger mærket ⚠, eller tryk på [[Avbryt]]. Brug få detaljer, mens du prøver dig frem. Store filer, se [Filer og grænser](#grenser). |
| Plottet tager for lang tid | Se [Gør plottet kortere](#optimaliser). |
| Tegningen er for mørk eller for tæt | Øg afstanden mellem linjerne, eller brug [[− Demp]] på området. |
| Lyse områder bliver tomme | Brug [[✚ Forsterk]], eller øg [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]]. |
| Baggrunden kommer med | Tryk på [[✂ Fjern bakgrunn]] under tegningen, slå [[Fjern bakgrunn (papirtone, skygger)]] til, eller brug [[Viskelær]]. |
| Stregerne deles i små bidder | Øg [[Hold svake streker sammen]] og [[Lukk glipper opp til (mm)|short]] i [[gen:centerline]]. |
| Mange små pletter | Øg [[Fjern flekker mindre enn (mm²)|short]]. |
| Seed ændrer ingenting | Algoritmen bruger ikke tilfældighed. Ændr indstillingerne i stedet. |
| Kortet mangler gader | Vælg et færdigt område, eller hent kortdata, se [Kort over et andet sted](#andresteder). |
| Tegningen har forkert størrelse i Inkscape | Tjek papirformatet i begge programmer, og at filen ikke er skaleret ved import. |
| Farverne rammer ikke hinanden | Slå registreringsmærker til, og flyt ikke arket mellem lagene. |
| Kuglepennen starter uden blæk | Brug [[Prøvestrek i margen før hvert lag]] eller [[Startsløyfe for kulepenn (mm, 0 = av)|short]]. |
| Skrivebordsikonet viser browserens logo | Følg rådene under [[Installer som app og bruk uten nett]]. |

Finder du en fejl, eller savner du noget? Brug [[Tilbakemelding]] i panelet, eller skriv til [urticaopenplot@gmail.com](mailto:urticaopenplot@gmail.com). Indstillingskoden lægges ved, så designet kan laves igen.

## Alle algoritmerne {#alle}

Programmet har {{count}} algoritmer i {{groups}} grupper. Billederne viser standardindstillingerne.

{{algorithms}}

## Nyttige værktøjer {#verktoy}

| Du skal lave | Gratis værktøj |
|---|---|
| Beskæring og kontrast i billeder | [GIMP](https://www.gimp.org/), [Photopea](https://www.photopea.com/) |
| Former og underskrift som SVG | [Inkscape](https://inkscape.org/) |
| Kortere lydklip | [Audacity](https://www.audacityteam.org/) |
| 3D-modeller (STL) | [Tinkercad](https://www.tinkercad.com/), [Printables](https://www.printables.com/) |
| Kort og egne kortdata | [QGIS](https://qgis.org/) |
| Bearbejdning af plotterfiler | [vpype](https://github.com/abey79/vpype) |
| Finde flere plotterværktøjer | [awesome-plotters](https://github.com/beardicus/awesome-plotters) |

## Kilder og licens {#kilder}

Algoritmerne er skrevet fra bunden, men bygger på idéer, forskning og kunst fra mange. Tak til alle herunder. Selve programmet har licensen GPL-3.0 (© 2026 Urtica design). Logoet for Urtica design og ikonet for UrticaOpenPlot er ikke en del af licensen.

### Data og kode fra andre {#datakilder}

{{datacredits}}

### Kilder til algoritmerne {#algokilder}

{{credits}}

### Læs mere {#litteratur}

{{literature}}
