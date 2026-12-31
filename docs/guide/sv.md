# Bruksanvisning

UrticaOpenPlot gör teckningar som en pennplotter kan rita. Du väljer en algoritm, justerar den tills du gillar resultatet och laddar ner en fil i rätt storlek. Allt sker i din webbläsare.

Om du är ny kan du läsa kapitel 1 och göra den första teckningen. Resten av kapitlen kan du läsa när du behöver dem. Namn på knappar och inställningar står med **fet stil** och är desamma som i programmet.

## Gör din första teckning {#start}

1. Öppna [urticadesign.github.io/UrticaOpenPlot](https://urticadesign.github.io/UrticaOpenPlot/).
2. Välj språk i menyn 🌐 högst upp.
3. Första gången frågar programmet vad du vill rita. Tryck på ett område, till exempel [[Geometriske mønstre]], och sedan på en bild. Senare kommer du dit med den gröna knappen [[Velg hva du vil tegne]]. [[gen:mathCurves]] är en bra början.
4. Tryck på [[🎲 Tilfeldig design]] några gånger tills du ser något du gillar.
5. Dra i två eller tre reglage under [[Juster tegningen]] och se vad som händer på arket.
6. Tryck på [[▶ Simuler]] under teckningen för att se hur plottern kommer att rita den.
7. Tryck på [[Eksporter SVG]]. Filen hamnar bland dina hämtade filer.
8. Öppna filen i Inkscape och plotta den. Stegen finns i [Plotta med iDraw och Inkscape](#plott).

> A4-papper och en kulspetspenna är ett bra sätt att börja.

### Så är skärmen uppdelad {#skjermen}

{{shot:overview}}

| Nr | Del | Vad du gör där |
|---|---|---|
| 1 | Börja här | Tryck på [[Velg hva du vil tegne]] för att välja vad som ska ritas. 🔍 går direkt till sökningen, och ☆ gör algoritmen till favorit. |
| 2 | Inställningar | Allt som kan justeras. Tryck på en rubrik för att öppna en sektion. |
| 3 | Arket | Visar teckningen som den blir på papperet. Den streckade linjen är marginalen. |
| 4 | Verktyg på arket | Zoom, simulering, jämförelse och suddgummi. Knapparna ändras efter vilken algoritm du använder. |
| 5 | Siffror om plotten | Antal linjer och pennlyft, meter streck och beräknad plottid. |
| 6 | Nedladdning | SVG, PDF och PNG. [[Mer ▾]] visar alla format. |

Nyp med två fingrar eller använd mushjulet för att zooma. Tangenterna + och − zoomar mot platsen där muspekaren är. När utsnittet är som du vill ha det trycker du på [[🔓 Lås zoom]]. Då ändras inte zoomen av misstag, men arket kan fortfarande flyttas. Tryck på knappen igen för att låsa upp. [[Hele arket]] visar hela papperet igen. Dra i skiljelinjen mellan panelen och arket för att ändra panelens bredd, och dubbelklicka på den för att få tillbaka den vanliga bredden. På mobilen står teckningen högst upp, och knappen ⇕ ändrar höjden på den. Alla inställningar ligger under varandra, som på datorn. De fem flikarna under teckningen är genvägar: [[Velg]], [[Juster]], [[Papir]], [[Form]] och [[Mer]] hoppar till var sin del, och den markerade fliken visar var du är. Verktygen på arket ligger bakom [[🛠 Verktøy]], och [[Lag]] visar lagren när teckningen har flera. Alla filformat ligger under [[⬇ Last ned]]. Siffror om plotten, sparade uppsättningar och hjälp finns under [[Mer]]. Språket byts med 🌐 under teckningen. På surfplatta finns samma flikar i panelen bredvid teckningen.

Språket kan bytas när som helst med 🌐, även inne i fönstren och i menyn där du väljer teckning. Teckningen, inställningarna och platsen du är på finns kvar. Det du själv har skrivit översätts inte.

### Enkel eller alla inställningar {#niva}

Högst upp i panelen väljer du [[🌱 Enkel]] eller [[🛠 Alle innstillinger]]. Enkel visar de viktigaste inställningarna för varje algoritm och [[Plassering på arket]] med rotation, storlek och flyttning. Teckningen är densamma, och inget går förlorat när du byter.

Algoritmerna i ”Natur” och ”Kultur och hantverk” har också [[Kom i gang]] överst: Tryck på en utgångspunkt, så ställs alla fält in åt dig. Ändra sedan det du vill. [[🛠 Alle innstillinger]] har samma fält som [[🌱 Enkel]], och alla de andra. Gillar du inte resultatet hämtar [[‹ Tilbake til det du hadde]] teckningen från innan. Knappen visas också när du använder en sparad uppsättning.

Längst ner i varje sektion står det hur många inställningar som är dolda. Tryck där för att visa dem utan att byta visning. Hittar du inte en inställning från bruksanvisningen, tryck där, sök efter den eller byt till [[🛠 Alle innstillinger]]. Tärningen kan också ändra dolda inställningar, men aldrig dem du har låst eller ändrat själv.

Förklaringarna är stängda från start. Tryck på ”?” vid namnet på en inställning för att läsa förklaringen, och tryck igen för att stänga den. Knappen ❔ högst upp öppnar eller stänger alla på en gång. Letar du efter något särskilt, skriv det i fältet [[Søk i innstillingene]]. Sökningen hittar även inställningar som är dolda.

Rutan [[Om algoritmen]] berättar också hur algoritmen används och vilka inställningar du bör prova först. Rutan öppnas bara när du trycker på den och stängs igen när du byter algoritm. Den blå knappen ”?” på teckningen förklarar knapparna där.

## Välj och justera en algoritm {#algoritme}

### Hitta rätt algoritm {#finn}

Tryck på [[Velg hva du vil tegne]] och välj ett område: [[Spiraler, kurver og 3D]], [[Geometriske mønstre]], [[Organiske mønstre]], [[Natur]], [[Kultur og håndverk]], [[Foto til tegning]], [[Kart og landskap]], [[Pensel og maling]] eller [[Tekst, kalender og lyd]]. Välj sedan en grupp, sedan en teckning och till sist en variant, till exempel arten i [[gen:skeletons]]. Teckningar utan varianter öppnas direkt. [[Åpne uten å velge]] behåller inställningarna som teckningen hade. Där det finns mycket att välja mellan finns det fler nivåer på vägen, till exempel [[Natur]] › [[Planter]] › [[Trær]] › [[gen:treeCrown]] › [[Løvtrær]], och sedan arten. Raden överst visar var du är, och [[Bytt]] tar dig tillbaka till en nivå. [[‹ Tilbake]] går ett steg tillbaka, både i översikten och ovanför teckningen. [[Vis alle i området]] visar alla grupper samlat. Tryck på bilden av den valda teckningen för att se andra i samma grupp. Sökningen hittar algoritmer efter namn eller efter vad de gör, grupper efter namn, och varianter och arter efter namn på ditt språk, på norska eller på latin. Favoriterna och de senast använda ligger under områdena. Under [[Sist brukt]] tar ✕ bort en teckning och [[Fjern alle]] tömmer listan. [[Angre]] hämtar tillbaka den. Knappen [[🏠 Hovedside]] ovanför teckningen tar dig alltid tillbaka till översikten. [Alla algoritmer](#alle) visas samlat, med exempelbilder.

| Du vill ha | Prova |
|---|---|
| En lugn, matematisk figur | [[gen:mathCurves]], [[gen:harmonograph]], [[gen:spirograph]] |
| Rosetter och band från gamla ritmaskiner | [[gen:hootNanny]], [[gen:roseEngine]], [[gen:geometricChuck]] |
| Ellipser, förstorade kopior och vågor från gamla instrument | [[gen:ellipsograph]], [[gen:pantograph]], [[gen:harmonicSynth]] |
| Ljud, vibration och vätskor som mönster | [[gen:eidophone]], [[gen:faraday]], [[gen:ferrofluid]] |
| Ett mönster som fyller arket | [[gen:truchet]], [[gen:celticKnot]], [[gen:voronoi]] |
| Ett motiv upprepat som tapet, även ditt eget | [[gen:wallpaper]] |
| Punkter ihopbundna som stjärnbilder | [[gen:starNet]] |
| Tjocka band som går över och under varandra | [[gen:noodles]] |
| Något organiskt | [[gen:flowField]], [[gen:differentialGrowth]], [[gen:phyllotaxis]] |
| Årsringar i en trädstam eller en planka | [[gen:wood]] |
| Årsringarna i en stock eller planka du har fotograferat | [[gen:wood]] |
| Ett träd efter art, eller ett träd fotograferat mot himlen | [[gen:treeCrown]] |
| Ett spindelnät, med eller utan dagg | [[gen:spiderWeb]] |
| Ett blad med alla nerver | [[gen:leafVeins]] |
| En brännässla från ett gammalt träsnitt | [[gen:nettles]] |
| En vild växt från ett gammalt träsnitt | [[gen:wildPlants]] |
| Ett ormbunksblad | [[gen:ferns]] |
| Bark från ett träd | [[gen:bark]] |
| En suckulent eller kaktus | [[gen:succulents]] |
| Undersidan av en svamp | [[gen:gills]] |
| Torra växter, flockar och frökapslar | [[gen:seedHeads]] |
| Skivor av lök och rödkål | [[gen:bulbCut]] |
| Kottar med spiraler | [[gen:cones]] |
| Sprickor i lera, is och rimfrost | [[gen:cracks]] |
| Gatsten i bågar och solfjädrar | [[gen:cobbles]] |
| Sten: gnejs, marmor och granit | [[gen:stone]] |
| Ringar, vågor och spegling i vatten | [[gen:water]] |
| En jordbävning, mätt av en riktig seismograf | [[gen:seismograph]] |
| Gångar efter barkborrar | [[gen:beetleTracks]] |
| Lav på sten | [[gen:lichen]] |
| Musslor, snäckor och nautilus | [[gen:shells]] |
| Bläck på vatten i ringar, som suminagashi | [[gen:suminagashi]] |
| Marmorerat papper med kammade vågor, solfjädrar och snirklar | [[gen:marbling]] |
| Målade ådror på dörrar, byråar och faner | [[gen:graining]] |
| Marmor målad på pelare, golv, väggar och bordsskivor | [[gen:paintedMarble]] |
| Sprickor i glasyren på vaser och fat, och i vaxet på batik | [[gen:crazing]] |
| Klisterpapper med kam, fingrar och stämplar | [[gen:pastePaper]] |
| Shibori: tyg som viks, binds och färgas | [[gen:shibori]] |
| Ett mönster av ett namn, till kort och gåvor | [[gen:nameSashiko]] |
| Bläckplumpar, stänk, dropp och vikta plumpar | [[gen:inkBlot]] |
| Fjädrar från fåglar och befjädrade dinosaurier | [[gen:feathers]] |
| Skelett, skallar och fossil | [[gen:skeletons]] |
| Sjöborrar, sanddollar och sjöliljor | [[gen:seaUrchins]] |
| Sjöstjärnor, krabbor, havskräfta, räka och alger efter gamla teckningar | [[gen:seaLife]] |
| Fåglar kalkerade från gamla trägravyrer | [[gen:birds]] |
| Räv, grävling, ekorre och andra däggdjur kalkerade från gamla trägravyrer | [[gen:mammals]] |
| Humlor, skalbaggar, skinnbagge, trollslända och spindlar kalkerade från gamla böcker | [[gen:insects]] |
| Gamla naturplanscher kalkerade från originalet | [[gen:oldPlates]] |
| Vingar från trollsländor och fjärilar | [[gen:wings]] |
| Päls från zebra, giraff, tiger och leopard | [[gen:coats]] |
| Skinn och fjäll från ormar, ödlor och fiskar | [[gen:scales]] |
| Sköldpaddsskal | [[gen:turtleShell]] |
| Bikakor, getingbon och humlebon | [[gen:combs]] |
| Koraller, från hjärnkorall till ögonkorall | [[gen:corals]] |
| Öronmaneter och andra maneter | [[gen:jellyfish]] |
| Hällristningar: skepp, djur, hjul och fotsulor | [[gen:rockArt]] |
| Gamla mynt och guldbrakteater | [[gen:coins]] |
| Karvsnitt, akantus och djur i slingor | [[gen:woodCarving]] |
| Statyer: Degas lilla dansös, Rodins Tänkaren, noshörningen framför Musée d’Orsay och fler, tecknade från riktiga skulpturer | [[gen:statues]] |
| Målningar och väggmålningar | [[gen:paintings]] |
| Portar i smidesjärn, blyinfattat glas och spets | [[gen:latticework]] |
| Ett foto som teckning | [[gen:photoSketch]], [[gen:stippling]], [[gen:crossHatching]] |
| Ett foto ritat med raka linjer | [[gen:squiggleCam]] |
| En karta över en plats du känner till | [[gen:topoContours]], [[gen:streetMap]], [[gen:circleMap]] |
| En planets bana sedd från jorden | [[gen:planetLoops]] |
| Text, brev eller kort | [[gen:textFrame]] |
| En affisch med rubrik och egna designer | [[gen:poster]] |
| Ett ordmoln eller ett mönster av ord | [[gen:wordPattern]] |
| Något att måla med pensel | [[gen:brushStrokes]], [[gen:paintFromImage]] |

### Justera med reglagen {#glidebrytere}

- Reglagen har det fina, detaljerade och de låga talen till vänster, och det grova, enkla och de höga talen till höger. Där talet är ett antal, till exempel linjer eller punkter, är det få till vänster och många till höger.
- [[Detaljnivå]] är steglös i alla verktyg som har den. Längst till vänster är alla detaljer med, och mot höger blir de gradvis färre, tills bara huvudformen är kvar. Nivåns namn står under reglaget.
- Tryck på siffran för att skriva in ett värde. Det kan också ligga utanför reglagets område.
- ⚠ under en inställning betyder att värdet gör beräkningen tung.
- ☆ vid en inställning samlar den under [[★ Favoritter]].
- [[↶ Angre]] går ett steg bakåt, ↷ går framåt igen. Ångra gäller allt du gör med teckningen, även bilden, rengöring, suddgummi, pensel, uppladdade filer och typsnitt.
- [[⟲ Nullstill]] högst upp ställer tillbaka allt till början med ett tryck: form, ram, symmetri, effekter, lager och inställningarna för teckningen. Teckningen du har valt, bilden, papperet, platsen på kartan och pennan behålls. [[↶ Angre]] hämtar tillbaka allt.
- [[⤢ Pass inn i margene]] under teckningen gör hela designen så stor den kan vara utan att något kapas vid marginalen. Är bilden förstorad eller flyttad läggs hela bilden på plats igen. [[↶ Angre]] hämtar tillbaka den gamla.

### Tärningen och seed {#seed}

Många algoritmer använder slump, och du kan styra den på två sätt:

- **Tärningen** ([[🎲 Tilfeldig design]]) ger en ny design. Varje verktyg har flera beprövade kombinationer, och tärningen väljer en av dem och varierar talen inom det som passar ihop. Blir teckningen nästan tom eller helt svart kastar programmet om av sig självt. Det du har låst med 🔒 eller ändrat själv behålls. [[Glem mine endringer]] släpper dem fria igen, utom det som är låst.
- **Seed** är talet som startar slumpen. Ett nytt tal ger en ny variant i samma stil. Samma seed och samma inställningar ger alltid exakt samma teckning.

Vissa algoritmer är ren matematik eller följer en bild. Där ändrar seed ingenting, och programmet talar om det.

### Jämför två varianter {#sammenlign}

Tryck på [[⇄ Sammenlign]] för att spara teckningen som variant A. Ändra något och tryck igen för att se A och den nya sida vid sida. Sedan väljer du vilken du vill använda.

### Lägg flera teckningar ovanpå varandra {#lagstabel}

1. Gör den första teckningen.
2. Tryck på [[+ Legg til lag oppå]] och välj en ny algoritm.
3. Tryck på ett lager i listan för att redigera det. Kryssrutan slår på och av lagret.
4. Under [[Plassering på arket]] kan varje lager flyttas, roteras och göras mindre, så att flera designer kan stå sida vid sida.

Ligger en text eller en annan teckning ovanpå ett mönster kan lagret få luft runt sig. Välj till exempel [[Luft 1.5 mm]] vid lagret i listan. Då klipps linjerna i lagren under bort nära strecken, så att texten syns tydligt.

Varje lager får ett eget lagernummer i filen och kan plottas med en egen penna. När **[[Behold forrige algoritme som lag når du bytter]]** är ikryssad läggs en ny algoritm ovanpå i stället för att ersätta den gamla.

### Tips för några algoritmer {#tips}

- **[[gen:celticKnot]]:** Välj en [[Stil]] först. Tryck på [[✂ Endre knuten]] under teckningen, och tryck på en korsning för att göra den till en vändning. Tryck en gång till för att ångra.
- **[[gen:noodles]]:** Välj en [[Stil]], till exempel [[Slanger]] eller [[Tau]]. [[Rutestørrelse (mm)]] bestämmer hur stora banden blir, och [[Lengste bånd (ruter)]] hur långt de kan växa. Välj en form under [[Form]], så håller sig banden inuti den. [[Antall linjer inni båndene]] fyller dem med linjer längs bandet, och [[Avstand fra kanten til det som er inni (mm)]] håller linjer, mönster och fyllning borta från kanten. [[Støy i kantene (%)]] gör banden ojämna. Resten av valen ligger i grupper som öppnas med ett tryck.
- **[[gen:maze]]:** Välj [[Sekskantede ruter]] eller [[Trekantede ruter]] under [[Form]] i panelen för labyrinten. Är en form som hjärta eller cirkel vald för hela teckningen byggs labyrinten inuti den. [[Tegn løsningen på eget lag]] visar vägen i en egen färg.
- **[[gen:spaceFilling]]:** Börja med få nivåer. Varje nivå gör linjen mycket längre.
- **[[gen:wood]]:** Välj [[Treslag]] och [[Detaljgrad]] först. Med [[Kreativt: fyll valgte deler med mønster]] kan du till exempel fylla bara kärnveden. Öka [[Minste avstand mellom linjene (mm)]] om bläcket flyter ihop. Med [[Snitt]] väljer du ändträ eller planka. I en planka styr [[Lengde på buene]] och [[Avstand fra margen]] katedralmönstret, och årsringarna böjer sig runt kvistarna. [[Stående årringer (skåret gjennom margen)]] ger raka linjer, och i ek och bok syns speglar. Under [[Tørkesprekker]] kan du låta årsringarna brytas, och [[Etikett med latinsk navn og antall årringer]] skriver namnet längst ned på arket.
- **[[gen:wood]] från foto:** Välj [[Leses fra et foto]] under [[Årringene kommer fra]] och ladda upp ett foto av ändträ, taget rakt uppifrån i jämnt ljus. Programmet hittar märgen, barken och årsringarna och skriver hur tydliga de är. Sitter märgen fel trycker du på [[◎ Marg]] på ritningen och trycker mitt i den. Med [[◌ Bark]] sätter du punkter precis innanför barken. Dra i [[Foto / tegning]] för att se bilden mot ritningen. Välj blå kanal under [[Les årringene i]] om de är svaga. Visar bilden en planka väljer du det under [[Bildet viser]]. Då följs årsringarna längs fibrerna, även runt kvistar. Med [[Jevne linjer langs fibrene]] blir även svaga träslag fina. Under [[Tegningen viser]] väljer du om bara fotot ska ritas eller om träet ska fortsätta i en fiktiv del. Den fiktiva delen använder årsringarnas bredder från fotot och ligger i egna lager. Dra i [[Fra virkelighet til fantasi (%)]] för att göra den vildare.
- **[[gen:treeCrown]]:** Välj [[Art]], så växer det fram ett träd med artens kronform och grenar. [[Variant av trærne]] ger ett nytt träd av samma art, och [[Fra virkelighet til fantasi (%)]] ger krullar, kanter eller en stam som skruvar sig. Med [[Legg til]] får trädet blad, rötter eller ringar i ett eget lager. Välj [[Leses fra et foto]] under [[Treet kommer fra]] för att använda din egen bild av ett träd mot ljus himmel. [[Tegn treet som]] grenverk ger ett streck per gren och kontur på stammen och passar träd utan blad. Siluett ger en sluten kontur med ljusöppningar och passar träd med blad och skärmaskin. Fyll siluetten med [[Fyll i treet]]. [[Detaljnivå]] går från bara huvudformen till alla kvistar. Under [[Tegningen viser]] kan kvistarna växa vidare, eller så kan trädet få blad, rötter eller ringar i egna lager.
- **[[gen:spiderWeb]]:** Välj [[Art]], så ritas nätet som den spindeln bygger det. [[Duggdråper]] lägger dagg på trådarna i ett eget lager, och [[Vind og slitasje]] gör hål. [[Fra virkelighet til fantasi (%)]] gör om nätet till bågar, blomma, stjärna eller virvel. Med [[Nettet kommer fra]] ett foto läses ekrar, fångsttråd och droppar från din egen bild. Ta den rakt framifrån mot mörk bakgrund. Kupolnätet är kalkerat streck för streck efter en gammal spindelbok.
- **[[gen:leafVeins]]:** De första fjorton valen i [[Art]] är äkta blad från träd, spårade från avtryck i Alois Pokornys bok från 1864: kontur och nerver är bladets egna. Med [[Nerver (alle ← → bare de bredeste)]] kommer nerverna till gradvis, från de bredaste till det finaste nätet. Bladen kan göras mindre, vridas och spegelvändas, men inte formas om. De andra bladen är beräknade och har alla valen nedan. [[Detaljnivå]] bestämmer om bara huvudnerven ritas, eller även sidonerverna, tvärnerverna och det fina nätet. Flera blad kan ligga i rader, utspridda, i en krans eller på en kvist. Med [[Bladet kommer fra]] ett foto läses nerverna i ditt eget blad. Håll bladet mot ljuset när du tar bilden. [[Ulikhet mellom de to halvdelene (% av det vanlige for arten)]] styr hur symmetriskt bladet är: 0 ger två lika halvor. [[Lokale skjevheter (% av det vanlige for arten)]] ger små fel här och där, och [[Bølger i bladet (%)]] lyfter kanten. [[Naturlige ulikheter (%)]] gör varje blad till en egen individ, och [[Gnag og hull (%)]] ger slitna blad. Med [[Fra virkelighet til fantasi (%)]] väljer du också [[Fantasien går mot]]: rullar, taggar, krusningar eller djupa flikar. Ginkgo, hästkastanj, monstera och vit näckros är också med: nerverna i ginkgo delar sig i två, och monstera får flikar och hål.
- **[[gen:nettles]]:** Varje teckning är spårad streck för streck från ett gammalt träsnitt eller trästick, och ingenting är uträknat. Välj [[Brennesle]]: brännässla eller etternässla som hel växt med rot (Leonhart Fuchs, 1542), skott med blommor, hanblomma, honblomma, blomklase, frukt eller brännhår sedda i mikroskop. [[Detaljnivå]] tar bort små, lösa grupper av streck, och nivå 3 kräver en tunn penna. Med [[Størrelse (% av arket)]] och [[Drei tegningen (°)]] placerar du teckningen. Under [[Hull mellom streker]] väljer du om små brott från trycket ska stå som de är, slutas där skanningen visar bläck, eller om linjerna ska göras sammanhängande. Förbindelserna ligger i ett eget lager. Länk till varje original står under «Om algoritmen».
- **[[gen:wildPlants]]:** Vanliga vilda växter, spårade streck för streck på samma sätt som brännässlorna. Välj [[Plante]] bland 50 teckningar: nattskatta, hästhov, ljust kungsljus, mörkt kungsljus, fläder, maskros, groblad, svartkämpar, tusensköna, ljung, smultron, kornvallmo och blåklint som hel växt (Leonhart Fuchs, 1542), eller skott av nattskatta och besksöta med blommor och bär (W. H. Fitch, 1880), eller hjortron, hönsbär, lingon, midsommarblomster, ormbär, odon, mjölke, ekorrbär, missne, teveronika, svärdslilja, vitsippa, kal stenros och gökblomster som kopparstick ur Flora Danica (1761–1771). Kopparsticken har väldigt många fina streck och kräver en tunn penna. Pappersfläckar utanför växten är borttagna. Med [[Streker]] kan «Bara kontur» väljas för dem: då ritas bara kanten av formen, med få linjer. De nyaste är omtolkade från målade planscher i C. A. M. Lindmans ”Billeder af Nordens Flora” (1901 och 1917): prästkrage, blåbär, kabbleka, vitsippa, stånds, gullris, skogsolvon, gullviva, vanlig smörblomma, blåsippa, smörbollar, akleja, harsyra, käringtand, rödklöver, hallon, stenbär, fackelblomster, liljekonvalj, myrlilja och guckusko. Under färgen ligger tryckta svarta linjer. De är följda och sammanbundna, så att pennan sällan lyfts. Den mörkaste skuggan är inte med. I väljaren är de indelade efter växtplats. [[Detaljnivå]], [[Størrelse (% av arket)]], [[Drei tegningen (°)]] och [[Hull mellom streker]] fungerar som i [[gen:nettles]]. Flädern och ljungen har väldigt många streck och tar längst tid att rita. Länk till varje original står under «Om algoritmen».
- **[[gen:ferns]]:** Ormbunkar delade i småblad och småflikar, i tolv arter. Sex arter är spårade streck för streck efter Newmans träsnitt från 1854: träjon (Dryopteris filix-mas), örnbräken (Pteridium aquilinum) med jordstam och unga skott, majbräken (Athyrium filix-femina), stensöta (Polypodium vulgare), kambräken (Struthiopteris spicant) och svartbräken (Asplenium trichomanes). Fyra är omtolkade från målade planscher hos Lindman (1917): hultbräken (Phegopteris connectilis), hjorttunga (Asplenium scolopendrium), kungsbräken (Osmunda regalis) och murruta (Asplenium ruta-muraria). De byggda versionerna av dem är borttagna ur listan. [[Hvor utrullet bregna er (%)]] rullar ihop spetsen som hos en ung ormbunke, och [[Vis undersiden med sporehoper]] ritar sporerna i ett eget lager.
- **[[gen:bark]]:** Välj träd under [[Slags tre]]. Ek och ask får åsar på längden, tall och gran får plattor och fjäll, platan får flagor, och björk, körsbär och bok får märken på tvären. [[Hvor mye barken har sprukket eller skallet av (%)]] gör trädet äldre.
- **[[gen:succulents]]:** Rosetter och klotformade kaktusar ses rakt uppifrån. [[Se planten på skrå (0° = rett ovenfra)]] lutar dem. [[Tett i et bed, i ulike størrelser]] fyller hela arket. [[Blomster (%)]] lägger blommor i ett eget lager.
- **[[gen:gills]]:** Undersidan av åtta sorters svamp, med skivor, åsar, porer eller taggar. Flyter bläcket ihop vid foten ökas [[Minste avstand mellom skivene ved stilken (mm)]]. Teckningen kan inte användas för att avgöra om en svamp är ätlig.
- **[[gen:seedHeads]]:** Välj [[Art]] och [[Antall planter]], och låt [[Vind]] böja dem. Stjälkarna är enkla streck, medan frön och kapslar är slutna former som kan fyllas. [[Når noe går foran noe annet]] avgör om det som är bakom döljs eller visas. [[Dråper]] lägger dagg eller rimfrost på ändarna. Egna foton fungerar bäst mot ljus himmel eller snö. Sädeskärven är kalkerad streck för streck efter en gammal ornamentbok.
- **[[gen:bulbCut]]:** Välj [[Snitt]]: rödkål, lök eller purjolök, delad på längden eller tvären. [[Folder (%)]] styr hur mycket bladen veckar sig, och [[Vekstpunkter i løken]] ger flera skott med ringar runt vart och ett. Flyter bläcket ihop ökar du [[Minste avstand mellom linjene (mm)]]. Med [[Snittet kommer fra]] ett foto läses lagren i ditt eget snitt. Torka av fukten och ta bilden rakt ovanifrån.
- **[[gen:cones]]:** Välj [[Art]] och dra i [[Hvor åpen kongla er (%)]]. Med 90° i [[Se kongla fra (0° = siden, 90° = stilken)]] ser du fjällen som en rosett. [[Naturlige ulikheter (%)]] gör fjällen olika, och under ”Kottens form” kan kotten böjas, öppna sig snett och tappa fjäll. [[Fantasien går mot]] ger rullar, kronblad, taggar eller en vriden kotte. [[Tegn spiralene]] visar spiralerna som korsar varandra, till exempel 8 åt ena hållet och 13 åt andra. [[Fyll i skjellene]] kan fylla varannan spiral. Egna foton fungerar bäst med en kotte mot lugn bakgrund.
- **[[gen:cracks]]:** Under [[Slags]] väljer du torr lera, is eller rimfrost på fönster. [[Ganger leira har vært våt og tørr]] ändrar korsningarna: räta vinklar första gången, sexkanter efter fler omgångar. Sätts [[Bredde på sprekkene (mm)]] till 0 ritas varje spricka som ett streck. Med [[Sprekkene kommer fra]] ett foto kan du välja om sprickorna ritas som streck eller flagorna som slutna former.
- **[[gen:cobbles]]:** Välj [[Leggemønster]] och [[Bredde på steinene (mm)]]. [[Slitte hjørner (%)]] gör stenarna gamla, och [[Gress i fugene (%)]] ger små tuvor i ett eget lager. Dra i [[Fra virkelighet til fantasi (%)]] för att låta stenarna lösas upp mot toppen. Egna foton tas rakt ovanifrån i lågt ljus från sidan.
- **[[gen:stone]]:** Under [[Slags stein]] väljer du gnejs, kvartsådror, berghäll, marmor, granit eller rullsten. I gnejs styr [[Folder (%)]] hur mycket lagren böjer sig, och [[Antall øyne av feltspat]] lägger in stora kristaller. Med [[Fyll]] får de mörka lagren ton. I egna foton av bandad sten läses gränserna mellan ljust och mörkt; för marmor väljer du ådror under [[Tegn det som er lest, som]]. Under [[Steinen sees]] kan stenen visas i mikroskop, som ett tunnslip. Välj [[Bergart i tynnslipet]], blanda mineralen själv eller rita prover av varje mineral med namn. [[Drei bordet i mikroskopet (°)]] gör några korn mörka och andra ljusa, och varje färg ligger i ett eget lager. I egna mikroskopfoton läses kornen efter färgen.
- **[[gen:water]]:** Under [[Vannet viser]] väljer du ringar efter droppar, krusningar, spegling eller ljusmönster på botten. Där ringar möts läggs vågorna ihop. I speglingen gör [[Uro i vannet (%)]] stammarna mer upplösta. Med [[Fyll]] skrafferas vågtopparna. Egna foton fungerar bäst när vattnet har tydliga ljusa och mörka fält.
- **[[gen:seismograph]]:** Välj en känd jordbävning under [[Jordskjelv]], så fungerar det även utan nät. För ett eget datum väljer du [[Seismograf]], [[Dato (UTC)]], [[Klokkeslett (UTC)]] och [[Lengde]] och trycker på [[Hent målinger]]. [[Nyeste dag]] hämtar det senaste hela dygnet som stationen har levererat, oftast några dagar gammalt, och [[Finn jordskjelv denne dagen]] visar vad som hände. Mätningarna går tillbaka till 1988. Under [[Tegnes som]] väljer du papperstrumma, rygglinjer, spiral, tre riktningar eller markens väg. Källan skrivs på arket av sig själv och bör stå kvar när teckningen delas eller säljs.
- **[[gen:beetleTracks]]:** Välj [[Slags barkbille]]. Varje art har sitt eget mönster: stjärna, promenadkäpp, mås eller solfjäder. [[Lengde på larvegangene (%)]] och [[Antall larver (%)]] gör mönstret tätare. Med nivå 4 ritas även fibrerna i veden, i ett eget lager. Egna foton tas rakt mot barken i lågt ljus från sidan.
- **[[gen:lichen]]:** Under [[Slags lav]] väljer du kartlav, ringlav eller bladlav. [[Hvor mye av steinen som er dekket (%)]] avgör om fläckarna växer ihop till en karta. [[Bredde på den svarte kanten (mm)]] gör gränserna tjockare. Slutna fläckar kan fyllas med [[Fyll]].
- **[[gen:shells]]:** Musslor och snäckor från kopparsticken i Thomas Pennants naturbok från 1777, spårade streck för streck från skanningen av originalet. Välj [[Slags skjell]], till exempel större kammussla, valthornssnäcka eller vinbergssnäcka. Tryck på [[🖼 Vis bildet]] ovanför arket för att se originalet bakom teckningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] och [[Mørke partier (som originalen ← → lysere)]] är trogna mot originalet längst till vänster. Strecken i sticket ligger mycket tätt. Med en vanlig penna, eller när skalet är litet, dras [[Luft mellom strekene (mm, alle strekene ← → færre)]] åt höger: då är ett streck bara med där det får plats. [[Ulike skjell og snegler på samme ark]] ger en samling, och [[Plassering]] lägger dem på rad eller utspridda som på en strand. Nautilusen finns inte i boken och beräknas. Egna foton fungerar bäst med ett skal mot lugn bakgrund. Källa och länkar till sidorna i boken står under [[Om algoritmen]].
- **[[gen:suminagashi]]:** Välj antal [[Steder det dryppes blekk]] och [[Blekkringer på hvert sted]]. [[Pust over vannet (%)]] böjer ringarna, och [[Drag gjennom ringene]] drar ut dem som med ett hårstrå eller en solfjäder. Ringarna korsar aldrig varandra. Välj foto under [[Ringene viser]], så blir det fler streck där bilden är mörk.
- **[[gen:marbling]]:** Välj ett namngivet mönster under [[Mønster]], till exempel nonpareil, påfågel eller snirklar. [[Størrelse på dråpene (mm)]] och [[Avstand mellom tennene i kammen (mm)]] ger grova eller fina mönster, och [[Hvor langt kammen drar fargen (%)]] gör bågarna djupare. Varje färg får ett eget lager. Under [[Mønsteret kommer fra]] kan mönstret läsas från ett foto av marmorerat papper, eller ett eget foto ritas med linjerna. [[Antall linjer i hver dråpe]] ger fler linjer och mörkare färg. Under [[Linjene i dråpene]] kan linjerna få luft mot kanten, olika antal och brus.
- **[[gen:graining]]:** Välj [[Treslag eller pynt]] och vad [[Ådringen ligger på]], till exempel en dörr, en byrå eller spegelvänt faner. [[Avstand mellom årene (mm)]] ger grov eller fin ådring, och [[Slitt kam (%)]] ger små avbrott i strecken. Under [[Ådringen kommer fra]] kan ådrorna läsas från ett foto av en ådrad yta, eller ett eget foto ritas med ådrorna.
- **[[gen:paintedMarble]]:** Välj [[Slags marmor]] och vad [[Marmoren er malt på]], till exempel pelare, ett rutigt golv eller en bordsskiva. [[Den andre marmoren]] används i socklar, ramar och varannan platta. [[Slør i bunnen (%)]] gör grunden ljusare eller mörkare. Under [[Marmoren kommer fra]] kan ådrorna läsas från ett foto av marmor, eller ett eget foto ritas i marmorn.
- **[[gen:crazing]]:** Under [[Slags]] väljer du glasyr med stora och små sprickor, raku, snöflingor eller batik. Glasyren läggs på ett fat, en skål, en kruka, en vas eller hela arket med [[Glasuren ligger på]]. [[Avstand mellom sprekkene (mm)]] och [[Fine sprekker mellom de store (%)]] bestämmer hur tätt det blir. I batik väljer du [[Figurer på stoffet]], och [[Krøllet i én retning (%)]] lägger sprickorna längs vecken. Under [[Sprekkene kommer fra]] kan sprickorna läsas från ett foto.
- **[[gen:pastePaper]]:** Välj [[Mønster]], till exempel vågor, flätverk, solfjädrar eller avdrag. [[Tenner på kammen]] och [[Avstand mellom tennene (mm)]] bestämmer hur bred kammen är, och få, breda tänder liknar fingrar. [[Stempel]] sätter figurer ovanpå, och de suddar ut det som låg under. [[Penselstrøk i bunnen]] visar klistret där kammen inte har gått. Under [[Mønsteret kommer fra]] kan spåren läsas från ett foto, eller ett eget foto ritas i mönstret.
- **[[gen:shibori]]:** Välj [[Måte]]: vikt, lindat runt en stång, bundet eller sytt. [[Størrelse på mønsteret (mm)]] är bredden på vecken eller avståndet mellan ringarna, och [[Hvor langt fargen trekker inn (%)]] bestämmer hur mycket som blir vitt. Vid vikning kan tyget klämmas med en kloss under [[Klemt med]], och [[Tegn brettene]] visar var det ska vikas. Under [[Mønsteret kommer fra]] kan mönstret läsas från ett foto av färgat tyg, eller ett eget foto styra var färgen kommer in.
- **[[gen:wallpaper]]:** Välj [[Slik gjentas motivet]]: Det finns exakt sjutton sätt, och vart och ett har ett namn som säger vad det liknar. Välj [[Flagg (viser best hva som skjer)]] under [[Motiv]] för att se hur motivet flyttas och speglas, och byt sedan till ett annat motiv, [[Egne bokstaver]] eller [[Eget design fra en fil]]. Motiv större än hundra procent klipps i kanten av sitt fält, så att strecken möts i speglarna.
- **[[gen:starNet]]:** [[Naboer hvert punkt bindes til]] avgör om det blir en öppen stjärnbild eller en tät väv. Välj var [[Punktene ligger]], och slå på [[Bind sammen alle gruppene]] om allt ska hänga ihop.
- **[[gen:nameSashiko]]:** Skriv ett [[Navn eller ord]]. Vokaler och konsonanter avgör om varje rad börjar med ett stygn eller ett mellanrum, så att namnet blir ett mönster. Namn med samma rytm får samma mönster. Välj [[Fem sting for hver bokstav (helt eget mønster)]] under [[Bokstavene leses som]] om namnet ska ha sitt eget. Med [[Eget ord på langs]] blir två namn ett mönster.
- **[[gen:squiggleCam]]:** Under [[Linjene]] väljer du [[Rette linjer der bildet er mørkt nok]] för ett rent uttryck som passar bra för kulspetspenna. [[Tegn der bildet er mørkere enn]] avgör hur mycket av bilden som kommer med, och [[Gråtoner]] hur många steg det är från ljust till mörkt.
- **[[gen:inkBlot]]:** Välj [[Slags klatt]], till exempel droppe, rinnande bläck eller vikt papper. [[Fyll i klatten]] kan följa bläckets djup, med flest streck där det är mörkt. [[Ringer rundt klatten]] och [[Mønster i bakgrunnen]] gör resten av bilden, även runt en helt vit plump. Under [[Klatten kommer fra]] läses en egen form från Krita, Procreate, papper eller foto, och [[Grense mellom blekk og papir]] bestämmer hur mycket som tas med. [[Bruk klatten som form for et annet mønster]] gör plumpen till ram för vad som helst annat.
- **[[gen:feathers]]:** Välj [[Art]], från nötskrika och kattuggla till påfågel och Microraptor. [[Tegnemåte]] väljer mellan en naturtrogen fjäder, med fanet i små tofsar och mjukt dun, och en enkel med hel kontur. [[Plassering]] lägger flera fjädrar på rad, i solfjäder, i krans eller utspridda. [[Slitasje og glipper i fanen (%)]] gör fjädern mer använd. Under [[Slags fantasi]] kan ändarna rulla sig till spiraler, eller fanet få påfågelögon.
- **[[gen:skeletons]]:** Välj [[Art]], och hela skelettet eller en del under [[Vis]]. Alla arter är spårade streck för streck från gamla planscher: åtta dinosaurier, urfågeln Archaeopteryx, en fisködla, klippduva, katt, glasögonorm, huggorm, Draco volans, groda och tre fiskar. [[Detaljnivå]] bestämmer om bara kanterna är med, eller även skuggstrecken och de kortaste strecken. [[Ytterkanten av skjelettet]] kan ritas som en sammanhängande linje. Välj olika arter på samma ark för ett ark med skallar. Skuggan är strecken från planschen, men under [[Skyggen på knoklene]] kan den också följa ljuset, som flyttas med ”☀ Ljus” på ritningen. Under [[🛠 Alle innstillinger]] kan skelettet läggas i en stenplatta, som ett fynd. [[Avtrykk av fjærene]] visar Archaeopteryx som i det kända fossilet från Berlin, med utbredda vingar och fjädrar längs stjärten. Ritningar som sparats med de äldre, uppbyggda skeletten öppnas som förut.
- **[[gen:seaUrchins]]:** Välj [[Art]]. Listan har sjöborrar, sjömöss, sanddollar och fossila sjöliljor. Sjöstjärnorna och ormstjärnorna har flyttats till [[gen:seaLife]], där de är kalkerade från riktiga teckningar. [[Pigger på skallet]] visar djuret med taggar eller som ett tomt skal. Från början är skalet utan taggar. Med [[Skyggelegging]] kan du flytta ljuset. Under [[🛠 Alle innstillinger]] kan du välja hur [[Skallet sees]], och lägga fossil i en stenplatta. Med [[Slags fantasi]] får djuren andra antal strålar, kvistar eller spiraler.
- **[[gen:seaLife]]:** Varje motiv är kalkerat streck för streck från en gammal teckning i en bok. Tagghudingarna är från Edward Forbes (1841). Algerna och de andra djuren är från William Henry Harvey (1849). Kräftdjuren är från K. Stephensen (1910). Ingenting är uträknat. Välj [[Dyr eller alge]]: sjöstjärnor, ormstjärnor, medusahuvud, ung fjäderstjärna, sjöborre, sjögurka, sjöpenna, kalkrörsmask, sex alger och nio kräftdjur: krabbtaska, simkrabba, snorkelkrabba, hövre, spindelkrabba, eremitkräfta, trollhummer, havskräfta och nordhavsräka. Namnen är de som gäller i dag, på alla språk. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] och [[Mørke partier (som originalen ← → lysere)]] är trogna mot originalet längst till vänster. Alla streck kräver en tunn penna och gott om tid. Med [[Størrelse (% av arket)]] och [[Drei tegningen (°)]] placerar du teckningen. Länk till varje original står under [[Om algoritmen]].
- **[[gen:birds]]:** Fåglar från trägravyrerna i William Yarrells fågelbok från 1800-talet, kalkerade streck för streck från skanningen av originalet. Välj [[Art]], till exempel vigg, berguv eller tofsvipa. Stäng av [[Omgivelsene i bildet]] för att rita fågeln ensam. Tryck på [[🖼 Vis bildet]] ovanför arket för att se originalet bakom teckningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] och [[Mørke partier (som originalen ← → lysere)]] är trogna mot originalet längst till vänster. Teckningarna är gjorda för en tunn penna, ungefär 0,3 mm på A4. Med en bredare penna dras [[Mørke partier (som originalen ← → lysere)]] åt höger. Källa och länk till sidan i boken står under [[Om algoritmen]].
- **[[gen:mammals]]:** Hela djur från trägravyrerna i Thomas Bells bok om däggdjur från 1874 och i Brehms djurverk (ren från 1877 och älg från 1891), kalkerade streck för streck från skanningen av originalet. Välj [[Art]]: räv, grävling, igelkott, ekorre, fälthare, skogshare, knubbsäl, utter, kronhjort, rådjur, ren eller älg. Från början ritas djuret ensamt på ren botten. Slå på [[Omgivelsene i bildet]] för att få med växter, mark och himmel, vilket ger många fler pennlyft. Tryck på [[🖼 Vis bildet]] ovanför arket för att se originalet bakom teckningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] och [[Mørke partier (som originalen ← → lysere)]] är trogna mot originalet längst till vänster. Teckningarna är gjorda för en tunn penna, ungefär 0,3 mm på A4. Med en bredare penna dras [[Mørke partier (som originalen ← → lysere)]] åt höger. Källa och länk till sidan i boken står under [[Om algoritmen]].
- **[[gen:insects]]:** Hela djur från böcker från 1800-talet: skalbaggar från Spry och Shuckard, humlor och trollslända från Shuckard och Brehm, och spindlar från Brehm och Blackwall, kalkerade streck för streck från skanningen av originalet. Välj [[Art]]. Listan har humlor, skalbaggar, eldlus, trollslända och spindlar, och större och mindre husspindel är var sin art. Några av originalen är handkolorerade. Där är bara trycket med, inte färgen. Tryck på [[🖼 Vis bildet]] ovanför arket för att se originalet bakom teckningen. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] och [[Mørke partier (som originalen ← → lysere)]] är trogna mot originalet längst till vänster. Teckningarna är gjorda för en tunn penna, ungefär 0,3 mm på A4. Med en bredare penna dras [[Mørke partier (som originalen ← → lysere)]] åt höger. Källa och länk till sidan i boken står under [[Om algoritmen]].
- **[[gen:oldPlates]]:** Teckningar från gamla naturhistoriska planscher som är fria från upphovsrätt: fiskar från Bloch, tolv fiskar från Cornwall hos John Ray och ett fågelskelett från Eyton. Strecken är kalkerade från skanningen av originalet, streck för streck, och ingenting är omritat. Välj [[Motiv fra plansjen]]. Motivet har dagens namn och dagens latinska namn. Namnet som står på planschen finns i källförteckningen. Tryck på [[🖼 Vis bildet]] ovanför arket för att se originalet bakom teckningen. Tre reglage bestämmer hur nära originalet teckningen håller sig, och längst till vänster är alla tre trogna mot det. [[Sammenheng (som originalen ← → mest sammenhengende)]] sluter små hål, fäster lösa ändar och jämnar strecken. [[Detaljer (alle strekene ← → bare de store linjene)]] tar bort de minsta strecken först. [[Mørke partier (som originalen ← → lysere)]] tunnar ut där strecken ligger tätast. [[Ferdig valg]] ställer in alla tre på en gång. Förbindelserna över hål ligger i ett eget lager, så de kan ritas med egen penna eller tas bort. Vill du ha en friare prägel väljer du en hand under [[Håndtegnet uttrykk]]. Källa och länk till hela planschen står under [[Om algoritmen]].
- **[[gen:wings]]:** Välj [[Art]], och under [[Vis]] om du vill ha hela djuret eller bara en vinge. De stora ribborna är fasta för arten, medan de små cellerna blir nya för varje [[Variant av vingene]], som de är i naturen. [[Størrelse på cellene i vingenettet (%) (fin ← → grov)]] gör nätet finare eller grövre. Med arten Dione ritas vingribborna streck för streck efter en teckning från 1898.
- **[[gen:coats]]:** Välj [[Dyr]]. Mönstret ritas med små hår som följer pälsen, eller som kontur under [[Mønsteret tegnes med]]. [[Størrelse på mønsteret (mm)]] styr fläckarna och ränderna, och [[Avstand mellom hårene (mm)]] hur tätt det blir. Många hår tar lång tid att plotta.
- **[[gen:scales]]:** Välj [[Art]]. Under [[Vis]] kan ormarna ligga hoprullade eller slingra sig hela, eller visas som skinn över arket. Fiskar och ödlor visas som skinn. Med [[Skyggelegging]] får fjällen djup.
- **[[gen:turtleShell]]:** Välj [[Art]], eller en samling. Varje platta har ringar efter hur den har vuxit, och [[Avstand mellom vekstringene (mm)]] bestämmer hur tätt de ligger. Höger och vänster sida blir aldrig helt lika.
- **[[gen:combs]]:** Välj [[Slags bol]]. I bikakan ligger ynglet i mitten, sedan pollen och sedan honung. [[Celler med innhold (%)]] på 0 ger en tom kaka. Under [[🛠 Alle innstillinger]] styr [[Andel store celler (%)]] hur många femkantiga och sjukantiga celler det blir.
- **[[gen:corals]]:** Välj [[Slags korall]] och [[Størrelse på daler, kopper og greiner (mm)]]. Hjärnkorall, stjärnkorall och svampkorall är runda, medan hjorthornskorall, havssolfjäder och ögonkorall växer uppåt. [[Hvor tett den vokser (%)]] ger fler grenar eller koppar.
- **[[gen:jellyfish]]:** Varje manet är kalkerad streck för streck från en gammal pennteckning i «Nordisches Plankton» (1903 och 1906). Ingenting är uträknat. Välj [[Manet]]: öronmanet från sidan eller underifrån, röd brännmanet ovanifrån, lungmanet, Periphylla periphylla (norska: kronemanet) eller ett ungt havskrusbär. [[Sammenheng (som originalen ← → mest sammenhengende)]], [[Detaljer (alle strekene ← → bare de store linjene)]] och [[Mørke partier (som originalen ← → lysere)]] är trogna mot originalet längst till vänster. Åt höger stängs små luckor från trycket, och förbindelserna ligger i ett eget lager. Med [[Størrelse (% av arket)]] och [[Drei maneten (°)]] placerar du teckningen. Källa och länk till varje original står under [[Om algoritmen]].
- **[[gen:rockArt]]:** Välj [[Motiv]]: bronsålderns bönder, stenålderns jägare, en figur ensam, eller hällen vid Tegneby i Tanum, som är kalkerad kant för kant efter Oscar Montelius avritning från 1906 och står som den står på hällen. Under [[Slik er de laget]] väljer du huggen, kontur, en linje per fåra eller målad med rött. [[Slitasje (%)]] låter väder och vind ta delar av figurerna, och [[Slags fantasi]] ger spiraler, upprepade konturer eller skepp med ben. Med ett foto väljer du [[Fotoet viser]]: i sidoljus blir varje fåra en linje, och målade figurer läses som ytor. Hällristningar är skyddade, så gå inte på dem och använd inte krita.
- **[[gen:coins]]:** Välj [[Type]], och skriv din egen [[Tekst rundt kanten]]. [[Bord rundt motivet]] ger pärlor, tvinnat snöre eller stämplade trianglar. Under [[🛠 Alle innstillinger]] kan du slita mynten, dela dem i två eller fyra och vrida dem. Har du ett foto av ett mynt väljer du under [[Formene tegnes som]] om du vill ha konturer eller en linje längs mitten.
- **[[gen:woodCarving]]:** Välj [[Slags skjæring]]. Karvsnitt kan ligga på en bräda, ett långt mangelbräde eller ett runt lock, valt under [[Form på treet]]. [[Størrelse på mønsteret (mm)]] bestämmer hur många rosetter eller spiraler som får plats. [[Slags fantasi]] speglar mönstret som i ett kalejdoskop, virvlar det eller får träet att bölja. Två akantusrankor är kalkerade streck för streck efter en gammal ornamentbok. Två djur i slingor är spårade efter Salins bok om germansk djurornamentik (1904).
- **[[gen:statues]]:** Välj [[Statue]]: var och en är tecknad från ett fritt foto av en riktig skulptur, och källorna står under «Om algoritmen». Välj sedan hur den [[Tegnes med]]: gravyr där linjerna följer formen, vågor, vågräta skivor eller prickar. Ljus och skugga är som i fotot. [[Detaljnivå]] lägger till fler linjeriktningar i skuggan och de fina dragen. Under [[🛠 Alle innstillinger]] finns [[Speilvend statuen]] och en nisch som bakgrund. Ditt eget foto av en staty tecknas på samma sätt. Under «Gå vidare från den spårade teckningen» väljer du om [[Hull mellom streker]] ska stängas, ett [[Håndtegnet uttrykk]], ett utsnitt med [[Utsnitt: forstørr (%)]] och om du vill [[Legg til eget lys]].
- **[[gen:paintings]]:** Välj [[Motiv]] och [[Slik er det malt]]. Varje färg får sitt eget lager, och [[Antall farger]] bestämmer hur många pennor du behöver. Rita den ljusaste först. Välj konturer och slutna fält för färgläggning, och lägg en [[Border rundt bildet]]. [[Sprekker og avflassing (%)]] gör väggmålningen gammal. En målning är skyddad till 70 år efter att konstnären dog, så använd egna bilder eller målningar som är fria från skydd.
- **[[gen:latticework]]:** Välj [[Type]] och [[Størrelse på feltene (mm)]]. Slå på [[Fyll]], så får varje glasfärg sitt eget lager, och [[Felt uten farge (%)]] lämnar några rutor klara. [[Rammeverket tegnes som]] ger kontur, en linje eller mörkt bly. [[Slags fantasi]] får gallret att virvla, bölja eller få blad. Ett foto av ett fönster blir bäst inifrån i dagsljus.
- **Latinska namn:** I naturverktygen står det latinska namnet inom parentes efter artens namn, till exempel ”Betula pendula” efter björken. Är valet ett helt släkte eller en grupp står namnet på det. Några val är för breda för att ha ett enda namn, till exempel tistel och hjärnkorall.
- **Ljus och skugga i naturmönstren:** Tryck på ”☀ Ljus” på teckningen och dra solen dit ljuset ska komma ifrån. Nära mitten står ljuset högt, och längs cirkeln är det lågt. Skuggan får ett eget lager. Den fungerar för musslor och snäckor, fjädrar, skelett, sjöborrar och sjöstjärnor, kottar, vinterståndare, lök och kål, gatsten, rullsten, torr lera, barkborrespår, lav, blad, träd, ringar och krusningar i vatten, och för egna foton av de flesta av dem.
- **[[gen:moire]]:** Börja med en av uppsättningarna under ”Kom igång”; alla 25 har en liten bild i väljaren. Ett moirémönster uppstår när två täta mönster som är nästan lika ligger ovanpå varandra. Välj [[Mønster]] för lager 1 och ett annat i [[Mønster i lag 2]], till exempel strålar över cirklar. [[Som lag 1]] ger samma mönster i båda. Ju mindre vinkeln är, desto större blir ränderna, så ändra [[Rotasjon per lag (°)]] lite i taget. Gruppen [[Bare lag 2]] har lagrets egna inställningar: avstånd, vinkel, placering och spegling. Låt det vara ungefär lika långt mellan linjerna i alla lager, och minst två till tre gånger pennbredden, så att papperet syns mellan strecken. Mönster med många små figurer tar lång tid att plotta.
- **[[gen:harmonograph]]:** Välj [[Twin-elliptisk (en pendel under en pendel)]] under [[Pendler]] för att få öglor som en rosett. Små ändringar i stämningen ger helt nya figurer. Under [[Flere bevegelser]] kan utslaget våga, svängningen gå på sned och frekvensen glida. Där kan också svängningsplanet vrida sig, pendlarna turas om och arket glida under pennan. Använd en i taget först.
- **[[gen:hootNanny]]:** Varje maskin har samma delar som den riktiga. Byt [[Tenner på hjul 1]] och [[Tenner på hjul 2]] för att få en ny figur. Vissa kugghjul behöver många varv innan linjen sluts. Öka [[Flest runder]] om linjen slutar för tidigt.
- **[[gen:roseEngine]]:** Välj [[Kamhjul]] först, och dra sedan i [[Bølger på kamhjulet]]. [[Rosetten vris]] avgör om ringarna bildar rutmönster, virvel eller bågar.
- **[[gen:tideMachine]]:** Välj [[Slags tidevann]] och [[Fra dato (år-måned-dag)]]. Med [[Et ekte sted i Norge]] väljer du [[Sted]], från Oslo till Svalbard. De andra valen är exempel. Använd aldrig teckningen till sjöss.
- **[[gen:eidophone]]:** Skriv [[Toner]] som A4 C5 E5, eller välj [[Leses fra lyden]] och ladda upp ett ljud. Höga toner ger fler blad.
- **[[gen:sandTable]]:** Hela teckningen är en enda linje utan pennlyft. Öka [[Avstand mellom sporene (mm)]] om mitten blir för mörk.
- **[[gen:landscape]] och de andra påhittade världarna:** Byt seed tills du gillar platsen. Justera sedan detaljerna.
- **[[gen:physarum]] och [[gen:reactionDiffusion]]:** Tar tid att beräkna. Hitta uttrycket med låg detalj, och öka detaljen till sist.
- **[[gen:jigsaw]] och [[gen:calendar]]:** Kan läggas som lager ovanpå en annan design.
- **[[gen:jigsaw]]:** Välj en form under [[Form]] så följer bitarna formen: formens kant blir pusslets kant, och flera former ger flera pussel. Om du vrider, flyttar eller skalar själva designen klipps det rektangulära pusslet av formen i stället. Använd därför inställningarna för formen när du vill vrida och flytta den.
- **[[gen:calendar]]:** Välj en [[Oppsett]], till exempel [[Rund årskalender]] eller [[Ukeplan]], och en [[Kant rundt kalenderen]]. En egen design läggs in i [[Design i kalenderen]] som SVG-fil eller som en sparad uppsättning (JSON). Under [[Plass til et design]] väljer du var den ska stå. Utan fil är fältet tomt, så att du kan rita i det för hand. Bygger designen på ett foto eller en karta måste den läsas in som SVG.
- **[[gen:poster]]:** Välj en [[Oppsett]], och skriv [[Overskrift (flere linjer går fint)]] och texten under. Tryck på [[🖼 Lag plakat av tegningen]] för att sätta in teckningen du har på arket i affischen; det fungerar också när den bygger på ett foto eller en karta. I [[Design i plakaten]] lägger du till fler, som SVG-filer från andra projekt eller sparade uppsättningar (JSON), upp till sex totalt. Utan design får affischen ett färdigt motiv. Stora ark väljer du under [[Format]].

