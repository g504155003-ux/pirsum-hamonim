import { generateId } from './landingBlocks';

function makeBlock(type, props, styleOverrides = {}) {
  const isText = type === 'text';
  return {
    id: generateId(),
    type,
    props,
    style: {
      bg_color: '#ffffff',
      text_color: '#1e293b',
      padding: 'medium',
      align: 'center',
      height: 'auto',
      animation: 'none',
      font_family: "'Assistant', sans-serif",
      font_size: isText ? '20px' : '16px',
      font_weight: isText ? '700' : '400',
      ...styleOverrides,
    },
  };
}

const TEMPLATE_PALETTES = {
  general: { primary: '#0f172a', secondary: '#f8fafc', accent: '#0d9488', text: '#ffffff' },
  food: { primary: '#451a03', secondary: '#fef3c7', accent: '#ea580c', text: '#ffffff' },
  retail: { primary: '#1e3a8a', secondary: '#eff6ff', accent: '#2563eb', text: '#ffffff' },
  trades: { primary: '#1c1917', secondary: '#f5f5f4', accent: '#ea580c', text: '#ffffff' },
  education: { primary: '#1e40af', secondary: '#dbeafe', accent: '#0ea5e9', text: '#ffffff' },
  beauty: { primary: '#831843', secondary: '#fdf2f8', accent: '#ec4899', text: '#ffffff' },
  professional: { primary: '#1e293b', secondary: '#f8fafc', accent: '#c4a484', text: '#ffffff' },
};

export const TEMPLATE_CATEGORIES = [
  { id: 'blank', label: 'דף ריק', icon: 'FileText', description: 'בנייה מאפס — בלוקים ריקים' },
  { id: 'general', label: 'כללי', icon: 'Layout', description: 'תבנית מאוזנת לכל עסק' },
  { id: 'food', label: 'מסעדה / קייטרינג', icon: 'UtensilsCrossed', description: 'לעסקי מזון ואירועים' },
  { id: 'retail', label: 'חנות / מכירות', icon: 'ShoppingBag', description: 'לחנויות ומכירת מוצרים' },
  { id: 'trades', label: 'בעל מקצוע', icon: 'Wrench', description: 'לשירותים טכניים ומקצועיים' },
  { id: 'education', label: 'חינוך / הוראה', icon: 'GraduationCap', description: 'למורים ומוסדות חינוך' },
  { id: 'beauty', label: 'בריאות / יופי', icon: 'Scissors', description: 'למכוני יופי וטיפולים' },
  { id: 'professional', label: 'שירותים מקצועיים', icon: 'Briefcase', description: 'לעורכי דין, רואי חשבון וכו\'' },
];

function getBizData(business) {
  const phone = business.phone_numbers?.[0]?.number || '';
  const addr = business.addresses?.[0];
  const addrStr = addr ? `${addr.city || ''} ${addr.street || ''} ${addr.number || ''}`.trim() : (business.locations || []).join(', ');
  return { phone, addrStr };
}

