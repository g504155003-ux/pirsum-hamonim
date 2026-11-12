import sys,unittest
from pathlib import Path
from unittest.mock import patch,Mock
sys.path.insert(0,str(Path(__file__).parents[1]/"tools/price-import"))
import sync_pilot as s
class SyncTests(unittest.TestCase):
 def test_price_failure_does_not_block_promotions(self):
  with patch.object(s,"collect",side_effect=[RuntimeError("source failure"),{"name":"promo.gz","skipped":True}]) as collector:
   rows=s.sync(Mock())
   self.assertEqual(collector.call_count,2)
   self.assertEqual([r["status"] for r in rows],["failed","skipped_before_download"])
 def test_promotion_failure_preserves_price_result(self):
  with patch.object(s,"collect",side_effect=[{"name":"price.gz","skipped":True},RuntimeError("source failure")]):
   rows=s.sync(Mock())
   self.assertEqual([r["status"] for r in rows],["skipped_before_download","failed"])
 def test_failure_is_not_reported_as_success(self):
  with patch.object(s,"sync",return_value=[{"kind":"PromoFull","status":"failed"}]):
   with self.assertRaises(SystemExit) as result:s.main()
   self.assertEqual(result.exception.code,1)
if __name__=="__main__":unittest.main()
