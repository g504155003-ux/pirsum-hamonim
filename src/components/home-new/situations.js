// The situations offered by the second home banner. Only services that return results from the site search are listed.
export const SITUATIONS = [
    {
        key: 'simcha',
        label: 'עושים שמחה',
        // a story about the visitor's own plans; a plain service search ("צלם לחתונה") must not match
        match: /מחתנ|מתחתנ|(עושים|עושה|מתכננים|מתכננת|לקראת|יש לנו)\s.*(חתונה|אירוסין|וורט|בר[ -]?מצו|בת[ -]?מצו|ברית|שמחה)/,
        services: [
            ['קייטרינג', 'קייטרינג'], ['צלם', 'צלם'], ['עיצוב', 'עיצוב אירועים'], ['הזמנות', 'הזמנות לאירוע'],
            ['איפור', 'איפור לכלה'], ['שמלות', 'שמלות ערב'], ['פאות', 'פאות'], ['תזמורת', 'תזמורת'],
        ],
    },
    {
        key: 'shiputz',
        label: 'משפצים',
        match: /משפצ|(עושים|מתכננים|לקראת)\s.*שיפוץ/,
        services: [['מטבחים', 'מטבחים'], ['שיפוצים', 'קבלן שיפוצים'], ['צבע', 'צבעי'], ['חשמל', 'חשמלאי']],
    },
    {
        key: 'chagim',
        label: 'לקראת החגים',
        match: /(לקראת|מתכוננים|מתכוננת)\s.*(חג|פסח|פורים|ראש השנה|סוכות|חנוכה|שבועות)/,
        services: [['מתנות', 'מתנות לחגים'], ['מגשי אירוח', 'מגשי אירוח']],
    },
];

export const findSituation = (text) => SITUATIONS.find((s) => s.match.test(text));
