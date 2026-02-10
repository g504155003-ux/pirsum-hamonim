import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Mail, FileText, Loader2 } from 'lucide-react';
import ReactQuill from 'react-quill';
import { toast } from 'sonner';

export default function EmailTemplatesManager() {
    const [templates, setTemplates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Initial form state
    const initialFormState = {
        name: '',
        subject: '',
        type: 'general',
        description: '',
        content: '<div dir="rtl">...</div>'
    };

    const [formData, setFormData] = useState(initialFormState);

    const loadTemplates = async () => {
        setIsLoading(true);
        try {
            const data = await base44.entities.EmailTemplate.list();
            setTemplates(data || []);
        } catch (error) {
            console.error("Failed to load templates:", error);
            toast.error("שגיאה בטעינת התבניות");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadTemplates();
    }, []);

    const handleEdit = (template) => {
        setEditingTemplate(template);
        setFormData({
            name: template.name,
            subject: template.subject,
            type: template.type,
            description: template.description || '',
            content: template.content
        });
        setIsDialogOpen(true);
    };

    const handleCreate = () => {
        setEditingTemplate(null);
        setFormData(initialFormState);
        setIsDialogOpen(true);
    };

    const handleDelete = async (id) => {
        try {
            await base44.entities.EmailTemplate.delete(id);
            toast.success("התבנית נמחקה בהצלחה");
            loadTemplates();
        } catch (error) {
            console.error("Failed to delete template:", error);
            toast.error("שגיאה במחיקת התבנית");
        }
    };

    const handleSave = async () => {
        if (!formData.name || !formData.subject || !formData.content) {
            toast.error("נא למלא את כל שדות החובה");
            return;
        }

        setIsSaving(true);
        try {
            if (editingTemplate) {
                await base44.entities.EmailTemplate.update(editingTemplate.id, formData);
                toast.success("התבנית עודכנה בהצלחה");
            } else {
                await base44.entities.EmailTemplate.create(formData);
                toast.success("התבנית נוצרה בהצלחה");
            }
            setIsDialogOpen(false);
            loadTemplates();
        } catch (error) {
            console.error("Failed to save template:", error);
            toast.error("שגיאה בשמירת התבנית");
        } finally {
            setIsSaving(false);
        }
    };

    const templateTypes = {
        announcement: "הודעה כללית",
        welcome: "ברוכים הבאים",
        promotion: "קידום מכירות",
        general: "כללי"
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden mt-8">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50 flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-indigo-50 p-2 rounded-lg">
                        <Mail className="w-5 h-5 text-indigo-600" />
                    </div>
                    ניהול תבניות אימייל
                </CardTitle>
                <Button onClick={handleCreate} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    <Plus className="w-4 h-4 ml-2" />
                    תבנית חדשה
                </Button>
            </CardHeader>
            <CardContent className="p-0">
                {isLoading ? (
                    <div className="p-8 text-center text-slate-500">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                        טוען תבניות...
                    </div>
                ) : templates.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                        לא נמצאו תבניות. צור תבנית חדשה כדי להתחיל.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {templates.map((template) => (
                            <div key={template.id} className="p-6 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1">
                                        <h3 className="font-bold text-lg text-slate-900">{template.name}</h3>
                                        <Badge variant="outline" className="text-xs">
                                            {templateTypes[template.type] || template.type}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-slate-600 font-medium mb-1">נושא: {template.subject}</p>
                                    {template.description && (
                                        <p className="text-xs text-slate-400">{template.description}</p>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button size="sm" variant="outline" onClick={() => handleEdit(template)}>
                                        <Pencil className="w-4 h-4 ml-2" />
                                        ערוך
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent dir="rtl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>מחיקת תבנית</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    האם אתה בטוח שברצונך למחוק את התבנית "{template.name}"? פעולה זו בלתי הפיכה.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDelete(template.id)} className="bg-red-600 hover:bg-red-700">
                                                    מחק
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingTemplate ? 'עריכת תבנית' : 'יצירת תבנית חדשה'}</DialogTitle>
                        <DialogDescription>
                            מלא את פרטי התבנית. השתמש ב- {'{{name}}'} כדי לשלב את שם הנמען בתוכן.
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">שם התבנית (פנימי)</Label>
                                <Input 
                                    id="name" 
                                    value={formData.name} 
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    placeholder="לדוגמה: הודעת ברוכים הבאים"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="type">סוג תבנית</Label>
                                <Select 
                                    value={formData.type} 
                                    onValueChange={(value) => setFormData({...formData, type: value})}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="בחר סוג" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="general">כללי</SelectItem>
                                        <SelectItem value="announcement">הודעה כללית</SelectItem>
                                        <SelectItem value="welcome">ברוכים הבאים</SelectItem>
                                        <SelectItem value="promotion">קידום מכירות</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="subject">נושא המייל</Label>
                            <Input 
                                id="subject" 
                                value={formData.subject} 
                                onChange={(e) => setFormData({...formData, subject: e.target.value})}
                                placeholder="נושא שיופיע אצל הנמען"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">תיאור (אופציונלי)</Label>
                            <Input 
                                id="description" 
                                value={formData.description} 
                                onChange={(e) => setFormData({...formData, description: e.target.value})}
                                placeholder="הערות פנימיות על התבנית"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>תוכן המייל</Label>
                            <div className="bg-white rounded-md border" dir="ltr">
                                <ReactQuill 
                                    theme="snow"
                                    value={formData.content}
                                    onChange={(content) => setFormData({...formData, content})}
                                    modules={{
                                        toolbar: [
                                            [{ 'header': [1, 2, 3, false] }],
                                            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
                                            [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
                                            ['link', 'image'],
                                            [{ 'direction': 'rtl' }],
                                            ['clean']
                                        ],
                                    }}
                                    formats={[
                                        'header',
                                        'bold', 'italic', 'underline', 'strike', 'blockquote',
                                        'list', 'bullet', 'indent',
                                        'link', 'image', 'direction'
                                    ]}
                                    style={{ height: '300px', marginBottom: '50px' }}
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ביטול</Button>
                        <Button onClick={handleSave} disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <FileText className="w-4 h-4 ml-2" />}
                            {editingTemplate ? 'שמור שינויים' : 'צור תבנית'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    );
}