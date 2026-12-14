import"./modulepreload-polyfill-P2Xu9kJm.js";var e=[{id:`tower`,title:`稳稳盖高楼`,route:`games/tower/`,tags:[`盖楼`,`重心`,`汉字`],description:`移动随机出现的房子，让重心留在塔顶。放歪了，高楼会摇摇晃晃地倒下。`,players:`1 位玩家`,duration:`3–8 分钟`,controls:`Xbox 手柄 / 键盘`,art:`tower`,bestKey:`sturdy-tower-best`,bestLabel:`最高`,bestUnit:`层`,accent:`day`},{id:`foxlight`,title:`星光小狐狸`,route:`games/foxlight/`,tags:[`大世界`,`吞噬成长`,`震动手柄`],description:`收集星光长大，吞掉较小的 AI 光灵。探索行星和星云，躲开更大的捕食者。`,players:`1 位玩家`,duration:`2–6 分钟`,controls:`Xbox 手柄 / 键盘 / 触屏`,art:`foxlight`,bestKey:null,accent:`night`},{id:`pulse-maze`,title:`苔藓小迷宫`,route:`games/pulse-maze/`,tags:[`迷宫`,`双模式`,`纯探索`],description:`带着小灯芽走固定迷宫。可以收集种子躲开影团，也可以选择没有影团、没有星星且只有唯一路线的纯走迷宫模式。`,players:`1 位玩家`,duration:`3–7 分钟`,controls:`Xbox 手柄 / 键盘 / 触屏`,art:`pulse-maze`,bestKey:`pulse-maze-best`,bestLabel:`最高光点`,accent:`forest`}];function t(e,t){let n=!1;function r(r,i=`手柄等待连接`){r===n&&r||(n=r,e.classList.toggle(`is-connected`,r),t.textContent=r?`Xbox 手柄已连接`:i)}function i(){navigator.getGamepads&&r(Array.from(navigator.getGamepads()).filter(Boolean).length>0)}window.addEventListener(`gamepadconnected`,e=>{r(!0),t.textContent=e.gamepad.id.toLowerCase().includes(`xbox`)?`Xbox 手柄已连接`:`手柄已连接`}),window.addEventListener(`gamepaddisconnected`,()=>{r(!1,`手柄已断开，重新按按钮连接`)}),i();let a=window.setInterval(i,1200);return{refresh:i,destroy(){window.clearInterval(a)}}}var n=new URL(`/game/`,window.location.origin),r=new URL(`index.html`,n).pathname;window.location.pathname===r&&window.history.replaceState(null,``,n.href);var i=document.getElementById(`gameList`),a=document.getElementById(`featuredArt`),o=document.getElementById(`featureTags`),s=document.getElementById(`featureTitle`),c=document.getElementById(`featureDescription`),l=document.getElementById(`featureStats`),u=document.getElementById(`playLink`),d=document.getElementById(`launchTitle`),f=document.getElementById(`launchControls`),p=document.getElementById(`fullscreenButton`),m=document.getElementById(`libraryCount`),h=document.getElementById(`padPill`),g=document.getElementById(`padText`),_={tower:`
    <span class="card-sun"></span>
    <span class="stack-block stack-one"></span>
    <span class="stack-block stack-two"></span>
    <span class="stack-block stack-three"></span>
    <span class="stack-block stack-four"></span>
    <span class="card-cloud"></span>
  `,foxlight:`
    <span class="fox-moon"></span>
    <span class="fox-star star-a"></span>
    <span class="fox-star star-b"></span>
    <span class="fox-star star-c"></span>
    <span class="fox-pond"></span>
    <span class="fox-flower"></span>
    <span class="fox-figure">
      <span class="fox-face"></span>
      <span class="fox-tail"></span>
    </span>
  `,"pulse-maze":`
    <span class="pulse-glow"></span>
    <span class="pulse-wall pulse-wall-a"></span>
    <span class="pulse-wall pulse-wall-b"></span>
    <span class="pulse-wall pulse-wall-c"></span>
    <span class="pulse-seed pulse-star-a"></span>
    <span class="pulse-seed pulse-star-b"></span>
    <span class="pulse-door"></span>
    <span class="pulse-bud"><i></i></span>
  `},v=0,y=0,b=new Map;function x(e){if(!e.bestKey)return null;try{let t=parseInt(localStorage.getItem(e.bestKey)||`0`,10)||0;return`${e.bestLabel||`最高`} ${t}${e.bestUnit?` ${e.bestUnit}`:``}`}catch{return null}}function S(){m.textContent=String(e.length).padStart(2,`0`),e.forEach((e,t)=>{let n=document.createElement(`button`);n.type=`button`,n.className=`library-item`,n.dataset.game=e.id,n.dataset.index=String(t),n.setAttribute(`aria-pressed`,String(t===v)),n.innerHTML=`
      <span class="library-number">${String(t+1).padStart(2,`0`)}</span>
      <span class="library-copy">
        <strong>${e.title}</strong>
        <small>${e.tags.join(` · `)}</small>
      </span>
      <span class="library-key">A</span>
    `,n.addEventListener(`click`,()=>C(t,{focusList:!0})),i.append(n)}),i.setAttribute(`aria-activedescendant`,`game-option-${e[v].id}`)}function C(t,n={}){v=Math.max(0,Math.min(e.length-1,t));let r=e[v],p=x(r);[...i.children].forEach((t,n)=>{let r=n===v;t.classList.toggle(`is-selected`,r),t.setAttribute(`aria-pressed`,String(r)),t.id=`game-option-${e[n].id}`}),a.className=`feature-art card-art ${r.art}-art`,a.innerHTML=_[r.art]||``,o.innerHTML=r.tags.map(e=>`<span>${e}</span>`).join(``),s.textContent=r.title,c.textContent=r.description,l.innerHTML=`
    <span><b>${r.players}</b></span>
    <span><b>${r.duration}</b></span>
    ${p?`<span>${p}</span>`:``}
  `,u.href=r.route,d.textContent=`启动 ${r.title}`,f.textContent=r.controls,document.body.dataset.accent=r.accent||`day`,n.focusList&&i.children[v]?.focus({preventScroll:!0})}function w(t,n=`keyboard`){n===`stick`&&performance.now()<y||(C((v+t+e.length)%e.length),n===`stick`&&(y=performance.now()+220),window.__gameHouseSelection?.select?.(v))}function T(){window.location.assign(e[v].route)}async function E(){try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{}}function D(e,t){return!!(e?.buttons[t]?.pressed||(e?.buttons[t]?.value||0)>.5)}function O(e,t){let n=D(e,t),r=!!b.get(t);return b.set(t,n),n&&!r}function k(){if(!navigator.getGamepads)return;let e=Array.from(navigator.getGamepads()).find(Boolean);if(!e)return;O(e,12)&&w(-1),O(e,13)&&w(1),(O(e,0)||O(e,9))&&T(),O(e,2)&&E();let t=Number(e.axes?.[1]||0);Math.abs(t)>.55&&w(t<0?-1:1,`stick`)}S(),C(0),t(h,g),p.addEventListener(`click`,E),u.addEventListener(`click`,()=>{window.location.assign(u.href)}),window.addEventListener(`keydown`,e=>{[`ArrowUp`,`KeyW`].includes(e.code)?(e.preventDefault(),w(-1)):[`ArrowDown`,`KeyS`].includes(e.code)?(e.preventDefault(),w(1)):[`Enter`,`Space`].includes(e.code)&&!e.repeat?(e.preventDefault(),T()):e.code===`KeyF`&&!e.repeat&&(e.preventDefault(),E())}),window.setInterval(k,60),window.__gameHouseSelection=Object.freeze({getState:()=>({selected:e[v].id,index:v,open:!1}),select:e=>C(e)});