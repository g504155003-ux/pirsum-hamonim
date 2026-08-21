import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function EmailDesignerBackButton({ className = '' }) {
  return (
    <Link
      to="/EmailDesignerHome"
      className={`inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-100 rounded-lg px-3 py-1.5 transition-colors ${className}`}
    >
      <ArrowRight className="w-4 h-4" />
      חזרה למעצב המיילים
    </Link>
  );
}