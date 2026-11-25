import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState, useImperativeHandle } from 'react';
import { DragDropContext } from '@hello-pangea/dnd';
import BlocksLibrary from './BlocksLibrary';
import EmailCanvas from './EmailCanvas';
import BlockSettingsPanel from './BlockSettingsPanel';
import { createBlock, serializeDesign } from '@/lib/emailBlocks';
import { renderBlocksHtml } from '@/lib/emailBlocksHtml';

const newId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const cloneBlock = (b) => { const nb = JSON.parse(JSON.stringify(b)); nb.id = newId(); return nb; };

const EmailBlockEditor = forwardRef(function EmailBlockEditor({ initialBlocks, onAutoSave }, ref) {
  const [blocks, setBlocks] = useState(initialBlocks || []);
  const [selectedId, setSelectedId] = useState(null);
  const [pane, setPane] = useState('canvas'); // phones: one pane at a time
  const firstSave = useRef(true);

  const applyPatch = useCallback((id, patch) => {
    setBlocks((prev) => prev.map((b) => {
      if (b.id !== id) return b;
      return {
        ...b,
        props: patch.props ? { ...b.props, ...patch.props } : b.props,
        style: patch.style ? { ...b.style, ...patch.style } : b.style,
      };
    }));
  }, []);

  const addBlock = useCallback((type) => {
    const nb = createBlock(type);
    if (!nb) return;
    setBlocks((prev) => [...prev, nb]);
    setSelectedId(nb.id);
    setPane('canvas');
  }, []);

  const insertBlockAt = useCallback((type, index) => {
    const nb = createBlock(type);
    if (!nb) return;
    setBlocks((prev) => {
      const next = [...prev];
      next.splice(index, 0, nb);
      return next;
    });
    setSelectedId(nb.id);
  }, []);

  const duplicateBlock = useCallback((id) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const copy = cloneBlock(prev[idx]);
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      setSelectedId(copy.id);
      return next;
    });
  }, []);

  const deleteBlock = useCallback((id) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  }, []);

  const move = useCallback((i, dir) => {
    setBlocks((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }, []);

  const handleDragEnd = useCallback((r) => {
    const { source, destination, draggableId } = r;
    if (!destination) return;
    if (source.droppableId === 'library' && destination.droppableId === 'email-canvas') {
      insertBlockAt(draggableId.replace(/^lib:/, ''), destination.index);
      return;
    }
    if (source.droppableId === 'email-canvas' && destination.droppableId === 'email-canvas' && source.index !== destination.index) {
      setBlocks((prev) => {
        const next = [...prev];
        const [m] = next.splice(source.index, 1);
        next.splice(destination.index, 0, m);
        return next;
      });
    }
  }, [insertBlockAt]);

  useImperativeHandle(ref, () => ({
    getHtml: () => renderBlocksHtml(blocks),
    getDesignJson: () => serializeDesign(blocks),
  }), [blocks]);

  useEffect(() => {
    if (firstSave.current) { firstSave.current = false; return; }
    const t = setTimeout(() => {
      onAutoSave?.(serializeDesign(blocks), renderBlocksHtml(blocks));
    }, 900);
    return () => clearTimeout(t);
  }, [blocks, onAutoSave]);

  const selectedBlock = useMemo(() => blocks.find((b) => b.id === selectedId) || null, [blocks, selectedId]);

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex h-full flex-col md:flex-row" dir="rtl">
        <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-200 bg-white p-2 md:hidden">
          {[['canvas', 'המייל'], ['blocks', 'הוספת רכיב'], ['settings', 'הגדרות']].map(([k, label]) => (
            <button key={k} type="button" aria-pressed={pane === k} onClick={() => setPane(k)}
              className={`min-h-[44px] rounded-full text-sm font-bold transition-colors ${pane === k ? 'bg-[#11457a] text-white' : 'bg-slate-100 text-[#11457a]'}`}>{label}</button>
          ))}
        </div>
        <aside className={`${pane === 'blocks' ? '' : 'max-md:hidden'} flex-shrink-0 border-l border-slate-200 bg-white overflow-hidden max-md:min-h-0 max-md:flex-1 md:w-56`}>
          <BlocksLibrary onAdd={addBlock} />
        </aside>
        <main className={`${pane === 'canvas' ? '' : 'max-md:hidden'} flex-1 min-w-0 min-h-0`}>
          <EmailCanvas
            blocks={blocks}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onChangeBlock={applyPatch}
            onDuplicate={duplicateBlock}
            onDelete={deleteBlock}
            onMoveUp={(i) => move(i, -1)}
            onMoveDown={(i) => move(i, 1)}
          />
        </main>
        <aside className={`${pane === 'settings' ? '' : 'max-md:hidden'} flex-shrink-0 border-r border-slate-200 bg-white overflow-hidden max-md:min-h-0 max-md:flex-1 md:w-64`}>
          <BlockSettingsPanel block={selectedBlock} onChange={(patch) => selectedBlock && applyPatch(selectedBlock.id, patch)} />
        </aside>
      </div>
    </DragDropContext>
  );
});

export default EmailBlockEditor;