const TEMPLATES = {
  general: (business, palette) => {
    const p = palette || TEMPLATE_PALETTES.general;
    const { phone } = getBizData(business);
    return { blocks: [
      makeBlock('hero', {
        title: business.name || 'שם העסק',
        subtitle: business.description || '',
        bg_image: business.image_urls?.[0] || '',
        button_text: phone ? 'חייגו עכשיו' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.primary, text_color: p.text, button_color: p.accent, padding: 'large', align: 'center', height: 'large' }),
      makeBlock('text', {
        content: business.detailed_description || business.description || `<h2>אודות ${business.name || ''}</h2><p>תיאור העסק יופיע כאן. ניתן לערוך טקסט זה.</p>`,
      }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'medium', align: 'center' }),
      makeBlock('gallery', { images: business.image_urls || [], columns: 3 }, { bg_color: p.secondary }),
      makeBlock('contact_form', { title: 'השאירו פרטים', subtitle: 'מלאו את הטופס ונחזור אליכם בהקדם', button_text: 'שלח', name_label: 'שם מלא', phone_label: 'טלפון', email_label: 'אימייל', message_label: 'הודעה', show_phone: true, success_message: 'תודה! הפרטים נשלחו בהצלחה.' }, { bg_color: p.secondary, text_color: '#1e293b', button_color: p.accent, button_text_color: p.text, padding: 'large', align: 'center' }),
      makeBlock('contact', { title: 'צרו קשר', show_phone: !!phone, show_whatsapp: !!phone, show_address: true, show_hours: false }, { bg_color: p.primary, text_color: p.text, padding: 'large', align: 'center' }),
    ]};
  },

  food: (business, palette) => {
    const p = palette || TEMPLATE_PALETTES.food;
    const { phone } = getBizData(business);
    return { blocks: [
      makeBlock('hero', {
        title: business.name || 'המסעדה שלנו',
        subtitle: business.description || 'חוויה קולינרית בלתי נשכחת',
        bg_image: business.image_urls?.[0] || '',
        button_text: phone ? 'הזמינו עכשיו' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.primary, text_color: p.text, button_color: p.accent, padding: 'large', align: 'center', height: 'large' }),
      makeBlock('gallery', { images: business.image_urls || [], columns: 3 }, { bg_color: p.secondary }),
      makeBlock('features', {
        title: 'המטבח שלנו',
        items: [
          { icon: '✓', title: 'כשר למהדרין', desc: 'השגחה מחמירה' },
          { icon: '🍽️', title: 'אירועים', desc: 'חתונות, שבע ברכות ועוד' },
          { icon: '🚚', title: 'משלוחים', desc: 'משלוח עד הבית' },
        ],
      }, { bg_color: '#ffffff', text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('text', {
        content: business.detailed_description || `<h2>אודות ${business.name || ''}</h2><p>תיאור המסעדה והמנות שלנו יופיעו כאן.</p>`,
      }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'medium', align: 'center' }),
      makeBlock('cta', {
        title: 'מוכנים להזמין?',
        subtitle: 'הזמינו עכשיו ותהנו מארוחה בלתי נשכחת',
        button_text: phone ? 'חייגו עכשיו' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.accent, text_color: p.text, button_color: '#ffffff', button_text_color: p.accent, padding: 'large', align: 'center' }),
      makeBlock('contact_form', { title: 'השאירו פרטים', subtitle: 'מלאו את הטופס ונחזור אליכם בהקדם', button_text: 'שלח', name_label: 'שם מלא', phone_label: 'טלפון', email_label: 'אימייל', message_label: 'הודעה', show_phone: true, success_message: 'תודה! הפרטים נשלחו בהצלחה.' }, { bg_color: p.secondary, text_color: '#1e293b', button_color: p.accent, button_text_color: p.text, padding: 'large', align: 'center' }),
      makeBlock('contact', { title: 'צרו קשר', show_phone: !!phone, show_whatsapp: !!phone, show_address: true, show_hours: true }, { bg_color: p.primary, text_color: p.text, padding: 'large', align: 'center' }),
    ]};
  },

  retail: (business, palette) => {
    const p = palette || TEMPLATE_PALETTES.retail;
    const { phone } = getBizData(business);
    return { blocks: [
      makeBlock('hero', {
        title: business.name || 'החנות שלנו',
        subtitle: business.description || 'מוצרים איכותיים במחירים משתלמים',
        bg_image: business.image_urls?.[0] || '',
        button_text: phone ? 'חייגו להזמנה' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.primary, text_color: p.text, button_color: p.accent, padding: 'large', align: 'center', height: 'large' }),
      makeBlock('gallery', { images: business.image_urls || [], columns: 3 }, { bg_color: p.secondary }),
      makeBlock('features', {
        title: 'למה לקנות אצלנו?',
        items: [
          { icon: '🚚', title: 'משלוחים מהירים', desc: 'משלוח לכל הארץ' },
          { icon: '✓', title: 'אחריות מלאה', desc: 'על כל המוצרים' },
          { icon: '💰', title: 'מחירים משתלמים', desc: 'המחיר הטוב ביותר' },
        ],
      }, { bg_color: '#ffffff', text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('text', {
        content: business.detailed_description || `<h2>אודות ${business.name || ''}</h2><p>תיאור החנות והמוצרים שלנו יופיעו כאן.</p>`,
      }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'medium', align: 'center' }),
      makeBlock('cta', {
        title: 'מבצע מיוחד!',
        subtitle: 'כעת במבצע — מחירים שאי אפשר לפספס',
        button_text: phone ? 'חייגו עכשיו' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.accent, text_color: p.text, button_color: '#ffffff', button_text_color: p.accent, padding: 'large', align: 'center' }),
      makeBlock('contact_form', { title: 'השאירו פרטים', subtitle: 'מלאו את הטופס ונחזור אליכם בהקדם', button_text: 'שלח', name_label: 'שם מלא', phone_label: 'טלפון', email_label: 'אימייל', message_label: 'הודעה', show_phone: true, success_message: 'תודה! הפרטים נשלחו בהצלחה.' }, { bg_color: p.secondary, text_color: '#1e293b', button_color: p.accent, button_text_color: p.text, padding: 'large', align: 'center' }),
      makeBlock('contact', { title: 'בואו לבקר אותנו', show_phone: !!phone, show_whatsapp: !!phone, show_address: true, show_hours: true }, { bg_color: p.primary, text_color: p.text, padding: 'large', align: 'center' }),
    ]};
  },

  trades: (business, palette) => {
    const p = palette || TEMPLATE_PALETTES.trades;
    const { phone } = getBizData(business);
    return { blocks: [
      makeBlock('hero', {
        title: business.name || 'שירות מקצועי',
        subtitle: business.description || 'ניסיון, מקצועיות ואמינות',
        bg_image: business.image_urls?.[0] || '',
        button_text: phone ? 'חייגו עכשיו' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.primary, text_color: p.text, button_color: p.accent, padding: 'large', align: 'center', height: 'large' }),
      makeBlock('features', {
        title: 'השירותים שלנו',
        items: [
          { icon: '🔧', title: 'שירות מהיר', desc: 'הגעה מהירה לבית הלקוח' },
          { icon: '✓', title: 'ניסיון של שנים', desc: 'מאות לקוחות מרוצים' },
          { icon: '🛡️', title: 'אחריות', desc: 'אחריות מלאה על העבודה' },
        ],
      }, { bg_color: '#ffffff', text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('text', {
        content: business.detailed_description || `<h2>אודות ${business.name || ''}</h2><p>תיאור הניסיון והמומחיות שלנו יופיעו כאן.</p>`,
      }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'medium', align: 'center' }),
      makeBlock('recommendations', { title: 'מה הלקוחות אומרים', show_rating: true, show_name: true, max_display: 6 }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('cta', {
        title: 'צריכים שירות?',
        subtitle: 'אל תחכו — חייגו עכשיו ונגיע אליכם',
        button_text: phone ? 'חייגו עכשיו' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.accent, text_color: p.text, button_color: '#ffffff', button_text_color: p.accent, padding: 'large', align: 'center' }),
      makeBlock('contact_form', { title: 'השאירו פרטים', subtitle: 'מלאו את הטופס ונחזור אליכם בהקדם', button_text: 'שלח', name_label: 'שם מלא', phone_label: 'טלפון', email_label: 'אימייל', message_label: 'הודעה', show_phone: true, success_message: 'תודה! הפרטים נשלחו בהצלחה.' }, { bg_color: p.secondary, text_color: '#1e293b', button_color: p.accent, button_text_color: p.text, padding: 'large', align: 'center' }),
      makeBlock('contact', { title: 'צרו קשר', show_phone: !!phone, show_whatsapp: !!phone, show_address: true, show_hours: false }, { bg_color: p.primary, text_color: p.text, padding: 'large', align: 'center' }),
    ]};
  },

  education: (business, palette) => {
    const p = palette || TEMPLATE_PALETTES.education;
    const { phone } = getBizData(business);
    return { blocks: [
      makeBlock('hero', {
        title: business.name || 'מוסד חינוכי',
        subtitle: business.description || 'חינוך איכותי באווירה חמה',
        bg_image: business.image_urls?.[0] || '',
        button_text: phone ? 'חייגו לפרטים' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.primary, text_color: p.text, button_color: p.accent, padding: 'large', align: 'center', height: 'large' }),
      makeBlock('text', {
        content: business.detailed_description || `<h2>אודות ${business.name || ''}</h2><p>תיאור המוסד, הגישה החינוכית והצוות שלנו יופיעו כאן.</p>`,
      }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'medium', align: 'center' }),
      makeBlock('features', {
        title: 'תחומי לימוד',
        items: [
          { icon: '📚', title: 'תלמוד תורה', desc: 'לימוד יסודי ומעמיק' },
          { icon: '✡️', title: 'מורשת ישראל', desc: 'אהבת התורה והמצוות' },
          { icon: '🎓', title: 'העצמה אישית', desc: 'ליווי אישי לכל תלמיד' },
        ],
      }, { bg_color: '#ffffff', text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('gallery', { images: business.image_urls || [], columns: 3 }, { bg_color: p.secondary }),
      makeBlock('contact_form', { title: 'השאירו פרטים', subtitle: 'מלאו את הטופס ונחזור אליכם בהקדם', button_text: 'שלח', name_label: 'שם מלא', phone_label: 'טלפון', email_label: 'אימייל', message_label: 'הודעה', show_phone: true, success_message: 'תודה! הפרטים נשלחו בהצלחה.' }, { bg_color: p.secondary, text_color: '#1e293b', button_color: p.accent, button_text_color: p.text, padding: 'large', align: 'center' }),
      makeBlock('contact', { title: 'צרו קשר', show_phone: !!phone, show_whatsapp: !!phone, show_address: true, show_hours: true }, { bg_color: p.primary, text_color: p.text, padding: 'large', align: 'center' }),
    ]};
  },

  beauty: (business, palette) => {
    const p = palette || TEMPLATE_PALETTES.beauty;
    const { phone } = getBizData(business);
    return { blocks: [
      makeBlock('hero', {
        title: business.name || 'מכון יופי',
        subtitle: business.description || 'טיפולים מקצועיים באווירה נעימה',
        bg_image: business.image_urls?.[0] || '',
        button_text: phone ? 'קבעו תור' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.primary, text_color: p.text, button_color: p.accent, padding: 'large', align: 'center', height: 'large' }),
      makeBlock('gallery', { images: business.image_urls || [], columns: 3 }, { bg_color: p.secondary }),
      makeBlock('features', {
        title: 'הטיפולים שלנו',
        items: [
          { icon: '💅', title: 'ציפורניים', desc: 'מניקור ופדיקור' },
          { icon: '💆', title: 'טיפולי פנים', desc: 'טיפולים מתקדמים' },
          { icon: '💇', title: 'שיער', desc: 'תספורת ועיצוב' },
        ],
      }, { bg_color: '#ffffff', text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('text', {
        content: business.detailed_description || `<h2>אודות ${business.name || ''}</h2><p>תיאור המכון והשירותים שלנו יופיעו כאן.</p>`,
      }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'medium', align: 'center' }),
      makeBlock('cta', {
        title: 'קבעו תור עכשיו',
        subtitle: 'אל תחכו — התקבצו לתור מבעוד מועד',
        button_text: phone ? 'חייגו עכשיו' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.accent, text_color: p.text, button_color: '#ffffff', button_text_color: p.accent, padding: 'large', align: 'center' }),
      makeBlock('contact_form', { title: 'השאירו פרטים', subtitle: 'מלאו את הטופס ונחזור אליכם בהקדם', button_text: 'שלח', name_label: 'שם מלא', phone_label: 'טלפון', email_label: 'אימייל', message_label: 'הודעה', show_phone: true, success_message: 'תודה! הפרטים נשלחו בהצלחה.' }, { bg_color: p.secondary, text_color: '#1e293b', button_color: p.accent, button_text_color: p.text, padding: 'large', align: 'center' }),
      makeBlock('contact', { title: 'צרו קשר', show_phone: !!phone, show_whatsapp: !!phone, show_address: true, show_hours: true }, { bg_color: p.primary, text_color: p.text, padding: 'large', align: 'center' }),
    ]};
  },

  professional: (business, palette) => {
    const p = palette || TEMPLATE_PALETTES.professional;
    const { phone } = getBizData(business);
    return { blocks: [
      makeBlock('hero', {
        title: business.name || 'שירותים מקצועיים',
        subtitle: business.description || 'מומחיות, מקצועיות ואמינות',
        bg_image: business.image_urls?.[0] || '',
        button_text: phone ? 'חייגו לייעוץ' : 'צרו קשר',
        button_link: phone ? `tel:${phone.replace(/\s/g, '')}` : '',
      }, { bg_color: p.primary, text_color: p.text, button_color: p.accent, padding: 'large', align: 'center', height: 'large' }),
      makeBlock('text', {
        content: business.detailed_description || `<h2>אודות ${business.name || ''}</h2><p>תיאור המומחיות והניסיון המקצועי שלנו יופיעו כאן.</p>`,
      }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'medium', align: 'center' }),
      makeBlock('features', {
        title: 'תחומי התמחות',
        items: [
          { icon: '⚖️', title: 'ייעוץ מקצועי', desc: 'ליווי אישי ומקצועי' },
          { icon: '✓', title: 'ניסיון מוכח', desc: 'שנות ותק בתחום' },
          { icon: '🤝', title: 'יחס אישי', desc: 'כל לקוח חשוב לנו' },
        ],
      }, { bg_color: '#ffffff', text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('recommendations', { title: 'המלצות לקוחות', show_rating: true, show_name: true, max_display: 6 }, { bg_color: p.secondary, text_color: '#1e293b', padding: 'large', align: 'center' }),
      makeBlock('contact_form', { title: 'השאירו פרטים', subtitle: 'מלאו את הטופס ונחזור אליכם בהקדם', button_text: 'שלח', name_label: 'שם מלא', phone_label: 'טלפון', email_label: 'אימייל', message_label: 'הודעה', show_phone: true, success_message: 'תודה! הפרטים נשלחו בהצלחה.' }, { bg_color: p.secondary, text_color: '#1e293b', button_color: p.accent, button_text_color: p.text, padding: 'large', align: 'center' }),
      makeBlock('contact', { title: 'צרו קשר', show_phone: !!phone, show_whatsapp: !!phone, show_address: true, show_hours: true }, { bg_color: p.primary, text_color: p.text, padding: 'large', align: 'center' }),
    ]};
  },
};

export function generateTemplateConfig(templateId, business, palette) {
  if (templateId === 'blank' || !templateId) return { blocks: [] };
  const fn = TEMPLATES[templateId];
  if (!fn) return { blocks: [] };
  return fn(business, palette);
}