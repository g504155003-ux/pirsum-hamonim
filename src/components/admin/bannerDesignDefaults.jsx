// ברירות מחדל של עיצוב הבאנר - מקור אמת יחיד
export const BANNER_DESIGN_DEFAULTS = {
    title_font_family: 'Assistant',
    title_font_size: 'normal',
    title_color: '#ffffff',
    description_font_family: 'Assistant',
    description_font_size: 'normal',
    description_color: '#e2e8f0',
    background_type: 'solid',
    background_color: '#0f172a',
    background_color_2: '#1e293b',
};

export const FONT_FAMILIES = [
    { value: 'Assistant', label: 'Assistant (מודרני)' },
    { value: 'Heebo', label: 'Heebo (קלאסי)' },
    { value: 'Rubik', label: 'Rubik (עגול ידידותי)' },
    { value: 'Frank Ruhl Libre', label: 'Frank Ruhl Libre (סריף יוקרתי)' },
    { value: 'Secular One', label: 'Secular One (מודגש)' },
];

export const FONT_SIZES = [
    { value: 'small', label: 'קטן' },
    { value: 'normal', label: 'רגיל' },
    { value: 'large', label: 'גדול' },
    { value: 'xlarge', label: 'ענק' },
];

// מיפוי גודל גופן ל-tailwind classes — נפרד למובייל ולדסקטופ
export const TITLE_SIZE_CLASSES = {
    small: 'text-[9px] md:text-sm',
    normal: 'text-[10px] md:text-lg',
    large: 'text-xs md:text-xl',
    xlarge: 'text-sm md:text-2xl',
};

export const DESCRIPTION_SIZE_CLASSES = {
    small: 'text-[8px] md:text-xs',
    normal: 'text-[9px] md:text-sm',
    large: 'text-[10px] md:text-base',
    xlarge: 'text-xs md:text-lg',
};