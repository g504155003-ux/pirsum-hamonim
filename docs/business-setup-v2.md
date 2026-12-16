# Add-a-business flow — v2 spec

Status: design draft (3.12.2026). Source: her 22 review notes on the current 8-step `BusinessSetup` (redesign-2026).
Figma: file `iKHwCMuz6iy3O6ufJ4GqIE`, page `אפיון`, section "הוספת עסק · v2".

## Goals

1. The form changes by **business type**, chosen first (note 6).
2. Everything is entered first; **plan → review + consent → save → email verification → "הידד"** come last, in that order (notes 7, 8, 9, 11, 18). Consent is the last element before the save button.
3. Fewer, clearer steps: media, deal and PDFs live together (note 10); page type and template are chosen after the content, with a recommendation and a real preview (notes 12, 13, 17).
4. Short fields, two per row on desktop (note 21). One step = one screen, focus moves to the step heading, the page scrolls to the top on every step change (note 19).

## Stages (stepper shows 5 stages; sub-steps show as "2.1 / 2.2")

| # | Stage | Sub-steps | Required |
|---|---|---|---|
| 1 | העסק | 1.1 Business type · 1.2 Details & contact | name, type, one phone |
| 2 | תחום ומיקום | 2.1 Category → sub-category, tags, communities · 2.2 Location (by type) | main category, ≥1 sub-category, location per type |
| 3 | תמונות ותוכן | one screen: logo, images, video, deal/news, PDFs | none |
| 4 | דף העסק | 4.1 Page type (recommended by type) · 4.2 Page content · 4.3 Look (template variant) | page type |
| 5 | סיום | 5.1 Plan · 5.2 Review + consent · 5.3 Email verification · 5.4 Done | plan, consent, verified email |

The stepper is a row of 5 labelled stages with a thin progress bar and the text "שלב X מתוך 5 · <name>". Done stages get a check and are clickable; future stages are not.

## 1.1 Business type (new, note 6)

Question: "איך הלקוחות מקבלים מכם את השירות או המוצר?" — three large cards, single choice:

| Type id | Card | Example | Pre-selects channels |
|---|---|---|---|
| `store` | חנות / מוכרים מוצרים | חנות כלי בית, ספרים, בגדים | `visit` + `delivery` (+ `online_order` if a website is given) |
| `office` | משרד / קליניקה / יועץ | יועץ מס, פסיכולוג, עו"ד | `visit` + `remote` |
| `field` | שירות בשטח — מגיעים ללקוח | אינסטלטור, חשמלאי, הדברה | `onsite` |

Under the cards: "העסק שלי משלב כמה דרכים" link → channel checkboxes (always editable later in 2.2):
`visit` (לקוחות מגיעים אליי), `onsite` (אני מגיע ללקוח), `delivery` (משלוחים), `remote` (טלפון / זום / אונליין), `online_order` (הזמנה באתר).

New fields on Business: `business_kind` (`store|office|field`), `service_channels` (string[]). Both optional (pure additions, allowed on the branch).
Existing businesses: `business_kind` empty → 2.2 shows all channel checkboxes.

## 1.2 Details & contact (notes 1, 2, 3, 21)

- Row: business name (wide) · founding year (short).
- Short description (card) · detailed description (rich text, collapsed "להוסיף תיאור מפורט").
- Phones: **the first phone field is always shown** (no click needed). Under it, a full-width green box with a checkbox: "יש וואטסאפ במספר הזה" + WhatsApp icon (default on). "+ מספר נוסף" stays for more numbers. Phone field width ≈ 220px; two phones sit in one row.
- Row: website (half) · opening hours (button that opens the hours editor, summary text "א'–ה' 08:00–17:00").
- **No email field.** Info box instead: "המייל שלכם לא מוצג באתר. לקוחות פונים אליכם דרך כפתור 'שליחת הודעה' בדף העסק, וההודעה מגיעה למייל של החשבון." `public_email` is no longer edited here (keep the field, stop showing it in the form and in templates — open question to her for templates).
- "קבלת פניות מהאתר" toggle stays (default on), with the sentence above.

## 2.1 Category, tags, communities (notes 4, 5)

