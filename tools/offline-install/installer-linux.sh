#!/bin/sh
# UrticaOpenPlot: legger programmet i hjemmemappen, med ikon i programmenyen og på skrivebordet.
# Kjør:  sh installer-linux.sh   (eller dobbeltklikk og velg «Kjør»)
set -e
SRC="$(cd "$(dirname "$0")" && pwd)"
# Ikke en skjult mappe: Firefox og Chromium fra Snap eller Flatpak får ikke åpne filer i skjulte mapper
DEST="$HOME/UrticaOpenPlot"
PAGE="UrticaOpenPlot.html"
# Programmet het før «Urtica OpenPlot». Firefox knytter lagrede oppsett til stedet filen ligger, så en
# eldre installasjon oppdateres der den er. Ikonene får det nye navnet.
if [ -f "$HOME/Urtica OpenPlot/urtica-openplot.html" ]; then
  DEST="$HOME/Urtica OpenPlot"
  PAGE="urtica-openplot.html"
fi
APPS="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$DEST" "$APPS"
cp "$SRC/UrticaOpenPlot.html" "$DEST/$PAGE"
cp "$SRC/UrticaOpenPlot-256.png" "$SRC/UrticaOpenPlot-512.png" "$DEST/"
rm -f "$APPS/urtica-openplot.desktop"
LAUNCHER="$APPS/UrticaOpenPlot.desktop"
cat > "$LAUNCHER" <<DESKTOP
[Desktop Entry]
Type=Application
Version=1.0
Name=UrticaOpenPlot
Comment=SVG for penplottere, uten nett
Exec=xdg-open "$DEST/$PAGE"
Icon=$DEST/UrticaOpenPlot-256.png
Terminal=false
Categories=Graphics;
DESKTOP
chmod +x "$LAUNCHER"
DESK="$(xdg-user-dir DESKTOP 2>/dev/null || true)"
[ -n "$DESK" ] || DESK="$HOME/Desktop"
if [ -d "$DESK" ]; then
  rm -f "$DESK/urtica-openplot.desktop"
  cp "$LAUNCHER" "$DESK/UrticaOpenPlot.desktop"
  chmod +x "$DESK/UrticaOpenPlot.desktop"
  # GNOME: merk snarveien som klarert, så den kan startes med dobbeltklikk
  gio set "$DESK/UrticaOpenPlot.desktop" metadata::trusted true 2>/dev/null || true
fi
update-desktop-database "$APPS" 2>/dev/null || true
echo "Ferdig: UrticaOpenPlot ligger i «$DEST», i programmenyen og på skrivebordet."
echo "Færdig: UrticaOpenPlot ligger i «$DEST», i programmenuen og på skrivebordet."
echo "Done: UrticaOpenPlot is in \"$DEST\", in the applications menu and on the desktop."
echo "GNOME: høyreklikk ikonet og velg «Tillat oppstart» første gang. / højreklik ikonet og vælg «Tillad opstart». / right-click the icon and choose \"Allow Launching\"."
