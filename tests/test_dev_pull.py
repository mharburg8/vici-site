"""python3 -m unittest discover -s tests -p 'test_*.py'  (live notes merge into feedback/ without clobbering local ones)"""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

spec = importlib.util.spec_from_file_location("dev", Path(__file__).resolve().parent.parent / "dev.py")
dev = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dev)


class PullMerge(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.notes = Path(self.tmp.name)
        mock.patch.object(dev, "NOTES", self.notes).start()
        self.addCleanup(mock.patch.stopall)
        self.addCleanup(self.tmp.cleanup)
        (self.notes / "1.json").write_text(json.dumps({"id": 1, "status": "open", "note": "local"}))

    def test_new_live_notes_get_next_local_number(self):
        added, updated = dev._merge([{"id": 1, "status": "open", "note": "live one"}, {"id": 2, "status": "done", "note": "b"}])
        self.assertEqual((added, updated), (2, 0))
        self.assertEqual(json.loads((self.notes / "1.json").read_text())["note"], "local")  # untouched
        two = json.loads((self.notes / "2.json").read_text())
        self.assertEqual((two["remote_id"], two["note"], two["source"]), (1, "live one", "live"))

    def test_pull_again_adds_nothing_and_updates_status(self):
        dev._merge([{"id": 1, "status": "open", "note": "live"}])
        self.assertEqual(dev._merge([{"id": 1, "status": "open", "note": "live"}]), (0, 0))
        self.assertEqual(dev._merge([{"id": 1, "status": "done", "note": "live"}]), (0, 1))
        self.assertEqual(json.loads((self.notes / "2.json").read_text())["status"], "done")

    def test_junk_from_server_is_skipped(self):
        self.assertEqual(dev._merge(["x", {"id": "3"}, None]), (0, 0))

    def test_done_on_live_note_updates_the_site(self):
        dev._merge([{"id": 7, "status": "open", "note": "live"}])
        with mock.patch.object(dev, "_call") as call:
            dev._set_status(2, "done")
        call.assert_called_once_with("POST", "/admin/api/notes/7/status", {"status": "done"})
        with mock.patch.object(dev, "_call") as call:
            dev._set_status(1, "done")
        call.assert_not_called()

    def test_pull_refuses_without_https(self):
        with mock.patch.dict("os.environ", {"VICI_SITE_URL": "http://x.test", "VICI_FEEDBACK_CLIENT_ID": "a",
                                            "VICI_FEEDBACK_CLIENT_SECRET": "b"}):
            with self.assertRaises(SystemExit):
                dev._remote()


if __name__ == "__main__":
    unittest.main()
