#!/usr/bin/env python3
"""Build the Brazilian fixed-wing airport/runway study catalogue using Python 3.

Usage: python build_runways.py --output brazil-runways.js [--cache /path/to/csvs]
Choose a .json output for expanded named records, .js for a synchronous browser asset.
An empty/absent cache downloads the four sources. Retain a populated cache for
repeatable historical builds; ANAC updates its two CSVs in place. Each result
records the input hashes and source data dates. Runway endpoints from OurAirports
refer to physical pavement ends, not necessarily landing/displaced thresholds.
"""
import argparse
import collections
import csv
import hashlib
import io
import json
import math
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from urllib.request import Request, urlopen

ANAC = "https://sistemas.anac.gov.br/dadosabertos/Aerodromos/"
OA = "https://davidmegginson.github.io/ourairports-data/"
SOURCES = {
    "anac-pub": ANAC + quote("Aeródromos Públicos/Lista de aeródromos públicos/AerodromosPublicos.csv"),
    "anac-pri": ANAC + quote("Aeródromos Privados/Lista de aeródromos privados/Aerodromos Privados/AerodromosPrivados.csv"),
    "oa-airport": OA + "airports.csv",
    "oa-runway": OA + "runways.csv",
}
CIAD = re.compile(r"[A-Z]{2}[0-9]{4}")
RWY_END = re.compile(r"(0?[1-9]|[12][0-9]|3[0-6])([LRC]?)")
FIXED_WING = {"large_airport", "medium_airport", "small_airport"}


def number(value, lower=None, upper=None):
    if value is None or value == "":
        return None
    try:
        n = float(str(value).replace(",", "."))
    except ValueError:
        return None
    if not math.isfinite(n) or lower is not None and n < lower or upper is not None and n > upper:
        return None
    return n


def scaled(value, factor=1, lower=None, upper=None):
    n = number(value, lower, upper)
    return round(n * factor) if n is not None else None


def load_source(cache, key):
    file = cache / (key + ".csv")
    date_file = cache / (key + ".date")
    if not file.exists():
        with urlopen(Request(SOURCES[key], headers={"User-Agent": "AviationManager-Simulator-Data/1.0"}), timeout=75) as response:
            data = response.read()
            modified = response.headers.get("Last-Modified")
        # Keep a failed or partial download from becoming a reusable input.
        if not data or data.lstrip().startswith(b"<"):
            raise ValueError("Unexpected response for " + key)
        file.write_bytes(data)
        if modified:
            date_file.write_text(modified)
    raw = file.read_bytes()
    is_anac = key.startswith("anac-")
    reader = io.StringIO(raw.decode("cp1252" if is_anac else "utf-8-sig"), newline="")
    modified = date_file.read_text().strip() if date_file.exists() else None
    if is_anac:
        header = reader.readline().strip()
        if not header.startswith("Atualizado em:"):
            raise ValueError("Missing ANAC update date in " + key)
        modified = header.split(":", 1)[1].strip()
    return (list(csv.DictReader(reader, delimiter=";" if is_anac else ",")),
            {"id": key, "url": SOURCES[key], "lastModified": modified,
             "sha256": hashlib.sha256(raw).hexdigest()})


def rwy_ident(value):
    m = RWY_END.fullmatch((value or "").strip().upper())
    return f"{int(m[1]):02}{m[2]}" if m else None


def valid_pair(left, right):
    if not left or not right:
        return False
    # A reciprocal pair must agree in number and side (L/R, C/C).
    return ((int(left[:2]) - int(right[:2])) % 36 == 18
            and {"L": "R", "R": "L", "C": "C", "": ""}[left[2:]] == right[2:])


def end(ident, source=None, prefix=None):
    source = source or {}
    field = lambda suffix: source.get(f"{prefix}_{suffix}")
    return {"ident": ident,
            "latitude": number(field("latitude_deg"), -90, 90),
            "longitude": number(field("longitude_deg"), -180, 180),
            "elevationFt": scaled(field("elevation_ft")),
            "headingTrue": number(field("heading_degT"), 0, 360),
            "displacedThresholdM": scaled(field("displaced_threshold_ft"), 0.3048, 0)}


