import {createClientFromRequest} from 'npm:@base44/sdk@0.8.54';
import {secrets} from 'base44:runtime';
import {yemotApiCall} from '../../shared/tzintukTasks.ts';
export default async function(req){
 const client=createClientFromRequest(req);
 const user=await client.auth.me().catch(()=>null);
 if(user?.role!=='admin')return Response.json({error:'Forbidden'},{status:403});
 return Response.json({error:'Not configured yet'},{status:503});
}