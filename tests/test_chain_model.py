import sys, unittest
sys.path.insert(0, "tools/price-import")
from chain_model import ChainModel, product_key, gtin_valid, norm_id, city_name

C = "7290027600007"
def price_xml(sub, store, items):
    body = "".join(f"<Item><ItemCode>{c}</ItemCode><ItemType>{t}</ItemType><ItemName>{n}</ItemName>"
                   f"<ItemPrice>{p}</ItemPrice><UnitOfMeasurePrice>{p}</UnitOfMeasurePrice><bIsWeighted>0</bIsWeighted></Item>"
                   for c, t, n, p in items)
    return f"<Root><ChainID>{C}</ChainID><SubChainID>{sub}</SubChainID><StoreID>{store}</StoreID><Items>{body}</Items></Root>".encode()
def promo_xml(sub, store, promos):
    body = ""
    for pid, desc, when, items in promos:
        its = "".join(f"<PromotionItem><ItemCode>{c}</ItemCode><ItemType>1</ItemType><MinQty>{q}</MinQty>"
                      f"<DiscountedPrice>{d}</DiscountedPrice></PromotionItem>" for c, q, d in items)
        body += (f"<Promotion><PromotionUpdateTime>{when}</PromotionUpdateTime><PromotionID>{pid}</PromotionID>"
                 f"<PromotionDescription>{desc}</PromotionDescription><PromotionStartDateTime>2026-01-01T00:00:00</PromotionStartDateTime>"
                 f"<PromotionEndDateTime>2027-01-01T00:00:00</PromotionEndDateTime><Groups><Group><GroupID>1</GroupID>"
                 f"<PromotionItems>{its}</PromotionItems></Group></Groups></Promotion>")
    return f"<Root><ChainID>{C}</ChainID><SubChainID>{sub}</SubChainID><StoreID>{store}</StoreID><Promotions>{body}</Promotions></Root>".encode()
def meta(sub, store, kind="PriceFull"):
    return dict(sub=sub, branch=store, name=f"{kind}{C}-{sub}-{store}-20261112-030000.gz", source_time="2026-11-12T03:00:00")

class Keys(unittest.TestCase):
    def test_barcodes_are_global_and_zero_padding_is_ignored(self):
        self.assertTrue(gtin_valid("7290000066318"))
        self.assertEqual(product_key(C, "7290000066318", "1"), ("", "7290000066318"))
        self.assertEqual(product_key(C, "0007290000066318", "1"), ("", "7290000066318"))
        self.assertEqual(product_key("other", "7290000066318", "1"), ("", "7290000066318"))
    def test_internal_codes_stay_inside_their_chain(self):
        self.assertEqual(product_key(C, "123", "1"), (C, "1:123"))
        self.assertEqual(product_key(C, "7290000066318", "0"), (C, "0:7290000066318"))
        self.assertEqual(product_key(C, "7290000066319", "1")[0], C)          # bad check digit
        self.assertEqual(product_key(C, "2000000000008", "1")[0], C)          # in-store range
    def test_city_codes_become_names(self):
        self.assertEqual(city_name("3000"), "ירושלים")
        self.assertEqual(city_name("0070"), "אשדוד")
        self.assertEqual(city_name(" בני  ברק "), "בני ברק")
        self.assertIsNone(city_name("999999"))
        self.assertIsNone(city_name(""))
    def test_ids(self):
        self.assertEqual(norm_id("012"), "12")

