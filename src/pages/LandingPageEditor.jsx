import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { ArrowRight, Undo2, Redo2, Eye, Pencil, Save, Plus, Loader2, Power, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { generateDefaultConfig, extractBusinessPalette, generateId, createBlock, BLOCK_TYPES } from '@/lib/landingBlocks';
import LandingPageRenderer from '@/components/landing/LandingPageRenderer';
import BlockEditorWrapper from '@/components/landing/BlockEditorWrapper';
import BlockSettingsPanel from '@/components/landing/BlockSettingsPanel';
import { Layout, Type, Image as ImageIcon, Images, List, MousePointerClick, Phone, Minus, Star, Smile } from 'lucide-react';

const BLOCK_ICONS = { Layout, Type, Image: ImageIcon, Images, List, MousePointerClick, Phone, Minus, Star, Smile };

export default function LandingPageEditor() {
  const { businessId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: business, isLoading } = useQuery({
    queryKey: ['landing-editor', businessId],
    queryFn: async () => { const r = await base44.entities.Business.filter({ id: businessId }); return r[0]; },
    enabled: !!businessId,
    staleTime: 0,
  });

  const [editorState, setEditorState] = useState({ history: [], index: -1 });
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [showPalette, setShowPalette] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isGeneratingColors, setIsGeneratingColors] = useState(false);
  const [selectedColumn, setSelectedColumn] = useState('right');

  // Selects a block and optionally a column. When column is omitted (e.g. from
  // BlockEditorWrapper click), keep the current column for the same block, but
  // reset to 'right' when switching to a different block.
  const prevBlockRef = useRef(null);
  const handleSelectBlock = useCallback((blockId, column) => {
    const isDifferentBlock = prevBlockRef.current !== blockId;
    setSelectedBlockId(blockId);
    if (column !== undefined) {
      setSelectedColumn(column);
    } else if (isDifferentBlock) {
      setSelectedColumn('right');
    }
    prevBlockRef.current = blockId;
  }, []);

  useEffect(() => {
    if (business && editorState.history.length === 0) {
      (async () => {
        let config;
        try { config = business.landing_page_config ? JSON.parse(business.landing_page_config) : null; } catch {}
        if (!config?.blocks) {
          setIsGeneratingColors(true);
          const palette = await extractBusinessPalette(business);
          config = generateDefaultConfig(business, palette);
          setIsGeneratingColors(false);
        }
        setEditorState({ history: [config], index: 0 });
        setIsActive(!!business.is_landing_page_active);
      })();
    }
  }, [business]);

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

  const updateBlockProps = (blockId, updates) => {
    const propsKey = selectedColumn === 'left' ? 'props_left' : 'props';
    pushHistory(prev => ({ ...prev, blocks: prev.blocks.map(b => b.id === blockId ? { ...b, [propsKey]: { ...(b[propsKey] || {}), ...updates } } : b) }));
  };
  const updateBlockStyle = (blockId, updates) => {
    const block = config.blocks.find(b => b.id === blockId);
    const isLeft = selectedColumn === 'left' && block?.style?.columns === 2;
    const styleKey = isLeft ? 'style_left' : 'style';
    pushHistory(prev => ({ ...prev, blocks: prev.blocks.map(b => b.id === blockId ? { ...b, [styleKey]: { ...(b[styleKey] || b.style || {}), ...updates } } : b) }));
  };

  const moveBlock = (from, to) => {
    const blocks = [...config.blocks];
    const [moved] = blocks.splice(from, 1);
    blocks.splice(to, 0, moved);
    pushHistory({ ...config, blocks });
  };

  const duplicateBlock = (blockId) => {
    const idx = config.blocks.findIndex(b => b.id === blockId);
    const block = config.blocks[idx];
    const newBlock = { ...block, id: generateId(), props: JSON.parse(JSON.stringify(block.props)), style: { ...block.style } };
    const blocks = [...config.blocks];
    blocks.splice(idx + 1, 0, newBlock);
    pushHistory({ ...config, blocks });
    setSelectedBlockId(newBlock.id);
  };

  const deleteBlock = (blockId) => {
    pushHistory({ ...config, blocks: config.blocks.filter(b => b.id !== blockId) });
    if (selectedBlockId === blockId) setSelectedBlockId(null);
  };

  const changeBlockType = (blockId, newType) => {
    const bt = BLOCK_TYPES.find(b => b.type === newType);
    if (!bt) return;
    const idx = config.blocks.findIndex(b => b.id === blockId);
    const block = config.blocks[idx];
    const isLeft = selectedColumn === 'left' && block.style?.columns === 2;
    let updated;
    if (isLeft) {
      updated = {
        ...block,
        type_left: newType,
        props_left: JSON.parse(JSON.stringify(bt.defaultProps)),
        style_left: { ...bt.defaultStyle },
      };
    } else {
      updated = {
        ...block,
        type: newType,
        props: JSON.parse(JSON.stringify(bt.defaultProps)),
        style: { ...bt.defaultStyle, columns: block.style?.columns, column_ratio: block.style?.column_ratio },
        style_left: block.style_left ? { ...bt.defaultStyle } : undefined,
      };
      if (!block.style_left) delete updated.style_left;
    }
    const blocks = [...config.blocks];
    blocks[idx] = updated;
    pushHistory({ ...config, blocks });
    toast.success(`המקטע הומר ל${bt.label}`);
  };

  const canToggleColumns = () => true;

  const toggleColumns = (blockId) => {
    const idx = config.blocks.findIndex(b => b.id === blockId);
    const block = config.blocks[idx];
    const currentCols = block.style.columns || 1;
    const newCols = currentCols === 1 ? 2 : 1;
    const updated = { ...block, style: { ...block.style, columns: newCols } };
    if (newCols === 2) {
      const spacerBt = BLOCK_TYPES.find(b => b.type === 'spacer');
      updated.type_left = 'spacer';
      updated.props_left = spacerBt ? JSON.parse(JSON.stringify(spacerBt.defaultProps)) : {};
      updated.style_left = { ...block.style };
    } else {
      delete updated.type_left;
      delete updated.props_left;
      delete updated.style_left;
    }
    const blocks = [...config.blocks];
    blocks[idx] = updated;
    pushHistory({ ...config, blocks });
    setSelectedColumn('right');
    toast.success(newCols === 2 ? 'המקטע חולק לשתי עמודות' : 'חזר לעמודה אחת');
  };

  const addBlock = (type) => {
    const newBlock = createBlock(type);
    if (!newBlock) return;
    pushHistory({ ...config, blocks: [...config.blocks, newBlock] });
    setSelectedBlockId(newBlock.id);
    setShowPalette(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await base44.entities.Business.update(businessId, { landing_page_config: JSON.stringify(config) });
      queryClient.invalidateQueries({ queryKey: ['business', businessId] });
      queryClient.invalidateQueries({ queryKey: ['business-clean'] });
      toast.success('דף הנחיתה נשמר בהצלחה');
    } catch (err) {
      toast.error('שגיאה בשמירה: ' + (err.message || ''));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    const newValue = !isActive;
    try {
      await base44.entities.Business.update(businessId, { is_landing_page_active: newValue });
      setIsActive(newValue);
      queryClient.invalidateQueries({ queryKey: ['business', businessId] });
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

  if (!config) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  const selectedBlock = config?.blocks.find(b => b.id === selectedBlockId);
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  return (
    <div className="min-h-screen bg-slate-100" dir="rtl" onClick={() => setSelectedBlockId(null)}>
      {/* Top Toolbar */}
      <div className="sticky top-16 md:top-20 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-4 py-2.5 gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate(`/Dashboard`)} className="text-slate-600">
              <ArrowRight className="w-4 h-4 ml-1" /> חזרה
            </Button>
            <span className="font-bold text-slate-900 text-sm md:text-base">{business.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={undo} disabled={!canUndo} className="text-slate-600 disabled:opacity-30">
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={redo} disabled={!canRedo} className="text-slate-600 disabled:opacity-30">
              <Redo2 className="w-4 h-4" />
            </Button>
            <div className="w-px h-6 bg-slate-200 mx-1" />
            <Button variant={previewMode ? "outline" : "ghost"} size="sm" onClick={() => setPreviewMode(!previewMode)} className={previewMode ? "text-teal-600 border-teal-300" : "text-slate-600"}>
              {previewMode ? <><Pencil className="w-4 h-4 ml-1" /> עריכה</> : <><Eye className="w-4 h-4 ml-1" /> תצוגה</>}
            </Button>
            <div className="w-px h-6 bg-slate-200 mx-1" />
            <Button size="sm" onClick={handleToggleActive} variant={isActive ? "default" : "outline"} className={isActive ? "bg-teal-600 hover:bg-teal-700 text-white" : "text-teal-600 border-teal-300"}>
              <Power className="w-4 h-4 ml-1" /> {isActive ? 'פעיל' : 'מכובה'}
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
                                onSelect={() => handleSelectBlock(block.id)}
                                onDuplicate={() => duplicateBlock(block.id)}
                                onDelete={() => deleteBlock(block.id)}
                                onMoveUp={() => moveBlock(index, index - 1)}
                                onMoveDown={() => moveBlock(index, index + 1)}
                                onSplit={() => toggleColumns(block.id)}
                                canSplit={canToggleColumns(block)}
                                dragHandleProps={dragProvided.dragHandleProps}
                              >
                                <LandingPageRenderer
                                  config={{ blocks: [block] }}
                                  business={business}
                                  isEditing={true}
                                  onUpdateBlock={updateBlockProps}
                                  selectedBlockId={selectedBlockId}
                                  selectedColumn={selectedColumn}
                                  onSelectBlock={handleSelectBlock}
                                />
                              </BlockEditorWrapper>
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
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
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
          block={{
            ...selectedBlock,
            type: selectedColumn === 'left' ? (selectedBlock.type_left || 'spacer') : selectedBlock.type,
            props: selectedColumn === 'left' ? (selectedBlock.props_left || {}) : selectedBlock.props,
            style: selectedColumn === 'left' ? (selectedBlock.style_left || selectedBlock.style) : selectedBlock.style,
          }}
          onUpdateStyle={(updates) => updateBlockStyle(selectedBlock.id, updates)}
          onUpdateProps={(updates) => updateBlockProps(selectedBlock.id, updates)}
          onChangeType={(newType) => changeBlockType(selectedBlock.id, newType)}
          onClose={() => setSelectedBlockId(null)}
          onSave={handleSave}
          isSaving={isSaving}
          selectedColumn={selectedColumn}
          onSelectColumn={setSelectedColumn}
        />
      )}
    </div>
  );
}