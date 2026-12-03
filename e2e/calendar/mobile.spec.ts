import {test,expect} from '@playwright/test'
// 2026-12-03: 대화상자가 닫힐 때 0.2초 닫힘 효과(data-exiting) 동안 DOM에 남으므로, 대화상자 선택은 닫히는 중인 것을 뺀다
async function seed(page:import('@playwright/test').Page){
 await page.goto('/calendar');const date=(await page.locator('.day-cell.today').getAttribute('aria-label'))!.split(',')[0]
 await page.evaluate(date=>localStorage.setItem('closure-support.schedules.v1',JSON.stringify(['가 첫 일정','나 두 번째','다 세 번째'].map((title,i)=>({id:`mobile-${i}`,title,date,description:`상세 메모 ${i}`,category:'other',completed:false,is_important:false,createdAt:'2026-11-01T00:00:00Z',updatedAt:'2026-11-01T00:00:00Z'})))),date)
 await page.reload();await expect(page.locator('.day-cell.today .event-chip')).toHaveCount(2);return date
}
test.describe('375px touch interaction',()=>{
 test.use({viewport:{width:375,height:812},isMobile:true,hasTouch:true})
 test('personal titles, more, checkbox, blank area and add buttons do not cross-trigger',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));const date=await seed(page)
  await page.locator('.day-cell.today').getByRole('button',{name:'가 첫 일정 상세보기',exact:true}).tap()
  await expect(page.getByRole('dialog',{name:'일정 상세'})).toBeVisible();await expect(page.locator('dialog:not([data-exiting])')).toContainText('상세 메모 0');await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).not.toBeChecked();await expect(page.locator('dialog:not([data-exiting]) input[name=title]')).toHaveCount(0)
  await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'닫기',exact:true}).last().tap()
  await page.locator('.day-cell.today .more').tap();await expect(page.locator('dialog:not([data-exiting]) .date-dialog-list article')).toHaveCount(3);await expect(page.locator('dialog:not([data-exiting]) input[name=title]')).toHaveCount(0)
  await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'다 세 번째 상세보기',exact:true}).tap();await expect(page.getByRole('dialog',{name:'일정 상세'})).toContainText('상세 메모 2');await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).not.toBeChecked()
  await page.locator('dialog:not([data-exiting]) input[type=checkbox]').tap();await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).toBeChecked()
  const values=await page.evaluate(()=>JSON.parse(localStorage.getItem('closure-support.schedules.v1')!) as {id:string;completed:boolean}[]);expect(values.filter(value=>value.completed).map(value=>value.id)).toEqual(['mobile-2'])
  await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'닫기',exact:true}).last().tap();await expect(page.locator('dialog:not([data-exiting]) .date-dialog-list article')).toHaveCount(3)
  await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'이 날짜에 일정 추가',exact:true}).tap();await expect(page.getByRole('dialog',{name:'새 일정 등록'})).toBeVisible();await expect(page.locator('dialog:not([data-exiting]) input[name=date]')).toHaveValue(date);await page.getByRole('button',{name:'취소',exact:true}).tap()
  await page.getByRole('button',{name:`${date} 일정 목록`,exact:true}).tap({position:{x:1,y:1}});await expect(page.locator('dialog:not([data-exiting]) .date-dialog-list article')).toHaveCount(3);await page.keyboard.press('Escape')
  // Inline date list titles also open detail without changing completion.
  await page.locator('#day-list').getByRole('button',{name:'나 두 번째 상세보기',exact:true}).tap();await expect(page.getByRole('dialog',{name:'일정 상세'})).toContainText('상세 메모 1');await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).not.toBeChecked();await page.keyboard.press('Escape')
  await page.locator('#add').tap();await expect(page.getByRole('dialog',{name:'새 일정 등록'})).toBeVisible();await expect(page.locator('dialog:not([data-exiting]) input[name=date]')).toHaveValue(date)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([])
 })
 test('roadmap title/detail/checkbox sync at 375px with three or more same-day schedules',async({page,context})=>{
  // 2026-11-25 메인 앱으로 옮기면서 실제 로드맵과 같은 앱이 되어 항상 실행한다 (예전: 팀 스냅샷 검증 때만)
  await page.goto('/calendar')
  const diagnosis={industry:'restaurant',isLicensedIndustry:true,businessType:'individual',taxType:'general',closureDate:'2026-12-25',isLeased:true,leaseEndDate:'2027-05-25',leaseNoticeMonths:2,operatingYears:4,employeeCount:2,hasEmployees:true,enrolledPrograms:{yellowUmbrella:true,selfEmployedInsurance:false},afterPlan:'reemployment',storeType:'store',closureStatus:'decided'}
  await page.evaluate(d=>{localStorage.setItem('closure-navigator:diagnosis:v1',JSON.stringify(d));localStorage.setItem('closure-support.schedules.v1',JSON.stringify(['하 개인 A','하 개인 B'].map((title,i)=>({id:`p-${i}`,title,date:'2026-12-28',description:'개인 메모',category:'other',completed:false,is_important:false,createdAt:'2026-11-01T00:00:00Z',updatedAt:'2026-11-01T00:00:00Z'}))))},diagnosis);await page.reload()
  const roadmap=await context.newPage();await roadmap.goto('/roadmap#rm-item-report.business-closure');const original=roadmap.locator('[id="rm-item-report.business-closure"]');await expect(original).toBeVisible()
  while(!(await page.locator('.month-controls h2').innerText()).includes('2026년 12월')){const [y,m]=(await page.locator('.month-controls h2').innerText()).match(/\d+/g)!.map(Number);await page.getByRole('button',{name:y*12+m<2026*12+12?'다음 달':'이전 달',exact:true}).tap()}
  const day=page.locator('.day-cell[aria-label^="2026-12-28,"]');const title=await original.locator('.rm-item__title').innerText();await day.getByRole('button',{name:`${title} 상세보기`,exact:true}).tap();await expect(page.getByRole('dialog',{name:'일정 상세'})).toBeVisible();await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).not.toBeChecked();await expect(original).toHaveClass(/rm-item--todo/);await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'닫기',exact:true}).last().tap();await day.locator('.more').tap();expect(await page.locator('dialog:not([data-exiting]) .date-dialog-list article').count()).toBeGreaterThanOrEqual(3)
  const imported=()=>page.locator('dialog:not([data-exiting]) [data-schedule-id="report.business-closure"]')
  await imported().getByRole('button',{name:/상세보기$/}).tap();await expect(page.getByRole('dialog',{name:'일정 상세'})).toBeVisible();await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).not.toBeChecked();await expect(original).toHaveClass(/rm-item--todo/)
  await page.locator('dialog:not([data-exiting]) input[type=checkbox]').tap();await expect(original).toHaveClass(/rm-item--done/)
  await original.getByRole('checkbox').click();await expect(original).toHaveClass(/rm-item--todo/);await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).not.toBeChecked()
  await original.getByRole('checkbox').click();await expect(original).toHaveClass(/rm-item--done/);await expect(page.locator('dialog:not([data-exiting]) input[type=checkbox]')).toBeChecked();await page.locator('dialog:not([data-exiting]) input[type=checkbox]').tap();await expect(original).toHaveClass(/rm-item--todo/)
  await page.locator('dialog:not([data-exiting])').getByRole('button',{name:'닫기',exact:true}).last().tap();await expect(page.locator('dialog:not([data-exiting]) .date-dialog-list')).toBeVisible();await page.keyboard.press('Escape')
  await page.locator('#day-list [data-schedule-id="report.business-closure"]').getByRole('button',{name:/상세보기$/}).tap();await expect(page.getByRole('dialog',{name:'일정 상세'})).toBeVisible();await expect(original).toHaveClass(/rm-item--todo/)
  expect((await page.evaluate(()=>JSON.parse(localStorage.getItem('closure-support.schedules.v1')!))).length).toBe(2)
 })
})
test('desktop hover and keyboard focus show summary, clicking opens same detail',async({page})=>{
 await page.setViewportSize({width:1280,height:900});await seed(page)
 const event=page.locator('.day-cell.today').getByRole('button',{name:'가 첫 일정 상세보기',exact:true})
 await event.hover();await expect(page.getByRole('tooltip')).toContainText('상세 메모 0');await expect(page.getByRole('tooltip')).toBeInViewport();await expect(page.locator('dialog:not([data-exiting])')).toHaveCount(0)
 await event.click();await expect(page.getByRole('dialog',{name:'일정 상세'})).toContainText('상세 메모 0');await page.keyboard.press('Escape')
 await event.focus();await expect(page.getByRole('tooltip')).toBeVisible();await page.keyboard.press('Enter');await expect(page.getByRole('dialog',{name:'일정 상세'})).toBeVisible()
})
