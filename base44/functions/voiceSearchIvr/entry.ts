// IVR voice search prototype.
export default async function(req) {
  return new Response('id_list_message=t-חיפוש העסקים בהקמה', {headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
