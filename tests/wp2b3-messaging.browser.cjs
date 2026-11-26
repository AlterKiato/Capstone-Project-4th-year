/* eslint-disable @typescript-eslint/no-require-imports */
// Bounded synthetic Chromium fixture. No login, application/DB writes or provider calls.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {build}=require('esbuild'),{chromium,expect}=require('@playwright/test');
async function main(){
    const bundle=await build({write:false,outfile:'messaging.js',bundle:true,platform:'browser',format:'iife',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},
        plugins:[{name:'synthetic-boundaries',setup(b){
            b.onResolve({filter:/^react(?:\/.*)?$/},args=>({path:require.resolve(args.path)}));
            b.onResolve({filter:/^next\/|\/lib\/actions\/|\/pwa\/use-display-mode$|^\.\/ai-governance-dialogs$|\/developer-ai-evaluation$/},args=>({path:args.path,namespace:'fixture'}));
            b.onLoad({filter:/.*/,namespace:'fixture'},args=>{
                if(args.path==='next/navigation')return{contents:`import{useSyncExternalStore}from'react';const subscribe=f=>{window.addEventListener('popstate',f);return()=>window.removeEventListener('popstate',f)};const href=()=>location.href;function useUrl(){return useSyncExternalStore(subscribe,href,href)}export const usePathname=()=>new URL(useUrl()).pathname;export const useSearchParams=()=>new URL(useUrl()).searchParams;export const useRouter=()=>({push:window.nav,replace:window.nav,refresh(){}});`};
                if(args.path==='next/link')return{loader:'jsx',contents:`export default function Link({href,children,prefetch,scroll,onNavigate,...props}){return <a {...props} href={href} onClick={event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();onNavigate?.();window.nav(href);}}>{children}</a>}`};
                if(args.path==='next/image')return{loader:'jsx',contents:`export default function Image(props){return <img {...props}/>}`};
                if(args.path.endsWith('/pwa/use-display-mode'))return{contents:`export const useDisplayMode=()=>window.standalone?'standalone':'browser';export const usePwaPlatform=()=>innerWidth<768?'android':'desktop';`};
                if(args.path.endsWith('/developer-ai-evaluation'))return{contents:'export default function Evaluation(){return null}'};
                if(args.path==='./ai-governance-dialogs')return{contents:'export function ConsentDialog(){return null}'};
                if(args.path.endsWith('adviser-research-assistant.action'))return{contents:`export async function getResearchDemoAvailabilityAction(input){return{success:true,recoveryContext:{accountId:20,submissionId:11,...(input.assignmentId?{authority:"co",assignmentId:input.assignmentId}:{authority:"main"}),version:'v1',mode:'synthetic'}}}export async function analyzeResearchDemoAction(){window.aiCalls=(window.aiCalls||0)+1;await new Promise(resolve=>window.finishSyntheticAI=resolve);return{success:true,mode:'mock',recoveryAccountId:20,answer:{label:'SYNTHETIC DEMONSTRATION ? NOT LIVE AI ANALYSIS',task:'writing',observation:'Preserved synthetic analysis.',explanation:'Fixture explanation.',suggestion:'Fixture suggestion.',limitation:'Synthetic fixture only.'}}}`};
                if(args.path.endsWith('groq-research-pilot.action'))return{contents:`export async function getGroqResearchPilotAvailabilityAction(){return{available:false}}export async function runGroqResearchPilotAction(){throw Error('Provider calls forbidden')}`};
                if(args.path.endsWith('auth.action'))return{contents:'export async function logoutAction(){}'};
                if(args.path.endsWith('group-message.action'))return{contents:`
const group=id=>({groupId:id,name:id===1?'STEM Research Group':'Humanities Research Group',strand:id===1?'STEM':'HUMSS',section:'A',canRead:true,canSend:window.canSend,sendDeniedReason:'Only the Group Leader and messaging delegates may send.'});
const history=id=>window.messages.filter(m=>m.groupId===id).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id-b.id);
export async function getGroupMessageUnreadSummaryAction(){window.calls.push('unread');if(window.sessionDenied)return failure();const groups=(window.onlyOneGroup?[1]:[1,2]).filter(id=>!(window.readDenied&&id===1)).map(groupId=>({groupId,unreadCount:window.unreadByGroup[groupId]||0}));return{success:true,data:{groups,totalUnread:groups.reduce((s,g)=>s+g.unreadCount,0)}}}
export async function acknowledgeGroupMessageReadAction(input){window.ackCalls.push(input);if(window.holdAck)await new Promise(r=>window.releaseAck=r);if(window.ackFail)return{success:false,kind:'unavailable',message:'Synthetic failure'};window.unreadByGroup[input.groupId]=0;return{success:true,data:{groupId:input.groupId,lastReadMessageId:input.messageId}}}
const failure=()=>({success:false,kind:'denied',message:'Denied'});
export async function listMessageConversationsAction(){window.calls.push('list');if(window.sessionDenied)return failure();return{success:true,data:{conversations:(window.onlyOneGroup?[1]:[1,2]).map(id=>{const last=history(id).at(-1);return{...group(id),latestMessage:last?{...last,preview:last.content.slice(0,160)}:null}}),nextOffset:null}}}
export async function getMessageConversationAction({groupId}){return{success:true,data:group(groupId)}}
export async function getRecentGroupMessagesAction({groupId}){window.calls.push('recent:'+groupId);if(window.readDenied)return failure();const all=history(groupId),messages=all.slice(-30),first=messages[0];return{success:true,data:{conversation:group(groupId),messages,hasOlder:all.length>30,olderCursor:all.length>30?{groupId,id:first.id,createdAt:first.createdAt}:null,updatesCursor:{groupId,afterId:Math.max(0,...all.map(m=>m.id))}}}}
export async function getOlderGroupMessagesAction({groupId,before}){window.calls.push('older');const all=history(groupId).filter(m=>m.createdAt<before.createdAt||m.createdAt===before.createdAt&&m.id<before.id),messages=all.slice(-30);return{success:true,data:{conversation:group(groupId),messages,hasOlder:all.length>30,olderCursor:all.length>30?{groupId,id:messages[0].id,createdAt:messages[0].createdAt}:null}}}
export async function getGroupMessageUpdatesAction({groupId,cursor}){window.calls.push('updates:'+groupId);if(window.readDenied)return failure();const all=history(groupId).filter(m=>m.id>cursor.afterId).sort((a,b)=>a.id-b.id),messages=all.slice(0,30);return{success:true,data:{conversation:group(groupId),messages,hasMore:all.length>30,cursor:{groupId,afterId:messages.at(-1)?.id??cursor.afterId}}}}
export async function sendGroupMessageAction(input){window.sendCount++;if(window.sendMode==='uncertain')return{success:false,kind:'unconfirmed',message:'Unknown'};const message={id:Math.max(...window.messages.map(m=>m.id))+1,groupId:input.groupId,senderId:window.role===3?3:20,senderName:'Synthetic account',content:input.content,createdAt:'2026-11-24T03:00:00.123456Z'};window.messages.push(message);return{success:true,data:message}}
`};
                throw Error('Unexpected external action '+args.path);
            });
        }}],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from'react';import{createRoot}from'react-dom/client';import{usePathname}from'next/navigation';
import{DashboardMessaging}from'./components/dashboard/messaging/messaging-provider';import Workspace from'./components/dashboard/messaging/messaging-workspace';
import Shell from'./components/dashboard/dashboard-shell';import{dashboardLinks}from'./lib/constants/dashboard-navigation';import Assistant from'./components/dashboard/adviser-research-assistant';
window.nav=href=>{history.pushState({},'',href);window.dispatchEvent(new PopStateEvent('popstate'))};window.role=2;window.expiry=Date.now()+3600000;window.calls=[];window.sendCount=0;window.canSend=true;window.unreadByGroup={1:12,2:2};window.ackCalls=[];
window.messages=Array.from({length:33},(_,i)=>({id:i+1,groupId:1,senderId:i%3===0?20:3,senderName:i%3===0?'Synthetic Adviser':'Synthetic Student',content:i===32?'A short research update. Please review the revised methodology.':'Research discussion '+(i+1),createdAt:'2026-11-24T01:'+String(i).padStart(2,'0')+':00.123456Z'}));
const root=createRoot(document.getElementById('root'));function App({role}){const path=usePathname();return <DashboardMessaging userId={role===3?3:20} roleId={role} expiresAt={window.expiry}><Shell links={dashboardLinks(role)}>{path.endsWith('/messages')?<React.Suspense fallback={<main>Loading…</main>}><Workspace/></React.Suspense>:<main><h1>Dashboard</h1><p>Synthetic component fixture</p></main>}{role===2&&(path.includes('/submissions/11')||window.forceAssistant)&&<Assistant submissionId={11} assignmentId={window.assignmentId} enabled={window.aiEnabled!==false}/>}</Shell></DashboardMessaging>}
window.render=()=>root.render(<App role={window.role}/>);window.render();`}});
    const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).text;
    const baseCss=fs.readFileSync('app/globals.css','utf8').replace('@import "tailwindcss";','');
    const html=`<!doctype html><html lang="en" data-theme="light"><head><meta name="viewport" content="width=device-width,initial-scale=1"/><style>*{box-sizing:border-box}body{margin:0}${baseCss}\n${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`;
    const browser=await chromium.launch({headless:true}),page=await browser.newPage({viewport:{width:1280,height:850}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const out='test-results/wp2b32b';fs.mkdirSync(out,{recursive:true});
    try{
        await page.route('**/*',route=>route.request().url().includes('/branding/')?route.fulfill({contentType:'image/svg+xml',body:fs.readFileSync('public/branding/thesishs-mark.svg')}):route.fulfill({contentType:'text/html',body:html}));
        await page.addInitScript(()=>localStorage.setItem('thesishs-navigation-v1-browser','expanded'));
        await page.goto('https://messaging.invalid/dashboard/adviser');
        await expect(page.getByRole('button',{name:/^Open Messages(?:,|$)/})).toBeVisible();assert.equal(await page.evaluate(()=>window.calls.filter(c=>c!=='unread').length),0);
        await expect(page.locator('[data-unread-badge="launcher"]')).toHaveText('9+');await expect(page.getByRole('button',{name:'Open Messages, 14 unread messages',exact:true})).toBeVisible();
        await page.evaluate(()=>{window.role=3;window.nav('/dashboard/student');window.render();});await expect(page.getByRole('button',{name:'Open Messages, 14 unread messages',exact:true})).toBeVisible();await page.screenshot({path:out+'/student-dashboard-badge.png',fullPage:true});
        await page.evaluate(()=>{window.role=2;window.holdAck=true;window.nav('/dashboard/adviser');window.render();});
        await page.getByRole('link',{name:/^Messages(?:,|$)/}).click();await expect(page.getByRole('heading',{name:'STEM Research Group',exact:true})).toBeVisible();
        const shell=page.locator('[data-sidebar-mode]');await expect(shell).toHaveAttribute('data-sidebar-mode','compact');assert.equal(await page.evaluate(()=>localStorage.getItem('thesishs-navigation-v1-browser')),'expanded');
        await page.getByRole('button',{name:'Expand sidebar',exact:true}).click();await expect(shell).toHaveAttribute('data-sidebar-mode','expanded');assert.equal(await page.evaluate(()=>localStorage.getItem('thesishs-navigation-v1-browser')),'expanded');
        await page.getByRole('link',{name:'Dashboard',exact:true}).click();await expect(shell).toHaveAttribute('data-sidebar-mode','expanded');
        await page.getByRole('link',{name:/^Messages(?:,|$)/}).click();await expect(shell).toHaveAttribute('data-sidebar-mode','compact');await expect(page.getByRole('button',{name:/^Open Messages(?:,|$)/})).toHaveCount(0);
        await page.screenshot({path:out+'/adviser-desktop.png',fullPage:true});await expect.poll(()=>page.evaluate(()=>window.ackCalls.length)).toBeGreaterThan(0);
        await expect(page.locator('[data-unread-badge="navigation"]').first()).toHaveText('9+');assert.equal(await page.locator('[data-unread-badge="navigation"]').first().evaluate(e=>getComputedStyle(e).width),'7px');await page.screenshot({path:out+'/compact-unread.png',fullPage:true});
        await page.evaluate(()=>{window.holdAck=false;window.releaseAck?.();});await expect(page.locator('[data-unread-badge="navigation"]').first()).toHaveText('2');
        await page.clock.install();await page.getByRole('button',{name:'Load earlier messages'}).click();await expect(page.getByText('Research discussion 1',{exact:true})).toBeAttached();
        const olderAck=await page.evaluate(()=>window.ackCalls.length);await page.evaluate(()=>{window.messages.push({id:34,groupId:1,senderId:3,senderName:'Synthetic Student',content:'Incoming while reading older history',createdAt:'2026-11-24T02:00:00.123456Z'});window.unreadByGroup[1]=1;});await page.clock.fastForward(5100);
        await expect(page.getByText('Incoming while reading older history',{exact:true})).toBeAttached();assert.equal(await page.evaluate(()=>window.ackCalls.length),olderAck);
        await page.getByRole('button',{name:/Jump to latest/}).click();await expect.poll(()=>page.evaluate(()=>window.ackCalls.length)).toBeGreaterThan(olderAck);
        const input=page.getByRole('textbox',{name:'Message',exact:true});await input.fill('<script>literal & safe</script>\nA second line');await page.getByRole('button',{name:'Send',exact:true}).click();await expect(input).toHaveValue('');await expect(page.getByText('<script>literal & safe</script> A second line',{exact:false})).toHaveCount(1);
        assert.equal(await page.evaluate(()=>window.sendCount),1);
        await page.evaluate(()=>window.sendMode='uncertain');await input.fill('Keep uncertain draft');await page.getByRole('button',{name:'Send',exact:true}).click();await expect(input).toHaveValue('Keep uncertain draft');await expect(page.getByText(/Delivery unconfirmed/)).toBeVisible();await expect(page.getByRole('button',{name:'Send',exact:true})).toBeDisabled();
        await page.getByRole('button',{name:'I checked history — allow another send'}).click();await page.evaluate(()=>window.sendMode='success');
        // Synthetic visibility and clock checks exercise actual provider/controller lifecycle.
        const count=await page.evaluate(()=>window.calls.length);await page.clock.fastForward(5100);await expect.poll(()=>page.evaluate(()=>window.calls.length)).toBeGreaterThan(count);
        await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
        const hidden=await page.evaluate(()=>window.calls.length);await page.clock.fastForward(11000);assert.equal(await page.evaluate(()=>window.calls.length),hidden);
        await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});await expect.poll(()=>page.evaluate(()=>window.calls.length)).toBeGreaterThan(hidden);
        await page.evaluate(()=>window.canSend=false);await page.clock.fastForward(5100);await expect(page.getByText('Read-only access.',{exact:false})).toBeVisible();
        await page.evaluate(()=>{window.readDenied=true;});await page.clock.fastForward(5100);await expect(page.getByText('Conversation unavailable.',{exact:false}).first()).toBeVisible();await expect(page.getByText('Keep uncertain draft')).toHaveCount(0);
        await page.evaluate(()=>{window.readDenied=false;window.canSend=true;window.nav('/dashboard/adviser/submissions/11');});
        await expect(page.getByRole('button',{name:'Open AI Research Assistant',exact:true})).toBeVisible();
        const ai=page.getByRole('button',{name:'Open AI Research Assistant',exact:true}),messages=page.getByRole('button',{name:/^Open Messages(?:,|$)/});
        await page.evaluate(()=>window.unreadByGroup[2]=4);await page.clock.fastForward(16000);await expect(page.locator('[data-unread-badge="launcher"]')).toHaveText('4');await page.screenshot({path:out+'/adviser-launchers-badge.png',fullPage:true});
        const a=await ai.boundingBox(),m=await messages.boundingBox();assert.equal(a.x,m.x);assert.equal(a.y-m.y,58);assert.equal(1280-a.x-a.width,24);
        await ai.click();const aiPanel=page.getByRole('dialog',{name:/AI Research Assistant/}),messagePanel=page.getByRole('dialog',{name:'Messages',exact:true});
        await expect(aiPanel).toBeVisible();await messages.click();await expect(aiPanel).toBeVisible();await expect(messagePanel).toBeVisible();
        const ap=await aiPanel.boundingBox(),mp=await messagePanel.boundingBox();assert.equal(ap.x-mp.x-mp.width,16);assert.ok(mp.x>=24&&ap.x+ap.width<=1256);
        await aiPanel.getByRole('button',{name:'Demo guide',exact:true}).click();await aiPanel.getByText('Other reviewed tasks',{exact:true}).click();await aiPanel.getByRole('button',{name:'Review academic writing',exact:true}).click();
        const aiInput=aiPanel.locator('textarea').first();await expect(aiInput).toBeDisabled();
        await page.getByRole('button',{name:'Close Messages',exact:true}).click();await messages.click();await expect(aiInput).toBeDisabled();assert.equal(await page.evaluate(()=>window.aiCalls),1);
        await page.evaluate(()=>window.finishSyntheticAI());await expect(aiPanel.getByText('Preserved synthetic analysis.',{exact:true})).toBeVisible();await aiInput.fill('Preserved AI question');
        const quickInput=messagePanel.getByRole('textbox',{name:'Message',exact:true});await quickInput.fill('Preserved message draft');
        await page.screenshot({path:out+'/desktop-both-panels.png',fullPage:true});
        await page.getByRole('button',{name:'Close Messages',exact:true}).click();await expect(aiPanel).toBeVisible();await messages.click();await expect(quickInput).toHaveValue('Preserved message draft');
        await page.getByRole('button',{name:'Close AI Research Assistant',exact:true}).click();await expect(messagePanel).toBeVisible();await ai.click();await expect(aiInput).toHaveValue('Preserved AI question');
        await page.evaluate(()=>document.querySelector('[data-sidebar-mode]').style.transform='translateX(0)');assert.equal((await messages.boundingBox()).x,m.x);
        await page.setViewportSize({width:390,height:844});await expect(aiPanel).toBeVisible();await expect(messagePanel).toHaveCount(0);
        await page.screenshot({path:out+'/mobile-ai-foreground.png',fullPage:true});await messages.click();await expect(aiPanel).toHaveCount(0);await expect(messagePanel).toBeVisible();await expect(quickInput).toHaveValue('Preserved message draft');
        let ma=await ai.boundingBox(),mm=await messages.boundingBox();assert.equal(ma.x,mm.x);assert.equal(ma.y-mm.y,58);assert.equal(390-ma.x-ma.width,16);
        await page.screenshot({path:out+'/mobile-messages-foreground.png',fullPage:true});
        const beforeSwitch=await page.evaluate(()=>window.calls.length);await page.clock.fastForward(5100);await expect.poll(()=>page.evaluate(()=>window.calls.length)).toBeGreaterThan(beforeSwitch);
        await ai.click();await expect(aiInput).toHaveValue('Preserved AI question');await expect(aiPanel.getByText('Preserved synthetic analysis.',{exact:true})).toBeVisible();assert.equal(await page.evaluate(()=>window.aiCalls),1);const paused=await page.evaluate(()=>window.calls.filter(c=>c!=='unread').length);await page.clock.fastForward(16000);assert.equal(await page.evaluate(()=>window.calls.filter(c=>c!=='unread').length),paused);
        await messages.click();await expect.poll(()=>page.evaluate(()=>window.calls.length)).toBeGreaterThan(paused);
        // Simulated visual viewport keyboard resize; no physical keyboard/PWA claim.
        await page.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:500});visualViewport.dispatchEvent(new Event('resize'));});
        const keyboardPanel=await messagePanel.boundingBox(),keyboardTool=await messages.boundingBox();assert.ok(keyboardPanel.y>=0&&keyboardPanel.y+keyboardPanel.height<=500);assert.ok(keyboardTool.y+keyboardTool.height<=500);
        await page.screenshot({path:out+'/mobile-keyboard-simulated.png',fullPage:true});
        await page.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'));});
        await page.setViewportSize({width:849,height:850});await expect(messagePanel).toBeVisible();await expect(aiPanel).toHaveCount(0);
        await page.setViewportSize({width:850,height:850});await expect(aiPanel).toBeVisible();await expect(messagePanel).toBeVisible();
        await page.setViewportSize({width:1280,height:850});await page.getByRole('button',{name:'Close Messages',exact:true}).click();await page.getByRole('button',{name:'Close AI Research Assistant',exact:true}).click();
        await messages.click();await page.getByRole('combobox',{name:'Research group'}).selectOption('2');await expect(page.getByRole('heading',{name:'Humanities Research Group',exact:true})).toBeVisible();await page.getByRole('link',{name:'Open full conversation'}).click();await expect(page).toHaveURL(/messages\?group=2$/);await expect(page.getByRole('heading',{name:'Humanities Research Group',exact:true})).toBeVisible();
        await page.evaluate(()=>{window.nav('/dashboard/adviser/submissions/11');window.aiEnabled=false;window.render();});await expect(ai).toHaveCount(0);
        assert.equal(1280-(await messages.boundingBox()).x-48,24);
        await page.evaluate(()=>{window.assignmentId=10;window.render();});await expect(ai).toHaveCount(0);assert.equal(1280-(await messages.boundingBox()).x-48,24);
        await page.evaluate(()=>{window.aiEnabled=true;window.assignmentId=11;window.render();});await expect(ai).toBeVisible();assert.equal((await ai.boundingBox()).x,(await messages.boundingBox()).x);
        await page.evaluate(()=>{window.forceAssistant=true;window.nav('/dashboard/adviser/messages');});await expect(messages).toHaveCount(0);await expect(ai).toBeVisible();assert.equal(1280-(await ai.boundingBox()).x-48,24);await page.evaluate(()=>{window.forceAssistant=false;window.render();});
        await page.evaluate(()=>window.unreadByGroup[2]=3);await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.nav('/dashboard/adviser/messages'));await page.clock.fastForward(5100);await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
        await page.screenshot({path:out+'/adviser-mobile-list.png',fullPage:true});await page.getByRole('link',{name:/STEM Research Group/}).click();await expect(page.getByRole('link',{name:'← All conversations'})).toBeVisible();await page.screenshot({path:out+'/adviser-mobile-chat.png',fullPage:true});
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.getByRole('link',{name:'← All conversations'}).click();await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
        await page.goBack();await expect(page.getByRole('link',{name:'← All conversations'})).toBeVisible();await page.goForward();await expect(page.getByRole('heading',{name:'Messages',exact:true})).toBeVisible();
        await page.evaluate(()=>{window.onlyOneGroup=true;window.role=3;window.nav('/dashboard/student/messages');window.render();});await expect(page.getByRole('heading',{name:'STEM Research Group',exact:true})).toBeVisible();await expect(page.getByRole('combobox',{name:'Research group'})).toHaveCount(0);
        await page.evaluate(()=>document.documentElement.dataset.theme='dark');await page.screenshot({path:out+'/student-mobile-dark.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        await page.setViewportSize({width:1280,height:850});await page.screenshot({path:out+'/student-desktop-dark.png',fullPage:true});
        await page.evaluate(()=>window.onlyOneGroup=false);await page.clock.fastForward(31000);await expect(page.getByRole('combobox',{name:'Research group'})).toBeVisible();
        await page.evaluate(()=>window.nav('/dashboard/student/group'));await messages.click();await page.setViewportSize({width:390,height:844});await page.screenshot({path:out+'/quick-mobile-dark.png',fullPage:true});
        const single=await messages.boundingBox();assert.equal(390-single.x-single.width,16);await page.screenshot({path:out+'/student-single-launcher.png',fullPage:true});
        await page.evaluate(()=>{window.standalone=true;window.render();});await expect(page.locator('[data-navigation-profile="mobile"]')).toBeVisible();
        await expect.poll(async()=>844-(await messages.boundingBox()).y-48).toBe(88);await page.screenshot({path:out+'/student-mobile-pwa-simulated.png',fullPage:true});
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        await page.getByRole('button',{name:'Close Messages',exact:true}).click();await expect(messages).toBeFocused();const closed=await page.evaluate(()=>window.calls.length);await page.clock.fastForward(11000);assert.equal(await page.evaluate(()=>window.calls.length),closed);
        await page.evaluate(()=>window.unreadByGroup={1:0,2:0});await page.clock.fastForward(16000);await expect(page.locator('[data-unread-badge="launcher"]')).toHaveCount(0);
        await page.evaluate(()=>window.unreadByGroup[1]=12);await page.clock.fastForward(16000);await expect(page.locator('[data-unread-badge="launcher"]')).toHaveText('9+');
        await expect(page.getByRole('button',{name:'Open Messages, 12 unread messages',exact:true})).toBeVisible();await page.screenshot({path:out+'/student-dark-unread.png',fullPage:true});
        const badge=await page.locator('[data-unread-badge="launcher"]').boundingBox();assert.ok(badge.x>=0&&badge.x+badge.width<=390);
        assert.deepEqual(errors,[]);console.log('PASS synthetic Chromium: navigation/preference, full/quick selection, AI coordination, pagination/plain text/send outcomes, polling/visibility/revocation, responsive light/dark; screenshots '+out);
    }catch(error){await page.screenshot({path:out+'/failure.png',fullPage:true});console.error('Captured browser errors:',errors);throw error;}finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1});
