# Pattedyr sporet fra Bell 1874 og Brehm 1877 og 1891

1. Last ned siden i full størrelse fra Internet Archive (`histobritishquad00bellrich`, blad `leaf` i `plates.py`, eller boken i `book`) som `<dyr>.jpg`.
2. `python3 tools/mammals/cut.py <mappe> <dyr>` viser utsnittet av dyret mot omgivelsene (`<dyr>_cut.png`). Omrisset tegnes i `plates.py`.
3. `python3 tools/mammals/build.py <mappe> <dyr>` sporer strekene. Omtrent ett minutt per dyr.
4. `python3 tools/mammals/export.py <mappe> <dyr>` skriver `core/mammals/` og `assets/plates/mammal-<dyr>.jpg`.

Innstillinger som ga lange, rene streker: `mask(deep=0, line=3.5)`, tre ganger forstørrelse, penn på omtrent 0,3 mm på A4.
Trenger numpy, scipy, scikit-image, opencv og Pillow.

Svært mørke stikk (elg, oter): sett `ink=dict(floor=.85)`, ellers regnes den svarte pelsen selv som papir og blir flekkete. `gamma=.5` henter i tillegg fram svake riss.
Prøv flere skann av samme bilde. Elgen fra 1877 mistet øyet, mens utgaven fra 1891 i 500 ppi ga det tydelig. Store skann spores ett om gangen (minne).