## Från bild till teckning {#bilde}

{{shot:image}}

1. Välj området [[Foto til tegning]] och en algoritm.
2. Tryck på fältet under [[Bilde]] och välj en bild, eller dra dit bilden. Den senaste bilden sparas på din enhet.
3. Tryck på [[✨ Foreslå innstillinger ut fra bildet]]. Programmet läser bilden och ställer in lämpliga startvärden. Under knappen står det varför, och vilka andra algoritmer som också passar. Är bilden en linjeteckning ritas bara strecken, utan skraffering över dem. Är bilden ett gammalt tryck med korn, jämnas kornen ut till toner först. Är motivet nästan lika ljust som papperet tas ribbor, veck och konturer fram med [[Lokal kontrast]]. Inställningar som du har låst ändras inte.
4. Finjustera med reglagen.
5. Zooma in och titta på strecken, och kontrollera plottiden högst upp.
6. Ladda ner SVG.

### Välj algoritm efter bilden {#bildevalg}

| Din bild | Algoritmer som passar | Undvik |
|---|---|---|
| Streckteckning, gravyr eller handstil | [[gen:centerline]] | Oskarpa foton och brus |
| Text: boksida, gotisk skrift, skärmbild | [[gen:textImage]] | Bilder där motivet är mer än text |
| Porträtt eller motiv mitt i bilden | [[gen:photoSketch]], [[gen:spiralPortrait]], [[gen:concentricRings]] | Små detaljer långt från mitten |
| Tydligt ljus och skugga | [[gen:stippling]], [[gen:halftone]], [[gen:tspArt]] | Grå bakgrund med mycket struktur |
| Stort, tydligt motiv till ett mönster | [[gen:photoTiles]] | Oro i hela bilden |
| Mjuka övergångar | [[gen:crossHatching]], [[gen:flowHatching]], [[gen:imageFlow]] | Platta, grå bilder |
| Tydliga färgytor eller logotyp | [[gen:vectorize]], [[gen:connectedSketch]] | Många nästan lika färger |
| Enkelt motiv med mörka konturer | [[gen:stringArt]], [[gen:greedyLines]] | Många små detaljer |
| Ett tydligt motiv med klara färger | [[gen:crossStitch]] | Detaljrika foton |

