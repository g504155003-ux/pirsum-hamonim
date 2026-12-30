import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { ArrowRight, Undo2, Redo2, Eye, Pencil, Save, Plus, Loader2, Power, X, Play, Info, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createBlock, BLOCK_TYPES, hasAutoVideoSlot, getAutoVideoIndex } from '@/lib/landingBlocks';
import AutoVideoSlot from '@/components/landing/AutoVideoSlot';
import { createLandingPageSlug } from '@/lib/landingPageSlug';
import LandingPageRenderer from '@/components/landing/LandingPageRenderer';
import BlockEditorWrapper from '@/components/landing/BlockEditorWrapper';
import BlockSettingsPanel from '@/components/landing/BlockSettingsPanel';
import LandingPagePreview from '@/components/landing/LandingPagePreview';
import LandingPageSeoPanel from '@/components/landing/LandingPageSeoPanel';
import { Layout, Type, Image as ImageIcon, Images, List, MousePointerClick, Phone, Minus, Star, Smile, Mail, Timer, HelpCircle, MessageSquarePlus, Share2, Video } from 'lucide-react';

const BLOCK_ICONS = { Layout, Type, Image: ImageIcon, Images, List, MousePointerClick, Phone, Minus, Star, Smile, Mail, Timer, HelpCircle, MessageSquarePlus, Share2, Video };

const EMPTY_CONFIG = { blocks: [] };

