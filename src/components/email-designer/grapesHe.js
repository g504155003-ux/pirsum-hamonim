// תרגום ממשק GrapesJS לעברית + תוויות בלוקים ופאנלים + RTL.
// כולל תרגום זמן-ריצה של ה-Style Manager (סקטורים, מאפיינים, אפשרויות רדיו/סלקט).

export const HE_I18N = {
  he: {
    assetManager: {
      addButton: 'הוסף תמונה',
      inputPlh: 'כתובת URL של תמונה',
      inputTitle: 'הזן כתובת תמונה או העלה קובץ',
      addUrl: 'הוסף מכתובת',
      selectFile: 'בחר קובץ',
      upload: 'העלה',
      title: 'תמונות',
      noAssets: 'אין תמונות. העלה תמונה חדשה.',
    },
    blockManager: {
      labels: {
        sect100: 'עמודה אחת',
        sect50: 'שתי עמודות',
        sect30: 'שלוש עמודות',
        sect37: '30/70',
        sect73: '70/30',
        spacer: 'רווח',
        button: 'כפתור',
        divider: 'קו מפריד',
        text: 'טקסט',
        'text-sect': 'כותרת וטקסט',
        image: 'תמונה',
        quote: 'ציטוט',
        'grid-items': 'שתי תמונות',
        'list-items': 'רשימה',
        'link-image': 'תמונה עם קישור',
        'link-button': 'כפתור עם קישור',
      },
      categories: {
        'רכיבי מייל': 'רכיבי מייל',
      },
    },
    panel: {
      buttons: {
        preview: 'תצוגה מקדימה',
        fullscreen: 'מסך מלא',
        'device-desktop': 'מחשב',
        'device-tablet': 'טאבלט',
        'device-mobile': 'נייד',
        undo: 'בטל',
        redo: 'בצע שוב',
        'layer-manager': 'מבנה המייל',
        'open-code': 'קוד',
        'export-template': 'ייצוא',
        'import-template': 'ייבוא',
        'clear-canvas': 'נקה',
        swatch: 'צבעים',
      },
    },
    styleManager: {
      sectors: {
        Dimension: 'מימדים',
        Typography: 'טיפוגרפיה',
        Decorations: 'עיצוב',
        General: 'כללי',
        Position: 'מיקום',
        Flex: 'פריסה',
        Background: 'רקע',
        Transition: 'מעבר',
        Extra: 'מאפיינים נוספים',
      },
      labels: {
        float: 'ציפה',
        display: 'תצוגה',
        position: 'מיקום',
        top: 'עליון',
        right: 'ימין',
        left: 'שמאל',
        bottom: 'תחתון',
        width: 'רוחב',
        'min-width': 'רוחב מינימלי',
        'max-width': 'רוחב מקסימלי',
        height: 'גובה',
        'min-height': 'גובה מינימלי',
        margin: 'שוליים',
        padding: 'ריפוד',
        'padding-top': 'עליון',
        'padding-right': 'ימין',
        'padding-bottom': 'תחתון',
        'padding-left': 'שמאל',
        'margin-top': 'עליון',
        'margin-right': 'ימין',
        'margin-bottom': 'תחתון',
        'margin-left': 'שמאל',
        'font-family': 'סוג גופן',
        'font-size': 'גודל גופן',
        'font-weight': 'עובי גופן',
        'font-style': 'סגנון גופן',
        'text-align': 'יישור טקסט',
        'text-decoration': 'קישוט טקסט',
        'text-shadow': 'צל טקסט',
        'text-transform': 'המרת טקסט',
        'line-height': 'גובה שורה',
        'letter-spacing': 'ריווח אותיות',
        color: 'צבע טקסט',
        'background-color': 'צבע רקע',
        background: 'רקע',
        'background-image': 'תמונה',
        'background-repeat': 'חזרה',
        'background-position': 'מיקום',
        'background-attachment': 'קיבוע',
        'background-size': 'גודל',
        border: 'גבול',
        'border-width': 'עובי',
        'border-style': 'סגנון',
        'border-color': 'צבע',
        'border-radius': 'רדיוס פינות',
        'border-collapse': 'מיזוג גבולות',
        'border-top-left-radius': 'עליון-שמאל',
        'border-top-right-radius': 'עליון-ימין',
        'border-bottom-left-radius': 'תחתון-שמאל',
        'border-bottom-right-radius': 'תחתון-ימין',
        'text-shadow-h': 'מיקום X',
        'text-shadow-v': 'מיקום Y',
        'text-shadow-blur': 'טשטוש',
        'text-shadow-color': 'צבע',
        'box-shadow': 'צל תיבה',
        transition: 'מעבר',
        perspective: 'פרספקטיבה',
        transform: 'המרה',
        'vertical-align': 'יישור אנכי',
        align: 'יישור אופקי',
        cursor: 'סמן',
        overflow: 'גלישה',
        opacity: 'שקיפות',
      },
    },
    traitManager: {
      labels: {
        href: 'כתובת קישור',
        title: 'טקסט (tooltip)',
        target: 'פתיחה בכרטיסייה חדשה',
        src: 'כתובת תמונה',
        alt: 'טקסט חלופי',
        text: 'טקסט',
        placeholder: 'טקסט לדוגמה',
      },
      options: {
        _blank: 'כן',
        _self: 'לא',
      },
    },
    deviceManager: {
      device: 'מכשיר',
      devices: { desktop: 'מחשב', tablet: 'טאבלט', mobile: 'נייד' },
    },
    canvas: {
      toggleImages: 'הצג/הסתר תמונות',
    },
    commands: {
      'clear-canvas': 'נקה את הקנבס',
      'import-template': 'ייבוא תבנית',
      'export-template': 'ייצוא תבנית',
    },
    modals: {
      exportTitle: 'ייצוא תבנית',
      importTitle: 'ייבוא תבנית',
      importLabel: '',
      exportLabel: '',
      importButton: 'ייבוא',
    },
  },
};

