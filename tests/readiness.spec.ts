import {readFile} from "node:fs/promises";
import {test,expect} from "@playwright/test";

test("private family drill persists checks and includes cash timing only when selected",async({page})=>{
  await page.goto("/cash-bridge");
  await page.getByRole("button",{name:"Try live demo"}).click();
  await page.getByRole("link",{name:"Take estimate to family drill"}).click();
  const group=page.getByRole("group",{name:"Confirm who can access the household’s cash"});
  await group.getByRole("radio",{name:"Verified",exact:true}).check();
  await page.reload();
  await expect(group.getByRole("radio",{name:"Verified",exact:true})).toBeChecked();
  await expect(page.getByText("1 of 5",{exact:true})).toBeVisible();
  const exportText=async()=>{
    const downloading=page.waitForEvent("download");
    await page.getByRole("button",{name:"Download household handoff"}).click();
    return readFile((await (await downloading).path())!,"utf8");
  };
  const standard=await exportText();
  expect(standard).toContain("VERIFIED BY YOU");
  expect(standard).toContain("FOLLOW-UP ACTIONS");
  expect(standard).not.toContain("Aarav");
  expect(standard).not.toContain("HYPOTHETICAL CASH FLOW");
  await page.getByLabel("Include the captured hypothetical Cash Bridge estimate").check();
  const attached=await exportText();
  expect(attached).toContain("HYPOTHETICAL CASH FLOW");
  expect(attached).toContain("₹2,45,000");
  await page.goto("/settings");
  await page.getByRole("button",{name:"Reset demo profile"}).click();
  await page.goto("/readiness");
  await expect(page.getByText("0 of 5",{exact:true})).toBeVisible();
  await expect(page.getByLabel("Include the captured hypothetical Cash Bridge estimate")).toHaveCount(0);
});

test("pilot requires consent, supports abort, and exports only explicit anonymous totals",async({page,baseURL})=>{
  const blocked:string[]=[];
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==new URL(baseURL!).origin||url.pathname.startsWith("/api/")){blocked.push(url.href);return route.abort();}
    return route.continue();
  });
  await page.goto("/pilot");
  const start=page.getByRole("button",{name:"Start baseline questions"});
  await expect(start).toBeDisabled();
  await page.getByLabel("The participant voluntarily agreed",{exact:false}).check();
  await start.click();
  await page.getByRole("button",{name:"Stop without recording"}).click();
  await expect(page.getByRole("button",{name:"Download aggregate results"})).toBeDisabled();
  await page.getByLabel("The participant voluntarily agreed",{exact:false}).check();
  await start.click();
  const submit=page.getByRole("button",{name:"Submit responses"});
  await expect(submit).toBeDisabled();
  for(const label of ["It must fall","Yes","Assume it continues"])await page.getByRole("radio",{name:label,exact:true}).check();
  await submit.click();
  await page.getByLabel("Explore Aarav’s new job",{exact:false}).check();
  await expect(page.getByText("₹20,00,000",{exact:true})).toBeVisible();
  await page.getByLabel("Facilitator observed",{exact:false}).check();
  await page.getByRole("button",{name:"Continue to follow-up questions"}).click();
  for(const label of ["It can increase","What cash the household can actually access","A planning assumption"])await page.getByRole("radio",{name:label,exact:true}).check();
  await submit.click();
  await expect(page.getByText("3 of 3",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Download aggregate results"})).toBeDisabled();
  const record=page.getByRole("button",{name:"Add anonymous session to totals"});
  await record.click();
  await expect(record).toBeDisabled();
  const downloading=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download aggregate results"}).click();
  const exported=await readFile((await (await downloading).path())!,"utf8");
  expect(exported).toMatch(/\r\n1,0,3,3,1,1,1$/);
  expect(exported).not.toContain("Aarav");
  expect(exported).not.toContain("It can increase");
  await page.reload();
  await expect(page.getByRole("button",{name:"Download aggregate results"})).toBeDisabled();
  expect(blocked).toEqual([]);
});