def oa_runways(rows):
    out = collections.defaultdict(dict)
    for row in rows:
        if row["closed"] != "0":
            continue
        lo, hi = rwy_ident(row["le_ident"]), rwy_ident(row["he_ident"])
        if not valid_pair(lo, hi):
            continue
        low, high = sorted([end(lo, row, "le"), end(hi, row, "he")], key=lambda e: e["ident"])
        key = (low["ident"], high["ident"])
        rw = {"low": low, "high": high,
              "lengthM": scaled(row["length_ft"], 0.3048, 1), "widthM": scaled(row["width_ft"], 0.3048, 1),
              "surface": row["surface"].strip() or None,
              "lighted": {"0": False, "1": True}.get(row["lighted"]), "source": "oa-runway"}
        # Some small-airport records actually describe square helicopter pads.
        if rw["lengthM"] and rw["widthM"] and rw["lengthM"] <= rw["widthM"] <= 100:
            continue
        # Short values reported by this source can be truncated feet measurements.
        # Preserve the published designators but withhold the suspect dimension.
        if rw["lengthM"] and rw["lengthM"] < 100:
            rw["lengthM"] = None
        group = out[row["airport_ref"]]
        if key in group:
            # Retain identifiers, but withhold attributes that duplicate rows contradict.
            old = group[key]
            for attr in ("lengthM", "widthM", "surface", "lighted"):
                if old[attr] != rw[attr]:
                    old[attr] = None
            for side in ("low", "high"):
                for attr in rw[side]:
                    if old[side][attr] != rw[side][attr]:
                        old[side][attr] = None
        else:
            group[key] = rw
    return out


def anac_runways(row, extra):
    result = {}
    for index in ("1", "2"):
        raw = row.get("Designação " + index, "")
        ends = [rwy_ident(i) for i in raw.split("/")]
        if len(ends) != 2 or not valid_pair(*ends):
            continue
        lo, hi = sorted(ends)
        oa = extra.get((lo, hi), {})
        length = scaled(row["Comprimento " + index], lower=1)
        width = scaled(row["Largura " + index], lower=1)
        surface = row.get("Superfície " + index, "").strip() or None
        rw = {"low": oa.get("low", end(lo)), "high": oa.get("high", end(hi)), "lengthM": length,
              "widthM": width, "surface": surface, "lighted": oa.get("lighted"),
              "source": "anac-pri", "endpointSource": "oa-runway" if oa else None}
        if (lo, hi) in result:
            # The second slot is often an exact repeat. Retain a single physical runway.
            # Suppress conflicting source dimensions or surfaces rather than pick by position.
            old = result[(lo, hi)]
            for key in ("lengthM", "widthM", "surface"):
                if old[key] != rw[key]:
                    old[key] = None
        else:
            result[(lo, hi)] = rw
    return [result[key] for key in sorted(result)]


def distance_km(a, b, lat, lon):
    if any(v is None for v in (a, b, lat, lon)):
        return math.inf
    # Distance is only used to detect reused codes and conflicting records.
    dlat, dlon = math.radians(lat-a), math.radians(lon-b)
    v = math.sin(dlat/2)**2 + math.cos(math.radians(a))*math.cos(math.radians(lat))*math.sin(dlon/2)**2
    return 12742 * math.asin(min(1, math.sqrt(v)))