// כותרות פאנלים (פאנל ראשי = "רכיבי מייל" וכו')
export const HE_PANEL_TITLES = {
  views: 'תצוגות',
  blocks: 'רכיבי מייל',
  styles: 'עיצוב',
  layers: 'מבנה המייל',
  devices: 'תצוגה',
};

// כפתורי הפאנל העליון — מיפוי id (כפי שמוגדר ב-grapesjs-preset-newsletter) -> תווית עברית לכלי עזר (tooltip)
export const HE_BUTTON_LABELS = {
  'set-device-desktop': 'מחשב',
  'set-device-tablet': 'טאבלט',
  'set-device-mobile': 'נייד',
  'sw-visibility': 'הדגש גבולות',
  'preview': 'תצוגה מקדימה',
  'fullscreen': 'מסך מלא',
  'export-template': 'ייצוא תבנית',
  'import-template': 'ייבוא תבנית',
  'open-sm': 'עיצוב',
  'open-tm': 'מאפיינים',
  'open-layers': 'מבנה המייל',
  'open-blocks': 'רכיבי מייל',
  'undo': 'בטל',
  'redo': 'בצע שוב',
  'canvas-clear': 'נקה קנבס',
  'toggle-images': 'הצג/הסתר תמונות',
};

// --- תרגום זמן-ריצה של ה-Style Manager ---
// מפתחות באנגלית (כפי שמוגדרים ב-grapesjs-preset-newsletter) -> עברית

export const SECTOR_HE = {
  Dimension: 'מימדים',
  Typography: 'טיפוגרפיה',
  Decorations: 'עיצוב',
  General: 'כללי',
  Position: 'מיקום',
  Flex: 'פריסה',
  Background: 'רקע',
  Transition: 'מעבר',
  Extra: 'מאפיינים נוספים',
};

