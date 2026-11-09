import importlib.util, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("parser",Path(__file__).parents[1]/"tools/price-import/parse_snapshot.py")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
NAME="PriceFull7290027600007-015-012-20261109-185129.gz"
ITEM="<Item><ItemCode>00123</ItemCode><ItemType>1</ItemType><ItemName>מוצר</ItemName><ItemPrice>8.00</ItemPrice><UnitQty>קילוגרם</UnitQty><UnitOfMeasure>1קילוגרם</UnitOfMeasure><bIsWeighted>1</bIsWeighted><ItemStatus/></Item>"
def xml(items=ITEM):
    return ("<Root><ChainID>7290027600007</ChainID><SubChainID>015</SubChainID><StoreID>012</StoreID><Items>"+items+"</Items></Root>").encode()
class ParserTests(unittest.TestCase):
    def test_leading_zero_and_unit(self):
        r=m.parse_snapshot(xml(),NAME)["p_rows"][0]
        self.assertEqual(r["item_code"],"00123");self.assertEqual(r["unit_of_measure"],"1קילוגרם");self.assertTrue(r["is_weighted"]);self.assertEqual(r["price"],"8.00")
    def test_wrong_branch(self):
        with self.assertRaises(ValueError):m.parse_snapshot(xml(),NAME.replace("-012-","-013-"))
    def test_truncated_xml(self):
        with self.assertRaises(Exception):m.parse_snapshot(xml()[:-10],NAME)
    def test_duplicate(self):
        with self.assertRaises(ValueError):m.parse_snapshot(xml(ITEM+ITEM),NAME)
    def test_nonfinite_price(self):
        with self.assertRaises(ValueError):m.parse_snapshot(xml().replace(b"8.00",b"NaN"),NAME)
    def test_empty_full(self):
        with self.assertRaises(ValueError):m.parse_snapshot(xml(""),NAME)
    def test_delta_rejected(self):
        with self.assertRaises(ValueError):m.parse_snapshot(xml(),NAME.replace("PriceFull","Price"))
    def test_dtd_rejected(self):
        with self.assertRaises(ValueError):m.parse_snapshot(b"<!DOCTYPE Root>"+xml(),NAME)
if __name__=="__main__":unittest.main()
