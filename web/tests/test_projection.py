"""Regression tests for the conservative development projection."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from export_preview import project_annotation


class ProjectionTests(unittest.TestCase):
    def test_nested_comments_and_dictionary_references_not_exported(self):
        row = {
            "id": "a",
            "target": {"start": {"line": "KTU 1.1 II:1", "occurrence": 1, "offset": 0},
                       "end": {"line": "KTU 1.1 II:1", "occurrence": 1, "offset": 2},
                       "exact": "𐎀a", "prefix": "", "suffix": ""},
            "alternatives": [
                {"id": "b", "language": "ugaritic", "writingSystem": "alphabetic",
                 "comments": [{"internal": True, "content": "SECRET"}],
                 "parts": [{"analysis": "a", "comments": ["SECRET"],
                            "lexemes": [{"id": "ULR-1", "references": {"dulat": "SECRET"}}]}]},
                {"id": "c", "reading": "b", "gloss": "second"},
            ],
        }
        got = project_annotation(row)
        self.assertNotIn("SECRET", repr(got))
        self.assertEqual([x["id"] for x in got["alternatives"]], ["b", "c"])
        self.assertEqual(got["target"]["exact"], "𐎀a")
        self.assertEqual(got["alternatives"][0]["parts"][0]["lexemes"], [{"id": "ULR-1"}])


if __name__ == "__main__":
    unittest.main()
