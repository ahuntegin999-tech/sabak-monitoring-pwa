(()=>{
'use strict';
const $=id=>document.getElementById(id), version='0.3.0';
const tr=(ky,ru)=>document.documentElement.lang==='ru'?ru:ky;
let dirty=false, busy=false, available=false, generation=0;
const survey=$('survey');
survey.addEventListener('input',()=>dirty=true);survey.addEventListener('change',()=>dirty=true);survey.addEventListener('reset',()=>dirty=false);
new MutationObserver(()=>{if(survey.classList.contains('hidden')&&!$('result').classList.contains('hidden'))dirty=false}).observe(survey,{attributes:true,attributeFilter:['class']});
const header=document.querySelector('header');if(window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty('--pwa-header-height',header.offsetHeight+'px')).observe(header);
let registration;
async function check(manual=false){
 if(busy)return;busy=true;
 try{
 const r=await fetch('./version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('version');const v=await r.json();available=typeof v.version==='string'&&v.version!==version;
 $('pwaUpdate').hidden=!available;$('pwaUpdateText').textContent=tr('Жаңы версия жеткиликтүү: ','Доступна новая версия: ')+v.version;
 if(registration)await registration.update().catch(()=>{});
 if(manual){if(available)apply();else $('pwaStatus').textContent=tr('Акыркы версия орнотулган.','Установлена последняя версия.');}
 }catch(e){if(manual)$('pwaStatus').textContent=tr('Жаңыртууну текшерүү мүмкүн болгон жок.','Не удалось проверить обновление.');}finally{busy=false;}
}
function apply(){if(dirty){$('pwaStatus').textContent=tr('Талдоону бүтүрүп же жаңы форма ачып, кайра жаңыртыңыз.','Завершите анализ или сбросьте форму перед обновлением.');return;}const u=new URL('./',location.href);u.searchParams.set('v',Date.now());location.assign(u.href);}
$('pwaRefresh').onclick=()=>check(true);$('pwaApply').onclick=apply;
$('pwaBell').onclick=()=>document.querySelector('[data-go="notices"]').click();
async function unread(){const g=++generation;const badge=$('pwaCount');badge.hidden=true;try{if(typeof client==='undefined'||!client)return;const a=await client.auth.getUser();if(!a.data?.user)return;const p=await client.rpc('get_my_teacher_profile');const t=Array.isArray(p.data)?p.data[0]:p.data;if(p.error||!t?.is_active||!t.school_id)return;const n=await client.rpc('notice_inbox',{p_school_id:t.school_id});if(g!==generation||n.error)return;const count=(n.data||[]).filter(x=>!x.read_at).length;badge.textContent=count>99?'99+':String(count);badge.hidden=!count;}catch(e){}}
function permissionStatus(){const p=window.Notification?.permission;$('pwaPermissionStatus').textContent=tr(p==='granted'?'Уруксат берилди. Push жөнөтүү сервери азырынча кошула элек.':p==='denied'?'Уруксат берилген эмес.':'Push жөнөтүү сервери кийинки этапта кошулат.',p==='granted'?'Разрешение получено. Сервер Push пока не подключён.':p==='denied'?'Разрешение отклонено.':'Сервер Push будет подключён на следующем этапе.');}
$('pwaPermission').onclick=async()=>{try{if(window.Notification?.requestPermission)await Notification.requestPermission();else $('pwaPermissionStatus').textContent=tr('Бул браузер билдирүүлөрдү колдобойт.','Браузер не поддерживает уведомления.');}catch(e){}permissionStatus();};
$('siteLanguage').addEventListener('change',()=>{permissionStatus();$('pwaApply').textContent=tr('Жаңыртуу','Обновить');$('pwaRefresh').setAttribute('aria-label',tr('Жаңыртуу','Обновить'));$('pwaBell').setAttribute('aria-label',tr('Билдирүүлөр','Уведомления'));});
if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js').then(r=>registration=r).catch(()=>{});
if(typeof client!=='undefined'&&client)client.auth.onAuthStateChange(()=>{generation++;$('pwaCount').hidden=true;setTimeout(unread,100);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){check();unread();}});document.addEventListener('click',e=>{if(e.target.closest('[data-read],[data-cabinet-read]'))setTimeout(unread,1500);});
permissionStatus();check();unread();setInterval(()=>{if(!document.hidden){check();unread();}},60000);
})();
