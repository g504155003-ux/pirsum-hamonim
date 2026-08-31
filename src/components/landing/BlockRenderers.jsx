import React, { useState, useEffect, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { base44 } from '@/api/base44Client';
import { PADDING_MAP, HEIGHT_MAP, ALIGN_MAP, STYLE_PRESETS } from '@/lib/landingBlocks';
import EditableText from './EditableText';
import EditableImage from './EditableImage';
import AnimatedBlockWrapper from './AnimatedBlockWrapper';
import { Plus, Trash2, Phone, MessageCircle, MapPin, Clock, Star, ChevronLeft, ChevronRight, ChevronDown, Link2, Share2, Check } from 'lucide-react';
import IconPickerModal, { ICON_MAP } from './IconPickerModal';
import AddRecommendationBlockView from './AddRecommendationBlockView';
import CompactOpeningHours from './CompactOpeningHours';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { getAdminNotificationEmails } from '@/lib/adminRecipients';

const trackLandingEvent = (businessId, eventType) => {
  if (!businessId) return;
  base44.entities.BusinessAnalyticsEvent.create({
    business_id: businessId,
    event_type: eventType,
    source: 'landing_page',
    timestamp: new Date().toISOString(),
  }).catch(() => {});
};

const getPresetClasses = (style) => {
  if (!style.stylePreset || style.stylePreset === 'default') return '';
  const preset = STYLE_PRESETS.find(p => p.id === style.stylePreset);
  return preset?.classes || '';
};

const getContainerClass = (style) => {
  return `${PADDING_MAP[style.padding] || PADDING_MAP.medium} ${HEIGHT_MAP[style.height] || ''} ${ALIGN_MAP[style.align] || ''} ${getPresetClasses(style)}`;
};

const ff = (s) => s.font_family || "'Assistant', sans-serif";
const fs = (s, mult = 1) => {
  const base = parseFloat(s.font_size) || 16;
  return `${Math.round(base * mult)}px`;
};

function HeroBlockView({ block, business, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  return (
    <div className={`relative ${HEIGHT_MAP[s.height] || 'min-h-[400px] flex items-center'} ${ALIGN_MAP[s.align] || 'text-center'}`} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      {p.bg_image && (
        <div className="absolute inset-0 overflow-hidden">
          <EditableImage src={p.bg_image} isEditing={isEditing} onChange={(url) => onUpdate({ bg_image: url })} className="w-full h-full" alt="רקע" />
          <div className="absolute inset-0 bg-black/50" />
        </div>
      )}
      <div className={`relative z-10 max-w-4xl mx-auto ${PADDING_MAP[s.padding] || PADDING_MAP.large}`}>
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h1" className="font-black mb-4" style={{ fontSize: fs(s, 2.5) }} placeholder="כותרת" />
        <EditableText value={p.subtitle} isEditing={isEditing} onChange={(v) => onUpdate({ subtitle: v })} as="p" className="mb-8 opacity-90" style={{ fontSize: fs(s, 1.15) }} placeholder="תת כותרת" />
        {p.button_text && (
          <div className="relative inline-block group/btn">
            <a
              href={isEditing ? undefined : (p.button_link || undefined)}
              target={isEditing || !p.button_link || p.button_link.startsWith('tel:') ? undefined : '_blank'}
              rel={p.button_link && !p.button_link.startsWith('tel:') ? 'noopener noreferrer' : undefined}
              className="inline-block px-8 py-4 rounded-xl font-bold hover:opacity-90 transition-opacity cursor-pointer"
              style={{ backgroundColor: s.button_color, color: s.text_color, fontSize: fs(s, 1.1) }}
              onClick={(e) => isEditing && e.preventDefault()}
            >
              <EditableText value={p.button_text} isEditing={isEditing} onChange={(v) => onUpdate({ button_text: v })} as="span" placeholder="טקסט כפתור" />
            </a>
            {isEditing && (
              <button
                onClick={(e) => { e.stopPropagation(); onUpdate({ button_text: '' }); }}
                className="absolute -top-2 -left-2 bg-red-500 hover:bg-red-600 text-white p-1 rounded-full opacity-0 group-hover/btn:opacity-100 transition-opacity z-20"
                title="מחק כפתור"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TextBlockView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-4xl mx-auto prose prose-lg" style={{ color: s.text_color, fontSize: fs(s, 1), fontWeight: s.font_weight || '400' }}>
        <EditableText value={p.content} isEditing={isEditing} onChange={(v) => onUpdate({ content: v })} as="div" className="leading-relaxed" placeholder="כתבו טקסט כאן..." />
      </div>
    </div>
  );
}

function ImageBlockView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, fontFamily: ff(s) }}>
      <div className="max-w-5xl mx-auto">
        <EditableImage src={p.image_url} isEditing={isEditing} onChange={(url) => onUpdate({ image_url: url })} className={p.rounded ? 'rounded-2xl' : ''} alt="תמונה" />
      </div>
    </div>
  );
}

function GalleryBlockView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;

  if (p.layout === 'slider') {
    return <GallerySliderView block={block} isEditing={isEditing} onUpdate={onUpdate} />;
  }

  const colFlex = p.columns === 2
    ? 'flex-[0_0_calc(50%_-_0.375rem)] md:flex-[0_0_calc(50%_-_0.5rem)]'
    : p.columns === 4
      ? 'flex-[0_0_calc(50%_-_0.375rem)] md:flex-[0_0_calc(25%_-_0.75rem)]'
      : 'flex-[0_0_calc(50%_-_0.375rem)] md:flex-[0_0_calc(33.333%_-_0.667rem)]';
  const addImage = (url) => onUpdate({ images: [...(p.images || []), url] });
  const removeImage = (idx) => onUpdate({ images: p.images.filter((_, i) => i !== idx) });

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, fontFamily: ff(s) }}>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-center gap-3 md:gap-4">
          {(p.images || []).map((img, idx) => (
            <div key={idx} className={`${colFlex} rounded-xl overflow-hidden relative group bg-slate-50`}>
              <EditableImage src={img} isEditing={isEditing} onChange={(url) => onUpdate({ images: p.images.map((im, i) => i === idx ? url : im) })} className={p.rounded ? 'rounded-2xl' : ''} alt={`תמונה ${idx + 1}`} showRemove={isEditing} onRemove={() => removeImage(idx)} />
            </div>
          ))}
          {isEditing && (
            <label className={`${colFlex} min-h-[120px] rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors`}>
              <Plus className="w-8 h-8 text-slate-400" />
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const { file_url } = await base44.integrations.Core.UploadFile({ file: f }); addImage(file_url); } }} />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

