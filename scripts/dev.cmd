@echo off
rem Starts the Citrix website dev server at http://localhost:3000 and saves its
rem output to build\check-logs\dev.log (ignored by git). Close this window to stop it.
cd /d "%~dp0.."
if not exist "build\check-logs" mkdir "build\check-logs"
rem Make Node and pnpm findable even when they aren't on this window's PATH.
set "PATH=%PATH%;%ProgramFiles%\nodejs;%APPDATA%\npm;%LOCALAPPDATA%\pnpm;%NVM_SYMLINK%"
set "BIN=node_modules\.bin"
where pnpm >nul 2>&1 && (set "USE_PNPM=1") || (set "USE_PNPM=")
echo Starting the dev server at http://localhost:3000 ...
echo Output is saved to build\check-logs\dev.log. Close this window to stop the server.
(
  echo node: & where node
  echo pnpm: & where pnpm
) > "build\check-logs\dev.log" 2>&1
if defined USE_PNPM (
  call pnpm dev >> "build\check-logs\dev.log" 2>&1
) else (
  call "%BIN%\next.cmd" dev >> "build\check-logs\dev.log" 2>&1
)
