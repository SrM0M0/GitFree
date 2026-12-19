import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import os
import shutil
import subprocess
import guard

class GuardTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.source=self.root/'demo'
        self.out=self.root/'reports'
        self.source.mkdir()
        (self.source/'main.py').write_text('print(1)')
    def check(self,*args,ok=True):
        cli=['guard.py',str(self.source),'--output',str(self.out),*map(str,args)]
        with patch('sys.argv',cli):
            result=guard.main()
        report=json.loads((self.out/'report.json').read_text())
        self.assertEqual(result,0 if ok else 2,report)
        return report

    def test_local_advice_cannot_unblock(self):
        from unittest.mock import MagicMock
        model=self.root/'test.gguf'
        model.touch()
        module=MagicMock()
        module.Llama.return_value.create_chat_completion.return_value={'choices':[{'message':{'content':'Simulación de consejo'}}]}
        with patch.dict(os.environ,PATH=''), patch.dict('sys.modules',llama_cpp=module):
            report=self.check('--model',model,ok=False)
        self.assertIn('Simulación',report['advice'])
        self.assertEqual(module.Llama.call_args.kwargs['n_gpu_layers'],0)
        self.assertEqual(report['status'],'BLOQUEADO')

    def test_scanner_missing(self):
        with patch.dict(os.environ,PATH=''):
            self.check(ok=False)
    @patch('guard.antivirus',return_value=True)
    def test_findings(self,scan):
        (self.source/'<bad>.py').write_text('if )')
        (self.source/'config.json').write_text('{')
        for n in ('a','b'):
            (self.source/(n+'.meta')).write_text('guid: '+'a'*32)
        (self.source/'merge.cs').write_text('<'*7+' HEAD')
        log=self.root/'unity.log'
        log.write_text('Assets/Menu.cs(54,2): error CS0103: secret-text')
        report=self.check('--log',log,ok=False)
        self.assertEqual(report['counts']['BLOQUEO'],4)
        page=(self.out/'index.html').read_text()
        self.assertIn('CS0103',page)
        self.assertNotIn('secret-text',page)
        self.assertNotIn('<bad>',page)
    @patch('guard.antivirus',return_value=True)
    def test_deletion(self,scan):
        for i in range(12):
            (self.source/str(i)).touch()
        digest=self.check()['digest']
        self.check('--baseline',digest)
        for i in range(10):
            (self.source/str(i)).unlink()
        self.assertEqual(self.check(ok=False)['removed'],10)
    @patch('guard.antivirus',return_value=True)
    def test_unapproved(self,scan):
        digest=self.check()['digest']
        self.check('--build','node','--approve',digest,ok=False)
        (self.source/'main.py').write_text('print(2)')
        self.check('--build','node','--trusted','--approve',digest,ok=False)
        self.assertFalse((self.out/'build.log').exists())
    @unittest.skipUnless(shutil.which('npm'),'requiere npm')
    def test_package(self):
        (self.source/'package.json').write_text(json.dumps({'name':'test','version':'1.0.0','scripts':{'build':'mkdir dist && echo ok > dist/page'}}))
        subprocess.run(['npm','install','--offline','--package-lock-only'],cwd=self.source,check=True)
        with patch('guard.antivirus',return_value=True):
            digest=self.check()['digest']
        args=['--build','node','--trusted','--approve',digest]
        def reject(path,report):
            if path.suffix=='.zip':
                guard.finding(report,'BLOQUEO','ZIP','Alerta de prueba')
                return False
            return True
        with patch('guard.antivirus',side_effect=reject):
            self.check(*args,ok=False)
            self.assertFalse(list(self.out.glob('*.zip')))
        with patch('guard.antivirus',return_value=True):
            package=self.check(*args)['package']
            self.assertTrue((self.out/package).exists())

if __name__=='__main__':
    unittest.main()
