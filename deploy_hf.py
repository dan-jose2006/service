import os
import shutil
import sys
import time
from pathlib import Path
from typing import Callable, Dict, TypeVar

# Disable Rust Xet upload middleware if network/proxy blocks xet-write-token
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")

from huggingface_hub import HfApi
from huggingface_hub.errors import HfHubHTTPError, RepositoryNotFoundError

ROOT_DIR = Path(__file__).resolve().parent
ENV_FILE = ROOT_DIR / ".env"
DIST_DIR = ROOT_DIR / "frontend" / "dist"
T = TypeVar("T")


def retry_hf(fn: Callable[[], T], label: str, attempts: int = 5) -> T:
    last_err: Exception | None = None
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except RepositoryNotFoundError:
            raise
        except Exception as err:
            last_err = err
            if attempt < attempts:
                wait_s = min(8, attempt * 2)
                print(
                    f"[RiceGuard Deploy] Transient error during {label} "
                    f"(attempt {attempt}/{attempts}): {err}. Retrying in {wait_s}s..."
                )
                time.sleep(wait_s)
    assert last_err is not None
    raise last_err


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


def sync_browser_onnx_assets() -> None:
    """
    Sync rice_weed_detector.onnx and required jsep WASM binaries into both
    frontend/public and frontend/dist for zero-cost static HF Spaces inference.
    """
    model_src = ROOT_DIR / "storage" / "models" / "rice_weed_detector.onnx"
    ort_src = ROOT_DIR / "frontend" / "node_modules" / "onnxruntime-web" / "dist"

    if not model_src.exists():
        raise FileNotFoundError(f"Missing ONNX model: {model_src}")

    for base in (ROOT_DIR / "frontend" / "public", DIST_DIR):
        models_dir = base / "models"
        models_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(model_src, models_dir / "rice_weed_detector.onnx")

        if ort_src.exists():
            ort_dir = base / "ort"
            shutil.rmtree(ort_dir, ignore_errors=True)
            ort_dir.mkdir(parents=True, exist_ok=True)
            for fname in ("ort-wasm-simd-threaded.jsep.wasm", "ort-wasm-simd-threaded.jsep.mjs"):
                src_f = ort_src / fname
                if src_f.exists():
                    shutil.copy2(src_f, ort_dir / fname)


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

    sync_browser_onnx_assets()

    # Ensure 404.html SPA fallback exists
    shutil.copy2(index_html, DIST_DIR / "404.html")

    # Ensure Space README.md YAML frontmatter exists in dist for free static SDK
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
        "# RiceGuard AI — 50k YOLOv8s Rice Crop & Weed Detection\n",
        encoding="utf-8",
    )

    api = HfApi(token=token)
    print(f"[RiceGuard Deploy] Ensuring free Static Space: {repo_id}")
    retry_hf(
        lambda: api.create_repo(
            repo_id=repo_id,
            repo_type="space",
            space_sdk="static",
            exist_ok=True,
        ),
        "create_repo",
    )

    # Check if models/rice_weed_detector.onnx is already up-to-date in the Space
    model_local = DIST_DIR / "models" / "rice_weed_detector.onnx"
    remote_model_ok = False
    try:
        tree = retry_hf(
            lambda: list(api.list_repo_tree(repo_id=repo_id, path_in_repo="models", repo_type="space")),
            "list_repo_tree",
            attempts=2,
        )
        for entry in tree:
            if getattr(entry, "path", "") == "models/rice_weed_detector.onnx":
                if getattr(entry, "size", 0) == model_local.stat().st_size:
                    remote_model_ok = True
                    break
    except Exception:
        remote_model_ok = False

    if not remote_model_ok:
        print(f"[RiceGuard Deploy] Uploading 50k ONNX weights ({model_local.stat().st_size // (1024*1024)} MB)...")
        try:
            retry_hf(
                lambda: api.upload_file(
                    path_or_fileobj=str(model_local),
                    path_in_repo="models/rice_weed_detector.onnx",
                    repo_id=repo_id,
                    repo_type="space",
                    commit_message="Upload 50k YOLOv8s rice_weed_detector.onnx for browser inference",
                ),
                "upload_onnx_model",
                attempts=3,
            )
        except HfHubHTTPError as e:
            print(f"[RiceGuard Deploy] ONNX model upload failed: {e}", file=sys.stderr)
            return 1
    else:
        print("[RiceGuard Deploy] Remote rice_weed_detector.onnx already up to date; skipping redundant upload.")

    print(f"[RiceGuard Deploy] Uploading frontend/dist + WASM runtime to {repo_id}...")
    try:
        retry_hf(
            lambda: api.upload_folder(
                folder_path=str(DIST_DIR),
                repo_id=repo_id,
                repo_type="space",
                ignore_patterns=["models/*"],
                delete_patterns=["assets/*", "ort/*", "index.html", "404.html", "README.md"],
                commit_message="Deploy RiceGuard AI production web app with in-browser YOLOv8s ONNX",
            ),
            "upload_folder",
            attempts=4,
        )
    except HfHubHTTPError as e:
        print(f"[RiceGuard Deploy] Upload failed: {e}", file=sys.stderr)
        return 1

    print(f"[RiceGuard Deploy] Live Space updated: https://huggingface.co/spaces/{repo_id}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
