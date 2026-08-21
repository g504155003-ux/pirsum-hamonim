import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import grapesjs from 'grapesjs';
import 'grapesjs/dist/css/grapes.min.css';
import presetNewsletter from 'grapesjs-preset-newsletter';
import { base44 } from '@/api/base44Client';
import { HE_I18N, HE_BUTTON_LABELS, HE_PANEL_TITLES, translateStyleManager, translateStates, attachDomTranslator } from './grapesHe';

// RTL / עברית overrides לממשק העורך
const RTL_CSS = `
.gjs-editor-cont { direction: rtl; }
.gjs-pn-panels { direction: rtl; }
.gjs-pn-options { direction: rtl; }
.gjs-pn-views { direction: rtl; }
.gjs-blocks-c { direction: rtl; }
.gjs-blocks-c .gjs-block { text-align: right; }
.gjs-block-label { direction: rtl; }
.gjs-sm-sector .gjs-sm-properties { direction: rtl; }
.gjs-sm-label { text-align: right; }
.gjs-layer-name { direction: rtl; text-align: right; }
.gjs-cv-canvas { direction: rtl; }
.gjs-trt-traits { direction: rtl; }
.gjs-am-assets { direction: rtl; }
.gjs-pn-btn { direction: rtl; }
.gjs-toolbar { direction: rtl; }
.gjs-mdl-dialog { direction: rtl; text-align: right; }
.gjs-pn-pn > .gjs-pn-buttons { direction: rtl; }
.gjs-am-file-uploader { direction: rtl; }
.gjs-cv-canvas .gjs-frame { direction: rtl; }
`;

// תבנית "טורקיז נקי" — מרכיבה מחדש את ממשק GrapesJS למראה לבן/סלייט/טורקיז תואם אתר.
// מוגבלת למחלקות gjs- בלבד (קיימות אך ורק בתוך העורך הזה).
const CLEAN_THEME_CSS = `
.gjs-editor-cont, .gjs-editor-cont * { font-family: 'Assistant', 'Heebo', sans-serif !important; }
.gjs-editor-cont { color: #0f172a; background: #f8fafc; }

/* פאנלים */
.gjs-pn-panels { background: #ffffff !important; border-color: #e2e8f0 !important; }
.gjs-pn-panel { background: #ffffff !important; border-color: #e2e8f0 !important; color: #334155 !important; }
.gjs-pn-options { background: #ffffff !important; border-bottom: 1px solid #e2e8f0 !important; }
.gjs-pn-views { background: #ffffff !important; border-color: #e2e8f0 !important; }
.gjs-pn-devices { background: #ffffff !important; }

/* כפתורי פאנל */
.gjs-pn-btn { color: #475569 !important; background: transparent; border-radius: 8px; transition: all .15s ease; }
.gjs-pn-btn:hover { background: #f0fdfa !important; color: #0d9488 !important; }
.gjs-pn-btn.gjs-pn-active { background: #f0fdfa !important; color: #0d9488 !important; border-bottom: 2px solid #0d9488; }

/* בלוקים */
.gjs-blocks-c { background: #ffffff !important; padding: 10px; }
.gjs-block { background: #ffffff !important; border: 1px solid #e2e8f0 !important; border-radius: 10px !important; box-shadow: none !important; color: #334155 !important; transition: all .15s ease; }
.gjs-block:hover { border-color: #0d9488 !important; background: #f0fdfa !important; color: #0d9488 !important; transform: translateY(-1px); }
.gjs-block-label { color: #475569 !important; font-weight: 600; }
.gjs-blocks-c .gjs-block-category { color: #64748b; font-weight: 700; }

/* שכבות */
.gjs-layers { background: #ffffff !important; }
.gjs-layer { border-color: #f1f5f9 !important; }
.gjs-layer-name { color: #334155 !important; }
.gjs-layer-active { background: #f0fdfa !important; }
.gjs-layer-active .gjs-layer-name { color: #0d9488 !important; font-weight: 700; }

/* Style Manager */
.gjs-sm-sector { border-color: #e2e8f0 !important; }
.gjs-sm-sector-title { background: #ffffff !important; color: #0f172a !important; font-weight: 700; }
.gjs-sm-sector.gjs-sm-open .gjs-sm-sector-title { color: #0d9488 !important; }
.gjs-sm-properties { background: #ffffff !important; }
.gjs-sm-property { border-color: #f1f5f9 !important; }
.gjs-sm-label { color: #475569 !important; }
.gjs-sm-field { border-color: #e2e8f0 !important; border-radius: 8px !important; background: #ffffff; }
.gjs-sm-input { color: #0f172a !important; background: #ffffff !important; }
.gjs-sm-input:focus { border-color: #0d9488 !important; }
.gjs-sm-btn { color: #0d9488 !important; }
.gjs-sm-clear { color: #94a3b8 !important; }
.gjs-sm-header { background: #ffffff !important; border-color: #e2e8f0 !important; }
.gjs-sm-header label { color: #334155 !important; }

/* Traits */
.gjs-trt-traits { background: #ffffff !important; }
.gjs-trt-trait { border-color: #f1f5f9 !important; }
.gjs-trt-label { color: #475569 !important; }
.gjs-trt-input { border-color: #e2e8f0 !important; border-radius: 8px !important; color: #0f172a !important; background: #ffffff; }
.gjs-trt-input:focus { border-color: #0d9488 !important; }

/* קנבס */
.gjs-cv-canvas { background: #f8fafc !important; }
.gjs-cv-canvas .gjs-frame { background: #ffffff !important; box-shadow: 0 1px 3px rgba(15,23,42,.08); border-radius: 6px; }

/* סרגל כלים מעל רכיב נבחר */
.gjs-toolbar { background: #ffffff !important; border: 1px solid #e2e8f0 !important; border-radius: 10px !important; box-shadow: 0 4px 12px rgba(15,23,42,.12) !important; color: #334155 !important; }
.gjs-toolbar-item { color: #475569 !important; }
.gjs-toolbar-item:hover { background: #f0fdfa !important; color: #0d9488 !important; }

/* מודלים / דיאלוגים */
.gjs-mdl-dialog { background: #ffffff !important; border: 1px solid #e2e8f0 !important; border-radius: 14px !important; box-shadow: 0 20px 50px rgba(15,23,42,.18) !important; }
.gjs-mdl-header { background: #ffffff !important; border-bottom: 1px solid #e2e8f0 !important; }
.gjs-mdl-title { color: #0f172a !important; font-weight: 700; }
.gjs-mdl-content { color: #334155 !important; }
.gjs-mdl-btn { color: #475569 !important; border-radius: 8px; }
.gjs-mdl-btn:hover { background: #f0fdfa !important; color: #0d9488 !important; }

/* שדות / בוררים */
.gjs-select, .gjs-input, .gjs-fields input, .gjs-fields select { background: #ffffff !important; border-color: #e2e8f0 !important; border-radius: 8px !important; color: #0f172a !important; }
.gjs-fields input:focus, .gjs-fields select:focus { border-color: #0d9488 !important; }

/* Asset Manager */
.gjs-am-assets { background: #ffffff !important; }
.gjs-am-file-uploader { border-color: #e2e8f0 !important; border-radius: 10px !important; background: #f8fafc !important; color: #475569 !important; }

/* הדגשים כלליים */
.gjs-four-color, .gjs-pn-active, .gjs-pn-active svg { color: #0d9488 !important; }
.gjs-clm-tag { background: #f0fdfa !important; color: #0d9488 !important; border-color: #ccfbf1 !important; border-radius: 6px; }
`;