Du kan också låta programmet välja åt dig: tryck på ”📷 Ladda upp en bild” överst i översikten ”Vad vill du rita?”. Då visas de verktyg som passar bilden bäst, med ett kort skäl under varje. Välj ett och se bilden ritad. Bilden följer med när du går tillbaka till översikten och provar ett annat.

### Färglägg ett foto i flera lager {#fargelag}

Ett foto kan bli en exakt streckteckning med lösa färger under, ett lager per färg.

1. Välj [[gen:preciseLines]] och läs in bilden.
2. Välj [[Antall fargelag]] och tryck på [[Bygg bildet i lag]]. Lagren du hade tidigare ersätts. [[↶ Angre]] hämtar tillbaka dem.
3. Tryck på ett lager i listan för att ändra dess inställningar. Färgrutan bredvid namnet byter lagrets färg, och ↺ hämtar tillbaka färgen från bilden.
4. Använd ▲ och ▼ för att ändra ordningen. Lagret längst ner i listan ritas sist och ligger överst på papperet.

| Du vill ha | Ändra detta |
|---|---|
| Fler eller färre detaljer i strecket | [[Detaljer (mange ← → få)|short]] och [[Fineste detalj (fin ← → grov; mm)]] |
| Lösare eller stramare färg | [[Hvor løst det fargelegges (presist ← → løst)]] |
| Tätare färg | [[Avstand mellom strøkene (mm)]] |
| Färg som ligger lite bredvid strecket | [[Forskyv fargen sidelengs (mm)]] |

