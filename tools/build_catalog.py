#!/usr/bin/env python3
"""Build data/catalog.json for the IRMS download site from the hina-server release mirror.

The source repos are private; the mirror (https://hina-tw.ddns.net/irms-updates) is the public
download channel. Run: python tools/build_catalog.py   (stdlib only)
"""
import json, os, urllib.request

BASE = "https://yuhina.dpdns.org/irms-updates"
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "catalog.json")
PLATFORM = {".exe": "Windows", ".apk": "Android", ".bin": "韌體"}
# Complete flash image (bootloader + partitions + app) for a blank ESP32, written at 0x0.
FULL_IMAGE = "_full_0x0.bin"


def get(path):
    # Cloudflare in front of the mirror rejects urllib's default User-Agent with 403.
    req = urllib.request.Request(f"{BASE}/{path}", headers={"User-Agent": "irms-site-builder/1"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def url(repo, tag, name):
    return f"{BASE}/{repo}/releases/download/{tag}/{name}"


def releases(repo):
    out = []
    for rel in get(f"{repo}/releases.json"):
        tag = rel["tag_name"]
        if tag == "beta-latest":  # rolling pointer, not a version
            continue
        files = {a["name"]: a for a in rel["assets"]}
        main = next((a for a in rel["assets"] if os.path.splitext(a["name"])[1] in PLATFORM and not a["name"].endswith(FULL_IMAGE)), None)
        if not main:
            continue
        extra = [{"name": n, "url": url(repo, tag, n)} for n in files if n != main["name"] and n != "latest.json" and not n.endswith(FULL_IMAGE)]
        out.append({
            "tag": tag, "date": rel["published_at"][:10], "prerelease": rel["prerelease"],
            "platform": PLATFORM[os.path.splitext(main["name"])[1]],
            "file": main["name"], "url": url(repo, tag, main["name"]),
            "size": main["size"], "sha256": main["sha256"], "extra": extra,
        })
    return out


def blank_image():
    """Newest firmware release that ships a full image; the app updates the board from there."""
    for rel in get("IRMS-Firmware/releases.json"):
        for a in rel["assets"]:
            if a["name"].endswith(FULL_IMAGE):
                tag = rel["tag_name"]
                return {"tag": tag, "date": rel["published_at"][:10], "file": a["name"],
                        "url": url("IRMS-Firmware", tag, a["name"]), "size": a["size"], "sha256": a["sha256"]}
    return None


def modules():
    rels = get("IRMS-Modules/releases.json")
    stable = next(r for r in rels if not r["prerelease"])
    tag = stable["tag_name"]
    idx = get(f"IRMS-Modules/releases/download/{tag}/index.json")
    sizes = {a["name"]: a["size"] for a in stable["assets"]}
    out = []
    for m in idx["modules"]:
        out.append({"id": m["id"], "kind": "script", "name": m["name"], "description": m["description"],
                    "version": m["version"], "minApp": m.get("minAppVersion"), "release": tag,
                    "file": m["file"], "url": url("IRMS-Modules", tag, m["file"]),
                    "size": m["size"], "sha256": m["sha256"]})
    for m in idx.get("native", []):
        f = m["files"][0]
        out.append({"id": m["id"] + "-native", "kind": "native", "name": m["name"], "description": m["description"],
                    "version": m["version"], "minApp": m.get("minApp"), "release": tag,
                    "file": f["name"], "url": url("IRMS-Modules", tag, f["name"]),
                    "size": sizes.get(f["name"], f["size"]), "sha256": f["sha256"]})
    return out


def app_releases():
    """IRMS plus the frozen IRMS-archive (v1.0.0 to v1.2.0-beta.18); a tag in both comes from IRMS."""
    cur = releases("IRMS")
    seen = {r["tag"] for r in cur}
    old = [r for r in releases("IRMS-archive") if r["tag"] not in seen]
    return sorted(cur + old, key=lambda r: r["date"], reverse=True)


def module_releases():
    """Every IRMS-Modules release (newest first), each with the module versions it shipped."""
    out = []
    for rel in get("IRMS-Modules/releases.json"):
        tag = rel["tag_name"]
        files = {a["name"]: a for a in rel["assets"]}
        if "index.json" not in files:
            continue
        idx = get(f"IRMS-Modules/releases/download/{tag}/index.json")
        names = [f"{m['name']} {m['version']}" for m in idx["modules"]]
        names += [f"{m['name']} {m['version']}（原生）" for m in idx.get("native", [])]
        main = files["index.json"]
        out.append({
            "tag": tag, "date": rel["published_at"][:10], "prerelease": rel["prerelease"],
            "platform": "模組包", "file": "index.json", "url": url("IRMS-Modules", tag, "index.json"),
            "size": main["size"], "sha256": main["sha256"], "summary": "、".join(names),
            "extra": [{"name": n, "url": url("IRMS-Modules", tag, n)} for n in files if n != "index.json"],
        })
    return out


if __name__ == "__main__":
    from datetime import datetime, timezone
    cat = {"generated": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"), "base": BASE,
           "modules": modules(), "app": app_releases(), "firmware": releases("IRMS-Firmware"),
           "moduleReleases": module_releases(), "blank": blank_image()}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(cat, f, ensure_ascii=False, indent=1)
    print({k: len(v) for k, v in cat.items() if isinstance(v, list)})
