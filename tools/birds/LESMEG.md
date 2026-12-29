# Sporing av fugler fra Yarrell

Kjør i samme mappe: `get.py` henter skannene (src.py sier hvilken bok og side), `python3 build3.py [fugl …]` sporer.
Skannene og resultatene ligger i `/root/scans` (stien står i skriptene).

- `ink.py`: `mask()` finner trykksverten, `paths()` gjør den om til pennestreker (midtlinje i tynne, runder innover i brede).
- `cut.py`: skiller fuglen fra omgivelsene. `plates_birds.py`: håndtegnede omriss per fugl. `box.json`: utsnitt.
- `build3.py`: lager `<fugl>.pk3` = (størrelse, Z, data) med `w, h, penPx, outline, bird, ground`; `bird` og `ground` har
  `lines, groups, joins, near, dark`. Alle mål er i skannets bildepunkter ganger 3.
- `bird.py`, `build2.py`, `tune.py`, `ov.py`, `ovc.py`, `sheet3.py`: eldre steg og hjelpere for kontrollbilder.
- `export.py <mappe med .pk3> <mappe med skann> [fugl …]`: skriver `core/birds/<fugl>.js` og det lille bildet av originalen.

Trenger numpy, scipy, scikit-image, numba, opencv-python-headless og Pillow.
