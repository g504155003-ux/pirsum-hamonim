/**
 * debugPriceFile — ניתוח עומק של קובץ PriceFull
 * מוריד את הקובץ הספציפי וסופר כל סוג של שורה/מוצר בקובץ.
 */

Deno.serve(async (req) => {
  try {
    const { fileUrl } = await req.json();

    if (!fileUrl) {
      return Response.json({ error: 'Missing fileUrl' }, { status: 400 });
    }

    console.log(`[debugPriceFile] Downloading: ${fileUrl}`);

    const res = await fetch(fileUrl, {
      signal: AbortSignal.timeout(60000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceBot/1.0)' }
    });

    if (!res.ok) {
      return Response.json({ error: `HTTP ${res.status}` }, { status: 500 });
    }

    // Decompress
    const ds = new DecompressionStream('gzip');
    res.body.pipeTo(ds.writable).catch(() => {});
    const reader = ds.readable.getReader();
    const decoder = new TextDecoder('utf-8');
    let xml = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      xml += decoder.decode(value, { stream: true });
    }
    xml += decoder.decode();

    console.log(`[debugPriceFile] XML size: ${xml.length} chars`);

    // Count <Item> blocks
    const itemMatches = xml.match(/<Item>/g) || [];
    const totalItems = itemMatches.length;

    // Helper to extract tag content
    const getTag = (block, tag) => {
      const x = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return x ? x[1].trim() : null;
    };

    // Counters
    const counters = {
      total_item_blocks: totalItems,
      with_barcode: 0,
      without_barcode: 0,
      with_price_gt_0: 0,
      with_price_0_or_missing: 0,
      with_barcode_and_price: 0,
      unique_barcodes: 0,
      duplicates: 0,
      is_canceled_1: 0,
      is_canceled_0: 0,
      is_canceled_other: 0,
      item_status_values: {},
      item_type_values: {},
    };

    const barcodeSet = new Set();
    const barcodesWithPrice = new Set();
    const sampleSkipped = [];

    // Parse all items
    let pos = 0;
    while (true) {
      const start = xml.indexOf('<Item>', pos);
      if (start === -1) break;
      const end = xml.indexOf('</Item>', start);
      if (end === -1) break;
      const block = xml.slice(start + 6, end);
      pos = end + 7;

      const barcode = getTag(block, 'ItemCode') || getTag(block, 'Barcode');
      const priceStr = getTag(block, 'ItemPrice');
      const price = parseFloat(priceStr || '0');
      const isCanceled = getTag(block, 'ItemStatus') || getTag(block, 'IsCanceled');
      const itemType = getTag(block, 'ItemType');

      if (barcode) {
        counters.with_barcode++;
        if (barcodeSet.has(barcode)) {
          counters.duplicates++;
        } else {
          barcodeSet.add(barcode);
        }
      } else {
        counters.without_barcode++;
        if (sampleSkipped.length < 5) {
          sampleSkipped.push({ reason: 'no_barcode', block: block.slice(0, 300) });
        }
      }

      if (price > 0) {
        counters.with_price_gt_0++;
      } else {
        counters.with_price_0_or_missing++;
        if (sampleSkipped.length < 10 && barcode) {
          sampleSkipped.push({ reason: 'price_zero', barcode, priceStr, block: block.slice(0, 300) });
        }
      }

      if (barcode && price > 0) {
        counters.with_barcode_and_price++;
        barcodesWithPrice.add(barcode);
      }

      // ItemStatus / IsCanceled tracking
      if (isCanceled !== null) {
        if (isCanceled === '1') counters.is_canceled_1++;
        else if (isCanceled === '0') counters.is_canceled_0++;
        else counters.is_canceled_other++;
        counters.item_status_values[isCanceled] = (counters.item_status_values[isCanceled] || 0) + 1;
      }

      if (itemType !== null) {
        counters.item_type_values[itemType] = (counters.item_type_values[itemType] || 0) + 1;
      }
    }

    counters.unique_barcodes = barcodeSet.size;
    counters.unique_barcodes_with_price = barcodesWithPrice.size;

    // Try to extract <Count> tag if exists
    const countTag = getTag(xml, 'Count');

    return Response.json({
      file_url: fileUrl,
      xml_size_chars: xml.length,
      count_tag_in_file: countTag,
      counters,
      sample_skipped: sampleSkipped,
      summary: {
        total_item_blocks_in_file: totalItems,
        unique_barcodes: counters.unique_barcodes,
        unique_barcodes_with_valid_price: counters.unique_barcodes_with_price,
        items_filtered_out_no_barcode: counters.without_barcode,
        items_filtered_out_zero_price: counters.with_price_0_or_missing,
      }
    });

  } catch (error) {
    console.error('[debugPriceFile] Error:', error);
    return Response.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
});