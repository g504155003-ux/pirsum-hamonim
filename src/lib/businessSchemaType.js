/**
 * Maps a business main_category (Hebrew) to a specific Schema.org LocalBusiness sub-type.
 * Returns "LocalBusiness" as default for any category not in the map.
 * 
 * Reference: https://schema.org/LocalBusiness
 */

const CATEGORY_TO_SCHEMA_TYPE = {
    // מזון ומסעדנות
    "מסעדות": "Restaurant",
    "מסעדה": "Restaurant",
    "אוכל": "Restaurant",
    "קייטרינג": "FoodEstablishment",
    "בית קפה": "CafeOrCoffeeShop",
    "קפה": "CafeOrCoffeeShop",
    "מאפייה": "Bakery",
    "מאפיות": "Bakery",
    "קונדיטוריה": "Bakery",
    "פיצריה": "Restaurant",
    "פלאפל": "FastFoodRestaurant",
    "שווארמה": "FastFoodRestaurant",
    "אוכל מוכן": "FoodEstablishment",
    
    // בגדים ואופנה
    "בגדים": "ClothingStore",
    "אופנה": "ClothingStore",
    "ביגוד": "ClothingStore",
    "הלבשה": "ClothingStore",
    "נעליים": "ShoeStore",
    "תכשיטים": "JewelryStore",
    "תכשיטנות": "JewelryStore",
    
    // יופי ובריאות
    "מספרה": "HairSalon",
    "מספרות": "HairSalon",
    "ספרות": "HairSalon",
    "יופי": "BeautySalon",
    "קוסמטיקה": "BeautySalon",
    "טיפוח": "BeautySalon",
    "ציפורניים": "NailSalon",
    "ספא": "DaySpa",
    "עיסוי": "HealthAndBeautyBusiness",
    
    // רפואה
    "רופא": "MedicalBusiness",
    "רופאים": "MedicalBusiness",
    "רפואה": "MedicalBusiness",
    "קליניקה": "MedicalClinic",
    "מרפאה": "MedicalClinic",
    "רופא שיניים": "Dentist",
    "שיניים": "Dentist",
    "פיזיותרפיה": "Physiotherapy",
    "אופטיקה": "Optician",
    "בית מרקחת": "Pharmacy",
    "פארם": "Pharmacy",
    
    // חינוך
    "חינוך": "LocalBusiness",
    "בית ספר": "LocalBusiness",
    "תלמוד תורה": "LocalBusiness",
    "ישיבה": "LocalBusiness",
    "סמינר": "LocalBusiness",
    "גן ילדים": "LocalBusiness",
    "מעון": "ChildCare",
    "צהרון": "ChildCare",
    "שיעורים פרטיים": "LocalBusiness",
    "קורסים": "LocalBusiness",
    
    // שירותי בית ותיקונים
    "אינסטלציה": "Plumber",
    "אינסטלטור": "Plumber",
    "חשמל": "Electrician",
    "חשמלאי": "Electrician",
    "מזגנים": "HVACBusiness",
    "מיזוג אוויר": "HVACBusiness",
    "נגרות": "GeneralContractor",
    "נגר": "GeneralContractor",
    "שיפוצים": "GeneralContractor",
    "צבע": "HomeAndConstructionBusiness",
    "צבעים": "HomeAndConstructionBusiness",
    "ניקיון": "HousePainter",
    "הדברה": "HomeAndConstructionBusiness",
    "גינון": "LandscapingBusiness",
    
    // רכב
    "רכב": "AutomotiveBusiness",
    "מוסך": "AutoRepair",
    "פחחות": "AutoBodyShop",
    "צמיגים": "AutoPartsStore",
    "השכרת רכב": "AutoRental",
    
    // נדל"ן ופיננסים
    "נדל\"ן": "RealEstateAgent",
    "נדלן": "RealEstateAgent",
    "תיווך": "RealEstateAgent",
    "ביטוח": "InsuranceAgency",
    "סוכן ביטוח": "InsuranceAgency",
    "בנק": "LocalBusiness",
    "פיננסים": "FinancialService",
    "ייעוץ פיננסי": "FinancialService",
    "רואה חשבון": "AccountingService",
    "הנהלת חשבונות": "AccountingService",
    "עורך דין": "LegalService",
    "משפטים": "LegalService",
    
    // אירועים ושמחות
    "אולמות אירועים": "EventVenue",
    "אולם אירועים": "EventVenue",
    "אירועים": "LocalBusiness",
    "צילום": "LocalBusiness",
    "צלם": "LocalBusiness",
    "די ג'יי": "EntertainmentBusiness",
    "תזמורת": "EntertainmentBusiness",
    
    // חנויות כלליות
    "מכולת": "GroceryStore",
    "סופרמרקט": "GroceryStore",
    "מינימרקט": "ConvenienceStore",
    "ספרים": "BookStore",
    "יודאיקה": "Store",
    "צעצועים": "ToyStore",
    "מתנות": "GiftShop",
    "פרחים": "Florist",
    "ריהוט": "FurnitureStore",
    
    // לינה ונופש
    "צימרים": "LodgingBusiness",
    "צימר": "LodgingBusiness",
    "מלון": "LodgingBusiness",
    "אכסניה": "LodgingBusiness",
    "השכרת נופש": "LodgingBusiness",
};

/**
 * Returns the Schema.org type for a given business category.
 * Falls back to "LocalBusiness" if no match found.
 * 
 * @param {string} mainCategory - The main category in Hebrew
 * @param {string[]} categories - Array of all categories (fallback)
 * @returns {string} Schema.org type
 */
export function getBusinessSchemaType(mainCategory, categories = []) {
    // Try main category first
    if (mainCategory && CATEGORY_TO_SCHEMA_TYPE[mainCategory.trim()]) {
        return CATEGORY_TO_SCHEMA_TYPE[mainCategory.trim()];
    }
    
    // Try other categories
    for (const cat of categories) {
        if (cat && CATEGORY_TO_SCHEMA_TYPE[cat.trim()]) {
            return CATEGORY_TO_SCHEMA_TYPE[cat.trim()];
        }
    }
    
    // Default
    return "LocalBusiness";
}