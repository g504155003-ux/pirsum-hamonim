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

// כפתורי הפאנל העליון — מיפוי id -> תווית עברית
export const HE_BUTTON_LABELS = {
  preview: 'תצוגה מקדימה',
  open: 'קוד',
  'device-desktop': 'מחשב',
  'device-tablet': 'טאבלט',
  'device-mobile': 'נייד',
  'layer-manager': 'מבנה',
  'style-manager': 'עיצוב',
  'open-blocks': 'רכיבים',
  undo: 'בטל',
  redo: 'בצע שוב',
  'clear-canvas': 'נקה',
  'swatch-manager': 'צבעים',
  'open-code': 'קוד',
  'export-template': 'ייצוא',
  'import-template': 'ייבוא',
  'fullscreen': 'מסך מלא',
  'toggle-images': 'תמונות',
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