// מאפיינים לפי מזהה ה-CSS (property) -> עברית
export const PROP_HE = {
  width: 'רוחב',
  height: 'גובה',
  'max-width': 'רוחב מקסימלי',
  'min-height': 'גובה מינימלי',
  margin: 'שוליים',
  padding: 'ריפוד',
  'margin-top': 'עליון',
  'margin-right': 'ימין',
  'margin-bottom': 'תחתון',
  'margin-left': 'שמאל',
  'padding-top': 'עליון',
  'padding-right': 'ימין',
  'padding-bottom': 'תחתון',
  'padding-left': 'שמאל',
  'font-family': 'סוג גופן',
  'font-size': 'גודל גופן',
  'font-weight': 'עובי גופן',
  'font-style': 'סגנון גופן',
  'letter-spacing': 'ריווח אותיות',
  color: 'צבע טקסט',
  'line-height': 'גובה שורה',
  'text-align': 'יישור טקסט',
  'text-decoration': 'קישוט טקסט',
  'text-shadow': 'צל טקסט',
  'vertical-align': 'יישור אנכי',
  'text-shadow-h': 'מיקום X',
  'text-shadow-v': 'מיקום Y',
  'text-shadow-blur': 'טשטוש',
  'text-shadow-color': 'צבע',
  'background-color': 'צבע רקע',
  background: 'רקע',
  'border-collapse': 'מיזוג גבולות',
  'border-radius': 'רדיוס פינות',
  border: 'גבול',
  'border-top-left-radius': 'עליון-שמאל',
  'border-top-right-radius': 'עליון-ימין',
  'border-bottom-left-radius': 'תחתון-שמאל',
  'border-bottom-right-radius': 'תחתון-ימין',
  'border-width': 'עובי',
  'border-style': 'סגנון',
  'border-color': 'צבע',
  'background-image': 'תמונה',
  'background-repeat': 'חזרה',
  'background-position': 'מיקום',
  'background-attachment': 'קיבוע',
  'background-size': 'גודל',
  'z-index': 'אינדקס Z',
  'white-space': 'רווח לבן',
  'word-break': 'שבירת מילה',
  'word-spacing': 'ריווח מילים',
  'overflow': 'גלישה',
  'overflow-x': 'גלישה אופקית',
  'overflow-y': 'גלישה אנכית',
  'cursor': 'סמן',
  'float': 'ציפה',
  'clear': 'ניקוי',
  'opacity': 'שקיפות',
  'box-shadow': 'צל תיבה',
  'box-shadow-h': 'מיקום X',
  'box-shadow-v': 'מיקום Y',
  'box-shadow-blur': 'טשטוש',
  'box-shadow-spread': 'התפשטות',
  'box-shadow-color': 'צבע',
  'filter': 'מסנן',
  'transform': 'המרה',
  'transition-property': 'מאפיין מעבר',
  'transition-duration': 'משך מעבר',
  'transition-timing-function': 'תזמון מעבר',
  'transition-delay': 'השהיית מעבר',
};

// אפשרויות רדיו/סלקט לפי ערך (value) -> עברית
export const OPT_HE = {
  left: 'שמאל',
  center: 'מרכז',
  right: 'ימין',
  justify: 'מלא',
  none: 'ללא',
  underline: 'קו תחתון',
  'line-through': 'קו חוצה',
  normal: 'רגיל',
  italic: 'נטוי',
  separate: 'לא',
  collapse: 'כן',
  baseline: 'בסיס',
  top: 'עליון',
  middle: 'אמצע',
  bottom: 'תחתון',
  block: 'בלוק',
  inline: 'שורה',
  'inline-block': 'שורה-בלוק',
  flex: 'פלקס',
  'inline-flex': 'פלקס-שורה',
  static: 'סטטי',
  relative: 'יחסי',
  absolute: 'מוחלט',
  fixed: 'קבוע',
  visible: 'גלוי',
  hidden: 'מוסתר',
  auto: 'אוטומטי',
  inherit: 'ירושה',
  initial: 'התחלתי',
  nowrap: 'ללא גלישה',
  pre: 'שמירת רווח',
  'pre-wrap': 'שמירה + גלישה',
  'break-word': 'שבירת מילה',
  capitalize: 'אות ראשונה',
  uppercase: 'אותיות גדולות',
  lowercase: 'אותיות קטנות',
  overline: 'קו עליון',
  solid: 'רציף',
  dotted: 'נקודות',
  dashed: 'מקווקו',
  double: 'כפול',
  groove: 'חריץ',
  ridge: 'רכס',
  inset: 'שקוע',
  outset: 'בולט',
  repeat: 'חזרה',
  'no-repeat': 'ללא חזרה',
  'repeat-x': 'חזרה אופקית',
  'repeat-y': 'חזרה אנכית',
  cover: 'כיסוי',
  contain: 'הכלה',
  scroll: 'גלילה',
  local: 'מקומי',
  both: 'שני צדדים',
  pointer: 'מצביע',
  crosshair: 'צלב',
  wait: 'המתנה',
  text: 'טקסט',
  help: 'עזרה',
  move: 'הזזה',
};

function translateProp(prop) {
  try {
    const pid = prop.get ? prop.get('property') : prop.property;
    if (pid && PROP_HE[pid]) {
      try { prop.set('name', PROP_HE[pid]); } catch {}
    }
    // מאפיינים פנימיים (composite)
    let inner;
    try { inner = prop.getProperties ? prop.getProperties() : prop.properties; } catch { inner = null; }
    if (inner) {
      const items = inner && inner.models ? inner.models : (Array.isArray(inner) ? inner : []);
      items.forEach((ip) => translateProp(ip));
    }
    // אפשרויות רדיו/סלקט
    let list;
    try { list = prop.get ? prop.get('list') : prop.list; } catch { list = null; }
    if (list && list.forEach) {
      list.forEach((o) => {
        const v = o.value;
        if (v && OPT_HE[v] !== undefined) {
          try { o.name = OPT_HE[v]; } catch {}
        }
      });
    }
  } catch {}
}

