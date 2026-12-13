(()=>{
'use strict';
const $=id=>document.getElementById(id), version='0.4.0';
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
let reviewCount=0;
const publicKey=window.SABAK_CONFIG?.vapidPublicKey || '';
const supported=()=> 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function keyBytes(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));}
async function unsubscribe(){
 if(!supported())return;
 const r=await navigator.serviceWorker.getRegistration();const sub=await r?.pushManager.getSubscription();if(!sub)return;
 if(!await sub.unsubscribe())throw Error('unsubscribe failed');
 if(typeof client!=='undefined'&&client)await client.from('push_subscriptions').delete().eq('endpoint',sub.endpoint);
}
window.sabakPushBeforeLogout=async()=>{try{await unsubscribe();return true;}catch{alert(tr('Билдирүүнү өчүрүү мүмкүн болгон жок. Кайра аракет кылыңыз.','Не удалось отключить уведомления. Повторите попытку.'));return false;}};
async function unread(){const g=++generation;const badge=$('pwaCount');try{if(!client)return;const a=await client.auth.getUser();if(g!==generation)return;if(!a.data?.user){reviewCount=0;badge.hidden=true;return;}const q=await client.from('review_notifications').select('id',{count:'exact',head:true}).is('read_at',null);if(g!==generation)return;reviewCount=q.error?0:q.count||0;const p=await client.rpc('get_my_teacher_profile');const t=Array.isArray(p.data)?p.data[0]:p.data;let general=0;if(!p.error&&t?.is_active&&t.school_id){const n=await client.rpc('notice_inbox',{p_school_id:t.school_id});if(!n.error)general=(n.data||[]).filter(x=>!x.read_at).length;}if(g!==generation)return;const count=reviewCount+general;badge.textContent=count>99?'99+':String(count);badge.hidden=!count;}catch{}}
async function openReviews(){document.querySelector('[data-go="cabinet"]').click();}
$('pwaBell').onclick=()=>{if(reviewCount)openReviews();else document.querySelector('[data-go="notices"]').click();};
async function markReviews(){try{if(!client)return;const a=await client.auth.getUser();if(!a.data?.user||$('cabinetDashboard').classList.contains('hidden'))return;const ids=(cabinetPdfReviews||[]).map(x=>x.review_id).filter(Boolean);if(!ids.length)return;for(let i=0;i<ids.length;i+=50){const r=await client.from('review_notifications').update({read_at:new Date().toISOString()}).is('read_at',null).in('review_id',ids.slice(i,i+50));if(r.error)throw r.error;}await unread();}catch{}}
window.sabakPushReviewsLoaded=markReviews;
function permissionStatus(){const p=window.Notification?.permission;$('pwaPermissionStatus').textContent=!supported()?tr('Бул түзмөктө Push жеткиликтүү эмес. iPhone: тиркемени башкы экрандан ачыңыз.','Push недоступен. На iPhone откройте приложение с экрана Домой.'):p==='denied'?tr('Уруксат бөгөттөлгөн.','Разрешение заблокировано.'):tr('Аккаунтка кирип, телефон билдирүүлөрүн туташтырыңыз.','Войдите в аккаунт и подключите уведомления.');}
$('pwaPermission').onclick=async()=>{const status=$('pwaPermissionStatus');try{if(!supported())throw Error('unsupported');if(!publicKey)throw Error('VAPID public key missing');const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('permission');const a=await client.auth.getUser();if(!a.data?.user)throw Error('login');const r=await navigator.serviceWorker.ready;await unsubscribe();const sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(publicKey)});const j=sub.toJSON();const result=await client.from('push_subscriptions').insert({user_id:a.data.user.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth_key:j.keys.auth});if(result.error){await sub.unsubscribe();throw result.error;}status.textContent=tr('Телефон билдирүүлөрү туташтырылды.','Уведомления телефона подключены.');}catch(e){status.textContent=tr('Туташтыруу ишке ашкан жок: ','Не удалось подключить: ')+(e.message||'error');}};
$('pwaDisable').onclick=async()=>{if(await window.sabakPushBeforeLogout())$('pwaPermissionStatus').textContent=tr('Телефон билдирүүлөрү өчүрүлдү.','Уведомления телефона отключены.');};
if(new URL(location.href).searchParams.get('push')==='reviews'){const u=new URL(location.href);u.searchParams.delete('push');history.replaceState(null,'',u);openReviews();}
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='OPEN_REVIEWS')openReviews();});
$('siteLanguage').addEventListener('change',()=>{permissionStatus();$('pwaApply').textContent=tr('Жаңыртуу','Обновить');$('pwaRefresh').setAttribute('aria-label',tr('Жаңыртуу','Обновить'));$('pwaBell').setAttribute('aria-label',tr('Билдирүүлөр','Уведомления'));});
if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js').then(r=>registration=r).catch(()=>{});
if(typeof client!=='undefined'&&client)client.auth.onAuthStateChange(()=>{generation++;$('pwaCount').hidden=true;setTimeout(unread,100);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){check();unread();}});document.addEventListener('click',e=>{if(e.target.closest('[data-read],[data-cabinet-read]'))setTimeout(unread,1500);});
permissionStatus();check();unread();setInterval(()=>{if(!document.hidden){check();unread();}},60000);
})();
