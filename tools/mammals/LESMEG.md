# Pattedyr sporet fra Bell 1874

1. Last ned siden i full størrelse fra Internet Archive (`histobritishquad00bellrich`, blad `leaf` i `plates.py`) som `<dyr>.jpg`.
2. `python3 tools/mammals/cut.py <mappe> <dyr>` viser utsnittet av dyret mot omgivelsene (`<dyr>_cut.png`). Omrisset tegnes i `plates.py`.
3. `python3 tools/mammals/build.py <mappe> <dyr>` sporer strekene. Omtrent ett minutt per dyr.
4. `python3 tools/mammals/export.py <mappe> <dyr>` skriver `core/mammals/` og `assets/plates/mammal-<dyr>.jpg`.

Innstillinger som ga lange, rene streker: `mask(deep=0, line=3.5)`, tre ganger forstørrelse, penn på omtrent 0,3 mm på A4.
Trenger numpy, scipy, scikit-image, opencv og Pillow.