- Two visible sub-steps inside the box: chips "① תחום ראשי" → "② תת-תחום" with the chosen main category shown as a filled chip and a "החלפה" link. After choosing a main category the sub-category grid replaces it **with a short slide animation and a heading "בחרו תת-תחום ב<main>"** — the change must be obvious.
- Tags: **own box** with its own heading "תגיות לחיפוש", explanation ("מילים שלקוחות מחפשים, למשל: שיפוצים, אינסטלציה דחופה"), search field + "הצעות AI" button + suggested chips.
- Communities: own box (unchanged logic).

## 2.2 Location (by type, note 6)

| Channel | Fields |
|---|---|
| `visit` | address(es): city · street · number in one row (+ "כתובת נוספת"); "להציג את הכתובת בדף" toggle |
| `onsite` | service area: regions (chips: ירושלים והסביבה, מרכז, צפון…) + cities autocomplete; "כל הארץ" chip |
| `delivery` | delivery area: "כל הארץ" / regions / cities; optional note ("משלוח חינם מעל 200 ₪") |
| `remote` | nothing to fill; shows "שירות מרחוק — מוצגים בחיפוש בכל הארץ" |
| `online_order` | order URL (defaults to website) |

`store` shows address first, then delivery. `office` shows address, then a "גם מרחוק" toggle. `field` shows only service area ("לא צריך כתובת").
Search: `locations` stays the list used for filtering (address cities + service/delivery cities). Remote / all-country → flagged so the business appears in every city filter (open question to her).

## 3 Media and content — one screen (notes 9, 10)

Boxes, top to bottom, each with "(לא חובה)": logo (upload or AI) · images (grid, first = cover) · video (YouTube link or upload) · **deal / news** (inline "+ מבצע חדש" → the existing DealsEditor) · **PDF files** (catalog / price list, with name). Draft must already exist here: see "Draft & save".

## 4.1 Page type (notes 12, 13)

Three large cards with **readable text (16px+)** and a real thumbnail each, plus "איך זה נראה?" button that opens a full preview modal with the business's own data:
- דף עסק בסיסי — free, 0 extra minutes.
- מיניסייט תדמיתי — "לעסק שנותן שירות": who it's for, advantages, work process.
- מיניסייט מכירתי — "לעסק שמוכר": products with prices, deals, order button.

The card matching `business_kind` gets a "מומלץ לעסק שלכם" ribbon (`store` → sales, `office`/`field` → image). A one-line comparison table under the cards (what each page shows).

## 4.2 Page content (notes 14, 15, 16)

Image page (service):
- "למי השירות מתאים?" (was "המוצר מתאים ל…", note 14) — "כתבו עד 5 מצבים או צרכים שבהם פונים אליכם".
- "היתרונות שלכם" and "תהליך העבודה" — each box has a **"לא חובה"** badge and a why line: "לקוחות שמבינים מראש איך עובדים פונים בביטחון רב יותר. מה שלא תמלאו — פשוט לא יופיע בדף."

Sales page (products):
- Item type changes the fields (note 16):
  - מוצר: name, image, price, previous price, "זמין במשלוח".
  - שירות: name, image, "מחיר החל מ־", duration ("כשעה").
  - חבילה: name, image, price, "מה כלול" (list of lines).
  A one-line explanation under the type switch says what each type shows on the page.
- Advantages (optional, same why line).

## 4.3 Look (note 17)

Two variants of the chosen page type, large previews, "תצוגה מקדימה עם הפרטים שלכם". Top message: "זה רק העיצוב. הפרטים, התמונות והמוצרים נשארים אותו דבר, ואפשר להחליף עיצוב בכל רגע מהדשבורד." Basic page: this sub-step is skipped.

## 5.1 Plan (notes 18, 19)

Free / premium cards (prices from SystemSetting, as today). No approval message here. Scroll to top + focus heading on entry (fixes note 19).
Premium: the payment step runs after 5.2 save and before 5.3 verification (as in `NewBusinessWizard` today: payment, then approval).

## 5.2 Review + consent (note 7)

Summary cards per stage, including the chosen plan, with "עריכה" links (back to the step, then "חזרה לסיכום"). Consent checkbox is the **last element before the save button**. Button: "שמירה ושליחה לאישור".

## 5.3 Email verification (note 8)

Modal over the page (dimmed backdrop), impossible to miss: envelope, the account email, **"פתיחת Gmail" / "פתיחת Outlook"** buttons (web deep links), "שלחו שוב", spam hint. Polls and moves on by itself (existing logic).

## 5.4 Done — "הידד!" (note 11)

