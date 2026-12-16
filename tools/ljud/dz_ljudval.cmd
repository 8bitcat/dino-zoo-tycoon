@echo off
rem Dino Zoo Tycoon ljudval 16 dec: fel, pip, stall görs om (dz_ljudval.sh), sedan dz_valj.py analys.
rem   tools\ljud\dz_ljudval.cmd gpu:<nr>   Valet och kodningen görs för hand (koda fel=X pip=Y stall=Z), inte auto.
set DZ=%~dp0
set DZ=%DZ:~0,-1%
set DZS=%DZ:\=/%
cd /d D:\GamesProjects\ai-ljud
set PYTHONIOENCODING=utf-8
set LOGG=%DZ%\ut\ljudval.log
if not exist %DZ%\ut mkdir %DZ%\ut
for /f "tokens=2 delims=:" %%a in ("%1") do set DZ_KO_NR=%%a
echo %date% %time% dz_start.cmd %1 (rad %DZ_KO_NR%) >> %LOGG%
"C:\Program Files\nodejs\node.exe" D:\GamesProjects\kontrolltorn\app\jobb\jobb.mjs kor %1 --utan-heavy --agare "jag-skulle-vilja-gora-ett-dino-zoo-tycoo-00" --vakta %DZ%\ut -- "C:\Program Files\Git\bin\bash.exe" "%DZS%/dz_ljudval.sh" >> %LOGG% 2>&1
set RC=%errorlevel%
echo %date% %time% kor slut, kod %RC% >> %LOGG%
if not "%RC%"=="0" goto slut
D:\GamesProjects\ai-ljud\venv-ace\Scripts\python.exe -u %DZ%\dz_valj.py analys > %DZ%\ut\ljudval-analys.log 2>&1
echo %date% %time% ANALYS KLAR, kod %errorlevel% >> %LOGG%
:slut
echo %date% %time% dz_start.cmd SLUT >> %LOGG%
