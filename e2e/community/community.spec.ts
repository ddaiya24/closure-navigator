import {test,expect} from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/community')
  await expect(page.getByText('이 브라우저에 저장된 예시 게시글을 볼 수 있어요.')).toBeVisible()
  test.skip(await page.getByLabel('체험 상태').count() === 0, '이 테스트는 개발 전용 로컬 체험 사용자를 사용합니다.')
})
test('write, filter, body search, detail, Q&A answer, owner edit/delete and trade close',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/community');await page.getByRole('link',{name:'글쓰기'}).click();await expect(page.getByRole('button',{name:'등록',exact:true})).toBeDisabled()
 await page.getByLabel('체험 상태').selectOption('demo-a');await page.getByLabel('게시판 선택').selectOption('qa');await page.getByLabel('제목',{exact:true}).fill('폐업 절차 질문');await page.getByLabel('본문',{exact:true}).fill('보증금 반환이 궁금합니다');await page.getByRole('button',{name:'등록',exact:true}).click()
 await expect(page.getByRole('heading',{name:'폐업 절차 질문'})).toBeVisible();await page.getByLabel('체험 상태').selectOption('demo-b');await expect(page.getByRole('link',{name:'수정',exact:true})).toHaveCount(0)
 await page.getByLabel('답변 내용').fill('계약서를 확인해보세요');await page.getByRole('button',{name:'답변 등록'}).click();await expect(page.getByText('계약서를 확인해보세요')).toBeVisible()
 await page.getByLabel('체험 상태').selectOption('demo-a');await page.getByRole('link',{name:'수정',exact:true}).click();await page.getByLabel('제목',{exact:true}).fill('수정한 질문');await page.getByRole('button',{name:'수정 저장'}).click();await expect(page.getByRole('heading',{name:'수정한 질문'})).toBeVisible()
 await page.getByRole('link',{name:'목록으로'}).click();await page.getByLabel('제목과 본문 검색').fill('보증금');await expect(page.getByRole('heading',{name:'수정한 질문'})).toBeVisible();await page.getByRole('tab',{name:'판매',exact:true}).click();await expect(page.getByText('검색 결과가 없어요')).toBeVisible()
 await page.getByRole('link',{name:'글쓰기'}).click();await page.getByLabel('제목',{exact:true}).fill('테이블 판매');await page.getByLabel('본문',{exact:true}).fill('테이블 상태 좋음');await page.getByRole('button',{name:'등록',exact:true}).click();await expect(page.getByText('거래 중',{exact:true})).toBeVisible();await page.getByRole('button',{name:'거래 마감'}).click();await expect(page.getByText('마감',{exact:true})).toBeVisible();await page.reload();await expect(page.getByText('마감',{exact:true})).toBeVisible()
 page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'삭제',exact:true}).click();await expect(page).toHaveURL(/\/community$/);await expect(page.getByRole('heading',{name:'테이블 판매'})).toHaveCount(0);expect(errors).toEqual([])
})
test('photo draft never publishes until confirmation, mobile and unavailable API',async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.goto('/community');await page.evaluate(()=>localStorage.setItem('closure-navigator:community-sale-draft:v1',JSON.stringify({version:1,title:'사진 초안 냉장고',body:'사진 모듈 설명',images:['https://example.com/photo.jpg']})))
 await page.goto('/community/new?draft=photo');await expect(page.getByLabel('제목',{exact:true})).toHaveValue('사진 초안 냉장고');expect(await page.evaluate(()=>localStorage.getItem('closure-navigator:community-preview:v1'))).toBeNull();await expect(page.getByAltText('판매글 초안 사진')).toHaveAttribute('src','https://example.com/photo.jpg')
 await page.getByLabel('체험 상태').selectOption('demo-a');await page.getByRole('button',{name:'등록',exact:true}).click();await expect(page.getByRole('heading',{name:'사진 초안 냉장고'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await page.evaluate(()=>localStorage.getItem('closure-navigator:community-sale-draft:v1'))).toBeNull()
 const response=await page.request.post('/api/community/posts',{data:{title:'forged',authorId:'a'}});expect(response.status()).toBe(503)
})
