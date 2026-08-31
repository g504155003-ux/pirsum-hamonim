/**
 * חילוץ והזרקת מטא-תגיות SEO לדפי נחיתה עצמאיים.
 * הכותרת והתיאור מחולצים אוטומטית מתוכן הבלוקים של דף הנחיתה,
 * עם נפילה לנתוני העסק. כולל JSON-LD מסוג LocalBusiness.
 */

function stripHtml(html) {
    if (!html) return '';
    return html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&[a-z]+;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

const TITLE_BLOCK_TYPES = ['hero', 'heading', 'cta', 'features', 'contact', 'contact_form', 'recommendations', 'faq', 'countdown'];

export function extractSeoFromConfig(config, business, seoFields) {
    const blocks = (config && Array.isArray(config.blocks)) ? config.blocks : [];
    let title = '';
    let description = '';
    let image = '';

    // דריסה אופציונלית משדות SEO ייעודיים של הדף
    if (seoFields) {
        if (seoFields.seo_title) title = stripHtml(seoFields.seo_title);
        if (seoFields.seo_description) description = stripHtml(seoFields.seo_description);
        if (seoFields.seo_image) image = seoFields.seo_image;
    }

    for (const b of blocks) {
        const p = b.props || {};
        if (!title && TITLE_BLOCK_TYPES.includes(b.type) && p.title) {
            title = stripHtml(p.title);
        }
        if (!title && b.type === 'text' && p.content) {
            title = stripHtml(p.content).split(/[.\n]/)[0];
        }
        if (!image) {
            if (b.type === 'hero' && p.bg_image) image = p.bg_image;
            else if (b.type === 'image' && p.image_url) image = p.image_url;
            else if (b.type === 'gallery' && Array.isArray(p.images) && p.images[0]) image = p.images[0];
        }
        if (!description) {
            if (b.type === 'hero' && p.subtitle) description = stripHtml(p.subtitle);
            else if (b.type === 'cta' && p.subtitle) description = stripHtml(p.subtitle);
            else if (b.type === 'contact_form' && p.subtitle) description = stripHtml(p.subtitle);
            else if (b.type === 'text' && p.content) description = stripHtml(p.content);
            else if (b.type === 'features' && Array.isArray(p.items)) description = p.items.map(i => i.title || i.desc).filter(Boolean).join(', ');
            else if (b.type === 'faq' && Array.isArray(p.items)) description = p.items.map(i => i.question).filter(Boolean).join(', ');
        }
        if (title && description && image) break;
    }

    const bizName = business?.name || '';
    const bizDesc = business?.description || '';

    if (!title) title = bizName || 'דף נחיתה';
    if (!description) description = bizDesc || title;
    if (!image) image = (business?.image_urls || [])[0] || business?.temporary_image_url || '';

    if (description.length > 160) description = description.slice(0, 157) + '...';
    if (title.length > 70) title = title.slice(0, 67) + '...';

    const phone = business?.phone_numbers?.[0]?.number || '';
    const addr = business?.addresses?.[0];
    const addressStr = addr ? [addr.city, addr.street, addr.number].filter(Boolean).join(' ') : (business?.locations || []).join(', ');

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: bizName || title,
        description: description,
    };
    if (image) jsonLd.image = [image];
    if (phone) jsonLd.telephone = phone;
    if (addressStr) {
        jsonLd.address = {
            '@type': 'PostalAddress',
            streetAddress: addr?.street || '',
            addressLocality: addr?.city || '',
            addressCountry: 'IL',
        };
    }
    if (business?.website_url) jsonLd.url = business.website_url;

    return { title, description, image, jsonLd };
}

/**
 * מזריק מטא-תגיות SEO ל-<head>. מחזיר פונקציית ניקוי שמסירה את מה שנוצר.
 * תגיות שנוצרו מסומנות ב-data-lp="1" כדי לנקות רק אותן.
 */
export function injectLandingPageSeo({ title, description, image, url, jsonLd, robots }) {
    const prevTitle = document.title;
    document.title = title;

    const ensureMeta = (attr, attrName, content) => {
        let tag = document.head.querySelector(`meta[${attrName}="${attr}"]`);
        if (!tag) {
            tag = document.createElement('meta');
            tag.setAttribute(attrName, attr);
            tag.dataset.lp = '1';
            document.head.appendChild(tag);
        }
        tag.setAttribute('content', content);
        return tag;
    };
    const ensureLink = (rel, href) => {
        let tag = document.head.querySelector(`link[rel="${rel}"]`);
        if (!tag) {
            tag = document.createElement('link');
            tag.rel = rel;
            tag.dataset.lp = '1';
            document.head.appendChild(tag);
        }
        tag.href = href;
        return tag;
    };

    ensureMeta('description', 'name', description);
    ensureMeta('robots', 'name', robots || 'index, follow');
    ensureLink('canonical', url);
    ensureMeta('og:title', 'property', title);
    ensureMeta('og:description', 'property', description);
    ensureMeta('og:type', 'property', 'website');
    ensureMeta('og:url', 'property', url);
    if (image) ensureMeta('og:image', 'property', image);

    let ldTag = document.getElementById('lp-jsonld');
    if (!ldTag) {
        ldTag = document.createElement('script');
        ldTag.id = 'lp-jsonld';
        ldTag.type = 'application/ld+json';
        document.head.appendChild(ldTag);
    }
    ldTag.textContent = JSON.stringify(jsonLd);

    return () => {
        document.title = prevTitle;
        document.head.querySelectorAll('[data-lp="1"]').forEach(t => {
            if (t.parentNode) t.parentNode.removeChild(t);
        });
        const ld = document.getElementById('lp-jsonld');
        if (ld && ld.parentNode) ld.parentNode.removeChild(ld);
    };
}