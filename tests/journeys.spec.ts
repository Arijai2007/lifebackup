import {test,expect} from "@playwright/test";
test("judge journey, scenario isolation and Aira",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"New job"}).click();await expect(page.getByText("The gap doubles", {exact:false})).toBeVisible();
 await page.getByRole("button",{name:"Try live demo"}).click();await expect(page.getByText("52.38%")).toBeVisible();
 await page.getByRole("link",{name:"Simulate job change"}).click();await expect(page.getByText("Your salary increased by 40%, but your estimated protection gap doubled.")).toBeVisible();
 await page.getByRole("button",{name:"Save scenario"}).click();await page.getByRole("button",{name:"Compare scenarios"}).click();await expect(page.getByRole("button",{name:"Open",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Apply changes to profile"}).click();await page.getByRole("button",{name:"Confirm changes"}).click();await expect(page.getByRole("status")).toHaveText("Scenario applied to your profile.");
 await page.getByRole("button",{name:"Reset demo profile"}).click();
 await page.getByRole("link",{name:"Ask Aira about this change"}).click();await page.getByRole("button",{name:"What happens if I leave my job?"}).click();await expect(page.getByText("The estimated gap changes from ₹10,00,000 to ₹20,00,000",{exact:false})).toBeVisible();
});
test("onboarding and editing responsibility",async({page})=>{
 await page.goto("/onboarding");await page.getByLabel("Preferred name").fill("Maya");await page.getByRole("button",{name:"Continue"}).click();
 await page.getByRole("button",{name:"Add responsibility"}).click();await page.getByLabel("Monthly contribution").fill("7000");
 for(let i=0;i<3;i++)await page.getByRole("button",{name:"Continue"}).click();
 await page.getByLabel("I confirm the entered information",{exact:false}).check();await page.getByRole("button",{name:"Generate my protection dashboard"}).click();await expect(page.getByRole("heading",{name:"Hello, Maya."})).toBeVisible();
 await page.goto("/responsibilities");await page.getByRole("button",{name:"List view"}).click();await page.getByRole("button",{name:/Family support/}).click();await page.getByLabel("Monthly contribution").fill("8000");
 await page.goto("/dashboard");await expect(page.getByText("₹8,000",{exact:true})).toBeVisible();
});
test("policy, card, action, Hindi and privacy",async({page})=>{
 await page.goto("/dashboard");await page.getByRole("button",{name:"Try live demo"}).click();
 await page.goto("/policy-decoder");await page.getByRole("button",{name:"Decode fictional sample"}).click();await expect(page.getByLabel("Insurance provider")).toHaveValue("Example Life (fictional)");
 await page.goto("/family-card");const dl=page.waitForEvent("download");await page.getByRole("button",{name:"Download PDF"}).click();expect((await dl).suggestedFilename()).toBe("family-backup-card.pdf");
 await page.goto("/action-plan");await page.getByLabel("Verify employer life cover").check();await expect(page.getByLabel("Verify employer life cover")).toBeChecked();
 await page.goto("/settings");await page.getByLabel("Language / भाषा").selectOption("हिन्दी");await expect(page.getByRole("heading",{name:"सेटिंग्स और गोपनीयता"})).toBeVisible();
 await page.getByRole("button",{name:"Delete all personal data"}).click();await page.getByRole("button",{name:"Confirm deletion"}).click();await page.goto("/dashboard");await expect(page.getByRole("heading",{name:"Start with a protection profile"})).toBeVisible();
});test("loads all routes at narrow and wide widths without page errors",async({page},info)=>{
 const errors:string[]=[];
 page.on("pageerror",error=>errors.push(error.message));
 if(info.project.name==="mobile")await page.setViewportSize({width:320,height:720});
 for(const path of ["/","/onboarding","/dashboard","/responsibilities","/simulator","/cash-bridge","/readiness","/pilot","/agent","/policy-decoder","/family-card","/action-plan","/learn","/settings","/presentation"]){
  const response=await page.goto(path);
  expect(response?.status(),path).toBe(200);
  await expect(page.getByRole("main").or(page.locator(".landing"))).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),path).toBe(true);
 }
 expect(errors).toEqual([]);
});
test("extracts the sample PDF through the PDF.js upload flow",async({page})=>{
 await page.goto("/policy-decoder");
 const pending=page.waitForEvent("download");
 await page.getByRole("button",{name:"Download sample PDF"}).click();
 const doc=await pending;
 const path=await doc.path();
 await page.locator('input[type="file"]').setInputFiles({name:"sample.pdf",mimeType:"application/pdf",buffer:await import("node:fs/promises").then(fs=>fs.readFile(path!))});
 await expect(page.getByLabel("Insurance provider")).toHaveValue("Example Life (fictional)",{timeout:15000});
 await expect(page.getByText("Found in document · Page 1").first()).toBeVisible();
});