Ett skarpt foto med jämn bakgrund ger bäst resultat. Plotta ljusa färger först och strecket sist.

Är bilden en teckning med streck på papper, läses den som en teckning: [[gen:preciseLines]] följer mitten av varje streck, så att det blir en linje per streck, och [[gen:colorLayer]] fyller bara strecken och de svarta partierna. Papperet inne i figuren lämnas öppet. Under [[Hva linjene følger]] väljer du själv mellan mitten av strecken, konturen av strecken och kanterna i ett foto.

### Rita ett foto med fyra tryckfärger {#trykkfarger}

Fyra pennor kan blanda alla färger i bilden, som en tidning gör: cyan, magenta, gul och svart.

1. Välj [[gen:crossHatching]], [[gen:squiggleCam]], [[gen:spiralPortrait]], [[gen:halftone]] eller [[gen:photoTiles]], och ladda bilden.
2. Välj [[CMYK: fire penner (cyan, magenta, gul, sort)]] under [[Farger]]. Har du bara två pennor väljer du [[Sort + én farge]].
3. Justera [[Farger: styrke]] och [[Sort: styrke]] tills bilden ser rätt ut.
4. Plotta gult först, sedan cyan och magenta, och svart sist. Varje färg är ett eget lager.

I [[gen:photoTiles]] väljer du [[Stil]]: rutor som blir mindre där bilden har detaljer, eller plattor med linjer som hänger ihop.

### Gör korsstygn i färger från bilden {#korssting}

Bilden blir till kors som i broderi, med ett lager per färg. Varje färg kan ha sin egen penna.

1. Välj [[gen:crossStitch]] och läs in bilden.
2. Välj [[Antall farger fra bildet (lag)]]. Färgerna hämtas från bilden, och var och en kan bytas under pennfärger.
3. Dra i [[Forstør bildet (ganger)]] om motivet är litet. Med [[Flytt bildet]] drar du det på plats på arket, och [[Vis hele bildet]] går tillbaka.
4. Välj [[Størrelse på kryssene (mm)]] och [[Avstand mellom kryssene (mm)]]. Vid 0 möts korsen i samma punkt.

| Du vill ha | Ändra detta |
|---|---|
| Fler detaljer | Mindre [[Størrelse på kryssene (mm)]] eller större [[Forstør bildet (ganger)]] |
| Mer luft och snabbare plottning | [[Avstand mellom kryssene (mm)]] |
| Färre lösa kors | [[Fjern enslige sting (minste gruppe, antall sting)]] |
| Halva och dubbla kors efter ljuset | [[Kryssene i hver farge]] |
| En penna | [[Farger]]: [[Én farge, etter lys og mørke]] |

### Förbered bilden {#bildeklar}

Öppna [[Bildejustering (beskjæring, bakgrunn, tone …)]] under bilden.

- **Beskär** till motivet så att det fyller arket.
- **Bakgrund:** [[Fjern bakgrunn (papirtone, skygger)]] hjälper när bakgrunden är ljus och jämn.
- **Ton:** Mörka områden får många streck. Är teckningen för mörk, öka [[Hvitpunkt: så mye av det lyseste blir helt hvitt|short]]. Är den för blek, öka [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]].
- **Detaljer:** [[Lokal kontrast]] tar fram veck, ribbor och konturer i ljusa och mörka delar. Använd den när ljusa delar av motivet försvinner eller när mörka delar blir en jämn yta.
- **Kontroll:** Knappen [[🖼 Vis bildet]] vid teckningen slår på och av fotot bakom strecken. Det gör även [[Vis bildet under (kun skjerm)]] i inställningarna. Teckningen ändras inte, och fotot kommer inte med i SVG-filen.
- **Invertering** ger vita streck på svart papper. Använd då en vit gelpenna eller någon annan täckande penna.
- **Ta bort:** [[✕ Fjern bildet]] tar bort bilden från arket och från lagringen på enheten. Din bildfil rörs inte.

### Räta upp ett snett foto {#rettopp}

Är fotot taget snett, tryck på [[📐 Rett opp bildet …]] under bilden. Punkterna sätts på fotot, och resultatet visas bredvid.

1. Välj [[Hva skal rettes opp?]]. [[Skjev flate: sett fire hjørner]] passar för boksidor, ramar och golv. [[Rund ting sett fra siden: sett en oval]] passar för fat, mynt och skålgropar.
2. Dra punkterna på plats. En lupp visar stället under fingret. Piltangenterna flyttar den valda punkten lite i taget.
3. Tryck på [[Bruk bildet]]. Alla bildalgoritmer använder nu den uppriktade bilden. [[Hent originalbildet]] går tillbaka.

Höjd och bredd räknas ut från perspektivet. Är bilden beskuren kan förhållandet bli lite fel. Rätta det då med [[Høyde i forhold til bredde (%)]] under [[🛠 Alle innstillinger]].

Där finns också:

- [[Buet flate: sett ni punkter]] för en berghäll eller en vägg som buktar lite.
- [[Vase eller søyle: brett ut mønsteret]] gör mönstret runt en vas platt.
- [[Kanten brettet ut til en rett frise]] gör kanten på ett fat till en rak bård. [[Rett bord: legg den i en ring]] gör tvärtom.
- [[Dybde på skålen (°)]] och [[Sett midten for seg]] ger riktigare form på djupa skålar och närbilder.

Varje sätt har en testbild, så att det kan provas utan eget foto. Räta upp bilden innan du använder suddgummi eller pensel, för de börjar om.

### Rensa en bild {#rensbilde}

Är bilden från en bok, bakom glas eller blekt, tryck på [[🧽 Rens bildet …]] under bilden. Programmet föreslår vad för slags bild det är.

- [[Fra en bok eller trykksak]] jämnar ut tryckpunkterna och gör papperet vitt.
- [[Bak glass eller av noe blankt]] fyller vita fläckar av ljus med färgen runt om. Det som låg under kan inte tas fram.
- [[Svakt, falmet eller tåkete]] lyfter kontrasten.

Under bilderna visas ett utsnitt i full storlek, före och efter. Tryck på fotot för att se ett annat ställe. Rensningen kan användas tillsammans med uppriktning. Under [[🛠 Alle innstillinger]] kan varje steg styras för sig.

### Ta bort något från bilden {#viskelaer}

Tryck på [[Viskelær]] under teckningen och måla över det som ska bort. [[Gjenopprett]] målar tillbaka det. [[⤡ Krymp til det som er igjen]] beskär bilden till motivet. Tryck på [[✓ Ferdig]] när du är klar. Teckningen beräknas på nytt från den suddade bilden.

[[✂ Fjern bakgrunn]] hittar motivet själv och suddar bort allt runt det, även ram och text. Det fungerar bäst när bakgrunden är lugn och jämn, som papper, en vägg eller en duk. Tryck en gång till för att få tillbaka bakgrunden, eller rätta resultatet med [[Viskelær]] och [[Gjenopprett]]. Har något ljust i motivet försvunnit drar du [[Behold lyse partier]] åt höger. Är för mycket av bakgrunden kvar drar du åt vänster. Bilden stannar på enheten.

Vill du ta bort streck i själva teckningen, använd [[Visk linjer]] eller [[Fjern hele linjer]] i en algoritm utan bild. Det du har suddat bort följer motivet när du byter pappersformat, vänder arket eller flyttar, skalar och roterar designen.

### Flytta noder {#noder}

Möts linjerna inte som de ska, tryck på [[✥ Flytt noder]] under teckningen och zooma in. Det fungerar i alla algoritmer.

- **För hand:** Dra en nod dit den ska. Den fäster vid noder och linjer i närheten när [[🧲 Fest]] är på. Med [[🔗 Flytt sammen]] följer alla linjer som möts där med. Tryck på en nod eller linje för att använda [[＋ Ny node]], [[✕ Slett node]] och [[✂ Del linjen]].
- **Halvautomatiskt:** [[✨ Finn feil]] sätter en ring runt ändar som inte når fram, spridda korsningar, krokar och stumpar. Tryck på en ring för att rätta den.
- **Automatiskt:** [[Rett alle]] rättar alla ringar på en gång. [[Rekkevidde]] anger hur nära något måste ligga för att höra ihop.

Ändringarna följer med i sparade uppsättningar. Bestäm storlek och placering först: finns noden inte längre när du ändrar en inställning, väntar ändringen tills linjen finns där igen. I knutar och vävar är öppningarna gjorda med avsikt, så där bör du inte rätta alla.