Last screen. Headline "הידד! העסק נשלח לאישור". A highlighted box: **"העסק יעלה לאוויר רק אחרי אישור מנהל המערכת. ברגע שיאושר — תקבלו הודעה למייל."** Then: preview of the page, share link, "בינתיים אפשר…" (add deal, invite reviews). This is the only place the approval message appears (note 18).

## Dashboard business card (note 20)

Quick buttons on the card: "עריכת פרטים", "מבצע חדש" (exists), **"מוצרים"** (new, highlighted with a "חדש" badge → ProductsEditor modal / `BusinessPageEditor?step=4.2`), "עיצוב הדף", "צפייה בדף".

## Draft & save

The user is logged in before the form. The draft (`Business`, inactive) is created silently after 1.2 so uploads, deals and products have an id (as today after step 2). Nothing is sent and no email goes out until the save in 5.2. Email verification moves from after step 2 to after the plan. The localStorage page-choice backup (`businessSetupPage:<id>`) stays.

## Open questions for her

1. Business that fits two types (store that also installs) — enough with the channel checkboxes?
2. Remote / all-country businesses — show them in every city filter?
3. `public_email` — remove from templates too, or keep for businesses that already filled it?
4. Innerpo registration could not be loaded from here (DNS) — screenshots from her would help.
5. The "Claude idea template" mentioned in note 6 was not attached.

---

# Variant B — fast track (3.12.2026)

Her feedback on variant A: fewer stages but split into many sub-steps, so the road is not really shorter. The steps up to publishing, before the landing-page upgrade offer, must be as fast as possible. Variant B keeps the existing app's model (`BusinessSetup` + `SetupCelebrate`): a new business sees only 3 steps; the landing-page steps open only after it was sent.
Figma: wrapper "הוספת עסק · וריאציה B · מסלול מהיר" (`674:731`), under variant A.

## Part A — publish (everyone): 3 screens, ~3 minutes

| Screen | Content | Required |
|---|---|---|
| B1 העסק | business type as 3 small cards at the top of the same screen (store / office / field) · name · phone (open, WhatsApp checkbox under it, "+ מספר נוסף") · short description (shown on the card, 10 words as today, "לנסח לי עם AI") · detailed description (rich text: bold, list, link; shown on the page; "לכתוב תיאור מלא עם AI" drafts it from the short one) · no-email info line | type, name, phone, short description, detailed description (both required, as in `BusinessForm` today) |
| B2 תחום ומיקום | two-phase category picker: (a) main-category tiles, single choice; (b) right after the choice the list **switches to the sub-categories** with a slide, inside a highlighted yellow panel: progress pills "✓ תחום ראשי: <name> · החלפה" → "② עוד בחירה אחת · תת-תחום" (yellow, one pulse), heading "עכשיו בחרו תת-תחום ב<name>", "חובה" badge, in-list search, multi-select tiles 3 per row, "נבחרו N" line; "המשך" stays disabled until at least one sub-category is chosen · location by type: store/office = city + street in one row (+ "שולחים גם משלוחים"); field = service-area chips · tags and communities as separate collapsed "לא חובה" boxes | sub-category, city / service area |
| B3 תמונות ושליחה | logo + images in one drop zone (both optional) · live "כך תופיעו בחיפוש" card (replaces a review screen) · consent checkbox, the last element · button "שליחה לפרסום" | consent |

After "שליחה לפרסום": email-verification modal (variant A 5.3) **only if the account email is not verified yet**, then B4.

## B4 — "הידד" + upgrade offer

"הידד! העסק נשלח לפרסום" · blue box: live only after admin approval, email notice · upgrade card: "רוצים דף נחיתה מלא לעסק?" (no extra cost, 4 short steps, ~5 min, thumbnails of the two real templates) · buttons "אני רוצה לשדרג לדף נחיתה" / "לסיים כאן" · "אפשר לשדרג גם אחר כך, מהדשבורד". No percentages or promises in the copy.

## Part B — upgrade (only who chose it)

Stepper switches to 4 steps: page type (recommended by business type) → content / products → deal & files (deal, PDF, video, more images) → look. Then the plan screen. Screens as in variant A 4.1, 4.2, 3, 4.3, 5.1. Changes save to the already-sent business; no second "pending approval" message (note 18). Stopping midway → continue from the dashboard.

## What moved out of part A

