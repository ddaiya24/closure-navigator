import {test,expect} from '@playwright/test'

test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.title.startsWith('corrupt rows')) return
  await page.goto('/community')
  await expect(page.getByText('이 브라우저에 저장된 예시 게시글을 볼 수 있어요.')).toBeVisible()
  test.skip(await page.getByLabel('체험 상태').count() === 0, '이 테스트는 개발 전용 로컬 체험 사용자를 사용합니다.')
})
const key='closure-navigator:community-preview:v1'
const draftKey='closure-navigator:community-sale-draft:v1'
async function draft(page:import('@playwright/test').Page){
 await page.goto('/community');await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,title:'회귀 테스트 초안',body:'입력 보존 본문',images:['https://example.com/old.jpg']})),draftKey)
 await page.goto('/community/new?draft=photo');await page.getByLabel('체험 상태').selectOption('demo-a')
}
test('photo preview always matches current URLs including edits and clearing',async({page})=>{
 await draft(page);const photos=page.getByAltText('판매글 초안 사진')
 await expect(photos).toHaveAttribute('src','https://example.com/old.jpg')
 await page.getByRole('textbox',{name:'사진 주소 (선택)',exact:true}).fill('https://example.com/new.jpg\nhttps://example.com/second.jpg')
 await expect(photos).toHaveCount(2);await expect(photos.nth(0)).toHaveAttribute('src','https://example.com/new.jpg')
 await expect(photos.nth(1)).toHaveAttribute('src','https://example.com/second.jpg')
 await page.getByRole('textbox',{name:'사진 주소 (선택)',exact:true}).fill('');await expect(photos).toHaveCount(0)
 await page.getByRole('button',{name:'등록',exact:true}).click();await expect(page.getByRole('heading',{name:'회귀 테스트 초안'})).toBeVisible()
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).posts[0].images,key)).toEqual([])
 // Existing post editor also previews the current URLs and saves exactly those values.
 await page.getByRole('link',{name:'수정',exact:true}).click();await page.getByRole('textbox',{name:'사진 주소 (선택)',exact:true}).fill('https://example.com/edited.jpg')
 await expect(page.getByAltText('게시글 사진 미리보기')).toHaveAttribute('src','https://example.com/edited.jpg')
 await page.getByRole('button',{name:'수정 저장'}).click();await expect(page.getByAltText('게시글 첨부 사진')).toHaveAttribute('src','https://example.com/edited.jpg')
})
test('successful post leaves editor exactly once even when draft cleanup throws',async({page})=>{
 await draft(page);await page.evaluate(key=>{const remove=Storage.prototype.removeItem;Storage.prototype.removeItem=function(name){if(name===key)throw new Error('draft cleanup failed');return remove.call(this,name)}},draftKey)
 await page.getByRole('button',{name:'등록',exact:true}).dblclick()
 await expect(page.getByRole('heading',{name:'회귀 테스트 초안'})).toBeVisible();await expect(page).not.toHaveURL(/\/new/)
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).posts.length,key)).toBe(1)
 await expect(page.locator('p[role=alert]')).toHaveCount(0)
 await page.goBack();await expect(page).not.toHaveURL(/\/new/)
})
test('failed post write preserves all inputs and draft, then retry creates one post',async({page})=>{
 await draft(page)
 await page.evaluate(key=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(name,value){if(name===key&&(window as unknown as {rejectSave:boolean}).rejectSave)throw new Error('post save failed');return set.call(this,name,value)};(window as unknown as {rejectSave:boolean}).rejectSave=true},key)
 await page.getByRole('button',{name:'등록',exact:true}).click();await expect(page.locator('p[role=alert]')).toHaveText('post save failed')
 await expect(page).toHaveURL(/\/new\?draft=photo/);await expect(page.getByLabel('제목',{exact:true})).toHaveValue('회귀 테스트 초안');await expect(page.getByRole('textbox',{name:'본문',exact:true})).toHaveValue('입력 보존 본문')
 await expect(page.getByRole('textbox',{name:'사진 주소 (선택)',exact:true})).toHaveValue('https://example.com/old.jpg')
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBeNull();expect(await page.evaluate(key=>localStorage.getItem(key),draftKey)).not.toBeNull()
 await page.evaluate(()=>{(window as unknown as {rejectSave:boolean}).rejectSave=false});await page.getByRole('button',{name:'등록',exact:true}).click()
 await expect(page.getByRole('heading',{name:'회귀 테스트 초안'})).toBeVisible();expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).posts.length,key)).toBe(1)
})
test('corrupt rows are skipped with notice, valid list/comments stay visible and raw storage is preserved',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/community')
 const value={posts:[{}, {id:'valid',category:'qa',title:'살아 있는 정상 글',body:'정상 본문',images:[],author:{id:'demo-a',name:'체험 사용자 A'},status:null,createdAt:'2026-11-23T00:00:00Z',updatedAt:'2026-11-23T00:00:00Z'}],comments:[{}, {id:'comment',postId:'valid',body:'살아 있는 정상 답변',author:{id:'demo-b',name:'체험 사용자 B'},createdAt:'2026-11-23T00:00:00Z'}]}
 const raw=JSON.stringify(value);await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw});await page.reload()
 await expect(page.getByRole('heading',{name:'살아 있는 정상 글'})).toBeVisible();await expect(page.getByText(/손상되었거나 연결할 수 없는 저장 항목 2개/)).toBeVisible()
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(raw)
 await page.getByRole('link').filter({hasText:'살아 있는 정상 글'}).click();await expect(page.getByText('살아 있는 정상 답변')).toBeVisible();await expect(page.getByText(/저장 항목 2개/)).toBeVisible()
 await page.reload();await expect(page.getByText('살아 있는 정상 답변')).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(raw);expect(errors).toEqual([])
})
