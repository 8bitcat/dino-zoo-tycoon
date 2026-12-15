@echo off
rem Dino Zoo Tycoon: ljudkedjan fristående (överlever att Claude-sessionen slutar).
rem   tools\ljud\dz_start.cmd gpu:<nr>   (ställ dig först i kön: jobb.mjs ny --ko gpu ...)
rem jobb.mjs kor väntar på turen i kön, skickar hjärtslag, har stoppvakt och tar bort raden när kedjan är klar.
rem Efter grafikkortet: dz_valj.py auto (val, kodning till audio/, README, kontroll), utan grafikkort och utanför kön.
set DZ=%~dp0
set DZ=%DZ:~0,-1%
set DZS=%DZ:\=/%
cd /d D:\GamesProjects\ai-ljud
set PYTHONIOENCODING=utf-8
set LOGG=%DZ%\ut\kedja.log
if not exist %DZ%\ut mkdir %DZ%\ut
for /f "tokens=2 delims=:" %%a in ("%1") do set DZ_KO_NR=%%a
echo %date% %time% dz_start.cmd %1 (rad %DZ_KO_NR%) >> %LOGG%
"C:\Program Files\nodejs\node.exe" D:\GamesProjects\kontrolltorn\app\jobb\jobb.mjs kor %1 --utan-heavy --agare "jag-skulle-vilja-gora-ett-dino-zoo-tycoo-00" --vakta %DZ%\ut -- "C:\Program Files\Git\bin\bash.exe" "%DZS%/dz_kedja.sh" >> %LOGG% 2>&1
set RC=%errorlevel%
echo %date% %time% kor slut, kod %RC% >> %LOGG%
if not "%RC%"=="0" goto slut
D:\GamesProjects\ai-ljud\venv-ace\Scripts\python.exe -u %DZ%\dz_valj.py auto > %DZ%\ut\valj.log 2>&1
echo %date% %time% VALJ KLAR, kod %errorlevel% >> %LOGG%
:slut
echo %date% %time% dz_start.cmd SLUT >> %LOGG%
