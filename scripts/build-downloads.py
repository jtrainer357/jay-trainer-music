#!/usr/bin/env python3
"""Prepare paid downloads: WAV masters + 320k MP3s + cover per release, a manifest with sizes and CRC32s,
and (with --upload) put every file in the private R2 bucket. Masters live in ./Music (gitignored).

  python3 scripts/build-downloads.py            # encode + manifest only
  python3 scripts/build-downloads.py --upload   # also upload to R2 (skips keys already there)
"""
import json, os, re, subprocess, sys, urllib.request, zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MUSIC = ROOT / 'Music'
OUT = ROOT / 'exports' / 'downloads'          # gitignored build output
MANIFEST = ROOT / 'functions' / '_lib' / 'downloads-manifest.json'
BUCKET = 'jay-trainer-music-downloads'

# release slug (src/_data/releases.json) -> master folder or single file in ./Music
SOURCES = {
    'a-whisper-of-ruin-deluxe': 'Jay Trainer Band - A Whisper Of Ruin (Deluxe Edition)',
    'lifeline': 'Jay Trainer - Lifeline.wav',
    'last-days-of-summer': 'Jay Trainer Band - Last Days Of Summer.wav',
    'the-southern-winds': 'Jay Trainer - The Southern Winds (East Coast Mix).wav',
    'blackout-asylum': 'Jay Trainer - Blackout Asylum (Remastered)',
    'den-of-thieves': 'Jay Trainer - Den Of Thieves',
    'of-the-sun': 'Jay Trainer - Of The Sun',
    'the-waking-hours': 'Jay Trainer - The Waking Hours',
}


def crc32(path):
    crc = 0
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            crc = zlib.crc32(chunk, crc)
    return crc & 0xFFFFFFFF


def parse(wav, folder_name):
    """'Jay Trainer - Of The Sun - 01 Better To Breathe.wav' -> artist, album, track, title."""
    stem = wav.stem
    parts = stem.split(' - ')
    artist = parts[0]
    if len(parts) >= 3:
        album = ' - '.join(parts[1:-1])
        m = re.match(r'(\d+)\s+(.*)', parts[-1])
        track, title = (m.group(1), m.group(2)) if m else ('', parts[-1])
    else:
        album = title = ' - '.join(parts[1:])
        track = '1'
    return artist, album, track, title


releases = {r['slug']: r for r in json.load(open(ROOT / 'src' / '_data' / 'releases.json'))}
manifest = {}
for slug, src in SOURCES.items():
    src_path = MUSIC / src
    wavs = sorted(src_path.glob('*.wav')) if src_path.is_dir() else [src_path]
    artist, album, _, _ = parse(wavs[0], src)
    folder = f'{artist} - {album}'
    cover_src = OUT / slug / 'cover.jpg'
    if not cover_src.exists():  # coverArt is the Bandcamp CDN image
        cover_src.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(releases[slug]['coverArt'], cover_src)
    entry = {'folder': folder, 'formats': {}}
    for fmt in ('wav', 'mp3'):
        out_dir = OUT / slug / fmt
        out_dir.mkdir(parents=True, exist_ok=True)
        files = []
        for wav in wavs:
            a, al, track, title = parse(wav, src)
            if fmt == 'wav':
                path = wav
            else:
                path = out_dir / (wav.stem + '.mp3')
                if not path.exists():
                    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(wav), '-i', str(cover_src),
                                    '-map', '0:a', '-map', '1:v', '-c:a', 'libmp3lame', '-b:a', '320k', '-c:v', 'mjpeg',
                                    '-id3v2_version', '3', '-metadata:s:v', 'title=Album cover', '-disposition:v', 'attached_pic',
                                    '-metadata', f'artist={a}', '-metadata', f'album_artist={a}', '-metadata', f'album={al}',
                                    '-metadata', f'title={title}', '-metadata', f'track={track}',
                                    '-metadata', 'publisher=Briar Patch Records', str(path)], check=True)
            files.append({'key': f'{slug}/{fmt}/{path.name}', 'name': path.name, 'size': path.stat().st_size,
                          'crc32': crc32(path), 'local': str(path)})
        cover_ext = cover_src.suffix
        files.append({'key': f'{slug}/cover{cover_ext}', 'name': f'cover{cover_ext}', 'size': cover_src.stat().st_size,
                      'crc32': crc32(cover_src), 'local': str(cover_src)})
        entry['formats'][fmt] = files
    manifest[slug] = entry
    print(slug, {f: sum(x['size'] for x in v) // (1 << 20) for f, v in entry['formats'].items()}, 'MB')

if '--upload' in sys.argv:
    done = set()
    for slug, entry in manifest.items():
        for fmt, files in entry['formats'].items():
            for f in files:
                if f['key'] in done:
                    continue
                done.add(f['key'])
                ctype = {'.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png'}[Path(f['name']).suffix]
                r = subprocess.run(['npx', 'wrangler', 'r2', 'object', 'put', f"{BUCKET}/{f['key']}", '--file', f['local'],
                                    '--content-type', ctype, '--remote'], cwd=ROOT, capture_output=True, text=True)
                print('uploaded' if r.returncode == 0 else f'FAILED {r.stderr[-300:]}', f['key'], flush=True)
                if r.returncode:
                    sys.exit(1)

for entry in manifest.values():
    for files in entry['formats'].values():
        for f in files:
            f.pop('local', None)
MANIFEST.parent.mkdir(parents=True, exist_ok=True)
json.dump(manifest, open(MANIFEST, 'w'), indent=1)
print('manifest', MANIFEST.relative_to(ROOT))