### Lyft fram eller dämpa ett område {#tone}

Blir ett område nästan tomt, eller för tätt, kan du måla på det:

- [[✚ Forsterk]] ger fler streck eller prickar där du målar.
- [[− Demp]] ger färre.
- [[○ Fjern maling]] tar bort det du har målat.

Algoritmen ritar området på nytt i samma stil som resten. Ställ in [[Størrelse]], [[Styrke]] och [[Myk kant]] längst ner. På iPad målar Apple Pencil direkt, medan två fingrar zoomar och flyttar. Det målade följer med när du byter algoritm, men försvinner när du laddar in en ny bild. I [[gen:centerline]] och [[gen:imageTopography]] har verktyget liten verkan.

### Mittlinje: streckteckningar och gravyrer {#midtlinje}

[[gen:centerline]] lägger en linje mitt i varje streck. Välj [[Bildetype]] först, till exempel ren streckteckning, foto av boksida eller kopparstick. Algoritmen kan också lägga ny skuggning på ett eget lager:

- Välj skuggning eller korsskuggning under [[Skravering]].
- [[Mengde skravering]] och [[Tonekontrast]] bestämmer hur mörkt det blir.
- [[Vinkelvariasjon (°)|short]], [[Håndskjelving (mm)|short]] och [[Bue i strøkene]] gör skuggningen mer handritad. Med värdet 0 blir den jämn och mekanisk.

Korta streck som hör till ett mönster kommer med även om de är kortare än [[Min. linjelengde (mm)|short]]. Prickar och damm som ligger ensamma tas bort. Ta bort bocken vid [[Behold korte streker nær andre (fjern bare de løse)]] för att ta bort allt som är kortare än gränsen.

### Kolteckning turvis med plottern {#kulltegning}

[[gen:charcoalGuide]] gör om en bild till tunna blyertsstreck. Varje streck står för ett tjockt kolstreck som du ritar över för hand. Siffran vid strecket är tonen: 1 är ljusast, och den högsta är mörkast.

1. Prova kolstiftet på ett löst ark, och ställ in [[Bredeste kullstrek (mm)|short]] och [[Smaleste kullstrek (mm)|short]] efter det du mäter.
2. Välj [[Antall toner eller farger]]. Med [[Fargede kritt (farger fra bildet)]] är varje siffra en färg. Med [[Detaljer fra bildet (mange ← → få)|short]] väljer du hur mycket av ögon, kanter och mönster som kommer med. Fler detaljer ger fler små streck.
3. Välj [[Antall grupper]]. De minsta strecken kommer först, och strecken i en grupp ligger så långt från varandra som det finns plats för. Listan i panelen visar avståndet. Fler grupper ger mer luft.
4. Växla mellan [[● Kulltegningen]], [[✎ Strekene under]] och [[◐ Begge]] under teckningen. Tryck [[▶ Tur for tur]] för att se hur ni turas om.
5. Ladda ner SVG. Varje grupp är ett eget lager. Plotta lager 1, fyll strecken med kol, och plotta nästa lager på samma ark. Låt arket ligga fast tills alla grupper är klara.

Kolet visas bara på skärmen. Filen har bara blyertsstrecken. [[Pause før hver gruppe]] fungerar i AxiDraw-tillägget. Prova den på ett löst ark om du använder en annan plotter.

### En sammanhängande linje {#sammenhengende}

[[gen:connectedSketch]] gör varje färg i bilden till ett lager där alla streck hänger ihop. Det passar för linjebroderi och för plottning nästan utan pennlyft.

1. Välj [[Antall farger fra bildet (lag)]]. Den ljusaste färgen räknas som papper.
2. Ställ in [[Minste avstand mellom linjene, i mørke områder (mm)|short]] så att mörka områden inte blir för täta, och [[Største avstand mellom linjene, i lyse områder (mm)|short]] så att även ljusa områden får linjer.
3. Välj under [[Trådene går]] om trådarna mellan färgfläckarna ska följa konturerna, gå dolda under mörkare färger eller ta den kortaste vägen.
4. Tryck på [[🧵 Tråder]] under teckningen för att se trådarna streckade, med längd. Tryck på en tråd för att välja den, eller dra den dit den ska gå. Du kan också koppla den till en annan fläck eller ta bort den.
5. Vill du ha med mer av bilden, tryck på ”Fina detaljer” eller ”Mycket fina detaljer” överst i inställningarna. Justera sedan med [[Fine streker fra bildet (alle ← → ingen)|short]], [[Linjene følger lys og skygge i klatten]] och [[Detalj (fin ← → grov; mm per rute)|short]]. Fina detaljer ger mycket mer streck, så använd en tunn penna och räkna med längre plottningstid.

Panelen visar om varje lager är en sammanhängande linje. Resultatet laddas ner som SVG. Vill du ha hela bilden som en linje utan korsningar, använd [[gen:tspArt]].

I [[gen:tspArt]] bestämmer [[Finhet (fin ← → grov; mm mellom linjene i det mørkeste)|short]] hur tätt linjen ligger. Omkring 1,5 gånger pennans bredd passar ofta. [[Kanter og detaljer (tydelige ← → som ellers)|short]] lyfter fram ögon och konturer. Med [[✚ Forsterk]] och [[− Demp]] överst i inställningarna målar du delar av teckningen starkare eller svagare. Resten behåller sin täthet. Bilden blir en hel linje som går runt de vita partierna. Helt lösa delar binds ihop där det vita är smalast. [[Utjevning (kantete ← → myk)|short]] gör linjen kantig eller mjuk. Vill du hellre ha flera linjer eller lyfta pennan över det vita väljer du det i [[Antall linjer]].

## Kartor och turer {#kart}

### Gör en karta {#kartlag}

