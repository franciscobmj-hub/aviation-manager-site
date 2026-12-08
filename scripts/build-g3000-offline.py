#!/usr/bin/env python3
"""Build the three ZIP segments consumed by g3000/js/offline.js (Python 3.10+)."""
import argparse
import hashlib
import os
import posixpath
import shutil
import tempfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

MANUALS = ("assets/pc12-pro-cockpit-poster.pdf", "assets/pilots-guide.pdf")
BLOCK = 1 << 20


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []

    def handle_starttag(self, tag, attrs):
        self.paths.extend(v for k, v in attrs if k in ("href", "src") and v)


def check_archive(stream, names):
    with ZipFile(stream) as archive:
        if set(archive.namelist()) != names or len(archive.namelist()) != len(names):
            raise ValueError("Unexpected ZIP contents")
        bad = archive.testzip()
        if bad:
            raise ValueError(f"ZIP checksum failed for {bad}")
        for page in ("index.html", "treino.html"):
            parser = PageLinks()
            parser.feed(archive.read(page).decode("utf-8"))
            for link in parser.paths:
                target = urlsplit(link)
                if target.scheme or target.netloc or not target.path:
                    continue
                rel = posixpath.normpath(posixpath.join(posixpath.dirname(page), unquote(target.path)))
                if rel not in names:
                    raise ValueError(f"{page} links to missing or non-relative asset: {link}")


def copy_range(stream, output, count):
    while count:
        chunk = stream.read(min(count, BLOCK))
        if not chunk:
            raise EOFError("Incomplete ZIP segment")
        output.write(chunk)
        count -= len(chunk)


def checksum(paths):
    digest = hashlib.sha256()
    for path in paths:
        with path.open("rb") as stream:
            for chunk in iter(lambda: stream.read(BLOCK), b""):
                digest.update(chunk)
    return digest.hexdigest()


def build(root, manuals):
    names = {}
    for item in root.rglob("*"):
        name = item.relative_to(root)
        if name.parts[0] == "offline" or item.is_dir():
            continue
        names[name.as_posix()] = item
    for name in MANUALS:
        names[name] = manuals / Path(name).name
    ordered = sorted(set(names) - set(MANUALS)) + list(MANUALS)
    out = root / "offline"
    out.mkdir(exist_ok=True)

    with tempfile.TemporaryDirectory(dir=out) as work:
        tmp = Path(work)
        full = tmp / "trainer.zip"
        offsets = []
        with full.open("w+b") as stream:
            with ZipFile(stream, "w") as archive:
                for name in ordered:
                    entry = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
                    entry.create_system = 3
                    entry.external_attr = 0o100644 << 16
                    entry.compress_type = ZIP_STORED if name in MANUALS else ZIP_DEFLATED
                    with names[name].open("rb") as source, archive.open(entry, "w") as payload:
                        start = stream.tell()
                        shutil.copyfileobj(source, payload, BLOCK)
                    if name in MANUALS:
                        offsets.append((start, start + entry.file_size))
            size = stream.tell()
            check_archive(stream, set(names))
            (poster_start, poster_end), (guide_start, guide_end) = offsets
            pieces = [("start.bin", 0, poster_start), ("middle.bin", poster_end, guide_start), ("end.bin", guide_end, size)]
            for name, start, end in pieces:
                stream.seek(start)
                with (tmp / name).open("wb") as output:
                    copy_range(stream, output, end - start)

        original = checksum([full])
        downloaded = [tmp / "start.bin", names[MANUALS[0]], tmp / "middle.bin", names[MANUALS[1]], tmp / "end.bin"]
        if checksum(downloaded) != original:
            raise ValueError("Downloaded segments do not reassemble into the verified ZIP")
        for name, _, _ in pieces:
            os.replace(tmp / name, out / name)
        print(f"{len(names)} files, {size} bytes, SHA-256 {original}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path, help="directory containing the simulator's index.html")
    parser.add_argument("--manual-dir", type=Path, help="directory containing the two assembled PDFs (default: ROOT/assets)")
    args = parser.parse_args()
    build(args.root.resolve(), (args.manual_dir or args.root / "assets").resolve())


if __name__ == "__main__":
    main()
