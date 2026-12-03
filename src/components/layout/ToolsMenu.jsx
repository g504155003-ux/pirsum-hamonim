import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ChevronDown, Mail, LayoutTemplate, BellRing, ShoppingCart } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';

const tools = [
  { id: 'email-designer', label: 'מעצב המיילים', to: '/EmailDesignerHome', icon: Mail },
  { id: 'landing-editor', label: 'עריכת דפי נחיתה', to: '/Dashboard', icon: LayoutTemplate },
  { id: 'tzintuk-calendar', label: 'התראות יומן גוגל לטלפון הכשר', to: '/TzintukCalendar', icon: BellRing, badge: 'חדש' },
  { id: 'price-comparison', label: 'השוואת מחירי רשתות המזון', to: '/PriceComparisonGuide', icon: ShoppingCart, badge: 'חדש' },
];

export default function ToolsMenu({ label = 'הכלים שלנו', triggerClassName, showIcon = true }) {
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={triggerClassName || "hidden md:flex items-center gap-1.5 text-sm md:text-xs lg:text-sm font-bold px-3 md:px-2 md:py-1 lg:px-3 lg:py-1.5 rounded-full bg-gradient-to-l from-teal-50 to-teal-100 text-teal-700 border border-teal-200 hover:from-teal-100 hover:to-teal-200 hover:border-teal-300 transition-all shadow-sm hover:shadow-md whitespace-nowrap lg:order-6"}
        >
          {showIcon && <Sparkles className="w-4 h-4" />}
          {label}
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent dir="rtl" align="end" className="w-72 p-2 text-right">
        {tools.map(({ id, label, to, icon: Icon, badge }) => (
          <DropdownMenuItem
            key={id}
            onClick={() => navigate(to)}
            className="flex items-center gap-3 py-2.5 px-3 cursor-pointer rounded-lg focus:bg-teal-50"
          >
            <span className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </span>
            <span className="flex-1 text-sm font-bold text-slate-800">{label}</span>
            {badge && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                {badge}
              </span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}