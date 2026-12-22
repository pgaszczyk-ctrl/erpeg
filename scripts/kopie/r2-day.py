"""One private S01 archive per Warsaw date. Never fetch the archive or log AWS output."""
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Europe/Warsaw")
BUCKET = "erpeg-kopie"


def s3(command, *args):
    env = os.environ.copy()
    for k in ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"):
        env[k] = "".join(env[k].split())
    env.update(AWS_REQUEST_CHECKSUM_CALCULATION="when_required", AWS_PAGER="")
    out = subprocess.run(["aws", "s3api", command, "--endpoint-url", env["R2"],
                          "--bucket", BUCKET, "--output", "json", *args],
                         capture_output=True, env=env, timeout=100)
    if out.returncode:
        raise RuntimeError("R2 " + command + " failed")
    return json.loads(out.stdout or b"{}")


def inventory(prefix):
    result = s3("list-objects-v2", "--prefix", prefix)
    if result.get("IsTruncated"):
        raise RuntimeError("incomplete listing")
    return {entry["Key"]: entry["Size"] for entry in result.get("Contents", [])}


def put(path, digest):
    # Atomic create also protects against a late retry that lost the PUT response.
    s3("put-object", "--key", path.name, "--body", str(path),
       "--if-none-match", "*", "--metadata", "sha256=" + digest)


def check(day, publish=False):
    key = "exp-lore-" + day.strftime("%Y%m%d")
    archive, sidecar = Path(key + ".7z"), Path(key + ".sha256")
    objects = inventory(key)
    # Transition: previous workflow used a UTC timestamp. Only count complete pairs.
    for name in objects:
        if not re.fullmatch(key + r"T[0-9]{4}Z\.7z", name):
            continue
        if objects[name] > 0 and objects.get(name[:-3] + ".sha256", 0) > 0:
            if publish:
                raise RuntimeError("already present")
            return "existing"
    if archive.name not in objects:
        if sidecar.name in objects:
            raise RuntimeError("orphan digest")
        if not publish:
            return "needed"
        if not 0 < archive.stat().st_size <= 100 * 1024**2:
            raise RuntimeError("size guard")
        with archive.open("rb") as f:
            digest = hashlib.file_digest(f, "sha256").hexdigest()
        if sidecar.read_text() != digest + "  " + archive.name + "\n":
            raise RuntimeError("local digest")
        put(archive, digest)
    elif publish:
        raise RuntimeError("archive race")
    head = s3("head-object", "--key", archive.name)
    stored = head["Metadata"]["sha256"]
    if not re.fullmatch("[a-f0-9]{64}", stored) or head["ContentLength"] <= 0:
        raise RuntimeError("metadata")
    if publish and (stored != digest or head["ContentLength"] != archive.stat().st_size):
        raise RuntimeError("archive verification")
    expected = stored + "  " + archive.name + "\n"
    if sidecar.name not in objects:
        # A previous interruption after PUT only needs a new checksum file.
        sidecar.write_text(expected)
        put(sidecar, stored)
    checksum = s3("head-object", "--key", sidecar.name)
    if checksum["ContentLength"] != len(expected) or checksum["Metadata"]["sha256"] != stored:
        raise RuntimeError("sidecar verification")
    return "uploaded" if publish else "existing"


def main():
    today = dt.datetime.now(ZONE).date()
    if os.environ.get("EXPECTED_DAY") and os.environ["EXPECTED_DAY"] != today.isoformat():
        raise RuntimeError("outdated request")
    mode = sys.argv[1]
    if mode not in ("check", "publish"):
        raise RuntimeError("mode")
    if mode == "publish" and os.environ["T"] != today.strftime("%Y%m%d"):
        raise RuntimeError("date changed")
    result = check(today, mode == "publish")
    if mode == "check":
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            print("needed=" + ("true" if result == "needed" else "false"), file=out)
            print("day=" + today.strftime("%Y%m%d"), file=out)
    print("::notice title=S01 R2::" + today.isoformat() + " " + result)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        # Only messages written here can be made public.
        print("::error title=S01 R2::" + (str(exc) if type(exc) is RuntimeError else "verification failed"))
        sys.exit(1)