function GallerySliderView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const images = p.images || [];
  const slidesToShow = p.slides_to_show || 1;
  const slideFlex = `0 0 ${100 / slidesToShow}%`;
  const gap = slidesToShow > 1 ? '1rem' : '0';

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: p.loop !== false && images.length > slidesToShow,
    align: 'start',
    direction: 'rtl',
    containScroll: 'trimSnaps',
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [snapCount, setSnapCount] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    setSnapCount(emblaApi.scrollSnapList().length);
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);

    let interval;
    if (p.autoplay && !isEditing && images.length > 1) {
      interval = setInterval(() => {
        emblaApi.scrollNext();
      }, p.slider_interval || 4000);
    }

    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
      if (interval) clearInterval(interval);
    };
  }, [emblaApi, p.autoplay, p.slider_interval, isEditing, images.length, onSelect]);

  const addImage = (url) => onUpdate({ images: [...images, url] });
  const removeImage = (idx) => onUpdate({ images: images.filter((_, i) => i !== idx) });

  const showArrows = p.show_arrows !== false;
  const showDots = p.show_dots !== false;
  const canNavigate = images.length > 1;

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, fontFamily: ff(s) }}>
      <div className="max-w-5xl mx-auto">
        {images.length > 0 ? (
          <div className="relative">
            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex" style={{ marginLeft: slidesToShow > 1 ? `-${gap}` : '0' }}>
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="flex-shrink-0 relative"
                    style={{ flex: slideFlex, paddingLeft: slidesToShow > 1 ? gap : '0' }}
                  >
                    <div className="rounded-xl overflow-hidden relative aspect-[4/3] bg-slate-50">
                      <img src={img} alt={`תמונה ${idx + 1}`} className="w-full h-full object-cover" />
                      {isEditing && (
                        <button
                          onClick={(e) => { e.stopPropagation(); removeImage(idx); }}
                          className="absolute top-2 left-2 bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full z-10 shadow-lg"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {showArrows && canNavigate && (
              <>
                <button
                  onClick={() => emblaApi?.scrollPrev()}
                  className="absolute top-1/2 right-2 -translate-y-1/2 bg-white/80 hover:bg-white text-slate-800 p-2 rounded-full shadow-lg z-10 transition-all hover:scale-110"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
                <button
                  onClick={() => emblaApi?.scrollNext()}
                  className="absolute top-1/2 left-2 -translate-y-1/2 bg-white/80 hover:bg-white text-slate-800 p-2 rounded-full shadow-lg z-10 transition-all hover:scale-110"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              </>
            )}

            {showDots && snapCount > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {Array.from({ length: snapCount }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => emblaApi?.scrollTo(i)}
                    className={`h-2.5 rounded-full transition-all ${i === selectedIndex ? 'bg-teal-600 w-6' : 'bg-slate-300 hover:bg-slate-400 w-2.5'}`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12 text-slate-400">
            <Plus className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">הוסיפו תמונות לגלריה</p>
          </div>
        )}

        {isEditing && (
          <div className="mt-4 flex justify-center">
            <label className="min-h-[80px] w-full max-w-xs rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors">
              <Plus className="w-6 h-6 text-slate-400 ml-2" />
              <span className="text-sm text-slate-500">הוסף תמונה</span>
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const { file_url } = await base44.integrations.Core.UploadFile({ file: f }); addImage(file_url); } }} />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

function FeaturesBlockView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const [pickerIdx, setPickerIdx] = useState(null);
  const updateItem = (idx, updates) => onUpdate({ items: p.items.map((it, i) => i === idx ? { ...it, ...updates } : it) });
  const addItem = () => onUpdate({ items: [...(p.items || []), { icon: '✓', title: 'יתרון חדש', desc: 'תיאור' }] });
  const removeItem = (idx) => onUpdate({ items: p.items.filter((_, i) => i !== idx) });

  const iconPx = Math.round((parseFloat(s.font_size) || 16) * 2);

  const renderIcon = (item) => {
    if (item.icon_mode === 'icon' && item.icon) {
      const Cmp = ICON_MAP[item.icon] || Star;
      return <Cmp style={{ width: iconPx, height: iconPx, color: s.icon_color || s.text_color }} strokeWidth={2} />;
    }
    if (item.icon_mode === 'stock_image' && item.icon_image) {
      return <img src={item.icon_image} alt="" className="rounded-xl mx-auto" style={{ height: iconPx * 2, width: 'auto', maxWidth: '100%', objectFit: 'contain' }} />;
    }
    return <span style={{ fontSize: fs(s, 2), lineHeight: 1, display: 'inline-block' }}>{item.icon || '⭐'}</span>;
  };

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-5xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-8" style={{ fontSize: fs(s, 2) }} placeholder="כותרת" />
        <div className={`grid grid-cols-1 gap-6 ${p.columns === 1 ? 'max-w-md mx-auto' : p.columns === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
          {(p.items || []).map((item, idx) => (
            <div key={idx} className="text-center relative group">
              {isEditing && (
                <button onClick={() => removeItem(idx)} className="absolute -top-2 -left-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
              <div className="mb-3 flex items-center justify-center">
                {isEditing ? (
                  <button onClick={() => setPickerIdx(idx)} className="hover:opacity-70 transition-opacity cursor-pointer relative" title="בחר אייקון / אמוג'י / תמונה">
                    {renderIcon(item)}
                    <span className="absolute -bottom-1 -left-1 bg-teal-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Plus className="w-3 h-3" />
                    </span>
                  </button>
                ) : renderIcon(item)}
              </div>
              <EditableText value={item.title} isEditing={isEditing} onChange={(v) => updateItem(idx, { title: v })} as="h3" className="font-bold mb-2" style={{ fontSize: fs(s, 1.3) }} placeholder="כותרת" />
              <EditableText value={item.desc} isEditing={isEditing} onChange={(v) => updateItem(idx, { desc: v })} as="p" className="opacity-80" placeholder="תיאור" />
            </div>
          ))}
          {isEditing && (
            <button onClick={addItem} className="border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center min-h-[120px] hover:bg-slate-50 transition-colors">
              <Plus className="w-8 h-8 text-slate-400" />
            </button>
          )}
        </div>
      </div>
      {pickerIdx !== null && p.items?.[pickerIdx] && (
        <IconPickerModal
          currentMode={p.items[pickerIdx].icon_mode || 'emoji'}
          currentValue={p.items[pickerIdx].icon_mode === 'stock_image' ? p.items[pickerIdx].icon_image : p.items[pickerIdx].icon}
          onSelect={({ mode, icon_name, emoji, image_url }) => {
            const updates = { icon_mode: mode };
            if (mode === 'icon') { updates.icon = icon_name || 'Star'; updates.icon_image = ''; }
            else if (mode === 'emoji') { updates.icon = emoji || '⭐'; updates.icon_image = ''; }
            else if (mode === 'stock_image') { updates.icon_image = image_url || ''; }
            updateItem(pickerIdx, updates);
            setPickerIdx(null);
          }}
          onClose={() => setPickerIdx(null)}
        />
      )}
    </div>
  );
}

function CtaBlockView({ block, business, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-3xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-4" style={{ fontSize: fs(s, 2) }} placeholder="כותרת" />
        <EditableText value={p.subtitle} isEditing={isEditing} onChange={(v) => onUpdate({ subtitle: v })} as="p" className="mb-8 opacity-90" style={{ fontSize: fs(s, 1.15) }} placeholder="תת כותרת" />
        {p.button_text && (
          <div className="relative inline-block group/btn">
            <a
              href={isEditing ? undefined : (p.button_link || undefined)}
              target={isEditing || !p.button_link || p.button_link.startsWith('tel:') ? undefined : '_blank'}
              rel={p.button_link && !p.button_link.startsWith('tel:') ? 'noopener noreferrer' : undefined}
              className="inline-block px-8 py-4 rounded-xl font-bold hover:opacity-90 transition-opacity cursor-pointer"
              style={{ backgroundColor: s.button_color, color: s.button_text_color || s.text_color, fontSize: fs(s, 1.1) }}
              onClick={(e) => {
                if (isEditing) { e.preventDefault(); return; }
                if (!p.button_link) return;
                if (p.button_link.startsWith('tel:')) trackLandingEvent(business?.id, 'phone_call');
                else if (p.button_link.includes('wa.me')) trackLandingEvent(business?.id, 'whatsapp_click');
                else if (/^https?:\/\//.test(p.button_link)) trackLandingEvent(business?.id, 'website_click');
              }}
            >
              <EditableText value={p.button_text} isEditing={isEditing} onChange={(v) => onUpdate({ button_text: v })} as="span" placeholder="טקסט כפתור" />
            </a>
            {isEditing && (
              <button
                onClick={(e) => { e.stopPropagation(); onUpdate({ button_text: '' }); }}
                className="absolute -top-2 -left-2 bg-red-500 hover:bg-red-600 text-white p-1 rounded-full opacity-0 group-hover/btn:opacity-100 transition-opacity z-20"
                title="מחק כפתור"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ContactBlockView({ block, business, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const phones = business?.phone_numbers || [];
  const addr = business?.addresses?.[0];
  const addrStr = addr ? [addr.address, addr.city, addr.street, addr.number].filter(Boolean).join(', ') : (business?.locations || []).join(', ');
  const hours = business?.opening_hours;

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-3xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-8" style={{ fontSize: fs(s, 2) }} placeholder="כותרת" />
        <div className="flex flex-col md:flex-row gap-6 justify-center flex-wrap">
          {p.show_phone && phones.map((ph, idx) => (
            <a key={idx} href={isEditing ? undefined : `tel:${ph.number.replace(/\s/g, '')}`} onClick={() => { if (!isEditing) trackLandingEvent(business?.id, 'phone_call'); }} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <Phone className="w-5 h-5" /> <span>{ph.number}</span>
            </a>
          ))}
          {p.show_whatsapp && phones.filter(p => p.has_whatsapp).map((ph, idx) => (
            <a key={`wa-${idx}`} href={isEditing ? undefined : `https://wa.me/972${ph.number.replace(/\D/g, '').replace(/^972/, '')}`} target="_blank" onClick={() => { if (!isEditing) trackLandingEvent(business?.id, 'whatsapp_click'); }} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <MessageCircle className="w-5 h-5" /> <span>WhatsApp</span>
            </a>
          ))}
          {p.show_address && addrStr && (
            <div className="flex items-center gap-2"><MapPin className="w-5 h-5" /> <span>{addrStr}</span></div>
          )}
          {p.show_hours && hours && <CompactOpeningHours hours={hours} />}
        </div>
      </div>
    </div>
  );
}

