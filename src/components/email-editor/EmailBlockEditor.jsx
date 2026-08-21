import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState, useImperativeHandle } from 'react';
import BlocksLibrary from './BlocksLibrary';
import EmailCanvas from './EmailCanvas';
import BlockSettingsPanel from './BlockSettingsPanel';
import { createBlock, serializeDesign } from '@/lib/emailBlocks';
import { renderBlocksHtml } from '@/lib/emailBlocksHtml';

const cloneBlock = (b) => {
  const nb = JSON.parse(JSON.stringify(b));
  nb.id = `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return nb;
};

const EmailBlockEditor = forwardRef(function EmailBlockEditor({ initialBlocks, onAutoSave }, ref) {
  const [blocks, setBlocks] = useState(initialBlocks || []);
  const [selectedId, setSelectedId] = useState(null);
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

  const reorder = useCallback((from, to) => {
    setBlocks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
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

  useImperativeHandle(ref, () => ({
    getHtml: () => renderBlocksHtml(blocks),
    getDesignJson: () => serializeDesign(blocks),
  }), [blocks]);

  // שמירה אוטומטית (debounce) — לא בעדכון הראשון שמציין טעינה
  useEffect(() => {
    if (firstSave.current) { firstSave.current = false; return; }
    const t = setTimeout(() => {
      onAutoSave?.(serializeDesign(blocks), renderBlocksHtml(blocks));
    }, 900);
    return () => clearTimeout(t);
  }, [blocks, onAutoSave]);

  const selectedBlock = useMemo(() => blocks.find((b) => b.id === selectedId) || null, [blocks, selectedId]);

  return (
    <div className="flex h-full" dir="rtl">
      <aside className="w-56 flex-shrink-0 border-l border-slate-200 bg-white overflow-hidden">
        <BlocksLibrary onAdd={addBlock} />
      </aside>
      <main className="flex-1 min-w-0 min-h-0">
        <EmailCanvas
          blocks={blocks}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onChangeBlock={applyPatch}
          onReorder={reorder}
          onDuplicate={duplicateBlock}
          onDelete={deleteBlock}
          onMoveUp={(i) => move(i, -1)}
          onMoveDown={(i) => move(i, 1)}
        />
      </main>
      <aside className="w-64 flex-shrink-0 border-r border-slate-200 bg-white overflow-hidden">
        <BlockSettingsPanel block={selectedBlock} onChange={(patch) => selectedBlock && applyPatch(selectedBlock.id, patch)} />
      </aside>
    </div>
  );
});

export default EmailBlockEditor;