const EMAIL_FONT_FAMILY = `Arial,'Assistant','Heebo','Rubik',sans-serif`;

const GrapesEditorWrapper = forwardRef(function GrapesEditorWrapper(
  { initialHtml, designJson, onReady, onAutoSave, onSubjectExtracted },
  ref
) {
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const autoSaveTimer = useRef(null);
  const [loading, setLoading] = useState(true);

  useImperativeHandle(ref, () => ({
    getDesignJson: () => {
      if (!editorRef.current) return null;
      try { return JSON.stringify(editorRef.current.getProjectData()); } catch { return null; }
    },
    getHtml: () => {
      const ed = editorRef.current;
      if (!ed) return '';
      try {
        const inlined = ed.runCommand('gjs-get-inlined-html');
        if (typeof inlined === 'string' && inlined.trim()) return inlined;
        const html = ed.getHtml();
        const css = ed.getCss();
        return css ? `<style>${css}</style>${html}` : html;
      } catch {
        return ed.getHtml() || '';
      }
    },
    loadDesign: (jsonStr) => {
      const ed = editorRef.current;
      if (!ed || !jsonStr) return;
      try { ed.loadProjectData(typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr); }
      catch (e) { console.error('loadDesign failed', e); }
    },
    setComponents: (html) => {
      if (editorRef.current && html) editorRef.current.setComponents(html);
    },
    getEditor: () => editorRef.current,
    switchDevice: (device) => {
      if (editorRef.current) editorRef.current.setDevice(device);
    },
  }));

  useEffect(() => {
    if (!containerRef.current) return;
    let ed;
    try {
      ed = grapesjs.init({
        container: containerRef.current,
        height: '100%',
        width: '100%',
        fromElement: false,
        storageManager: false,
        noticeOnUnload: false,
        avoidInlineStyle: false,
        i18n: { locale: 'he', messages: HE_I18N, detectLocale: false },
        plugins: [
          (editor) => presetNewsletter(editor, {
            inlineCss: true,
            updateStyleManager: true,
            showStylesOnChange: true,
            showBlocksOnLoad: true,
            useCustomTheme: true,
          }),
        ],
        deviceManager: {
          devices: [
            { name: 'מחשב', width: '', widthMedia: '' },
            { name: 'נייד', width: '375px', widthMedia: '375px' },
          ],
        },
        assetManager: { custom: true, upload: false, assets: [] },
      });
      editorRef.current = ed;
    } catch (e) {
      console.error('grapesjs init error', e);
      setLoading(false);
      return;
    }

    // הזרקת CSS ל-RTL
    try {
      const style = document.createElement('style');
      style.id = 'gjs-rtl-overrides';
      style.innerHTML = `${RTL_CSS}\n${CLEAN_THEME_CSS}`;
      document.head.appendChild(style);
    } catch {}

    // ממשק עברי — תוויות כפתורים בפאנלים
    try {
      const panels = ed.Panels.getPanels ? ed.Panels.getPanels() : ed.Panels.panels;
      panels.forEach((panel) => {
        const title = HE_PANEL_TITLES[panel.id] || panel.id;
        try { panel.set('label', title); } catch {}
      });
      // כפתורי הפאנל העליון — הוספת tooltip בעברית תוך שמירת האייקון
      const allPanels = ed.Panels.panels.models || [];
      allPanels.forEach((p) => {
        const btns = p.get('buttons');
        if (btns && btns.models) {
          btns.models.forEach((b) => {
            const id = b.get('id');
            const label = HE_BUTTON_LABELS[id];
            if (label) {
              const attrs = b.get('attributes') || {};
              b.set('attributes', { ...attrs, title: label });
            }
          });
        }
      });
    } catch (e) {
      console.warn('panel labels apply failed', e);
    }

    // הוספת בלוקים מותאמים (70/30, רווח, תמונה עם קישור, כפתור עם קישור)
    try {
      const bm = ed.BlockManager;
      const cellStyle = "padding:0; margin:0; vertical-align:top;";
      const tableStyle = "width:100%; margin:0 auto 10px auto; border-collapse:collapse;";
      bm.add('sect73', {
        label: '70/30',
        category: { id: 'רכיבי מייל', label: 'רכיבי מייל' },
        attributes: { class: 'gjs-fonts gjs-f-b2' },
        content: `<table style="${tableStyle}"><tr><td style="${cellStyle} width:70%"><div style="padding:10px">תוכן 70%</div></td><td style="${cellStyle} width:30%"><div style="padding:10px">תוכן 30%</div></td></tr></table>`,
      });
      bm.add('spacer', {
        label: 'רווח',
        category: { id: 'רכיבי מייל', label: 'רכיבי מייל' },
        attributes: { class: 'gjs-fonts gjs-f-minus' },
        content: '<div style="height:30px;line-height:30px;font-size:1px;">&nbsp;</div>',
      });
      bm.add('link-image', {
        label: 'תמונה עם קישור',
        category: { id: 'רכיבי מייל', label: 'רכיבי מייל' },
        attributes: { class: 'gjs-fonts gjs-f-image' },
        content: '<a href="#" style="text-decoration:none;"><img src="https://placehold.co/600x200?text=תמונה" alt="תמונה" style="max-width:100%;height:auto;border-radius:8px;"/></a>',
      });
      bm.add('link-button', {
        label: 'כפתור עם קישור',
        category: { id: 'רכיבי מייל', label: 'רכיבי מייל' },
        attributes: { class: 'gjs-fonts gjs-f-btn' },
        content: '<table style="margin:0 auto;border-collapse:collapse;"><tr><td style="background-color:#0d9488;border-radius:8px;padding:14px 32px;text-align:center;"><a href="#" style="color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;font-family:'+EMAIL_FONT_FAMILY+';">לחץ כאן</a></td></tr></table>',
      });
    } catch (e) {
      console.warn('custom blocks add failed', e);
    }

    // תוכן ברירת מחדל: RTL על הקנבס
    try {
      ed.Canvas.setCanvasStyle ? ed.Canvas.setCanvasStyle({ direction: 'rtl' }) : null;
    } catch {}

    // טעינת תוכן התחלתי
    if (designJson) {
      try { ed.loadProjectData(JSON.parse(designJson)); }
      catch (e) { console.warn('loadProjectData failed, falling back to html', e); if (initialHtml) ed.setComponents(initialHtml); }
    } else if (initialHtml) {
      ed.setComponents(initialHtml);
    }

    // עדכן i18n אחרי טעינה
    try { ed.I18n.setLocale('he'); } catch {}
    // תרגום זמן-ריצה של ה-Style Manager (סקטורים, מאפיינים, אפשרויות) לעברית
    ed.onReady(() => {
      try { translateStyleManager(ed); translateStates(ed); } catch (e) { console.warn('sm translate', e); }
      // תרגום נוסף לאחר טעינת כל הסקטורים (ה-preset מאפס סקטורים ב-onReady)
      setTimeout(() => { try { translateStyleManager(ed); translateStates(ed); } catch {} }, 0);
    });
    // תרגום DOM מתמשך ליתר מחרוזות הממשק (שכבות, סרגל כלים, מודלים, בורר מצבים)
    const detachDomTranslator = attachDomTranslator();

    // Asset Manager מותאם — העלאה דרך Base44 UploadFile
    try {
      ed.on('asset:custom', (props) => {
        renderCustomAssets(ed, props);
      });
    } catch (e) {
      console.warn('asset custom bind failed', e);
    }

    // שמירה אוטומטית ב-debounce
    const scheduleAutoSave = () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = setTimeout(() => {
        if (onAutoSave && editorRef.current) {
          try {
            const design = JSON.stringify(editorRef.current.getProjectData());
            const html = (() => {
              try { const i = editorRef.current.runCommand('gjs-get-inlined-html'); return typeof i === 'string' ? i : editorRef.current.getHtml(); }
              catch { return editorRef.current.getHtml() || ''; }
            })();
            onAutoSave(design, html);
          } catch (e) { console.warn('autosave error', e); }
        }
      }, 1800);
    };
    ed.on('change', scheduleAutoSave);
    ed.on('component:add', scheduleAutoSave);
    ed.on('component:remove', scheduleAutoSave);

    setLoading(false);
    if (onReady) onReady(ed);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      try { detachDomTranslator(); } catch {}
      try { ed.destroy(); } catch {}
      editorRef.current = null;
    };
  }, []); // eslint-disable-line

  return (
    <div className="relative w-full h-full">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
          <span className="mr-3 text-slate-600">טוען את עורך המיילים...</span>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full gjs-editor-host" />
    </div>
  );
});

