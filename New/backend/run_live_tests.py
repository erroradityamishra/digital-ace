#!/usr/bin/env python3
"""
Runner script for Phase 4 live tests.
Loads configuration from .env and executes the test suite.
"""

import os
import sys
from pathlib import Path

# Add backend to path so we can import test_live_phase4
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

from test_live_phase4 import Phase4Tester


def load_env_file(env_path: Path) -> dict[str, str]:
    """Load key=value pairs from .env file."""
    env_vars = {}
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                env_vars[key.strip()] = value.strip()
    return env_vars


async def main():
    # Look for .env in backend directory and project root
    env_paths = [
        backend_dir / ".env",
        backend_dir.parent / ".env",
        backend_dir.parent.parent / ".env",
    ]

    env_vars = {}
    for env_path in env_paths:
        if env_path.exists():
            print(f"Loading environment from: {env_path}")
            env_vars.update(load_env_file(env_path))

    # Get required values
    base_url = env_vars.get("LIVE_API_URL") or os.getenv("LIVE_API_URL")
    access_token = env_vars.get("LIVE_ACCESS_TOKEN") or os.getenv("LIVE_ACCESS_TOKEN")

    if not base_url:
        print("❌ Error: LIVE_API_URL not found in .env or environment")
        print("   Please set LIVE_API_URL=https://your-api-url.com")
        sys.exit(1)

    if not access_token:
        print("❌ Error: LIVE_ACCESS_TOKEN not found in .env or environment")
        print("   Please set LIVE_ACCESS_TOKEN=your-access-token")
        sys.exit(1)

    print("🚀 Phase 4 Live Test Runner")
    print("=" * 60)

    tester = Phase4Tester(base_url, access_token)
    await tester.run_all()
    success = tester.print_summary()

    sys.exit(0 if success else 1)


if __name__ == "__main__":
    import asyncio
    asyncio.run(main())