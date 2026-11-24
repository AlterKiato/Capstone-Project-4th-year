/* eslint-disable @typescript-eslint/no-require-imports */
// One bounded synthetic component session; no application login, database, or hosted requests.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const { chromium, expect } = require('@playwright/test');
async function main() {
    const bundle = await build({ write:false,outfile:'group.js',bundle:true,platform:'browser',format:'iife',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
        plugins:[{name:'synthetic-actions',setup(b){
            b.onResolve({filter:/next\/navigation|\/lib\/actions\/|^\.\/research-progress$/},args=>({path:args.path,namespace:'fixture'}));
            b.onLoad({filter:/.*/,namespace:'fixture'},args=>{
                if(args.path==='next/navigation')return{contents:'export const useRouter=()=>({refresh(){}});'};
                if(args.path==='./research-progress')return{contents:'export default function Progress(){return null;}'};
                if(args.path.endsWith('research-group.action'))return{contents:'export async function createResearchGroupAction(){throw Error("Unexpected fixture mutation")}'};
                if(args.path.endsWith('group-member.action'))return{contents:`export async function eligibleGroupStudentsAction(){return {success:true,data:[]};}export async function addGroupMemberAction(){throw Error('Unexpected fixture mutation')}export const removeGroupMemberAction=addGroupMemberAction;`};
                return{contents:`
export async function readGroupPermissionsAction(){if(window.readFail)return {success:false,message:'Group permissions unavailable.'};return {success:true,data:structuredClone(window.fixture)};}
export async function delegateGroupPermissionAction(input){window.calls.push(input);if(window.hold)await new Promise(r=>window.release=r);if(window.fail)return {success:false,message:'Denied. Refreshed saved state.'};window.fixture.members.find(m=>m.memberId===input.memberId).grants[input.permission]=input.granted;window.fixture.senderCount=window.fixture.members.filter(m=>!m.isLeader&&m.grants?.can_send_messages).length;return {success:true,message:'Saved.'};}
export async function appointGroupLeaderAction(input){window.fixture.members.forEach(m=>m.isLeader=m.memberId===input.memberId);window.fixture.leaderPresent=true;return {success:true,message:'Leader saved.'};}
export async function revokeGroupLeaderAction(){window.fixture.members.forEach(m=>m.isLeader=false);window.fixture.leaderPresent=false;return {success:true,message:'Leadership revoked.'};}
export async function convertGroupPermissionsAction(){window.fixture.mode='leader_managed';return {success:true,message:'Management enabled.'};}`};
            });
        }}],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`import React from 'react';import{createRoot}from'react-dom/client';import Panel from './components/dashboard/group-permissions';import Groups from './components/dashboard/adviser-groups';const root=createRoot(document.getElementById('root'));window.show=(kind='student')=>root.render(<main className="dashboard-page">{kind==='adviser'?<Groups key={Math.random()} groups={window.groups}/>:<Panel key={Math.random()} groupId={10} mainAdviser="Synthetic Adviser"/>}</main>);`}});
    const css='@layer base {'+fs.readFileSync('node_modules/tailwindcss/preflight.css','utf8')+'}'+fs.readFileSync('app/globals.css','utf8').replace(/^@import.*$/m,'')+bundle.outputFiles.find(f=>f.path.endsWith('.css')).text;
    const browser=await chromium.launch({headless:true,args:['--disable-gpu']});
    const out='test-results/wp2a51';fs.mkdirSync(out,{recursive:true});
    try{
        const page=await browser.newPage({viewport:{width:1280,height:900}}), errors=[];
        page.setDefaultTimeout(6000);page.on('pageerror',error=>errors.push(error.message));
        await page.route('**/*',route=>{assert.equal(route.request().url(),'http://fixture.invalid/');return route.fulfill({contentType:'text/html',body:'<html data-theme="light"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div></body></html>'});});
        await page.goto('http://fixture.invalid');await page.addStyleTag({content:css});await page.addScriptTag({content:bundle.outputFiles.find(f=>f.path.endsWith('.js')).text});
        const grants={can_manage_tasks:false,can_submit_pdfs:false,can_send_messages:false};
        const fixture={groupId:10,name:'Synthetic group',strand:'STEM',section:'A',schoolYear:'2026–2027',mode:'leader_managed',isMain:true,canManage:true,leaderPresent:true,own:{isLeader:false},senderCount:2,members:[
            {memberId:1,userId:3,name:'Synthetic Leader',eligible:true,isLeader:true,isSelf:false,grants:{...grants},effective:{}},
            ...[2,3,4].map(id=>({memberId:id,userId:id+3,name:`Synthetic Member ${id}`,eligible:true,isLeader:false,isSelf:false,grants:{...grants,can_send_messages:id>2},effective:{}}))]};
        const groups=[{id:10,groupName:'Synthetic group',strand:'STEM',section:'A',schoolYear:'2026–2027',status:'active',permissionMode:'leader_managed',leaderName:'Synthetic Leader',members:fixture.members.map(m=>({id:m.memberId,userId:m.userId,firstName:'Synthetic',lastName:`Member ${m.memberId}`,email:'synthetic@example.invalid'})),projects:[{id:100,title:'Synthetic research project',status:'Draft'}]}];
        await page.evaluate(({fixture,groups})=>{window.fixture=fixture;window.groups=groups;window.calls=[];window.show('adviser');},{fixture,groups});
        await expect(page.getByRole('table')).toHaveCount(0);
        await page.getByRole('button',{name:/Synthetic group.*Details/}).click();
        await expect(page.getByText('Synthetic research project',{exact:true})).toBeVisible();await expect(page.getByRole('table')).toHaveCount(0);
        await page.screenshot({path:`${out}/adviser-overview.png`,fullPage:true});
        const open=()=>page.getByRole('button',{name:'Members & Permissions: Synthetic group'}).click();
        await open();const surface=page.getByRole('dialog',{name:'Members & Permissions',exact:true});await expect(surface).toBeVisible();
        assert.ok((await surface.boundingBox()).width>=900);
        await page.screenshot({path:`${out}/adviser-members.png`,fullPage:true});
        await expect(page.getByRole('button',{name:'Close Members & Permissions',exact:true})).toBeFocused();await page.keyboard.press('Shift+Tab');assert.equal(await surface.evaluate(el=>el.contains(document.activeElement)),true);
        await page.getByRole('button',{name:'Add / Remove',exact:true}).click();const members=page.getByRole('dialog',{name:'Manage Members: Synthetic group'});await expect(members).toBeVisible();await page.keyboard.press('Escape');await expect(members).toHaveCount(0);await expect(surface).toBeVisible();
        await page.getByRole('button',{name:'Change Leader',exact:true}).click();await page.getByLabel('Select Group Leader').selectOption('2');await page.getByRole('button',{name:'Continue',exact:true}).click();
        const confirmation=page.getByRole('dialog',{name:'Appoint or replace Group Leader'});await expect(confirmation).toBeVisible();await expect(confirmation.getByText('Independently stored member grants are preserved.')).toBeVisible();
        await page.keyboard.press('Escape');await expect(confirmation).toHaveCount(0);await expect(surface).toBeVisible();
        await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('button',{name:'Confirm',exact:true}).click();await expect(confirmation).toHaveCount(0);await expect(page.getByRole('button',{name:'Change Leader',exact:true})).toBeFocused();
        await page.getByRole('button',{name:'Revoke Leadership',exact:true}).click();await expect(page.getByText(/Effective delegated Student management and PDF permissions will be suspended/)).toBeVisible();await page.getByRole('button',{name:'Confirm',exact:true}).click();await expect(page.getByText(/Awaiting Group Leader/)).toBeVisible();await expect(page.getByRole('button',{name:'Revoke Leadership',exact:true})).toHaveCount(0);
        await page.keyboard.press('Escape');await expect(surface).toHaveCount(0);await expect(page.getByRole('button',{name:'Members & Permissions: Synthetic group'})).toBeFocused();
        // Independent leader screen: immediate saves, pending, failure, and stored sender cap.
        await page.evaluate(f=>{window.fixture=structuredClone(f);window.fixture.isMain=false;window.fixture.own.isLeader=true;window.fixture.members[0].isSelf=true;window.show();},fixture);
        const tasks=page.getByRole('checkbox',{name:'Manage Tasks for Synthetic Member 2'});
        await expect(page.getByRole('heading',{name:'My Permissions',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Change Leader',exact:true})).toHaveCount(0);
        await page.screenshot({path:`${out}/student-leader-desktop.png`,fullPage:true});
        await page.evaluate(()=>window.hold=true);await tasks.click();await expect(tasks).toBeDisabled();await page.evaluate(()=>{window.hold=false;window.release();});await expect(tasks).toBeChecked();await expect(page.getByRole('status')).toHaveText('Saved.');
        await page.evaluate(()=>window.fail=true);await tasks.click();await expect(page.getByRole('status')).toHaveText('Denied. Refreshed saved state.');await expect(tasks).toBeChecked();await page.evaluate(()=>window.fail=false);
        const messages=page.getByRole('checkbox',{name:'Send Messages for Synthetic Member 2'});await expect(messages).toBeDisabled();
        await page.getByRole('checkbox',{name:'Send Messages for Synthetic Member 3'}).uncheck();await expect(messages).toBeEnabled();await messages.check();await expect(page.getByText('Message delegates: 2/2')).toBeVisible();
        await page.getByRole('button',{name:'Manage Tasks: independent leader grant',exact:true}).click();await expect(page.getByRole('note')).toContainText('stored grants survive replacement');await page.keyboard.press('Escape');
        await page.setViewportSize({width:390,height:844});await expect(tasks).toBeVisible();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:`${out}/student-leader-mobile.png`,fullPage:true});
        await page.evaluate(()=>document.documentElement.dataset.theme='dark');await page.screenshot({path:`${out}/student-leader-mobile-dark.png`,fullPage:true});
        await page.evaluate(()=>{window.fixture.isMain=false;window.fixture.canManage=false;window.fixture.senderCount=null;window.fixture.own.isLeader=false;window.fixture.leaderPresent=false;window.fixture.members.forEach(m=>{m.isLeader=false;m.isSelf=m.memberId===2;if(!m.isSelf)m.grants=null;});window.fixture.members[1].grants.can_manage_tasks=true;window.show();});
        await expect(page.getByRole('checkbox')).toHaveCount(0);await expect(page.getByRole('columnheader')).toHaveCount(2);await expect(page.getByText('Suspended',{exact:true})).toBeVisible();await expect(page.getByText(/: private/)).toHaveCount(0);await expect(page.getByRole('heading',{name:'Members',exact:true})).toBeVisible();
        await page.getByRole('button',{name:'About suspended permissions'}).click();await expect(page.getByRole('note')).toContainText('Assigned-task status updates, Notes');await page.keyboard.press('Escape');
        await page.evaluate(()=>document.documentElement.dataset.theme='light');await page.setViewportSize({width:1280,height:900});await page.screenshot({path:`${out}/student-member.png`,fullPage:true});
        await page.evaluate(()=>{window.fixture.mode='legacy';window.show();});await expect(page.getByText('Existing workflow active')).toBeVisible();await expect(page.getByText('Existing workflow',{exact:true})).toHaveCount(2);
        await page.evaluate(f=>{window.fixture=structuredClone(f);window.fixture.mode='legacy';window.show('adviser');},fixture);await open();await page.getByRole('button',{name:'Enable Group Leader Management',exact:true}).click();await expect(page.getByText(/one-way change/)).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:'Enable Group Leader Management',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Close Members & Permissions',exact:true})).toBeEnabled();await page.keyboard.press('Escape');await expect(surface).toHaveCount(0);
        await page.setViewportSize({width:390,height:844});await open();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await expect(page.getByRole('checkbox',{name:'Manage Tasks for Synthetic Member 2'})).toBeVisible();await page.getByRole('button',{name:'Close Members & Permissions',exact:true}).click();await expect(surface).toHaveCount(0);
        await page.evaluate(()=>{window.readFail=true;window.show();});await expect(page.getByRole('alert')).toHaveText('Group permissions unavailable.');await page.evaluate(()=>window.readFail=false);await page.getByRole('button',{name:'Retry',exact:true}).click();await expect(page.getByRole('heading',{name:'Synthetic group',exact:true})).toBeVisible();
        assert.deepEqual(errors,[]);console.log('PASS: A5.1 synthetic Adviser overview/modal/nested confirmations, focus/Escape, membership access, leader/regular views, immediate saves/failures, cap, Legacy/vacancy, Help, mobile/light/dark and retry.');
    }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
