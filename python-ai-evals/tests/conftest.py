import os
import shutil
import subprocess

import pytest

from evals.dataset import load_cases
from support_bot import make_bot


def _has_claude_credentials() -> bool:
    if os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN"):
        return True
    if shutil.which("ant"):
        status = subprocess.run(["ant", "auth", "status"], capture_output=True, text=True)
        return "(active)" in status.stdout
    return False


def pytest_collection_modifyitems(config, items):
    if _has_claude_credentials():
        return
    skip = pytest.mark.skip(reason="no Claude credentials: run `ant auth login` or set ANTHROPIC_API_KEY")
    for item in items:
        if "llm" in item.keywords:
            item.add_marker(skip)


@pytest.fixture(scope="session")
def bot():
    return make_bot()  # EVAL_PROVIDER=offline (default) | claude


CASES = load_cases()

# Known weaknesses of a provider, tracked instead of deleted. strict=True means the test
# turns red when the weakness is fixed, so the list never goes stale.
KNOWN_FAILURES = {
    "offline": {
        "life-01": "extractive baseline ranks the capture sentence above the 409 sentence",
    },
}


def cases(*categories: str, track_known: bool = False):
    provider = os.environ.get("EVAL_PROVIDER", "offline")
    known = KNOWN_FAILURES.get(provider, {}) if track_known else {}
    params = [
        pytest.param(c, id=c.id, marks=pytest.mark.xfail(reason=known[c.id], strict=True)) if c.id in known else pytest.param(c, id=c.id)
        for c in CASES
        if not categories or c.category in categories
    ]
    return pytest.mark.parametrize("case", params)
