"""Offline contract tests. Only the provider call is replaced."""

import unittest
from datetime import datetime, timezone
from unittest.mock import patch

from agent.account_usage import AccountUsageSnapshot, AccountUsageWindow
from fastapi import FastAPI
from fastapi.testclient import TestClient

from dashboard import plugin_api

NOW = datetime(2026, 1, 1, tzinfo=timezone.utc)


class UsageTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(plugin_api.router)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.fetch = self.enterContext(patch.object(plugin_api, "fetch_account_usage"))

    def read(self, *windows, **kwargs):
        self.fetch.return_value = AccountUsageSnapshot(
            "openai-codex", "usage_api", NOW, windows=windows, **kwargs
        )
        return self.client.get("/usage")

    def test_partial(self):
        r = self.read(
            AccountUsageWindow("Session", "invalid"), AccountUsageWindow("Weekly", 0)
        )
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["windows"], {"7d": {"used": 0, "reset": None}})

    def test_scope(self):
        r = self.read(
            AccountUsageWindow("Session", 55),
            AccountUsageWindow("Session", 99, scope="model"),
        )
        self.assertEqual(r.json()["windows"]["5h"]["used"], 55)

    def test_allowlist_and_units(self):
        r = self.read(
            AccountUsageWindow("Weekly", 100, NOW),
            AccountUsageWindow("Session", 0),
            plan="Pro",
            identity="private",
            details=("hidden",),
        )
        self.fetch.assert_called_once_with("openai-codex")
        ms = NOW.timestamp() * 1000
        self.assertEqual(
            r.json(),
            {
                "plan": "Pro",
                "at": ms,
                "windows": {
                    "7d": {"used": 100, "reset": ms},
                    "5h": {"used": 0, "reset": None},
                },
            },
        )
        self.assertEqual(r.headers["cache-control"], "no-store")

    def test_invalid(self):
        for bad in (float("nan"), float("inf"), None, -1, 101, True):
            with self.subTest(bad=bad):
                self.assertEqual(
                    self.read(AccountUsageWindow("Session", bad)).status_code, 503
                )
        self.assertEqual(self.read(AccountUsageWindow("Other", 42)).status_code, 503)

    def test_unavailable(self):
        self.assertEqual(self.read(unavailable_reason="offline").status_code, 503)
        self.fetch.side_effect = TimeoutError("private")
        r = self.client.get("/usage")
        self.assertEqual(r.status_code, 503)
        self.assertNotIn("private", r.text)
        self.assertEqual(r.headers.get("cache-control"), "no-store")

    def test_no_mutations(self):
        self.assertEqual(self.client.post("/usage").status_code, 405)
        self.fetch.assert_not_called()
