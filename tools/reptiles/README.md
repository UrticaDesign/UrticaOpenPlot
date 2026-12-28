# Sporing av frosker, øgler og slanger (påbegynt, på vent)

Original: Thomas Bell, «A History of British Reptiles», 1839 (Internet Archive: historyofbritish1839bell).

1. `pages.py` henter bladene til /home/user/scans (stiene er faste i skriptene).
2. `polys.py` har grove omriss per motiv, lest av bilder fra `grid.py`. `edge.py <motiv>` strammer dem inn langs kanten.
3. `motif.py <motiv>` sporer dyret og eventuelt omgivelsene, og lager et bilde ved siden av originalen.

Trenger numpy, scipy, scikit-image og Pillow. Ingenting er lagt inn i programmet ennå.
