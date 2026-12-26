import {expect,test} from "@playwright/test";

test("cash stress changes the estimate, exports a plan, and leaves profile intact",async({page})=>{
  await page.goto("/dashboard");
  await page.getByRole("button",{name:"Try live demo"}).click();
  await page.getByRole("link",{name:"Test the cash bridge"}).click();
  const result=page.locator(".bridge-result");
  await expect(result.getByText("₹2,45,000",{exact:true})).toBeVisible();
  await expect(result.getByText("₹10,00,000",{exact:true})).toBeVisible();
  await page.getByLabel("Assumed month net obligations come due",{exact:false}).fill("4");
  await expect(result.getByText("No modeled shortfall",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Reset assumptions"}).click();
  await page.getByRole("button",{name:"No payout",exact:true}).click();
  await expect(result.getByText("₹2,90,000",{exact:true}).first()).toBeVisible();
  await page.getByRole("button",{name:"Reset assumptions"}).click();
  await expect(result.getByText("₹2,45,000",{exact:true})).toBeVisible();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download cash-flow plan"}).click();
  expect((await download).suggestedFilename()).toBe("lifebackup-hypothetical-cash-flow.csv");
  await page.goto("/dashboard");
  await expect(page.getByText("52.38%",{exact:true})).toBeVisible();
});

test("a Life Switch hypothetical can be compared without changing the confirmed results",async({page})=>{
  await page.goto("/simulator");
  await page.getByRole("button",{name:"Try live demo"}).click();
  await page.getByRole("link",{name:"Compare household cash"}).click();
  const result=page.locator(".bridge-result");
  await expect(result.getByText("₹2,45,000",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Active hypothetical scenario"}).click();
  await expect(result.getByText("₹2,90,000",{exact:true}).first()).toBeVisible();
  await expect(result.getByText("₹20,00,000",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Confirmed profile"}).click();
  await expect(result.getByText("₹2,45,000",{exact:true})).toBeVisible();
});