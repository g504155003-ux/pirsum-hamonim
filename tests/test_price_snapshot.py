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
PROMO_NAME=NAME.replace("PriceFull","PromoFull")
PROMO="""<Promotion><PromotionID>007</PromotionID><PromotionDescription>מבצע מועדון</PromotionDescription>
<PromotionStartDateTime>2026-11-01T00:00:00</PromotionStartDateTime>
<PromotionEndDateTime>2026-11-13T02:59:00</PromotionEndDateTime>
<ClubID>2 - מועדון אשראי של הקמעונאי</ClubID><AdditionalIsCoupon>1</AdditionalIsCoupon>
<Groups><Group><GroupID>01</GroupID><MinPurchaseAmount>50</MinPurchaseAmount><PromotionItems>
<PromotionItem><ItemCode>00123</ItemCode><ItemType>1</ItemType><MinQty>4</MinQty><DiscountedPrice>10.00</DiscountedPrice></PromotionItem>
</PromotionItems></Group></Groups></Promotion>"""
def promo_xml(promos=PROMO,attr=""):
    return ('<Root><ChainID>7290027600007</ChainID><SubChainID>015</SubChainID><StoreID>012</StoreID><Promotions'+attr+'>'+promos+'</Promotions></Root>').encode()
class PromotionTests(unittest.TestCase):
    def test_conditions_preserved_without_price_inference(self):
        row=m.parse_snapshot(promo_xml(),PROMO_NAME)["p_rows"][0]
        self.assertEqual(row["promotion_id"],"007")
        self.assertEqual(row["item_codes"],["00123"])
        self.assertEqual(row["terms"]["ClubID"],"2 - מועדון אשראי של הקמעונאי")
        self.assertEqual(row["terms"]["AdditionalIsCoupon"],"1")
        group=row["terms"]["Groups"]["Group"][0]
        self.assertEqual(group["MinPurchaseAmount"],"50")
        item=group["PromotionItems"]["PromotionItem"][0]
        self.assertEqual(item["MinQty"],"4")
        self.assertEqual(item["DiscountedPrice"],"10.00")
        self.assertNotIn("price",row)
    def test_explicit_empty_snapshot(self):
        result=m.parse_snapshot(promo_xml(""),PROMO_NAME)
        self.assertEqual(result["p_rows"],[])
        self.assertEqual(result["p_meta"]["row_count"],0)
    def test_unknown_structure_cannot_clear_promotions(self):
        with self.assertRaises(ValueError):
            m.parse_snapshot(promo_xml("<Unexpected/>"),PROMO_NAME)
    def test_count_mismatch(self):
        with self.assertRaises(ValueError):
            m.parse_snapshot(promo_xml(attr=' Count="2"'),PROMO_NAME)
    def test_duplicate_id(self):
        with self.assertRaises(ValueError):
            m.parse_snapshot(promo_xml(PROMO+PROMO),PROMO_NAME)
    def test_missing_barcode(self):
        with self.assertRaises(ValueError):
            m.parse_snapshot(promo_xml(PROMO.replace("<ItemCode>00123</ItemCode>","")),PROMO_NAME)
    def test_inverted_dates(self):
        with self.assertRaises(ValueError):
            m.parse_snapshot(promo_xml(PROMO.replace("2026-11-13","2026-10-13")),PROMO_NAME)
    def test_jerusalem_winter_and_summer(self):
        winter=m.parse_snapshot(promo_xml(),PROMO_NAME)["p_rows"][0]
        summer=m.parse_snapshot(promo_xml(PROMO.replace("2026-11-","2026-07-")),PROMO_NAME)["p_rows"][0]
        self.assertTrue(winter["starts_at"].endswith("+02:00"))
        self.assertTrue(summer["starts_at"].endswith("+03:00"))
    def test_explicit_timezone_preserved(self):
        row=m.parse_snapshot(promo_xml(PROMO.replace("00:00:00","00:00:00+00:00")),PROMO_NAME)["p_rows"][0]
        self.assertTrue(row["starts_at"].endswith("+00:00"))
if __name__=="__main__":unittest.main()
