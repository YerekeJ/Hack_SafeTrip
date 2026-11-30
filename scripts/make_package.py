#!/usr/bin/env python3
"""Офлайн-пакет: движок, данные и собранный фронт в одном архиве + SHA-256 (ТЗ 7, 10)."""
import hashlib
import os
import subprocess
import tarfile

os.makedirs("dist", exist_ok=True)
if not os.path.exists("web/dist/index.html"):
    subprocess.run(["npm", "ci", "--no-audit", "--no-fund"], cwd="web", check=True)
    subprocess.run(["npm", "run", "build"], cwd="web", check=True)
out = "dist/safetrip-offline.tar.gz"
skip = ("__pycache__", ".pyc")
with tarfile.open(out, "w:gz") as tar:
    for p in ("engine/safetrip", "bin", "data", "web/dist", "Dockerfile", "docker-compose.yml", "Makefile", "README.md"):
        tar.add(p, arcname=f"safetrip/{p}", filter=lambda ti: None if any(s in ti.name for s in skip) else ti)
h = hashlib.sha256(open(out, "rb").read()).hexdigest()
open(out + ".sha256", "w").write(f"{h}  safetrip-offline.tar.gz\n")
print(out, os.path.getsize(out), "байт", h)