function ContactFormBlockView({ block, business, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', message: '' });
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isEditing) return;
    setStatus('submitting');
    try {
      const fullMessage = formData.message + (formData.phone ? `\n\nטלפון: ${formData.phone}` : '');
      await base44.entities.ContactMessage.create({
        business_id: business?.id || '',
        business_name: business?.name || '',
        business_owner_email: business?.owner_email || '',
        sender_name: formData.name,
        sender_email: formData.email,
        message: fullMessage,
        sent_date: new Date().toISOString(),
        status: 'pending',
      });

      // רישום אירוע שליחת הודעה מדף הנחיתה למדדי העסק
      trackLandingEvent(business?.id, 'contact_form_submit');

      // שליחת התראה למנהל (בדומה לטופס בדף העסק הרגיל)
      try {
        const adminEmails = await getAdminNotificationEmails();
        const adminHtml = `
          <div dir="rtl" style="font-family: Arial, sans-serif;">
            <h2>התקבלה הודעה חדשה מתוך דף נחיתה</h2>
            <p><strong>מאת:</strong> ${formData.name} (${formData.email})</p>
            <p><strong>אל עסק:</strong> ${business?.name || ''}</p>
            <p><strong>תוכן ההודעה:</strong></p>
            <p style="background-color: #f3f4f6; padding: 10px; border-radius: 5px;">${fullMessage}</p>
            <p>
              <a href="${window.location.origin}/Admin" style="background-color: #0d9488; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                לחץ כאן לניהול הודעות
              </a>
            </p>
          </div>
        `;
        for (const adminEmail of adminEmails) {
          try {
            await sendEmailViaResend({
              to: adminEmail,
              subject: `הודעה חדשה לעסק "${business?.name || ''}" ממתינה לאישור`,
              html: adminHtml,
              from_name: 'מערכת התראות'
            });
          } catch (err) {
            console.error(`Failed to send admin notification to ${adminEmail}`, err);
          }
        }
      } catch (err) {
        console.error('Failed to load admin notification recipients', err);
      }

      setStatus('success');
      setFormData({ name: '', phone: '', email: '', message: '' });
    } catch (err) {
      console.error('Failed to save contact message from landing page', err);
      setStatus('error');
    }
  };

  const inputClass = "w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 outline-none focus:border-teal-500 transition-colors";

  if (status === 'success') {
    return (
      <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-5xl mb-4">✓</div>
          <p className="font-bold text-lg">{p.success_message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-2xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-2" style={{ fontSize: fs(s, 2) }} placeholder="כותרת" />
        <EditableText value={p.subtitle} isEditing={isEditing} onChange={(v) => onUpdate({ subtitle: v })} as="p" className="opacity-80 mb-6" style={{ fontSize: fs(s, 1.1) }} placeholder="תת כותרת" />
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" required placeholder={p.name_label} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className={inputClass} style={{ fontSize: fs(s, 1) }} disabled={isEditing} />
            {p.show_phone && (
              <input type="tel" placeholder={p.phone_label} value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className={inputClass} style={{ fontSize: fs(s, 1) }} disabled={isEditing} />
            )}
          </div>
          <input type="email" required placeholder={p.email_label} value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className={inputClass} style={{ fontSize: fs(s, 1) }} disabled={isEditing} />
          <textarea required placeholder={p.message_label} value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} rows={4} className={inputClass} style={{ fontSize: fs(s, 1) }} disabled={isEditing} />
          {status === 'error' && <p className="text-red-500 text-sm">שגיאה בשליחת הטופס. נסו שנית מאוחר יותר.</p>}
          <button type="submit" disabled={isEditing || status === 'submitting'} className="px-8 py-4 rounded-xl font-bold hover:opacity-90 transition-opacity cursor-pointer w-full md:w-auto disabled:opacity-50" style={{ backgroundColor: s.button_color, color: s.button_text_color || s.text_color, fontSize: fs(s, 1.1) }}>
            {status === 'submitting' ? 'שולח...' : p.button_text}
          </button>
        </form>
      </div>
    </div>
  );
}

