import React from 'react';
import { Droppable, Draggable } from '@hello-pangea/dnd';
import { BLOCK_TYPES } from '@/lib/emailBlocks';

export default function BlocksLibrary({ onAdd }) {
  return (
    <div className="h-full flex flex-col" dir="rtl">
      <div className="px-3 py-3 border-b border-slate-200">
        <h3 className="text-sm font-bold text-slate-800">רכיבים</h3>
        <p className="text-xs text-slate-400 mt-0.5">לחץ או גרור למייל</p>
      </div>
      <Droppable droppableId="library" isDropDisabled>
        {(provided) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className="flex-1 overflow-y-auto p-3 space-y-2">
            {BLOCK_TYPES.map((b, i) => {
              const Icon = b.icon;
              return (
                <Draggable key={b.type} draggableId={`lib:${b.type}`} index={i}>
                  {(p) => (
                    <div ref={p.innerRef} {...p.draggableProps} {...p.dragHandleProps}>
                      <button
                        onClick={() => onAdd(b.type)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50 hover:shadow-sm transition-all text-right group"
                      >
                        <span className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center group-hover:bg-teal-100 flex-shrink-0">
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="text-sm font-semibold text-slate-700">{b.label}</span>
                      </button>
                    </div>
                  )}
                </Draggable>
              );
            })}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}