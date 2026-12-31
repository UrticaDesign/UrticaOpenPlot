# Insekter og edderkopper sporet fra gamle bøker

1. Last ned siden i full størrelse fra Internet Archive (`book` og `leaf` i `plates.py`) som `<bok>_<blad>.jpg`.
2. `python3 tools/insects/trace.py <mappe> <dyr>` sporer strekene, og legger bilder av originalen (`<dyr>_o.png`) og strekene (`<dyr>_a.png`) i mappen. Den skriver også hvor mye av trykksverten som ikke fikk en strek.
3. `python3 tools/insects/export.py <mappe> <dyr>` skriver `core/insects/` og `assets/plates/insect-<dyr>.jpg`.

- Dyr på hvitt papir: tall og målestreker tas bort med `erase`, eller dyret ringes inn med `poly`.
- Dyr i et motiv (`scene`): kroppen skilles ut som hos pattedyrene (`tools/mammals/`). Vingene følger sin egen kantstrek, ut fra punkter på den (`wings`).
- Håndkolorerte stikk (`wash`): fargen regnes som grunn, og bare det som er svart eller mørkere enn fargen ved siden av, er strek (`wash.py`).

Trenger numpy, scipy, scikit-image, opencv og Pillow.
