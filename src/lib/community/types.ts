export const CATEGORIES={sale:'판매',buy:'구매',qa:'Q&A',free:'자유게시판'} as const
export type Category=keyof typeof CATEGORIES
export interface User {id:string;name:string}
export interface PostInput {category:Category;title:string;body:string;images:string[]}
export interface Post extends PostInput {id:string;author:User;status:'open'|'closed'|null;createdAt:string;updatedAt:string}
export interface Comment {id:string;postId:string;author:User;body:string;createdAt:string}
export interface Database {posts:Post[];comments:Comment[]}
export interface Repository {
  read():Promise<Database>
  /** Implement with a real DB transaction in the shared backend. */
  transaction<T>(action:(db:Database)=>T):Promise<T>
}
/** draftId: 물품 정리 품목 ID (DB 모드에서 글의 disposal_draft_id로 저장, 2026-12-03 추가 — 없어도 된다) */
export interface SaleDraft {version:1;title:string;body:string;images:string[];draftId?:string}
export class CommunityError extends Error {status:number;constructor(message:string,status=400){super(message);this.status=status}}
