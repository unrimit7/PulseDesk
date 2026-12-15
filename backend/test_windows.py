"""Cross-platform contract tests using synthetic counters, not Windows release acceptance."""
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import Mock, patch
from backend import storage
from backend.windows_sampler import WindowsSampler, classify, Unsupported


def process(pid=42, owner='PC\\user', name='notepad.exe', ticks=1, started=100):
    return Obj(info={'pid': pid, 'username': owner, 'name': name, 'create_time': started,
                     'cpu_times': Obj(user=ticks, system=0), 'status': 'running',
                     'memory_info': Obj(rss=20 * 1024**2)})


class WindowsContract(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        db = patch.object(storage, 'DB_PATH', Path(self.temp.name) / 'test.db')
        db.start()
        self.addCleanup(db.stop)
        storage.init_db()
        self.ps = Mock()
        self.ps.Error = self.ps.NoSuchProcess = self.ps.AccessDenied = OSError
        self.ps.Process.return_value.username.return_value = 'PC\\user'
        self.ps.cpu_times.side_effect = [Obj(user=3, system=2, idle=5), Obj(user=6, system=4, idle=10)]
        self.ps.virtual_memory.return_value = Obj(total=16*1024**3, available=10*1024**3)

    def test_measured_counters_and_read_only_rows(self):
        unreadable = process(pid=43)
        unreadable.info['memory_info'] = None
        self.ps.process_iter.side_effect = [[process()], [process(ticks=2), unreadable]]
        sample = WindowsSampler(self.ps).dashboard(5)
        self.assertEqual(sample['cpu'], 50)
        self.assertEqual(sample['memory'], 37.5)
        self.assertEqual(sample['excludedProcesses'], 1)
        row, = sample['processes']
        self.assertEqual((row['cpu'], row['memory'], row['actions']), (10, 20, []))
        self.assertFalse({'username','exe','cmdline','path','environ'} & row.keys())
        self.assertEqual(len(storage.process_history(42, 100)), 1)

    def test_unreadable_not_replaced_with_examples(self):
        self.ps.process_iter.return_value = []
        with self.assertRaises(Unsupported):
            WindowsSampler(self.ps).dashboard(5)
        self.assertEqual(storage.system_history(0), [])

    def test_protection_and_classification(self):
        self.assertEqual(classify(10, 'lsass.exe', None, 'u')[1], 'essential')
        self.assertEqual(classify(11, 'notepad.exe', 'other', 'u')[1], 'unknown')
        self.assertEqual(classify(12, 'notepad.exe', None, None)[1], 'unknown')
        self.assertEqual(classify(13, 'Notepad.exe', 'u', 'u')[1], 'optional')

    def test_pid_reuse_does_not_copy_counters(self):
        self.ps.process_iter.side_effect = [[process(), process(pid=77, ticks=120, started=100)],
                                            [process(ticks=2), process(pid=77, ticks=1, started=400)]]
        sample = WindowsSampler(self.ps).dashboard(5)
        self.assertEqual(sample['excludedProcesses'], 1)
        self.assertEqual([p['pid'] for p in sample['processes']], [42])

    @unittest.skipUnless(__import__('sys').platform == 'win32', 'Requires actual Windows process table')
    def test_real_windows_pid_and_history(self):
        import os
        sample = WindowsSampler().dashboard(5)
        row = next(p for p in sample['processes'] if p['pid'] == os.getpid())
        self.assertEqual(row['actions'], [])
        self.assertTrue(storage.process_history(row['pid'], row['started']))


if __name__ == '__main__':
    unittest.main()