Website, opening hours, founding year, extra phones beyond "+ מספר נוסף", tags, communities (collapsed in B2), video, PDFs, deal → part B or the dashboard ("השלמת פרופיל").

## Variant B code impact (vs today's 8-step BusinessSetup)

- Steps 1–3 regrouped: step 1 = type + name + phone + short and detailed description; step 2 = category search + location (+ collapsed tags/communities); step 3 = logo + images + preview + consent.
- Consent moves from step 2 to step 3; the draft is created silently after step 1; the email verification moves from after step 2 to after "שליחה לפרסום".
- `SetupCelebrate` stays as B4 (copy changes + admin-approval box + thumbnails).
- Steps 4–7 stay as the upgrade path; the plan screen stays last.

## Visual rules (variant B)

- Everything aligns to the right edge of the 720px column: section headings, fields, info boxes, and the nav row (primary button on the right, "חזרה" to its left).
- Each screen is split into sections with a heading: icon in a 36px light-blue circle + title + one muted line. Thin dividers between sections.
- Fields use a **floating label**: empty = the label is the placeholder inside; focused or filled = the label shrinks to 12px and sits on the top border at the right, with a white notch so the border does not run under it. Focus = 2px blue border + soft blue ring, label turns blue and bold.
- Leading icons inside fields (name, phone, city, street, short description); helper text under the field (where it shows, word count).

## Open questions (variant B)

1. Plan (premium): only at the end of part B and in the dashboard, or also offered on B4?

**Answered by variant C (6.12.2026):** the plan screen is shown to everyone, right after email verification and before "הידד" (note 6).

---

# Variant C — fast track + field checklist (6.12.2026)

Figma: wrapper "הוספת עסק · וריאציה C · מסלול מהיר + רשימת שדות" (`758:1077`), under variant B. Same 3 screens as B, with these changes (her notes 2–6):

## Field checklist (note 2)

- Desktop: a 280px side panel to the right of the 720px column, on steps 1–3. Header: step name, "X מתוך Y שדות חובה", green progress bar.
- One row per **required** field only. Optional fields are one grey line at the bottom ("רשות · ..."), no circles.
- Row states: done (green check + the value entered), current (white row, blue border, "ממלאים עכשיו"), partial (yellow "!", e.g. "8 מתוך 10 מילים · עוד 2"), missing (orange, only after a failed "המשך").
- A check appears only when the field is **valid**, not merely non-empty. Clicking a row scrolls to the field.
- Step 3's panel is a final check: step 1 (4/4), step 2 (5/5), consent.
- Mobile (`760:1567`): no side panel. A collapsed bar under the stepper, "2/4 שדות חובה מולאו" + progress bar; tap opens the list. "המשך" is always enabled: with missing fields the list opens by itself, missing rows turn orange and the screen scrolls to the first one.

## Business type moves to step 2 (note 3)

- Step 1 = name, phone (+ WhatsApp), short description, detailed description (4 required).
- Step 2 = main category + sub-category, then one section "איך ואיפה לקוחות מקבלים את השירות": the 3 type tiles, and right under them the location fields, which swap instantly by type:
  - חנות: city + street; optional "שולחים גם משלוחים" with areas / all country.
  - משרד / קליניקה: city + street; optional "מגיעים גם ללקוחות (ביקורי בית)".
  - מגיעים ללקוח: service areas (multi-select chips, or "כל הארץ"), no address.
- Combined businesses use the optional checkbox, not a fourth type.
- The step 2 checklist rows follow the type. The three states are side by side in row "שורה · C2 · מצבי סוג העסק".

## PDF and video in step 3 (notes 4, 5)

- One compact section "קטלוג וסרטון" (optional) after logo and images: two tiles, PDF and video.
- The PDF label follows the category: restaurants "תפריט (PDF)", shops "קטלוג מוצרים (PDF)", others "מחירון / קטלוג".
- Video: YouTube link or upload. When a video is added, the search-card preview shows the video badge, as `BusinessCard` does.
- Both are removed from the "moved to part B" list. Part B's "deal & files" step becomes "מבצע וקטלוג" (deal + catalog banner details), see Part B below.

## Plan screen for everyone (note 6)

Order after "שליחה לפרסום": email verification (only if not verified) → **plan** → payment (only if a paid option was chosen) → "הידד" + landing-page offer → part B.

