#!/bin/bash
cd "$(dirname "$0")" || exit 1
LAGU_DIR="assets/lagu"
mkdir -p "$LAGU_DIR"
python3 - <<'EOF'
import json, os

lagu_dir = os.path.join("assets", "lagu")
exts = {".mp3", ".m4a", ".ogg", ".wav", ".flac", ".aac", ".webm"}
files = sorted(
    f for f in os.listdir(lagu_dir)
    if os.path.isfile(os.path.join(lagu_dir, f)) and os.path.splitext(f)[1].lower() in exts
)
content = (
    "// Daftar lagu otomatis dibuat oleh update-lagu.command\n"
    f"window.PLAYLIST_LAGU = {json.dumps(files, ensure_ascii=False, indent=2)};\n"
)
with open(os.path.join(lagu_dir, "lagu.js"), "w", encoding="utf-8") as out:
    out.write(content)
print(f"Berhasil! Ditemukan {len(files)} lagu di assets/lagu/lagu.js")
EOF
read -r -p "Tekan Enter untuk menutup..."
