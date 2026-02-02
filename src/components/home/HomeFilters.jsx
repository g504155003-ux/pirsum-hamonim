import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Filter, LayoutGrid } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";

export default function HomeFilters({ 
    allCategories, 
    selectedCategories, 
    selectedCity, 
    onlyWithRecommendations, 
    onFilterChange 
}) {
    const [tempCategory, setTempCategory] = useState('all');
    const [tempCity, setTempCity] = useState(selectedCity || 'all');
    const [tempRecommendations, setTempRecommendations] = useState(onlyWithRecommendations || false);

    const { data: cities = [] } = useQuery({
        queryKey: ['citiesHome'],
        queryFn: () => base44.entities.City.list(),
        staleTime: 1000 * 60 * 60,
    });

    useEffect(() => {
        setTempCategory(selectedCategories.length > 0 ? selectedCategories[0] : 'all');
        setTempCity(selectedCity || 'all');
        setTempRecommendations(onlyWithRecommendations || false);
    }, [selectedCategories, selectedCity, onlyWithRecommendations]);

    const handleApplyFilters = () => {
        const newCategories = tempCategory && tempCategory !== 'all' ? [tempCategory] : [];
        onFilterChange({
            categories: newCategories,
            city: tempCity,
            onlyWithRecommendations: tempRecommendations
        });
    };

    const handleViewAll = () => {
        onFilterChange({
            categories: [],
            city: 'all',
            onlyWithRecommendations: false
        });
    };

    return (
        <div className="bg-white border-b border-slate-100 sticky top-16 z-20 shadow-sm">
            <div className="container mx-auto px-4 py-4">
                <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                    {/* Mobile Filter Button */}
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="outline" className="md:hidden gap-2 w-full">
                                <Filter className="w-4 h-4" />
                                סינון מתקדם
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="bottom" className="h-[70vh] rounded-t-2xl">
                            <SheetHeader className="mb-6">
                                <SheetTitle>סינון מתקדם</SheetTitle>
                            </SheetHeader>
                            <div className="space-y-6 overflow-y-auto max-h-[calc(70vh-100px)] pb-20">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">קטגוריה</label>
                                    <Select value={tempCategory} onValueChange={setTempCategory}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="בחר קטגוריה" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">כל הקטגוריות</SelectItem>
                                            {allCategories.map(cat => (
                                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium">עיר</label>
                                    <Select value={tempCity} onValueChange={setTempCity}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="בחר עיר" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">כל הארץ</SelectItem>
                                            {cities.map(c => (
                                                <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-4 pt-4 border-t">
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <Checkbox 
                                            id="mobile-has-recs" 
                                            checked={tempRecommendations}
                                            onCheckedChange={setTempRecommendations}
                                        />
                                        <label
                                            htmlFor="mobile-has-recs"
                                            className="text-sm font-medium leading-none cursor-pointer"
                                        >
                                            רק עסקים עם המלצות
                                        </label>
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-4 sticky bottom-0 bg-white">
                                    <Button 
                                        onClick={handleViewAll}
                                        variant="outline"
                                        className="flex-1"
                                    >
                                        כל העסקים
                                    </Button>
                                    <Button 
                                        onClick={handleApplyFilters}
                                        className="flex-1 bg-teal-600 hover:bg-teal-700"
                                    >
                                        החל סינונים
                                    </Button>
                                </div>
                            </div>
                        </SheetContent>
                    </Sheet>

                    {/* Desktop Filters */}
                    <div className="hidden md:flex gap-3 items-center w-full">
                        <LayoutGrid className="w-4 h-4 text-slate-400" />
                        
                        <Select value={tempCategory} onValueChange={setTempCategory}>
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="קטגוריה" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">כל הקטגוריות</SelectItem>
                                {allCategories.map(cat => (
                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={tempCity} onValueChange={setTempCity}>
                            <SelectTrigger className="w-[160px]">
                                <SelectValue placeholder="עיר" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">כל הארץ</SelectItem>
                                {cities.map(c => (
                                    <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <div className="flex items-center space-x-2 space-x-reverse px-3 border rounded-md bg-slate-50">
                            <Checkbox 
                                id="desktop-has-recs" 
                                checked={tempRecommendations}
                                onCheckedChange={setTempRecommendations}
                            />
                            <label
                                htmlFor="desktop-has-recs"
                                className="text-sm font-medium leading-none cursor-pointer whitespace-nowrap"
                            >
                                עם המלצות
                            </label>
                        </div>

                        <Button 
                            onClick={handleViewAll}
                            variant="outline"
                            size="sm"
                            className="ml-auto"
                        >
                            כל העסקים
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}