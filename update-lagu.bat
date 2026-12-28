@echo off
setlocal
set "BASE_DIR=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$dir = Join-Path $env:BASE_DIR 'assets\lagu'; [System.IO.Directory]::CreateDirectory($dir) | Out-Null; $exts = @('.mp3','.m4a','.ogg','.wav','.flac','.aac','.webm'); $files = @(Get-ChildItem -LiteralPath $dir -File | Where-Object { $exts -contains $_.Extension.ToLowerInvariant() } | Sort-Object Name | ForEach-Object { $_.Name }); $json = if ($files.Count -eq 0) { '[]' } elseif ($files.Count -eq 1) { '[' + (ConvertTo-Json $files[0]) + ']' } else { ConvertTo-Json -InputObject $files }; $content = '// Daftar lagu otomatis dibuat oleh update-lagu.bat' + [Environment]::NewLine + 'window.PLAYLIST_LAGU = ' + $json + ';' + [Environment]::NewLine; [System.IO.File]::WriteAllText((Join-Path $dir 'lagu.js'), $content, (New-Object System.Text.UTF8Encoding $false)); Write-Host ('Berhasil! Ditemukan ' + $files.Count + ' lagu di assets\lagu\lagu.js')"
echo.
pause
