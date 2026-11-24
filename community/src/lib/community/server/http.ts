import {CommunityError} from '../types'
import type {Repository,User} from '../types'
import {createCommunityService} from '../service'
export interface ServerBindings {repository:Repository;getUser:(request:Request)=>Promise<User|null>}
/** getUser must validate the team's server session, never a body/header-supplied author ID. */
export function createCommunityHandler(bindings:ServerBindings|null){return async(request:Request)=>{
  if(!bindings)return Response.json({error:'공통 로그인과 DB가 연결되지 않았습니다. 현재 화면은 로컬 체험 모드입니다.'},{status:503})
  try{
    const path=new URL(request.url).pathname.split('/api/community/')[1]?.split('/')??[]
    const service=createCommunityService(bindings.repository);const [collection,id,action]=path
    if(collection!=='posts')return Response.json({error:'Not found'},{status:404})
    if(request.method==='GET'&&!id){const url=new URL(request.url);return Response.json(await service.list(url.searchParams.get('category')??'all',url.searchParams.get('q')??''))}
    if(request.method==='GET'&&id&&!action)return Response.json(await service.detail(id))
    const user=await bindings.getUser(request)
    if(request.method==='POST'&&!id)return Response.json(await service.create(user,await request.json()),{status:201})
    if(request.method==='PATCH'&&id&&!action)return Response.json(await service.update(user,id,await request.json()))
    if(request.method==='DELETE'&&id&&!action){await service.remove(user,id);return new Response(null,{status:204})}
    if(request.method==='POST'&&action==='close')return Response.json(await service.close(user,id))
    if(request.method==='POST'&&action==='comments'){const body=await request.json();return Response.json(await service.comment(user,id,body.body),{status:201})}
    return Response.json({error:'Not found'},{status:404})
  }catch(error){return Response.json({error:error instanceof CommunityError?error.message:'요청을 처리할 수 없습니다.'},{status:error instanceof CommunityError?error.status:error instanceof SyntaxError?400:500})}
}}
