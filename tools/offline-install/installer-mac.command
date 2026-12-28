#!/bin/sh
# UrticaOpenPlot: lager et lite program i «Programmer» i hjemmemappen, med ikon, og en snarvei på skrivebordet.
# Første gang: høyreklikk denne filen og velg «Åpne» (macOS spør fordi filen er lastet ned).
set -e
SRC="$(cd "$(dirname "$0")" && pwd)"
APP="$HOME/Applications/UrticaOpenPlot.app"
rm -rf "$APP"
# Programmet het før «Urtica OpenPlot». Den gamle utgaven laget av denne filen ryddes bort
rm -rf "$HOME/Applications/Urtica OpenPlot.app"
[ -L "$HOME/Desktop/Urtica OpenPlot" ] && rm -f "$HOME/Desktop/Urtica OpenPlot"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$SRC/UrticaOpenPlot.html" "$SRC/UrticaOpenPlot.icns" "$APP/Contents/Resources/"
cat > "$APP/Contents/MacOS/UrticaOpenPlot" <<'LAUNCH'
#!/bin/sh
open "$(dirname "$0")/../Resources/UrticaOpenPlot.html"
LAUNCH
chmod +x "$APP/Contents/MacOS/UrticaOpenPlot"
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>UrticaOpenPlot</string>
  <key>CFBundleDisplayName</key><string>UrticaOpenPlot</string>
  <key>CFBundleIdentifier</key><string>design.urtica.openplot</string>
  <key>CFBundleExecutable</key><string>UrticaOpenPlot</string>
  <key>CFBundleIconFile</key><string>UrticaOpenPlot</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
</dict>
</plist>
PLIST
touch "$APP"
ln -sfn "$APP" "$HOME/Desktop/UrticaOpenPlot"
echo "Ferdig: UrticaOpenPlot ligger i Programmer (i hjemmemappen) og på skrivebordet."
echo "Færdig: UrticaOpenPlot ligger i Programmer (i hjemmemappen) og på skrivebordet."
echo "Done: UrticaOpenPlot is in Applications (in your home folder) and on the desktop."
