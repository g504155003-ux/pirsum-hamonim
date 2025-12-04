import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';

const POPULAR_CATEGORIES = [
    { name: 'מסעדות ואוכל', icon: '🍽️' },
    { name: 'בריאות ורפואה', icon: '🏥' },
    { name: 'חינוך ולימודים', icon: '📚' },
    { name: 'שירותי בית', icon: '🏠' },
    { name: 'אופנה וביגוד', icon: '👔' },
    { name: 'טכנולוגיה', icon: '💻' },
    { name: 'אירועים ושמחות', icon: '🎉' },
    { name: 'יופי וטיפוח', icon: '💅' },
];

export default function CategoryBar({ categories, selectedCategories, onCategoryClick }) {
    const [showAll, setShowAll] = useState(false);
    
    // מציג קטגוריות פופולריות שקיימות במערכת, או את כולן אם אין התאמה
    const availablePopular = POPULAR_CATEGORIES.filter(pc => 
        categories.some(c => c.toLowerCase().includes(pc.name.toLowerCase()) || pc.name.toLowerCase().includes(c.toLowerCase()))
    );
    
    const displayCategories = showAll ? categories : categories.slice(0, 8);
    
    return (
        <div className="bg-white border-b border-gray-200 py-3 px-4">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-gray-600 ml-2">קטגוריות:</span>
                {displayCategories.map((category, index) => {
                    const isSelected = selectedCategories.includes(category);
                    const popularMatch = POPULAR_CATEGORIES.find(pc => 
                        category.toLowerCase().includes(pc.name.toLowerCase()) || pc.name.toLowerCase().includes(category.toLowerCase())
                    );
                    
                    return (
                        <Badge
                            key={index}
                            variant={isSelected ? "default" : "outline"}
                            className={`cursor-pointer transition-all text-sm px-3 py-1.5 ${
                                isSelected 
                                    ? 'bg-purple-600 hover:bg-purple-700 text-white' 
                                    : 'hover:bg-purple-50 hover:border-purple-300'
                            }`}
                            onClick={() => onCategoryClick(category)}
                        >
                            {popularMatch?.icon && <span className="ml-1">{popularMatch.icon}</span>}
                            {category}
                        </Badge>
                    );
                })}
                
                {categories.length > 8 && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowAll(!showAll)}
                        className="text-purple-600 hover:text-purple-700 text-sm"
                    >
                        {showAll ? (
                            <>הצג פחות <ChevronUp className="w-4 h-4 mr-1" /></>
                        ) : (
                            <>עוד {categories.length - 8} קטגוריות <ChevronDown className="w-4 h-4 mr-1" /></>
                        )}
                    </Button>
                )}
            </div>
        </div>
    );
}