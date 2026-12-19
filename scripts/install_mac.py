"""Install an isolated user-level LaunchAgent. Re-run to upgrade the publisher."""
from pathlib import Path
import os
import plistlib
import shutil
import subprocess
import sys
import venv

label = "io.stratospherelabs.nba"
domain = f"gui/{os.getuid()}"
library = Path.home() / "Library"
home = library / "Application Support" / "CourtIndex"
plist = library / "LaunchAgents" / (label + ".plist")
log = library / "Logs" / "CourtIndex.log"
source = Path(__file__).resolve().parent
gh = shutil.which("gh")
if not gh:
    sys.exit("Install GitHub CLI and sign in first.")
home.mkdir(mode=0o700, parents=True, exist_ok=True)
plist.parent.mkdir(parents=True, exist_ok=True)
env = home / "venv"
python = str(env / "bin/python")
venv.create(env, with_pip=True)
subprocess.run([python, "-m", "pip", "install", "-q", "-r", str(source.parent / "requirements.txt")], check=True)
if plist.exists():
    subprocess.run(["launchctl", "bootout", domain, str(plist)], check=False)
for name in ("feeds", "publish", "ratings", "refresh", "schedule"):
    shutil.copy2(source / (name + ".py"), home)
job = dict(Label=label, ProgramArguments=[python, "-u", str(home / "publish.py")],
           WorkingDirectory=str(home), RunAtLoad=True,
           EnvironmentVariables={"PATH": str(Path(gh).parent) + ":/usr/bin:/bin:/usr/sbin:/sbin"},
           StartCalendarInterval=[dict(Minute=m) for m in (0, 15, 30, 45)],
           StandardOutPath=str(log), StandardErrorPath=str(log))
plist.write_bytes(plistlib.dumps(job))
subprocess.run(["launchctl", "bootstrap", domain, str(plist)], check=True)
print("Installed", plist)
