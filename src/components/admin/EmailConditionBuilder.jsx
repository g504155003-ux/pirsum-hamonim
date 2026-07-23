import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const FIELDS = [
  { key: 'is_active', label: 'פעיל', type: 'boolean' },
  { key: 'is_draft', label: 'טיוטה', type: 'boolean' },
  { key: 'email_verified', label: 'מייל מאומת', type: 'boolean' },
  { key: 'has_pending_changes', label: 'שינויים ממתינים', type: 'boolean' },
  { key: 'has_standalone_landing_page', label: 'דף נחיתה עצמאי (לא כדף עסק)', type: 'boolean' },
  { key: 'is_landing_page_active', label: 'דף נחיתה מוצג כדף העסק', type: 'boolean' },
  { key: 'payment_plan', label: 'מסלול', type: 'enum', options: ['community', 'premium'] },
  { key: 'payment_status', label: 'סטטוס תשלום', type: 'enum', options: ['pending', 'paid', 'failed'] },
  { key: 'banner_type', label: 'סוג באנר', type: 'enum', options: ['none', 'primary', 'secondary'] },
  { key: 'name', label: 'שם העסק', type: 'text' },
  { key: 'description', label: 'תיאור', type: 'text' },
  { key: 'detailed_description', label: 'תיאור מפורט', type: 'text' },
  { key: 'website_url', label: 'אתר', type: 'text' },
  { key: 'owner_email', label: 'מייל בעל העסק', type: 'text' },
  { key: 'main_category', label: 'קטגוריה ראשית', type: 'text' },
  { key: 'view_count', label: 'צפיות', type: 'number' },
  { key: 'total_recipients_sent', label: 'נמענים שנשלחו', type: 'number' },
  { key: 'locations', label: 'מיקומים', type: 'array' },
  { key: 'categories', label: 'קטגוריות', type: 'array' },
  { key: 'image_urls', label: 'תמונות העסק', type: 'array' },
];

export const OPERATORS_BY_TYPE = {
  text: [
    { value: 'equals', label: 'שווה ל' },
    { value: 'not_equals', label: 'שונה מ' },
    { value: 'contains', label: 'מכיל' },
    { value: 'is_empty', label: 'ריק' },
    { value: 'is_not_empty', label: 'לא ריק' },
  ],
  boolean: [{ value: 'equals', label: 'שווה ל' }],
  enum: [
    { value: 'equals', label: 'שווה ל' },
    { value: 'not_equals', label: 'שונה מ' },
  ],
  number: [
    { value: 'equals', label: 'שווה ל' },
    { value: 'gt', label: 'גדול מ' },
    { value: 'lt', label: 'קטן מ' },
    { value: 'gte', label: 'גדול או שווה' },
    { value: 'lte', label: 'קטן או שווה' },
  ],
  array: [
    { value: 'contains', label: 'מכיל' },
    { value: 'is_empty', label: 'ריק' },
    { value: 'is_not_empty', label: 'לא ריק' },
  ],
};

export const DYNAMIC_FIELDS = [
  { key: 'name', label: 'שם העסק' },
  { key: 'owner_email', label: 'מייל בעל העסק' },
  { key: 'description', label: 'תיאור' },
  { key: 'main_category', label: 'קטגוריה ראשית' },
  { key: 'view_count', label: 'מספר צפיות' },
  { key: 'total_recipients_sent', label: 'נמענים שנשלחו' },
  { key: 'website_url', label: 'אתר' },
];

const NEEDS_VALUE = (op) => !['is_empty', 'is_not_empty'].includes(op);

export default function EmailConditionBuilder({ conditions, onChange }) {
  const addCondition = () => {
    onChange([...conditions, { field: 'is_active', operator: 'equals', value: 'true' }]);
  };
  const updateCondition = (idx, updates) => {
    onChange(conditions.map((c, i) => i === idx ? { ...c, ...updates } : c));
  };
  const removeCondition = (idx) => {
    onChange(conditions.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      {conditions.map((cond, idx) => {
        const fieldDef = FIELDS.find(f => f.key === cond.field) || FIELDS[0];
        const operators = OPERATORS_BY_TYPE[fieldDef.type] || [];
        const showValue = NEEDS_VALUE(cond.operator);
        return (
          <div key={idx} className="flex items-center gap-2 flex-wrap">
            <select
              value={cond.field}
              onChange={(e) => {
                const newField = FIELDS.find(f => f.key === e.target.value);
                const newOps = OPERATORS_BY_TYPE[newField.type] || [];
                updateCondition(idx, { field: e.target.value, operator: newOps[0].value, value: '' });
              }}
              className="border rounded px-2 py-1.5 text-sm bg-white"
            >
              {FIELDS.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
            <select
              value={cond.operator}
              onChange={(e) => updateCondition(idx, { operator: e.target.value })}
              className="border rounded px-2 py-1.5 text-sm bg-white"
            >
              {operators.map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
            </select>
            {showValue && (
              fieldDef.type === 'boolean' ? (
                <select
                  value={cond.value}
                  onChange={(e) => updateCondition(idx, { value: e.target.value })}
                  className="border rounded px-2 py-1.5 text-sm bg-white"
                >
                  <option value="true">כן</option>
                  <option value="false">לא</option>
                </select>
              ) : fieldDef.type === 'enum' ? (
                <select
                  value={cond.value}
                  onChange={(e) => updateCondition(idx, { value: e.target.value })}
                  className="border rounded px-2 py-1.5 text-sm bg-white"
                >
                  <option value="">בחר...</option>
                  {fieldDef.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              ) : (
                <Input
                  value={cond.value}
                  onChange={(e) => updateCondition(idx, { value: e.target.value })}
                  className="h-8 w-32 text-sm"
                  placeholder="ערך"
                />
              )
            )}
            <Button size="icon" variant="ghost" onClick={() => removeCondition(idx)} className="h-8 w-8 text-red-500 hover:bg-red-50">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        );
      })}
      <Button size="sm" variant="outline" onClick={addCondition} className="text-xs">
        <Plus className="w-3 h-3 ml-1" /> הוסף תנאי
      </Button>
    </div>
  );
}