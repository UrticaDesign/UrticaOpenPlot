# Brukerveiledning

UrticaOpenPlot lager tegninger som en penplotter kan tegne. Du velger en algoritme, justerer den til du liker resultatet, og laster ned en fil i riktig størrelse. Alt skjer i nettleseren din.

Er du ny, les kapittel 1 og lag den første tegningen. Resten av kapitlene kan leses når du trenger dem. Navn på knapper og innstillinger står med **uthevet skrift** og er de samme som i programmet.

## Lag din første tegning {#start}

1. Åpne [urticadesign.github.io/UrticaOpenPlot](https://urticadesign.github.io/UrticaOpenPlot/).
2. Velg språk i menyen 🌐 øverst.
3. Første gang spør programmet hva du vil tegne. Trykk på et område, for eksempel [[Geometriske mønstre]], og så på et bilde. Senere kommer du dit med den grønne knappen [[Velg hva du vil tegne]]. [[gen:mathCurves]] er en fin start.
4. Trykk [[🎲 Tilfeldig design]] noen ganger, til du ser noe du liker.
5. Dra i to eller tre glidebrytere under [[Juster tegningen]] og se hva som skjer på arket.
6. Trykk [[▶ Simuler]] under tegningen for å se hvordan plotteren vil tegne den.
7. Trykk [[Eksporter SVG]]. Filen legger seg blant nedlastingene dine.
8. Åpne filen i Inkscape og plott den. Fremgangsmåten står i [Plott med iDraw og Inkscape](#plott).

> A4-papir og kulepenn er et godt sted å starte.

### Slik er skjermen delt opp {#skjermen}

{{shot:overview}}

| Nr. | Del | Hva du gjør der |
|---|---|---|
| 1 | Start her | Trykk [[Velg hva du vil tegne]] for å velge hva som skal tegnes. 🔍 går rett til søket, og ☆ gjør algoritmen til favoritt. |
| 2 | Innstillinger | Alt som kan justeres. Trykk på en overskrift for å åpne en seksjon. |
| 3 | Arket | Viser tegningen slik den blir på papiret. Den stiplede linjen er margen. |
| 4 | Verktøy på arket | Zoom, simulering, sammenligning og viskelær. Knappene endrer seg etter hvilken algoritme du bruker. |
| 5 | Tall om plottet | Antall linjer og penneløft, meter strek og beregnet plottetid. |
| 6 | Nedlasting | SVG, PDF og PNG. [[Mer ▾]] viser alle formatene. |

Knip med to fingre eller bruk musehjulet for å zoome. Tastene + og − zoomer mot stedet der musepekeren er. Når utsnittet er slik du vil ha det, trykker du [[🔓 Lås zoom]]. Da endres ikke zoomen ved et uhell, men arket kan fortsatt flyttes. Trykk på knappen igjen for å låse opp. [[Hele arket]] viser hele papiret igjen. Dra i skillelinjen mellom panelet og arket for å endre bredden på panelet, og dobbeltklikk på den for å få vanlig bredde tilbake. På mobil står tegningen øverst, og knappen ⇕ endrer høyden på den. Alle innstillingene ligger under hverandre, som på PC. De fem fanene under tegningen er snarveier: [[Velg]], [[Juster]], [[Papir]], [[Form]] og [[Mer]] hopper til hver sin del, og fanen som er merket, viser hvor du er. Verktøyene på arket ligger bak [[🛠 Verktøy]], og [[Lag]] viser lagene når tegningen har flere. Alle filformatene ligger under [[⬇ Last ned]]. Tall om plottet, lagrede oppsett og hjelp står under [[Mer]]. Språket byttes med 🌐 under tegningen. På nettbrett står de samme fanene i panelet ved siden av tegningen.

Språket kan byttes når som helst med 🌐, også inne i vinduene og i menyen der du velger tegning. Tegningen, innstillingene og stedet du er på, blir stående. Det du har skrevet selv, oversettes ikke.

### Enkel eller alle innstillinger {#niva}

Øverst i panelet velger du [[🌱 Enkel]] eller [[🛠 Alle innstillinger]]. Enkel viser de viktigste innstillingene for hver algoritme, og [[Plassering på arket]] med rotasjon, størrelse og flytting. Tegningen er den samme, og ingenting går tapt når du bytter.

Algoritmene i «Natur» og «Kultur og håndverk» har også [[Kom i gang]] øverst: Trykk på et utgangspunkt, og alle feltene settes for deg. Endre så det du vil. [[🛠 Alle innstillinger]] har de samme feltene som [[🌱 Enkel]], og alle de andre. Liker du ikke resultatet, henter [[‹ Tilbake til det du hadde]] tegningen fra før. Knappen kommer også når du bruker et lagret oppsett.

Nederst i hver seksjon står det hvor mange innstillinger som er skjult. Trykk der for å vise dem, uten å bytte visning. Finner du ikke en innstilling fra veiledningen, trykk der, søk etter den eller bytt til [[🛠 Alle innstillinger]]. Terningen kan også stille skjulte innstillinger, men aldri dem du har låst eller endret selv.

Forklaringene er lukket fra start. Trykk på «?» ved navnet på en innstilling for å lese forklaringen, og trykk igjen for å lukke den. Knappen ❔ øverst åpner eller lukker alle på en gang. Leter du etter noe bestemt, skriv det i feltet [[Søk i innstillingene]]. Søket finner også innstillinger som er skjult.

Boksen [[Om algoritmen]] sier også hvordan algoritmen brukes, og hvilke innstillinger du bør prøve først. Boksen åpnes bare når du trykker på den, og lukkes igjen når du bytter algoritme. Den blå knappen «?» på tegningen forklarer knappene der.

## Velg og juster en algoritme {#algoritme}

### Finn riktig algoritme {#finn}

Trykk [[Velg hva du vil tegne]] og velg et område: [[Spiraler, kurver og 3D]], [[Geometriske mønstre]], [[Organiske mønstre]], [[Natur]], [[Kultur og håndverk]], [[Foto til tegning]], [[Kart og landskap]], [[Pensel og maling]] eller [[Tekst, kalender og lyd]]. Velg så en gruppe, så en tegning, og til slutt en variant, for eksempel arten i [[gen:skeletons]]. Tegninger uten varianter åpnes med en gang. [[Åpne uten å velge]] beholder innstillingene tegningen hadde. Der det er mye å velge mellom, er det flere nivåer på veien, for eksempel [[Natur]] › [[Planter]] › [[Trær]] › [[gen:treeCrown]] › [[Løvtrær]], og så arten. Raden øverst viser hvor du er, og [[Bytt]] tar deg tilbake til et nivå. [[‹ Tilbake]] går ett steg tilbake, både i oversikten og over tegningen. [[Vis alle i området]] viser alle gruppene samlet. Trykk på bildet av tegningen som er valgt, for å se andre i samme gruppe. Søket finner algoritmer etter navn eller etter det de gjør, grupper etter navn, og varianter og arter etter navn på ditt språk, på norsk eller på latin. Favorittene og de sist brukte ligger under områdene. Under [[Sist brukt]] tar ✕ bort én tegning og [[Fjern alle]] tømmer listen. [[Angre]] henter den tilbake. Knappen [[🏠 Hovedside]] øverst over tegningen tar deg alltid tilbake til oversikten. [Alle algoritmene](#alle) vises samlet, med eksempelbilder.

| Du vil ha | Prøv |
|---|---|
| En rolig, matematisk figur | [[gen:mathCurves]], [[gen:harmonograph]], [[gen:spirograph]] |
| Rosetter og bånd fra gamle tegnemaskiner | [[gen:hootNanny]], [[gen:roseEngine]], [[gen:geometricChuck]] |
| Ellipser, forstørrede kopier og bølger fra gamle instrumenter | [[gen:ellipsograph]], [[gen:pantograph]], [[gen:harmonicSynth]] |
| Lyd, vibrasjon og væsker som mønster | [[gen:eidophone]], [[gen:faraday]], [[gen:ferrofluid]] |
| Et mønster som fyller arket | [[gen:truchet]], [[gen:celticKnot]], [[gen:voronoi]] |
| Et motiv gjentatt som tapet, også ditt eget | [[gen:wallpaper]] |
| Punkter bundet sammen som stjernebilder | [[gen:starNet]] |
| Tykke bånd som går over og under hverandre | [[gen:noodles]] |
| Noe organisk | [[gen:flowField]], [[gen:differentialGrowth]], [[gen:phyllotaxis]] |
| Årringer i en trestamme eller en planke | [[gen:wood]] |
| Årringene i en stokk eller planke du har tatt bilde av | [[gen:wood]] |
| Et tre etter art, eller et tre fotografert mot himmelen | [[gen:treeCrown]] |
| Et edderkoppnett, med eller uten dugg | [[gen:spiderWeb]] |
| Et blad med alle nervene | [[gen:leafVeins]] |
| En brennesle fra et gammelt tresnitt | [[gen:nettles]] |
| En vill plante fra et gammelt tresnitt | [[gen:wildPlants]] |
| Et bregneblad | [[gen:ferns]] |
| Bark fra et tre | [[gen:bark]] |
| En sukkulent eller kaktus | [[gen:succulents]] |
| Undersiden av en sopp | [[gen:gills]] |
| Tørre planter, skjermer og frøkapsler | [[gen:seedHeads]] |
| Skiver av løk og rødkål | [[gen:bulbCut]] |
| Kongler med spiraler | [[gen:cones]] |
| Sprekker i leire, is og rim | [[gen:cracks]] |
| Brostein i buer og vifter | [[gen:cobbles]] |
| Stein: gneis, marmor og granitt | [[gen:stone]] |
| Ringer, bølger og speiling i vann | [[gen:water]] |
| Et jordskjelv, målt av en ekte seismograf | [[gen:seismograph]] |
| Ganger etter barkbiller | [[gen:beetleTracks]] |
| Lav på stein | [[gen:lichen]] |
| Skjell, snegler og nautil | [[gen:shells]] |
| Blekk på vann i ringer, som suminagashi | [[gen:suminagashi]] |
| Marmorert papir med kammede bølger, vifter og snirkler | [[gen:marbling]] |
| Malte årer på dører, kommoder og finér | [[gen:graining]] |
| Marmor malt på søyler, gulv, vegger og bordplater | [[gen:paintedMarble]] |
| Sprekker i glasuren på vaser og fat, og i voksen på batikk | [[gen:crazing]] |
| Klisterpapir med kam, fingre og stempler | [[gen:pastePaper]] |
| Shibori: stoff som brettes, bindes og farges | [[gen:shibori]] |
| Et mønster laget av et navn, til kort og gaver | [[gen:nameSashiko]] |
| Blekk-klatter, sprut, drypp og brettede klatter | [[gen:inkBlot]] |
| Fjær fra fugler og fjærkledde dinosaurer | [[gen:feathers]] |
| Skjeletter, hodeskaller og fossiler | [[gen:skeletons]] |
| Sjøpiggsvin (kråkeboller), sanddollar og sjøliljer | [[gen:seaUrchins]] |
| Sjøstjerner, krabber, sjøkreps, reke og alger etter gamle tegninger | [[gen:seaLife]] |
| Fugler sporet fra gamle tresnitt | [[gen:birds]] |
| Rev, grevling, ekorn og andre pattedyr sporet fra gamle tresnitt | [[gen:mammals]] |
| Humler, biller, tege, øyenstikker og edderkopper sporet fra gamle bøker | [[gen:insects]] |
| Gamle naturplansjer sporet fra originalen | [[gen:oldPlates]] |
| Vinger fra øyenstikkere og sommerfugler | [[gen:wings]] |
| Pels fra sebra, sjiraff, tiger og leopard | [[gen:coats]] |
| Skinn og skjell fra slanger, øgler og fisk | [[gen:scales]] |
| Skilpaddeskall | [[gen:turtleShell]] |
| Bikaker, vepsebol og humlebol | [[gen:combs]] |
| Koraller, fra hjernekorall til øyekorall | [[gen:corals]] |
| Vannmenn og andre maneter (gopler) | [[gen:jellyfish]] |
| Helleristninger: skip, dyr, hjul og fotsåler | [[gen:rockArt]] |
| Gamle mynter og gullbrakteater | [[gen:coins]] |
| Karveskurd, akantus og dyr i slyng | [[gen:woodCarving]] |
| Statuer: Degas’ lille danserinne, Rodins Tenkeren, neshornet foran Musée d’Orsay og flere, tegnet fra ekte skulpturer | [[gen:statues]] |
| Malerier og veggmalerier | [[gen:paintings]] |
| Porter i smijern, blyglass og blonder | [[gen:latticework]] |
| Et foto som tegning | [[gen:photoSketch]], [[gen:stippling]], [[gen:crossHatching]] |
| Et foto tegnet med rette linjer | [[gen:squiggleCam]] |
| Et kart over et sted du kjenner | [[gen:topoContours]], [[gen:streetMap]], [[gen:circleMap]] |
| Banen til en planet sett fra jorden | [[gen:planetLoops]] |
| Tekst, brev eller kort | [[gen:textFrame]] |
| Plakat med overskrift og egne design | [[gen:poster]] |
| En ordsky eller et mønster av ord | [[gen:wordPattern]] |
| Noe å male med pensel | [[gen:brushStrokes]], [[gen:paintFromImage]] |

### Juster med glidebryterne {#glidebrytere}

- Glidebryterne har det fine, detaljerte og de lave tallene til venstre, og det grove, enkle og de høye tallene til høyre. Der tallet er et antall, for eksempel linjer eller punkter, er det få til venstre og mange til høyre.
- [[Detaljnivå]] er trinnløst i alle verktøy som har det. Helt til venstre er alle detaljene med, og mot høyre blir de gradvis færre, til bare hovedformen står igjen. Navnet på nivået står under glidebryteren.
- Trykk på tallet for å skrive inn en verdi. Den kan også ligge utenfor området til glidebryteren.
- ⚠ under en innstilling betyr at verdien gjør beregningen tung.
- ☆ ved en innstilling samler den under [[★ Favoritter]].
- [[↶ Angre]] går ett steg tilbake, ↷ går fram igjen. Angre gjelder alt du gjør med tegningen, også bildet, rensing, viskelær, pensel, opplastede filer og skrift.
- [[⟲ Nullstill]] øverst setter alt tilbake til start med ett trykk: form, ramme, symmetri, effekter, lag og innstillingene for tegningen. Tegningen du har valgt, bildet, papiret, stedet på kartet og pennen beholdes. [[↶ Angre]] henter alt tilbake.
- [[⤢ Pass inn i margene]] under tegningen gjør hele designet så stort det kan være uten at noe kuttes ved margen. Er bildet forstørret eller flyttet, legges hele bildet på plass igjen. [[↶ Angre]] henter det gamle tilbake.

### Terningen og seed {#seed}

Mange algoritmer bruker tilfeldighet, og du kan styre den på to måter:

- **Terningen** ([[🎲 Tilfeldig design]]) gir et nytt design. Hvert verktøy har flere ferdig prøvde sammensetninger, og terningen velger en av dem og varierer tallene innenfor det som passer sammen. Blir tegningen nesten tom eller helt svart, kaster programmet på nytt av seg selv. Det du har låst med 🔒 eller endret selv, beholdes. [[Glem mine endringer]] slipper dem fri igjen, bortsett fra det som er låst.
- **Seed** er tallet som starter tilfeldigheten. Et nytt tall gir en ny variant i samme stil. Samme seed og samme innstillinger gir alltid nøyaktig samme tegning.

Noen algoritmer er ren matematikk eller følger et bilde. Der endrer seed ingenting, og programmet sier fra om det.

### Sammenlign to varianter {#sammenlign}

Trykk [[⇄ Sammenlign]] for å ta vare på tegningen som variant A. Endre noe, og trykk igjen for å se A og den nye ved siden av hverandre. Så velger du hvilken du vil bruke.

### Legg flere tegninger oppå hverandre {#lagstabel}

1. Lag den første tegningen.
2. Trykk [[+ Legg til lag oppå]] og velg en ny algoritme.
3. Trykk på et lag i listen for å redigere det. Avkrysningen slår laget av og på.
4. Under [[Plassering på arket]] kan hvert lag flyttes, roteres og gjøres mindre, så flere design kan stå side om side.

Ligger en tekst eller en annen tegning oppå et mønster, kan laget få luft rundt seg. Velg for eksempel [[Luft 1.5 mm]] ved laget i listen. Da klippes linjene i lagene under bort nær strekene, så teksten står rent.

Hvert lag får sitt eget lagnummer i filen og kan plottes med sin egen penn. Med **[[Behold forrige algoritme som lag når du bytter]]** krysset av, legges en ny algoritme oppå i stedet for å erstatte den gamle.

### Tips til noen algoritmer {#tips}

- **[[gen:celticKnot]]:** Velg en [[Stil]] først. Trykk [[✂ Endre knuten]] under tegningen, og trykk på et kryss for å gjøre det til en vending. Trykk en gang til for å angre.
- **[[gen:noodles]]:** Velg en [[Stil]], for eksempel [[Slanger]] eller [[Tau]]. [[Rutestørrelse (mm)]] bestemmer hvor store båndene blir, og [[Lengste bånd (ruter)]] hvor langt de kan vokse. Velg en form under [[Form]], så holder båndene seg inne i den. [[Antall linjer inni båndene]] fyller dem med linjer langs båndet, og [[Avstand fra kanten til det som er inni (mm)]] holder linjer, mønster og fyll unna kanten. [[Støy i kantene (%)]] gjør båndene ujevne. Resten av valgene ligger i grupper som åpnes med et trykk.
- **[[gen:maze]]:** Velg [[Sekskantede ruter]] eller [[Trekantede ruter]] under [[Form]] i panelet for labyrinten. Er en form som hjerte eller sirkel valgt for hele tegningen, bygges labyrinten inne i den. [[Tegn løsningen på eget lag]] viser veien i en egen farge.
- **[[gen:spaceFilling]]:** Start med få nivåer. Hvert nivå gjør linjen mye lengre.
- **[[gen:wood]]:** Velg [[Treslag]] og [[Detaljgrad]] først. Med [[Kreativt: fyll valgte deler med mønster]] kan du fylle for eksempel bare kjerneveden. Øk [[Minste avstand mellom linjene (mm)]] hvis blekket flyter sammen. Med [[Snitt]] velger du endeved eller planke. I en planke styrer [[Lengde på buene]] og [[Avstand fra margen]] katedralmønsteret, og årringene bøyer seg rundt kvistene. [[Stående årringer (skåret gjennom margen)]] gir rette linjer, og i eik og bøk vises speil. Under [[Tørkesprekker]] kan du la årringene brytes, og [[Etikett med latinsk navn og antall årringer]] skriver navnet nederst på arket.
- **[[gen:wood]] fra foto:** Velg [[Leses fra et foto]] under [[Årringene kommer fra]], og last opp et foto av endeved, tatt rett ovenfra i jevnt lys. Programmet finner margen, barken og årringene, og skriver hvor tydelige de er. Sitter margen feil, trykker du [[◎ Marg]] på tegningen og trykker midt i den. Med [[◌ Bark]] setter du punkter rett innenfor barken. Dra [[Foto / tegning]] for å se bildet mot tegningen. Velg [[Les årringene i]] blå kanal hvis de er svake. Er bildet av en planke, velger du det under [[Bildet viser]]. Da følges årringene langs fibrene, også rundt kvister. Med [[Jevne linjer langs fibrene]] blir også svake treslag pene. Under [[Tegningen viser]] velger du om bare fotoet skal tegnes, eller om veden skal fortsette i en fiktiv del. Den fiktive delen bruker årringbreddene fra fotoet og ligger i egne lag. Dra i [[Fra virkelighet til fantasi (%)]] for å gjøre den villere.
- **[[gen:treeCrown]]:** Velg [[Art]], så vokser det fram et tre med den kroneformen og de greinene arten har. [[Variant av trærne]] gir et nytt tre av samme art, og [[Fra virkelighet til fantasi (%)]] gir krøller, kanter eller en stamme som skrur seg. Med [[Legg til]] får treet blader, røtter eller ringer i eget lag. Velg [[Leses fra et foto]] under [[Treet kommer fra]] for å bruke ditt eget bilde av et tre mot lys himmel. [[Tegn treet som]] greinverk gir én strek per grein og kontur på stammen, og passer trær uten blader. Silhuett gir et lukket omriss med lysåpninger, og passer trær med blader og skjæremaskin. Fyll silhuetten med [[Fyll i treet]]. [[Detaljnivå]] går fra bare hovedformen til alle kvister. Under [[Tegningen viser]] kan kvistene vokse videre, eller treet kan få blader, røtter eller ringer i egne lag.
- **[[gen:spiderWeb]]:** Velg [[Art]], så tegnes nettet slik den edderkoppen bygger det. [[Duggdråper]] legger dugg på trådene i et eget lag, og [[Vind og slitasje]] lager hull. [[Fra virkelighet til fantasi (%)]] gjør nettet om til buer, blomst, stjerne eller virvel. Med [[Nettet kommer fra]] et foto leses eiker, fangtråd og dråper fra ditt eget bilde. Ta det rett forfra mot mørk bakgrunn. Kuppelnettet er sporet strek for strek etter en gammel edderkoppbok.
- **[[gen:leafVeins]]:** De første fjorten valgene i [[Art]] er ekte blader fra trær, sporet fra avtrykk i Alois Pokornys bok fra 1864: omriss og nerver er bladets egne. Med [[Nerver (alle ← → bare de bredeste)]] kommer nervene gradvis til, fra de bredeste til det fineste nettet. Bladene kan gjøres mindre, dreies og speilvendes, men ikke formes om. De andre bladene er regnet ut og har alle valgene under. [[Detaljnivå]] bestemmer om bare hovednerven tegnes, eller også sidenervene, tverrnervene og det fine nettet. Flere blader kan ligge i rader, spredt, i en krans eller på en kvist. Med [[Bladet kommer fra]] et foto leses nervene i ditt eget blad. Hold bladet mot lyset når du tar bildet. [[Ulikhet mellom de to halvdelene (% av det vanlige for arten)]] styrer hvor symmetrisk bladet er: 0 gir to like halvdeler. [[Lokale skjevheter (% av det vanlige for arten)]] gir små feil her og der, og [[Bølger i bladet (%)]] løfter kanten. [[Naturlige ulikheter (%)]] gjør hvert blad til sitt eget individ, og [[Gnag og hull (%)]] gir slitte blader. Med [[Fra virkelighet til fantasi (%)]] velger du også [[Fantasien går mot]]: ruller, pigger, krusninger eller dype fliker. Ginkgo, hestekastanje, monstera og hvit nøkkerose er også med: nervene i ginkgo deler seg i to, og monstera får spalter og hull.
- **[[gen:nettles]]:** Hver tegning er sporet strek for strek fra et gammelt tresnitt eller trestikk, og ingenting er regnet ut. Velg [[Brennesle]]: stornesle eller smånesle som hel plante med rot (Leonhart Fuchs, 1542), skudd med blomster, hannblomst, hunnblomst, blomsterklase, frukt eller brennhår sett i mikroskop. [[Detaljnivå]] tar bort små, løse grupper av streker, og nivå 3 trenger en tynn penn. Med [[Størrelse (% av arket)]] og [[Drei tegningen (°)]] plasserer du tegningen. Under [[Hull mellom streker]] velger du om små brudd fra trykket skal stå som de er, lukkes der skannet viser blekk, eller om linjene skal gjøres sammenhengende. Forbindelsene ligger i et eget lag. Lenke til hver original står under «Om algoritmen».
- **[[gen:wildPlants]]:** Vanlige ville planter, sporet strek for strek på samme måte som brenneslene. Velg [[Plante]] blant 50 tegninger: svartsøtvier, hestehov, filtkongslys, mørkkongslys, svarthyll, løvetann, groblad, smalkjempe, tusenfryd, røsslyng, markjordbær, kornvalmue og kornblom som hel plante (Leonhart Fuchs, 1542), eller skudd av svartsøtvier og slyngsøtvier med blomster og bær (W. H. Fitch, 1880), eller molte, skrubbær, tyttebær, skogstorkenebb, firblad, blokkebær, geitrams, maiblom, myrkongle, tveskjeggveronika, sverdlilje, hvitveis, steinnype og hanekam som kobberstikk fra Flora Danica (1761–1771). Kobberstikkene har svært mange fine streker og trenger en tynn penn. Papirflekker utenfor planten er tatt bort. Med [[Streker]] kan «Bare omriss» velges for dem: da tegnes bare kanten av formen, med få linjer. De nyeste er omtolket fra malte plansjer i C. A. M. Lindmans «Billeder af Nordens Flora» (1901 og 1917): prestekrage, blåbær, soleihov, hvitveis, landøyda, gullris, krossved, marianøkleblom, engsoleie, blåveis, ballblom, akeleie, gjøksyre, tiriltunge, rødkløver, bringebær, teiebær, kattehale, liljekonvall, rome og marisko. Under fargen ligger trykte svarte linjer. De er fulgt og bundet sammen, så pennen løftes sjelden. Den mørkeste skyggen er ikke med. I velgeren er de delt etter voksested. [[Detaljnivå]], [[Størrelse (% av arket)]], [[Drei tegningen (°)]] og [[Hull mellom streker]] virker som i [[gen:nettles]]. Svarthyllen og røsslyngen har svært mange streker og tar lengst tid å tegne. Lenke til hver original står under «Om algoritmen».
- **[[gen:ferns]]:** Bregner delt i finner og småfinner, i tolv arter. Seks arter er sporet strek for strek etter Newmans tresnitt fra 1854: ormetelg (Dryopteris filix-mas), einstape (Pteridium aquilinum) med jordstengel og unge skudd, skogburkne (Athyrium filix-femina), sisselrot (Polypodium vulgare), bjønnkam (Struthiopteris spicant) og svartburkne (Asplenium trichomanes). Fire er omtolket fra malte plansjer hos Lindman (1917): hengeving (Phegopteris connectilis), hjortetunge (Asplenium scolopendrium), kongsbregne (Osmunda regalis) og murburkne (Asplenium ruta-muraria). De bygde utgavene av disse er tatt ut av listen. [[Hvor utrullet bregna er (%)]] ruller spissen sammen som hos en ung bregne, og [[Vis undersiden med sporehoper]] tegner sporene i eget lag.
- **[[gen:bark]]:** Velg tre under [[Slags tre]]. Eik og ask får ribber på langs, furu og gran får plater og skjell, platan får flak, og bjørk, kirsebær og bøk får merker på tvers. [[Hvor mye barken har sprukket eller skallet av (%)]] gjør treet eldre.
- **[[gen:succulents]]:** Rosetter og kuleformede kaktuser ses rett ovenfra. [[Se planten på skrå (0° = rett ovenfra)]] legger dem på skrå. [[Tett i et bed, i ulike størrelser]] fyller hele arket. [[Blomster (%)]] legger blomster i eget lag.
- **[[gen:gills]]:** Undersiden av åtte slags sopp, med skiver, ribber, porer eller pigger. Flyter blekket sammen ved stilken, økes [[Minste avstand mellom skivene ved stilken (mm)]]. Tegningen kan ikke brukes til å avgjøre om en sopp er spiselig.
- **[[gen:seedHeads]]:** Velg [[Art]] og [[Antall planter]], og la [[Vind]] bøye dem. Stenglene er enkle streker, mens frø og kapsler er lukkede former som kan fylles. [[Når noe går foran noe annet]] bestemmer om det som er bak, skjules eller vises. [[Dråper]] legger dugg eller rim på endene. Egne foto virker best mot lys himmel eller snø. Kornbunten er sporet strek for strek etter en gammel ornamentbok.
- **[[gen:bulbCut]]:** Velg [[Snitt]]: rødkål, løk eller purre, delt på langs eller på tvers. [[Folder (%)]] styrer hvor mye bladene krøller seg, og [[Vekstpunkter i løken]] gir flere skudd med ringer rundt hvert. Flyter blekket sammen, øker du [[Minste avstand mellom linjene (mm)]]. Med [[Snittet kommer fra]] et foto leses lagene i ditt eget snitt. Tørk av fukten og ta bildet rett ovenfra.
- **[[gen:cones]]:** Velg [[Art]], og dra i [[Hvor åpen kongla er (%)]]. Med 90° i [[Se kongla fra (0° = siden, 90° = stilken)]] ser du skjellene som en rosett. [[Naturlige ulikheter (%)]] gjør skjellene forskjellige, og under «Form på kongla» kan kongla bøyes, åpne seg skjevt og miste skjell. [[Fantasien går mot]] gir ruller, kronblader, pigger eller en vridd kongle. [[Tegn spiralene]] viser spiralene som krysser hverandre, for eksempel 8 den ene veien og 13 den andre. [[Fyll i skjellene]] kan fylle annenhver spiral. Egne foto virker best med én kongle mot rolig bakgrunn.
- **[[gen:cracks]]:** Under [[Slags]] velger du tørr leire, is eller rim på vindu. [[Ganger leira har vært våt og tørr]] endrer kryssene: første gang rette vinkler, etter flere runder sekskanter. Settes [[Bredde på sprekkene (mm)]] til 0, tegnes hver sprekk som én strek. Med [[Sprekkene kommer fra]] et foto kan du velge om sprekkene tegnes som streker eller flakene som lukkede former.
- **[[gen:cobbles]]:** Velg [[Leggemønster]] og [[Bredde på steinene (mm)]]. [[Slitte hjørner (%)]] gjør steinene gamle, og [[Gress i fugene (%)]] lager små tuster i et eget lag. Dra i [[Fra virkelighet til fantasi (%)]] for å la steinene løse seg opp mot toppen. Egne foto tas rett ovenfra i lavt lys fra siden.
- **[[gen:stone]]:** Under [[Slags stein]] velger du gneis, kvartsårer, svaberg, marmor, granitt eller rullestein. I gneis styrer [[Folder (%)]] hvor mye lagene bøyer seg, og [[Antall øyne av feltspat]] legger inn store krystaller. Med [[Fyll]] får de mørke lagene tone. I egne foto av båndet stein leses grensene mellom lyst og mørkt; for marmor velger du årer under [[Tegn det som er lest, som]]. Under [[Steinen sees]] kan steinen vises i mikroskop, som et tynnslip. Velg [[Bergart i tynnslipet]], bland mineralene selv eller tegn prøver av hvert mineral med navn. [[Drei bordet i mikroskopet (°)]] gjør noen korn mørke og andre lyse, og hver farge ligger i sitt eget lag. I egne mikroskopfoto leses kornene etter fargen.
- **[[gen:water]]:** Under [[Vannet viser]] velger du ringer etter dråper, krusninger, speiling eller lysmønster på bunnen. Der ringer møtes, legges bølgene sammen. I speilingen gjør [[Uro i vannet (%)]] stammene mer oppløst. Med [[Fyll]] skraveres bølgetoppene. Egne foto virker best når vannet har tydelige lyse og mørke felt.
- **[[gen:seismograph]]:** Velg et kjent jordskjelv under [[Jordskjelv]], så virker det også uten nett. For en egen dato velger du [[Seismograf]], [[Dato (UTC)]], [[Klokkeslett (UTC)]] og [[Lengde]] og trykker [[Hent målinger]]. [[Nyeste dag]] henter det siste hele døgnet stasjonen har levert, vanligvis noen få dager gammelt, og [[Finn jordskjelv denne dagen]] viser hva som skjedde. Målingene går tilbake til 1988. Under [[Tegnes som]] velger du papirtrommel, rygglinjer, spiral, tre retninger eller veien bakken gikk. Kilden skrives på arket av seg selv og bør stå på når tegningen deles eller selges.
- **[[gen:beetleTracks]]:** Velg [[Slags barkbille]]. Hver art har sitt eget mønster: stjerne, spaserstokk, måke eller vifte. [[Lengde på larvegangene (%)]] og [[Antall larver (%)]] gjør mønsteret tettere. Med nivå 4 tegnes også fibrene i veden, i et eget lag. Egne foto tas rett mot barken i lavt lys fra siden.
- **[[gen:lichen]]:** Under [[Slags lav]] velger du kartlav, ringlav eller bladlav. [[Hvor mye av steinen som er dekket (%)]] bestemmer om flekkene vokser sammen til et kart. [[Bredde på den svarte kanten (mm)]] gjør grensene tykkere. Lukkede flekker kan fylles med [[Fyll]].
- **[[gen:shells]]:** Muslinger og snegler fra kobberstikkene i Thomas Pennants naturbok fra 1777, sporet strek for strek fra skannet av originalen. Velg [[Slags skjell]], for eksempel stort kamskjell, kongsnegl eller vinbergsnegl. Trykk [[🖼 Vis bildet]] over arket for å se originalen bak tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mot originalen helt til venstre. Strekene i stikket ligger svært tett. Med en vanlig penn, eller når skjellet er lite, trekkes [[Luft mellom strekene (mm, alle strekene ← → færre)]] mot høyre: da er en strek bare med der den har plass. [[Ulike skjell og snegler på samme ark]] gir en samling, og [[Plassering]] legger dem på rekke eller strødd utover som på en strand. Nautilen finnes ikke i boken og regnes ut. Egne foto virker best med ett skjell mot rolig bakgrunn. Kilde og lenker til sidene i boken står under [[Om algoritmen]].
- **[[gen:suminagashi]]:** Velg hvor mange [[Steder det dryppes blekk]] og [[Blekkringer på hvert sted]]. [[Pust over vannet (%)]] bøyer ringene, og [[Drag gjennom ringene]] trekker dem ut som med et hårstrå eller en vifte. Ringene krysser aldri hverandre. Velg foto under [[Ringene viser]], så blir det flere streker der bildet er mørkt.
- **[[gen:marbling]]:** Velg et navngitt mønster under [[Mønster]], for eksempel nonpareil, påfugl eller snirkler. [[Størrelse på dråpene (mm)]] og [[Avstand mellom tennene i kammen (mm)]] gir grove eller fine mønstre, og [[Hvor langt kammen drar fargen (%)]] gjør buene dypere. Hver farge får sitt eget lag. Under [[Mønsteret kommer fra]] kan mønsteret leses fra et foto av marmorert papir, eller et eget foto tegnes med linjene. [[Antall linjer i hver dråpe]] gir flere linjer og mørkere farge. Under [[Linjene i dråpene]] kan linjene få luft mot kanten, ulikt antall og støy.
- **[[gen:graining]]:** Velg [[Treslag eller pynt]] og hva [[Ådringen ligger på]], for eksempel en dør, en kommode eller speilstilt finér. [[Avstand mellom årene (mm)]] gir grov eller fin ådring, og [[Slitt kam (%)]] gir små opphold i strekene. Under [[Ådringen kommer fra]] kan årene leses fra et foto av en ådret flate, eller et eget foto tegnes med årene.
- **[[gen:paintedMarble]]:** Velg [[Slags marmor]] og hva [[Marmoren er malt på]], for eksempel søyler, et rutete gulv eller en bordplate. [[Den andre marmoren]] brukes i sokler, rammer og annenhver flis. [[Slør i bunnen (%)]] gjør bunnen lysere eller mørkere. Under [[Marmoren kommer fra]] kan årene leses fra et foto av marmor, eller et eget foto tegnes i marmoren.
- **[[gen:crazing]]:** Under [[Slags]] velger du glasur med store og små sprekker, raku, snøflak eller batikk. Glasuren legges på et fat, en skål, en krukke, en vase eller hele arket med [[Glasuren ligger på]]. [[Avstand mellom sprekkene (mm)]] og [[Fine sprekker mellom de store (%)]] bestemmer hvor tett det blir. I batikk velger du [[Figurer på stoffet]], og [[Krøllet i én retning (%)]] legger sprekkene på langs av krøllene. Under [[Sprekkene kommer fra]] kan sprekkene leses fra et foto.
- **[[gen:pastePaper]]:** Velg [[Mønster]], for eksempel bølger, flettverk, vifter eller avtrekk. [[Tenner på kammen]] og [[Avstand mellom tennene (mm)]] bestemmer hvor bred kammen er, og få, brede tenner ligner fingre. [[Stempel]] setter figurer oppå, og de visker ut det som lå under. [[Penselstrøk i bunnen]] viser klisteret der kammen ikke har gått. Under [[Mønsteret kommer fra]] kan sporene leses fra et foto, eller et eget foto tegnes i mønsteret.
- **[[gen:shibori]]:** Velg [[Måte]]: brettet, surret rundt en stang, bundet eller sydd. [[Størrelse på mønsteret (mm)]] er bredden på brettene eller avstanden mellom ringene, og [[Hvor langt fargen trekker inn (%)]] bestemmer hvor mye som blir hvitt. Ved bretting kan stoffet klemmes med en kloss under [[Klemt med]], og [[Tegn brettene]] viser hvor det skal brettes. Under [[Mønsteret kommer fra]] kan mønsteret leses fra et foto av farget stoff, eller et eget foto styre hvor fargen kommer inn.
- **[[gen:wallpaper]]:** Velg [[Slik gjentas motivet]]: Det finnes nøyaktig sytten måter, og hver av dem har et navn som sier hva den ligner på. Velg [[Flagg (viser best hva som skjer)]] under [[Motiv]] for å se hvordan motivet flyttes og speiles, og bytt så til et annet motiv, [[Egne bokstaver]] eller [[Eget design fra en fil]]. Større motiver enn hundre prosent klippes i kanten av feltet sitt, så strekene møtes i speilene.
- **[[gen:starNet]]:** [[Naboer hvert punkt bindes til]] bestemmer om det blir et åpent stjernebilde eller et tett spinn. Velg hvor [[Punktene ligger]], og slå på [[Bind sammen alle gruppene]] hvis alt skal henge sammen.
- **[[gen:nameSashiko]]:** Skriv et [[Navn eller ord]]. Vokaler og konsonanter bestemmer om hver rad begynner med et sting eller et mellomrom, så navnet blir til et mønster. Navn med samme rytme får samme mønster. Velg [[Fem sting for hver bokstav (helt eget mønster)]] under [[Bokstavene leses som]] hvis navnet skal ha sitt eget. Med [[Eget ord på langs]] blir to navn til ett mønster.
- **[[gen:squiggleCam]]:** Under [[Linjene]] velger du [[Rette linjer der bildet er mørkt nok]] for et rent uttrykk som passer godt til kulepenn. [[Tegn der bildet er mørkere enn]] bestemmer hvor mye av bildet som kommer med, og [[Gråtoner]] hvor mange trinn det er fra lyst til mørkt.
- **[[gen:inkBlot]]:** Velg [[Slags klatt]], for eksempel dråpe, rennende blekk eller brettet papir. [[Fyll i klatten]] kan følge blekkets dybde, med flest streker der det er mørkt. [[Ringer rundt klatten]] og [[Mønster i bakgrunnen]] lager resten av bildet, også rundt en helt hvit klatt. Under [[Klatten kommer fra]] leses en egen form fra Krita, Procreate, papir eller foto, og [[Grense mellom blekk og papir]] bestemmer hvor mye som tas med. [[Bruk klatten som form for et annet mønster]] gjør klatten til ramme for hva som helst annet.
- **[[gen:feathers]]:** Velg [[Art]], fra nøtteskrike og kattugle til påfugl og Microraptor. [[Tegnemåte]] velger mellom en naturtro fjær, med fane i små knipper og myke dun, og en enkel med helt omriss. [[Plassering]] legger flere fjær på rekke, i vifte, i krans eller strødd utover. [[Slitasje og glipper i fanen (%)]] gjør fjæren mer brukt. Under [[Slags fantasi]] kan endene rulle seg til spiraler, eller fanen få påfugløyne.
- **[[gen:skeletons]]:** Velg [[Art]], og hele skjelettet eller en del under [[Vis]]. Alle artene er sporet strek for strek fra gamle plansjer: åtte dinosaurer, urfuglen Archaeopteryx, en fiskeøgle, klippedue, katt, brilleslange, hoggorm, flygeagame, frosk og tre fisker. [[Detaljnivå]] bestemmer om bare kantene er med, eller også skyggestrekene og de korteste strekene. [[Ytterkanten av skjelettet]] kan tegnes som en sammenhengende linje. Velg «Ulike arter på samme ark» for et ark med hodeskaller. Skyggen er strekene fra plansjen, men under [[Skyggen på knoklene]] kan den også følge lyset, som flyttes med «☀ Lys» på tegningen. Under [[🛠 Alle innstillinger]] kan skjelettet legges i en steinplate, som et funn. [[Avtrykk av fjærene]] viser Archaeopteryx som i det kjente fossilet fra Berlin, med spredte vinger og fjær langs halen. Tegninger som ble lagret med de eldre, oppbygde skjelettene, åpnes som før.
- **[[gen:seaUrchins]]:** Velg [[Art]]. Listen har sjøpiggsvin (kråkeboller), sjømus, sanddollar og fossile sjøliljer. Sjøstjernene og slangestjernene er flyttet til [[gen:seaLife]], der de er sporet fra ekte tegninger. [[Pigger på skallet]] viser dyret med pigger eller som et tomt skall. Fra start er skallet uten pigger. Med [[Skyggelegging]] kan du flytte lyset. Under [[🛠 Alle innstillinger]] kan du velge hvordan [[Skallet sees]], og legge fossiler i en steinplate. Med [[Slags fantasi]] får dyrene andre antall stråler, kvister eller spiraler.
- **[[gen:seaLife]]:** Hvert motiv er sporet strek for strek fra en gammel tegning i en bok. Pigghudene er fra Edward Forbes (1841). Algene og de andre dyrene er fra William Henry Harvey (1849). Krepsdyrene er fra K. Stephensen (1910). Ingenting er regnet ut. Velg [[Dyr eller alge]]: sjøstjerner, slangestjerner, medusahode, ung fjærstjerne, sjøpiggsvin, sjøagurk, sjøfjær, kalkrørsmark, seks alger og ni krepsdyr: taskekrabbe, svømmekrabbe, maskekrabbe, pyntekrabbe, stankelbeinkrabbe, eremittkreps, trollhummer, sjøkreps og dypvannsreke. Navnene er de som gjelder i dag, på alle språk. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mot originalen helt til venstre. Alle strekene trenger en tynn penn og god tid. Med [[Størrelse (% av arket)]] og [[Drei tegningen (°)]] plasserer du tegningen. Lenke til hver original står under [[Om algoritmen]].
- **[[gen:birds]]:** Fugler fra tresnittene i William Yarrells fuglebok fra 1800-tallet, sporet strek for strek fra skannet av originalen. Velg [[Art]], for eksempel toppand, hubro eller vipe. Slå av [[Omgivelsene i bildet]] for å tegne fuglen alene. Trykk [[🖼 Vis bildet]] over arket for å se originalen bak tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mot originalen helt til venstre. Tegningene er laget for en tynn penn, omtrent 0,3 mm på A4. Med en bredere penn trekkes [[Mørke partier (som originalen ← → lysere)]] mot høyre. Kilde og lenke til siden i boken står under [[Om algoritmen]].
- **[[gen:mammals]]:** Hele dyr fra tresnittene i Thomas Bells bok om pattedyr fra 1874 og i Brehms dyreverk (rein fra 1877 og elg fra 1891), sporet strek for strek fra skannet av originalen. Velg [[Art]]: rødrev, grevling, piggsvin, ekorn, sørhare, fjellhare, steinkobbe, oter, hjort, rådyr, rein eller elg. Fra start tegnes dyret alene på ren bunn. Slå på [[Omgivelsene i bildet]] for å få med planter, bakke og himmel, som gir mange flere penneløft. Trykk [[🖼 Vis bildet]] over arket for å se originalen bak tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mot originalen helt til venstre. Tegningene er laget for en tynn penn, omtrent 0,3 mm på A4. Med en bredere penn trekkes [[Mørke partier (som originalen ← → lysere)]] mot høyre. Kilde og lenke til siden i boken står under [[Om algoritmen]].
- **[[gen:insects]]:** Hele dyr fra bøker fra 1800-tallet: biller fra Spry og Shuckard, humler og øyenstikker fra Shuckard og Brehm, og edderkopper fra Brehm og Blackwall, sporet strek for strek fra skannet av originalen. Velg [[Art]]. Listen har humler, biller, ildtege, øyenstikker og edderkopper, og stor og liten husedderkopp er hver sin art. Noen av originalene er håndkolorerte. Der er bare det trykte med, ikke fargen. Trykk [[🖼 Vis bildet]] over arket for å se originalen bak tegningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mot originalen helt til venstre. Tegningene er laget for en tynn penn, omtrent 0,3 mm på A4. Med en bredere penn trekkes [[Mørke partier (som originalen ← → lysere)]] mot høyre. Kilde og lenke til siden i boken står under [[Om algoritmen]].
- **[[gen:oldPlates]]:** Tegninger fra gamle naturhistoriske plansjer som er fri for opphavsrett: fisk fra Bloch, tolv fisker fra Cornwall hos John Ray og et fugleskjelett fra Eyton. Strekene er sporet fra skannet av originalen, strek for strek, og ingenting er tegnet om. Velg [[Motiv fra plansjen]]. Motivet har dagens navn og dagens latinske navn. Navnet som står på plansjen, finnes i kildelisten. Trykk [[🖼 Vis bildet]] over arket for å se originalen bak tegningen. Tre glidebrytere bestemmer hvor nær originalen tegningen holder seg, og helt til venstre er alle tre tro mot den. [[Sammenheng (som originalen ← → mest sammenhengende)]] lukker små hull, fester løse ender og jevner strekene. [[Detaljer (alle strekene ← → bare de store linjene)]] tar bort de minste strekene først. [[Mørke partier (som originalen ← → lysere)]] tynner ut der strekene ligger tettest. [[Ferdig valg]] stiller alle tre på én gang. Forbindelsene over hull ligger i et eget lag, så de kan tegnes med egen penn eller tas bort. Vil du ha et friere preg, velger du en hånd under [[Håndtegnet uttrykk]]. Kilde og lenke til hele plansjen står under [[Om algoritmen]].
- **[[gen:wings]]:** Velg [[Art]] og om du vil [[Vis]] hele dyret eller bare én vinge. De store ribbene er faste for arten, mens de små cellene blir nye for hver [[Variant av vingene]], slik de er i naturen. [[Størrelse på cellene i vingenettet (%) (fin ← → grov)]] gjør nettet finere eller grovere. Med arten Dione tegnes vingeribbene strek for strek etter en tegning fra 1898.
- **[[gen:coats]]:** Velg [[Dyr]]. Mønsteret tegnes med små hår som følger pelsen, eller som omriss under [[Mønsteret tegnes med]]. [[Størrelse på mønsteret (mm)]] styrer flekkene og stripene, og [[Avstand mellom hårene (mm)]] hvor tett det blir. Mange hår tar lang tid å plotte.
- **[[gen:scales]]:** Velg [[Art]]. Slangene kan ligge kveilet eller bukte seg hele under [[Vis]], eller vises som skinn over arket. Fisk og øgler vises som skinn. Med [[Skyggelegging]] får skjellene dybde.
- **[[gen:turtleShell]]:** Velg [[Art]], eller en samling. Hver plate har ringer etter som den har vokst, og [[Avstand mellom vekstringene (mm)]] bestemmer hvor tett de ligger. Høyre og venstre side blir aldri helt like.
- **[[gen:combs]]:** Velg [[Slags bol]]. I bikaken ligger yngelen i midten, så pollen og så honning. [[Celler med innhold (%)]] på 0 gir en tom kake. Under [[🛠 Alle innstillinger]] styrer [[Andel store celler (%)]] hvor mange femkantede og sjukantede celler det blir.
- **[[gen:corals]]:** Velg [[Slags korall]], og [[Størrelse på daler, kopper og greiner (mm)]]. Hjernekorall, stjernekorall og soppkorall er runde, mens hjortehornkorall, sjøvifte og øyekorall vokser oppover. [[Hvor tett den vokser (%)]] gir flere greiner eller kopper.
- **[[gen:jellyfish]]:** Hver manet er sporet strek for strek fra en gammel pennetegning i «Nordisches Plankton» (1903 og 1906). Ingenting er regnet ut. Velg [[Manet]]: glassmanet (vannmann) fra siden eller nedenfra, rød brennmanet ovenfra, lungemanet, kronemanet eller et ungt sjøstikkelsbær (kulekammanet). [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] og [[Mørke partier (som originalen ← → lysere)]] er tro mot originalen helt til venstre. Mot høyre lukkes små hull fra trykket, og forbindelsene ligger i et eget lag. Med [[Størrelse (% av arket)]] og [[Drei maneten (°)]] plasserer du tegningen. Kilde og lenke til hver original står under [[Om algoritmen]].
- **[[gen:rockArt]]:** Velg [[Motiv]]: bronsealderens bønder, steinalderens jegere, én figur alene, eller feltet på Tegneby i Tanum, som er sporet kant for kant etter Oscar Montelius’ avtegning fra 1906 og står slik det står på berget. Under [[Slik er de laget]] velger du hugget, omriss, én strek per fure eller malt med rødt. [[Slitasje (%)]] lar vær og vind ta deler av figurene, og [[Slags fantasi]] gir spiraler, gjentatte omriss eller skip med bein. Med et foto velger du [[Fotoet viser]]: i skrått lys blir hver fure én strek, og malte figurer leses som flater. Helleristninger er fredet, så gå ikke på dem og bruk ikke kritt.
- **[[gen:coins]]:** Velg [[Type]], og skriv din egen [[Tekst rundt kanten]]. [[Bord rundt motivet]] gir perler, tvunnet snor eller stemplede trekanter. Under [[🛠 Alle innstillinger]] kan du slite myntene, dele dem i to eller fire og dreie dem. Har du et foto av en mynt, velger du under [[Formene tegnes som]] om du vil ha omriss eller én strek langs midten.
- **[[gen:woodCarving]]:** Velg [[Slags skjæring]]. Karveskurd kan ligge på en fjøl, et langt mangletre eller et rundt lokk, valgt under [[Form på treet]]. [[Størrelse på mønsteret (mm)]] bestemmer hvor mange rosetter eller spiraler det blir plass til. [[Slags fantasi]] speiler mønsteret som i et kaleidoskop, virvler det eller får treet til å bølge. To akantusranker er sporet strek for strek etter en gammel ornamentbok. To dyr i slyng er sporet etter Salins bok om germansk dyreornamentikk (1904).
- **[[gen:statues]]:** Velg [[Statue]]: hver av dem er tegnet fra et fritt foto av en ekte skulptur, og kildene står under «Om algoritmen». Velg så hvordan den [[Tegnes med]]: gravyr der strekene følger formen, bølger, vannrette skiver eller prikker. Lys og skygge er som i fotoet. [[Detaljnivå]] legger på flere strekretninger i skyggen og de fine trekkene. Under [[🛠 Alle innstillinger]] finner du [[Speilvend statuen]] og en nisje som bakgrunn. Et eget foto av en statue tegnes på samme måte. Under «Gå videre fra den sporede tegningen» velger du om [[Hull mellom streker]] skal lukkes, et [[Håndtegnet uttrykk]], et utsnitt med [[Utsnitt: forstørr (%)]] og om du vil [[Legg til eget lys]].
- **[[gen:paintings]]:** Velg [[Motiv]] og [[Slik er det malt]]. Hver farge får sitt eget lag, og [[Antall farger]] bestemmer hvor mange penner du trenger. Tegn den lyseste først. Velg konturer og lukkede felt til fargelegging, og legg en [[Border rundt bildet]]. [[Sprekker og avflassing (%)]] gjør veggmaleriet gammelt. Et maleri er vernet til 70 år etter at kunstneren døde, så bruk egne bilder eller malerier som er fri for vern.
- **[[gen:latticework]]:** Velg [[Type]] og [[Størrelse på feltene (mm)]]. Slå på [[Fyll]], så får hver glassfarge sitt eget lag, og [[Felt uten farge (%)]] lar noen ruter stå klare. [[Rammeverket tegnes som]] gir omriss, én strek eller mørkt bly. [[Slags fantasi]] får gitteret til å virvle, bølge eller få blader. Et foto av et vindu blir best innenfra i dagslys.
- **Latinske navn:** I naturverktøyene står det latinske navnet i parentes etter artsnavnet, for eksempel «Hengebjørk (Betula pendula)». Er valget en hel slekt eller en gruppe, står navnet på den. Noen valg er for vide til å ha ett navn, som tistel og hjernekorall.
- **Lys og skygge i naturmønstrene:** Trykk «☀ Lys» på tegningen, og dra sola dit lyset skal komme fra. Nær midten står lyset høyt, og langs sirkelen er det lavt. Skyggen får sitt eget lag. Den virker for skjell, fjær, skjeletter, sjøpiggsvin og sjøstjerner, kongler, vinterstander, løk og kål, brostein, rullestein, tørr leire, barkbillespor, lav, blader, trær, ringer og krusninger i vann, og for egne foto av de fleste av dem.
- **[[gen:moire]]:** Begynn med et av oppsettene under «Kom i gang»; alle 25 har et lite bilde i velgeren. Et moirémønster oppstår når to tette mønstre som er nesten like, ligger oppå hverandre. Velg [[Mønster]] for lag 1, og et annet i [[Mønster i lag 2]], for eksempel stråler over sirkler. [[Som lag 1]] gir samme mønster i begge. Jo mindre vinkelen er, jo større blir stripene, så endre [[Rotasjon per lag (°)]] litt om gangen. Gruppen [[Bare lag 2]] har innstillingene til det laget: avstand, vinkel, plassering og speiling. La det være omtrent like langt mellom linjene i alle lagene, og minst to til tre ganger pennbredden, så papiret synes mellom strekene. Mønstre med mange små figurer tar lang tid å plotte.
- **[[gen:harmonograph]]:** Velg [[Twin-elliptisk (en pendel under en pendel)]] under [[Pendler]] for å få løkker som en rosett. Små endringer i avstemmingen gir helt nye figurer. Under [[Flere bevegelser]] kan utslaget bølge, svingningen gå på skrå og frekvensen gli. Der kan også svingeplanet dreie, pendlene bytte på og arket gli under pennen. Bruk én om gangen først.
- **[[gen:hootNanny]]:** Hver maskin har de samme delene som den ekte. Bytt [[Tenner på hjul 1]] og [[Tenner på hjul 2]] for å få en ny figur. Noen tannhjul trenger mange runder før linjen lukker seg. Øk [[Flest runder]] hvis linjen stopper for tidlig.
- **[[gen:roseEngine]]:** Velg [[Kamhjul]] først, og dra så i [[Bølger på kamhjulet]]. [[Rosetten vris]] bestemmer om ringene danner rutemønster, virvel eller buer.
- **[[gen:tideMachine]]:** Velg [[Slags tidevann]] og [[Fra dato (år-måned-dag)]]. Med [[Et ekte sted i Norge]] velger du [[Sted]], fra Oslo til Svalbard. De andre valgene er eksempler. Bruk aldri tegningen til sjøs.
- **[[gen:eidophone]]:** Skriv inn [[Toner]] som A4 C5 E5, eller velg [[Leses fra lyden]] og last opp en lyd. Høye toner gir flere blader.
- **[[gen:sandTable]]:** Hele tegningen er én linje uten pennløft. Øk [[Avstand mellom sporene (mm)]] hvis midten blir for mørk.
- **[[gen:landscape]] og de andre fiktive verdenene:** Bytt seed til du liker stedet. Etterpå justerer du detaljene.
- **[[gen:physarum]] og [[gen:reactionDiffusion]]:** Regner lenge. Finn uttrykket med lite detalj, og øk detaljen til slutt.
- **[[gen:jigsaw]] og [[gen:calendar]]:** Kan legges som lag oppå et annet design.
- **[[gen:jigsaw]]:** Velg en form under [[Form]], så følger brikkene formen: kanten blir kanten av puslespillet, og flere former gir flere puslespill. Dreier, flytter eller skalerer du selve designet, klippes det firkantede puslespillet av formen i stedet. Bruk derfor innstillingene for formen til å dreie og flytte den.
- **[[gen:calendar]]:** Velg et [[Oppsett]], for eksempel [[Rund årskalender]] eller [[Ukeplan]], og en [[Kant rundt kalenderen]]. Et eget design legges inn i [[Design i kalenderen]] som SVG-fil eller som et lagret oppsett (JSON). Under [[Plass til et design]] velger du hvor det skal stå. Uten fil står feltet tomt, så du kan tegne i det for hånd. Bygger designet på et foto eller et kart, må det lastes inn som SVG.
- **[[gen:poster]]:** Velg et [[Oppsett]], og skriv [[Overskrift (flere linjer går fint)]] og teksten under. Trykk [[🖼 Lag plakat av tegningen]] for å sette tegningen du har på arket inn i plakaten; det virker også når den bygger på et foto eller et kart. I [[Design i plakaten]] legger du til flere, som SVG-filer fra andre prosjekter eller lagrede oppsett (JSON), opptil seks til sammen. Uten design får plakaten et ferdig motiv. Store ark velger du under [[Format]].

## Fra bilde til tegning {#bilde}

{{shot:image}}

1. Velg området [[Foto til tegning]] og en algoritme.
2. Trykk på feltet under [[Bilde]] og velg et bilde, eller dra bildet dit. Det siste bildet huskes på enheten din.
3. Trykk [[✨ Foreslå innstillinger ut fra bildet]]. Programmet leser bildet og setter passende startverdier. Under knappen står det hvorfor, og hvilke andre algoritmer som også passer. Er bildet en strektegning, blir bare strekene tegnet, uten skravering over dem. Er bildet et gammelt trykk med korn, jevnes kornet ut til toner først. Er motivet nesten like lyst som papiret, hentes ribber, folder og omriss fram med [[Lokal kontrast]]. Innstillinger du har låst, blir ikke endret.
4. Finjuster med glidebryterne.
5. Zoom inn og se på strekene, og sjekk plottetiden øverst.
6. Last ned SVG.

### Velg algoritme etter bildet {#bildevalg}

| Bildet ditt | Algoritmer som passer | Unngå |
|---|---|---|
| Strektegning, gravyr eller håndskrift | [[gen:centerline]] | Uskarpe foto og støy |
| Tekst: bokside, gotisk skrift, skjermbilde | [[gen:textImage]] | Bilder der motivet er mer enn tekst |
| Portrett eller motiv midt i bildet | [[gen:photoSketch]], [[gen:spiralPortrait]], [[gen:concentricRings]] | Små detaljer langt fra midten |
| Tydelig lys og skygge | [[gen:stippling]], [[gen:halftone]], [[gen:tspArt]] | Grå bakgrunn med mye struktur |
| Stort, tydelig motiv til et mønster | [[gen:photoTiles]] | Uro i hele bildet |
| Myke overganger | [[gen:crossHatching]], [[gen:flowHatching]], [[gen:imageFlow]] | Flate, grå bilder |
| Klare fargeflater eller logo | [[gen:vectorize]], [[gen:connectedSketch]] | Mange nesten like farger |
| Enkelt motiv med mørke omriss | [[gen:stringArt]], [[gen:greedyLines]] | Mange små detaljer |
| Ett tydelig motiv med klare farger | [[gen:crossStitch]] | Detaljrike foto |

Du kan også la programmet velge for deg: trykk «📷 Last opp et bilde» øverst i oversikten «Hva vil du tegne?». Da vises verktøyene som passer bildet best, med en kort grunn under hvert. Velg ett og se bildet tegnet. Bildet blir med når du går tilbake til oversikten og prøver et annet.

### Fargelegg et foto i flere lag {#fargelag}

Et foto kan bli en presis strektegning med løse farger under, ett lag per farge.

1. Velg [[gen:preciseLines]] og last inn bildet.
2. Velg [[Antall fargelag]] og trykk [[Bygg bildet i lag]]. Lagene du hadde fra før, erstattes. [[↶ Angre]] henter dem tilbake.
3. Trykk på et lag i listen for å endre innstillingene for det. Fargeruten ved siden av navnet bytter farge på laget, og ↺ henter tilbake fargen fra bildet.
4. Bruk ▲ og ▼ for å endre rekkefølgen. Laget nederst i listen tegnes sist og ligger øverst på papiret.

| Du vil ha | Endre dette |
|---|---|
| Flere eller færre detaljer i streken | [[Detaljer (mange ← → få)|short]] og [[Fineste detalj (fin ← → grov; mm)]] |
| Løsere eller strammere farge | [[Hvor løst det fargelegges (presist ← → løst)]] |
| Tettere farge | [[Avstand mellom strøkene (mm)]] |
| Farge som ligger litt ved siden av streken | [[Forskyv fargen sidelengs (mm)]] |

Best resultat gir et skarpt foto med jevn bakgrunn. Plott lyse farger først og streken til slutt.

Er bildet en tegning med streker på papir, blir det lest som en tegning: [[gen:preciseLines]] følger midten av hver strek, så det blir én linje per strek, og [[gen:colorLayer]] fyller bare strekene og de svarte partiene. Papiret inne i figuren står åpent. Under [[Hva linjene følger]] velger du selv mellom midten av strekene, omrisset av strekene og kantene i et foto.

### Tegn et foto med fire trykkfarger {#trykkfarger}

Fire penner kan blande alle fargene i bildet, slik en avis gjør: cyan, magenta, gul og sort.

1. Velg [[gen:crossHatching]], [[gen:squiggleCam]], [[gen:spiralPortrait]], [[gen:halftone]] eller [[gen:photoTiles]], og last inn bildet.
2. Velg [[CMYK: fire penner (cyan, magenta, gul, sort)]] under [[Farger]]. Har du bare to penner, velger du [[Sort + én farge]].
3. Juster [[Farger: styrke]] og [[Sort: styrke]] til bildet ser riktig ut.
4. Plott gul først, så cyan og magenta, og sort til slutt. Hver farge er et eget lag.

I [[gen:photoTiles]] velger du [[Stil]]: ruter som blir mindre der bildet har detaljer, eller fliser med linjer som henger sammen.

### Lag korssting i farger fra bildet {#korssting}

Bildet blir til kryss som i broderi, med ett lag per farge. Hver farge kan ha sin egen penn.

1. Velg [[gen:crossStitch]] og last inn bildet.
2. Velg [[Antall farger fra bildet (lag)]]. Fargene hentes fra bildet, og hver av dem kan byttes under pennefarger.
3. Dra i [[Forstør bildet (ganger)]] hvis motivet er lite. [[Flytt bildet]] lar deg dra det på plass på arket, og [[Vis hele bildet]] går tilbake.
4. Velg [[Størrelse på kryssene (mm)]] og [[Avstand mellom kryssene (mm)]]. Ved 0 møtes kryssene i samme punkt.

| Du vil ha | Endre dette |
|---|---|
| Flere detaljer | Mindre [[Størrelse på kryssene (mm)]] eller større [[Forstør bildet (ganger)]] |
| Mer luft og raskere plotting | [[Avstand mellom kryssene (mm)]] |
| Færre løse kryss | [[Fjern enslige sting (minste gruppe, antall sting)]] |
| Halve og doble kryss etter lyset | [[Kryssene i hver farge]] |
| Én penn | [[Farger]]: [[Én farge, etter lys og mørke]] |

### Gjør bildet klart {#bildeklar}

Åpne [[Bildejustering (beskjæring, bakgrunn, tone …)]] under bildet.

- **Beskjær** til motivet, så det fyller arket.
- **Bakgrunn:** [[Fjern bakgrunn (papirtone, skygger)]] hjelper når bakgrunnen er lys og jevn.
- **Tone:** Mørke områder får mange streker. Er tegningen for mørk, øk [[Hvitpunkt: så mye av det lyseste blir helt hvitt|short]]. Er den for blek, øk [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]].
- **Detaljer:** [[Lokal kontrast]] henter fram folder, ribber og omriss i lyse og mørke deler. Bruk den når lyse deler av motivet blir borte, eller når mørke deler blir en jevn flate.
- **Kontroll:** Knappen [[🖼 Vis bildet]] ved tegningen slår fotoet bak strekene av og på. Det samme gjør [[Vis bildet under (kun skjerm)]] i innstillingene. Tegningen endres ikke, og fotoet kommer ikke med i SVG-filen.
- **Inverter** gir hvite streker på svart papir. Bruk da en hvit gelpenn eller en annen dekkende penn.
- **Fjern:** [[✕ Fjern bildet]] tar bildet bort fra arket og fra lageret på enheten. Bildefilen din røres ikke.

### Rett opp et skjevt foto {#rettopp}

Er fotoet tatt på skrå, trykk [[📐 Rett opp bildet …]] under bildet. Punktene settes på fotoet, og resultatet vises ved siden av.

1. Velg [[Hva skal rettes opp?]]. [[Skjev flate: sett fire hjørner]] passer til boksider, rammer og gulv. [[Rund ting sett fra siden: sett en oval]] passer til fat, mynter og skålgroper.
2. Dra punktene på plass. En lupe viser stedet under fingeren. Piltastene flytter det valgte punktet litt om gangen.
3. Trykk [[Bruk bildet]]. Alle bildealgoritmene bruker nå det rettede bildet. [[Hent originalbildet]] går tilbake.

Høyde og bredde regnes ut fra perspektivet. Er bildet beskåret, kan forholdet bli litt feil. Rett det da med [[Høyde i forhold til bredde (%)]] under [[🛠 Alle innstillinger]].

Der finnes også:

- [[Buet flate: sett ni punkter]] til et svaberg eller en vegg som buer litt.
- [[Vase eller søyle: brett ut mønsteret]] gjør mønsteret rundt en vase flatt.
- [[Kanten brettet ut til en rett frise]] gjør kanten på et fat til en rett bord. [[Rett bord: legg den i en ring]] gjør det motsatte.
- [[Dybde på skålen (°)]] og [[Sett midten for seg]] gir riktigere form på dype skåler og nærbilder.

Hver måte har et testbilde, så den kan prøves uten eget foto. Rett opp bildet før du bruker viskelær eller pensel, for de begynner på nytt.

### Rens et bilde {#rensbilde}

Er bildet fra en bok, bak glass eller falmet, trykk [[🧽 Rens bildet …]] under bildet. Programmet foreslår hva slags bilde det er.

- [[Fra en bok eller trykksak]] jevner ut trykkpunktene og gjør papiret hvitt.
- [[Bak glass eller av noe blankt]] fyller hvite flekker av lys med fargen rundt. Det som lå under, kan ikke hentes fram.
- [[Svakt, falmet eller tåkete]] løfter kontrasten.

Under bildene vises et utsnitt i full størrelse, før og etter. Trykk på fotoet for å se et annet sted. Rensingen kan brukes sammen med oppretting. Under [[🛠 Alle innstillinger]] kan hvert steg styres for seg.

### Fjern noe fra bildet {#viskelaer}

Trykk [[Viskelær]] under tegningen og mal over det som skal bort. [[Gjenopprett]] maler det tilbake. [[⤡ Krymp til det som er igjen]] beskjærer bildet til motivet. Trykk [[✓ Ferdig]] når du er klar. Tegningen regnes ut på nytt fra det viskede bildet.

[[✂ Fjern bakgrunn]] finner motivet av seg selv og visker bort alt rundt det, også ramme og tekst. Det virker best når bakgrunnen er rolig og jevn, som papir, en vegg eller en duk. Trykk en gang til for å få bakgrunnen tilbake, eller rett på resultatet med [[Viskelær]] og [[Gjenopprett]]. Er noe lyst i motivet blitt borte, dra [[Behold lyse partier]] mot høyre. Er for mye av bakgrunnen igjen, dra mot venstre. Bildet blir værende på enheten.

Vil du fjerne streker i selve tegningen, bruk [[Visk linjer]] eller [[Fjern hele linjer]] i en algoritme uten bilde. Det du har visket bort, følger motivet når du bytter papirformat, snur arket, eller flytter, skalerer og dreier designet.

### Flytt noder {#noder}

Møtes ikke linjene som de skal, trykk [[✥ Flytt noder]] under tegningen og zoom inn. Det virker i alle algoritmer.

- **For hånd:** Dra en node dit den skal. Den fester seg til noder og linjer i nærheten når [[🧲 Fest]] er på. Med [[🔗 Flytt sammen]] følger alle linjene som møtes der, med. Trykk på en node eller linje for å bruke [[＋ Ny node]], [[✕ Slett node]] og [[✂ Del linjen]].
- **Halvautomatisk:** [[✨ Finn feil]] setter en ring rundt ender som ikke når fram, spredte kryss, kroker og stumper. Trykk på en ring for å rette den.
- **Automatisk:** [[Rett alle]] retter alle ringene på én gang. [[Rekkevidde]] sier hvor nær noe må ligge for å høre sammen.

Endringene følger med i lagrede oppsett. Bestem størrelse og plassering først: finnes ikke noden lenger når du endrer en innstilling, venter endringen til linjen er der igjen. I knuter og vev er åpningene laget med vilje, så der bør du ikke rette alle.

### Få fram eller demp et område {#tone}

Blir et område nesten tomt, eller for tett, kan du male på det:

- [[✚ Forsterk]] gir flere streker eller prikker der du maler.
- [[− Demp]] gir færre.
- [[○ Fjern maling]] tar bort det du har malt.

Algoritmen tegner området på nytt i samme stil som resten. Still inn [[Størrelse]], [[Styrke]] og [[Myk kant]] nederst. På iPad maler Apple Pencil med en gang, mens to fingre zoomer og flytter. Malingen følger med når du bytter algoritme, men forsvinner når du laster inn et nytt bilde. I [[gen:centerline]] og [[gen:imageTopography]] har verktøyet liten virkning.

### Midtlinje: strektegninger og gravyrer {#midtlinje}

[[gen:centerline]] legger én linje midt i hver strek. Velg [[Bildetype]] først, for eksempel ren strektegning, foto av bokside eller kobberstikk. Algoritmen kan også legge ny skravering på et eget lag:

- Velg skravering eller kryss-skravering under [[Skravering]].
- [[Mengde skravering]] og [[Tonekontrast]] bestemmer hvor mørkt det blir.
- [[Vinkelvariasjon (°)|short]], [[Håndskjelving (mm)|short]] og [[Bue i strøkene]] gjør skraveringen mer håndtegnet. Med verdien 0 blir den jevn og mekanisk.

Korte streker som hører til et mønster, blir med selv om de er kortere enn [[Min. linjelengde (mm)|short]]. Prikker og støv som ligger alene, blir fjernet. Ta bort haken ved [[Behold korte streker nær andre (fjern bare de løse)]] for å fjerne alt som er kortere enn grensen.

### Kulltegning på skift med plotteren {#kulltegning}

[[gen:charcoalGuide]] gjør et bilde om til tynne blyantstreker. Hver strek står for en tykk kullstrek som du tegner over for hånd. Tallet ved streken er tonen: 1 er lysest, og det høyeste er mørkest.

1. Prøv kullstiften på et løst ark, og still [[Bredeste kullstrek (mm)|short]] og [[Smaleste kullstrek (mm)|short]] etter det du måler.
2. Velg [[Antall toner eller farger]]. Med [[Fargede kritt (farger fra bildet)]] er hvert tall en farge. Med [[Detaljer fra bildet (mange ← → få)|short]] velger du hvor mye av øyne, kanter og mønster som blir med. Flere detaljer gir flere små streker.
3. Velg [[Antall grupper]]. De minste strekene kommer først, og strekene i en gruppe ligger så langt fra hverandre som det er plass til. Listen i panelet viser avstanden. Flere grupper gir mer luft.
4. Bytt mellom [[● Kulltegningen]], [[✎ Strekene under]] og [[◐ Begge]] under tegningen. Trykk [[▶ Tur for tur]] for å se hvordan dere bytter på.
5. Last ned SVG. Hver gruppe er et eget lag. Plott lag 1, fyll strekene med kull, og plott neste lag på samme ark. La arket ligge fast til alle gruppene er ferdige.

Kullet vises bare på skjermen. Filen har bare blyantstrekene. [[Pause før hver gruppe]] virker i AxiDraw-utvidelsen. Prøv den på et løst ark om du bruker en annen plotter.

### Én sammenhengende linje {#sammenhengende}

[[gen:connectedSketch]] gjør hver farge i bildet til et lag der alle strekene henger sammen. Det passer til linjebroderi og til plotting nesten uten penneløft.

1. Velg [[Antall farger fra bildet (lag)]]. Den lyseste fargen regnes som papir.
2. Still [[Minste avstand mellom linjene, i mørke områder (mm)|short]] så mørke områder ikke blir for tette, og [[Største avstand mellom linjene, i lyse områder (mm)|short]] så lyse områder også får linjer.
3. Velg under [[Trådene går]] om trådene mellom fargeklattene skal følge konturene, gå skjult under mørkere farger eller ta korteste vei.
4. Trykk [[🧵 Tråder]] under tegningen for å se trådene stiplet, med lengde. Trykk på en tråd for å velge den, eller dra den dit den skal gå. Du kan også koble den til en annen klatt eller fjerne den.
5. Vil du ha med mer av bildet, trykk «Fine detaljer» eller «Svært fine detaljer» øverst i innstillingene. Juster deretter med [[Fine streker fra bildet (alle ← → ingen)|short]], [[Linjene følger lys og skygge i klatten]] og [[Detalj (fin ← → grov; mm per rute)|short]]. Fine detaljer gir mye mer strek, så bruk en tynn penn og regn med lengre plottetid.

Panelet viser om hvert lag er én sammenhengende linje. Resultatet lastes ned som SVG. Vil du ha hele bildet som én linje uten kryssinger, bruk [[gen:tspArt]].

I [[gen:tspArt]] bestemmer [[Finhet (fin ← → grov; mm mellom linjene i det mørkeste)|short]] hvor tett linjen ligger. Omtrent 1,5 ganger pennens bredde passer ofte. [[Kanter og detaljer (tydelige ← → som ellers)|short]] får fram øyne og konturer. Med [[✚ Forsterk]] og [[− Demp]] øverst i innstillingene maler du deler av tegningen sterkere eller svakere. Resten beholder tettheten sin. Bildet blir én hel linje som går rundt de hvite partiene. Helt løse deler bindes sammen der det hvite er smalest. [[Utjevning (kantete ← → myk)|short]] gjør linjen kantet eller myk. Vil du heller ha flere linjer eller løfte pennen over det hvite, velger du det i [[Antall linjer]].

## Kart og turer {#kart}

### Lag et kart {#kartlag}

1. Velg området [[Kart og landskap]] og en kartalgoritme.
2. Velg et sted under [[Område]] i seksjonen [[Kart]]. Til de ferdige områdene følger det med høydedata, veier, vann, bygninger, natur og stedsnavn.
3. Under [[Tekst på kartet]] skriver du din egen overskrift og velger hvor mange stedsnavn som vises. Åpne [[Målestokk, form og pynt]] for målestokk, form og målestav.
4. Vil du ha et annet sted, se [Kart over et annet sted](#andresteder).

**Rediger stedsnavnene:** Velg [[De viktigste]], [[Flere]] eller [[Alle]] under [[Stedsnavn på kartet]]. Da kan du dra et navn i tegningen for å flytte det, og skrive om, ta bort eller legge til navn under [[Rediger stedsnavnene]]. Kilden til navnene er OpenStreetMap, og den står på kartet.

| Kart | Data det trenger |
|---|---|
| [[gen:topoContours]], [[gen:terrainJoy]], [[gen:reliefMap]], [[gen:riverMap]] | Høydedata, følger med de ferdige områdene |
| [[gen:streetMap]], [[gen:figureGround]], [[gen:mapFill]] | Gatedata, følger med de ferdige områdene |
| [[gen:gpxTrack]] | En GPX-fil fra en tur |
| [[gen:qgisMap]] | Et eller flere lag fra QGIS |
| [[gen:orienteeringMap]] | Høydedata og gatedata, følger med de ferdige områdene |
| [[gen:seaChart]] | Et kystområde. Ikke til navigasjon |
| [[gen:worldMap]] | Ingenting, alt følger med |

### Zoom inn, og velg hva kartet viser {#kartinnhold}

**Fyll hele arket:** Trykk [[🔍 Fyll arket med stedet]] i seksjonen [[Kart]]. Øya på kartet blir så stor som det er plass til. Med [[👆 Pek ut noe i kartet]] trykker du på en innsjø, skog, park eller bygning, og den fyller arket. [[↺ Hele området]] går tilbake.

**Ta bort eller endre det som er tegnet:** I [[gen:orienteeringMap]] har alt sitt eget valg. Slå av [[Fyll i havet (blå bakgrunn)]] for å få bort de blå strekene. Under skog, åpen mark, kratt, myr, vann og bygninger velger du [[Mønster]], for eksempel streker, prikker eller sashiko. De blå loddrette strekene er nordlinjer. Sett [[Nordlinjer (mm mellom, 0 = av)]] til 0 for å få dem bort.

Skogen vises med små trær. Vil du ha den hvit, slik den er på vanlige orienteringskart, slår du av [[Skog (trær)]]. Mønstre kan også velges i [[gen:coastline]], [[gen:seaChart]] og [[gen:circleMap]].

### Kart over et annet sted {#andresteder}

Du kan lage kart over hvilket som helst sted i Norge, Sverige og Danmark. Du trenger ingen konto, men maskinen må være på nett. Slik gjør du det med Råbjerg Mile, den store vandreklitten i Nordjylland:

1. Velg området [[Kart og landskap]] og tegningen [[gen:topoContours]].
2. Finn søkefeltet [[Søk etter et annet sted]] i seksjonen [[Kart]], rett under [[Område]].
3. Skriv `Råbjerg Mile` i søkefeltet, trykk [[Søk]] og velg treffet i listen.
4. Vent noen sekunder. Høydedata, veier, vann, bygninger, natur og stedsnavn hentes av seg selv.
5. Juster [[Radius (km)]] til stedet fyller arket. Går du mye utenfor det som er hentet, hentes nye data av seg selv.
6. Bytt gjerne til [[gen:streetMap]] eller et annet kart. Dataene følger med. I store byer hentes bare hovedveiene når radiusen er stor, så velg en mindre radius hvis du vil ha alle gatene.

**Finnes ikke stedet i søket?** Søk etter en by i nærheten, eller åpne [[Målestokk, form og pynt]] og skriv inn breddegrad og lengdegrad. Kartdataene hentes når du slutter å flytte kartet.

| Land | Høydedata som hentes | Last ned selv |
|---|---|---|
| Danmark | Danmarks Højdemodel, Klimadatastyrelsen | [Dataforsyningen](https://dataforsyningen.dk/data/930), krever gratis bruker |
| Norge | Terrengdata fra Kartverket | [Høydedata, Kartverket](https://hoydedata.no/) |
| Sverige | Markhöjdmodell, Lantmäteriet | [Lantmäteriet](https://www.lantmateriet.se/en/geodata/geodata-products/product-list/elevation-model-download) |

Veier, vann, bygninger, natur og stedsnavn kommer fra OpenStreetMap, gjennom Overture Maps.

**Hvis hentingen ikke virker:**

1. Sjekk at maskinen er på nett, vent litt og trykk [[Hent kartdata]].
2. Mangler bare høydene, last ned en høydemodell som GeoTIFF fra tabellen over, og last den opp med [[Last opp kartfil (QGIS, GPX, OSM)]].
3. Mangler bare veiene, se [Hent gatedata selv](#osm). Begge filene kan lastes opp samtidig.

**Uten nett:** Et sted du har søkt opp, lagres ikke på maskinen. Eksporter tegningen mens du er på nett. Kartfiler du laster opp selv, virker også uten nett.

**Kilden på kartet:** Navnet på dem som har laget dataene, skrives nederst av seg selv. La teksten stå når du deler eller selger kartet, for det krever lisensene. Bruker du din egen fil, skriver du kilden selv.

> Høydene er målt fra fly på en bestemt dag. Råbjerg Mile flytter seg flere meter i året, så klitten kan ligge litt annerledes i dag.

### Bruk kartet som grunnlag for mønstre {#kartgrunnlag}

[[gen:mapFill]] fyller hvert område på et ekte kart med sitt eget mønster: hav, innsjøer, skog, åker, eng, myr, sand, bygninger og resten av landet. Kysten, husene og veiene ligger alltid der kartet sier. Bare mønstrene endres når du trykker på terningen.

1. Velg stedet under [[Kart]].
2. Velg [[Mønster]] og [[Mønsterstørrelse (mm; fin ← → grov)|short]] for hvert område. Elleve av mønstrene er sashiko, tradisjonelt japansk broderi. De finnes også i [[Fyll og skravering]] og i andre algoritmer med fyll.
3. [[Sy mønstrene med sting]] deler strekene i korte sting. Slå det av for hele streker, som går mye raskere å tegne.
4. Slå på [[🔒 Lås kartet som grunnlag]] når kartet ligger slik du vil. Da kan ikke stedet eller størrelsen endres ved et uhell.

Du kan også legge en hvilken som helst annen tegning i kartet: trykk [[+ Legg til lag oppå]], velg algoritmen, og velg området under [[I et område på kartet]] ved laget. Strømlinjer kan for eksempel ligge bare i havet. Sett mønsteret i samme område til [[Ingen (åpent)]] først.

### Hent gatedata selv {#osm}

De ferdige områdene har gatedata fra før. For andre steder, når [[Hent kartdata]] ikke virker, kan du laste ned en fil og bruke den. Se [Kart over et annet sted](#andresteder) først.

1. Gå til [openstreetmap.org](https://www.openstreetmap.org/) og finn stedet.
2. Velg eksport i menyen øverst, og velg området manuelt om nødvendig.
3. Last ned filen `map.osm`. Er området for stort (over 50 000 punkter), velg et mindre eller bruk [overpass-turbo.eu](https://overpass-turbo.eu/).
4. Velg det ferdige området som dekker stedet i UrticaOpenPlot, så får du høydedata også.
5. Trykk [[Last opp kartfil (QGIS, GPX, OSM)]] og velg filen.

I overpass-turbo limer du inn denne spørringen, kjører den og eksporterer resultatet som GeoJSON eller rå OSM-data. Fjern linjen med `building` hvis området er større enn noen få kilometer.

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

1. Eksporter turen som GPX fra turappen din, for eksempel Strava, Garmin Connect eller Komoot.
2. Velg [[gen:gpxTrack]] og last opp filen. Kartet flytter seg til turen.
3. Velg [[Bakgrunn]]: høydekoter, gater eller kystlinje.
4. Slå [[Høydeprofil nederst]] på eller av.

> Klipp bort starten og slutten av sporet før du deler kartet, hvis turen begynte hjemme.

### Bruk et gammelt kart eller et flyfoto {#kartbilde}

Velg [[gen:mapFromImage]] og last opp bildet under [[Bilde]]. Hver farge blir et lag. Smale streker blir én linje, og flater får omriss og fyll. Havner to ting i samme farge, øk antall farger. Skann eller fotografer rett ovenfra, uten gjenskinn.

### Egne data og QGIS {#qgis}

Kart og egne data kan gå begge veier mellom QGIS og UrticaOpenPlot.

**Fra QGIS**

1. Høyreklikk på laget i QGIS, velg eksport og lagre som GeoPackage. Flere lag kan ligge i samme fil. Lagre stilen i filen også, så følger fargene med.
2. Velg [[gen:qgisMap]] og trykk [[Last opp kartfil (QGIS, GPX, OSM)]]. Hvert lag får sin egen penn.
3. Bruker du et annet kart, kan du trykke [[Tegn hvert lag med egen penn]] ved filnavnet.

GeoJSON, Shapefile og GPX virker også. Velg .shp, .dbf og .prj samtidig, eller legg dem i en zip-fil. Koordinatene kan være i WGS 84, UTM, NTM, SWEREF 99 eller DKTM. En høydemodell lagres som GeoTIFF og brukes av kartene med høydekurver. Skriv hvem som har laget dataene i [[Kilde for kartdataene (skrives nederst på kartet)]].

**Til QGIS**

1. Lag et kart og trykk [[Åpne kartet i QGIS (zip)]]. Du finner det også under [[Mer ▾]].
2. Pakk ut zip-filen og åpne filen som slutter på .qgs i QGIS 3.
3. Tegningen ligger på riktig sted, med ett lag per penn. Kartdataene og høydemodellen ligger i en gruppe du kan slå på.

**Tilbake igjen**

Last opp zip-filen, eller lagene du har endret sammen med kartrammen. Da havner alt på samme sted på arket. Flytter eller dreier du kartrammen i QGIS, følger kartet etter.

> Filen til QGIS inneholder nøyaktige koordinater. Tenk over det før du deler et kart over hjemstedet.

Et ferdig kart fra QGIS kan også eksporteres som SVG og åpnes med [[gen:vectorImport]].

| Data | Kilde |
|---|---|
| Verneområder i Norge | [Miljødirektoratet](https://kartkatalog.miljodirektoratet.no/MapService/Details/vern) |
| Artsfunn i Norge | [Artskart, Artsdatabanken](https://artskart.artsdatabanken.no/) |
| Høydedata i Norge | [Høyde DTM1, Kartverket](https://data.norge.no/en/datasets/1a7327eb-1fa5-3432-8dea-fc198a5ede13/hoyde-dtm1) |
| Natur og miljø i Danmark | [Danmarks Miljøportal](https://miljoeportal.dk/en/danmarks-miljoeportal-s-systems/arealdata) |

Ikke publiser nøyaktige steder for sjeldne arter. Sjekk lisensen for hvert datasett, og skriv kilden på kartet. Kildeteksten for OpenStreetMap og høydedata settes inn av seg selv og bør stå på når kartet deles eller selges.

## Stjerner, lyd og morse {#stjerner}

### Stjernehimmelen på en bestemt dag {#stjernekart}

Velg [[gen:starMap]], og sett sted, dato, klokkeslett og tidssone. Kartet viser himmelen slik du ser den når du ligger på ryggen, med nord opp og øst til venstre. Sted og dato skrives under kartet. Alt regnes ut uten nett.

### Planetløkker for en periode {#planetlokker}

Velg [[gen:planetLoops]] og en [[Planet]]. Jorden går selv rundt solen, så sett herfra går planetene i løkker. Under [[Hvor lenge]] velger du [[Til mønsteret går opp]], [[Fra en dato til i dag]] eller [[Mellom to datoer]], for eksempel fra du ble født. [[Løkkene på himmelen, én om gangen]] viser hver gang planeten snur på himmelen, med dato. Alt regnes ut uten nett.

### Tegn en lyd {#lyd}

1. Velg [[gen:audioWave]].
2. Last opp en lydfil under [[Lyd]], eller trykk [[● Ta opp]].
3. Velg [[Uttrykk]], for eksempel lydbølge, spiral, spektrogram eller rytmeprikker.
4. Velg hvilken del av lyden som skal tegnes med [[Start (sekunder)|short]] og [[Lengde (sekunder)|short]].

[[Del lyden i farger (1 = hele lyden i én)|short]] deler en lydbølge, en vinylbølge eller radiale søyler i for eksempel bass, mellomtone og diskant. Hver farge får sitt eget lag og kan tegnes med sin egen penn. Velg om fargene skal ligge oppå, mellom eller ved siden av hverandre under [[Fargene ligger]].

Lyd kan også lage bølger i strekene til andre algoritmer. Velg typen lyd under [[Streker: forstyrrelser, hjørner og noder]].

### Skriv med morse {#morse}

Velg [[gen:morseCode]] og skriv teksten. Den kan stå i rader, ringer eller en spiral. Med [[🎤 Snakk inn]] kan du si teksten i stedet, i nettlesere som støtter det. Da sendes lyden til leverandøren av nettleseren for å tolkes. På iPad og iPhone åpner knappen tastaturet: trykk på mikrofonen der og snakk.

[[Avstand mellom prikker og streker (× prikk)]] gir koden mer eller mindre luft. Avstanden mellom bokstaver og ord følger med, så den fortsatt kan leses.

Med [[🎵 Last inn lydfil]] tegnes en lyd i stedet for en tekst, høyst de første 2 minuttene. Morsepip leses som bokstaver, og det som ble lest, står under [[Lyd]]. Tale og musikk kan ikke leses som ord. De blir en rytme der korte lyder er prikker og lange lyder er streker. Lyden blir i nettleseren.

## Tekst, håndskrift og brev {#tekst}

Alt dette finnes i [[gen:textFrame]].

### Skriv en tekst {#skriv}

Skriv i feltet for tekst, og velg [[Skrift]]. De innebygde skriftene har én strek per bokstav og er laget for plotter. Legg teksten oppå et annet design med [[+ Legg til lag oppå]].

### Bruk en egen skriftfil {#skriftfil}

1. Velg skrift fra fil under [[Skrift]].
2. Last opp en TTF-, OTF- eller WOFF-fil under [[Skrift og håndskrift]].
3. Velg [[Fyll i bokstavene]], for eksempel parallelle linjer. Kanten rundt bokstavene kan slås av.

Bruk bare skrifter du har lov til å bruke. Skrifter med SIL Open Font License, for eksempel fra Google Fonts, kan brukes fritt i egne tegninger.

### Bruk din egen håndskrift {#handskrift}

1. Trykk [[✍ Tegn din egen håndskrift]].
2. Tegn hver bokstav mellom hjelpelinjene med finger, penn eller mus.
3. Velg egen håndskrift under [[Skrift]].
4. Vil du ha løkkeskrift, slå på sammenhengende skrift. Det blir finest når hver bokstav begynner ved grunnlinjen til venstre og slutter til høyre.

Last ned håndskriften som fil, så du har den i behold og kan bruke den på en annen maskin.

### Brev, kort og konvolutt {#brev}

Velg en [[Mal]]. Fyll ut avsender, mottaker og hilsen, så plasseres de riktig. Feltene `{dato}`, `{år}`, `{mottaker}` og `{avsender}` byttes ut med innholdet. Konvolutter finnes som papirformat (C4, C5, C6 og DL) under [[Papir & layout]].

### Lag en ordsky eller et mønster av ord {#ordsky}

1. Velg [[gen:wordPattern]], og skriv ordene i [[Ordene dine]] med komma mellom. Et tall etter et ord gjør det større, for eksempel «hav 10».
2. Velg [[Mønster]]: ordsky, linjer, bølger, spiral, ringer eller langs kanten av en form.
3. Velg hvilken form ordene skal fylle under [[Ordene fyller]]. Vil du bruke din egen form, last den opp under [[Form]].
4. Prøv [[Variant av mønsteret]] til ordene ligger slik du liker.

Et helt dikt kan også limes inn. I ordskyen blir ordene som gjentas, størst. I de andre mønstrene står ordene i samme rekkefølge som i diktet, om igjen til flaten er full. Store, middels og små ord ligger i hvert sitt lag, så de kan få hver sin penn. Er tekst laget av en annen, trenger du lov til å bruke den.

### Gjør et bilde av tekst til linjer {#tekstfrabilde}

1. Velg [[gen:textImage]], og last opp et foto av en bokside, gammel skrift, et skjermbilde eller håndskrift. Du kan også trykke på et av testbildene.
2. Er siden fotografert på skrå, trykk [[📐 Rett opp bildet …]] under bildet først. Små skjevheter rettes av seg selv.
3. Har siden flere spalter, velg den du vil ha med [[Spalte (0 = hele siden)]].
4. Velg [[Bokstavene tegnes som]]: omriss, fyll, flere strøk, én strek, bølger eller hvit skrift i et mønster.
5. Velg [[Teksten står]]. Siden kan være som den er eller bøyes i en bue, og ordene kan legges i nye linjer, ringer eller en spiral.

Er blekket svakt eller slitt, hjelper [[Hjelp til svake streker (%)]] og [[Lapp slitte bokstaver (%)]]. Gror løkkene i e og a igjen, flytt [[Grense mellom blekk og papir]] mot høyre.

Bokstavene er figurer. Programmet leser ikke hva som står der, og bildet sendes ikke noe sted. En tekst eller en skrift som andre har laget, kan være vernet selv om den er tegnet på nytt. Signaturer og håndskrift kan vise hvem noen er, så tenk over det før du deler tegningen.

## Papir, penn og farger {#papir}

### Velg papir {#papirvalg}

Under [[Papir & layout]] velger du format, stående eller liggende, marger og papirtype. Du kan også skrive inn et eget format i millimeter. Når [[Snu papiret etter tegningen]] er på, får brede tegninger liggende ark og høye tegninger stående. Velger du retningen selv, blir papiret liggende slik. Papirfargen vises på skjermen, så du ser hvordan pennefargene virker. Programmet starter alltid med hvitt ark.

### Velg penn {#pennvalg}

Under [[Penner og lag]] ligger alt om pennene samlet. Velg først hva som sitter i plotteren under [[Penntype]]. Valget setter passende verdier og gir råd. Skriv så bredden i [[Pennetykkelse (mm)]], fra 0,001 til 100 mm med opptil tre desimaler. Mål gjerne på en teststrek.

Knappen [[⇢ Luft]] ved tegningen viser hvor pennen flytter seg uten å tegne. Den er samme bryter som [[Vis luftbevegelser (pen-up)]] i [[Penner og lag]], så det er nok å slå den av eller på ett sted.

Vet du hvor langt pennen rekker, skriver du det i [[Så langt rekker en ny penn (meter strek, 0 = ikke oppgitt)|short]]. Da ser du hvor mye av hver penn tegningen bruker.

[[Profil for penn og papir]] husker papir og penn sammen. Velg en ferdig profil, eller lagre din egen. Når sjekken er slått på, sier programmet fra hvis strekene ligger for tett for pennen eller papiret.

Knappen [[Kontroll]] over tegningen sier om noe bør rettes før du plotter. Et rødt tegn betyr at noe kan skade papiret eller plotteren. Alt annet er bare greit å vite, og tegningen kan plottes som den er. Hvert punkt sier hva som skjer på papiret hvis du ikke gjør noe, og har en knapp som retter det. [[Vis på tegningen]] viser hvor med røde ringer, og de samme knappene ligger under tegningen:

- **Korte streker:** [[Fjern de korte strekene]] tar bort det som bare ville blitt prikker.
- **For tette streker:** [[Fjern strekene som ligger for tett]] tynner ut skyggene. Du kan også velge en tynnere penn eller et større ark.
- **For mye blekk:** [[Fjern strekene som blir for mye]] sparer papiret der mange streker krysser hverandre.
- **Pennen går fram og tilbake på stedet:** [[Rett ut stedene]].

Etter hver rettelse ser du bilder av før og etter, og velger [[Behold]] eller [[Angre]]. Rettelsen kan også tas tilbake senere i samme boks. Ingen streker fjernes før du trykker, og et nytt motiv starter uten rettelser. Under [[Kontroll før nedlasting]] stiller du grensene for tid og penneløft, og kan la programmet spørre før en fil lastes ned.

### Bruk flere farger {#farger}

1. Øk [[Antall lag]] under [[Penner og lag]].
2. Velg en farge for hvert lag, eller velg et ferdig pennesett.
3. Har pennene ulik bredde, skriver du bredden ved siden av fargen. Tomt felt betyr samme bredde som i [[Pennetykkelse (mm)]].
4. Velg [[Lagfordeling (hvilken penn tegner hva)]] hvis fargene skal fordeles på en annen måte, for eksempel annenhver linje eller i soner.
5. Slå på [[Registreringsmerker (på hvert lag)]] under [[Ramme & merker]] hvis pennene må treffe nøyaktig.

Trykk på et lag i oversikten på arket for å skjule det på skjermen. Filen får alltid med alle lagene.

[[Fargehjelp]] foreslår farger som passer sammen, henter farger fra et bilde og sier fra om farger som blir vanskelige å se på papiret. Lyse farger bør plottes før mørke.

### Velg en farge i fargesirkelen {#fargesirkel}

Trykk på et fargefelt for å åpne fargesirkelen:

- Dra i sirkelen for å velge farge, og bruk [[Lysstyrke]] for å gjøre den lysere eller mørkere.
- Har du en fargekode, skriv den i feltet [[Fargekode (hex)]].
- Trykk [[Kopier farge]], åpne et annet fargefelt og trykk [[Lim inn farge]] for å bruke den samme fargen der.
- [[Ferdig]] beholder fargen, og [[Avbryt]] går tilbake til den du hadde.

[[Hele designet i én farge]] gir alle lagene samme farge. Lagene er fortsatt med hver for seg i SVG-filen.

### Harmoniske proporsjoner {#proporsjoner}

Under [[Harmoniske proporsjoner]] kan du plassere og forme tegningen etter det gylne snitt, tredjedelsregelen og flere andre regler. Hjelpelinjene vises bare på skjermen. Her finner du også [[Symmetri]], som speiler eller gjentar tegningen rundt midten.

## Form, streker og fyll {#form}

### Tegn mønsteret inni en form {#formvalg}

1. Åpne [[Form (avgrens mønsteret)]] og velg en form, for eksempel hjerte, blad eller et ord.
2. Velg om mønsteret skal tegnes inne i formen, utenfor eller begge steder.
3. Velg [[Ved formens kant]]: linjene kan klippes, eller snu og følge kanten.
4. Juster størrelse, rotasjon og plassering.

Du kan bruke en egen form fra en SVG-fil eller et bilde. En svart form på hvit bakgrunn virker best. [[Mange former på arket]] gir et rutenett eller en spredning av former.

Formen blir stående når du velger en annen tegning. Derfor står den øverst ved tegningen, for eksempel som «Form: Sirkel ✕». Trykk på den for å ta formen bort.

### Få det til å se håndtegnet ut {#handtegnet}

[[Håndtegnet uttrykk]] er et eget modul i panelet. Det virker på alt som tegnes, uansett algoritme: mønster, fyll, skygge, tekst og ramme.

1. Åpne [[Velg hånd]], og velg under [[Tegnet med]].
2. Juster [[Hvor håndtegnet (%)]]. [[Variant av hånden]] gir de samme strekene på en litt annen måte, og [[🎲 Overrask meg]] blander to hender.
3. Under [[🛠 Alle innstillinger]] kan alt justeres hver for seg.

| Hånd | Slik blir strekene |
|---|---|
| [[Rolig hånd]] | Lever litt, og hjørnene møtes nesten |
| [[Rask skisse]] | Går forbi hjørnene, og mange tegnes to ganger |
| [[Leken og løs]] | Svinger, har luft der pennen løftes, og får en krøll her og der |
| [[Arkitektskisse]] | Rette, krysser i hjørnene og har tynne hjelpestreker i et eget lag |
| [[Rask gest]] | Runde hjørner, færre detaljer og en krok der pennen løftes |
| [[Barnetegning]] | Store svinger og former som ikke helt går opp |
| [[Skjelvende hånd]] | Tett, fin skjelving og korte strøk |
| [[Fjærpenn og blekk]] | Bredest midt i strøket |

De andre delene av modulet er [[Hånden: strekens liv]], [[Hånden: hjørner og ender]], [[Hånden: luft og gjentakelser]] og [[Hånden: krøller og påfunn]]. [[Hva som tegnes for hånd]] kan være alt, bare strekene eller bare fyll og skygge. Med [[Hvor det er løsest]] kan tegningen gå fra presis til løs over arket.

Ligger flere tegninger oppå hverandre, kan hver av dem få sin egen hånd. Velg den i listen over lagene.

Løs og åpen skygge velger du for seg. [[Løse, åpne strøk]], [[Sikksakk uten å løfte pennen]] og [[Lekne løkker og krøller]] står både under [[Skyggelegging]] i naturmønstrene og under [[Fyllmønster]] i [[Fyll og skravering]].

> Rask skisse og fjærpenn bruker mer blekk og lengre tid, fordi mange streker tegnes to ganger. Bruk [[Rolig hånd]] eller [[Av]] når linjene skal kuttes eller passe nøyaktig sammen.

### Endre strekene {#streker}

[[Streker: forstyrrelser, hjørner og noder]] virker på alle algoritmene.

| Du vil | Bruk |
|---|---|
| Få et håndtegnet preg | [[Håndtegnet uttrykk]] |
| Bøye hele tegningen | Bølger, virvel, linse eller ringer i vann |
| Runde av skarpe hjørner | [[Avrunding av hjørner]] |
| Få en tykkere linje enn pennen gir | [[Tykkere strek]] |
| Tegne hver linje dobbelt | [[Doble og flere streker]] |
| Sette prikker eller ringer i hjørnene | [[Noder i streken]] |

Opptil tre forstyrrelser kan legges oppå hverandre. De kan begrenses til en del av arket.

### Fyll flater med mønster {#fyll}

1. Åpne [[Fyll og skravering]] og velg design og fyll, eller bare fyll, under [[Vis]].
2. Velg [[Hva fylles]]: rommene mellom strekene, lukkede former, formen eller hele området.
3. Velg [[Fyllmønster]], [[Avstand (mm)]] og [[Vinkel (°)]].
4. Under [[Tetthet]] kan fyllet bli tettere noen steder enn andre.

Fyllet får sitt eget lag. Går det tregt, øk [[Minste form som fylles (mm²)]].

[[Håndtegnet (ekte pennestrøk)]] er standardfyllet. Strøkene er sporet fra gamle tegnebøker, og rett under fyllet velger du mellom tolv slag [[Strøkene]]. Under [[Endre strøkene]] bestemmer du lengde, trykk og hvor ujevn hånden er, og [[Variant av strøkene]] tegner det samme fyllet med andre strøk. Vil du ha rette linjer, velg [[Parallelle linjer]]. Oppsett og lenker du har fra før, beholder fyllet sitt.

I [[gen:celticKnot]] kan du velge [[Inni båndet]], [[Rommene mellom båndene]] eller begge. De viktigste valgene står også i panelet for knuten. Det er samme fyll begge steder, så en endring det ene stedet vises det andre.

Mønstre med eget fyll virker på samme måte, for eksempel [[gen:truchet]], [[gen:mondrian]], [[gen:schotter]], [[gen:voronoi]] og [[gen:lowPoly]]. Slå på fyllet i panelet for mønsteret, og trykk [[Flere valg for fyllet]] for å gi det luft mot kanten, varierende tetthet eller fylle bare noen av feltene. Da står [[Hva fylles]] på [[Mønsterets egne felt (fliser, ruter, celler …)]].

Er det flere lag, kan hvert lag få sitt eget fyll. Trykk på laget i tegningen, eller velg det under [[Fyllet gjelder]] øverst i [[Fyll og skravering]]. Trykk [[▨ Endre fyllet]], så gjelder valgene bare det laget. Lag med eget fyll er merket med ✎. [[↺ Bruk samme fyll som alle lag]] henter tilbake det felles fyllet. I [[gen:celticKnot]] kan båndet og rommene mellom båndene ha hvert sitt fyll.

> Avstanden mellom fyllstrekene bør ikke være mindre enn pennens bredde. Ellers kan papiret bli vått og slitt.

### Legg avansert skygge på tegningen {#skygge}

[[Avansert skyggelegging]] gir skygge til alle tegninger, også dem som ikke har [[Lys og skygge]] selv.

Vil du slippe å velge selv, trykker du [[✨ Foreslå skygge til designet]]. Programmet måler flatene i tegningen og viser seks varianter der avstand og strøk passer til dem, med omtrentlig tegnetid. Trykk på den du liker.

1. Åpne [[Avansert skyggelegging]], og velg [[Finn det ut av tegningen]] under [[Legg skygge på]].
2. Velg et [[Ferdig uttrykk]], for eksempel [[Myk blyant]] eller [[Radering med krysskravering]].
3. Trykk [[☀ Lys]] på tegningen, og dra sola dit lyset skal komme fra.
4. Juster resten: [[Mellomtoner (%)]], [[Gjenskinn i skyggen (%)]], [[Antall toner (0 = myk overgang)]] og [[Form på flatene]].

| Du vil | Velg |
|---|---|
| Gi hele tegningen form som en pute eller en figur | [[Hele tegneområdet]] eller [[Formen fra Form-seksjonen]] |
| Skygge etter et foto | [[Lys og mørke i et bilde]] |
| Bruke tre penner til skyggen | [[Tre lag: lys, mellom og mørk tone]] |

Naturmønstre som brostein, skjell og skjeletter har egen skyggelegging. Da er det den samme skyggen begge steder: endrer du den ene, følger den andre med.

I [[gen:meshModel]] er skyggen tegnet med ekte pennestrøk, sporet fra to tegnebøker fra 1900 og 1903. Under [[Strøkene]] velger du mellom tretten måter å tegne på, blant annet [[Lange, rolige strøk]], [[Grove, løse strøk]], [[Kryssede strøk]], [[Flekker i flere retninger]] og [[Prikker]]. [[For hånd, uten å løfte pennen så ofte]] går raskest på plotteren, og prikker tar lengst tid. Med [[Variant av strøkene]] får du samme skygge med andre strøk. Under [[Kombiner med et slag til]] kan to slag strøk tegnes sammen: ett i det lyse og ett i det mørke, oppå hverandre, eller på annenhver flate. Lengde, ujevnhet, trykk, tetthet og vinkel stilles for hvert slag. Vil du at kantene også skal se håndtegnet ut, velger du en hånd i [[Håndtegnet uttrykk]].

Du kan også tegne din egen 3D-modell. Velg [[Opplastet STL eller OBJ]] under [[Modell]], og trykk [[⬆ Last opp din egen 3D-fil]] rett under.

Vil du at skyggen skal se gravert eller håndtegnet ut, velger du strekmåten under [[Skyggelegging]]. Feltene under [[Strøkene]] skifter etter hva du velger:

| Du vil ha | Velg | Juster |
|---|---|---|
| Kobberstikk | [[Gravering med svulmende streker]] | [[Bredeste strek (mm)]] |
| Pengeseddel | [[Bølgelinjer, som på pengesedler]] | [[Høyde på bølgene (mm)]] |
| Tresnitt | [[Tresnitt med kileformede streker]] | [[Spisse ender (%)]] |
| Tegning med penn | [[Buede strøk rundt formen]] | [[Bue på strøkene (%)]] |
| Skisse med raske strøk | [[Felt av strøk i ulike retninger]] | [[Spredning i retningen (°)]] |

[[Skjelving i strekene (%)]] gjør skyggen mer ujevn, uansett strekmåte. Tett skygge tar lang tid å plotte. Øk [[Tetteste avstand i skyggen (mm)]] når det haster.

### Ta bort og endre det du ser {#endrealt}

Trykk på noe i tegningen for å velge det. Raden under tegningen viser hva som er valgt:

- [[Laget]] er alt som tegnes med samme penn. Bytt farge med fargeruten, trykk [[▨ Endre fyllet]] eller [[⚙ Innstillinger]], eller trykk [[🗑 Ta bort]].
- [[Feltet]] er bare flaten du trykket i. Der kan fyllet tas bort, eller få et annet mønster, en annen avstand eller en annen vinkel.
- [[Streken]] er bare streken du trykket på.

[[☰ Alt på tegningen]] viser alt på én liste, også det som er vanskelig å treffe: ramme, signatur, merker, tekst på kart, papirfarge og hjelpelinjer. Hver ting har [[✎ Endre]] og [[🗑 Ta bort]]. Det du har tatt bort, står nederst med [[↺ Hent tilbake]]. [[↶ Angre]] virker også.

Enkeltfelt kan ikke velges når tegningen gjentas på arket som kopier eller fliser. Et låst kart må låses opp før deler av det kan tas bort.

## Ramme, merker, signatur og kopier {#ramme}

- **Ramme:** Slå på [[Vis ramme]] under [[Ramme & merker]], og velg [[Rammestil]]. Rammen kan ligge rundt motivet eller langs arkkanten.
- **Merker:** Samme seksjon har beskjæringsmerker, brettemerker, hull for ringperm, kuttlinje og en QR-kode med innstillingene. Prøv å skanne QR-koden før du plotter mye.
- **Signatur:** Slå på [[Skriv signatur i margen]] under [[Signatur]]. `{år}`, `{dato}` og `{seed}` fylles inn. Du kan også laste opp din egen underskrift som SVG.
- **Flere kopier:** [[Flere kopier på arket]] fordeler tegningen i rader og kolonner, for eksempel til kort. Hver kopi kan være lik eller en ny variant. Skjæremerkene ligger på et eget lag.
- **Serie på ett ark:** [[Serie: hver kopi viser]] i [[Flere kopier på arket]] lager en rute for hvert trinn: mer og mer fantasi, nye arter, nye varianter eller nye detaljnivåer. Navnet på trinnet står under hver tegning, i et eget lag.
- **Litt etter litt:** kopiene i [[Flere kopier på arket]] kan bli gradvis mindre og dreies litt mer for hver gang. Velg [[Størrelse på den siste kopien (%)]] og [[Den siste kopien er dreid (°)]]. Under [[Oppstilling]] finnes også [[Spiral inn mot midten]] og [[Inni hverandre]], der hver kopi ligger i en åpning i den forrige.
- **Prøveark med innstillinger:** velg [[En innstilling som endres gradvis]] i [[Serie: hver kopi viser]]. Arket viser da det samme designet med ulike verdier, og verdien står under hver tegning. Velg også [[Enda en innstilling som endres]] for å se alle blandingene av to.
- **Harmoniser tegningen:** [[Harmonisering]] i [[Harmoniske proporsjoner]] gir mykere kurver, jevnere tyngde og tydelige hovedlinjer. Slå på [[Vis den rå tegningen bak (bare på skjermen)]] for å sammenligne. Med [[Rå tegning, uendret]] er alt som før.
- **Fliser:** [[Lag en flis]] i [[Flere kopier på arket]] gjør mønsteret om til en flis som kan gjentas uten at skjøten vises. Velg antall i [[Fliser i bredden]]: én for å bruke flisen i et annet program, flere for å se dem sammen.
- **Tykke og tynne streker:** [[Tykkelsen langs streken]] i [[Streker: forstyrrelser, hjørner og noder]] kan gi tykke hovedlinjer og tynne småstreker, eller en strek som varierer som om den er tegnet for hånd. Sett [[Strektykkelse (mm, 0 = pennens egen)]] først.
- **Utstilling:** [[Utstilling og vegg]] under [[Papir & layout]] gir passepartout, optisk midte og flere paneler på samme ark.

## Pensel og maling {#maling}

1. Velg pensel, penselpenn eller dyppepenn som [[Penntype]] under [[Penner og lag]].
2. Slå på [[Dypp pennen i kar med maling eller blekk]].
3. Velg hvor ofte plotteren skal dyppe. 40 til 80 mm strek passer til dyppepenn, og 100 til 250 mm til pensel med akvarell.
4. Velg hvor karene står. De må stå innenfor det plotteren når, men utenfor tegningen. [[⇲ Gjør plass til karene i margen]] øker margen akkurat nok.
5. Slå på [[Tegn plasseringen av karene på eget lag]], og plott det laget først med blyant. Sett karene på merkene.
6. Prøv på et testark før du bruker godt papir.

Lyse farger males først. Du kan be om pause før hvert lag, så malingen får tørke. Pausen og farten skrives som koder i lagnavnet, se [Koder i lagnavnene](#koder).

**[[gen:paintFromImage]]** deler et bilde i noen få malingsfarger, én per lag, med strøk som følger formen. **[[gen:paintByNumber]]** tegner omriss og tall som du maler selv, eller lar plotteren male flatene. Begge gir en fargenøkkel med blandingsråd.

Du kan velge fargenøkkel i [[gen:paintByNumber]] ut fra små bilder av tegningen: harmoniske farger som [[Nabofarger]] og [[Motfarger]], [[Jordfarger]], eller [[Mine farger]], der du velger selv. Trykk på en farge i listen for å bytte bare det tallet. Under [[Malingene mine]] krysser du av for malingene du har, så bruker blandingsrådene bare dem. [[Hvorfor passer fargene sammen?]] viser nøkkelen på fargesirkelen.

## Klargjør og simuler plottet {#klargjor}

### Gjør plottet kortere {#optimaliser}

Under [[Plotter-optimalisering]] er det viktigste slått på fra start: doble linjer fjernes, linjer som møtes slås sammen, og rekkefølgen blir kortest mulig. La det stå på. Tar plottet fortsatt lang tid, prøv dette:

- Velg færre linjer eller større avstand i algoritmen.
- La [[Linjer som henger sammen]] stå på [[Lange linjer med færrest løft]], så pennen løftes sjeldnere. Se [Lange linjer og flere ganger](#langelinjer).
- Velg den grundige utgaven av [[Sortering]].
- Del et langt plott i flere filer med [[Del opp lange plott: høyst minutter per fil (0 = av)|short]].

[[Plottehastighet (mm/s)]] påvirker bare den beregnede tiden, ikke farten på plotteren. Sett den likt det du bruker, så stemmer tiden bedre.

### Lange linjer og flere ganger {#langelinjer}

Strekene i designet beholdes slik de er, men de som berører hverandre, tegnes som lange linjer. For å slippe løft kan pennen gå over strekene flere ganger. Da tegnes alle strekene i designet like mange ganger, så ingen blir mørkere enn de andre.

Velg antallet i [[Hvor mange ganger hver strek tegnes]] under [[Penner og lag]]:

| Valg | Slik blir det |
|---|---|
| [[Automatisk]] | To ganger når det ikke tar lengre tid, ellers én gang |
| [[Én gang]] | Lysest strek og minst blekk |
| [[To ganger]] | Ingen løft inne i det som henger sammen, og mørkere strek |
| [[Fire ganger]] | Som to ganger, og enda mørkere. Et sted å begynne med [[Evighetsblyant (metallspiss)]] |

Med tre eller fem ganger må pennen løftes der strekene ender, like ofte som med én gang. Under [[Plotter-optimalisering]] står det hvor mange ganger strekene tegnes nå, og hvor mange løft det blir.

> Flere ganger gir mer blekk. Velg [[Én gang]] når papiret er tynt eller tegningen er svært tett.

### Tegn alt som én lang linje {#enlinje}

Når designet er ferdig, kan alt som henger sammen eller berører hverandre, tegnes som én lang linje:

1. Trykk [[〰 Én linje]] ved tegningen. Lag med samme farge samles, så linjen kan gå på tvers av dem.
2. Trykk [[◑ Én farge]] hvis designet har flere farger og alt skal tegnes med én penn. Trykk igjen for å få fargene tilbake.
3. Tallet ved knappene viser penneløft nå og før. Deler som ikke berører noe, får hver sin linje.

Noen steder må pennen gå tilbake over en strek den har tegnet. Under [[Plotter-optimalisering]] står det hvor mye som tegnes to ganger. Der bestemmer du også hva som skjer med [[Lag med samme farge]].

### Færre penneløft: lukk små glipper {#glipper}

Når en strek stopper like før en strek den skulle møtt, må pennen løftes uten grunn. Det tar tid og sliter på plotteren. [[Lukk små glipper (mm, av ← → store glipper)]] fører streken helt fram. Tallet er den største glippen som lukkes.

Innstillingen finnes i alle verktøy under [[🛠 Alle innstillinger]]. Den er på fra start der glippene er feil, for eksempel i [[gen:fantasyMap]] og [[gen:scales]]. I fliser, stiplede linjer og sashiko er den av, for der hører mellomrommene til mønsteret.

Sporede tegninger som [[gen:birds]] bruker [[Sammenheng (som originalen ← → mest sammenhengende)]] i stedet. Dra den til 20 eller lavere for å få strekene slik de står på originalen.

### Se plottet før du starter {#simuler}

{{shot:sim}}

Trykk [[▶ Simuler]]. Prikken viser pennen: rød når den tegner og hvit når den er løftet. Det pennen nettopp har tegnet, lyser oransje. Det som gjenstår, er tonet ned, og nodene er skjult til du trykker [[⏹ Ferdig]]. Linjen under tegningen har [[⏸ Pause]], [[⏮ Til start]], fart og en skyver for å spole fram og tilbake. Under [[Simulering av plottet]] velger du fart, lag og visning:

- **Luftbevegelser** viser hvor pennen flytter seg uten å tegne.
- **Blekk på papir** viser omtrent hvordan pennen vil se ut.
- **Rekkefølgen i farger** går fra blått først til rødt sist.
- **Tetthet** viser hvor pennen går over samme sted flere ganger. Mye rødt betyr at papiret kan bli vått eller slitt. Øk avstanden mellom strekene.

## Last ned {#lastned}

| Tast | Knapp | Bruk den til |
|---|---|---|
| 1 | [[Eksporter SVG]] | Plotting fra Inkscape. Riktig mål i millimeter og ett lag per penn. |
| 2 | [[PDF med innstillinger]] | Arkiv. Forsiden har navnet UrticaOpenPlot, logoen og «PDF» på et oransje felt, så filen er lett å finne blant de små bildene i mappen. Tegningen er på side 2, og deretter kommer alle innstillingene og en innstillingskode. |
| 3 | [[PNG]] | Vise fram eller dele. |

[[Mer ▾]] har flere formater: PDF med bare tegningen, én SVG per lag, G-code, HPGL, DXF og flere filer samlet i en zip. Innstillingene for dem ligger under [[Eksport til andre formater]].

På iPad og iPhone finner du filene i appen Filer. Har du installert programmet, åpnes delingsarket, der du kan arkivere i Filer. Firefox åpner PDF-er i en ny fane etter at de er lagret. Det kan endres i innstillingene i Firefox, under programmer og PDF.

### Gi designet et navn {#navn}

Skriv et navn i feltet [[Designnavn]] under algoritmevalget. Tegner du en keltisk flette og kaller den «Fugl i skog», heter filene `Fugl-i-skog_keltiske-knuter-og-flettverk_enkel-flette_v01.svg`, `.pdf` og `.png`. Når du endrer designet, får neste nedlasting `v02`. Under [[Versjoner]] kan du hente fram en tidligere versjon. Bildet lagres ikke i versjonen og må lastes inn på nytt.

Algoritmen er alltid med i filnavnet, og arten eller typen når den er valgt. Blir navnet langt, forkortes alt annet først. Lim inn et filnavn i [[Søk etter algoritme]] for å finne algoritmen igjen.

Uten designnavn brukes algoritme, type, format, seed, dato og tid. Du kan lage din egen mal under [[Filnavn]].

## Plott med iDraw og Inkscape {#plott}

Fremgangsmåten passer også til AxiDraw, NextDraw og andre plottere som styres fra Inkscape.

### Før første plott {#forste}

1. Installer Inkscape og utvidelsen som følger med plotteren. Følg veiledningen fra produsenten.
2. Plott [[gen:penTest]] med pennen og papiret du skal bruke. Se [Les testarket](#testark).

### Plott en tegning {#plottsteg}

1. Velg samme papirformat i UrticaOpenPlot som arket du legger i plotteren.
2. Last ned SVG og åpne filen i Inkscape. Sjekk at dokumentet har riktig størrelse.
3. Tape arket fast i alle hjørner. På A3 bør du også tape langs kantene.
4. Sett pennen i hjemposisjonen, vanligvis øverst til venstre.
5. Still inn høyden. Med pennen oppe skal den gå klar av arket, og med pennen nede skal den så vidt berøre.
6. Åpne iDraw-utvidelsen. Har tegningen flere lag, velg fanen for lag og skriv lagnummer 1.
7. Plott. Bytt penn, skriv neste lagnummer og plott igjen uten å flytte arket.

### Fart og trykk {#fart}

Dette er startverdier. Prøv dem på testarket først.

| Penn | Tegnefart | Merk |
|---|---|---|
| Kulepenn | 25 til 40 % | For høy fart gir hakkete strek |
| Fineliner og gelpenn | 30 til 50 % | 50 til 100 ms pause etter senking gir jevnere start |
| Pensel og dyppepenn | 10 til 20 % | Senk sakte, og vent 150 til 300 ms så malingen slipper |

På A3 kan lange bevegelser gi svaj. Senk akselerasjonen hvis linjene skjelver.

### Koder i lagnavnene {#koder}

Lagene heter for eksempel `1 Lag 1`. Bruker du pause eller fart per lag, får navnet også koder: `!` betyr pause før laget, og `+S` etterfulgt av et tall betyr fart i prosent. Kodene er laget for AxiDraw-programvaren. Det er ikke bekreftet at alle versjoner av iDraw-utvidelsen forstår dem, så prøv med et lite ark med to lag først.

**Velg plotteren din:** Under [[Plotter]] kan du velge iDraw, AxiDraw eller egne mål. Da sier [[Kontroll]] fra når tegningen er større enn pennen når. Modellene har litt ulike mål, så sjekk dem mot din egen maskin.

### Les testarket {#testark}

- **Velg tester:** Under [[Tester på arket]] kan hver test slås av og på. Testene som er igjen, rykker opp, og arket går raskere å plotte.
- **Strekbredde:** Finn det bredeste feltet uten hvitt mellom strekene. Tallet under er bredden på streken. Velg tallet under [[Les av strekbredden]], så blir det pennetykkelsen i alle designene. Har du flere penner, velg testen [[Strekbredde (hvor bred streken er)]] og antall penner. Da får hver penn sin egen rad.
- **Linjalene:** Mål dem med en vanlig linjal. Er 100 mm ikke 100 mm, er tegningen skalert i Inkscape, eller plotteren må justeres. Testen [[Mål og rette vinkler]] viser også om aksene står rett på hverandre.
- **Skraveringen** viser hvor tett linjene kan ligge før papiret blir mettet. Bruk den avstanden i designene dine.
- **Sirklene** skal være runde og lukke seg.
- **Slark:** Streker som kommer fra hver sin side, skal møtes på midtlinjen.
- **Blekkstart:** Viser om pennen gir blekk med en gang på korte streker.
- **Innretting:** Korsene fra hver penn skal ligge oppå hverandre.

## Lagre og del {#lagre}

- **Lagre på enheten:** Skriv et navn under [[Lagrede oppsett]] og trykk [[Lagre]]. Velg oppsettet og trykk [[Bruk]] for å hente det.
- **Flytt til en annen maskin:** Trykk [[Eksporter som fil]], og importer filen på den andre maskinen. En SVG fra UrticaOpenPlot kan også importeres.
- **Flytt alle oppsettene:** Trykk [[Eksporter alle]], og importer filen på den andre enheten eller i en ny installasjon. Oppsett med samme navn som et du har fra før, får et tall bak navnet.
- **Del med andre:** Trykk [[🔗 Del]] øverst. [[Kopier lenken]] gir en lenke som åpner programmet med de samme innstillingene. På mobil og nettbrett åpner [[Del lenken …]] enhetens egen delemeny. [[Last ned QR-kode]] gir det samme som bilde.
- **Se hva som følger med:** Vinduet viser steder, datoer og tekst som den som får lenken, kan se. Fjern krysset ved det som ikke skal være med. Det sier også fra når et bilde eller noe annet du har lastet opp, ikke blir med.
- **Bruk en kode:** Lim inn innstillingskoden fra en PDF og trykk [[Bruk koden]].

Oppsettene lagres bare i nettleseren du bruker. Ta vare på viktige oppsett som fil. Bilder følger ikke med i lenker og koder.

## Andre maskiner {#maskiner}

Denne delen er eksperimentell. Test alltid i luft eller på en prøvebit først. Velg [[🛠 Alle innstillinger]] og åpne [[Eksperimentelt: andre makerspace-maskiner]].

| Maskin | Fil | Husk |
|---|---|---|
| Laserkutter | SVG eller DXF | Kutt er rødt og rill er blått. Kuttebredden stilles inn i laserprogrammet. |
| Vinylkutter | SVG, HPGL eller DXF | Bare lukkede former tas med, så folien kan lukes. |
| Klistremerker (print and cut) | Zip med trykk og kuttlinje | Marg nok til hjørnemerkene. |
| Silhouette Cameo | DXF eller SVG | Gratisutgaven av Silhouette Studio leser DXF. |
| CNC-fres | G-code eller DXF | Hvert lag kan ha sin egen dybde. |
| Broderimaskin | PES, JEF, DST eller EXP | Enkle linjetegninger blir best. |
| Broderiprogram (Ink/Stitch) | SVG med enkle linjer eller fylte flater | Programmet lager stingene. |

**Sting og trådender:** Under [[Sting]] velges enkelt løpesting, bean stitch med 3, 5 eller 7 tråder i hvert sting, eller satengsting med egen bredde og avstand. [[Feste av trådender]] bestemmer hvordan tråden låses i starten og slutten av hver linje: ett helt sting fram og tilbake, små festesting, en liten stjerne eller uten feste. Satengsting passer best til enkle linjer med god plass rundt.

**Broderimaskin fra Janome eller Elna:** Velg JEF som [[Filformat]] og en [[Broderiramme (mm)|short]] som maskinen har, for eksempel 126 × 110 eller 140 × 200 mm. Passer tegningen bare liggende, dreies den 90° i filen. Sy en prøve først. Trenger maskinen et annet format, kan en PES-fil gjøres om med [Ink/Stitch](https://inkstitch.org/docs/import-export), en gratis utvidelse til Inkscape.

**SVG til et broderiprogram:** Vil du lage stingene selv i for eksempel [Ink/Stitch](https://inkstitch.org/docs/workflow/), velg en av SVG-utgavene som [[Filformat]]. Enkle linjer passer til løpesting og redwork, og fylte flater til fyllsting. Linjer som ligger tett langs hverandre, små stumper og små hull ryddes bort, og flater legges ikke oppå hverandre. Tegningen på skjermen endres ikke. Under knappen står det hva som ble fjernet, og om tråden fortsatt går mange ganger på samme sted.

Vil du gå motsatt vei, åpner [[gen:vectorImport]] en fil fra en annen maskin eller et tegneprogram og tegner den med penn. Gjør om tekst til kurver først. Styrer du plotteren uten Inkscape, finnes G-code for GRBL, Marlin og Klipper under [[Eksport til andre formater]].

## Installer og bruk uten nett {#installer}

Trykk [[📲 Installer]] øverst. Der står fremgangsmåten for nettleseren du bruker. Appen får eget ikon og virker uten nett etter første oppstart.

| Enhet | Slik gjør du |
|---|---|
| iPhone og iPad | Åpne adressen i Safari, trykk Del-knappen og legg den til på Hjem-skjermen |
| Android | Trykk på installer-knappen i Chrome |
| Windows, macOS og Linux | Trykk på installer-knappen i Chrome eller Edge |
| Mac med Safari | Legg til i Dock fra Arkiv-menyen (macOS 14 og nyere) |
| Firefox på Windows | Legg fanen til på oppgavelinjen fra adressefeltet |
| Firefox på Mac og Linux | Bruk zip-filen under |

**Uten installering:** Under [[Installer som app og bruk uten nett]] kan du laste ned hele programmet som én fil og åpne den med et dobbeltklikk. Zip-filen lager også et ikon på skrivebordet. Pakk den ut og les `LES-MEG.txt`. Bruker du Linux, lagre filen i hjemmemappen.

**På macOS 15 og nyere** kan installasjonsfilen bli stoppet første gang. Lukk meldingen, gå til Personvern og sikkerhet i Systeminnstillinger og velg å åpne filen likevel.

**Uten nett** virker ikke stedssøk, henting av kartdata og kartområder du ikke har åpnet før. I offline-filen mangler også de ferdige kartområdene og demobildet når du er uten nett. Alt annet virker.

**Nye utgaver** kommer av seg selv når du er på nett. Holder du på med noe, spør programmet først. Utgaven du bruker, står nederst i panelet. Har du lastet ned offline-filen, må du laste den ned på nytt.

## Personvern og rettigheter {#personvern}

### Hva som sendes ut {#data}

Programmet har ingen innlogging og ingen sporing. Bilder, lyd, skrifter og innstillinger blir i nettleseren. Det er to unntak:

- Stedssøket sender søkeordet til OpenStreetMap. Kartdata for andre steder hentes fra åpne kartfliser hos Amazon (AWS), som kan se hvilket kartutsnitt du henter.
- [[Hent målinger]] og [[Nyeste dag]] sender stasjon og dato til EarthScopes åpne lager hos Amazon. [[Finn jordskjelv denne dagen]] sender datoen til USGS.
- [[🎤 Snakk inn]] kan sende lyden til Google, Microsoft eller Apple, avhengig av nettleseren.

### Før du deler en fil {#delefil}

SVG-filen inneholder innstillingene, også stedsnavn, datoer og tekst du har skrevet. Slå av [[Lagre innstillingene inne i SVG-filen (kan inneholde steder og tekst du har skrevet)|short]] under [[Filnavn]] før du deler filen offentlig. Lenker, QR-koder og PDF med innstillinger inneholder de samme opplysningene.

Vær forsiktig med kart, turer og stjernekart som viser hvor du bor eller viktige datoer. [[Glem alt som er lagret på denne enheten]] sletter alt programmet husker.

### Bilder du kan bruke {#rettigheter}

Bruk egne bilder, eller bilder du har lov til å bruke. En plottertegning laget fra et bilde regnes som en bearbeidelse av bildet.

| Merking | Hva det betyr |
|---|---|
| Fri (public domain) eller CC0 | Kan brukes fritt, også i ting du selger |
| CC BY | Kan brukes og selges når du navngir opphaveren |
| CC BY-SA | Som CC BY, men tegningen må deles med samme lisens |
| NC | Kan ikke brukes kommersielt |
| ND | Tegninger laget fra bildet kan ikke deles |
| © eller ingen merking | Du må ha tillatelse |

Spør personer på bildet før du publiserer eller selger. Ikke bruk logoer og varemerker på ting du selger. Dette er generelle råd, ikke juridisk rådgivning.

Gode steder å lete, der du må sjekke lisensen for hvert bilde: [Wikimedia Commons](https://commons.wikimedia.org/), [SMK Open](https://open.smk.dk/), [Rijksmuseum](https://www.rijksmuseum.nl/), [The Met](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access), [Biodiversity Heritage Library](https://www.biodiversitylibrary.org/), [DigitaltMuseum](https://digitaltmuseum.no/) og [Openverse](https://openverse.org/).

Tegningene du lager, er dine.

## Filer og grenser {#grenser}

Filene du laster opp, leses i nettleseren. De fleste har ingen fast grense for størrelse, men minnet i enheten setter en grense. Mobil og nettbrett tåler mindre enn en datamaskin. Laster siden seg selv på nytt når du åpner en stor fil, er minnet trolig fullt. Bruk da en mindre fil.

### Filer du laster opp {#filgrenser}

| Fil | Grense | Tips |
|---|---|---|
| Bilde | Ingen fast grense. Bildet krympes til 1600 piksler på den lengste siden. | Er motivet lite, beskjær bildet før du laster det opp. Da får motivet flere piksler. |
| 3D-modell (STL eller OBJ) | Ingen fast grense. Over 200 000 trekanter får du beskjed om at det kan ta tid. | Lagre som binær STL, og forenkle modellen. Se rådene under. |
| SVG, DXF, G-code, HPGL og broderifiler, også design i kalenderen | 30 MB | Slett lag du ikke trenger, og forenkle linjene i Inkscape. |
| Skriftfil | 15 MB | Bruk TTF, OTF eller WOFF. WOFF2 kan ikke leses. |
| Lyd | De første 2 minuttene leses. Utsnittet kan starte i det første minuttet og vare i 30 sekunder. Opptak stopper etter 30 sekunder. | Klipp ut den delen du vil tegne først. |
| Kartfil (QGIS, GPX, OSM, GeoTIFF) | Ingen fast grense for filene. Stedet må ligge i Skandinavia, og kartet viser høyst 30 km radius. BigTIFF kan ikke leses. | Velg et lite område, og ta bare med dataene du trenger. |

### Råd om 3D-modeller {#stlrad}

- **Binær STL:** En STL lagret som tekst er nesten fire ganger så stor, og tegningen blir den samme.
- **Færre trekanter:** Forenkle til under 200 000 trekanter i Blender eller i programmet du skriver ut 3D-modeller med. På A4 synes forskjellen sjelden.
- **Mens du prøver:** Bruk en forenklet modell til vinkel, lys og størrelse er på plass, og last så opp den fine.

### Hvor lang tid store filer tar {#filtid}

Tidene er målt med enkle testfiler i Chrome på en kraftig maskin. iPhone og iPad er ikke målt og bruker trolig lengre tid.

| Fil | Innhold | Tid |
|---|---|---|
| STL, 10 MB | 200 000 trekanter | 1 sekund |
| STL, 100 MB | 2 millioner trekanter | 9 sekunder |
| STL, 200 MB | 4 millioner trekanter | 22 sekunder |
| SVG, 29 MB | 92 000 linjer | 10 sekunder |
| Foto | 108 megapiksler | 2 sekunder |
| GPX, 48 MB | 500 000 punkter | 4 sekunder |
| GeoJSON, 30 MB | 100 000 gater | 5 sekunder |

### Andre grenser {#andregrenser}

| Hva | Grense | Tips |
|---|---|---|
| Eget papirformat | 30 til 1000 mm per side | Del større motiver på flere ark. |
| Lag i filen | 12 | Er det flere, havner resten i det siste laget. |
| Antall punkter | 30 000 i [[gen:stippling]] og 60 000 i [[gen:tspArt]] | Bruk få punkter mens du prøver deg fram. |
| [[PNG]] | 12 000 piksler på den lengste siden. Større ark får lavere oppløsning enn du valgte. | 300 dpi er nok til utskrift. Blir bildet tomt på iPhone eller iPad, velg færre dpi. |
| [[Hent kartdata]] | Gater hentes for høyst 15 km radius, og bygninger når radien er 4 km eller mindre. | Bruk en mindre radius for å få med alle gatene. |
| Egne navn på kartet | 200 navn på høyst 80 tegn | Bruk korte navn, så de får plass. |
| JEF-fil til broderi | 200 × 200 mm | Velg PES eller DST til større rammer. |
| [[QR-kode (PNG)]] | Omtrent 2300 tegn i lenken | Bruk [[Del lenke]] eller [[Eksporter som fil]]. |
| [[↶ Angre]] | 80 steg | Lagre et oppsett før du prøver noe helt nytt. Store bilder kan gi færre steg. |
| [[Versjoner]] | 60 for hvert design. Deretter slettes den eldste. | Eksporter viktige versjoner som fil. |
| Lagringsplass | Omtrent 5 MB til sammen for oppsett, versjoner, skrifter og håndskrift. Safari kan slette alt etter sju dager uten bruk. | Blir det fullt, slett gamle oppsett og versjoner, eller bruk [[Eksporter som fil]]. |

## Feilsøking {#feil}

| Problem | Prøv dette |
|---|---|
| Arket er tomt | Les beskjeden på arket. Noen algoritmer trenger et bilde, en kartfil eller en lydfil. Sjekk også at lagene ikke er skjult. |
| Beregningen tar lang tid | Senk innstillinger merket ⚠, eller trykk [[Avbryt]]. Bruk lite detalj mens du prøver deg fram. Store filer, se [Filer og grenser](#grenser). |
| Plottet tar for lang tid | Se [Gjør plottet kortere](#optimaliser). |
| Tegningen er for mørk eller for tett | Øk avstanden mellom linjene, eller bruk [[− Demp]] på området. |
| Lyse områder blir tomme | Bruk [[✚ Forsterk]], eller øk [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]]. |
| Bakgrunnen kommer med | Trykk [[✂ Fjern bakgrunn]] under tegningen, slå på [[Fjern bakgrunn (papirtone, skygger)]], eller bruk [[Viskelær]]. |
| Strekene blir delt opp i små biter | Øk [[Hold svake streker sammen]] og [[Lukk glipper opp til (mm)|short]] i [[gen:centerline]]. |
| Mange små flekker | Øk [[Fjern flekker mindre enn (mm²)|short]]. |
| Seed endrer ingenting | Algoritmen bruker ikke tilfeldighet. Endre innstillingene i stedet. |
| Kartet mangler gater | Velg et ferdig område, eller hent kartdata, se [Kart over et annet sted](#andresteder). |
| Tegningen har feil størrelse i Inkscape | Sjekk papirformatet i begge programmene, og at filen ikke er skalert ved import. |
| Fargene treffer ikke hverandre | Slå på registreringsmerker, og ikke flytt arket mellom lagene. |
| Kulepennen starter uten blekk | Bruk [[Prøvestrek i margen før hvert lag]] eller [[Startsløyfe for kulepenn (mm, 0 = av)|short]]. |
| Skrivebordsikonet viser nettleserens logo | Følg rådene under [[Installer som app og bruk uten nett]]. |

Finner du en feil, eller savner du noe? Bruk [[Tilbakemelding]] i panelet, eller skriv til [urticaopenplot@gmail.com](mailto:urticaopenplot@gmail.com). Innstillingskoden legges ved, så designet kan lages på nytt.

## Alle algoritmene {#alle}

Programmet har {{count}} algoritmer i {{groups}} grupper. Bildene viser standardinnstillingene.

{{algorithms}}

## Nyttige verktøy {#verktoy}

| Du skal lage | Gratis verktøy |
|---|---|
| Beskjæring og kontrast i bilder | [GIMP](https://www.gimp.org/), [Photopea](https://www.photopea.com/) |
| Former og underskrift som SVG | [Inkscape](https://inkscape.org/) |
| Kortere lydklipp | [Audacity](https://www.audacityteam.org/) |
| 3D-modeller (STL) | [Tinkercad](https://www.tinkercad.com/), [Printables](https://www.printables.com/) |
| Kart og egne kartdata | [QGIS](https://qgis.org/) |
| Bearbeide plotterfiler videre | [vpype](https://github.com/abey79/vpype) |
| Finne flere plotterverktøy | [awesome-plotters](https://github.com/beardicus/awesome-plotters) |

## Kilder og lisens {#kilder}

Algoritmene er skrevet fra bunnen av, men bygger på ideer, forskning og kunst fra mange. Takk til alle under. Selve programmet har lisensen GPL-3.0 (© 2026 Urtica design). Logoen til Urtica design og ikonet til UrticaOpenPlot er ikke en del av lisensen.

### Data og kode fra andre {#datakilder}

{{datacredits}}

### Kilder til algoritmene {#algokilder}

{{credits}}

### Les mer {#litteratur}

{{literature}}
