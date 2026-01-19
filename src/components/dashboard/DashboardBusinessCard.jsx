import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
    ChevronDown, ChevronUp, Send, Edit, Trash2, Building, 
    MapPin, MoreVertical, Eye, AlertTriangle 
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import BusinessStatusBadge from './BusinessStatusBadge';
import RecipientsHistory from '@/components/RecipientsHistory';
import { motion, AnimatePresence } from 'framer-motion';

export default function DashboardBusinessCard({ 
    business, 
    onEdit, 
    onPromote, 
    onDeactivate, 
    onDelete, 
    defaultExpanded = false 
}) {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded);

    return (
        <Card className="overflow-hidden border-slate-100 shadow-sm hover:shadow-md transition-shadow bg-white">
            <div className="p-5">
                <div className="flex flex-col md:flex-row gap-5 items-start">
                    
                    {/* Image & Basic Info */}
                    <div className="flex items-center gap-4 flex-1 w-full">
                        <div className="w-16 h-16 md:w-20 md:h-20 bg-slate-100 rounded-2xl flex-shrink-0 overflow-hidden border border-slate-100">
                            {business.image_urls?.[0] ? (
                                <img 
                                    src={business.image_urls[0]} 
                                    alt={business.name} 
                                    className="w-full h-full object-cover" 
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                    <Building className="w-8 h-8" />
                                </div>
                            )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-bold text-lg md:text-xl text-slate-900 truncate">
                                    {business.name}
                                </h3>
                            </div>
                            <div className="flex items-center gap-2 text-slate-500 text-sm mb-2">
                                <MapPin className="w-3.5 h-3.5" />
                                <span className="truncate">{(business.locations || []).join(', ') || 'ללא מיקום'}</span>
                            </div>
                            
                            {/* Stats Row */}
                            <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                                <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md">
                                    <Eye className="w-3 h-3" />
                                    {business.view_count || 0} צפיות
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Status & Actions */}
                    <div className="flex items-center justify-between w-full md:w-auto gap-4 pl-1">
                        <BusinessStatusBadge business={business} />
                        
                        <div className="flex items-center gap-2">
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => setIsExpanded(!isExpanded)}
                                className="bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-full w-8 h-8 p-0"
                            >
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </Button>
                            
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full">
                                        <MoreVertical className="w-4 h-4 text-slate-400" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => onEdit(business)}>
                                        <Edit className="w-4 h-4 ml-2" /> עריכה
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => onPromote(business)}>
                                        <Send className="w-4 h-4 ml-2" /> קידום
                                    </DropdownMenuItem>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600 focus:text-red-600 focus:bg-red-50">
                                                <Trash2 className="w-4 h-4 ml-2" /> מחיקה
                                            </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>מחיקת עסק</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    האם אתה בטוח? הפעולה תמחק את העסק ואת כל הנתונים הקשורים אליו לצמיתות.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => onDelete(business.id)} className="bg-red-600 hover:bg-red-700">
                                                    מחק לצמיתות
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </div>

                {/* Expanded Content */}
                <AnimatePresence>
                    {isExpanded && (
                        <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                        >
                            <div className="pt-6 mt-4 border-t border-slate-100">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                    <Button
                                        onClick={() => onPromote(business)}
                                        className="h-auto py-4 bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-700 hover:to-teal-600 text-white shadow-md hover:shadow-lg transition-all"
                                    >
                                        <div className="flex flex-col items-center gap-1">
                                            <div className="flex items-center gap-2 text-lg font-bold">
                                                <Send className="w-5 h-5" />
                                                שליחת פרסום / המלצות
                                            </div>
                                            <span className="text-xs opacity-90 font-normal">צבור נקודות והגדל את החשיפה</span>
                                        </div>
                                    </Button>

                                    <Button
                                        onClick={() => onEdit(business)}
                                        variant="outline"
                                        className="h-auto py-4 border-slate-200 hover:border-teal-200 hover:bg-teal-50 text-slate-700 hover:text-teal-700"
                                    >
                                        <div className="flex flex-col items-center gap-1">
                                            <div className="flex items-center gap-2 text-lg font-bold">
                                                <Edit className="w-5 h-5" />
                                                עריכת פרטי העסק
                                            </div>
                                            <span className="text-xs opacity-70 font-normal">עדכון תמונות, תיאור ופרטים</span>
                                        </div>
                                    </Button>
                                </div>

                                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                                    <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                        <Clock className="w-4 h-4 text-slate-500" />
                                        היסטוריית שליחות
                                    </h4>
                                    <RecipientsHistory business={business} />
                                </div>
                                
                                <div className="mt-4 flex justify-end">
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="sm" className="text-orange-600 hover:text-orange-700 hover:bg-orange-50">
                                                <AlertTriangle className="w-4 h-4 ml-1" />
                                                הסר זמנית מפרסום
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>הסרה זמנית</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    העסק לא יופיע באתר אך הנתונים יישמרו. תוכל להחזיר אותו בכל עת.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => onDeactivate(business.id)}>הסר</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </Card>
    );
}