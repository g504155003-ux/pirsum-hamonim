import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Business } from '@/entities/Business';
import BusinessForm from '@/components/BusinessForm';
import PromotionSender from '@/components/PromotionSender';
import NewBusinessWizard from '@/components/NewBusinessWizard';
import BusinessRankingBoard from '@/components/BusinessRankingBoard';
import RecipientsHistory from '@/components/RecipientsHistory';
import PendingRecommendations from '@/components/PendingRecommendations';
import { AlertCircle, CheckCircle, Plus, Building, AlertTriangle, Edit, Send, Trash2, ChevronDown, ChevronUp, Mail, Activity, ArrowRight } from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { differenceInDays, addDays, format } from 'date-fns';
import { he } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

const StatusBadge = ({ business }) => {
    // עסק שטרם אושר
    if (!business.is_active) {
        const currentCredits = business.current_month_recipients_count || 0;
        
        if (currentCredits >= 7) {
            return (
                <div className="flex items-center gap-2 text-blue-600 border border-blue-200 px-3 py-1 rounded-full text-sm">
                    <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></span>
                    ממתין לאישור מנהל
                </div>
            );
        }
        
        return (
            <div className="flex items-center gap-2 text-orange-600 border border-orange-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-orange-600 rounded-full"></span>
                {currentCredits > 0 ? `עוד ${7 - currentCredits} נקודות` : 'ממתין לפרסום'}
            </div>
        );
    }

    // עסק מאושר אבל טרם פרסם
    if (!business.current_month_start_date) {
        return (
            <div className="flex items-center gap-2 text-yellow-600 border border-yellow-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-yellow-600 rounded-full"></span>
                פרסום ראשוני
            </div>
        );
    }

    // עסק מאושר ופעיל
    const monthStart = new Date(business.current_month_start_date);
    const savedRecipients = business.saved_recipients_for_next_month || 0;
    const extraDays = Math.floor(savedRecipients / 7) * 30;
    const monthEnd = addDays(monthStart, 30 + extraDays);
    const daysRemaining = differenceInDays(monthEnd, new Date());

    if (daysRemaining <= 0) {
        return (
            <div className="flex items-center gap-2 text-red-600 border border-red-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-red-600 rounded-full"></span>
                לא פעיל
            </div>
        );
    }

    if (daysRemaining <= 7) {
        return (
            <div className="flex items-center gap-2 text-yellow-600 border border-yellow-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-yellow-600 rounded-full animate-pulse"></span>
                {daysRemaining} ימים
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full text-sm font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
            </span>
            פעיל ({daysRemaining} ימים)
        </div>
    );
};

export default function Dashboard() {
    const [user, setUser] = useState(null);
    const [businesses, setBusinesses] = useState([]);
    const [draftBusiness, setDraftBusiness] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [showNewBusinessWizard, setShowNewBusinessWizard] = useState(false);
    const [editingBusiness, setEditingBusiness] = useState(null);
    const [promotingBusiness, setPromotingBusiness] = useState(null);
    const [expandedBusinesses, setExpandedBusinesses] = useState({});

    const loadData = useCallback(async () => {
        try {
            setIsLoading(true);
            const currentUser = await base44.auth.me();
            setUser(currentUser);
            const userBusinesses = await base44.entities.Business.filter({ owner_email: currentUser.email }, '-created_date');
            const businessesArray = Array.isArray(userBusinesses) ? userBusinesses : [];
            
            const foundDraft = businessesArray.find(b => 
                !b.is_active && (b.current_month_recipients_count || 0) < 7
            );
            
            setDraftBusiness(foundDraft || null);
            const otherBusinesses = businessesArray.filter(b => b.id !== (foundDraft ? foundDraft.id : null));
            setBusinesses(otherBusinesses);
            
            if (businessesArray.length === 0) {
                setShowNewBusinessWizard(true);
            }
        } catch (err) {
            console.error("Authentication error:", err);
            setError('authentication_required');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleBusinessSaved = (savedBusiness) => {
        if ((savedBusiness.current_month_recipients_count || 0) >= 7 || savedBusiness.is_active) { 
            setDraftBusiness(null);
            setShowNewBusinessWizard(false);
            setBusinesses(prevBusinesses => {
                const index = prevBusinesses.findIndex(b => b.id === savedBusiness.id);
                if (index > -1) {
                    return prevBusinesses.map(b => b.id === savedBusiness.id ? savedBusiness : b);
                } else {
                    return [savedBusiness, ...prevBusinesses];
                }
            });
        } else {
            setDraftBusiness(savedBusiness);
        }
    };

    const handleDeactivateBusiness = async (businessId) => {
        try {
            await base44.entities.Business.update(businessId, { is_active: false, current_month_start_date: null });
            await loadData();
        } catch (error) {
            console.error("Failed to deactivate business:", error);
            alert("שגיאה בהסרת העסק מהפרסום.");
        }
    };

    const handleDeleteBusiness = async (businessId) => {
        try {
            await base44.entities.Business.delete(businessId);
            await loadData();
        } catch (error) {
            console.error("Failed to delete business:", error);
            alert("שגיאה במחיקת העסק.");
        }
    };
    
    if (isLoading) {
        return <div className="flex justify-center items-center h-screen bg-white"><LoadingSpinner size="lg" /></div>;
    }

    if (error === 'authentication_required') {
        return (
            <div className="container mx-auto py-20 text-center">
                 <AlertCircle className="h-12 w-12 mx-auto text-slate-300" />
                <p className="mt-4 text-2xl font-light text-slate-800">נדרשת התחברות</p>
                <p className="mt-2 text-slate-500">כדי לגשת ללוח הבקרה ולפרסם עסק, עליך להתחבר תחילה.</p>
                <button onClick={() => base44.auth.redirectToLogin(window.location.href)} className="mt-8 px-8 py-3 text-lg bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all">
                    התחברות / הרשמה
                </button>
            </div>
        );
    }
    
    if (!user) return null;

    return (
        <div className="min-h-screen bg-white">
            <div className="container mx-auto px-4 py-8 md:py-12 space-y-12">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-8 border-b border-slate-100">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-2 relative inline-block">
                            לוח הבקרה
                            <span className="text-teal-600 text-5xl">.</span>
                        </h1>
                        <div className="flex items-center gap-3 mt-2">
                            <div className="h-1.5 w-12 bg-teal-500 rounded-full"></div>
                            <p className="text-lg text-slate-500 font-medium">ניהול העסקים והפרסומים שלך</p>
                        </div>
                    </div>
                     {!showNewBusinessWizard && (businesses.length > 0 || draftBusiness) && (
                         <Button onClick={() => setShowNewBusinessWizard(true)} className="h-auto py-3 px-6 bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-lg shadow-slate-900/20 transition-all hover:-translate-y-0.5 text-base font-bold">
                             <Plus className="w-5 h-5 ml-2" />
                             <span>הוסף עסק חדש</span>
                         </Button>
                     )}
                </div>
                
                {user && !showNewBusinessWizard && (
                    <PendingRecommendations userEmail={user.email} />
                )}
                
                {draftBusiness && !showNewBusinessWizard && (
                    <div className="border border-orange-200 bg-orange-50 rounded-2xl p-6 md:p-8 shadow-sm">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="bg-orange-100 p-2 rounded-lg">
                                        <AlertTriangle className="w-5 h-5 text-orange-600" />
                                    </div>
                                    <h3 className="text-lg font-bold text-orange-900">תהליך רישום לא הושלם</h3>
                                </div>
                                <p className="text-orange-800 mb-2 font-medium text-lg">
                                    {draftBusiness.name || 'עסק חדש'}
                                </p>
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-32 bg-orange-200 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-orange-500 rounded-full" 
                                            style={{ width: `${Math.min(((draftBusiness.current_month_recipients_count || 0) / 7) * 100, 100)}%` }}
                                        ></div>
                                    </div>
                                    <p className="text-sm text-orange-700 font-medium">
                                        {draftBusiness.current_month_recipients_count >= 7 
                                            ? `ממתין לאישור (${draftBusiness.current_month_recipients_count} נקודות)`
                                            : `הושלמו ${draftBusiness.current_month_recipients_count || 0} מתוך 7`
                                        }
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Button 
                                    onClick={() => setShowNewBusinessWizard(true)}
                                    className="bg-orange-600 hover:bg-orange-700 text-white border-0 rounded-xl px-6 h-12 font-bold shadow-md shadow-orange-600/20"
                                >
                                    המשך ברישום <ArrowRight className="w-5 h-5 mr-2" />
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" className="text-slate-400 hover:text-red-500 hover:bg-red-50">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent dir="rtl">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>מחיקת טיוטה</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                האם למחוק את הטיוטה? פעולה זו אינה הפיכה.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>ביטול</AlertDialogCancel>
                                            <AlertDialogAction 
                                                onClick={() => handleDeleteBusiness(draftBusiness.id)} 
                                                className="bg-red-600 hover:bg-red-700"
                                            >
                                                מחק
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                    </div>
                )}
                
                {showNewBusinessWizard && (
                    <NewBusinessWizard 
                        user={user}
                        existingDraft={draftBusiness}
                        businesses={businesses}
                        onSave={handleBusinessSaved} 
                        onCancel={() => {
                            if (businesses.length > 0 || draftBusiness) {
                                setShowNewBusinessWizard(false);
                            }
                        }}
                    />
                )}
                
                {businesses.length > 0 && !showNewBusinessWizard && (
                    <div className="space-y-8">
                         <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                            <div className="bg-slate-100 p-2 rounded-lg">
                                <Building className="w-5 h-5 text-slate-700" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900">העסקים שלי</h2>
                         </div>
                         <div className="grid gap-6">
                            {businesses.map(business => {
                                     const isExpanded = expandedBusinesses[business.id] !== false;
                                     return (
                                         <div key={business.id} className="border border-slate-100 rounded-3xl bg-white overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                                             <div 
                                                 className="p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6 cursor-pointer group bg-gradient-to-b from-white to-slate-50/30"
                                                 onClick={() => setExpandedBusinesses(prev => ({
                                                     ...prev,
                                                     [business.id]: !isExpanded
                                                 }))}
                                             >
                                                 <div className="w-16 h-16 bg-slate-50 rounded-lg flex items-center justify-center flex-shrink-0 border border-slate-100">
                                                     {business.image_urls && business.image_urls[0] ? (
                                                         <img src={business.image_urls[0]} alt={business.name} className="w-full h-full object-cover rounded-lg"/>
                                                     ) : <Building className="w-6 h-6 text-slate-300"/>}
                                                 </div>
                                                 
                                                 <div className="flex-1">
                                                      <h3 className="text-xl font-medium text-slate-900 group-hover:text-teal-600 transition-colors">{business.name}</h3>
                                                      <p className="text-slate-500 text-sm mt-1">{(business.locations || []).join(', ')}</p>
                                                 </div>

                                                 <div className="flex items-center justify-between md:justify-end w-full md:w-auto gap-4">
                                                     <StatusBadge business={business} />
                                                     <div className={`text-slate-300 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                                                         <ChevronDown className="w-5 h-5" />
                                                     </div>
                                                 </div>
                                             </div>

                                             {isExpanded && (
                                                 <div className="border-t border-slate-100 bg-slate-50/30 p-6 md:p-8 animate-in slide-in-from-top-2 duration-200">
                                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                                         <Button
                                                             onClick={() => setPromotingBusiness(business)}
                                                             className="h-auto py-6 px-6 bg-slate-900 hover:bg-slate-800 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5"
                                                         >
                                                             <Send className="w-5 h-5" />
                                                             <div className="text-right">
                                                                 <div className="font-bold">שליחת פרסום</div>
                                                                 <div className="text-xs text-slate-400 font-normal">צבור נקודות וקדם את העסק</div>
                                                             </div>
                                                         </Button>

                                                         <Button
                                                             onClick={() => setEditingBusiness(business)}
                                                             variant="outline"
                                                             className="h-auto py-6 px-6 bg-white hover:bg-white border border-slate-200 hover:border-teal-500 text-slate-700 hover:text-teal-600 rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5"
                                                         >
                                                             <Edit className="w-5 h-5" />
                                                             <div className="text-right">
                                                                 <div className="font-bold">עריכת פרטים</div>
                                                                 <div className="text-xs text-slate-400 font-normal">עדכן תמונות, תיאור ופרטי קשר</div>
                                                             </div>
                                                         </Button>
                                                     </div>

                                                     <div className="bg-white border border-slate-100 rounded-xl p-6 mb-8">
                                                         <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                                                             <Activity className="w-4 h-4 text-teal-500" />
                                                             פעילות והיסטוריה
                                                         </h4>
                                                         <RecipientsHistory business={business} />
                                                     </div>

                                                     <div className="flex justify-end pt-4 border-t border-slate-200/50">
                                                         <div className="flex gap-3">
                                                             <AlertDialog>
                                                                 <AlertDialogTrigger asChild>
                                                                     <Button variant="ghost" size="sm" className="text-slate-400 hover:text-orange-600 text-xs">
                                                                         הסר זמנית
                                                                     </Button>
                                                                 </AlertDialogTrigger>
                                                                 <AlertDialogContent dir="rtl">
                                                                     <AlertDialogHeader>
                                                                         <AlertDialogTitle>הסרת עסק מהפרסום</AlertDialogTitle>
                                                                         <AlertDialogDescription>
                                                                             העסק יוסר זמנית מהאתר. הנתונים יישמרו.
                                                                         </AlertDialogDescription>
                                                                     </AlertDialogHeader>
                                                                     <AlertDialogFooter>
                                                                         <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                                         <AlertDialogAction onClick={() => handleDeactivateBusiness(business.id)} className="bg-orange-600">
                                                                             הסר
                                                                         </AlertDialogAction>
                                                                     </AlertDialogFooter>
                                                                 </AlertDialogContent>
                                                             </AlertDialog>

                                                             <AlertDialog>
                                                                 <AlertDialogTrigger asChild>
                                                                     <Button variant="ghost" size="sm" className="text-slate-400 hover:text-red-600 text-xs">
                                                                         מחק לצמיתות
                                                                     </Button>
                                                                 </AlertDialogTrigger>
                                                                 <AlertDialogContent dir="rtl">
                                                                     <AlertDialogHeader>
                                                                         <AlertDialogTitle>מחיקת עסק</AlertDialogTitle>
                                                                         <AlertDialogDescription>
                                                                             פעולה זו תמחק את העסק ואת כל הנתונים שלו לצמיתות.
                                                                         </AlertDialogDescription>
                                                                     </AlertDialogHeader>
                                                                     <AlertDialogFooter>
                                                                         <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                                         <AlertDialogAction onClick={() => handleDeleteBusiness(business.id)} className="bg-red-600">
                                                                             מחק
                                                                         </AlertDialogAction>
                                                                     </AlertDialogFooter>
                                                                 </AlertDialogContent>
                                                             </AlertDialog>
                                                         </div>
                                                     </div>
                                                 </div>
                                             )}
                                         </div>
                                     );
                                 })}
                              </div>
                    </div>
                )}
                
                <Dialog open={!!editingBusiness} onOpenChange={(open) => !open && setEditingBusiness(null)}>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>עריכת העסק: {editingBusiness?.name}</DialogTitle>
                        </DialogHeader>
                        {editingBusiness && (
                            <div className="mt-4">
                                <BusinessForm 
                                    business={editingBusiness} 
                                    onSave={(savedBusiness) => {
                                        handleBusinessSaved(savedBusiness);
                                        setEditingBusiness(null);
                                    }}
                                />
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
                
                <Dialog open={!!promotingBusiness} onOpenChange={(open) => !open && setPromotingBusiness(null)}>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>שליחת פרסום: {promotingBusiness?.name}</DialogTitle>
                        </DialogHeader>
                        {promotingBusiness && (
                            <div className="mt-4 space-y-8">
                                <PromotionSender 
                                    user={user} 
                                    business={promotingBusiness} 
                                    onPromotionSent={(savedBusiness) => {
                                        handleBusinessSaved(savedBusiness);
                                    }}
                                />
                                <div className="border-t border-slate-100 pt-6">
                                    <BusinessRankingBoard />
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}