1. Välj området [[Kart og landskap]] och en kartalgoritm.
2. Välj en plats under [[Område]] i sektionen [[Kart]]. Till de färdiga områdena följer höjddata, vägar, vatten, byggnader, natur och ortnamn med.
3. Under [[Tekst på kartet]] skriver du din egen rubrik och väljer hur många ortnamn som visas. Öppna [[Målestokk, form og pynt]] för skala, form och skalstock.
4. Vill du ha en annan plats, se [Karta över en annan plats](#andresteder).

**Redigera ortnamnen:** Välj [[De viktigste]], [[Flere]] eller [[Alle]] under [[Stedsnavn på kartet]]. Då kan du dra ett namn i teckningen för att flytta det, och skriva om, ta bort eller lägga till namn under [[Rediger stedsnavnene]]. Källan till namnen är OpenStreetMap, och den står på kartan.

| Karta | Data den behöver |
|---|---|
| [[gen:topoContours]], [[gen:terrainJoy]], [[gen:reliefMap]], [[gen:riverMap]] | Höjddata, följer med de färdiga områdena |
| [[gen:streetMap]], [[gen:figureGround]], [[gen:mapFill]] | Gatudata, följer med de färdiga områdena |
| [[gen:gpxTrack]] | En GPX-fil från en tur |
| [[gen:qgisMap]] | Ett eller flera lager från QGIS |
| [[gen:orienteeringMap]] | Höjddata och gatudata, följer med de färdiga områdena |
| [[gen:seaChart]] | Ett kustområde. Inte för navigering |
| [[gen:worldMap]] | Ingenting, allt följer med |

### Zooma in, och välj vad kartan visar {#kartinnhold}

**Fyll hela arket:** Tryck på [[🔍 Fyll arket med stedet]] i sektionen [[Kart]]. Ön på kartan blir så stor som det finns plats för. Med [[👆 Pek ut noe i kartet]] trycker du på en sjö, skog, park eller byggnad, och den fyller arket. [[↺ Hele området]] går tillbaka.

**Ta bort eller ändra det som är ritat:** I [[gen:orienteeringMap]] har allt sin egen inställning. Stäng av [[Fyll i havet (blå bakgrunn)]] för att få bort de blå strecken. Under skog, öppen mark, snår, myr, vatten och byggnader väljer du [[Mønster]], till exempel streck, prickar eller sashiko. De blå lodräta strecken är nordlinjer. Sätt [[Nordlinjer (mm mellom, 0 = av)]] till 0 för att få bort dem.

Skogen visas med små träd. Vill du ha den vit, som på vanliga orienteringskartor, stänger du av [[Skog (trær)]]. Mönster kan också väljas i [[gen:coastline]], [[gen:seaChart]] och [[gen:circleMap]].

### Karta över en annan plats {#andresteder}

Du kan göra en karta över vilken plats som helst i Norge, Sverige och Danmark. Du behöver inget konto, men datorn måste vara på nätet. Så gör du med Råbjerg Mile, den stora vandrande dynen på norra Jylland:

1. Välj området [[Kart og landskap]] och teckningen [[gen:topoContours]].
2. Hitta sökfältet [[Søk etter et annet sted]] i sektionen [[Kart]], direkt under [[Område]].
3. Skriv `Råbjerg Mile` i sökfältet, tryck på [[Søk]] och välj träffen i listan.
4. Vänta några sekunder. Höjddata, vägar, vatten, byggnader, natur och ortnamn hämtas av sig själva.
5. Justera [[Radius (km)]] tills platsen fyller arket. Går du långt utanför det som är hämtat hämtas nya data av sig själva.
6. Byt gärna till [[gen:streetMap]] eller en annan karta. Datan följer med. I stora städer hämtas bara huvudvägarna när radien är stor, så välj en mindre radie om du vill ha alla gator.

**Finns inte platsen i sökningen?** Sök efter en stad i närheten, eller öppna [[Målestokk, form og pynt]] och skriv in latitud och longitud. Kartdata hämtas när du slutar flytta kartan.

| Land | Höjddata som hämtas | Ladda ner själv |
|---|---|---|
| Danmark | Danmarks Højdemodel, Klimadatastyrelsen | [Dataforsyningen](https://dataforsyningen.dk/data/930), kräver ett gratis konto |
| Norge | Terrängdata från Kartverket | [Høydedata, Kartverket](https://hoydedata.no/) |
| Sverige | Markhöjdmodell, Lantmäteriet | [Lantmäteriet](https://www.lantmateriet.se/en/geodata/geodata-products/product-list/elevation-model-download) |

Vägar, vatten, byggnader, natur och ortnamn kommer från OpenStreetMap, genom Overture Maps.

**Om hämtningen inte fungerar:**

1. Kontrollera att datorn är på nätet, vänta lite och tryck på [[Hent kartdata]].
2. Saknas bara höjderna, ladda ner en höjdmodell som GeoTIFF från tabellen ovan och ladda upp den med [[Last opp kartfil (QGIS, GPX, OSM)]].
3. Saknas bara vägarna, se [Hämta gatudata själv](#osm). Båda filerna kan laddas upp samtidigt.

**Utan nät:** En plats du har sökt fram sparas inte på datorn. Exportera teckningen medan du är på nätet. Kartfiler som du själv laddar upp fungerar också utan nät.

**Källan på kartan:** Namnet på dem som har gjort datan skrivs längst ner av sig själv. Låt texten stå kvar när du delar eller säljer kartan, för det kräver licenserna. Använder du din egen fil skriver du källan själv.

> Höjderna är mätta från flygplan en viss dag. Råbjerg Mile flyttar sig flera meter om året, så dynen kan ligga lite annorlunda i dag.

### Använd kartan som grund för mönster {#kartgrunnlag}

[[gen:mapFill]] fyller varje område på en riktig karta med ett eget mönster: hav, sjöar, skog, åker, äng, myr, sand, byggnader och resten av landet. Kusten, husen och vägarna ligger alltid där kartan säger. Bara mönstren ändras när du trycker på tärningen.

1. Välj platsen under [[Kart]].
2. Välj [[Mønster]] och [[Mønsterstørrelse (mm; fin ← → grov)|short]] för varje område. Elva av mönstren är sashiko, traditionellt japanskt broderi. De finns också i [[Fyll og skravering]] och i andra algoritmer med fyllning.
3. [[Sy mønstrene med sting]] delar strecken i korta stygn. Stäng av det för hela streck, som går mycket snabbare att rita.
4. Slå på [[🔒 Lås kartet som grunnlag]] när kartan ligger som du vill ha den. Då kan platsen och storleken inte ändras av misstag.

Du kan också lägga vilken annan teckning som helst i kartan: tryck [[+ Legg til lag oppå]], välj algoritmen, och välj området under [[I et område på kartet]] vid lagret. Strömlinjer kan till exempel ligga bara i havet. Ställ först mönstret i samma område på [[Ingen (åpent)]].

### Hämta gatudata själv {#osm}

De färdiga områdena har redan gatudata. För andra platser, när [[Hent kartdata]] inte fungerar, kan du ladda ner en fil och använda den. Se [Karta över en annan plats](#andresteder) först.

1. Gå till [openstreetmap.org](https://www.openstreetmap.org/) och hitta platsen.
2. Välj export i menyn högst upp, och välj området manuellt om det behövs.
3. Ladda ner filen `map.osm`. Är området för stort (över 50 000 punkter), välj ett mindre eller använd [overpass-turbo.eu](https://overpass-turbo.eu/).
4. Välj det färdiga område som täcker platsen i UrticaOpenPlot, så får du höjddata också.
5. Tryck på [[Last opp kartfil (QGIS, GPX, OSM)]] och välj filen.

I overpass-turbo klistrar du in den här frågan, kör den och exporterar resultatet som GeoJSON eller rå OSM-data. Ta bort raden med `building` om området är större än några kilometer.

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

### Rita en tur {#gpx}

1. Exportera turen som GPX från din turapp, till exempel Strava, Garmin Connect eller Komoot.
2. Välj [[gen:gpxTrack]] och ladda upp filen. Kartan flyttar sig till turen.
3. Välj [[Bakgrunn]]: höjdkurvor, gator eller kustlinje.
4. Slå på eller av [[Høydeprofil nederst]].

> Klipp bort början och slutet av spåret innan du delar kartan, om turen började hemma.

### Använd en gammal karta eller ett flygfoto {#kartbilde}

Välj [[gen:mapFromImage]] och ladda upp bilden under [[Bilde]]. Varje färg blir ett lager. Smala streck blir en linje, och ytor får kontur och fyllning. Hamnar två saker i samma färg, öka antalet färger. Skanna eller fotografera rakt uppifrån, utan reflexer.

### Egna data och QGIS {#qgis}

Kartor och egna data kan gå åt båda hållen mellan QGIS och UrticaOpenPlot.

**Från QGIS**

1. Högerklicka på lagret i QGIS, välj export och spara som GeoPackage. Flera lager kan ligga i samma fil. Spara även stilen i filen så följer färgerna med.
2. Välj [[gen:qgisMap]] och tryck på [[Last opp kartfil (QGIS, GPX, OSM)]]. Varje lager får sin egen penna.
3. Använder du en annan karta kan du trycka på [[Tegn hvert lag med egen penn]] vid filnamnet.

GeoJSON, Shapefile och GPX fungerar också. Välj .shp, .dbf och .prj på en gång, eller lägg dem i en zip-fil. Koordinaterna kan vara i WGS 84, UTM, NTM, SWEREF 99 eller DKTM. En höjdmodell sparas som GeoTIFF och används av kartorna med höjdkurvor. Skriv vem som har gjort data i [[Kilde for kartdataene (skrives nederst på kartet)]].

**Till QGIS**

1. Gör en karta och tryck på [[Åpne kartet i QGIS (zip)]]. Du hittar det också under [[Mer ▾]].
2. Packa upp zip-filen och öppna filen som slutar på .qgs i QGIS 3.
3. Teckningen ligger på rätt plats, med ett lager per penna. Kartdata och höjdmodellen ligger i en grupp som du kan slå på.

**Tillbaka igen**

Ladda upp zip-filen, eller lagren du har ändrat tillsammans med kartramen. Då hamnar allt på samma plats på arket. Flyttar eller vrider du kartramen i QGIS följer kartan med.

> Filen till QGIS innehåller exakta koordinater. Tänk på det innan du delar en karta över din hemort.

En färdig karta från QGIS kan också exporteras som SVG och öppnas med [[gen:vectorImport]].

| Data | Källa |
|---|---|
| Skyddade områden i Norge | [Miljødirektoratet](https://kartkatalog.miljodirektoratet.no/MapService/Details/vern) |
| Artfynd i Norge | [Artskart, Artsdatabanken](https://artskart.artsdatabanken.no/) |
| Höjddata i Norge | [Høyde DTM1, Kartverket](https://data.norge.no/en/datasets/1a7327eb-1fa5-3432-8dea-fc198a5ede13/hoyde-dtm1) |
| Natur och miljö i Danmark | [Danmarks Miljøportal](https://miljoeportal.dk/en/danmarks-miljoeportal-s-systems/arealdata) |

Publicera inte exakta platser för sällsynta arter. Kontrollera licensen för varje datamängd, och skriv källan på kartan. Källtexten för OpenStreetMap och höjddata läggs in automatiskt och bör stå kvar när kartan delas eller säljs.

## Stjärnor, ljud och morse {#stjerner}

### Stjärnhimlen en viss dag {#stjernekart}

Välj [[gen:starMap]] och ange plats, datum, klockslag och tidszon. Kartan visar himlen som du ser den när du ligger på rygg, med norr uppåt och öster till vänster. Plats och datum skrivs under kartan. Allt beräknas utan nät.

### Planetöglor för en period {#planetlokker}

Välj [[gen:planetLoops]] och en [[Planet]]. Jorden går själv runt solen, så härifrån sett går planeterna i öglor. Under [[Hvor lenge]] väljer du [[Til mønsteret går opp]], [[Fra en dato til i dag]] eller [[Mellom to datoer]], till exempel från att du föddes. [[Løkkene på himmelen, én om gangen]] visar varje gång planeten vänder på himlen, med datum. Allt beräknas utan nät.

### Rita ett ljud {#lyd}

1. Välj [[gen:audioWave]].
2. Ladda upp en ljudfil under [[Lyd]], eller tryck på [[● Ta opp]].
3. Välj [[Uttrykk]], till exempel ljudvåg, spiral, spektrogram eller rytmprickar.
4. Välj vilken del av ljudet som ska ritas med [[Start (sekunder)|short]] och [[Lengde (sekunder)|short]].

[[Del lyden i farger (1 = hele lyden i én)|short]] delar en ljudvåg, en vinylvåg eller radiella staplar i till exempel bas, mellanregister och diskant. Varje färg får ett eget lager och kan ritas med en egen penna. Välj under [[Fargene ligger]] om färgerna ska ligga ovanpå, mellan eller bredvid varandra.

Ljud kan också göra vågor i strecken i andra algoritmer. Välj typen ljud under [[Streker: forstyrrelser, hjørner og noder]].

### Skriv med morse {#morse}

Välj [[gen:morseCode]] och skriv texten. Den kan stå i rader, ringar eller en spiral. Med [[🎤 Snakk inn]] kan du säga texten i stället, i webbläsare som stöder det. Då skickas ljudet till webbläsarens leverantör för att tolkas. På iPad och iPhone öppnar knappen tangentbordet: tryck på mikrofonen där och tala.

[[Avstand mellom prikker og streker (× prikk)]] ger koden mer eller mindre luft. Avståndet mellan bokstäver och ord följer med, så att den fortfarande kan läsas.

Med [[🎵 Last inn lydfil]] ritas ett ljud i stället för en text, högst de första 2 minuterna. Morsepip läses som bokstäver, och det som lästes står under [[Lyd]]. Tal och musik kan inte läsas som ord. De blir en rytm där korta ljud är prickar och långa ljud är streck. Ljudet stannar i webbläsaren.

## Text, handstil och brev {#tekst}

Allt detta finns i [[gen:textFrame]].

### Skriv en text {#skriv}

Skriv i textfältet och välj [[Skrift]]. De inbyggda typsnitten har ett streck per bokstav och är gjorda för plotter. Lägg texten ovanpå en annan design med [[+ Legg til lag oppå]].

### Använd en egen typsnittsfil {#skriftfil}

1. Välj typsnitt från fil under [[Skrift]].
2. Ladda upp en TTF-, OTF- eller WOFF-fil under [[Skrift og håndskrift]].
3. Välj [[Fyll i bokstavene]], till exempel parallella linjer. Kanten runt bokstäverna kan slås av.

Använd bara typsnitt som du får använda. Typsnitt med SIL Open Font License, till exempel från Google Fonts, kan användas fritt i egna teckningar.

### Använd din egen handstil {#handskrift}

1. Tryck på [[✍ Tegn din egen håndskrift]].
2. Rita varje bokstav mellan hjälplinjerna med finger, penna eller mus.
3. Välj egen handstil under [[Skrift]].
4. Vill du ha sammanhängande skrift, slå på det. Det blir finast när varje bokstav börjar vid grundlinjen till vänster och slutar till höger.

Ladda ner handstilen som fil, så att du har den kvar och kan använda den på en annan dator.

### Brev, kort och kuvert {#brev}

Välj en [[Mal]]. Fyll i avsändare, mottagare och hälsning, så placeras de rätt. Fälten `{dato}`, `{år}`, `{mottaker}` och `{avsender}` byts ut mot innehållet. Kuvert finns som pappersformat (C4, C5, C6 och DL) under [[Papir & layout]].

### Gör ett ordmoln eller ett mönster av ord {#ordsky}

1. Välj [[gen:wordPattern]] och skriv orden i [[Ordene dine]] med komma emellan. En siffra efter ett ord gör det större, till exempel ”hav 10”.
2. Välj [[Mønster]]: ordmoln, linjer, vågor, spiral, ringar eller längs kanten av en form.
3. Välj vilken form orden ska fylla under [[Ordene fyller]]. Vill du använda en egen form laddar du upp den under [[Form]].
4. Prova [[Variant av mønsteret]] tills orden ligger som du vill ha dem.

En hel dikt kan också klistras in. I ordmolnet blir ord som upprepas störst. I de andra mönstren står orden i samma ordning som i dikten, om och om igen tills ytan är full. Stora, medelstora och små ord ligger i varsitt lager, så de kan få varsin penna. Har någon annan skrivit texten behöver du tillåtelse att använda den.

### Gör en bild av text till linjer {#tekstfrabilde}

1. Välj [[gen:textImage]] och ladda upp ett foto av en boksida, gammal skrift, en skärmbild eller handstil. Du kan också trycka på en av testbilderna.
2. Är sidan fotograferad snett trycker du först på [[📐 Rett opp bildet …]] under bilden. Små snedheter rättas av sig själva.
3. Har sidan flera spalter väljer du den du vill ha med [[Spalte (0 = hele siden)]].
4. Välj [[Bokstavene tegnes som]]: konturer, fyllning, flera streck, ett streck, vågor eller vit skrift i ett mönster.
5. Välj [[Teksten står]]. Sidan kan vara som den är eller böjas i en båge, och orden kan läggas i nya rader, ringar eller en spiral.

Är bläcket svagt eller slitet hjälper [[Hjelp til svake streker (%)]] och [[Lapp slitte bokstaver (%)]]. Växer öglorna i e och a igen flyttar du [[Grense mellom blekk og papir]] åt höger.

Bokstäverna är figurer. Programmet läser inte vad det står, och bilden skickas ingenstans. En text eller en skrift som andra har gjort kan vara skyddad även om den är ritad på nytt. Namnteckningar och handstil kan visa vem någon är, så tänk på det innan du delar teckningen.

## Papper, penna och färger {#papir}

### Välj papper {#papirvalg}

Under [[Papir & layout]] väljer du format, stående eller liggande, marginaler och papperstyp. Du kan också skriva in ett eget format i millimeter. När [[Snu papiret etter tegningen]] är på får breda teckningar liggande ark och höga teckningar stående. Väljer du riktningen själv ligger papperet kvar så. Pappersfärgen visas på skärmen, så att du ser hur pennfärgerna fungerar. Programmet börjar alltid med ett vitt ark.

### Välj penna {#pennvalg}

Under [[Penner og lag]] finns allt om pennorna samlat. Välj först vad som sitter i plottern under [[Penntype]]. Valet ställer in lämpliga värden och ger råd. Skriv sedan bredden i [[Pennetykkelse (mm)]], från 0,001 till 100 mm med upp till tre decimaler. Mät gärna på ett provstreck.

Knappen [[⇢ Luft]] vid teckningen visar var pennan flyttar sig utan att rita. Den är samma reglage som [[Vis luftbevegelser (pen-up)]] i [[Penner og lag]], så det räcker att slå av eller på den på ett ställe.

Vet du hur långt pennan räcker skriver du det i [[Så langt rekker en ny penn (meter strek, 0 = ikke oppgitt)|short]]. Då ser du hur mycket av varje penna teckningen använder.

[[Profil for penn og papir]] sparar papper och penna tillsammans. Välj en färdig profil eller spara en egen. När kontrollen är på säger programmet till om strecken ligger för tätt för pennan eller papperet.

Knappen [[Kontroll]] ovanför teckningen säger om något bör rättas till innan du plottar. Ett rött tecken betyder att något kan skada papperet eller plottern. Allt annat är bara bra att veta, och teckningen kan plottas som den är. Varje punkt säger vad som händer på papperet om du inte gör något, och har en knapp som rättar till det. [[Vis på tegningen]] visar var med röda ringar, och samma knappar finns under teckningen:

- **Korta streck:** [[Fjern de korte strekene]] tar bort det som bara skulle bli prickar.
- **För täta streck:** [[Fjern strekene som ligger for tett]] glesar ut skuggorna. Du kan också välja en tunnare penna eller ett större ark.
- **För mycket bläck:** [[Fjern strekene som blir for mye]] skonar papperet där många streck korsar varandra.
- **Pennan går fram och tillbaka på stället:** [[Rett ut stedene]].

Efter varje rättning ser du bilder av före och efter, och väljer [[Behold]] eller [[Angre]]. Rättningen kan också tas tillbaka senare i samma ruta. Inga streck tas bort förrän du trycker, och ett nytt motiv börjar utan rättningar. Under [[Kontroll før nedlasting]] ställer du in gränserna för tid och pennlyft, och kan låta programmet fråga innan en fil laddas ner.

### Använd flera färger {#farger}

1. Öka [[Antall lag]] under [[Penner og lag]].
2. Välj en färg för varje lager, eller välj ett färdigt pennset.
3. Har pennorna olika bredd skriver du bredden bredvid färgen. Ett tomt fält betyder samma bredd som i [[Pennetykkelse (mm)]].
4. Välj [[Lagfordeling (hvilken penn tegner hva)]] om färgerna ska fördelas på ett annat sätt, till exempel varannan linje eller i zoner.
5. Slå på [[Registreringsmerker (på hvert lag)]] under [[Ramme & merker]] om pennorna måste träffa exakt.

Tryck på ett lager i översikten på arket för att dölja det på skärmen. Filen får alltid med alla lager.

[[Fargehjelp]] föreslår färger som passar ihop, hämtar färger från en bild och säger till om färger som blir svåra att se på papperet. Ljusa färger bör plottas före mörka.

### Välj en färg i färgcirkeln {#fargesirkel}

Tryck på ett färgfält för att öppna färgcirkeln:

- Dra i cirkeln för att välja färg, och använd [[Lysstyrke]] för att göra den ljusare eller mörkare.
- Har du en färgkod, skriv den i fältet [[Fargekode (hex)]].
- Tryck på [[Kopier farge]], öppna ett annat färgfält och tryck på [[Lim inn farge]] för att använda samma färg där.
- [[Ferdig]] behåller färgen, och [[Avbryt]] går tillbaka till den du hade.

[[Hele designet i én farge]] ger alla lager samma färg. Lagren finns fortfarande kvar var för sig i SVG-filen.

### Harmoniska proportioner {#proporsjoner}

Under [[Harmoniske proporsjoner]] kan du placera och forma teckningen efter gyllene snittet, tredjedelsregeln och flera andra regler. Hjälplinjerna visas bara på skärmen. Här finns också [[Symmetri]], som speglar eller upprepar teckningen runt mitten.

## Form, streck och fyllning {#form}

### Rita mönstret inuti en form {#formvalg}

1. Öppna [[Form (avgrens mønsteret)]] och välj en form, till exempel hjärta, blad eller ett ord.
2. Välj om mönstret ska ritas inuti formen, utanför eller på båda ställena.
3. Välj [[Ved formens kant]]: linjerna kan klippas, eller vända och följa kanten.
4. Justera storlek, rotation och placering.

Du kan använda en egen form från en SVG-fil eller en bild. En svart form på vit bakgrund fungerar bäst. [[Mange former på arket]] ger ett rutnät eller en spridning av former.

Formen finns kvar när du väljer en annan teckning. Därför står den högst upp vid teckningen, till exempel som ”Form: Cirkel ✕”. Tryck på den för att ta bort formen.

### Få det att se handritat ut {#handtegnet}

[[Håndtegnet uttrykk]] är en egen modul i panelen. Den fungerar på allt som ritas, oavsett algoritm: mönster, fyllning, skugga, text och ram.

1. Öppna [[Velg hånd]] och välj under [[Tegnet med]].
2. Justera [[Hvor håndtegnet (%)]]. [[Variant av hånden]] ger samma streck på ett lite annat sätt, och [[🎲 Overrask meg]] blandar två händer.
3. Under [[🛠 Alle innstillinger]] kan allt justeras var för sig.

| Hand | Så blir strecken |
|---|---|
| [[Rolig hånd]] | Lever lite, och hörnen möts nästan |
| [[Rask skisse]] | Går förbi hörnen, och många ritas två gånger |
| [[Leken og løs]] | Svänger, har luft där pennan lyfts och får en krusidull här och där |
| [[Arkitektskisse]] | Raka, korsar varandra i hörnen och har tunna hjälpstreck i ett eget lager |
| [[Rask gest]] | Runda hörn, färre detaljer och en krok där pennan lyfts |
| [[Barnetegning]] | Stora svängar och former som inte riktigt går ihop |
| [[Skjelvende hånd]] | Tät, fin darrning och korta drag |
| [[Fjærpenn og blekk]] | Bredast mitt i draget |

Modulens andra delar är [[Hånden: strekens liv]], [[Hånden: hjørner og ender]], [[Hånden: luft og gjentakelser]] och [[Hånden: krøller og påfunn]]. [[Hva som tegnes for hånd]] kan vara allt, bara strecken eller bara fyllning och skugga. Med [[Hvor det er løsest]] kan teckningen gå från precis till lös över arket.

Ligger flera teckningar ovanpå varandra kan var och en få sin egen hand. Välj den i listan över lagren.

Lös och öppen skugga väljer du för sig. [[Løse, åpne strøk]], [[Sikksakk uten å løfte pennen]] och [[Lekne løkker og krøller]] finns både under [[Skyggelegging]] i naturmönstren och under [[Fyllmønster]] i [[Fyll og skravering]].

> Snabb skiss och fjäderpenna använder mer bläck och tar längre tid, eftersom många streck ritas två gånger. Använd [[Rolig hånd]] eller [[Av]] när linjerna ska skäras eller passa ihop exakt.

### Ändra strecken {#streker}

[[Streker: forstyrrelser, hjørner og noder]] fungerar på alla algoritmer.

| Du vill | Använd |
|---|---|
| Få en handritad känsla | [[Håndtegnet uttrykk]] |
| Böja hela teckningen | Vågor, virvel, lins eller ringar på vatten |
| Runda av skarpa hörn | [[Avrunding av hjørner]] |
| Få en tjockare linje än pennan ger | [[Tykkere strek]] |
| Rita varje linje dubbelt | [[Doble og flere streker]] |
| Sätta prickar eller ringar i hörnen | [[Noder i streken]] |

Upp till tre störningar kan läggas ovanpå varandra. De kan begränsas till en del av arket.

### Fyll ytor med mönster {#fyll}

1. Öppna [[Fyll og skravering]] och välj design och fyllning, eller bara fyllning, under [[Vis]].
2. Välj [[Hva fylles]]: rummen mellan strecken, slutna former, formen eller hela området.
3. Välj [[Fyllmønster]], [[Avstand (mm)]] och [[Vinkel (°)]].
4. Under [[Tetthet]] kan fyllningen bli tätare på vissa ställen än på andra.

Fyllningen får ett eget lager. Går det långsamt, öka [[Minste form som fylles (mm²)]].

[[Håndtegnet (ekte pennestrøk)]] är standardfyllningen. Strecken är spårade från gamla teckningsböcker, och precis under fyllningen väljer du mellan tolv slags [[Strøkene]]. Under [[Endre strøkene]] bestämmer du längd, tryck och hur ojämn handen är, och [[Variant av strøkene]] ritar samma fyllning med andra streck. Vill du ha raka linjer, välj [[Parallelle linjer]]. Uppsättningar och länkar du redan har behåller sin fyllning.

I [[gen:celticKnot]] kan du välja [[Inni båndet]], [[Rommene mellom båndene]] eller båda. De viktigaste valen finns också i panelen för knuten. Det är samma fyllning på båda ställena, så en ändring på det ena stället syns på det andra.

Mönster med egen fyllning fungerar på samma sätt, till exempel [[gen:truchet]], [[gen:mondrian]], [[gen:schotter]], [[gen:voronoi]] och [[gen:lowPoly]]. Slå på fyllningen i panelen för mönstret och tryck på [[Flere valg for fyllet]] för att ge den luft mot kanten, varierande täthet eller fylla bara några av fälten. Då står [[Hva fylles]] på [[Mønsterets egne felt (fliser, ruter, celler …)]].

Finns det flera lager kan varje lager få en egen fyllning. Tryck på lagret i teckningen, eller välj det under [[Fyllet gjelder]] högst upp i [[Fyll og skravering]]. Tryck på [[▨ Endre fyllet]], så gäller valen bara det lagret. Lager med egen fyllning är märkta med ✎. [[↺ Bruk samme fyll som alle lag]] hämtar tillbaka den gemensamma fyllningen. I [[gen:celticKnot]] kan bandet och rummen mellan banden ha olika fyllning.

> Avståndet mellan fyllningens streck bör inte vara mindre än pennans bredd. Annars kan papperet bli blött och slitet.

### Lägg avancerad skugga på teckningen {#skygge}

[[Avansert skyggelegging]] ger skugga åt alla teckningar, även dem som inte har [[Lys og skygge]] själva.

Vill du slippa välja själv trycker du på [[✨ Foreslå skygge til designet]]. Programmet mäter ytorna i teckningen och visar sex varianter där avstånd och penndrag passar dem, med ungefärlig rittid. Tryck på den du gillar.

1. Öppna [[Avansert skyggelegging]] och välj [[Finn det ut av tegningen]] under [[Legg skygge på]].
2. Välj ett [[Ferdig uttrykk]], till exempel [[Myk blyant]] eller [[Radering med krysskravering]].
3. Tryck på [[☀ Lys]] på teckningen och dra solen dit ljuset ska komma från.
4. Justera resten: [[Mellomtoner (%)]], [[Gjenskinn i skyggen (%)]], [[Antall toner (0 = myk overgang)]] och [[Form på flatene]].

| Du vill | Välj |
|---|---|
| Ge hela teckningen form som en kudde eller en figur | [[Hele tegneområdet]] eller [[Formen fra Form-seksjonen]] |
| Skugga efter ett foto | [[Lys og mørke i et bilde]] |
| Använda tre pennor till skuggan | [[Tre lag: lys, mellom og mørk tone]] |

Naturmönster som kullersten, snäckor och skelett har egen skuggning. Då är det samma skugga på båda ställena: ändrar du den ena följer den andra med.

I [[gen:meshModel]] är skuggan tecknad med äkta penndrag, spårade från två teckningsböcker från 1900 och 1903. Under [[Strøkene]] väljer du mellan tretton sätt att teckna, bland annat [[Lange, rolige strøk]], [[Grove, løse strøk]], [[Kryssede strøk]], [[Flekker i flere retninger]] och [[Prikker]]. [[For hånd, uten å løfte pennen så ofte]] går snabbast på plottern, och prickar tar längst tid. Med [[Variant av strøkene]] får du samma skugga med andra streck. Under [[Kombiner med et slag til]] kan två slags streck ritas tillsammans: ett i det ljusa och ett i det mörka, ovanpå varandra, eller på varannan yta. Längd, ojämnhet, tryck, täthet och vinkel ställs in för varje slag. Vill du att kanterna också ska se handritade ut väljer du en hand i [[Håndtegnet uttrykk]].

Du kan också rita din egen 3D-modell. Välj [[Opplastet STL eller OBJ]] under [[Modell]] och tryck på [[⬆ Last opp din egen 3D-fil]] direkt under.

Vill du att skuggan ska se graverad eller handritad ut väljer du strecktyp under [[Skyggelegging]]. Fälten under [[Strøkene]] ändras efter vad du väljer:

| Du vill ha | Välj | Justera |
|---|---|---|
| Kopparstick | [[Gravering med svulmende streker]] | [[Bredeste strek (mm)]] |
| Sedel | [[Bølgelinjer, som på pengesedler]] | [[Høyde på bølgene (mm)]] |
| Träsnitt | [[Tresnitt med kileformede streker]] | [[Spisse ender (%)]] |
| Teckning med penna | [[Buede strøk rundt formen]] | [[Bue på strøkene (%)]] |
| Skiss med snabba streck | [[Felt av strøk i ulike retninger]] | [[Spredning i retningen (°)]] |

[[Skjelving i strekene (%)]] gör skuggan ojämnare, oavsett strecktyp. Tät skugga tar lång tid att plotta. Öka [[Tetteste avstand i skyggen (mm)]] när det är bråttom.

### Ta bort och ändra det du ser {#endrealt}

Tryck på något i ritningen för att välja det. Raden under ritningen visar vad som är valt:

- [[Laget]] är allt som ritas med samma penna. Byt färg med färgrutan, tryck på [[▨ Endre fyllet]] eller [[⚙ Innstillinger]], eller tryck på [[🗑 Ta bort]].
- [[Feltet]] är bara ytan du tryckte i. Där kan fyllningen tas bort eller få ett annat mönster, ett annat avstånd eller en annan vinkel.
- [[Streken]] är bara strecket du tryckte på.

[[☰ Alt på tegningen]] visar allt i en lista, även det som är svårt att träffa: ram, signatur, märken, text på kartor, pappersfärg och hjälplinjer. Varje sak har [[✎ Endre]] och [[🗑 Ta bort]]. Det du har tagit bort står längst ner med [[↺ Hent tilbake]]. [[↶ Angre]] fungerar också.

Enstaka fält kan inte väljas när ritningen upprepas på arket som kopior eller plattor. En låst karta måste låsas upp innan delar av den kan tas bort.

## Ram, märken, signatur och kopior {#ramme}

- **Ram:** Slå på [[Vis ramme]] under [[Ramme & merker]] och välj [[Rammestil]]. Ramen kan ligga runt motivet eller längs arkets kant.
- **Märken:** Samma sektion har skärmärken, vikmärken, hål för ringpärm, klipplinje och en QR-kod med inställningarna. Prova att skanna QR-koden innan du plottar mycket.
- **Signatur:** Slå på [[Skriv signatur i margen]] under [[Signatur]]. `{år}`, `{dato}` och `{seed}` fylls i. Du kan också ladda upp din egen namnteckning som SVG.
- **Flera kopior:** [[Flere kopier på arket]] fördelar teckningen i rader och kolumner, till exempel för kort. Varje kopia kan vara likadan eller en ny variant. Klippmärkena ligger på ett eget lager.
- **Serie på ett ark:** [[Serie: hver kopi viser]] i [[Flere kopier på arket]] gör en ruta för varje steg: mer och mer fantasi, nya arter, nya varianter eller nya detaljnivåer. Stegets namn står under varje teckning, i ett eget lager.
- **Lite i taget:** kopiorna i [[Flere kopier på arket]] kan bli gradvis mindre och vridas lite mer för varje gång. Välj [[Størrelse på den siste kopien (%)]] och [[Den siste kopien er dreid (°)]]. Under [[Oppstilling]] finns också [[Spiral inn mot midten]] och [[Inni hverandre]], där varje kopia ligger i en öppning i den förra.
- **Provark med inställningar:** välj [[En innstilling som endres gradvis]] i [[Serie: hver kopi viser]]. Arket visar då samma design med olika värden, och värdet står under varje teckning. Välj också [[Enda en innstilling som endres]] för att se alla blandningar av två.
- **Harmonisera teckningen:** [[Harmonisering]] i [[Harmoniske proporsjoner]] ger mjukare kurvor, jämnare tyngd och tydliga huvudlinjer. Slå på [[Vis den rå tegningen bak (bare på skjermen)]] för att jämföra. Med [[Rå tegning, uendret]] är allt som förut.
- **Plattor:** [[Lag en flis]] i [[Flere kopier på arket]] gör mönstret till en platta som kan upprepas utan att skarven syns. Välj antal i [[Fliser i bredden]]: en för att använda plattan i ett annat program, fler för att se dem tillsammans.
- **Tjocka och tunna streck:** [[Tykkelsen langs streken]] i [[Streker: forstyrrelser, hjørner og noder]] kan ge tjocka huvudlinjer och tunna småstreck, eller ett streck som varierar som om det är ritat för hand. Ställ in [[Strektykkelse (mm, 0 = pennens egen)]] först.
- **Utställning:** [[Utstilling og vegg]] under [[Papir & layout]] ger passepartout, optisk mitt och flera paneler på samma ark.

## Pensel och färg {#maling}

1. Välj pensel, penselpenna eller doppenna som [[Penntype]] under [[Penner og lag]].
2. Slå på [[Dypp pennen i kar med maling eller blekk]].
3. Välj hur ofta plottern ska doppa. 40 till 80 mm streck passar för doppenna, och 100 till 250 mm för pensel med akvarell.
4. Välj var kopparna står. De måste stå inom plotterns räckvidd men utanför teckningen. [[⇲ Gjør plass til karene i margen]] ökar marginalen precis lagom.
5. Slå på [[Tegn plasseringen av karene på eget lag]], och plotta det lagret först med blyerts. Ställ kopparna på märkena.
6. Prova på ett testark innan du använder bra papper.

Ljusa färger målas först. Du kan be om paus före varje lager så att färgen hinner torka. Pausen och farten skrivs som koder i lagernamnet, se [Koder i lagernamnen](#koder).

**[[gen:paintFromImage]]** delar in en bild i några få målarfärger, en per lager, med drag som följer formen. **[[gen:paintByNumber]]** ritar konturer och siffror som du målar själv, eller låter plottern måla ytorna. Båda ger en färgnyckel med blandningsråd.

I [[gen:paintByNumber]] kan du välja färgnyckel utifrån små bilder av teckningen: harmoniska färger som [[Nabofarger]] och [[Motfarger]], [[Jordfarger]] eller [[Mine farger]], där du väljer själv. Tryck på en färg i listan för att byta bara den siffran. Under [[Malingene mine]] kryssar du för målarfärgerna du har, så använder blandningsråden bara dem. [[Hvorfor passer fargene sammen?]] visar nyckeln på färgcirkeln.

## Förbered och simulera plotten {#klargjor}

### Gör plotten kortare {#optimaliser}

Under [[Plotter-optimalisering]] är det viktigaste påslaget från början: dubbla linjer tas bort, linjer som möts slås ihop och ordningen blir så kort som möjligt. Låt det vara på. Tar plotten ändå lång tid, prova detta:

- Välj färre linjer eller större avstånd i algoritmen.
- Låt [[Linjer som henger sammen]] stå på [[Lange linjer med færrest løft]], så lyfts pennan mer sällan. Se [Långa linjer och flera gånger](#langelinjer).
- Välj den grundliga varianten av [[Sortering]].
- Dela en lång plott i flera filer med [[Del opp lange plott: høyst minutter per fil (0 = av)|short]].

[[Plottehastighet (mm/s)]] påverkar bara den beräknade tiden, inte plotterns fart. Ställ in den på det du använder, så stämmer tiden bättre.

### Långa linjer och flera gånger {#langelinjer}

Strecken i designen behålls som de är, men de som rör vid varandra ritas som långa linjer. För att slippa lyft kan pennan gå över strecken flera gånger. Då ritas alla streck i designen lika många gånger, så att inget blir mörkare än de andra.

Välj antalet i [[Hvor mange ganger hver strek tegnes]] under [[Penner og lag]]:

| Val | Så blir det |
|---|---|
| [[Automatisk]] | Två gånger när det inte tar längre tid, annars en gång |
| [[Én gang]] | Ljusast streck och minst bläck |
| [[To ganger]] | Inga lyft inne i det som hänger ihop, och mörkare streck |
| [[Fire ganger]] | Som två gånger, och ännu mörkare. Ett ställe att börja med [[Evighetsblyant (metallspiss)]] |

Med tre eller fem gånger måste pennan lyftas där strecken slutar, lika ofta som med en gång. Under [[Plotter-optimalisering]] står det hur många gånger strecken ritas nu och hur många lyft det blir.

> Fler gånger ger mer bläck. Välj [[Én gang]] när papperet är tunt eller teckningen är mycket tät.

### Rita allt som en lång linje {#enlinje}

När designen är klar kan allt som hänger ihop eller rör vid vartannat ritas som en lång linje:

1. Tryck på [[〰 Én linje]] vid teckningen. Lager med samma färg slås ihop, så att linjen kan gå mellan dem.
2. Tryck på [[◑ Én farge]] om designen har flera färger och allt ska ritas med en penna. Tryck igen för att få tillbaka färgerna.
3. Siffran vid knapparna visar pennlyft nu och före. Delar som inte rör vid något får var sin linje.

På vissa ställen måste pennan gå tillbaka över ett streck den har ritat. Under [[Plotter-optimalisering]] står det hur mycket som ritas två gånger. Där bestämmer du också vad som händer med [[Lag med samme farge]].

### Färre pennlyft: slut små glipor {#glipper}

När ett streck slutar strax före ett streck det skulle ha mött måste pennan lyftas i onödan. Det tar tid och sliter på plottern. [[Lukk små glipper (mm, av ← → store glipper)]] för strecket hela vägen fram. Talet är den största glipan som sluts.

Inställningen finns i alla verktyg under [[🛠 Alle innstillinger]]. Den är på från början där gliporna är fel, till exempel i [[gen:fantasyMap]] och [[gen:scales]]. I plattor, streckade linjer och sashiko är den av, för där hör mellanrummen till mönstret.

Spårade teckningar som [[gen:birds]] använder [[Sammenheng (som originalen ← → mest sammenhengende)]] i stället. Dra den till 20 eller lägre för att få strecken som de är i originalet.

### Se plotten innan du börjar {#simuler}

{{shot:sim}}

Tryck på [[▶ Simuler]]. Pricken visar pennan: röd när den ritar och vit när den är lyft. Det som pennan nyss har ritat lyser orange. Det som återstår är nedtonat, och noderna är dolda tills du trycker på [[⏹ Ferdig]]. Raden under teckningen har [[⏸ Pause]], [[⏮ Til start]], fart och ett reglage för att spola framåt och bakåt. Under [[Simulering av plottet]] väljer du fart, lager och vy:

- **Luftrörelser** visar var pennan flyttar sig utan att rita.
- **Bläck på papper** visar ungefär hur pennan kommer att se ut.
- **Ordningen i färger** går från blått först till rött sist.
- **Täthet** visar var pennan går över samma ställe flera gånger. Mycket rött betyder att papperet kan bli blött eller slitet. Öka avståndet mellan strecken.

## Ladda ner {#lastned}

| Tangent | Knapp | Använd den till |
|---|---|---|
| 1 | [[Eksporter SVG]] | Plottning från Inkscape. Rätt mått i millimeter och ett lager per penna. |
| 2 | [[PDF med innstillinger]] | Arkiv. Framsidan har namnet UrticaOpenPlot, logotypen och ”PDF” på ett orange fält, så filen är lätt att hitta bland de små bilderna i mappen. Teckningen finns på sidan 2, och sedan kommer alla inställningar och en inställningskod. |
| 3 | [[PNG]] | Att visa upp eller dela. |

[[Mer ▾]] har fler format: PDF med bara teckningen, en SVG per lager, G-code, HPGL, DXF och flera filer samlade i en zip. Inställningarna för dem finns under [[Eksport til andre formater]].

På iPad och iPhone hittar du filerna i appen Filer. Har du installerat programmet öppnas delningsbladet, där du kan spara i Filer. Firefox öppnar PDF-filer i en ny flik när de har sparats. Det kan ändras i inställningarna i Firefox, under program och PDF.

### Ge designen ett namn {#navn}

Skriv ett namn i fältet [[Designnavn]] under algoritmvalet. Ritar du en keltisk fläta och kallar den ”Fågel i skog” heter filerna `Fagel-i-skog_keltiska-knutar-och-flatverk_enkel-flata_v01.svg`, `.pdf` och `.png`. När du ändrar designen får nästa nedladdning `v02`. Under [[Versjoner]] kan du ta fram en tidigare version. Bilden sparas inte i versionen och måste laddas in på nytt.

Algoritmen finns alltid med i filnamnet, och arten eller typen när den är vald. Blir namnet långt förkortas allt annat först. Klistra in ett filnamn i [[Søk etter algoritme]] för att hitta algoritmen igen.

Utan designnamn används algoritm, typ, format, seed, datum och tid. Du kan göra en egen mall under [[Filnavn]].

## Plotta med iDraw och Inkscape {#plott}

Stegen passar också för AxiDraw, NextDraw och andra plottrar som styrs från Inkscape.

### Före den första plotten {#forste}

1. Installera Inkscape och tillägget som följer med plottern. Följ tillverkarens anvisningar.
2. Plotta [[gen:penTest]] med den penna och det papper du ska använda. Se [Läs av testarket](#testark).

### Plotta en teckning {#plottsteg}

1. Välj samma pappersformat i UrticaOpenPlot som arket du lägger i plottern.
2. Ladda ner SVG och öppna filen i Inkscape. Kontrollera att dokumentet har rätt storlek.
3. Tejpa fast arket i alla hörn. På A3 bör du också tejpa längs kanterna.
4. Sätt pennan i hemläget, vanligen högst upp till vänster.
5. Ställ in höjden. Med pennan uppe ska den gå fri från arket, och med pennan nere ska den nätt och jämnt röra vid det.
6. Öppna iDraw-tillägget. Har teckningen flera lager, välj fliken för lager och skriv lagernummer 1.
7. Plotta. Byt penna, skriv nästa lagernummer och plotta igen utan att flytta arket.

### Fart och tryck {#fart}

Detta är startvärden. Prova dem på testarket först.

| Penna | Ritfart | Observera |
|---|---|---|
| Kulspetspenna | 25 till 40 % | För hög fart ger hackiga streck |
| Fineliner och gelpenna | 30 till 50 % | 50 till 100 ms paus efter sänkning ger jämnare start |
| Pensel och doppenna | 10 till 20 % | Sänk långsamt, och vänta 150 till 300 ms så att färgen släpper |

På A3 kan långa rörelser ge svaj. Sänk accelerationen om linjerna skakar.

### Koder i lagernamnen {#koder}

Lagren heter till exempel `1 Lag 1`. Använder du paus eller fart per lager får namnet också koder: `!` betyder paus före lagret, och `+S` följt av ett tal betyder fart i procent. Koderna är gjorda för AxiDraw-programvaran. Det är inte bekräftat att alla versioner av iDraw-tillägget förstår dem, så prova med ett litet ark med två lager först.

**Välj din plotter:** Under [[Plotter]] kan du välja iDraw, AxiDraw eller egna mått. Då säger [[Kontroll]] till när teckningen är större än pennan når. Modellerna har lite olika mått, så kontrollera dem mot din egen maskin.

### Läs av testarket {#testark}

- **Välj tester:** Under [[Tester på arket]] kan varje test slås på och av. Testerna som är kvar flyttas upp, och arket går snabbare att plotta.
- **Streckbredd:** Hitta det bredaste fältet utan vitt mellan strecken. Talet under är streckets bredd. Välj talet under [[Les av strekbredden]], så blir det pennans tjocklek i alla designer. Har du flera pennor väljer du testet [[Strekbredde (hvor bred streken er)]] och antal pennor. Då får varje penna sin egen rad.
- **Linjalerna:** Mät dem med en vanlig linjal. Är 100 mm inte 100 mm är teckningen skalad i Inkscape, eller så behöver plottern justeras. Testet [[Mål og rette vinkler]] visar också om axlarna står vinkelrätt mot varandra.
- **Skuggningen** visar hur tätt linjerna kan ligga innan papperet blir mättat. Använd det avståndet i dina designer.
- **Cirklarna** ska vara runda och slutna.
- **Glapp:** Streck som kommer från varsin sida ska mötas på mittlinjen.
- **Bläckstart:** Visar om pennan ger bläck direkt på korta streck.
- **Inpassning:** Korsen från varje penna ska ligga ovanpå varandra.

## Spara och dela {#lagre}

- **Spara på enheten:** Skriv ett namn under [[Lagrede oppsett]] och tryck på [[Lagre]]. Välj inställningen och tryck på [[Bruk]] för att hämta den.
- **Flytta till en annan dator:** Tryck på [[Eksporter som fil]], och importera filen på den andra datorn. En SVG från UrticaOpenPlot kan också importeras.
- **Flytta alla uppsättningar:** Tryck på [[Eksporter alle]], och importera filen på den andra enheten eller i en ny installation. Uppsättningar med samma namn som en du redan har får en siffra efter namnet.
- **Dela med andra:** Tryck på [[🔗 Del]] högst upp. [[Kopier lenken]] ger en länk som öppnar programmet med samma inställningar. På mobil och surfplatta öppnar [[Del lenken …]] enhetens egen delningsmeny. [[Last ned QR-kode]] ger samma sak som bild.
- **Se vad som följer med:** Fönstret visar platser, datum och text som den som får länken kan se. Avmarkera det som inte ska följa med. Det säger också till när en bild eller något annat du har laddat upp inte följer med.
- **Använd en kod:** Klistra in inställningskoden från en PDF och tryck på [[Bruk koden]].

Det du sparar finns bara i den webbläsare du använder. Spara det viktiga som fil också. Bilder följer inte med i länkar och koder.

## Andra maskiner {#maskiner}

Den här delen är experimentell. Testa alltid i luften eller på en provbit först. Välj [[🛠 Alle innstillinger]] och öppna [[Eksperimentelt: andre makerspace-maskiner]].

| Maskin | Fil | Tänk på |
|---|---|---|
| Laserskärare | SVG eller DXF | Snitt är röda och ritsar är blå. Snittbredden ställs in i laserprogrammet. |
| Vinylskärare | SVG, HPGL eller DXF | Bara slutna former tas med, så att folien kan rensas. |
| Klistermärken (print and cut) | Zip med tryck och skärlinje | Tillräcklig marginal för hörnmärkena. |
| Silhouette Cameo | DXF eller SVG | Gratisversionen av Silhouette Studio läser DXF. |
| CNC-fräs | G-code eller DXF | Varje lager kan ha sitt eget djup. |
| Broderimaskin | PES, JEF, DST eller EXP | Enkla linjeteckningar blir bäst. |
| Broderiprogram (Ink/Stitch) | SVG med enkla linjer eller fyllda ytor | Programmet gör stygnen. |

**Stygn och trådändar:** Under [[Sting]] väljs enkelt förstygn, bean stitch med 3, 5 eller 7 trådar i varje stygn, eller satinstygn med egen bredd och eget avstånd. [[Feste av trådender]] avgör hur tråden låses i början och slutet av varje linje: ett helt stygn fram och tillbaka, små fäststygn, en liten stjärna eller utan fästning. Satinstygn passar bäst till enkla linjer med gott om plats runt om.

**Broderimaskin från Janome eller Elna:** Välj JEF som [[Filformat]] och en [[Broderiramme (mm)|short]] som maskinen har, till exempel 126 × 110 eller 140 × 200 mm. Om teckningen bara passar liggande vrids den 90° i filen. Sy ett prov först. Behöver maskinen ett annat format kan en PES-fil göras om med [Ink/Stitch](https://inkstitch.org/docs/import-export), ett gratis tillägg till Inkscape.

**SVG till ett broderiprogram:** Vill du göra stygnen själv i till exempel [Ink/Stitch](https://inkstitch.org/docs/workflow/) väljer du en av SVG-versionerna som [[Filformat]]. Enkla linjer passar till förstygn och redwork, och fyllda ytor till fyllstygn. Linjer som ligger tätt längs varandra, små stumpar och små hål städas bort, och ytor läggs inte ovanpå varandra. Teckningen på skärmen ändras inte. Under knappen står det vad som togs bort och om tråden fortfarande går många gånger på samma ställe.

Vill du gå åt andra hållet öppnar [[gen:vectorImport]] en fil från en annan maskin eller ett ritprogram och ritar den med penna. Gör om text till kurvor först. Styr du plottern utan Inkscape finns G-code för GRBL, Marlin och Klipper under [[Eksport til andre formater]].

## Installera och använd utan nät {#installer}

Tryck på [[📲 Installer]] högst upp. Där står stegen för den webbläsare du använder. Appen får en egen ikon och fungerar utan nät efter första starten.

| Enhet | Gör så här |
|---|---|
| iPhone och iPad | Öppna adressen i Safari, tryck på Dela-knappen och lägg till den på hemskärmen |
| Android | Tryck på installationsknappen i Chrome |
| Windows, macOS och Linux | Tryck på installationsknappen i Chrome eller Edge |
| Mac med Safari | Lägg till i Dock från Arkiv-menyn (macOS 14 och senare) |
| Firefox på Windows | Lägg till fliken i aktivitetsfältet från adressfältet |
| Firefox på Mac och Linux | Använd zip-filen nedan |

**Utan installation:** Under [[Installer som app og bruk uten nett]] kan du ladda ner hela programmet som en fil och öppna den med ett dubbelklick. Zip-filen gör också en ikon på skrivbordet. Packa upp den och läs `LES-MEG.txt`. Använder du Linux, spara filen i hemmappen.

**På macOS 15 och senare** kan installationsfilen stoppas första gången. Stäng meddelandet, gå till Integritet och säkerhet i Systeminställningar och välj att öppna filen ändå.

**Utan nät** fungerar inte platssökning, hämtning av kartdata och kartområden som du inte har öppnat tidigare. I offline-filen saknas också de färdiga kartområdena och demobilden när du är utan nät. Allt annat fungerar.

**Nya utgåvor** kommer automatiskt när du är på nätet. Håller du på med något frågar programmet först. Utgåvan du använder står längst ner i panelen. Har du laddat ner offline-filen måste du ladda ner den på nytt.

## Integritet och rättigheter {#personvern}

### Vad som skickas ut {#data}

Programmet har ingen inloggning och ingen spårning. Bilder, ljud, typsnitt och inställningar stannar i webbläsaren. Det finns två undantag:

- Platssökningen skickar sökordet till OpenStreetMap. Kartdata för andra platser hämtas från öppna kartrutor hos Amazon (AWS), som kan se vilket kartutsnitt du hämtar.
- [[Hent målinger]] och [[Nyeste dag]] skickar station och datum till EarthScopes öppna lager hos Amazon. [[Finn jordskjelv denne dagen]] skickar datumet till USGS.
- [[🎤 Snakk inn]] kan skicka ljudet till Google, Microsoft eller Apple, beroende på webbläsaren.

### Innan du delar en fil {#delefil}

SVG-filen innehåller inställningarna, även platsnamn, datum och text du har skrivit. Slå av [[Lagre innstillingene inne i SVG-filen (kan inneholde steder og tekst du har skrevet)|short]] under [[Filnavn]] innan du delar filen offentligt. Länkar, QR-koder och PDF med inställningar innehåller samma uppgifter.

Var försiktig med kartor, turer och stjärnkartor som visar var du bor eller viktiga datum. [[Glem alt som er lagret på denne enheten]] raderar allt som programmet har sparat.

### Bilder du kan använda {#rettigheter}

Använd egna bilder, eller bilder som du får använda. En plotterteckning som görs från en bild räknas som en bearbetning av bilden.

| Märkning | Vad det betyder |
|---|---|
| Fri (public domain) eller CC0 | Kan användas fritt, även i saker du säljer |
| CC BY | Kan användas och säljas när du anger upphovspersonen |
| CC BY-SA | Som CC BY, men teckningen måste delas med samma licens |
| NC | Får inte användas kommersiellt |
| ND | Teckningar gjorda från bilden får inte delas |
| © eller ingen märkning | Du måste ha tillstånd |

Fråga personer på bilden innan du publicerar eller säljer. Använd inte logotyper och varumärken på saker du säljer. Detta är allmänna råd, inte juridisk rådgivning.

Bra ställen att leta på, där du måste kontrollera licensen för varje bild: [Wikimedia Commons](https://commons.wikimedia.org/), [SMK Open](https://open.smk.dk/), [Rijksmuseum](https://www.rijksmuseum.nl/), [The Met](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access), [Biodiversity Heritage Library](https://www.biodiversitylibrary.org/), [DigitaltMuseum](https://digitaltmuseum.no/) och [Openverse](https://openverse.org/).

Teckningarna du gör är dina.

## Filer och gränser {#grenser}

Filerna du laddar upp läses i webbläsaren. De flesta har ingen fast gräns för storleken, men minnet i enheten sätter en gräns. Mobil och surfplatta klarar mindre än en dator. Laddas sidan om av sig själv när du öppnar en stor fil är minnet troligen fullt. Använd då en mindre fil.

### Filer du laddar upp {#filgrenser}

| Fil | Gräns | Tips |
|---|---|---|
| Bild | Ingen fast gräns. Bilden minskas till 1600 pixlar på den längsta sidan. | Är motivet litet, beskär bilden innan du laddar upp den. Då får motivet fler pixlar. |
| 3D-modell (STL eller OBJ) | Ingen fast gräns. Över 200 000 trianglar får du veta att det kan ta tid. | Spara som binär STL och förenkla modellen. Se råden nedan. |
| SVG, DXF, G-code, HPGL och broderifiler, även design i kalendern | 30 MB | Ta bort lager du inte behöver och förenkla linjerna i Inkscape. |
| Typsnittsfil | 15 MB | Använd TTF, OTF eller WOFF. WOFF2 kan inte läsas. |
| Ljud | De första 2 minuterna läses. Utdraget kan börja i den första minuten och vara 30 sekunder. Inspelning stannar efter 30 sekunder. | Klipp först ut den del du vill rita. |
| Kartfil (QGIS, GPX, OSM, GeoTIFF) | Ingen fast gräns för filerna. Platsen måste ligga i Skandinavien, och kartan visar högst 30 km radie. BigTIFF kan inte läsas. | Välj ett litet område och ta bara med de data du behöver. |

### Råd om 3D-modeller {#stlrad}

- **Binär STL:** En STL som sparats som text är nästan fyra gånger så stor, och teckningen blir densamma.
- **Färre trianglar:** Förenkla till under 200 000 trianglar i Blender eller i programmet du använder för 3D-utskrift. På A4 syns skillnaden sällan.
- **Medan du provar:** Använd en förenklad modell tills vinkel, ljus och storlek är på plats, och ladda sedan upp den detaljerade.

### Hur lång tid stora filer tar {#filtid}

Tiderna är uppmätta med enkla testfiler i Chrome på en kraftfull maskin. iPhone och iPad har inte mätts och tar troligen längre tid.

| Fil | Innehåll | Tid |
|---|---|---|
| STL, 10 MB | 200 000 trianglar | 1 sekund |
| STL, 100 MB | 2 miljoner trianglar | 9 sekunder |
| STL, 200 MB | 4 miljoner trianglar | 22 sekunder |
| SVG, 29 MB | 92 000 linjer | 10 sekunder |
| Foto | 108 megapixlar | 2 sekunder |
| GPX, 48 MB | 500 000 punkter | 4 sekunder |
| GeoJSON, 30 MB | 100 000 gator | 5 sekunder |

### Andra gränser {#andregrenser}

| Vad | Gräns | Tips |
|---|---|---|
| Eget pappersformat | 30 till 1000 mm per sida | Dela upp större motiv på flera ark. |
| Lager i filen | 12 | Är de fler hamnar resten i det sista lagret. |
| Antal punkter | 30 000 i [[gen:stippling]] och 60 000 i [[gen:tspArt]] | Använd få punkter medan du provar dig fram. |
| [[PNG]] | 12 000 pixlar på den längsta sidan. Större ark får lägre upplösning än du valde. | 300 dpi räcker för utskrift. Blir bilden tom på iPhone eller iPad, välj färre dpi. |
| [[Hent kartdata]] | Gator hämtas för högst 15 km radie, och byggnader när radien är 4 km eller mindre. | Använd en mindre radie för att få med alla gator. |
| Egna namn på kartan | 200 namn på högst 80 tecken | Använd korta namn så att de får plats. |
| JEF-fil för broderi | 200 × 200 mm | Välj PES eller DST för större ramar. |
| [[QR-kode (PNG)]] | Omkring 2300 tecken i länken | Använd [[Del lenke]] eller [[Eksporter som fil]]. |
| [[↶ Angre]] | 80 steg | Spara en uppsättning innan du provar något helt nytt. Stora bilder kan ge färre steg. |
| [[Versjoner]] | 60 för varje design. Därefter tas den äldsta bort. | Exportera viktiga versioner som fil. |
| Lagringsutrymme | Omkring 5 MB totalt för uppsättningar, versioner, typsnitt och handstil. Safari kan ta bort allt efter sju dagar utan användning. | Blir det fullt, ta bort gamla uppsättningar och versioner, eller använd [[Eksporter som fil]]. |

## Felsökning {#feil}

| Problem | Prova detta |
|---|---|
| Arket är tomt | Läs meddelandet på arket. Vissa algoritmer behöver en bild, en kartfil eller en ljudfil. Kontrollera också att lagren inte är dolda. |
| Beräkningen tar lång tid | Sänk inställningar märkta ⚠, eller tryck på [[Avbryt]]. Använd låg detalj medan du provar dig fram. Stora filer, se [Filer och gränser](#grenser). |
| Plotten tar för lång tid | Se [Gör plotten kortare](#optimaliser). |
| Teckningen är för mörk eller för tät | Öka avståndet mellan linjerna, eller använd [[− Demp]] på området. |
| Ljusa områden blir tomma | Använd [[✚ Forsterk]], eller öka [[Svartpunkt: så mye av det mørkeste blir helt mørkt|short]]. |
| Bakgrunden kommer med | Tryck på [[✂ Fjern bakgrunn]] under teckningen, slå på [[Fjern bakgrunn (papirtone, skygger)]], eller använd [[Viskelær]]. |
| Strecken delas upp i små bitar | Öka [[Hold svake streker sammen]] och [[Lukk glipper opp til (mm)|short]] i [[gen:centerline]]. |
| Många små fläckar | Öka [[Fjern flekker mindre enn (mm²)|short]]. |
| Seed ändrar ingenting | Algoritmen använder inte slump. Ändra inställningarna i stället. |
| Kartan saknar gator | Välj ett färdigt område, eller hämta kartdata, se [Karta över en annan plats](#andresteder). |
| Teckningen har fel storlek i Inkscape | Kontrollera pappersformatet i båda programmen, och att filen inte har skalats vid importen. |
| Färgerna träffar inte varandra | Slå på registreringsmärken, och flytta inte arket mellan lagren. |
| Kulspetspennan börjar utan bläck | Använd [[Prøvestrek i margen før hvert lag]] eller [[Startsløyfe for kulepenn (mm, 0 = av)|short]]. |
| Skrivbordsikonen visar webbläsarens logotyp | Följ råden under [[Installer som app og bruk uten nett]]. |

Hittar du ett fel, eller saknar du något? Använd [[Tilbakemelding]] i panelen, eller skriv till [urticaopenplot@gmail.com](mailto:urticaopenplot@gmail.com). Inställningskoden bifogas, så att designen kan göras på nytt.

## Alla algoritmer {#alle}

Programmet har {{count}} algoritmer i {{groups}} grupper. Bilderna visar standardinställningarna.

{{algorithms}}

## Användbara verktyg {#verktoy}

| Du ska göra | Gratis verktyg |
|---|---|
| Beskärning och kontrast i bilder | [GIMP](https://www.gimp.org/), [Photopea](https://www.photopea.com/) |
| Former och namnteckning som SVG | [Inkscape](https://inkscape.org/) |
| Kortare ljudklipp | [Audacity](https://www.audacityteam.org/) |
| 3D-modeller (STL) | [Tinkercad](https://www.tinkercad.com/), [Printables](https://www.printables.com/) |
| Kartor och egna kartdata | [QGIS](https://qgis.org/) |
| Bearbetning av plotterfiler | [vpype](https://github.com/abey79/vpype) |
| Hitta fler plotterverktyg | [awesome-plotters](https://github.com/beardicus/awesome-plotters) |

## Källor och licens {#kilder}

Algoritmerna är skrivna från grunden, men bygger på idéer, forskning och konst från många. Tack till alla nedan. Själva programmet har licensen GPL-3.0 (© 2026 Urtica design). Logotypen för Urtica design och ikonen för UrticaOpenPlot ingår inte i licensen.

### Data och kod från andra {#datakilder}

{{datacredits}}

### Källor till algoritmerna {#algokilder}

{{credits}}

### Läs mer {#litteratur}

{{literature}}