- Top: green line "העסק נשלח לאישור · הכול נשמר", so the success is not hidden behind a payment screen.
- Two cards: free (outline button "להמשיך בחינם", full width, not a small link) and premium (cream + yellow border, crown tag, price from SystemSetting as today).
- "תוספות בתשלום" section, optional, available on the free plan too. **Open: the list of paid add-ons** (placeholder in Figma).
- The plan is no longer part of part B; B4 keeps only the landing-page offer.

## Variant C code impact (on top of variant B)

- New `SetupFieldChecklist` (desktop panel + mobile bar) fed by the same validation rules the "המשך" button uses, per step.
- `business_type` moves from step 1 to step 2; the location block re-renders by type.
- Step 3 gets the existing PDF (`pdf_details`) and video (`business_video_url`) inputs in a compact form; the draft must exist before upload (already true after step 1).
- The plan screen (existing plan UI from step 8) moves to right after verification for every new business, before `SetupCelebrate`.

## Deal before the plan + referral source (her client's review, 14.12.2026)

**Sending moves to the plan screen (her call, 14.12.2026).** The business is sent for approval only after the deal and the plan: C3 → deal → plan & send → email verification (only if not verified) → הידד. The draft is saved all along, so an owner who stops on the deal or plan screen loses nothing, but the business is not sent until they press a send button on the plan screen.

- C3 is renamed "תמונות ותקנון" (stepper label, panel title, flow map). Its button is "המשך למבצע" (arrow icon, not the send icon), the line under it says "עוד שני צעדים קצרים: מבצע (לא חובה) ובחירת מסלול, ושם שולחים לאישור.". Panel header "כל שדות החובה מולאו"; the terms row sub is "חובה". The terms checkbox stays in C3.
- Deal and plan screens: stepper line "כל הפרטים מולאו" (not "הכול נשלח!"). Deal strip: "כל הפרטים נשמרו" + the two-steps line. Plan strip: "כמעט שם · כל הפרטים נשמרו. בוחרים מסלול, ושולחים את העסק לאישור."
- Plan buttons send: "שליחה לאישור בחינם" (full button) and "פרמיום ושליחה" (payment first, then send). Note under the cards: payment continues to checkout and then the business is sent; after sending we ask to verify the email.
- Figma: rows "שורה · C3 + מבצע", "שורה · מסלול ושליחה + אימות", "שורה · C4". Client page: 07 deal, 08 plan & send, 09 verification, 10 הידד.

### "איך הגעתם אלינו?" in step 3 (required)

- Today's form has `referral_source` (free text, optional, shown as a chip in Admin). The new form had dropped it; it comes back in C3, right above the terms checkbox.
- Section "איך הגעתם אלינו?" with sub "חובה · בחירה אחת · עוזר לנו להבין מאיפה מגיעים בעלי עסקים". One tap on a chip, two right-aligned rows: גוגל · המלצה של חבר או לקוח · מייל או הודעה מעסק אחר / מודעה או פרסום · קבוצת וואטסאפ או קהילה · אחר. "אחר" opens a short text field.
- Saved into the same `referral_source` string (the chip label, or "אחר: <text>"), so Admin does not change.
- Required: the step 3 checklist gets a row "איך הגעתם אלינו" (shows the choice). Part A now has 8 required fields.

### Deal screen between verification and plan (`916:1337`, row "שורה · מבצע לפני המסלול")

- Order: C3 → **deal** → plan & send → verification → הידד. Part A is 3 screens of details, then the optional deal, then the plan where the business is sent.
- Why: the deal interests customers most, so it should not wait for part B, which many owners skip. If deals later become a paid feature, this screen already sits right before the plan choice.
- Shell of the plan screen: completed stepper, "כל הפרטים מולאו", green strip "כל הפרטים נשמרו · עוד שני צעדים קצרים: מבצע (לא חובה) ובחירת מסלול, ושם שולחים לאישור."
- Title "יש לכם מבצע? זה הזמן להוסיף", sub: appears on the business page and in "מבצעים חדשים" on the home page; optional, also later from the dashboard.
- **מבצע או חידוש** = `DealsEditor`, saved with the draft and sent with the business; published with it after approval:
  - Saved row: portrait thumb, title, status badge (מוצג / הסתיים / כבוי), "מבצע · עד <date>" or "שירות / מוצר חדש".
  - Editor: kind tiles "מבצע" / "שירות / מוצר חדש"; main group: "כותרת *" (90), "תיאור קצר" (400), portrait A4 image (1240×1754); group "פרטים שמחזקים את ההצעה" (מה כלול / למי זה מתאים / תנאים בקצרה, 80 each); group "דחיפות" (תווית על הכרטיס 16, תוקף עד → countdown, הערת דחיפות 60); toggle "להציג בדף"; שמירה / ביטול.
  - Rule line: sales templates show a deal with an end date as the countdown banner, anything else in "מה חדש אצלנו"; image templates show the latest active deal; plus "מבצעים חדשים" on the home page.
