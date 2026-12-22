import datetime as dt
import hashlib
import os
import runpy
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

mod = runpy.run_path(str(Path(__file__).with_name('r2-day.py')))
day = dt.date(2026,12,22)
check = mod['check']
key = "exp-lore-20261222"

class Test(unittest.TestCase):
    def setUp(self):
        self.objects = {}
        self.writes = []
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir,os.getcwd())
        os.chdir(tmp.name)
        self.p = patch.dict(check.__globals__,s3=self.s3)
        self.p.start()
        self.addCleanup(self.p.stop)
        Path(key+'.7z').write_bytes(b'test')
        Path(key+'.sha256').write_text(hashlib.sha256(b'test').hexdigest()+'  '+key+'.7z\n')

    def s3(self,op,*args):
        d = dict(zip(args[::2],args[1::2]))
        if op=='list-objects-v2':
            return {'Contents':[{'Key':k,'Size':v['ContentLength']} for k,v in self.objects.items() if k.startswith(d['--prefix'])]}
        k = d['--key']
        if op=='head-object':
            return self.objects[k]
        self.assertEqual(op,'put-object')
        self.assertEqual(d['--if-none-match'],'*')
        if k in self.objects: raise RuntimeError('412')
        self.writes.append(k)
        self.objects[k] = {'Metadata':{'sha256':d['--metadata'].split('=')[1]},'ContentLength':Path(d['--body']).stat().st_size}

    def test_once(self):
        self.assertEqual(check(day),'needed')
        self.assertEqual(check(day,True),'uploaded')
        for _ in range(11): self.assertEqual(check(day),'existing')
        self.assertEqual(len(self.writes),2)
        with self.assertRaises(RuntimeError): check(day,True)
        self.assertEqual(check(day+dt.timedelta(days=1)),'needed')

    def test_recover(self):
        check(day,True)
        del self.objects[key+'.sha256']
        Path(key+'.sha256').unlink()
        Path(key+'.7z').unlink()
        self.assertEqual(check(day),'existing')
        self.assertEqual(self.writes,[key+'.7z',key+'.sha256',key+'.sha256'])

    def test_legacy(self):
        for suffix in ['.7z','.sha256']:
            self.objects[key+'T0716Z'+suffix]={'ContentLength':30}
        self.assertEqual(check(day),'existing')
        self.assertFalse(self.writes)

    def test_orphan(self):
        self.objects[key+'.sha256']={'ContentLength':100}
        with self.assertRaises(RuntimeError): check(day)

    def test_mismatch(self):
        Path(key+'.sha256').write_text('wrong')
        with self.assertRaises(RuntimeError): check(day,True)
        self.assertFalse(self.writes)

    def test_outage(self):
        with patch.dict(check.__globals__, s3=lambda *a: {'IsTruncated':True}):
            with self.assertRaises(RuntimeError): check(day)
        self.assertFalse(self.writes)

    def test_conflict(self):
        check(day,True)
        self.objects[key+'.sha256']['Metadata']['sha256']='0'*64
        with self.assertRaises(RuntimeError): check(day)

    def test_midnight(self):
        with patch.dict(os.environ,EXPECTED_DAY='2000-01-01'):
            with self.assertRaises(RuntimeError): mod['main']()
        self.assertFalse(self.writes)

if __name__=='__main__': unittest.main()