function RecommendationsBlockView({ block, business, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(!isEditing);

  useEffect(() => {
    if (isEditing || !business?.id) return;
    let active = true;
    setLoading(true);
    base44.entities.Recommendation.filter({ business_id: business.id, admin_approved: true })
      .then((data) => { if (active) { setRecs(data || []); setLoading(false); } })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [business?.id, isEditing]);

  const displayRecs = isEditing
    ? [
        { display_name: 'משה כהן', rating: 5, comment: 'שירות מעולה ומקצועיות ללא פשרות. ממליץ בחום!' },
        { display_name: 'יעקב לוי', rating: 4, comment: 'מרוצה מאוד מהשירות, המחיר הוגן והיחס אישי.' },
        { display_name: 'דוד פרידמן', rating: 5, comment: 'ממליץ בחום, עבודה איכותית ומהירה.' },
      ]
    : recs;

  const maxDisplay = p.max_display || 6;
  const shownRecs = displayRecs.slice(0, maxDisplay);

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-5xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-8" style={{ fontSize: fs(s, 2) }} placeholder="כותרת" />
        {loading && !isEditing ? (
          <div className="text-center py-8 opacity-60"><p>טוען המלצות...</p></div>
        ) : shownRecs.length === 0 ? (
          <div className="text-center py-8 opacity-60">
            <Star className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p>אין עדיין המלצות. המלצות שיתקבלו מגולשים יופיעו כאן.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {shownRecs.map((rec, idx) => (
              <div key={idx} className="bg-white/80 rounded-2xl p-5 shadow-sm border border-slate-200/60">
                {p.show_rating && rec.rating && (
                  <div className="flex gap-0.5 mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className={`w-4 h-4 ${star <= rec.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                    ))}
                  </div>
                )}
                <p className="leading-relaxed mb-3 opacity-90" style={{ color: s.text_color }}>{rec.comment}</p>
                {p.show_name && rec.display_name && (
                  <p className="font-bold" style={{ color: s.text_color }}>— {rec.display_name}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function IconBlockView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const size = parseInt(s.icon_size) || 48;

  let content = null;
  if (p.mode === 'stock_image' && p.image_url) {
    content = (
      <img
        src={p.image_url}
        alt={p.image_desc || 'תמונה'}
        className="rounded-2xl shadow-sm"
        style={{ width: 'auto', height: size * 4, maxWidth: '100%', objectFit: 'contain' }}
      />
    );
  } else if (p.mode === 'emoji' && p.emoji) {
    content = <span style={{ fontSize: `${size}px`, lineHeight: 1, display: 'inline-block' }}>{p.emoji}</span>;
  } else {
    const Cmp = ICON_MAP[p.icon_name] || Star;
    content = <Cmp style={{ width: size, height: size, color: s.icon_color || '#0d9488' }} strokeWidth={2} />;
  }

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, fontFamily: ff(s) }}>
      <div className="max-w-3xl mx-auto flex items-center justify-center">
        {content}
      </div>
    </div>
  );
}

function CountdownBlockView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!p.end_date) { setTimeLeft(null); return; }
    const calc = () => {
      const diff = new Date(p.end_date).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft(null); return; }
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    };
    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, [p.end_date]);

  const units = timeLeft
    ? [
        { label: 'שניות', value: timeLeft.seconds },
        { label: 'דקות', value: timeLeft.minutes },
        { label: 'שעות', value: timeLeft.hours },
        { label: 'ימים', value: timeLeft.days },
      ]
    : null;

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-3xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-6" style={{ fontSize: fs(s, 1.5) }} placeholder="כותרת" />
        {isEditing && !p.end_date && (
          <p className="text-sm opacity-60 mb-4">בחרו תאריך ושעת סיום בהגדרות מימין ←</p>
        )}
        {units ? (
          <div className="flex justify-center gap-3 md:gap-6">
            {units.map((u, i) => (
              <div key={i} className="flex flex-col items-center">
                <div
                  className="text-3xl md:text-5xl font-black rounded-2xl px-4 py-2 md:px-6 md:py-4 min-w-[70px] md:min-w-[100px] text-center tabular-nums"
                  style={{ backgroundColor: s.accent_color || '#fbbf24', color: s.bg_color || '#0f172a' }}
                >
                  {String(u.value).padStart(2, '0')}
                </div>
                <span className="text-xs md:text-sm font-medium mt-2 opacity-80">{u.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-2xl md:text-3xl font-bold py-8" style={{ color: s.accent_color || '#fbbf24' }}>
            {p.expired_message || 'פג תוקף המבצע!'}
          </div>
        )}
      </div>
    </div>
  );
}

function FaqBlockView({ block, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const [openIdx, setOpenIdx] = useState(null);
  const isAlwaysOpen = p.expand_mode === 'always_open';

  const items = p.items || [];
  const updateItem = (idx, updates) => onUpdate({ items: items.map((it, i) => i === idx ? { ...it, ...updates } : it) });
  const addItem = () => onUpdate({ items: [...items, { question: 'שאלה חדשה', answer: 'תשובה' }] });
  const removeItem = (idx) => onUpdate({ items: items.filter((_, i) => i !== idx) });
  const toggle = (idx) => {
    if (isEditing) return;
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-3xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-8" style={{ fontSize: fs(s, 2) }} placeholder="כותרת" />
        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = isAlwaysOpen || openIdx === idx || (isEditing && openIdx === idx);
            return (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden relative group" style={{ color: s.text_color }}>
                {isEditing && (
                  <button onClick={(e) => { e.stopPropagation(); removeItem(idx); }} className="absolute -top-3 -left-3 bg-red-500 text-white p-1.5 rounded-full shadow-lg hover:bg-red-600 transition-colors z-30" title="מחק שאלה">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <div
                  className="flex items-start justify-between gap-3 px-5 py-4 cursor-pointer"
                  onClick={() => !isAlwaysOpen && toggle(idx)}
                >
                  <EditableText value={item.question} isEditing={isEditing} onChange={(v) => updateItem(idx, { question: v })} as="h3" className="font-bold flex-1" style={{ fontSize: fs(s, 1.15), color: s.text_color }} placeholder="שאלה" />
                  {!isAlwaysOpen && !isEditing && (
                    <div className="flex-shrink-0 mt-0.5 transition-transform duration-300" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <ChevronDown className="w-5 h-5 opacity-60" style={{ color: s.text_color }} />
                    </div>
                  )}
                  {!isAlwaysOpen && isEditing && (
                    <div className="flex-shrink-0 mt-0.5 text-2xl font-light opacity-50" style={{ color: s.text_color }}>+</div>
                  )}
                </div>
                {(isAlwaysOpen || isOpen || isEditing) && (
                  <div className="px-5 pb-4 -mt-1">
                    <EditableText value={item.answer} isEditing={isEditing} onChange={(v) => updateItem(idx, { answer: v })} as="p" className="opacity-80 leading-relaxed" style={{ fontSize: fs(s, 1), color: s.text_color }} placeholder="תשובה" />
                  </div>
                )}
              </div>
            );
          })}
          {isEditing && (
            <button onClick={addItem} className="w-full border-2 border-dashed border-slate-300 rounded-2xl flex items-center justify-center py-4 hover:bg-slate-50 transition-colors text-slate-500">
              <Plus className="w-5 h-5 ml-2" />
              <span className="text-sm font-medium">הוסף שאלה</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ShareBlockView({ block, business, isEditing, onUpdate }) {
  const { props: p, style: s } = block;
  const [copied, setCopied] = useState(false);

  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = p.share_text || 'מזמין אותך לצפות בדף שלי';
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${pageUrl}`)}`;

  const handleCopy = async (e) => {
    e.preventDefault();
    if (isEditing) return;
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleNative = async (e) => {
    e.preventDefault();
    if (isEditing) return;
    if (navigator.share) {
      try { await navigator.share({ title: business?.name || document.title, text: shareText, url: pageUrl }); } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(pageUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {}
    }
  };

  const btnClass = "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-opacity hover:opacity-90 disabled:opacity-50";

  return (
    <div className={getContainerClass(s)} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-3xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-6" style={{ fontSize: fs(s, 1.6) }} placeholder="כותרת" />
        <div className="flex flex-wrap gap-3 justify-center">
          {p.show_whatsapp && (
            <a
              href={isEditing ? undefined : waUrl}
              target={isEditing ? undefined : '_blank'}
              rel="noopener noreferrer"
              onClick={(e) => isEditing && e.preventDefault()}
              className={btnClass}
              style={{ backgroundColor: '#25D366', color: '#ffffff', fontSize: fs(s, 1.1) }}
            >
              <MessageCircle className="w-5 h-5" />
              {p.whatsapp_text || 'שלח בוואטסאפ'}
            </a>
          )}
          {p.show_copy_link && (
            <button onClick={handleCopy} disabled={isEditing} className={btnClass} style={{ backgroundColor: s.button_color, color: s.button_text_color || s.text_color, fontSize: fs(s, 1.1) }}>
              {copied ? <Check className="w-5 h-5" /> : <Link2 className="w-5 h-5" />}
              {copied ? 'הקישור הועתק!' : (p.copy_text || 'העתק קישור')}
            </button>
          )}
          {p.show_native_share && (
            <button onClick={handleNative} disabled={isEditing} className={btnClass} style={{ backgroundColor: s.text_color, color: s.bg_color, fontSize: fs(s, 1.1) }}>
              <Share2 className="w-5 h-5" />
              {p.share_btn_text || 'אפשרויות נוספות'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SpacerBlockView({ block }) {
  const { style: s } = block;
  return <div className={HEIGHT_MAP[s.height] || 'min-h-[100px]'} style={{ backgroundColor: s.bg_color, fontFamily: ff(s) }} />;
}

const BLOCK_VIEWS = {
  hero: HeroBlockView,
  text: TextBlockView,
  image: ImageBlockView,
  gallery: GalleryBlockView,
  features: FeaturesBlockView,
  cta: CtaBlockView,
  contact: ContactBlockView,
  contact_form: ContactFormBlockView,
  recommendations: RecommendationsBlockView,
  add_recommendation: (props) => <AddRecommendationBlockView {...props} containerClass={getContainerClass(props.block.style)} ff={ff} fs={fs} />,
  icon: IconBlockView,
  countdown: CountdownBlockView,
  faq: FaqBlockView,
  share: ShareBlockView,
  spacer: SpacerBlockView,
};

export default function BlockRenderer({ block, business, isEditing, onUpdate }) {
  const View = BLOCK_VIEWS[block.type];
  if (!View) return null;
  return (
    <AnimatedBlockWrapper animation={block.style?.animation} isEditing={isEditing}>
      <View block={block} business={business} isEditing={isEditing} onUpdate={onUpdate} />
    </AnimatedBlockWrapper>
  );
}