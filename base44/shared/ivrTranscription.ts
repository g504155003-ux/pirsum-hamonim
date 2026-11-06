import { secrets } from 'base44:runtime';
export async function transcribeIvrRecording(api,path){
 const key=secrets.get('YEMOT_API_KEY');
 const r=await fetch('https://www.call2all.co.il/ym/api/DownloadFile',{
  method:'POST',headers:{Authorization:key,'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({path:'ivr2:'+path}),signal:AbortSignal.timeout(18000)});
 if(!r.ok)throw Error('Voice download failed');
 const bytes=await r.arrayBuffer();
 if(bytes.byteLength<800||bytes.byteLength>5000000)throw Error('Voice size invalid');
 const upload=await api.integrations.Core.UploadPrivateFile({file:new File([bytes],'voice.wav',{type:'audio/wav'})});
 const url=await api.integrations.Core.CreateFileSignedUrl({file_uri:upload.file_uri,expires_in:300});
 const result=await api.integrations.Core.TranscribeAudio({audio_url:url.signed_url});
 return String(typeof result==='string'?result:result?.transcript||'').trim().slice(0,400);
}