class Grouping(unittest.TestCase):
    def setUp(self):
        m = self.m = ChainModel(C)
        m.add_price_file(price_xml("002", "095", [("7290000066318", "1", "חלב", "5.90"), ("123", "1", "עגבניה", "4.00")]), meta("002", "095"))
        m.add_price_file(price_xml("002", "096", [("7290000066318", "1", "חלב", "5.90"), ("123", "1", "עגבניה", "4.50")]), meta("002", "096"))
        m.add_price_file(price_xml("015", "012", [("7290000066318", "1", "חלב", "6.20")]), meta("015", "012"))
        m.add_promo_file(promo_xml("002", "095", [("77", "מבצע", "A", [("7290000066318", 2, "5.00")])]), meta("002", "095", "PromoFull"))
        m.add_promo_file(promo_xml("002", "096", [("77", "מבצע", "B", [("7290000066318", 2, "5.00"), ("999", 1, "1")])]), meta("002", "096", "PromoFull"))
        self.out = m.build()
    def test_one_row_per_distinct_price(self):
        self.assertEqual(len(self.out["products"]), 2)
        self.assertEqual(len(self.out["prices"]), 4)          # milk 5.90 (2 stores), milk 6.20, tomato x2
        sets = {no: (bits, count) for no, bits, count in self.out["sets"]}
        milk = [r for r in self.out["prices"] if r[0] == 0 and r[1] == "5.90"][0]
        self.assertEqual(sets[milk[3]], ("03", 2))
    def test_promotion_stored_once_despite_update_time(self):
        self.assertEqual(len(self.out["promotions"]), 1)
        self.assertEqual(len(self.out["promo_items"]), 1)
        self.assertEqual(self.m.stats["promo_items_unknown_product"], 1)
        row = self.out["promotions"][0]
        self.assertEqual(row[1:3], ["77", "מבצע"])
        self.assertNotIn("PromotionDescription", row[5])
    def test_store_details_and_sub_chain_fallback(self):
        xml = ("<Chain><SubChains><SubChain><SubChainID>2</SubChainID><SubChainName>דיל</SubChainName><Stores>"
               "<Store><StoreID>95</StoreID><StoreName>דיל חדרה</StoreName><Address>א</Address><City>6500</City><ZIPCode>1</ZIPCode></Store>"
               "</Stores></SubChain></SubChains></Chain>").encode()
        self.assertEqual(self.m.add_store_details(xml), 1)
        rows = {(r[1], r[2]): r for r in self.m.build()["stores"]}
        self.assertEqual(rows[("2", "95")][3:5], ["דיל חדרה", "דיל"])
        self.assertEqual(rows[("2", "95")][12], "חדרה")
        self.assertEqual(rows[("2", "96")][3:5], ["", "דיל"])      # not in the list: name empty, sub-chain known
        self.assertIsNone(rows[("15", "12")][12])
    def test_identity_mismatch_rejected(self):
        with self.assertRaises(ValueError):
            self.m.add_price_file(price_xml("002", "095", []), meta("002", "096"))
    def test_duplicate_item_in_one_file_counted_once(self):
        m = ChainModel(C)
        m.add_price_file(price_xml("1", "1", [("7290000066318", "1", "a", "1"), ("7290000066318", "1", "a", "2")]), meta("1", "1"))
        self.assertEqual(m.stats["duplicate_items"], 1)
        self.assertEqual(len(m.build()["prices"]), 1)

class SharedServer(unittest.TestCase):
    def test_file_names(self):
        import datetime as dt
        from cerberus_source import CerberusSource, parse_name
        f = parse_name("PriceFull7290103152017-001-034-20261113-051500.gz", "7290103152017")
        self.assertEqual((f["kind"], f["sub"], f["branch"], f["source_time"]), ("PriceFull", "001", "034", "2026-11-13T05:15:00"))
        self.assertEqual(parse_name("promofull7290103152017-034-202611130515.gz", "7290103152017")["sub"], None)
        self.assertIsNone(parse_name("Price7290103152017-001-034-20261113-051500.gz", "7290103152017"))
        self.assertIsNone(parse_name("PriceFull7290000000000-001-034-20261113-051500.gz", "7290103152017"))
        src = CerberusSource("x", "7290103152017", "אושר עד")
        src._names = ["PriceFull7290103152017-001-034-20261112-051500.gz", "PriceFull7290103152017-001-034-20261113-051500.gz",
                      "PriceFull7290103152017-001-009-20261001-051500.gz", "Stores7290103152017-000-20261112-080500.xml"]
        found = src.discover("PriceFull", today=dt.datetime(2026, 11, 13, 9))
        self.assertEqual([f["name"] for f in found], ["PriceFull7290103152017-001-034-20261113-051500.gz"])   # newest, stale store dropped
    def test_numeric_sub_chain_name_becomes_chain_name(self):
        m = ChainModel(C, "אושר עד")
        m.add_price_file(price_xml("001", "034", [("7290000066318", "1", "חלב", "5.90")]), dict(meta("001", "034"), sub=None))
        m.add_store_details(("<Root><SubChains><SubChain><SubChainID>001</SubChainID><SubChainName>1</SubChainName><Stores>"
            "<Store><StoreID>034</StoreID><StoreName>עד הלום</StoreName><City>155</City></Store></Stores></SubChain></SubChains></Root>").encode("utf-16"))
        info = m.stores[("1", "34")]
        self.assertEqual((info["name"], info["sub_chain_name"]), ("עד הלום", "אושר עד"))
    def test_store_named_even_when_sub_chain_ids_differ(self):
        m = ChainModel(C, "טיב טעם")
        m.add_price_file(price_xml("000", "523", [("7290000066318", "1", "חלב", "5.90")]), meta("000", "523"))
        found = m.add_store_details(("<Root><SubChains><SubChain><SubChainID>001</SubChainID><SubChainName>טיב</SubChainName><Stores>"
            "<Store><StoreID>523</StoreID><StoreName>נתניה</StoreName><City>7400</City></Store></Stores></SubChain></SubChains></Root>").encode())
        self.assertEqual((found, m.stores[("0", "523")]["name"]), (1, "נתניה"))
    def test_placeholders_dropped(self):
        from chain_model import known
        self.assertEqual((known("לא ידוע"), known("תנובה")), ("", "תנובה"))