export default function LandingPageEditor() {
  const { businessId, landingPageId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['landing-editor', businessId, landingPageId],
    queryFn: async () => {
      const [businesses, landingPages] = await Promise.all([
        base44.entities.Business.filter({ id: businessId }),
        base44.entities.LandingPage.filter({ id: landingPageId }),
      ]);
      return { business: businesses[0], landingPage: landingPages[0] };
    },
    enabled: !!businessId && !!landingPageId,
    staleTime: 0,
  });

  const business = data?.business;
  const landingPage = data?.landingPage;

  const [editorState, setEditorState] = useState({ history: [], index: -1 });
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [showPalette, setShowPalette] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [showSeoPanel, setShowSeoPanel] = useState(false);
  const [pageName, setPageName] = useState('');

  useEffect(() => {
    if (landingPage && editorState.history.length === 0) {
      let config;
      try { config = landingPage.config ? JSON.parse(landingPage.config) : null; } catch {}
      if (!config?.blocks) config = EMPTY_CONFIG;
      setEditorState({ history: [config], index: 0 });
      setPageName(landingPage.name || 'דף נחיתה');
    }
  }, [landingPage]);

  const history = editorState.history;
  const historyIndex = editorState.index;
  const config = history[historyIndex];

  const pushHistory = useCallback((newConfigOrFn) => {
    setEditorState(prev => {
      const current = prev.history[prev.index];
      const newConfig = typeof newConfigOrFn === 'function' ? newConfigOrFn(current) : newConfigOrFn;
      const h = prev.history.slice(0, prev.index + 1);
      h.push(newConfig);
      return { history: h, index: h.length - 1 };
    });
  }, []);

  const undo = () => setEditorState(prev => prev.index > 0 ? { ...prev, index: prev.index - 1 } : prev);
  const redo = () => setEditorState(prev => prev.index < prev.history.length - 1 ? { ...prev, index: prev.index + 1 } : prev);

  const updateBlockProps = (blockId, updates) => pushHistory(prev => ({ ...prev, blocks: prev.blocks.map(b => b.id === blockId ? { ...b, props: { ...b.props, ...updates } } : b) }));
  const updateBlockStyle = (blockId, updates) => pushHistory(prev => ({ ...prev, blocks: prev.blocks.map(b => b.id === blockId ? { ...b, style: { ...b.style, ...updates } } : b) }));

  const moveBlock = (from, to) => {
    const blocks = [...config.blocks];
    const [moved] = blocks.splice(from, 1);
    blocks.splice(to, 0, moved);
    pushHistory({ ...config, blocks });
  };

  const duplicateBlock = (blockId) => {
    const idx = config.blocks.findIndex(b => b.id === blockId);
    const block = config.blocks[idx];
    const newBlock = { ...block, id: `block-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, props: JSON.parse(JSON.stringify(block.props)), style: { ...block.style } };
    const blocks = [...config.blocks];
    blocks.splice(idx + 1, 0, newBlock);
    pushHistory({ ...config, blocks });
    setSelectedBlockId(newBlock.id);
  };

  const deleteBlock = (blockId) => {
    pushHistory({ ...config, blocks: config.blocks.filter(b => b.id !== blockId) });
    if (selectedBlockId === blockId) setSelectedBlockId(null);
  };

  const addBlock = (type) => {
    const newBlock = createBlock(type);
    if (!newBlock) return;
    pushHistory({ ...config, blocks: [...config.blocks, newBlock] });
    setSelectedBlockId(newBlock.id);
    setShowPalette(false);
  };

  const toggleAutoVideo = (show) => pushHistory(prev => ({ ...prev, hide_video: !show }));

  const convertAutoVideo = () => {
    const newBlock = createBlock('video');
    const blocks = [...config.blocks];
    blocks.splice(getAutoVideoIndex(blocks), 0, newBlock);
    pushHistory({ ...config, blocks });
    setSelectedBlockId(newBlock.id);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await base44.entities.LandingPage.update(landingPageId, {
        config: JSON.stringify(config),
        name: pageName,
        slug: createLandingPageSlug(pageName, landingPageId),
      });
      queryClient.invalidateQueries({ queryKey: ['landing-pages', businessId] });
      queryClient.invalidateQueries({ queryKey: ['active-landing-page', businessId] });
      queryClient.invalidateQueries({ queryKey: ['business-clean'] });
      toast.success('דף הנחיתה נשמר בהצלחה');
    } catch (err) {
      toast.error('שגיאה בשמירה: ' + (err.message || ''));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    const newValue = !landingPage.is_active;
    try {
      if (newValue) {
        await base44.entities.LandingPage.updateMany({ business_id: businessId }, { $set: { is_active: false } });
        await base44.entities.LandingPage.update(landingPageId, { is_active: true });
      } else {
        await base44.entities.LandingPage.update(landingPageId, { is_active: false });
      }
      queryClient.invalidateQueries({ queryKey: ['landing-pages', businessId] });
      queryClient.invalidateQueries({ queryKey: ['active-landing-page', businessId] });
      queryClient.invalidateQueries({ queryKey: ['landing-editor', businessId, landingPageId] });
      queryClient.invalidateQueries({ queryKey: ['business-clean'] });
      toast.success(newValue ? 'דף הנחיתה הופעל ומוצג לגולשים' : 'דף הנחיתה כובה');
    } catch (err) {
      toast.error('שגיאה בהפעלה');
    }
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  if (!business) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-slate-500">העסק לא נמצא</p></div>;
  }

  if (!landingPage) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-slate-500">דף הנחיתה לא נמצא</p></div>;
  }

  if (!config) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  const selectedBlock = config?.blocks.find(b => b.id === selectedBlockId);
  const autoVideoAfter = hasAutoVideoSlot(config, business) ? getAutoVideoIndex(config.blocks) - 1 : -1;
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  return (
    <div className="min-h-screen bg-slate-100" dir="rtl" onClick={() => setSelectedBlockId(null)}>
      {/* Active Page Info Banner */}
      {landingPage.is_active && (
        <div className="bg-teal-50 border-b border-teal-200 px-4 py-2 text-center">
          <p className="text-sm text-teal-800">
            <Power className="w-3.5 h-3.5 inline ml-1" />
            דף זה מוצג כעת כדף העסק הרשמי באתר. כל גולש שנכנס לדף העסק יראה את התוכן הזה.
          </p>
        </div>
      )}
      {!landingPage.is_active && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center">
          <p className="text-sm text-amber-800">
            <Info className="w-3.5 h-3.5 inline ml-1" />
            דף זה אינו מוצג לגולשים. לחצו על כפתור "מכובה" למעלה כדי להפוך אותו לדף העסק המוצג באתר — הפעלה תכבה אוטומטית דף נחיתה אחר אם נבחר להיות מוצג כדף העסק.
          </p>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="sticky top-[112px] lg:top-[131px] z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-4 py-2.5 gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Button variant="ghost" size="sm" onClick={() => navigate(`/Dashboard`)} className="text-slate-600 flex-shrink-0">
              <ArrowRight className="w-4 h-4 ml-1" /> חזרה
            </Button>
            <div className="flex items-center gap-1.5 flex-1 min-w-0 max-w-[260px]" onClick={(e) => e.stopPropagation()}>
              <Pencil className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <input
                value={pageName}
                onChange={(e) => setPageName(e.target.value)}
                placeholder="שם דף הנחיתה"
                title="שם דף הנחיתה — נשמר בלחיצה על שמירה"
                className="font-bold text-slate-900 text-sm md:text-base bg-white border border-slate-200 hover:border-teal-300 focus:border-teal-500 outline-none rounded-lg px-2 py-1 flex-1 min-w-0"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1 max-sm:w-full max-sm:justify-between">
            <Button variant="ghost" size="sm" onClick={undo} disabled={!canUndo} className="text-slate-600 disabled:opacity-30">
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={redo} disabled={!canRedo} className="text-slate-600 disabled:opacity-30">
              <Redo2 className="w-4 h-4" />
            </Button>
            <div className="w-px h-6 bg-slate-200 mx-1 max-sm:hidden" />
            <Button variant={previewMode ? "outline" : "ghost"} size="sm" onClick={() => setPreviewMode(!previewMode)} className={previewMode ? "text-teal-600 border-teal-300" : "text-slate-600"}>
              {previewMode ? <><Pencil className="w-4 h-4 ml-1" /> עריכה</> : <><Eye className="w-4 h-4 ml-1" /> תצוגה</>}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowFullPreview(true)} className="text-teal-600 border-teal-300 hover:bg-teal-50" title="תצוגה מקדימה מלאה כפי שיראה הדף לגולשים">
              <Play className="w-4 h-4 ml-1" /> תצוגה מקדימה
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowSeoPanel(true)} className="text-teal-600 border-teal-300 hover:bg-teal-50" title="הגדרות SEO וחשיפה בגוגל">
              <Globe className="w-4 h-4 ml-1" /> SEO
            </Button>
            <div className="w-px h-6 bg-slate-200 mx-1 max-sm:hidden" />
            <Button size="sm" onClick={handleToggleActive} variant={landingPage.is_active ? "default" : "outline"} className={landingPage.is_active ? "bg-teal-600 hover:bg-teal-700 text-white" : "text-teal-600 border-teal-300"}>
              <Power className="w-4 h-4 ml-1" /> {landingPage.is_active ? 'פעיל' : 'מכובה'}
            </Button>
            <Button size="sm" onClick={handleSave} disabled={isSaving} className="bg-slate-900 hover:bg-slate-800 text-white">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 ml-1" />} שמירה
            </Button>
          </div>
        </div>
      </div>

      {/* Editor Canvas */}
      <div className={selectedBlock && !previewMode ? 'ml-0 md:ml-80' : ''}>
        <div className="max-w-5xl mx-auto bg-white shadow-lg min-h-[calc(100vh-3.5rem)]">
          {config && (
            <DragDropContext onDragEnd={(result) => { if (result.destination && result.source.index !== result.destination.index) moveBlock(result.source.index, result.destination.index); }}>
              <Droppable droppableId="blocks" isDropDisabled={previewMode}>
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps} onClick={(e) => e.stopPropagation()}>
                    {config.blocks.map((block, index) => (
                      <Draggable key={block.id} draggableId={block.id} index={index} isDragDisabled={previewMode}>
                        {(dragProvided) => (
                          <div ref={dragProvided.innerRef} {...dragProvided.draggableProps} onClick={(e) => e.stopPropagation()}>
                            {previewMode ? (
                              <LandingPageRenderer config={{ blocks: [block] }} business={business} />
                            ) : (
                              <BlockEditorWrapper
                                block={block}
                                index={index}
                                total={config.blocks.length}
                                isSelected={selectedBlockId === block.id}
                                onSelect={() => setSelectedBlockId(block.id)}
                                onDuplicate={() => duplicateBlock(block.id)}
                                onDelete={() => deleteBlock(block.id)}
                                onMoveUp={() => moveBlock(index, index - 1)}
                                onMoveDown={() => moveBlock(index, index + 1)}
                                dragHandleProps={dragProvided.dragHandleProps}
                              >
                                <LandingPageRenderer
                                  config={{ blocks: [block] }}
                                  business={business}
                                  isEditing={true}
                                  onUpdateBlock={updateBlockProps}
                                />
                              </BlockEditorWrapper>
                            )}
                            {index === autoVideoAfter && (
                              <AutoVideoSlot
                                business={business}
                                hidden={!!config.hide_video}
                                previewMode={previewMode}
                                onToggle={toggleAutoVideo}
                                onConvert={convertAutoVideo}
                              />
                            )}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          )}

          {/* Add Block Button */}
          {!previewMode && (
            <div className="p-6 flex justify-center">
              <Button onClick={(e) => { e.stopPropagation(); setShowPalette(true); }} variant="outline" className="border-2 border-dashed border-slate-300 hover:border-teal-400 hover:bg-teal-50 text-slate-600 hover:text-teal-600 py-6 px-8">
                <Plus className="w-5 h-5 ml-2" /> הוסף בלוק
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Block Palette */}
      {showPalette && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setShowPalette(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85dvh] overflow-y-auto p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">הוסף בלוק</h3>
              <button onClick={() => setShowPalette(false)} className="p-1 hover:bg-slate-100 rounded"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {BLOCK_TYPES.map((bt) => {
                const Icon = BLOCK_ICONS[bt.icon] || Layout;
                return (
                  <button key={bt.type} onClick={() => addBlock(bt.type)} className="flex flex-col items-center gap-2 p-4 border-2 border-slate-200 hover:border-teal-400 hover:bg-teal-50 rounded-xl transition-all text-center">
                    <Icon className="w-6 h-6 text-slate-600" />
                    <span className="text-xs font-medium text-slate-700">{bt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Settings Panel */}
      {!previewMode && selectedBlock && (
        <BlockSettingsPanel
          block={selectedBlock}
          onUpdateStyle={(updates) => updateBlockStyle(selectedBlock.id, updates)}
          onUpdateProps={(updates) => updateBlockProps(selectedBlock.id, updates)}
          onClose={() => setSelectedBlockId(null)}
          onSave={handleSave}
          isSaving={isSaving}
        />
      )}

      {/* Full Page Preview Modal */}
      {showFullPreview && config && (
        <LandingPagePreview
          config={config}
          business={business}
          onClose={() => setShowFullPreview(false)}
        />
      )}

      {/* SEO & Google Exposure Panel */}
      {landingPage && (
        <LandingPageSeoPanel
          open={showSeoPanel}
          onOpenChange={setShowSeoPanel}
          landingPage={landingPage}
          landingPageId={landingPageId}
          business={business}
          config={config}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ['landing-editor', businessId, landingPageId] })}
        />
      )}
    </div>
  );
}