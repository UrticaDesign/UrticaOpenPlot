@echo off
rem UrticaOpenPlot: kopierer programmet til din egen brukermappe og lager et ikon
rem pa skrivebordet og i Start-menyen. Krever ikke administrator.
set "DIR=UrticaOpenPlot"
set "PAGE=UrticaOpenPlot.html"
rem Programmet het for "Urtica OpenPlot". Noen nettlesere knytter lagrede oppsett til stedet filen ligger,
rem sa en eldre installasjon oppdateres der den er. Ikonene far det nye navnet.
if exist "%LOCALAPPDATA%\Urtica OpenPlot\urtica-openplot.html" set "DIR=Urtica OpenPlot"
if exist "%LOCALAPPDATA%\Urtica OpenPlot\urtica-openplot.html" set "PAGE=urtica-openplot.html"
set "DEST=%LOCALAPPDATA%\%DIR%"
if not exist "%DEST%" mkdir "%DEST%"
copy /Y "%~dp0UrticaOpenPlot.html" "%DEST%\%PAGE%" >nul
copy /Y "%~dp0UrticaOpenPlot.ico" "%DEST%\" >nul
powershell -NoProfile -Command "$w=New-Object -ComObject WScript.Shell; $t=Join-Path $env:DEST $env:PAGE; $i=Join-Path $env:DEST 'UrticaOpenPlot.ico'; foreach($f in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'))){ $o=Join-Path $f 'Urtica OpenPlot.lnk'; if(Test-Path $o){ Remove-Item $o }; $s=$w.CreateShortcut((Join-Path $f 'UrticaOpenPlot.lnk')); $s.TargetPath=$t; $s.IconLocation=$i; $s.Description='UrticaOpenPlot (uten nett)'; $s.Save() }"
echo.
echo Ferdig: UrticaOpenPlot ligger pa skrivebordet og i Start-menyen.
echo Faerdig: UrticaOpenPlot ligger pa skrivebordet og i Start-menuen.
echo Done: UrticaOpenPlot is on the desktop and in the Start menu.
pause