// רינדור ממשק Asset Manager מותאם (העלאה דרך Base44 + רשימת נכסים)
function renderCustomAssets(editor, props) {
  const { container, select } = props;
  if (!container) return;
  container.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.style.cssText = 'direction:rtl;padding:16px;';

  const uploadBtn = document.createElement('button');
  uploadBtn.textContent = 'העלאת תמונה חדשה';
  uploadBtn.style.cssText = 'background:#0d9488;color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:700;cursor:pointer;width:100%;margin-bottom:14px;';
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';

  uploadBtn.onclick = () => fileInput.click();
  fileInput.onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      uploadBtn.textContent = 'מעלה...';
      uploadBtn.disabled = true;
      const res = await base44.integrations.Core.UploadFile({ file });
      const url = res?.file_url || res?.data?.file_url;
      if (url) {
        editor.AssetManager.add({ src: url, name: file.name, type: 'image' });
      }
    } catch (err) {
      console.error('upload failed', err);
      alert('העלאת התמונה נכשלה. נסה שוב.');
    } finally {
      uploadBtn.textContent = 'העלאת תמונה חדשה';
      uploadBtn.disabled = false;
      renderAssetsList();
    }
  };

  wrap.appendChild(uploadBtn);
  wrap.appendChild(fileInput);

  const list = document.createElement('div');
  list.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;';
  function renderAssetsList() {
    list.innerHTML = '';
    const assets = editor.AssetManager.getAll().models || [];
    if (assets.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'אין תמונות. העלה תמונה חדשה.';
      empty.style.cssText = 'color:#94a3b8;width:100%;text-align:center;padding:20px;';
      list.appendChild(empty);
      return;
    }
    assets.forEach((asset) => {
      const src = asset.get('src');
      const img = document.createElement('img');
      img.src = src;
      img.style.cssText = 'width:90px;height:70px;object-fit:cover;border-radius:6px;cursor:pointer;border:2px solid transparent;';
      img.onclick = () => select(asset, false);
      img.ondblclick = () => select(asset, true);
      list.appendChild(img);
    });
  }
  renderAssetsList();
  wrap.appendChild(list);
  container.appendChild(wrap);
}

export default GrapesEditorWrapper;