import {open,D} from '/private/tmp/claude-501/-Users-admin-Downloads-Agency-Kit/10dd6f2d-5922-4acc-aea7-4d14fd945964/scratchpad/persona-a/lib.mjs';
const {ctx,p}=await open();
await p.goto('http://localhost:5173/#/');await p.waitForTimeout(1000);
await p.screenshot({path:D+'1.png'});
console.log(await p.innerText('body'));
await ctx.close();
