import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import build_preview


class BuildTests(unittest.TestCase):
    def test_build_uses_allowlist_and_does_not_copy_source(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            source=root/"source"
            source.mkdir()
            (source/"private.txt").write_text("private")
            output=root/"out"
            def fake_export(src,dest,tablets):
                self.assertEqual(src,source)
                self.assertEqual(tablets,["KTU 1.1"])
                dest.mkdir()
                (dest/"manifest.json").write_text("{}")
            with patch.object(build_preview,"export",side_effect=fake_export):
                build_preview.build(source,output,["KTU 1.1"])
            self.assertEqual({p.name for p in output.iterdir()},set(build_preview.ASSETS)|{"data"})
            self.assertFalse((output/"private.txt").exists())
            with self.assertRaises(ValueError):
                build_preview.build(source,output,[])

    def test_failure_leaves_no_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with patch.object(build_preview,"export",side_effect=ValueError("snapshot mismatch")):
                with self.assertRaisesRegex(ValueError,"snapshot mismatch"):
                    build_preview.build(root,root/"out",[])
            self.assertFalse((root/"out").exists())
