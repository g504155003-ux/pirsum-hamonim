// Keep the original request separate from the latest refinement.
export function serviceWithin(text, service){
  const source=text.trim()
  if(!source||source===service)return service
  return source+' — השירות המבוקש כעת: '+service
}

const city=/^(?:ו?מה |ו?גם |אולי |רק |אז |ובמקום |אפשר |עדיף )*(?:ו?ב)?(?:בני ברק|בית שמש|ירושלים|אלעד|אשדוד|ביתר עילית|מודיעין עילית|רמת גן|פתח תקוו?ה|חיפה|תל אביב|צפת|נתניה|אופקים|טבריה|חדרה|רכסים|לוד|חולון|רחובות|באר שבע)(?:\s|$)/
export function isRefinement(value){
  const q=value.trim().replace(/[?.!؟]+$/,'')
  if(/^(?:רק |גם )?בכל הארץ$/.test(q))return true
  return city.test(q)||/^(?:רק ב|רק מ|רק עם |רק בלי |עד \d|עדיף ב|ועד |תקציב|במחיר|לא יותר מ|עם משלוח|כולל משלוח|בלי |ללא |למחר|להיום|ביום |ליום |במקום זה ב|באזור |לפי שעה|לשעה|בכל הארץ|גם ב)/.test(q)
}
export function refine(previous, text){
  const q=text.trim()
  if(!previous||!isRefinement(q))return q
  const delimiter=' — עדכון: '
  const parts=previous.split(delimiter)
  let base=parts.shift()
  if(/^(?:רק |גם )?בכל הארץ$/.test(q)){
    const removeCity=value=>value.replace(/(?:^|\s)(?:רק )?[במל]?(?:בני ברק|בית שמש|ירושלים|אלעד|אשדוד|ביתר עילית|מודיעין עילית|רמת גן|פתח תקוו?ה|חיפה|צפת|תל אביב|אופקים|נתניה|טבריה|חדרה|רכסים|לוד|חולון|רחובות|באר שבע)(?=\s|$|[?.!])/g,' ').trim()
    base=removeCity(base)
    for(let i=0;i<parts.length;i++)parts[i]=removeCity(parts[i])
  }
  const all=[...parts,q].filter((s,i,a)=>s&&a.lastIndexOf(s)===i)

  return [base,...all].join(delimiter)
}

export function compareOrDiscuss(q){
  return /^(?:שלום$|תודה$|כן$|לא$|מי מהם|מי הכי|ספר לי|תן לי עוד|תראה לי עוד|עוד |איך מגיעים|אפשר לקבל|שלח|מה ההבדל|אילו מהם|מה המחיר|טלפון|תשווה|פרטים|מה הכתובת|איך יוצרים קשר)/.test(q.trim())
}
export function shouldGuide(situation, text){
  if(!situation || (isServiceRequest(text) && !/רוצה להוציא ספר/.test(text)))return false
  // Vague planning requests should get suggestions; explicit jobs go straight to search.
  return !/(?:צריך|צריכ|מחפש|רוצה (?!להוציא ספר)|רוצים (?!להוציא ספר)|דרוש|עזרה ב|צלם|צילום|צילומים|קייטרינג|תזמור|קלידן|חשמלאי|ניקיון|ניקוי|אינסטל|הזמנ|מגשי|עיצוב|שיפוצניק|צבעי|מוביל|מי יכול|איפה|מצבר|חשמל|פרחים|שולחנות|הסעות|מוזיקה|מוסיקה|אולם|קונדיטור|מתנות|מגנט|עימוד|כריכ|עריכ|חשבונ|אתר|בניית|הובלה|בעל מקצוע)/.test(text)
}

// Distinguish a fresh request from questions referring to the displayed cards.
export function isServiceRequest(text){
  if(/(?:^| )(?:אותו|אותם|איתם|איתו|מהם|אליהם|אליו|הראשון|השני|השלישי|שלו|שלהם)(?= |[?.!]|$)/.test(text))return false
  return /(?:מחפש|צריך|צריכ|תמצא|תמצאי|איך מחלקים|איפה מוכר|איפה שוכר|מי יכול|רוצה לקנות|אני רוצה|אני מבקש|מעוניי|היכן ניתן|איפה (?:אפשר|ניתן|משיגים|קונים|מזמינים)|מי (?:מספק|מציע|משכיר|מוכר|נותן שירות)|זקוק ל)/.test(text)
}
