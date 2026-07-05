export const ANIMATION_TYPES = [
  { value: 'none', label: 'ללא' },
  { value: 'fade', label: 'עמעום' },
  { value: 'fadeUp', label: 'עמעום + עלייה' },
  { value: 'fadeDown', label: 'עמעום + ירידה' },
  { value: 'fadeLeft', label: 'עמעום + שמאלה' },
  { value: 'fadeRight', label: 'עמעום + ימינה' },
  { value: 'zoom', label: 'זום פנימה' },
  { value: 'slideRight', label: 'החלקה ימינה' },
  { value: 'slideLeft', label: 'החלקה שמאלה' },
  { value: 'slideUp', label: 'החלקה למעלה' },
  { value: 'bounce', label: 'קפיצה' },
  { value: 'flip', label: 'היפוך' },
];

export const ANIMATION_VARIANTS = {
  none: null,
  fade: { hidden: { opacity: 0 }, visible: { opacity: 1 } },
  fadeUp: { hidden: { opacity: 0, y: 40 }, visible: { opacity: 1, y: 0 } },
  fadeDown: { hidden: { opacity: 0, y: -40 }, visible: { opacity: 1, y: 0 } },
  fadeLeft: { hidden: { opacity: 0, x: 40 }, visible: { opacity: 1, x: 0 } },
  fadeRight: { hidden: { opacity: 0, x: -40 }, visible: { opacity: 1, x: 0 } },
  zoom: { hidden: { opacity: 0, scale: 0.8 }, visible: { opacity: 1, scale: 1 } },
  slideRight: { hidden: { opacity: 0, x: -60 }, visible: { opacity: 1, x: 0 } },
  slideLeft: { hidden: { opacity: 0, x: 60 }, visible: { opacity: 1, x: 0 } },
  slideUp: { hidden: { opacity: 0, y: 60 }, visible: { opacity: 1, y: 0 } },
  bounce: { hidden: { opacity: 0, y: -50 }, visible: { opacity: 1, y: 0, transition: { type: 'spring', bounce: 0.6 } } },
  flip: { hidden: { opacity: 0, rotateY: 90 }, visible: { opacity: 1, rotateY: 0 } },
};

export const PADDING_MAP = {
  none: 'py-0 px-0',
  small: 'py-4 px-4 md:px-6',
  medium: 'py-8 px-4 md:px-8',
  large: 'py-12 px-4 md:px-12',
  xlarge: 'py-20 px-4 md:px-12',
};

export const HEIGHT_MAP = {
  auto: '',
  small: 'min-h-[200px] flex items-center',
  medium: 'min-h-[400px] flex items-center',
  large: 'min-h-[600px] flex items-center',
  full: 'min-h-screen flex items-center',
};

export const ALIGN_MAP = {
  right: 'text-right',
  center: 'text-center',
  left: 'text-left',
};

export const BLOCK_TYPES = [
  {
    type: 'hero',
    label: 'כותרת ראשית',
    icon: 'Layout',
    defaultProps: {
      title: 'כותרת ראשית',
      subtitle: 'תת כותרת מעניינת',
      bg_image: '',
      button_text: 'צרו קשר',
      button_link: '',
    },
    defaultStyle: {
      bg_color: '#0f172a',
      text_color: '#ffffff',
      button_color: '#0d9488',
      padding: 'large',
      align: 'center',
      height: 'large',
      animation: 'none',
    },
  },
  {
    type: 'text',
    label: 'טקסט',
    icon: 'Type',
    defaultProps: { content: 'כתבו כאן את הטקסט שלכם...' },
    defaultStyle: {
      bg_color: '#ffffff',
      text_color: '#1e293b',
      padding: 'medium',
      align: 'right',
      height: 'auto',
      animation: 'none',
    },
  },
  {
    type: 'image',
    label: 'תמונה',
    icon: 'Image',
    defaultProps: { image_url: '', rounded: true },
    defaultStyle: { bg_color: '#ffffff', padding: 'medium', height: 'auto', animation: 'none' },
  },
  {
    type: 'gallery',
    label: 'גלריית תמונות',
    icon: 'Images',
    defaultProps: { images: [], columns: 3 },
    defaultStyle: { bg_color: '#f8fafc', padding: 'medium', height: 'auto', animation: 'none' },
  },
  {
    type: 'features',
    label: 'יתרונות / שירותים',
    icon: 'List',
    defaultProps: {
      title: 'היתרונות שלנו',
      items: [
        { icon: '✓', title: 'יתרון ראשון', desc: 'תיאור קצר' },
        { icon: '★', title: 'יתרון שני', desc: 'תיאור קצר' },
      ],
    },
    defaultStyle: {
      bg_color: '#ffffff',
      text_color: '#1e293b',
      padding: 'large',
      align: 'center',
      height: 'auto',
      animation: 'none',
    },
  },
  {
    type: 'cta',
    label: 'קריאה לפעולה',
    icon: 'MousePointerClick',
    defaultProps: {
      title: 'מוכנים להתחיל?',
      subtitle: 'צרו איתנו קשר עוד היום',
      button_text: 'צרו קשר',
      button_link: '',
    },
    defaultStyle: {
      bg_color: '#0d9488',
      text_color: '#ffffff',
      button_color: '#ffffff',
      button_text_color: '#0d9488',
      padding: 'large',
      align: 'center',
      height: 'auto',
      animation: 'none',
    },
  },
  {
    type: 'contact',
    label: 'פרטי קשר',
    icon: 'Phone',
    defaultProps: {
      title: 'צרו קשר',
      show_phone: true,
      show_whatsapp: true,
      show_address: true,
      show_hours: false,
    },
    defaultStyle: {
      bg_color: '#0f172a',
      text_color: '#ffffff',
      padding: 'large',
      align: 'center',
      height: 'auto',
      animation: 'none',
    },
  },
  {
    type: 'recommendations',
    label: 'המלצות לקוחות',
    icon: 'Star',
    defaultProps: {
      title: 'המלצות לקוחות',
      show_rating: true,
      show_name: true,
      max_display: 6,
    },
    defaultStyle: {
      bg_color: '#f8fafc',
      text_color: '#1e293b',
      padding: 'large',
      align: 'center',
      height: 'auto',
      animation: 'none',
    },
  },
  {
    type: 'spacer',
    label: 'מפריד',
    icon: 'Minus',
    defaultProps: {},
    defaultStyle: { bg_color: '#ffffff', padding: 'small', height: 'small', animation: 'none' },
  },
];

