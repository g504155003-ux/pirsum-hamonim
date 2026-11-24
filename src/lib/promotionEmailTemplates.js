// תבניות ברירת מחדל לעורך המיילים הפרסומי ובקשת ההמלצה.
// בונות מערך בלוקים (blocks-v1) שמשקף את המיילים המקוריים הקיימים, כנקודת פתיחה לעריכה.
import { createBlock } from './emailBlocks';

const withProps = (type, propsOverride, styleOverride) => {
  const b = createBlock(type);
  if (!b) return null;
  if (propsOverride) b.props = { ...b.props, ...propsOverride };
  if (styleOverride) b.style = { ...b.style, ...styleOverride };
  return b;
};

// מבנה עזר לבניית כותרת מותאמת (שם העסק + רקע כהה) בדומה למייל הפרסומי המקורי.
const heroBanner = (business, businessImage) => {
  const items = [{ content: `<p style="margin:0;font-size:16px;opacity:.9;">${business.description || ''}</p>` }];
  if (business.locations && business.locations.length > 0) {
    items.push({ content: `<p style="margin:12px 0 0 0;font-size:14px;opacity:.85;">${business.locations.join(', ')}</p>` });
  }
  return [
    businessImage
      ? withProps('image', { src: businessImage, alt: business.name, link: '' }, { bg_color: '#11457a', align: 'center', rounded: true, width: 80, padding: 'medium' })
      : withProps('heading', { text: business.name }, { bg_color: '#11457a', color: '#ffffff', font_size: 26, align: 'center', padding: 'medium' }),
    withProps('columns', { count: 1, items }, { bg_color: '#11457a', color: '#ffffff', padding: 'medium' }),
  ].filter(Boolean);
};

// תבנית ברירת מחדל למייל הפרסומי.
export function getDefaultPromotionBlocks(business, businessUrl) {
  const businessImage = business?.image_urls && business.image_urls.length > 0 ? business.image_urls[0] : '';
  return [
    withProps('header', { logo_text: business?.name || 'מ׳חדש', logo_url: '' }, { bg_color: '#11457a', color: '#ffffff', padding: 'small', align: 'center' }),
    withProps('heading', { text: 'המלצה חמה בשבילך' }, { bg_color: '#ffffff', color: '#11457a', font_size: 28, align: 'center', padding: 'medium' }),
    withProps('text', { content: `<p style="margin:0;text-align:center;">${business?.name || ''} חושב/ת שהעסק הזה בדיוק בשבילך:</p>` }, { bg_color: '#ffffff', color: '#2b3f55', font_size: 16, align: 'center', padding: 'small' }),
    ...heroBanner(business, businessImage),
    withProps('button', { text: 'לפרטים נוספים וצפייה בעסק', url: businessUrl || '' }, { bg_color: '#fbc403', text_color: '#11457a', radius: 50, font_size: 18, align: 'center', padding: 'medium' }),
    withProps('footer', { text: 'מ׳חדש · פלטפורמת פרסום וגילוי עסקים לציבור החרדי', show_unsubscribe: false }, { bg_color: '#fdf8ec', color: '#5b7593', padding: 'medium', font_size: 13, align: 'center' }),
  ].filter(Boolean);
}

// תבנית ברירת מחדל לבקשת המלצה.
export function getDefaultRecommendationBlocks(business, businessUrl) {
  const businessImage = business?.image_urls && business.image_urls.length > 0 ? business.image_urls[0] : '';
  return [
    withProps('heading', { text: 'שלום יקר/ה!' }, { bg_color: '#ffffff', color: '#11457a', font_size: 28, align: 'right', padding: 'medium' }),
    withProps('text', { content: `<p>אני בעל/ת העסק <strong>"${business?.name || ''}"</strong>.</p><p>שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!</p>` }, { bg_color: '#ffffff', color: '#2b3f55', font_size: 16, align: 'right', padding: 'small', line_height: 1.7 }),
    businessImage
      ? withProps('image', { src: businessImage, alt: business?.name || '', link: '' }, { bg_color: '#ffffff', align: 'center', rounded: true, width: 80, padding: 'small' })
      : null,
    withProps('heading', { text: 'נשמח מאוד להמלצה שלך' }, { bg_color: '#11457a', color: '#ffffff', font_size: 24, align: 'center', padding: 'medium' }),
    withProps('button', { text: 'לחץ כאן להמליץ', url: businessUrl || '' }, { bg_color: '#fbc403', text_color: '#11457a', radius: 50, font_size: 18, align: 'center', padding: 'medium' }),
    withProps('footer', { text: 'תשובה למייל זה תגיע ישירות אליי', show_unsubscribe: false }, { bg_color: '#fffbeb', color: '#7a5a00', padding: 'medium', font_size: 13, align: 'right' }),
  ].filter(Boolean);
}

export function getDefaultDesignBlocks(emailType, business, businessUrl) {
  return emailType === 'recommendation'
    ? getDefaultRecommendationBlocks(business, businessUrl)
    : getDefaultPromotionBlocks(business, businessUrl);
}