// מצבים (States) בבורר הסטטוסים של ה-Style Manager
export const STATE_HE = {
  hover: 'ריחוף',
  active: 'לחיצה',
  focus: 'מיקוד',
  focused: 'מיקוד',
  'nth-of-type(2n)': 'זוגי',
  'nth-of-type(2n+1)': 'אי-זוגי',
  visited: 'ביקור',
};

// מפת מחרוזות טקסט ב-DOM (אנגלית -> עברית) לתרגום שארית ממשק GrapesJS
// (שמות רכיבים בשכבות, סרגל כלים, בורר מצבים, מודלים, כפתורים)
const DOM_MAP = {
  // פאנלים וכותרות
  'Blocks': 'רכיבי מייל',
  'Layers': 'מבנה המייל',
  'Layers Manager': 'מבנה המייל',
  'Style Manager': 'עיצוב',
  'Traits': 'מאפיינים',
  'Open Blocks': 'רכיבי מייל',
  'Open Layers': 'מבנה המייל',
  'Open Style Manager': 'עיצוב',
  'Open Traits': 'מאפיינים',
  // פאנל אפשרויות
  'Preview': 'תצוגה מקדימה',
  'Fullscreen': 'מסך מלא',
  'Export template': 'ייצוא תבנית',
  'Import template': 'ייבוא תבנית',
  'Clear canvas': 'נקה קנבס',
  'Clear': 'נקה',
  'Undo': 'בטל',
  'Redo': 'בצע שוב',
  'Toggle images': 'הצג/הסתר תמונות',
  'Show outlines': 'הדגש גבולות',
  'Show/Hide images': 'הצג/הסתר תמונות',
  'Desktop': 'מחשב',
  'Tablet': 'טאבלט',
  'Mobile': 'נייד',
  // בורר מצבים / מחלקות בראש העיצוב
  'State': 'מצב',
  'Selected': 'נבחר',
  'Classes': 'מחלקות',
  'Custom': 'מותאם',
  'Custom color': 'צבע מותאם',
  'Apply': 'החל',
  'Delete': 'מחק',
  'Add class': 'הוסף מחלקה',
  // שמות רכיבים בפאנל השכבות
  'Wrapper': 'מארז',
  'Section': 'מקטע',
  'Text': 'טקסט',
  'Text block': 'בלוק טקסט',
  'Image': 'תמונה',
  'Button': 'כפתור',
  'Link': 'קישור',
  'Table': 'טבלה',
  'Row': 'שורה',
  'Cell': 'תא',
  'Divider': 'מפריד',
  'Quote': 'ציטוט',
  'Heading': 'כותרת',
  'Paragraph': 'פסקה',
  'Map': 'מפה',
  'Video': 'וידאו',
  'Body': 'גוף',
  'Label': 'תווית',
  'Form': 'טופס',
  'Input': 'שדה',
  'Textarea': 'אזור טקסט',
  'Select': 'בחירה',
  'Checkbox': 'תיבת סימון',
  'List': 'רשימה',
  'Grid': 'רשת',
  'Spacer': 'רווח',
  // סרגל כלים מעל רכיב נבחר בקנבס
  'Move': 'הזז',
  'Copy': 'העתק',
  'Paste': 'הדבק',
  'Duplicate': 'שכפל',
  'Select parent': 'בחר הורה',
  'Enter/Exit code': 'קוד',
  'Open code': 'קוד',
  // מודלים
  'Save': 'שמור',
  'Cancel': 'ביטול',
  'Import': 'ייבוא',
  'Export': 'ייצוא',
  'Import HTML': 'ייבוא HTML',
  'Export HTML': 'ייצוא HTML',
  'Template': 'תבנית',
  // יחידות / כללי
  'Units': 'יחידות',
  'Options': 'אפשרויות',
  'Settings': 'הגדרות',
  'General': 'כללי',
  'Devices': 'מכשירים',
  'Device': 'מכשיר',
  // בורר מצבים / מחלקות
  'State:': 'מצב',
  'Select state': 'בחר מצב',
  'States': 'מצבים',
  'Apply class': 'החל מחלקה',
  'Class': 'מחלקה',
  'Componen': 'רכיב',
  'Component': 'רכיב',
  'Selection': 'בחירה',
  // תפריט הקשר / סרגל כלים על הקנבס
  'Show / hide': 'הצג/הסתר',
  'Show': 'הצג',
  'Hide': 'הסתר',
  'Lock': 'נעל',
  'Visibility': 'נראות',
  'Code': 'קוד',
  'Wrap': 'עטוף',
  'Edit': 'ערוך',
  'Change': 'שנה',
  'Close': 'סגור',
  'Open': 'פתח',
  'Add': 'הוסף',
  // כותרות סקטורים ומאפיינים נפוצים שעשויים להופיע כטקסט DOM
  'Typography': 'טיפוגרפיה',
  'Decorations': 'עיצוב',
  'Extra': 'מאפיינים נוספים',
  'Position': 'מיקום',
  'Background': 'רקע',
  'Border': 'גבול',
  'Border radius': 'רדיוס פינות',
  'Box shadow': 'צל תיבה',
  'Transition': 'מעבר',
  'Transform': 'המרה',
  'Filter': 'מסנן',
  'Flex': 'פריסה',
  'Display': 'תצוגה',
  'Margin': 'שוליים',
  'Padding': 'ריפוד',
  'Width': 'רוחב',
  'Height': 'גובה',
  'Max width': 'רוחב מקסימלי',
  'Min height': 'גובה מינימלי',
  'Float': 'ציפה',
  'Clear': 'ניקוי',
  'Overflow': 'גלישה',
  'Cursor': 'סמן',
  'Opacity': 'שקיפות',
  'Z index': 'אינדקס Z',
  'Top': 'עליון',
  'Right': 'ימין',
  'Bottom': 'תחתון',
  'Left': 'שמאל',
  'Color': 'צבע',
  'Font family': 'סוג גופן',
  'Font size': 'גודל גופן',
  'Font weight': 'עובי גופן',
  'Font style': 'סגנון גופן',
  'Line height': 'גובה שורה',
  'Letter spacing': 'ריווח אותיות',
  'Text align': 'יישור טקסט',
  'Text decoration': 'קישוט טקסט',
  'Text transform': 'המרת טקסט',
  'Text shadow': 'צל טקסט',
  'Vertical align': 'יישור אנכי',
  'White space': 'רווח לבן',
  'Word break': 'שבירת מילה',
  'Word spacing': 'ריווח מילים',
  'Background color': 'צבע רקע',
  'Background image': 'תמונת רקע',
  'Background repeat': 'חזרת רקע',
  'Background position': 'מיקום רקע',
  'Background size': 'גודל רקע',
  'Background attachment': 'קיבוע רקע',
  'Border width': 'עובי גבול',
  'Border style': 'סגנון גבול',
  'Border color': 'צבע גבול',
  'Transition property': 'מאפיין מעבר',
  'Transition duration': 'משך מעבר',
  'Perspective': 'פרספקטיבה',
  // כללי
  'Images': 'תמונות',
  'No assets': 'אין נכסים',
  'URL': 'כתובת',
  'Search': 'חיפוש',
  'Default': 'ברירת מחדל',
  'Inherit': 'ירושה',
  'Initial': 'התחלתי',
  'Auto': 'אוטומטי',
  'None': 'ללא',
  'Normal': 'רגיל',
  // קטגוריות בלוקים ובוררים נפוצים
  'Basic': 'בסיסי',
  'Layout': 'פריסה',
  'Components': 'רכיבים',
  'Forms': 'טפסים',
  'Sections': 'מקטעים',
  'Module': 'מודול',
  'Extra': 'נוסף',
  'Select...': 'בחר...',
  'Select': 'בחר',
  'Apply': 'החל',
  'Done': 'סיום',
  'Reset': 'אפס',
  'Update': 'עדכן',
  'Remove': 'הסר',
  'Insert': 'הוספה',
  'New': 'חדש',
  'Old': 'ישן',
  'Width': 'רוחב',
  'Height': 'גובה',
  'Min': 'מינימלי',
  'Max': 'מקסימלי',
  'Size': 'גודל',
  'Position': 'מיקום',
  'Type': 'סוג',
  'Name': 'שם',
  'Value': 'ערך',
  'Property': 'מאפיין',
  'Properties': 'מאפיינים',
  'Attribute': 'תכונה',
  'Attributes': 'תכונות',
  'Element': 'אלמנט',
  'Elements': 'אלמנטים',
  'Container': 'מארז',
  'Empty': 'ריק',
  'Select an option': 'בחר אפשרות',
};

