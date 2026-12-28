@echo off
setlocal
cd /d "%~dp0"
(
  echo window.POLAROID_LIST = [
  for %%F in (*.png *.jpg *.jpeg *.webp) do echo   "%%~nxF",
  echo ];
) > polaroid.js
echo Selesai! polaroid.js berhasil diperbarui.
pause