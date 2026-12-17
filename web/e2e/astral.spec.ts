import { expect, test } from '@playwright/test'
import { walkable } from '../src/walk'

test('continuous routes and edges', () => {
  for (let i = -55; i <= 375; i++) expect(walkable(0, i/10)).toBeTruthy()
  for (const sign of [-1,1]) {
    for (let i=0;i<=220;i++){
      expect(walkable(sign*i/10,6)).toBeTruthy()
      if(i>=52) expect(walkable(sign*i/10,-12)).toBeTruthy()
    }
    for(let i=-120;i<=60;i++) expect(walkable(sign*22,i/10)).toBeTruthy()
  }
  for (const [x,z] of [[3,25],[0,40],[0,-12],[13,0],[22,-18]]) expect(walkable(x,z)).toBeFalsy()
})

test('astral tour',async ({page})=>{
  const errors:string[]=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.emulateMedia({ reducedMotion:'reduce' })
  await page.goto('./')
  const canvas=page.locator('canvas')
  await expect(page.locator('nav')).toBeVisible({timeout:25000})
  await page.keyboard.down('w')
  await expect(canvas).not.toHaveAttribute('data-eye','0.00,2.35,37.00')
  await page.keyboard.up('w')
  for(const i of [2,3,4]){
    await page.locator('[data-stop="'+i+'"]').click()
    await page.locator('#tune').click()
  }
  await expect(page.locator('#hint')).toContainText('双星共鸣')
  await page.locator('#night').click()
  await page.locator('[data-stop="5"]').click()
  await expect(page.locator('#hint')).toContainText('环绕')
  await page.goto('./?still=1')
  await expect(page.locator('#poster')).toBeVisible()
  expect(errors).toEqual([])
})
