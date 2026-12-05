import { test,expect } from '@playwright/test'

test.beforeEach(async ({ request }) => {
  const response = await request.get('/calendar/integration-test')
  test.skip(response.status() === 404, '이 테스트는 개발 전용 연동 화면을 사용합니다.')
})

test('React calendar CRUD, importance, D-day, reload and two-page synchronization',async({page,context})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message))
  await page.goto('/calendar')
  const label=await page.locator('.day-cell.today').getAttribute('aria-label');const date=label!.split(',')[0]
  const cell=()=>page.locator(`.day-cell[aria-label^="${date},"]`)
  await page.getByRole('button',{name:`${date} 일정 목록`,exact:true}).click({position:{x:1,y:1}});await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'이 날짜에 일정 추가',exact:true}).click();await expect(page.locator('dialog:not([data-exiting]) input[name=date]')).toHaveValue(date)
  await page.locator('dialog:not([data-exiting]) input[name=title]').fill('중요 상담');await page.locator('dialog:not([data-exiting]) input[name=is_important]').check();await page.getByRole('button',{name:'저장하기',exact:true}).click()
  await expect(cell()).toContainText('중요 상담');await expect(page.locator('#deadlines-list')).toContainText('D-day')
  await page.getByRole('button',{name:`${date} 일정 목록`,exact:true}).click({position:{x:1,y:1}});await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'이 날짜에 일정 추가',exact:true}).click();await page.locator('dialog:not([data-exiting]) input[name=title]').fill('추가 상담');await page.getByRole('button',{name:'저장하기',exact:true}).click()
  await expect(page.locator('#day-list article')).toHaveCount(2)
  await page.locator('#add').click();await page.locator('dialog:not([data-exiting]) input[name=title]').fill('상단 버튼');await page.locator('dialog:not([data-exiting]) input[name=date]').fill('2027-01-15');await page.getByRole('button',{name:'저장하기',exact:true}).click()
  await page.reload();await expect(cell()).toContainText('중요 상담')
  const other=await context.newPage();await other.goto('/calendar/integration-test')
  await expect(other.locator('#all-list article')).toHaveCount(3)
  const important=other.locator('#all-list article').filter({hasText:'중요 상담'})
  await important.getByRole('button',{name:'수정',exact:true}).click();await other.locator('dialog:not([data-exiting]) input[name=title]').fill('수정 상담');await other.locator('dialog:not([data-exiting]) input[name=date]').fill('2027-01-01');await other.getByRole('button',{name:'저장하기',exact:true}).click()
  await expect(page.locator('#deadlines-list')).toContainText('수정 상담');await expect(page.locator('#deadlines-list')).toContainText('2027-01-01')
  const changed=other.locator('#all-list article').filter({hasText:'수정 상담'});await changed.getByRole('checkbox').check();await expect(page.locator('#deadlines-list article')).toHaveCount(0)
  await changed.getByRole('checkbox').uncheck();await expect(page.locator('#deadlines-list article')).toHaveCount(1)
  other.once('dialog',dialog=>dialog.accept());await changed.getByRole('button',{name:'삭제',exact:true}).click();await expect(page.locator('#deadlines-list article')).toHaveCount(0)
  await expect(other.locator('#all-list article')).toHaveCount(2)
  expect(errors).toEqual([])
})
test('mobile viewport, legacy data and scoped styles',async({page})=>{
  await page.setViewportSize({width:375,height:812});await page.goto('/calendar')
  await page.evaluate(()=>localStorage.setItem('closure-support.schedules.v1',JSON.stringify([{id:'legacy',title:'기존 일정',date:'2026-11-19',description:'유지',category:'admin',completed:false,createdAt:'2026-11-01Z',updatedAt:'2026-11-01Z'}])))
  await page.goto('/calendar/integration-test');await expect(page.locator('#all-list')).toContainText('기존 일정')
  await page.locator('#all-list').getByRole('button',{name:'수정',exact:true}).click();await expect(page.locator('dialog:not([data-exiting]) input[name=is_important]')).not.toBeChecked()
  await expect(page.locator('dialog:not([data-exiting])')).toBeInViewport()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.getByRole('button',{name:'취소',exact:true}).click()
  // A sibling element outside the calendar root must not receive calendar button styling.
  expect(await page.evaluate(()=>{const button=document.createElement('button');button.textContent='outside';document.body.append(button);const radius=getComputedStyle(button).borderRadius;button.remove();return radius})).not.toBe('8px')
})
