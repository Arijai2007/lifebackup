import {test,expect} from "@playwright/test";
import { jsPDF } from "jspdf";

test("presentation runs with all external and AI requests blocked",async({page,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  const outside:string[]=[];
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin||url.pathname.startsWith("/api/")){outside.push(url.href);return route.abort();}
    return route.continue();
  });
  await page.goto("/presentation");
  await expect(page.getByRole("heading",{name:"Meet Aarav"})).toBeVisible();
  for(let i=0;i<4;i++)await page.getByRole("button",{name:"Next",exact:true}).click();
  await page.getByRole("button",{name:"Switch job",exact:true}).click();
  await expect(page.getByText("Your salary increased by 40%, but your estimated protection gap doubled.")).toBeVisible();
  for(let i=0;i<5;i++)await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading",{name:"What Aarav can do next"})).toBeVisible();
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await expect(page.getByText("This card helps locate insurance information.",{exact:false})).toBeVisible();
  expect(outside).toEqual([]);
});

test("job dates, reset and confirmation keep hypothetical inputs separate",async({page})=>{
  await page.goto("/dashboard");
  await page.getByRole("button",{name:"Try live demo"}).click();
  await page.getByRole("link",{name:"Simulate job change"}).click();
  await expect(page.getByText("After is hypothetical",{exact:false})).toBeVisible();
  await page.getByLabel("Leave current job").fill("2027-01-01");
  await page.getByLabel("Old cover ends").fill("2027-01-15");
  await page.getByLabel("New cover starts").fill("2027-02-01");
  await page.getByLabel("Replacement employer cover").fill("1500000");
  await page.getByLabel("Replacement employer cover",{exact:false}).fill("-1");
  await expect(page.getByText("The previous value is still in use.",{exact:false})).toBeVisible();
  await expect(page.getByLabel("Replacement employer cover",{exact:false})).toHaveValue("1500000");
  await expect(page.getByText("2027-01-15 · Neither employer policy active")).toBeVisible();
  await page.getByRole("button",{name:"Apply changes to profile"}).click();
  await page.getByLabel("Replacement employer cover").fill("1000000");
  await expect(page.getByRole("button",{name:"Confirm changes"})).toHaveCount(0);
  await page.getByRole("button",{name:"Reset scenario"}).click();
  await expect(page.getByLabel("Replacement employer cover")).toHaveValue("0");
  await page.goto("/dashboard");
  await expect(page.getByText("52.38%")).toBeVisible();
});

test("policy re-import replaces the verified total and ignores the fictional sample",async({page})=>{
  await page.goto("/dashboard");
  await page.getByRole("button",{name:"Try live demo"}).click();
  await page.goto("/policy-decoder");
  await page.getByRole("button",{name:"Decode fictional sample"}).click();
  const confirmation=page.getByLabel("I verified this is the total",{exact:false});
  await confirmation.check();
  await expect(page.getByRole("button",{name:"Replace personal cover total"})).toBeDisabled();
  const doc=new jsPDF();
  doc.text("Insurance provider: Test issuer",15,20);
  doc.text("Death benefit: INR 250000",15,30);
  for(let i=0;i<2;i++){
    await page.getByRole("button",{name:"Delete uploaded document"}).click();
    await page.locator('input[type="file"]').setInputFiles({name:"test-audited-policy.pdf",mimeType:"application/pdf",buffer:Buffer.from(doc.output("arraybuffer"))});
    await expect(page.getByLabel("New total verified personal death benefit")).toHaveValue("250000");
    await confirmation.check();
    await page.getByRole("button",{name:"Replace personal cover total"}).click();
    await expect(page.getByRole("status")).toHaveText("Personal cover total updated.");
  }
  await page.goto("/dashboard");
  await expect(page.getByText("Available resources",{exact:true})).toBeVisible();
  await expect(page.locator(".protection").getByText("₹13,50,000",{exact:true})).toBeVisible();
});

test("zero-gap profile gets neutral dashboard and no gap task",async({page})=>{
  await page.goto("/dashboard");
  await page.getByLabel("Demo profile").selectOption("kabir");
  await expect(page.getByRole("heading",{name:"No immediate need identified"})).toBeVisible();
  await page.goto("/action-plan");
  await expect(page.getByText("Discuss the protection gap")).toHaveCount(0);
  await expect(page.getByText("Verify employer life cover")).toHaveCount(0);
});

test("deletion invalidates another open tab and prevents restored personal data",async({page,context})=>{
  await page.goto("/dashboard");
  await page.getByRole("button",{name:"Try live demo"}).click();
  await page.goto("/settings");
  await page.getByLabel("Remember my information",{exact:false}).check();
  const other=await context.newPage();
  await other.goto("/dashboard");
  await expect(other.getByRole("heading",{name:"Hello, Aarav."})).toBeVisible();
  await page.getByRole("button",{name:"Delete all personal data"}).click();
  await page.getByRole("button",{name:"Confirm deletion"}).click();
  await expect(other.getByRole("heading",{name:"Start with a protection profile"})).toBeVisible();
  await other.reload();
  await expect(other.getByRole("heading",{name:"Start with a protection profile"})).toBeVisible();
});