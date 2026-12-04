import os
import shutil
import sys
from pathlib import Path
from typing import Dict

# Disable Rust Xet upload middleware if network/proxy blocks xet-write-token
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")

from huggingface_hub import HfApi

ROOT_DIR = Path(__file__).resolve().parent
ENV_FILE = ROOT_DIR / ".env"
DIST_DIR = ROOT_DIR / "frontend" / "dist"


def load_env_file(path: Path) -> Dict[str, str]:
    env_vars: Dict[str, str] = {}
    if not path.exists():
        return env_vars
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        env_vars[key] = val
    return env_vars


def main() -> int:
    env_vars = load_env_file(ENV_FILE)
    token = (
        os.environ.get("HF_TOKEN")
        or env_vars.get("HF_TOKEN")
        or env_vars.get("HUGGINGFACE_TOKEN")
        or env_vars.get("HUGGINGFACEHUB_API_TOKEN")
    )
    repo_id = (
        os.environ.get("HF_SPACE_REPO")
        or env_vars.get("HF_SPACE_REPO")
        or "kiasofficaial/riceguard-ai"
    )

    if not token or token == "your_token_here":
        print("[RiceGuard Deploy] ERROR: HF_TOKEN not found in .env or environment.", file=sys.stderr)
        return 1

    index_html = DIST_DIR / "index.html"
    if not index_html.exists():
        print(f"[RiceGuard Deploy] ERROR: {index_html} missing. Build frontend first.", file=sys.stderr)
        return 1

    # Ensure 404.html SPA fallback exists
    shutil.copy2(index_html, DIST_DIR / "404.html")

    # Ensure Space README.md YAML frontmatter exists in dist for static SDK
    space_readme = DIST_DIR / "README.md"
    space_readme.write_text(
        "---\n"
        "title: RiceGuard AI\n"
        "emoji: 🌾\n"
        "colorFrom: green\n"
        "colorTo: gray\n"
        "sdk: static\n"
        "pinned: false\n"
        "---\n\n"
        "# RiceGuard AI — Intelligent Rice Crop Weed Detection\n",
        encoding="utf-8",
    )

    print(f"[RiceGuard Deploy] Deploying frontend/dist to Hugging Face Space: {repo_id}")
    api = HfApi(token=token)
    api.create_repo(
        repo_id=repo_id,
        repo_type="space",
        space_sdk="static",
        exist_ok=True,
    )
    api.upload_folder(
        folder_path=str(DIST_DIR),
        repo_id=repo_id,
        repo_type="space",
        commit_message="Production update from local workspace",
    )
    print(f"[RiceGuard Deploy] Live Space updated: https://huggingface.co/spaces/{repo_id}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