def build(inputs, generated):
    anac_records = [(key, r) for key in ("anac-pub", "anac-pri") for r in inputs[key][0]]
    if not all(r.get("CIAD") for _, r in anac_records):
        raise ValueError("Expected a CIAD for each ANAC airport")
    id_counts = collections.Counter(r["Código OACI"] for _, r in anac_records)
    in_brazil = [x for x in inputs["oa-airport"][0] if x["iso_country"] == "BR"]
    sites = [x for x in in_brazil if x["type"] in FIXED_WING]
    helipads = {(s["ident"], s["local_code"]) for s in in_brazil if s["type"] == "heliport"}
    runways = oa_runways(inputs["oa-runway"][0])
    by_ciad, by_code = collections.defaultdict(list), collections.defaultdict(list)
    for site in sites:
        by_ciad[site["local_code"]].append(site)
        for value in {site["icao_code"], site["ident"], site["gps_code"]} - {""}:
            by_code[value].append(site)
    used, out = set(), {}
    registered_ciads = {r["CIAD"] for _, r in anac_records}
    for key, r in anac_records:
        ciad = r["CIAD"]
        code = r["Código OACI"].strip() or None
        if key == "anac-pub" and (code, ciad) in helipads:
            continue
        aid = code if code and id_counts[code] == 1 else ciad
        if aid in out:
            raise ValueError(f"Duplicate primary airport identifier {aid}")
        lat, lon = number(r["LATGEOPOINT"], -90, 90), number(r["LONGEOPOINT"], -180, 180)
        # CIAD is stable across code changes. Never join on a name or nearest airport alone.
        candidates = by_ciad.get(ciad) or by_code.get(code, [])
        candidates = [s for s in candidates if s["id"] not in used
                      and not (s["local_code"] in registered_ciads and s["local_code"] != ciad)
                      and distance_km(lat, lon, number(s["latitude_deg"]), number(s["longitude_deg"])) <= 3]
        site = candidates[0] if len(candidates) == 1 else {}
        if site:
            used.add(site["id"])
        # Keep interdicted sites discoverable with explicit status but withhold selectable runways.
        impeded = r.get("Situação", "").casefold() == "interditado"
        secondary = runways.get(site.get("id"), {})
        if impeded:
            physical = []
        elif key == "anac-pri":
            physical = anac_runways(r, secondary)
        else:
            physical = [secondary[k] for k in sorted(secondary)]
        out[aid] = {"id": aid, "icao": code if re.fullmatch("[A-Z]{4}", code or "") else None,
                    "localCode": code if code and not code.isalpha() else ciad,
                    "ciad": ciad, "iata": site.get("iata_code") or None,
                    "name": r["Nome"].strip(), "city": r["Município"].strip(), "uf": ciad[:2],
                    "latitude": lat, "longitude": lon, "elevationFt": scaled(r["Altitude"], 1/0.3048),
                    "type": "public" if key == "anac-pub" else "private",
                    "status": r.get("Situação") or None, "source": key, "runways": physical}
    # Keep additional civilian or military fixed-wing facilities as secondary records.
    # Do not resurrect a replaced/colliding ANAC identifier or an uncorroborated site
    # without a usable runway. Global OurAirports identifiers such as BR-1234 are
    # local keys, never ICAO designators.
    for s in sites:
        if s["id"] in used or s["local_code"] in registered_ciads:
            continue
        ident = s["ident"]
        if ident in out or any(id_counts[v] for v in (s["icao_code"], s["gps_code"], ident) if v):
            continue
        physical = runways.get(s["id"], {})
        if not physical:
            continue
        ciad = s["local_code"] if CIAD.fullmatch(s["local_code"]) else None
        out[ident] = {"id": ident, "icao": s["icao_code"] if re.fullmatch("[A-Z]{4}",s["icao_code"]) else None,
                      "localCode": s["local_code"] or s["gps_code"] or None, "ciad": ciad,
                      "iata": s["iata_code"] or None, "name": s["name"], "city": s["municipality"] or None,
                      "uf": s["iso_region"].removeprefix("BR-"), "latitude": number(s["latitude_deg"], -90, 90),
                      "longitude": number(s["longitude_deg"], -180, 180), "elevationFt": scaled(s["elevation_ft"]),
                      "type": s["type"], "status": None, "source": "oa-airport",
                      "runways": [physical[k] for k in sorted(physical)]}
    airports = [out[k] for k in sorted(out)]
    physical = [rw for a in airports for rw in a["runways"]]
    for rw in physical:
        low, high = rw["low"], rw["high"]
        raw = (low["latitude"], low["longitude"], high["latitude"], high["longitude"])
        if None in raw:
            continue
        span_m = distance_km(*raw) * 1000
        length = rw["lengthM"]
        # A stale, shifted or duplicated endpoint must not drive a display of the strip.
        if span_m < 20 or length and abs(span_m-length) > max(100, length*0.20):
            for threshold in (low, high):
                threshold["latitude"] = None
                threshold["longitude"] = None
    counts = {"airports": len(airports), "withRunways": sum(bool(a["runways"]) for a in airports),
              "runways": len(physical), "ends": len(physical)*2,
              "withBothEndCoordinates": sum(all(rw[n][f] is not None for n in ("low","high")
                                                    for f in ("latitude","longitude")) for rw in physical)}
    if not all(out[code]["runways"] for code in ("SBBR","SBGR","SBGL","SBGO")):
        raise ValueError("Missing expected public airport/runway coverage")
    return {"schemaVersion": 1, "generatedAt": generated, "sources": [inputs[k][1] for k in SOURCES],
            "counts": counts, "airports": airports}



