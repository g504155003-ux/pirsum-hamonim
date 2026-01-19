import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
    MapPin, Calendar, Mail, Phone, Globe, Eye, 
    MoreVertical, Check, X, AlertTriangle, Clock, 
    ChevronDown, ChevronUp, FileText, Pencil, Trash2,
    MessageCircle, Send
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminBusinessCard({ 
    business, 
    onApprove, 
    onApproveChanges, 
    onDelete, 
    onEdit, 
    onToggleActive,
    onSendMessage,
    processingId
}) {
    const [isExpanded, setIsExpanded] = useState(false);

    const statusColors = {
        active: 'bg-green-100 text-green-800 border-green-200',
        pending: 'bg-orange-100 text-orange-800 border-orange-200',
        expired: 'bg-red-100 text-red-800 border-red-200',
        new: 'bg-blue-100 text-blue-800 border-blue-200'
    };

    const getStatus = () => {
        if (!business.is_active) return { label: 'ממתין לאישור', color: statusColors.pending };
        if (business.has_pending_changes) return { label: 'שינויים ממתינים', color: statusColors.pending };
        // ... more logic can be added here based on expiry
        return { label: 'פעיל', color: statusColors.active };
    };

    const status = getStatus();

    return (
        <Card className="overflow-hidden border-slate-200 hover:shadow-md transition-all">
            <div className="p-4">
                <div className="flex flex-col md:flex-row gap-4 items-start">
                    {/* Image */}
                    <div className="w-16 h-16 rounded-xl bg-slate-100 flex-shrink-0 overflow-hidden border border-slate-100">
                        {business.image_urls?.[0] ? (
                            <img src={business.image_urls[0]} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                <FileText className="w-8 h-8" />
                            </div>
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="font-bold text-lg text-slate-900 truncate">{business.name}</h3>
                                <p className="text-sm text-slate-500 truncate">{business.description}</p>
                            </div>
                            <Badge className={`${status.color} border shadow-none`}>
                                {status.label}
                            </Badge>
                        </div>

                        <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-500">
                            <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {(business.locations || []).join(', ') || 'ללא מיקום'}
                            </div>
                            <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(business.created_date), 'd MMM yyyy', { locale: he })}
                            </div>
                            <div className="flex items-center gap-1">
                                <Mail className="w-3 h-3" />
                                {business.created_by}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions Footer */}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-50">
                    <div className="flex gap-2">
                        {onApprove && !business.is_active && (
                            <Button 
                                size="sm" 
                                onClick={() => onApprove(business.id)} 
                                disabled={processingId === business.id}
                                className="bg-green-600 hover:bg-green-700 text-white h-8"
                            >
                                <Check className="w-4 h-4 ml-1.5" />
                                אשר עסק
                            </Button>
                        )}
                        {onApproveChanges && business.has_pending_changes && (
                            <Button 
                                size="sm" 
                                onClick={() => onApproveChanges(business.id)}
                                disabled={processingId === business.id}
                                className="bg-blue-600 hover:bg-blue-700 text-white h-8"
                            >
                                <Check className="w-4 h-4 ml-1.5" />
                                אשר שינויים
                            </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => setIsExpanded(!isExpanded)} className="text-slate-500">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            <span className="mr-1">פרטים נוספים</span>
                        </Button>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreVertical className="w-4 h-4 text-slate-400" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => onEdit(business)}>
                                <Pencil className="w-4 h-4 ml-2" /> עריכה
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onSendMessage(business)}>
                                <MessageCircle className="w-4 h-4 ml-2" /> שלח הודעה
                            </DropdownMenuItem>
                            {onToggleActive && (
                                <DropdownMenuItem onClick={() => onToggleActive(business.id, business.is_active)}>
                                    {business.is_active ? (
                                        <><X className="w-4 h-4 ml-2" /> השבתה</>
                                    ) : (
                                        <><Check className="w-4 h-4 ml-2" /> הפעלה</>
                                    )}
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => onDelete(business.id)} className="text-red-600 focus:text-red-600 focus:bg-red-50">
                                <Trash2 className="w-4 h-4 ml-2" /> מחיקה
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Expanded Details */}
                <AnimatePresence>
                    {isExpanded && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="pt-4 mt-2 border-t border-slate-50 space-y-3 text-sm">
                                {/* Add more detailed stats/info here if needed */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-slate-50 p-2 rounded">
                                        <span className="text-slate-500 block text-xs">נמענים החודש</span>
                                        <span className="font-bold text-slate-900">{business.current_month_recipients_count || 0}</span>
                                    </div>
                                    <div className="bg-slate-50 p-2 rounded">
                                        <span className="text-slate-500 block text-xs">סה"כ נשלחו</span>
                                        <span className="font-bold text-slate-900">{business.total_recipients_sent || 0}</span>
                                    </div>
                                </div>
                                
                                {business.pending_changes && (
                                    <div className="bg-yellow-50 p-3 rounded border border-yellow-100">
                                        <h4 className="font-bold text-yellow-800 mb-1 flex items-center gap-1">
                                            <AlertTriangle className="w-3 h-3" /> שינויים ממתינים
                                        </h4>
                                        <pre className="text-xs text-yellow-700 whitespace-pre-wrap overflow-auto max-h-20">
                                            {JSON.stringify(business.pending_changes, null, 2)}
                                        </pre>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </Card>
    );
}