import React, { useRef, useEffect } from 'react';

export default function EditableText({ value, isEditing, onChange, as: Tag = 'div', className = '', placeholder = '', style }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current) {
      ref.current.innerHTML = value || '';
    }
  }, [value]);

  if (!isEditing) {
    return <Tag className={className} style={style} dangerouslySetInnerHTML={{ __html: value || '' }} />;
  }

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      dir="rtl"
      className={`${className} outline-none focus:ring-2 focus:ring-teal-400/50 rounded px-1 transition-all cursor-text hover:bg-teal-50/30`}
      style={style}
      data-placeholder={placeholder}
      onBlur={(e) => onChange(e.target.innerHTML)}
    />
  );
}