def compact_asset(result):
    """Store repeated text once and omit unknown trailing columns on runway rows."""
    tables = {}
    indexes = {}
    for field in ("city", "uf", "type", "status", "source", "surface"):
        tables[field] = []
        indexes[field] = {}

    def ref(field, value):
        if value is None:
            return None
        if value not in indexes[field]:
            indexes[field][value] = len(tables[field])
            tables[field].append(value)
        return indexes[field][value]

    def end_row(e):
        values = [e[key] for key in ("ident", "latitude", "longitude", "elevationFt",
                                     "headingTrue", "displacedThresholdM")]
        while values[-1] is None:
            values.pop()
        return values[0] if len(values) == 1 else values

    def runway_row(r):
        values = [end_row(r["low"]), end_row(r["high"]), r["lengthM"], r["widthM"],
                  ref("surface", r["surface"]), r["lighted"], ref("source", r["source"])]
        if r.get("endpointSource"):
            values.append(ref("source", r["endpointSource"]))
        return values

    rows = []
    for a in result["airports"]:
        icao = 1 if a["icao"] == a["id"] else a["icao"]
        ciad = 1 if a["ciad"] == a["id"] else a["ciad"]
        local = a["localCode"]
        if local is not None and local == a["id"]:
            local = 1
        elif local is not None and local == a["ciad"]:
            local = 2
        rows.append([a["id"], a["name"], ref("city", a["city"]), ref("uf", a["uf"]),
                     a["latitude"], a["longitude"], a["elevationFt"], ciad, icao, local,
                     a["iata"], ref("type", a["type"]), ref("status", a["status"]),
                     ref("source", a["source"]), [runway_row(r) for r in a["runways"]]])
    header = {k: v for k, v in result.items() if k != "airports"}

    def js(value):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)

    return """// Brazilian runway study data. Generated by build_runways.py.
(() => {
  'use strict';
  const tables = """ + js(tables) + """;
  const rows = """ + js(rows) + """;
  const metadata = """ + js(header) + """;
  const lookup = (table, key) => key == null ? null : tables[table][key];

  function decodeEnd(packed) {
    const [ident, latitude = null, longitude = null, elevationFt = null,
      headingTrue = null, displacedThresholdM = null] =
      typeof packed === 'string' ? [packed] : packed;
    return {ident, latitude, longitude, elevationFt, headingTrue, displacedThresholdM};
  }

  function decodeRunway([lo, hi, lengthM, widthM, surfaceIndex, lighted, sourceIndex, endSource]) {
    const source = lookup('source', sourceIndex);
    const row = {low: decodeEnd(lo), high: decodeEnd(hi), lengthM, widthM,
      surface: lookup('surface', surfaceIndex), lighted, source};
    if (source === 'anac-pri') row.endpointSource = lookup('source', endSource);
    return row;
  }

  function decodeAirport([id, name, cityIndex, ufIndex, latitude, longitude, elevationFt,
                         ciadCode, icaoCode, local, iata, typeIndex, statusIndex, sourceIndex, strips]) {
    const ciad = ciadCode === 1 ? id : ciadCode;
    const icao = icaoCode === 1 ? id : icaoCode;
    const localCode = local === 1 ? id : local === 2 ? ciad : local;
    return {id, icao, localCode, ciad, iata, name, city: lookup('city', cityIndex),
      uf: lookup('uf', ufIndex), latitude, longitude, elevationFt, type: lookup('type', typeIndex),
      status: lookup('status', statusIndex), source: lookup('source', sourceIndex),
      runways: strips.map(decodeRunway)};
  }
  window.BrRunwayData = {...metadata, airports: rows.map(decodeAirport)};
})();
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--cache", type=Path, help="Four input CSVs named after their source IDs")
    parser.add_argument("--generated-at", help="ISO timestamp for a reproducible build")
    args = parser.parse_args()
    with TemporaryDirectory() as tmp:
        cache = args.cache or Path(tmp)
        cache.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(max_workers=4) as pool:
            inputs = dict(zip(SOURCES, pool.map(lambda key: load_source(cache, key), SOURCES)))
    generated = args.generated_at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    result = build(inputs, generated)
    if args.output.suffix == ".js":
        encoded = compact_asset(result)
    elif args.output.suffix == ".json":
        encoded = json.dumps(result, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n"
    else:
        parser.error("Output file must have extension .js or .json")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    tmp_output = args.output.with_suffix(args.output.suffix + ".tmp")
    tmp_output.write_text(encoded, encoding="utf-8")
    tmp_output.replace(args.output)
    print(json.dumps(result["counts"]))


if __name__ == "__main__":
    main()