export function generateId() {
  return `block-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function createBlock(type) {
  const bt = BLOCK_TYPES.find((b) => b.type === type);
  if (!bt) return null;
  return {
    id: generateId(),
    type,
    props: JSON.parse(JSON.stringify(bt.defaultProps)),
    style: { ...bt.defaultStyle },
  };
}

import { base44 } from '@/api/base44Client';

export async function extractBusinessPalette(business) {
  const imageUrl = business.image_urls?.[0] || business.temporary_image_url;
  if (!imageUrl) return null;
  try {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: 'נתח את התמונה וחלץ פלטת צבעים הרמונית לדף נחיתה. החזר 4 צבעי hex: primary (צבע רקע ראשי כהה), secondary (צבע רקע משני בהיר), accent (צבע כפתור/הדגשה), text (צבע טקסט על רקע כהה). ודא שיש ניגודיות טובה.',
      file_urls: [imageUrl],
      response_json_schema: {
        type: 'object',
        properties: {
          primary: { type: 'string', description: 'צבע רקע ראשי (כהה) #hex' },
          secondary: { type: 'string', description: 'צבע רקע משני (בהיר) #hex' },
          accent: { type: 'string', description: 'צבע כפתור/הדגשה #hex' },
          text: { type: 'string', description: 'צבע טקסט על רקע כהה #hex' },
        },
      },
    });
    if (result && result.primary) return result;
  } catch {}
  return null;
}

export function generateDefaultConfig(business, palette) {
  const phone = business.phone_numbers?.[0]?.number || '';
  const waPhone = business.phone_numbers?.find((p) => p.has_whatsapp)?.number || phone;
  const addr = business.addresses?.[0];
  const addrStr = addr ? `${addr.city || ''} ${addr.street || ''} ${addr.number || ''}`.trim() : (business.locations || []).join(', ');

  const p = palette || {};
  const bgDark = p.primary || '#0f172a';
  const bgLight = p.secondary || '#f8fafc';
  const accent = p.accent || '#0d9488';
  const textOnDark = p.text || '#ffffff';
  const textOnLight = '#1e293b';

  return {
    blocks: [
      {
        id: generateId(),
        type: 'hero',
        props: {
          title: business.name || 'שם העסק',
          subtitle: business.description || '',
          bg_image: business.image_urls?.[0] || '',
          button_text: phone ? 'חייגו עכשיו' : 'צרו קשר',
          button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
        },
        style: {
          bg_color: bgDark,
          text_color: textOnDark,
          button_color: accent,
          padding: 'large',
          align: 'center',
          height: 'large',
          animation: 'none',
        },
      },
      {
        id: generateId(),
        type: 'text',
        props: {
          content: business.detailed_description || business.description || `<h2>אודות ${business.name || ''}</h2><p>תיאור העסק יופיע כאן. ניתן לערוך טקסט זה.</p>`,
        },
        style: { bg_color: bgLight, text_color: textOnLight, padding: 'medium', align: 'right', height: 'auto', animation: 'none' },
      },
      {
        id: generateId(),
        type: 'gallery',
        props: { images: business.image_urls || [], columns: 3 },
        style: { bg_color: bgLight, padding: 'medium', height: 'auto', animation: 'none' },
      },
      {
        id: generateId(),
        type: 'contact',
        props: {
          title: 'צרו קשר',
          show_phone: !!phone,
          show_whatsapp: !!waPhone,
          show_address: !!addrStr,
          show_hours: false,
        },
        style: { bg_color: bgDark, text_color: textOnDark, padding: 'large', align: 'center', height: 'auto', animation: 'none' },
      },
    ],
  };
}