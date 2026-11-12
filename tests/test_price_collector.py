import sys, tempfile, unittest, gzip
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).parents[1]/"tools/price-import"))
import collect_shufersal as c
NAME="PriceFull7290027600007-015-012-20261109-185129.gz"
URL="https://pricesprodpublic.blob.core.windows.net/price/"+NAME+"?sig=never-log"
HTML=('<a href="'+URL+'">full</a>').encode()
class CollectorTests(unittest.TestCase):
    def test_completed_file_skips_blob_download(self):
        with tempfile.TemporaryDirectory() as d,patch.object(c,"fetch",return_value=HTML) as fetch:
            def completed(meta):
                self.assertNotIn("url",meta)
                self.assertEqual(meta["branch_id"],"012")
                return True
            result=c.collect("12","PriceFull",d,completed)
            self.assertTrue(result["skipped"])
            self.assertEqual(fetch.call_count,1)
            self.assertEqual(list(Path(d).iterdir()),[])
    def test_new_file_downloads_and_does_not_persist_signature(self):
        with tempfile.TemporaryDirectory() as d,patch.object(c,"fetch",side_effect=[HTML,gzip.compress(b"<Root/>")]):
            result=c.collect("12","PriceFull",d,lambda _:False)
            self.assertEqual(Path(result["xmlPath"]).read_bytes(),b"<Root/>")
            self.assertNotIn("sig",Path(d,NAME+".json").read_text())
    def test_untrusted_host_never_selected(self):
        parser=c.Links()
        parser.feed(HTML.decode().replace(c.HOST,"attacker.example"))
        self.assertEqual(parser.files,[])
if __name__=="__main__":unittest.main()