- Buttons: "המשך לבחירת מסלול"; secondary "דילוג · אין לי מבצע כרגע" (straight to the plan).
- If deals become paid later: the deal is saved as a draft, and the plan screen shows next to premium "המבצע שלכם יעלה עם מסלול פרמיום".

## Part B — landing page, exact spec (variant C, 6.12.2026; order changed 13.12.2026)

Figma: rows "שורה · C6 + C6ב" (`788:2660`), "שורה · C7 + C8" (`791:1998`) in wrapper `758:1077`, page "אפיון". The overview strip `758:2760` and the flow map lane B use the same names. Client page `688:1077`: slides 11–15 (slide 08 is the deal screen before the plan).

### Order and page kind (her client's review, 13.12.2026)

- **No page-type step.** The page kind follows `business_type` from part A step 2: חנות → sales (מכירתי); משרד / קליניקה and מגיעים ללקוח → image (תדמיתי). There is no combined template, so a business only fills what its page will show. The old screen "איזה דף מתאים לעסק שלכם?" (`788:1415`) is kept on page "לא שימשוי" marked as cancelled.
- **New order (14.12.2026):** C6 / C6ב content by kind (with the catalog banner block) → C7 design (2 templates of that kind only) → C8 done. The deal is no longer in part B: it moved to part A, between verification and the plan (see above). The part B deal screen (C5) is kept on page "לא שימשוי" marked as cancelled.
- **Existing businesses without `business_type`** (registered before this flow): the content screen opens with one question, "איך לקוחות מקבלים את השירות?" (the 3 type tiles). The answer sets `business_type` and the kind.
- **Business type changed later in the dashboard:** the page kind follows it. The published page never shows sample content: an empty section is simply hidden (as today). The dashboard shows a prominent notice, e.g. "הדף שלכם עבר לדף מכירתי · חסרים: מוצרים, היתרונות שלכם", with "להשלים עכשיו". It stays until the sections are filled or the owner dismisses it.

### Frame (all of part B)

- Same shell as part A: header, cream stepper, 720px column + 280px side panel. Header link: "שמירה ויציאה לדשבורד" (the business is already sent, so no "draft" wording).
- Stepper, 2 steps: תוכן הדף · עיצוב. Line under it: "דף נחיתה · שלב X מתוך 2 · <page kind>" (the kind is known from the start).
- Side panel "מה יופיע בדף" replaces the field checklist: one row per **page section**, not per field.
  - Rows (sales): פתיחה ותמונות · פרטי קשר ומפה · מוצרים · היתרונות שלכם · מבצע או חידוש · באנר קטלוג.
  - Rows (image): פתיחה ותמונות · פרטי קשר ומפה · למי השירות מתאים · היתרונות שלכם · תהליך העבודה · מבצע או חידוש · באנר קטלוג.
  - States: done (green, sub shows what is there: "2 פריטים", "2 מתוך 3", "מוכן · מהשלבים הקודמים"), current (white row, blue border), empty (grey ring, "בשלב הבא"), off (grey dash, "אין קובץ PDF · לא יופיע").
  - Sections filled in part A are done from the start. Counter "N מתוך M חלקים מוכנים" + green bar (fills from the right). Footer: "הכול לא חובה. מה שלא תמלאו פשוט לא יופיע בדף."
- Everything in part B is optional. Products and deals save and publish immediately (as `ProductsEditor` / `DealsEditor` do today); page fields save with the step.
- Entering part B already saves the kind (from `business_type`) and the first template of that kind, so a business that leaves after any screen still has a complete page setup.

### C6 · תוכן הדף · sales (`789:1477`) — step 1, חנות only

