#!/usr/bin/env python3
"""
Live test script for Phase 4 API endpoints.
Run against a deployed backend to verify all features work.

Usage:
    python test_live_phase4.py --base-url https://api.example.com --token YOUR_ACCESS_TOKEN

Or set environment variables:
    export LIVE_API_URL=https://api.example.com
    export LIVE_ACCESS_TOKEN=YOUR_ACCESS_TOKEN
    python test_live_phase4.py
"""

import argparse
import asyncio
import os
import sys
from dataclasses import dataclass
from typing import Any
from uuid import UUID

import httpx


@dataclass
class TestResult:
    name: str
    passed: bool
    status_code: int | None
    response: Any
    error: str | None = None


class Phase4Tester:
    def __init__(self, base_url: str, access_token: str):
        self.base_url = base_url.rstrip("/")
        self.access_token = access_token
        self.headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        }
        self.results: list[TestResult] = []
        self.roadmap_step_id: UUID | None = None

    def _record(self, name: str, passed: bool, status_code: int | None, response: Any, error: str | None = None):
        self.results.append(TestResult(name, passed, status_code, response, error))
        status = "PASS" if passed else "FAIL"
        detail = f" (status={status_code})" if status_code else ""
        if error:
            detail += f" - {error}"
        print(f"  [{status}] {name}{detail}")
        if response is not None and not passed:
            print(f"       Response: {response}")

    async def test_health(self, client: httpx.AsyncClient) -> TestResult:
        """GET /health (no auth required)"""
        try:
            resp = await client.get(f"{self.base_url}/health")
            passed = resp.status_code == 200 and resp.json().get("status") == "ok"
            self._record("GET /health", passed, resp.status_code, resp.json())
        except Exception as e:
            self._record("GET /health", False, None, None, str(e))
        return self.results[-1]

    async def test_profile_get(self, client: httpx.AsyncClient) -> TestResult:
        """GET /api/profile"""
        try:
            resp = await client.get(f"{self.base_url}/api/profile", headers=self.headers)
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            self._record("GET /api/profile", passed, resp.status_code, data)
        except Exception as e:
            self._record("GET /api/profile", False, None, None, str(e))
        return self.results[-1]

    async def test_profile_put(self, client: httpx.AsyncClient) -> TestResult:
        """PUT /api/profile - save preferences"""
        payload = {
            "goal": "data_analyst",
            "current_level": "beginner",
            "known_skills": ["excel", "sql"],
            "preferred_formats": ["video", "article"],
            "preferred_language": "en",
            "budget": "free_only",
            "weekly_hours": 10,
        }
        try:
            resp = await client.put(f"{self.base_url}/api/profile", headers=self.headers, json=payload)
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            self._record("PUT /api/profile", passed, resp.status_code, data)
        except Exception as e:
            self._record("PUT /api/profile", False, None, None, str(e))
        return self.results[-1]

    async def test_recommendations(self, client: httpx.AsyncClient) -> TestResult:
        """GET /api/recommendations"""
        try:
            resp = await client.get(f"{self.base_url}/api/recommendations", headers=self.headers)
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            if passed and data:
                print(f"       Goal: {data.get('goal')}, Items: {len(data.get('items', []))}")
            self._record("GET /api/recommendations", passed, resp.status_code, data)
        except Exception as e:
            self._record("GET /api/recommendations", False, None, None, str(e))
        return self.results[-1]

    async def test_resources(self, client: httpx.AsyncClient) -> TestResult:
        """GET /api/resources?topic=data_analyst"""
        try:
            resp = await client.get(
                f"{self.base_url}/api/resources",
                headers=self.headers,
                params={"topic": "data_analyst"},
            )
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            if passed and data:
                print(f"       Resources found: {len(data)}")
            self._record("GET /api/resources?topic=data_analyst", passed, resp.status_code, data)
        except Exception as e:
            self._record("GET /api/resources?topic=data_analyst", False, None, None, str(e))
        return self.results[-1]

    async def test_mentor_chat(self, client: httpx.AsyncClient) -> TestResult:
        """POST /api/mentor/chat"""
        payload = {
            "message": "What are the best free resources to learn SQL for data analysis?",
            "context": {
                "goal": "data_analyst",
                "current_level": "beginner",
                "known_skills": ["excel"],
            },
        }
        try:
            resp = await client.post(f"{self.base_url}/api/mentor/chat", headers=self.headers, json=payload)
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            if passed and data:
                print(f"       Answer length: {len(data.get('answer', ''))}, Sources: {len(data.get('sources', []))}")
            self._record("POST /api/mentor/chat", passed, resp.status_code, data)
        except Exception as e:
            self._record("POST /api/mentor/chat", False, None, None, str(e))
        return self.results[-1]

    async def test_roadmap_get_initial(self, client: httpx.AsyncClient) -> TestResult:
        """GET /api/roadmap (initial)"""
        try:
            resp = await client.get(f"{self.base_url}/api/roadmap", headers=self.headers)
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            if passed and data and data.get("steps"):
                self.roadmap_step_id = UUID(data["steps"][0]["id"])
                print(f"       Goal: {data.get('goal')}, Steps: {len(data['steps'])}, First step ID: {self.roadmap_step_id}")
            self._record("GET /api/roadmap (initial)", passed, resp.status_code, data)
        except Exception as e:
            self._record("GET /api/roadmap (initial)", False, None, None, str(e))
        return self.results[-1]

    async def test_progress_post(self, client: httpx.AsyncClient) -> TestResult:
        """POST /api/progress - mark first step complete"""
        if not self.roadmap_step_id:
            self._record("POST /api/progress", False, None, None, "No step ID from roadmap")
            return self.results[-1]

        payload = {"step_id": str(self.roadmap_step_id), "status": "completed"}
        try:
            resp = await client.post(f"{self.base_url}/api/progress", headers=self.headers, json=payload)
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            if passed and data:
                print(f"       Completion: {data.get('completion_percentage')}%, Next: {data.get('next_action', {}).get('title') if data.get('next_action') else 'Done'}")
            self._record("POST /api/progress", passed, resp.status_code, data)
        except Exception as e:
            self._record("POST /api/progress", False, None, None, str(e))
        return self.results[-1]

    async def test_roadmap_get_verify(self, client: httpx.AsyncClient) -> TestResult:
        """GET /api/roadmap - verify progress persisted"""
        try:
            resp = await client.get(f"{self.base_url}/api/roadmap", headers=self.headers)
            passed = resp.status_code == 200
            data = resp.json() if resp.status_code < 500 else None
            if passed and data:
                completed = sum(1 for s in data.get("steps", []) if s.get("status") == "completed")
                print(f"       Completion: {data.get('completion_percentage')}%, Completed steps: {completed}")
                # Verify the step we marked is actually completed
                if self.roadmap_step_id:
                    step = next((s for s in data.get("steps", []) if s["id"] == str(self.roadmap_step_id)), None)
                    if step and step.get("status") != "completed":
                        passed = False
                        self._record("GET /api/roadmap (verify)", False, resp.status_code, data, "Step not marked as completed")
                        return self.results[-1]
            self._record("GET /api/roadmap (verify)", passed, resp.status_code, data)
        except Exception as e:
            self._record("GET /api/roadmap (verify)", False, None, None, str(e))
        return self.results[-1]

    async def run_all(self) -> list[TestResult]:
        """Run all tests in sequence."""
        # Increase timeout for mentor chat which calls external LLM
        timeout = httpx.Timeout(60.0, connect=10.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            print(f"\nTesting against: {self.base_url}")
            print("=" * 60)

            await self.test_health(client)
            await self.test_profile_get(client)
            await self.test_profile_put(client)
            await self.test_recommendations(client)
            await self.test_resources(client)
            await self.test_mentor_chat(client)
            await self.test_roadmap_get_initial(client)
            await self.test_progress_post(client)
            await self.test_roadmap_get_verify(client)

        return self.results

    def print_summary(self):
        """Print test summary."""
        print("\n" + "=" * 60)
        print("SUMMARY")
        print("=" * 60)
        passed = sum(1 for r in self.results if r.passed)
        total = len(self.results)
        for r in self.results:
            status = "PASS" if r.passed else "FAIL"
            print(f"  [{status}] {r.name}")
        print(f"\nTotal: {total}, Passed: {passed}, Failed: {total - passed}")
        if passed == total:
            print("\n✅ All tests passed!")
        else:
            print(f"\n❌ {total - passed} test(s) failed.")
        return passed == total


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Phase 4 live API test suite")
    parser.add_argument("--base-url", default=os.getenv("LIVE_API_URL"), help="Base URL of deployed API (or set LIVE_API_URL env var)")
    parser.add_argument("--token", default=os.getenv("LIVE_ACCESS_TOKEN"), help="Access token for auth (or set LIVE_ACCESS_TOKEN env var)")
    return parser.parse_args()


async def main():
    args = parse_args()

    if not args.base_url:
        print("Error: --base-url or LIVE_API_URL environment variable required")
        sys.exit(1)
    if not args.token:
        print("Error: --token or LIVE_ACCESS_TOKEN environment variable required")
        sys.exit(1)

    tester = Phase4Tester(args.base_url, args.token)
    await tester.run_all()
    success = tester.print_summary()
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    asyncio.run(main())