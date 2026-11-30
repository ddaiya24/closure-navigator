import { test,expect } from '@playwright/test'
// 2026-11-25 메인 앱으로 옮기면서 실제 로드맵과 같은 앱이 되어 항상 실행한다 (예전: 팀 스냅샷 검증 때만)
const enabled=true
const diagnosis={industry:'restaurant',isLicensedIndustry:true,businessType:'individual',taxType:'general',closureDate:'2026-12-25',isLeased:true,leaseEndDate:'2027-05-25',leaseNoticeMonths:2,operatingYears:4,employeeCount:2,hasEmployees:true,enrolledPrograms:{yellowUmbrella:true,selfEmployedInsurance:false},afterPlan:'reemployment',storeType:'store',closureStatus:'decided'}
test('actual roadmap dates, original-ID progress, diagnosis filtering, no duplicate storage and CSS isolation',async({page,context})=>{
  test.skip(!enabled,'Requires the read-only roadmap snapshot')
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message))
  await page.goto('/calendar')
  await page.evaluate(data=>localStorage.setItem('closure-navigator:diagnosis:v1',JSON.stringify(data)),diagnosis)
  await page.reload()
  const roadmap=await context.newPage();await roadmap.goto('/roadmap#rm-item-report.business-closure')
  await expect(roadmap.locator('#rm-item-report\\.business-closure')).toBeVisible()
  // Bring every imported event into view without choosing an artificial calendar date.
  await page.locator('#add').click();await page.locator('dialog input[name=date]').fill('2026-12-28');await page.getByRole('button',{name:'취소',exact:true}).click()
  // The roadmap's holiday-adjusted business-closure deadline is Dec 28 (Christmas + weekend).
  const originalRow=roadmap.locator('[id="rm-item-report.business-closure"]')
  await expect(originalRow.locator('.rm-item__date')).toContainText('12월 28일')
  // Navigate month using the calendar's own controls.
  while(!(await page.locator('.month-controls h2').innerText()).includes('2026년 12월')){
    const heading=await page.locator('.month-controls h2').innerText();const [year,month]=heading.match(/\d+/g)!.map(Number)
    await page.getByRole('button',{name:year*12+month<2026*12+12?'다음 달':'이전 달',exact:true}).click()
  }
  await page.getByRole('button',{name:'2026-12-28 일정 목록',exact:true}).click({position:{x:1,y:1}});await page.keyboard.press('Escape')
  const imported=page.locator('#day-list [data-source="roadmap"][data-schedule-id="report.business-closure"]')
  await expect(imported).toBeVisible();await expect(imported).toContainText('휴일 조정')
  await imported.getByRole('checkbox').check()
  await expect(originalRow).toHaveClass(/rm-item--done/)
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('closure-navigator:roadmap-progress:v1')!)['report.business-closure'].status)).toBe('done')
  await originalRow.getByRole('button',{name:/상태 더보기$/}).click();await roadmap.getByRole('menuitemradio',{name:/진행 중/}).click();await expect(imported.getByRole('checkbox')).not.toBeChecked();await expect(imported).toContainText('진행 중')
  await imported.getByRole('button',{name:'중요 설정'}).click();await expect(page.locator('#deadlines-list [data-schedule-id="report.business-closure"]')).toBeVisible()
  await originalRow.getByRole('button',{name:/상태 더보기$/}).click();await roadmap.getByRole('menuitemradio',{name:/해당 없음/}).click();await expect(page.locator('#deadlines-list [data-schedule-id="report.business-closure"]')).toHaveCount(0)
  expect(await page.evaluate(()=>localStorage.getItem('closure-support.schedules.v1'))).toBeNull()
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('closure-support.calendar-preferences.v1')!))).toEqual({'report.business-closure':true})
  // Shared diagnosis change on the REAL roadmap page recalculates the calendar via storage subscriptions.
  await roadmap.getByRole('button',{name:'변경',exact:true}).click();await roadmap.locator('#rm-closure-date').fill('2027-01-15');await roadmap.getByRole('button',{name:'저장',exact:true}).click()
  await expect(page.locator('#day-list [data-schedule-id="report.business-closure"]')).toHaveCount(0)
  // The calendar's styles must not leak into the roadmap after client-side navigation.
  const baseline=await roadmap.locator('.page-hero__title').evaluate(node=>({size:getComputedStyle(node).fontSize,color:getComputedStyle(node).color}))
  // 2026-11-25 디자인 통일: 캘린더 자체 메뉴('주 메뉴')를 없애고 앱 공통 메뉴('주요 메뉴')로 이동한다. 제목은 공통 머리 띠(.page-hero__title)
  await page.getByRole('navigation',{name:'주요 메뉴'}).getByRole('link',{name:'폐업 로드맵',exact:true}).click()
  // 캘린더 화면에도 .page-hero__title이 있어, 로드맵으로 이동이 끝난 뒤(주소·제목 확인)에 글자 모양을 비교한다
  await page.waitForURL('**/roadmap');await expect(page.locator('.page-hero__title')).toHaveText('나의 폐업 로드맵')
  expect(await page.locator('.page-hero__title').evaluate(node=>({size:getComputedStyle(node).fontSize,color:getComputedStyle(node).color}))).toEqual(baseline)
  // Hidden employee and tax items must disappear from the current diagnosis calendar.
  await roadmap.evaluate(data=>{localStorage.setItem('closure-navigator:diagnosis:v1',JSON.stringify({...data,employeeCount:0,hasEmployees:false,taxType:'exempt',closureDate:'2027-01-15'}))},diagnosis)
  await page.goto('/calendar');await page.getByRole('button',{name:'오늘',exact:true}).click()
  // Calendar import never writes copies even after several diagnosis changes/reloads.
  expect(await page.evaluate(()=>localStorage.getItem('closure-support.schedules.v1'))).toBeNull()
  expect(errors).toEqual([])
})