- Title "מה אתם מוכרים?". Right under it, the blue strip "לא מתחילים מאפס": what is already on the page (name and description, logo and images, phone and WhatsApp, address and map, PDF catalog, deal).
- **המוצרים שלכם** = `ProductsEditor`, inline (no modal):
  - Saved item row: image, name + badges (`badge`, "מומלץ" if `is_featured`, "כבוי" if not active), kind, price (and "במקום X ₪" for `compare_at_price`), edit, delete.
  - Editor (cream card): kind tiles מוצר / שירות / חבילה; "שם *" (60); "תיאור קצר" (200); "מחיר (₪)" (empty = "לפי הצעה"); "מחיר קודם (₪)" (shown as "במקום ₪…"); "תגית" (14, "חדש / הכי נבחר / 1+1"); "תגיות קטנות" (comma separated, max 4); image; toggles "להציג בדף" (on) and "פריט מומלץ (כרטיס גדול)"; שמירה / ביטול. Rule line: every item is a contact point; clicking it on the page opens the form with the item selected.
- **היתרונות שלכם**: up to 3, each = "היתרון" + "הסבר קצר". Items without a title are dropped. No advantages → section hidden.
- **באנר הקטלוג** (only if a PDF was uploaded in part A step 3; same block in C6ב): file row (name + "צפייה בקובץ"), cover (optional, else page 1 of the file), "תיאור קצר" (240), 3 × "מה יש בפנים" (60 each), and a small live preview of the banner. Extra PDFs show as links under the banner.
- Button "המשך לעיצוב".

### C6ב · תוכן הדף · image (`791:1477`) — step 1, משרד / קליניקה / מגיעים ללקוח only

- Title "ספרו על השירות שלכם", same blue strip under it. Three blocks, same frame and panel:
  - **למי השירות מתאים?** (`audience_points`, max 5): "הבעיה או הצורך" + "הסבר קצר". Copy change from today's "המוצר מתאים ל...".
  - **היתרונות שלכם** (`advantages`, max 3): same component as sales.
  - **תהליך העבודה** (`process_steps`, max 6): "השלב" + "תיאור קצר"; a saved step collapses to a numbered row with edit / delete.
- Add buttons show the count: "נקודה נוספת · 2 מתוך 5", "שלב נוסף · 3 מתוך 6".
- Button "המשך לעיצוב".

### C7 · עיצוב (`794:1477`) — step 2

- Title "איך הדף ייראה?". Blue strip "זה רק העיצוב": content is identical in both templates.
- Two cards from `TEMPLATES[kind]` only, where kind comes from `business_type`. The other kind's templates are not offered: they would show empty sections. 16:10 thumbnail, name, text, "תצוגה מקדימה עם הפרטים שלכם". Selected = blue 2px border, shadow, check in the corner. The first template is preselected.
- **Thumbnails are live, not static images (her call, 8.12.2026).** Today's `thumb: '/ds/templates/pA.jpg'` etc. are old pictures of an earlier design. Each card renders the real template (`BusinessTemplatePage` with that template id) from the draft data of this wizard (part A + part B, products, deals, `pdfs`), scaled down and clipped to the top of the page (desktop width 1440, top ~900px). Nothing is saved. "תצוגה מקדימה עם הפרטים שלכם" opens the same render full size, desktop / phone. C8 uses the same render for the chosen template.
- **Fallback when content is missing (preview only):** in these wizard previews, a section the owner skipped is filled with the sample content of the page type (one sample set for מכירתי, one for תדמיתי, kept next to the templates like `demoData.js`); no own images → the field cover (`topicCoverFor`) is the hero. Name, description, phone and address from part A are always the owner's. A thumbnail that uses any sample content gets a yellow "לדוגמה" chip, and the card text says "כך ייראה הדף כשתוסיפו מוצרים ומבצע". **Sample content never reaches the published page** (her call, 13.12.2026): there, an empty section is hidden. The old umbrella demo (`?demo=1`) is not used here.
- Box "בשני העיצובים יופיעו": chips built from the done panel rows. Line: both templates are mobile-ready, preview switches desktop / phone.
- **Change from code:** the button is "לסיום", not "לסיום ובחירת מסלול פרסום" (the plan was chosen after verification).

### C8 · הדף מוכן (`795:1627`)

- No stepper, no panel. Green check, tag "דף נחיתה · <kind>", "דף הנחיתה מוכן!", "הכול נשמר. הדף יעלה לאוויר יחד עם העסק, בעיצוב שבחרתם." No second "waiting for approval" message (note 18).
- Page card: live thumbnail of the chosen template (same render as C7), summary line from the panel, "צפייה בתצוגה מקדימה", "החלפת עיצוב" (back to C7, step 2).
- "מה עוד אפשר לעשות": the three `FinishEdit` promos (מייל פרסומי, בקשת המלצות, מבצע חדש), same texts.
- Buttons: "לדשבורד"; secondary "חזרה לעריכת הדף".
- An existing business editing its page keeps today's `FinishEdit` and the single save bar.

