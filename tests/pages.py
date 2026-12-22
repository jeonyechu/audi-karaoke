"""Read-only check of live files against an approved Git commit."""
import json
import subprocess
import sys
from urllib.request import urlopen

repo = "jeonyechu/audi-karaoke"
base = "https://jeonyechu.github.io/audi-karaoke/"


def git(*args):
    return subprocess.check_output(["git", *args])


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{repo}/{path}"]))


commit = git("rev-parse", "--verify", sys.argv[1] + "^{commit}").decode().strip()
if api("commits/main")["sha"] != commit:
    sys.exit("Stop: selected commit is not the live branch head.")
build = api("pages/builds/latest")
if build["status"] != "built" or build["commit"] != commit:
    sys.exit("Pages has not confirmed this commit. Check the deployment log.")
files = ["index.html", "en/index.html", "ja/index.html", "zh/index.html",
         "404.html", "data/site.json", "data/reviews.json",
         "admin/index.html", "admin/app.mjs", "admin/config.mjs",
         "admin/content.mjs", "admin/style.css"]
site = json.loads(git("show", commit + ":data/site.json"))
files.extend("assets/images/" + v for v in site["photos"].values())
for path in files:
    url = base + path.removesuffix("index.html")
    with urlopen(url, timeout=20) as response:
        if response.read() != git("show", commit + ":" + path):
            sys.exit("File mismatch: " + path)
        if path.endswith(".mjs") and "javascript" not in response.headers["Content-Type"]:
            sys.exit("Module MIME error: " + path)
        print("OK", url)
