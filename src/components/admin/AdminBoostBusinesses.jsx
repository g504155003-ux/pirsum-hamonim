import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ArrowUpDown, Search, Plus, X, GripVertical, Trophy } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

export default function AdminBoostBusinesses() {
    const [allBusinesses, setAllBusinesses] = useState([]);
    const [boostedBusinesses, setBoostedBusinesses] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const businesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
            const arr = Array.isArray(businesses) ? businesses : [];
            setAllBusinesses(arr);

            const boosted = arr
                .filter(b => (b.admin_boost_rank || 0) > 0)
                .sort((a, b) => (a.admin_boost_rank || 0) - (b.admin_boost_rank || 0));
            setBoostedBusinesses(boosted);
        } catch (error) {
            console.error('Failed to load businesses:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const boostedIds = useMemo(() => new Set(boostedBusinesses.map(b => b.id)), [boostedBusinesses]);

    const searchResults = useMemo(() => {
        const term = searchTerm.trim();
        if (!term) return [];
        return allBusinesses
            .filter(b => !boostedIds.has(b.id))
            .filter(b => (b.name || '').includes(term))
            .slice(0, 10);
    }, [searchTerm, allBusinesses, boostedIds]);

    const handleAddBusiness = async (business) => {
        const newRank = boostedBusinesses.length + 1;
        setIsSaving(true);
        try {
            await base44.entities.Business.update(business.id, { admin_boost_rank: newRank });
            setBoostedBusinesses(prev => [...prev, { ...business, admin_boost_rank: newRank }]);
            setSearchTerm('');
        } catch (error) {
            console.error('Failed to add business:', error);
            alert('שגיאה בהוספת העסק לקידום.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRemoveBusiness = async (businessId) => {
        if (!confirm('להסיר את העסק מקידום? העסק יחזור לדירוג הטבעי שלו.')) return;
        setIsSaving(true);
        try {
            await base44.entities.Business.update(businessId, { admin_boost_rank: 0 });
            const updated = boostedBusinesses
                .filter(b => b.id !== businessId)
                .map((b, idx) => ({ ...b, admin_boost_rank: idx + 1 }));
            // עדכון מחדש של כל הדירוגים אחרי הסרה
            await Promise.all(updated.map(b => base44.entities.Business.update(b.id, { admin_boost_rank: b.admin_boost_rank })));
            setBoostedBusinesses(updated);
        } catch (error) {
            console.error('Failed to remove business:', error);
            alert('שגיאה בהסרת העסק.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDragEnd = async (result) => {
        if (!result.destination || result.destination.index === result.source.index) return;
        const reordered = Array.from(boostedBusinesses);
        const [moved] = reordered.splice(result.source.index, 1);
        reordered.splice(result.destination.index, 0, moved);

        const updated = reordered.map((b, idx) => ({ ...b, admin_boost_rank: idx + 1 }));
        setBoostedBusinesses(updated);

        setIsSaving(true);
        try {
            await Promise.all(updated.map(b => base44.entities.Business.update(b.id, { admin_boost_rank: b.admin_boost_rank })));
        } catch (error) {
            console.error('Failed to save new order:', error);
            alert('שגיאה בשמירת הסדר החדש.');
            await loadData();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-amber-50 p-2 rounded-lg"><Trophy className="w-5 h-5 text-amber-600" /></div>
                    קידום עסקים בעמוד הבית
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
                </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
                <p className="text-sm text-slate-500 mb-6">
                    בחר עסקים שיופיעו בראש עמוד הבית, וגרור כדי לקבוע את סדר התצוגה.
                    שאר העסקים ימשיכו להופיע מתחת לפי הדירוג הרגיל (פרמיום → קהילתי).
                </p>

                {/* חיפוש והוספה */}
                <div className="mb-6">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">הוסף עסק לקידום</label>
                    <div className="relative">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            type="text"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="חפש עסק לפי שם..."
                            className="pr-10"
                            disabled={isLoading || isSaving}
                        />
                    </div>
                    {searchTerm && searchResults.length > 0 && (
                        <div className="mt-2 border border-slate-200 rounded-lg max-h-60 overflow-y-auto bg-white shadow-sm">
                            {searchResults.map(business => (
                                <button
                                    key={business.id}
                                    onClick={() => handleAddBusiness(business)}
                                    disabled={isSaving}
                                    className="w-full text-right p-3 hover:bg-teal-50 flex items-center justify-between gap-3 border-b border-slate-100 last:border-b-0 disabled:opacity-50"
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-slate-900 truncate">{business.name}</div>
                                        <div className="text-xs text-slate-500 truncate">{business.categories?.join(', ')}</div>
                                    </div>
                                    <Plus className="w-4 h-4 text-teal-600 flex-shrink-0" />
                                </button>
                            ))}
                        </div>
                    )}
                    {searchTerm && searchResults.length === 0 && !isLoading && (
                        <p className="mt-2 text-sm text-slate-500">לא נמצאו עסקים תואמים (העסק חייב להיות פעיל ולא מקודם כבר).</p>
                    )}
                </div>

                {/* רשימת עסקים מקודמים */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-900">
                            עסקים מקודמים ({boostedBusinesses.length})
                        </h3>
                        {boostedBusinesses.length > 1 && (
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                                <ArrowUpDown className="w-3 h-3" /> גרור לסידור
                            </span>
                        )}
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
                    ) : boostedBusinesses.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                            <Trophy className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                            <p className="text-slate-500 text-sm">אין כרגע עסקים מקודמים. חפש עסק למעלה והוסף אותו.</p>
                        </div>
                    ) : (
                        <DragDropContext onDragEnd={handleDragEnd}>
                            <Droppable droppableId="boosted-businesses">
                                {(provided) => (
                                    <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                                        {boostedBusinesses.map((business, index) => (
                                            <Draggable key={business.id} draggableId={business.id} index={index} isDragDisabled={isSaving}>
                                                {(provided, snapshot) => (
                                                    <div
                                                        ref={provided.innerRef}
                                                        {...provided.draggableProps}
                                                        className={`flex items-center gap-3 p-3 bg-white border rounded-xl transition-all ${
                                                            snapshot.isDragging ? 'shadow-lg border-teal-300 bg-teal-50' : 'border-slate-200 hover:border-slate-300'
                                                        }`}
                                                    >
                                                        <div {...provided.dragHandleProps} className="text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing">
                                                            <GripVertical className="w-5 h-5" />
                                                        </div>
                                                        <div className="bg-amber-100 text-amber-800 font-bold text-sm w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">
                                                            {index + 1}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="font-semibold text-slate-900 truncate">{business.name}</div>
                                                            <div className="text-xs text-slate-500 truncate">
                                                                {business.categories?.slice(0, 3).join(', ')}
                                                            </div>
                                                        </div>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() => handleRemoveBusiness(business.id)}
                                                            disabled={isSaving}
                                                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                )}
                                            </Draggable>
                                        ))}
                                        {provided.placeholder}
                                    </div>
                                )}
                            </Droppable>
                        </DragDropContext>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}