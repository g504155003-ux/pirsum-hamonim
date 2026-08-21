import React from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import BlockRenderer from './BlockRenderer';
import { Mail } from 'lucide-react';

export default function EmailCanvas({ blocks, selectedId, onSelect, onChangeBlock, onReorder, onDuplicate, onDelete, onMoveUp, onMoveDown }) {
  return (
    <div className="h-full overflow-y-auto bg-slate-100" dir="rtl">
      <div className="max-w-[600px] mx-auto py-6 px-3">
        <DragDropContext onDragEnd={(r) => { if (r.destination && r.destination.index !== r.source.index) onReorder(r.source.index, r.destination.index); }}>
          <Droppable droppableId="email-canvas">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[200px]">
                {blocks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center px-6">
                    <div className="w-14 h-14 rounded-full bg-teal-50 flex items-center justify-center mb-3">
                      <Mail className="w-7 h-7 text-teal-500" />
                    </div>
                    <p className="text-slate-600 font-semibold">המייל ריק</p>
                    <p className="text-slate-400 text-sm mt-1">בחר רכיבים מהספרייה מימין כדי להתחיל לעצב</p>
                  </div>
                ) : (
                  blocks.map((b, i) => (
                    <Draggable key={b.id} draggableId={b.id} index={i}>
                      {(p) => (
                        <div ref={p.innerRef} {...p.draggableProps}>
                          <BlockRenderer
                            block={b}
                            index={i}
                            total={blocks.length}
                            selected={selectedId === b.id}
                            onSelect={() => onSelect(b.id)}
                            onChange={(patch) => onChangeBlock(b.id, patch)}
                            onDuplicate={() => onDuplicate(b.id)}
                            onDelete={() => onDelete(b.id)}
                            onMoveUp={() => onMoveUp(i)}
                            onMoveDown={() => onMoveDown(i)}
                            dragHandleProps={p.dragHandleProps}
                          />
                        </div>
                      )}
                    </Draggable>
                  ))
                )}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
    </div>
  );
}