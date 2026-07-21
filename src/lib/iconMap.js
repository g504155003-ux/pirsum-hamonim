import {
  Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music,
  GraduationCap, Laptop, ShoppingCart, Hammer, Truck,
  Baby, Scissors, Camera, Book, Shirt, Heart, Star,
  Building2, Coffee, Flower2, Package, Key, Phone,
  Palette, TreePine, Fish, Cpu, Bus, Dumbbell,
  Banknote, Globe, Printer, Sofa, ChefHat, Sparkles,
  Stethoscope, Pill, Syringe, Glasses, Gem, Watch,
  Plane, Train, Bike, Anchor, Compass, Map,
  Paintbrush, PenTool, Image as ImageIcon, Video, Mic,
  Zap, Flame, Droplets, Sun, Cloud, Leaf,
  Dog, Cat, Bird, Rabbit,
  Bed, Bath, Lamp, Armchair, Wind, Thermometer,
  Calculator, ClipboardList, FileText, Mail, MessageSquare, Users,
  Shield, Lock, Bell, Award, Trophy, Flag,
  Store, Warehouse, Factory, School, Church, Landmark
} from 'lucide-react';

export const ICON_OPTIONS = [
  // עסקים כלליים
  { key: 'Briefcase', Icon: Briefcase, label: 'תיק עבודה' },
  { key: 'Store', Icon: Store, label: 'חנות' },
  { key: 'Warehouse', Icon: Warehouse, label: 'מחסן' },
  { key: 'Factory', Icon: Factory, label: 'מפעל' },
  { key: 'Landmark', Icon: Landmark, label: 'מוסד' },
  { key: 'Building2', Icon: Building2, label: 'נדלן' },
  // בריאות
  { key: 'HeartPulse', Icon: HeartPulse, label: 'בריאות' },
  { key: 'Stethoscope', Icon: Stethoscope, label: 'רפואה' },
  { key: 'Pill', Icon: Pill, label: 'תרופות' },
  { key: 'Syringe', Icon: Syringe, label: 'זריקות' },
  { key: 'Heart', Icon: Heart, label: 'רווחה' },
  // בית ובניה
  { key: 'Home', Icon: Home, label: 'בית' },
  { key: 'Hammer', Icon: Hammer, label: 'בניה' },
  { key: 'Wrench', Icon: Wrench, label: 'תיקון' },
  { key: 'Sofa', Icon: Sofa, label: 'ריהוט' },
  { key: 'Bed', Icon: Bed, label: 'חדר שינה' },
  { key: 'Bath', Icon: Bath, label: 'אמבטיה' },
  { key: 'Lamp', Icon: Lamp, label: 'תאורה' },
  { key: 'Armchair', Icon: Armchair, label: 'כורסא' },
  // תחבורה
  { key: 'Car', Icon: Car, label: 'רכב' },
  { key: 'Truck', Icon: Truck, label: 'הסעות' },
  { key: 'Bus', Icon: Bus, label: 'תחבורה' },
  { key: 'Plane', Icon: Plane, label: 'תעופה' },
  { key: 'Train', Icon: Train, label: 'רכבת' },
  { key: 'Bike', Icon: Bike, label: 'אופניים' },
  // מזון
  { key: 'Utensils', Icon: Utensils, label: 'מסעדה' },
  { key: 'ChefHat', Icon: ChefHat, label: 'בישול' },
  { key: 'Coffee', Icon: Coffee, label: 'קפה' },
  // לימוד ותרבות
  { key: 'GraduationCap', Icon: GraduationCap, label: 'לימודים' },
  { key: 'Book', Icon: Book, label: 'ספרים' },
  { key: 'School', Icon: School, label: 'בית ספר' },
  { key: 'Church', Icon: Church, label: 'בית כנסת' },
  // טכנולוגיה
  { key: 'Laptop', Icon: Laptop, label: 'טכנולוגיה' },
  { key: 'Cpu', Icon: Cpu, label: 'אלקטרוניקה' },
  { key: 'Globe', Icon: Globe, label: 'אינטרנט' },
  { key: 'Printer', Icon: Printer, label: 'הדפסה' },
  // קניות ואופנה
  { key: 'ShoppingCart', Icon: ShoppingCart, label: 'קניות' },
  { key: 'Shirt', Icon: Shirt, label: 'ביגוד' },
  { key: 'Gem', Icon: Gem, label: 'תכשיטים' },
  { key: 'Watch', Icon: Watch, label: 'שעונים' },
  { key: 'Glasses', Icon: Glasses, label: 'אופטיקה' },
  { key: 'Scissors', Icon: Scissors, label: 'ספרות' },
  // אירועים ובידור
  { key: 'Music', Icon: Music, label: 'אירועים' },
  { key: 'Camera', Icon: Camera, label: 'צילום' },
  { key: 'Video', Icon: Video, label: 'וידאו' },
  { key: 'Mic', Icon: Mic, label: 'הקלטה' },
  { key: 'Trophy', Icon: Trophy, label: 'פרסים' },
  // ילדים ומשפחה
  { key: 'Baby', Icon: Baby, label: 'תינוקות' },
  { key: 'Users', Icon: Users, label: 'משפחה' },
  // עיצוב ויצירה
  { key: 'Palette', Icon: Palette, label: 'עיצוב' },
  { key: 'Paintbrush', Icon: Paintbrush, label: 'צביעה' },
  { key: 'PenTool', Icon: PenTool, label: 'גרפיקה' },
  { key: 'Image', Icon: ImageIcon, label: 'תמונות' },
  { key: 'Sparkles', Icon: Sparkles, label: 'יופי' },
  // טבע וגינון
  { key: 'TreePine', Icon: TreePine, label: 'גינון' },
  { key: 'Flower2', Icon: Flower2, label: 'פרחים' },
  { key: 'Leaf', Icon: Leaf, label: 'אורגני' },
  { key: 'Sun', Icon: Sun, label: 'אנרגיה' },
  { key: 'Droplets', Icon: Droplets, label: 'מים' },
  { key: 'Wind', Icon: Wind, label: 'מיזוג' },
  { key: 'Thermometer', Icon: Thermometer, label: 'טמפרטורה' },
  // חיות מחמד
  { key: 'Dog', Icon: Dog, label: 'כלבים' },
  { key: 'Cat', Icon: Cat, label: 'חתולים' },
  { key: 'Bird', Icon: Bird, label: 'ציפורים' },
  { key: 'Rabbit', Icon: Rabbit, label: 'ארנבים' },
  { key: 'Fish', Icon: Fish, label: 'דגים' },
  // כספים ומסמכים
  { key: 'Banknote', Icon: Banknote, label: 'פיננסים' },
  { key: 'Calculator', Icon: Calculator, label: 'הנהלת חשבונות' },
  { key: 'ClipboardList', Icon: ClipboardList, label: 'ניהול' },
  { key: 'FileText', Icon: FileText, label: 'מסמכים' },
  // תקשורת
  { key: 'Phone', Icon: Phone, label: 'טלפון' },
  { key: 'Mail', Icon: Mail, label: 'מייל' },
  { key: 'MessageSquare', Icon: MessageSquare, label: 'הודעות' },
  // כושר ואנרגיה
  { key: 'Dumbbell', Icon: Dumbbell, label: 'כושר' },
  { key: 'Flame', Icon: Flame, label: 'אש' },
  { key: 'Zap', Icon: Zap, label: 'חשמל' },
  // שונות
  { key: 'Package', Icon: Package, label: 'משלוחים' },
  { key: 'Key', Icon: Key, label: 'מנעול' },
  { key: 'Shield', Icon: Shield, label: 'אבטחה' },
  { key: 'Lock', Icon: Lock, label: 'נעילה' },
  { key: 'Bell', Icon: Bell, label: 'התראות' },
  { key: 'Award', Icon: Award, label: 'פרס' },
  { key: 'Flag', Icon: Flag, label: 'דגל' },
  { key: 'Star', Icon: Star, label: 'מומלץ' },
  { key: 'Map', Icon: Map, label: 'מפה' },
  { key: 'Compass', Icon: Compass, label: 'ניווט' },
  { key: 'Anchor', Icon: Anchor, label: 'ימאות' },
];

export const getIconByKey = (key) => {
  const found = ICON_OPTIONS.find(o => o.key === key);
  return found?.Icon || Briefcase;
};