### Part B code impact

- New `SetupPageChecklist` (same component family as `SetupFieldChecklist`), rows computed from `pd` + products + deals + `pdfs`, per kind.
- Kind is derived, not chosen: `kind = business_type === 'store' ? 'products' : 'service'` (exact keys per the business-type field added in part A). The page-type step (`KINDS` cards) is removed from the new-business flow.
- Steps for the new-business flow: 1 content by kind (catalog block stays here, as in code today), 2 design with `TEMPLATES[kind]` only, then the new done screen. The deal editor moves to part A, between verification and the plan. Edit mode keeps today's order until decided otherwise.
- Changing `business_type` in the dashboard updates the kind and shows the "missing sections" notice; nothing is auto-filled.
- Next button labels: "המשך ל<next step>"; last one "לסיום". No plan step in part B.
- `ProductsEditor` / `DealsEditor`: fields unchanged; layout changes only (kind as tiles, deal fields grouped, banner preview).

### Open (part B)

- Whether edit mode for existing businesses also follows the new order (recommended: yes, one structure).
- Item limits: products have no max in code today. Keep unlimited?
- Today the product templates have no catalog section (`CatalogBanner` only in the service templates), while the side panel and C7 chips list "באנר קטלוג" for sales too. Add it to the product templates when implementing.
- **Reminder email for unsent drafts (remind her, 14.12.2026):** an owner who stops on the deal or plan screen has not sent the business. Suggest an automatic reminder email for drafts that were never sent.

## Code status (14.12.2026)

Built in worktree `C:\dev\pirsum-hamonim-setup`, branch `setup-v2` (from `origin/redesign-2026`), commit `0747a917`. Not pushed, not merged.

- New components in `src/components/business-setup/v2/`: `kit.jsx` (stepper, frame, sections, floating-label field, checklist panel + mobile bar, city picker), `model.js` (form shape, payload, per-step validation rows), `PartA.jsx`, `Steps.jsx` (deal, shell, הידד), `PartB.jsx` (content by kind, design with live previews, done).
- `NewBusinessWizard.jsx` rewritten around stages: a → deal → plan → (community | pay) → verify → celebrate → b. Resume state per draft in localStorage `businessSetupV2:<id>`.
- `PlanSelectionStep` takes optional `labels` (defaults unchanged for the dashboard).
- `useBusinessPage`: new demo mode `fill` (wizard previews only).
- `updateOwnBusiness` whitelist: `business_video_url`.
- Choices made in code, pending her review: short description 3–10 words, detailed description ≥ 8 words, phone must look like an Israeli number, "verify later" link on the verification screen, edit mode unchanged, plan screen keeps today's card design.

## Changes after her first walk-through (16.12.2026)

- **4th business kind: `remote` · "שירות מרחוק"** (sub: "אונליין, בטלפון או בזום"). No address, no service area, so step 2 has 3 required rows. Saved as `business_type: 'service'`, `locations: ['ארצי']`, no address: 'ארצי' is already how the site marks online / nationwide service. Kind tiles are 2×2.
- **Every "המשך" / "חזרה" scrolls to the form** (the stepper sits right under the sticky site header), not to the top of the dashboard. This replaces "the page scrolls to the top" (note 19).
- **City**: the list ships with the app (`src/lib/israelCities.js`), opens on focus with common cities, and only a city from the list is accepted. **Street**: always a free text field; the government street list only suggests.
- **Nothing typed is lost**: the form is kept in the browser on every change until the business is sent (per user, used only if newer than the saved draft). Switching the business kind or the city no longer clears other fields.
- The "נתקעתם בהרשמה?" box sits beside the dashboard title, on the left (under it on mobile).
- Communities: a first chip "הכל" picks the whole list (and clears it when all are picked). It saves the community names themselves, because the site filters by name.
- Images: the recommended size is written under the upload area, same as in the dashboard: cover 1600×1000 landscape, the rest 1240×1754 portrait (A4).
- Deal step button: "המשך לבחירת מסלול ופרסום הדף".