function normalizeKey(s) {
  if (!s) return '';
  return String(s).trim().replace(/[:：]\s*$/, '').trim();
}

// תרגום מחרוזות טקסט ותכונות בתוך ממשק GrapesJS בלבד (לא נוגע בשאר האפליקציה או בתוכן הקנבס)
export function translateGrapesUI(root) {
  if (!root || !root.querySelectorAll) return;
  const SKIP_TAGS = new Set(['INPUT', 'TEXTAREA', 'SCRIPT', 'STYLE', 'IFRAME']);
  const ATTRS = ['title', 'placeholder', 'aria-label', 'data-tooltip', 'alt'];
  const inGrapesjs = (el) => !!(el.closest && el.closest('[class*="gjs-"]'));

  for (const el of root.querySelectorAll('*')) {
    if (SKIP_TAGS.has(el.tagName)) continue;
    if (!inGrapesjs(el)) continue;
    for (const attr of ATTRS) {
      const v = el.getAttribute(attr);
      if (v) {
        const k = normalizeKey(v);
        if (DOM_MAP[k] !== undefined && DOM_MAP[k] !== v.trim()) el.setAttribute(attr, DOM_MAP[k]);
      }
    }
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType !== Node.TEXT_NODE) continue;
      const t = child.nodeValue;
      if (!t || !t.trim()) continue;
      const k = normalizeKey(t);
      if (DOM_MAP[k] !== undefined && DOM_MAP[k] !== t.trim()) {
        const lead = t.match(/^\s*/)[0];
        const trail = t.match(/\s*$/)[0];
        child.nodeValue = lead + DOM_MAP[k] + trail;
      }
    }
  }

  // תרגום אפשרויות בתוך <select> של ממשק GrapesJS בלבד
  for (const sel of root.querySelectorAll('select')) {
    if (!inGrapesjs(sel)) continue;
    for (const opt of Array.from(sel.options)) {
      const k = normalizeKey(opt.textContent);
      if (DOM_MAP[k] !== undefined && DOM_MAP[k] !== opt.textContent.trim()) {
        opt.textContent = DOM_MAP[k];
      }
    }
  }
}