class PackSizes(unittest.TestCase):
    def test_units(self):
        from chain_model import pack_size
        self.assertEqual(pack_size("750", "גרם"), (0.75, "kg"))
        self.assertEqual(pack_size("0.75", 'ק"ג'), (0.75, "kg"))
        self.assertEqual(pack_size("1.2", "קילוגרם"), (1.2, "kg"))
        self.assertEqual(pack_size("כ5", 'ק"ג'), (5.0, "kg"))
        self.assertEqual(pack_size("500", "מיליליטר"), (0.5, "l"))
        self.assertEqual(pack_size("2", "ליטר"), (2.0, "l"))
        self.assertEqual(pack_size("1", "יחידות"), (None, None))
        self.assertEqual(pack_size("", 'ק"ג'), (None, None))
        self.assertEqual(pack_size("100", "ליטר"), (None, None))        # implausible, e.g. a perfume listed as 100 litres
        self.assertEqual(pack_size("1", "יחידה", weighted=True), (1.0, "kg"))   # weighed goods are priced per kg


class Markings(unittest.TestCase):
    def test_split(self):
        from chain_model import split_markings
        self.assertEqual(split_markings("ראש כרוב אדום גדול {לנדא} {שקית}"), ("ראש כרוב אדום גדול {שקית}", ["לנדא"], {}))
        self.assertEqual(split_markings("אבוקדו {מ.מ.}"), ("אבוקדו", [], {"special_price": True}))
        self.assertEqual(split_markings("פיתות עגולות עשירייה {לנדא} {מ} {נ. לאחר הפסח}"),
                         ("פיתות עגולות עשירייה {מ}", ["לנדא"], {"notes": ["נ. לאחר הפסח"]}))
        self.assertEqual(split_markings("ענבים ירוקים {ג} (מ.מ)"), ("ענבים ירוקים {ג}", [], {"special_price": True}))
        self.assertEqual(split_markings('ממרח פלפלים - My VILLAGE {בד"ץ בית חלקיה}'), ("ממרח פלפלים - My VILLAGE", ['בד"ץ בית חלקיה'], {}))
        self.assertEqual(split_markings("חלב 3%"), ("חלב 3%", [], {}))
        self.assertEqual(split_markings("בושם ברברי לונדון - BURBERRY {112}"), ("בושם ברברי לונדון - BURBERRY", [], {}))
    def test_kashrut_written_as_plain_words(self):
        from chain_model import split_markings
        k = lambda name: split_markings(name)[1]
        self.assertEqual(split_markings('קרטון חזה עוף קפוא בד"צ בית חלקיה'), ('קרטון חזה עוף קפוא בד"צ בית חלקיה', ['בד"ץ בית חלקיה'], {}))
        self.assertEqual(k('קרטון פילה סלמון נורבגי בד"ץ העד"ח - קייטי'), ['בד"ץ העדה החרדית'])
        self.assertEqual(k('קרטון צלעות בקר קפוא (מס 2) בד"צ עד"ח'), ['בד"ץ העדה החרדית'])
        self.assertEqual(k("קרטון מושט עם עור עד״ח - קייטי"), ['בד"ץ העדה החרדית'])
        self.assertEqual(k("שלישיית קלחי תירס {לנדא-ב. חלקיה}"), ["לנדא-ב. חלקיה"])       # the braces marking wins, no second tag
        self.assertEqual(k('כבד צלוי - בד"צ בית חלקיה {לנדא}'), ["לנדא", 'בד"ץ בית חלקיה'])
        self.assertEqual(k("קישקע ממולא בשרי קפוא גלאט עוף"), [])                              # a level, not a supervising body
        self.assertEqual(k("מעדחים ועדחן"), [])                                                # not a whole word
        self.assertEqual(k("חלב 3%"), [])
    def test_model_keeps_chain_details(self):
        def item(code, name, price, qty="0.75", unit='ק"ג'):
            return (f"<Item><ItemCode>{code}</ItemCode><ItemType>1</ItemType><ItemName>{name}</ItemName><ItemPrice>{price}</ItemPrice>"
                    f"<UnitOfMeasurePrice>{price}</UnitOfMeasurePrice><Quantity>{qty}</Quantity><UnitQty>{unit}</UnitQty></Item>")
        body = item("7290000066318", "חלב {לנדא} {מ.מ.}", "5.9") + item("7290000066318", "חלב {מ. לאחר הפסח}", "5.9") + item("12", "אבוקדו", "8", "כ1", 'ק"ג')
        xml = f"<Root><ChainID>{C}</ChainID><SubChainID>001</SubChainID><StoreID>1</StoreID><Items>{body}</Items></Root>".encode()
        m = ChainModel(C, "משנת יוסף", markings=True, nationwide=True)
        m.add_price_file(xml, meta("001", "001"))
        out = m.build()
        self.assertEqual(out["products"][0][3], "חלב")
        self.assertEqual(out["chain_items"][0], [0, "חלב", 0.75, "kg", {"special_price": True, "notes": ["מ. לאחר הפסח"]}])
        self.assertEqual(out["chain_items"][1], [1, "אבוקדו", 1.0, "kg", None])
        self.assertEqual(out["product_tags"], [["", "7290000066318", "לנדא"]])
        past = (f"<Root><Items><Item><ItemCode>7290000072623</ItemCode><ItemType>1</ItemType><ItemName>קטשופ {{לנדא}}</ItemName></Item>"
                f"<Item><ItemCode>77</ItemCode><ItemType>1</ItemType><ItemName>כרוב {{לנדא}} {{שקית}}</ItemName></Item></Items></Root>").encode()
        self.assertEqual(m.add_past_markings(past), 2)        # products no longer on sale keep their kashrut tag
        self.assertEqual(m.build()["product_tags"], [["", "7290000066318", "לנדא"], ["", "7290000072623", "לנדא"], [C, "1:77", "לנדא"]])
        self.assertEqual(out["stores"][0][13], True)
        self.assertEqual(len(out["prices"]), 2)
    def test_file_list_rows(self):
        from mishnat_yosef_source import parse_row
        good = dict(name="PriceFull5144744100002-001-001-20261113-000003.xml.gz",
                    url="https://kt-prices.s3.eu-central-003.backblazeb2.com/PriceFull5144744100002-001-001-20261113-000003.xml.gz")
        self.assertEqual(parse_row(good)["source_time"], "2026-11-13T00:00:03")
        self.assertIsNone(parse_row(dict(good, url="https://evil.example/PriceFull5144744100002-001-001-20261113-000003.xml.gz")))
        self.assertIsNone(parse_row(dict(name="Price5144744100002-001-001-20261113-220001.xml.gz", url=good["url"])))


class ImportDecisions(unittest.TestCase):
    def test_wait_while_most_stores_are_missing(self):
        import sync_chain
        class Source:
            def __init__(self, n): self.n = n
            def discover(self, kind): return [dict(source_time="2026-11-14T07:50:00")] * self.n
        self.assertTrue(sync_chain.still_publishing(Source(2), ("t", "t", 24)))
        self.assertFalse(sync_chain.still_publishing(Source(23), ("t", "t", 24)))
        self.assertFalse(sync_chain.still_publishing(Source(2), (None, None, 0)))      # first import of a chain
        self.assertFalse(sync_chain.still_publishing(Source(0), ("t", "t", 24)))      # nothing published: handled elsewhere
        self.assertFalse(sync_chain.nothing_new(Source(2), (None, None, 0)))


if __name__ == "__main__":
    unittest.main()
