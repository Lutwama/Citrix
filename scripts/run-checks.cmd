@echo off
rem Runs the type check, lint and production build for the Citrix website and
rem saves the results in build\check-logs (ignored by git) so Claude can read them.
cd /d "%~dp0.."
if not exist "build\check-logs" mkdir "build\check-logs"
set LOGS=build\check-logs
rem Make Node and pnpm findable even when they aren't on this window's PATH.
set "PATH=%PATH%;%ProgramFiles%\nodejs;%APPDATA%\npm;%LOCALAPPDATA%\pnpm;%NVM_SYMLINK%"
set "BIN=node_modules\.bin"
where pnpm >nul 2>&1 && (set "USE_PNPM=1") || (set "USE_PNPM=")

echo Running type check...
call "%BIN%\tsc.cmd" --noEmit > "%LOGS%\typecheck.log" 2>&1
set TC=%ERRORLEVEL%

echo Running lint...
call "%BIN%\eslint.cmd" . > "%LOGS%\lint.log" 2>&1
set LINT=%ERRORLEVEL%

echo Running production build (this takes a few minutes)...
call "%BIN%\next.cmd" build > "%LOGS%\build.log" 2>&1
set BUILD=%ERRORLEVEL%

(
  echo typecheck exit code: %TC%
  echo lint exit code: %LINT%
  echo build exit code: %BUILD%
  echo finished: %DATE% %TIME%
) > "%LOGS%\summary.txt"

echo.
type "%LOGS%\summary.txt"
echo.
echo Done. You can close this window and tell Claude the checks have finished.
pause