// מציב מתרגם DOM עם MutationObserver ומחזיר פונקציית ניתוק
export function attachDomTranslator() {
  const run = () => { try { translateGrapesUI(document.body); } catch {} };
  run();
  const passes = [200, 600, 1200, 2000];
  const timers = passes.map((d) => setTimeout(run, d));
  let debounce = null;
  const observer = new MutationObserver(() => {
    if (debounce) return;
    debounce = setTimeout(() => { debounce = null; run(); }, 200);
  });
  try {
    observer.observe(document.body, { childList: true, subtree: true });
  } catch {}
  return () => {
    timers.forEach(clearTimeout);
    if (debounce) clearTimeout(debounce);
    try { observer.disconnect(); } catch {}
  };
}

export function translateStates(editor) {
  try {
    const sm = editor.SelectorManager;
    if (!sm || !sm.getStates) return;
    const states = sm.getStates();
    if (!states) return;
    const items = states.models ? states.models : (Array.isArray(states) ? states : []);
    items.forEach((st) => {
      try {
        const nm = st.get('name');
        if (STATE_HE[nm] !== undefined) st.set('label', STATE_HE[nm]);
      } catch {}
    });
  } catch (e) {
    console.warn('states translate failed', e);
  }
}

// תרגום מלא של ה-Style Manager — סקטורים, מאפיינים ואפשרויות
export function translateStyleManager(editor) {
  try {
    const sectors = editor.StyleManager.getSectors();
    if (!sectors) return;
    const list = sectors.models ? sectors.models : (Array.isArray(sectors) ? sectors : []);
    list.forEach((sector) => {
      try {
        const nm = sector.get('name');
        if (SECTOR_HE[nm]) sector.set('name', SECTOR_HE[nm]);
      } catch {}
      try {
        const props = sector.getProperties ? sector.getProperties() : null;
        if (props) {
          const pItems = props.models ? props.models : (Array.isArray(props) ? props : []);
          pItems.forEach((p) => translateProp(p));
        }
      } catch {}
    });
  } catch (e) {
    console.warn('SM translate failed', e);
  }
}