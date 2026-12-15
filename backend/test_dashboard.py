"""Read-only telemetry and simulated actions. These tests never signal an OS process."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import sys
from backend import storage
if sys.platform == 'linux':
    from backend import policy
    from backend.sampler import Sampler
class DashboardChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.db_patch = patch.object(storage, 'DB_PATH', Path(self.temp.name) / 'verify.db')
        self.db_patch.start()
        storage.init_db()
        self.examples = json.loads(Path(storage.__file__).with_name('examples.json').read_text(encoding='utf-8'))
    def tearDown(self):
        self.db_patch.stop()
        self.temp.cleanup()
    def test_preferences_persist(self):
        self.assertEqual(storage.read_settings()['view'], 'list')
        storage.update_settings({'interval': 2, 'view': 'grid', 'sort': 'name'})
        storage.init_db()
        self.assertEqual(storage.read_settings(), {'interval': 2, 'view': 'grid', 'sort': 'name', 'mode': 'live' if sys.platform == 'win32' else 'demo'})
    def test_simulation_and_audit(self):
        p = self.examples[0]
        for action, expected in [('pause', 'paused'), ('resume', 'running'), ('restart', 'running'), ('terminate', 'terminated')]:
            actual = storage.record_demo(p['name'], p['pid'], p['started'], action)
            self.assertEqual(actual, (expected, 'success'))
        storage.init_db()
        self.assertEqual(storage.demo_states()[str(p['pid'])], 'terminated')
        self.assertEqual(len(storage.activity('demo')), 4)
        self.assertEqual(storage.activity('live'), [])
    def test_protected_or_wrong_identity_not_changed(self):
        keep = next(p for p in self.examples if p['importance'] == 'essential')
        p = self.examples[0]
        self.assertEqual(storage.record_demo(keep['name'], keep['pid'], keep['started'], 'pause')[1], 'blocked')
        self.assertEqual(storage.record_demo(p['name'], p['pid'], p['started'] - 1, 'terminate')[1], 'blocked')
        self.assertEqual(storage.demo_states(), {})
    @unittest.skipUnless(sys.platform == 'linux', 'Linux procfs check')
    def test_live_telemetry_has_no_paths_or_command_lines(self):
        sample = Sampler().dashboard(5)
        self.assertGreater(len(sample['processes']), 0)
        self.assertTrue(0 <= sample['cpu'] <= 100 and 0 <= sample['memory'] <= 100)
        self.assertAlmostEqual(sample['history'][-1]['cpu'], sample['cpu'])
        for p in sample['processes']:
            self.assertFalse({'exe', 'path', 'argv', 'cmdline', 'environ'} & p.keys())
            self.assertNotIn('/', p['name'])
            if p['importance'] in ('essential', 'unknown'):
                self.assertEqual(p['actions'], [])
        first = sample['processes'][0]
        self.assertEqual(len(storage.process_history(first['pid'], first['started'])), 1)
        self.assertEqual(storage.process_history(first['pid'], first['started'] - 1), [])
    @unittest.skipUnless(sys.platform == 'linux', 'Linux pidfd check')
    def test_unavailable_session_cannot_control(self):
        with patch.object(policy, 'desktop_session', return_value=None), patch.object(policy.signal, 'pidfd_send_signal') as send:
            with self.assertRaises(policy.Blocked):
                policy.deliver_action(os.getpid(), 0, 'pause')
            send.assert_not_called()
if __name__ == '__main__':
    unittest.main()
