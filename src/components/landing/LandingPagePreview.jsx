import React from 'react';
import { Button } from '@/components/ui/button';
import { X, Smartphone, Monitor } from 'lucide-react';
import LandingPageRenderer from '@/components/landing/LandingPageRenderer';

export default function LandingPagePreview({ config, business, onClose }) {
  const [device, setDevice] = React.useState('desktop');

  return (
    <div className="fixed inset-0 bg-slate-900/95 z-[60] flex flex-col" dir="rtl">
      {/* Preview Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-700">תצוגה מקדימה</span>
          <span className="text-xs text-slate-400 hidden md:inline">כך יראה הדף לגולשים לאחר פרסום</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
            <button
              onClick={() => setDevice('desktop')}
              className={`p-1.5 rounded-md transition-colors ${device === 'desktop' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-400'}`}
            >
              <Monitor className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDevice('mobile')}
              className={`p-1.5 rounded-md transition-colors ${device === 'mobile' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-400'}`}
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-slate-600">
            <X className="w-4 h-4 ml-1" /> חזרה לעריכה
          </Button>
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="flex-1 overflow-y-auto flex justify-center p-4">
        <div
          className={`bg-white shadow-2xl transition-all duration-300 ${
            device === 'mobile' ? 'w-[390px] min-h-[calc(100vh-7rem)]' : 'w-full max-w-5xl min-h-[calc(100vh-7rem)]'
          }`}
        >
          <LandingPageRenderer config={config} business={business} autoVideo />
        </div>
      </div>
    </div>
  );
}