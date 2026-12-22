import {normalize} from '../../shared/businessSearch.js'

// Judge coverage by credible alternatives outside the current results, not by a fixed minimum.
export function coverage({ranked,question,docs,query,city,notes,related}){
  if(!ranked.length)return {can_expand:!question,reason:question?'clarify':'empty'}
  const q=normalize(query)
  const count=q.match(/(?:^| )(?:תן לי |הצג |מחפש )?([1-9]|1\d|20) (?:עסקים|ספקים|אפשרויות|מקומות|הצעות)(?: |$)/)
  const goal=count?Number(count[1]):0
  if(ranked.length>=Math.max(goal,4)||goal&&ranked.length>=goal)return {can_expand:false}
  const ids=new Set(ranked.map(x=>x.id))
  const top=docs.find(d=>d.item.id===ranked[0].id)
  const alternatives=docs.filter(d=>!ids.has(d.item.id)&&d.score>=Math.max(13,(top?.score||0)*0.58))
  const narrow=!!city||notes.length>0||/(?:בלי |למעט |לא |ללא |רק |סושי |אופטי|גילוף|דווקא|במיוחד|ספציפי)/.test(q)
  const broad=!narrow&&(q.split(' ').length<=5||related.length>0)
  const enough=ranked[0].relevance>=94&&(!broad||!alternatives.length)
  const missing=goal>ranked.length||(!enough&&broad&&alternatives.length>=2&&ranked.length<3)
  return {can_expand:missing,reason:missing?'coverage':'sufficient'}
}

export function alternate(query,related){
  const terms=related.filter(x=>!normalize(query).split(' ').includes(x)).slice(0,5)
  const prefix=terms.length?'שירות מבוקש במילים קרובות — '+terms.join(' '):'איזה בעל מקצוע או שירות נותן מענה לבקשה הבאה'
  return query.length+prefix.length+3<=350?prefix+' — '+query:query.slice(0,350)
}


// Require evidence of the requested action in addition to the general industry.
export function refineOffers(query, docs) {
  const q=normalize(query)
  const parcel=/חביל/.test(q)&&/להעביר|לשלוח|שילוח|משלוח|שליחות/.test(q)&&!/נופש|חבילות תקשורת|גלישה/.test(q)
  const stay=/דיר[הת]/.test(q)&&/שבת|בחג|לחג|סוף השבוע/.test(q)
  const photo=/^(?:מחפש |צריך )?(?:צלם|צילום) ל?(?:בר מצווה|בר מצוה|בת מצווה|בת מצוה|אירוע|חתונה)$/.test(q)
  const rules=[
    [/(?:עיצוב[י]?|סידור[י]?|מגש[י]?) פירות|מגשי פרות/,/(?:עיצוב[י]?|סידור[י]?|מגש[י]?) פ[י]?רות(?! ברים)|פ[י]?רות מעוצב/],
    [/פטיפור/,/פטיפור|פטי פור/],
    [/גינגל/,/גינגל|כתיבת (?:שיר|מילים|המנו)|כותב[ת]? שיר/],
    [/כתם.{0,20}שטיח|ניקוי.{0,20}שטיח/,/שטיח/],
    [/אנושי.{0,20}טלפו|יענו לטלפון/,/מענה|טלפונ|טלמרקטינג|מזכירות/],
    [/פנסי/,/פנסי/],
    [/תוכנה.{0,30}משימות|מטלות.{0,25}תוכנה/,/ניהול משימות|מטלות|משימות ומעקב|מעקב משימות|משימות ופרויקטים/],
    [/מחלקים חדר.{0,25}בלי לבנות/,/אקורדיון|מחיצ|מתקפל/],
    [/הדמיה אדריכלית|הדמיות אדריכליות|דירה.{0,25}תלת מ/,/הדמיות|שירותי הדמיה|יצירת הדמיה|רינדור|המחשה אדריכלית/],
  ]
  const required=rules.filter(([re])=>re.test(q)).map(([,proof])=>proof)
  if(parcel)required.push(/שליחויות|שילוח|משלוחי חבילות|חבילות.{0,25}יעד/)
  const eligible=docs.filter(d=>d.exact||required.every(re=>re.test(d.body)))
  for(const d of eligible){
    if(stay){
      const evidence=d.body.replaceAll('דירות להשכרה ונופש','')
      const short=/שבת|(?:^| )[בל]?חג(?:ים)?(?: |$)|נופש|צימר|ללילה|לכמה ימים|לימים ספורים|טווח קצר/.test(evidence)
      d.priority=/דיר/.test(evidence)&&/(?:^| )ל(?:שבת|חג)(?:ות|ים)?(?: |$)/.test(evidence)?3:short&&/דיר/.test(d.body)?2:short?1:0
    }
    if(photo&&/צילום אירוע|צילומי אירוע|צילום תמונות/.test(d.body))d.specialist=true
  }
  return {docs:stay?eligible.filter(d=>d.exact||d.priority):eligible,
    hint:parcel?' A package to be sent to a customer means a physical parcel. Include local couriers serving the requested area. ':''}
}
