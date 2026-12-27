"""Vercel Serverless Entrypoint for SISA-BIJAK FastAPI Backend."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.api.main import app  # noqa: E402, F401
