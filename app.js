const D=QuizData, Q=Quiz, main=document.querySelector('main');
const modes={
  current:{title:'独自看现任',desc:'想着现在的 TA，回看日常相处。',symbol:'♡'},
  past:{title:'独自忆前任',desc:'回到那段恋爱，重温熟悉的片段。',symbol:'◴'},
  duo:{title:'两人一起测',desc:'分别独立作答，看看彼此的视角。',symbol:'∞'}
};
const labels=['完全不符合','比较不符合','有时符合','比较符合','非常符合'];
const breaks=[0,5,10,15,20,25,30,35,39,43,47,51];
const key='relation-screening-v1';
let session=null, archiveType='pairs', season='all', resultTab=0;
try {session=JSON.parse(sessionStorage.getItem(key))}catch{}
if(!session||!modes[session.mode]||!Array.isArray(session.answers)||!Number.isInteger(session.step)||session.step<0||session.step>10) session=null;
function save(){try{sessionStorage.setItem(key,JSON.stringify(session))}catch{}}
function go(hash){if(location.hash==='#'+hash) render();else location.hash=hash}
const page=(code,title,body)=>`<section class="inner"><div class="eyebrow">${code}</div><h1>${title}</h1>${body}</section>`;
const btn=(act,title,style='secondary')=>`<button class="${style}" data-act="${act}">${title}</button>`;
const modeCards=()=>`<div class="cards">${Object.entries(modes).map(([id,m])=>`<button class="mode" data-mode="${id}"><strong>${m.title}</strong><span aria-hidden="true" class="symbol">${m.symbol}</span><small>${m.desc}</small></button>`).join('')}</div>`;
function home(){return `<section class="hero"><div><div class="eyebrow" lang="en">TRANSIT LOVE / RELATIONSHIP TEST</div><h1>换乘恋爱<br><em>前任关系测试</em></h1><p class="lead">如果你们的故事出现在《换乘恋爱》，会是哪一段？用 51 道情境题，重看属于你们的相处片段。</p><div class="actions"><button class="primary" data-act="start"><i class="ticket-icon" aria-hidden="true"></i>${session?(session.phase==='result'?'查看我的结果':'继续上次测试'):'开始测试'}</button><a class="textbtn" href="#guide">了解测试</a></div></div><figure class="visual" aria-label="黄昏站台上的列车"><span class="tape"></span><div class="film"><div class="photo"><img src="hero.webp" alt="暮色中，车窗透出暖光的列车停靠在站台旁"></div><figcaption><span>TRANSIT LOVE</span><span>RELATIONSHIP ARCHIVE</span></figcaption></div><div class="ticketstub" aria-hidden="true"><strong>换乘车票</strong><small>TRANSIT PASS</small></div></figure></section><section class="modes" id="modes"><div class="sectionhead"><h2>选择你的测试方式</h2><small>每人 51 题 · 五级选项</small></div>${modeCards()}</section>`}
function guide(){return page('FIELD GUIDE','测试说明',`<div class="sheet guide"><h3>开始前，先想好同一个人</h3><p>回想现任时，以最近 3–6 个月的常见情况为准。回想前任时，以交往期间的典型情况为准。两人一起测时，在同一设备上轮流完成各自的 51 题。</p><h2>从你的选择，到关系画像</h2><ol><li>前 35 题描述你的相处习惯，共七个维度。部分题目反向计分，每个维度取五题平均。</li><li>后 16 题描述两个人的互动，共八个维度。双人模式取双方平均，单个维度的看法相差超过 1.5 分时，会特别标出。</li><li>只比较有节目参照值的维度。至少有三个可比维度才展示探索性相似度。每个维度等权，平均相差一分，相似度就降低 25 个百分点。</li><li>双人模式尝试两种角色对应，保留更接近的一种。两位角色与关系都达到门槛时，综合相似度由角色对应占 40%、互动占 60% 算出。</li></ol><p>参照来自所附试算稿对节目片段和访谈的整理，尚待逐集复核。结果仅供娱乐与关系讨论。答案暂存在当前浏览器标签页，可刷新继续。</p></div><div class="actions"><a href="#modes" class="primary">选择测试方式</a><a href="#archive" class="secondary">查看节目档案</a></div>`)}
function sourceLinks(note){const refs=[...note.matchAll(/\[(S\d[a-z])\]/g)].map(x=>D.sources[x[1]]).filter(Boolean);return `<p>${note.replace(/\[S\d[a-z]\]/g,'')}</p><div class="refs">${refs.map(([name,url])=>`<a target="_blank" rel="noopener noreferrer" href="${url.replace(/&/g,'&amp;')}">${name}</a>`).join('')}</div>`}
function archive(){
 const isPair=archiveType==='pairs', rows=D[archiveType].filter(c=>season==='all'||c.id.startsWith(season)),axes=isPair?D.relAxes:D.personAxes;
 return page('PROGRAM ARCHIVE','节目档案',`<p class="lead">翻看四季节目里 45 位嘉宾、23 组原前任的试算参照。展开档案，可查看行为观察与素材出处。</p><div class="filter">${[['pairs','原前任关系'],['people','个人嘉宾']].map(([id,label])=>`<button data-type="${id}" aria-pressed="${id===archiveType}">${label}</button>`).join('')}</div><div class="filter">${['all','S1','S2','S3','S4'].map((id,i)=>`<button data-season="${id}" aria-pressed="${id===season}">${i?'第'+['','一','二','三','四'][i]+'季':'全部季数'}</button>`).join('')}</div>${rows.map(c=>{const coverage=c.values.filter(x=>x!=null).length;return `<details class="item"><summary><span>${c.name.replace('×',' × ')} <small class="meta">${c.id.slice(0,2)}</small></span></summary>${sourceLinks(c.note)}<p>参照覆盖 ${coverage}/${axes.length} 维${coverage<3?' · 素材有限，仅作档案':''}</p><p>${axes.flatMap((a,i)=>c.values[i]==null?[]:[a+' '+c.values[i]]).join(' ／ ')}</p></details>`}).join('')}`)
}
function intro(id){let m=modes[id];return page('BOARDING PASS',m.title,`<div class="sheet"><h3>${id==='duo'?'请第一位答题者先拿好设备':'先把 TA 放在心里'}</h3><p>${id==='duo'?'两个人各自完成 35 道个人题和 16 道互动题。第一位完成后，请把设备交给第二位独立作答。':id==='past'?'回答时始终想着同一位前任，以你们交往期间最典型的情况为准。':'回答时始终想着现在的伴侣，以最近 3–6 个月最常发生的情况为准。'}</p><p>每题从「完全不符合」到「非常符合」选一项。可以返回修改，刷新后可继续。</p>${session?'<p class="notice">开始本次测试会替换此标签页里上一次的记录。</p>':''}</div><div class="actions">${btn('begin-'+id,'开始作答','primary')}<a class="secondary" href="#home">返回首页</a></div>`)}
function newSession(mode){session={mode,answers:Array.from({length:mode==='duo'?2:1},()=>Array(51).fill(null)),who:0,step:0,phase:'quiz'};save();go('quiz')}
function quiz(){const {who,step,mode,answers}=session;const start=breaks[step],end=breaks[step+1],a=answers[who],count=a.filter(x=>x!==null).length;
 const heading=step<7?D.personAxes[step]:['表达与照顾','争执时刻','和好与陪伴','未来与回忆'][step-7];
 return page(step<7?'PERSONAL PROFILE':'RELATIONSHIP PROFILE',heading,`<div class="meterrow"><span>${modes[mode].title} · ${mode==='duo'?(who?'第二位':'第一位'):'单方视角'}</span><span id="count">已答 ${count} / 51</span></div><div class="progress"><i style="width:${count/51*100}%"></i></div><form id="questions">${D.questions.slice(start,end).map((q,j)=>{const i=start+j;return `<fieldset><legend><b>${String(i+1).padStart(2,'0')}</b>${q.text}</legend><div class="scale">${labels.map((l,k)=>`<label><input type="radio" name="q${i}" data-index="${i}" value="${k+1}" ${a[i]===k+1?'checked':''}><span><b>${k+1}</b>${l}</span></label>`).join('')}</div></fieldset>`}).join('')}</form><p role="alert" class="error" id="error"></p><div class="actions">${btn('next',step<10?'下一页':mode==='duo'&&who===0?'完成第一份答卷':'查看测试结果','primary')}${step>0?btn('prev','上一页'):''}<a href="#home" class="textbtn">暂存并退出</a></div>`)}
function handoff(){return page('TRANSFER','轮到第二位了',`<div class="sheet"><p>第一份答卷已保存。请把设备交给另一位，独立回想同一段关系，完成后就能一起查看结果。</p></div><div class="actions">${btn('second','开始第二份答卷','primary')}</div>`)}
const behaviorP=['用语言确认心意','先陪伴对方的情绪','尽快谈开分歧','主动和好并商量改变','安排日常相处','尽早讨论长期计划','做决定时考虑共同回忆'];
const behaviorR=['在爱意确认上有落差','需要的照顾与收到的帮助有落差','小分歧升级','一方追问、另一方退开','争执后主动修复','对陪伴频率的期待有落差','对未来安排的时机有落差','共同经历影响当下决定'];
function matchCard(c,person,dual){
 const total=person?7:8, axes=person?behaviorP:behaviorR, lowest=c.axes[0],highest=c.axes.at(-1);
 const v=x=>Number(x.toFixed(2));
 return `<article class="result"><div class="resulthead"><h3>${c.name.replace('×',' × ')}</h3><strong>${(dual?c.total:c.score).toFixed(1)}%</strong></div><p class="meta">探索性${dual?'综合':''}相似度 · ${person?'个人':'互动'}覆盖 ${c.axes.length}/${total} 维</p>${dual?`<p>第一位对应 ${c.roles[0].name}（${c.roles[0].axes.length}/7 维，${c.roles[0].score.toFixed(1)}%），第二位对应 ${c.roles[1].name}（${c.roles[1].axes.length}/7 维，${c.roles[1].score.toFixed(1)}%）。互动相似度 ${c.score.toFixed(1)}%。</p>`:''}<p>最接近的行为是「${axes[lowest.i]}」，你的${dual?'双人平均':''}得分 ${v(lowest.value)}，节目参照 ${lowest.ref}。${highest.gap===0?'所有可比维度均一致。':`差距最大的是「${axes[highest.i]}」，你的得分 ${v(highest.value)}，参照 ${highest.ref}。`}</p><details><summary>查看节目观察</summary>${sourceLinks(c.note)}</details></article>`
}
function metrics(axes,values){return `<div class="sheet metrics">${axes.map((a,i)=>`<div><span>${a}</span><meter min="1" max="5" value="${values[i]}" aria-label="${a}"></meter><em>${values[i].toFixed(2)}</em></div>`).join('')}</div>`}
function result(){const duo=session.mode==='duo', profiles=session.answers.map(Q.profile),merged=duo?Q.merge(profiles[0].relation,profiles[1].relation):{values:profiles[0].relation,differences:[]};
 const relationTab=resultTab===profiles.length;
 const titles=duo?['第一位的个人画像','第二位的个人画像','双人互动画像']:['我的个人画像','单方互动画像'];
 const rel=merged.values, chosen=relationTab?null:profiles[resultTab].person;
 const matches=relationTab?(duo?Q.matchPairs(profiles.map(p=>p.person),rel,D.pairs,D.people):Q.matches(rel,D.pairs)):Q.matches(chosen,D.people);
 const top=matches.slice(0,3);
 return page('SCREENING REPORT','你们的关系放映单',`<p class="lead">${modes[session.mode].title} · ${duo?'双人视角':'单方视角'}。从相似的节目片段，回看自己的相处习惯。</p><div class="filter">${titles.map((t,i)=>`<button aria-pressed="${i===resultTab}" data-tab="${i}">${t}</button>`).join('')}</div><h2>${relationTab?'这段关系的八个维度':titles[resultTab]+' · 七个维度'}</h2>${metrics(relationTab?D.relAxes:D.personAxes,relationTab?rel:chosen)}${relationTab&&merged.differences.length?`<p class="notice">双方对此互动的看法不同，整段关系的匹配置信度下调。${merged.differences.map(i=>D.relAxes[i]+'（'+profiles[0].relation[i]+' / '+profiles[1].relation[i]+'）').join('、')}。</p>`:''}<h2>${relationTab?'相近的原前任组合':'相近的节目角色'}</h2><p class="lead">仅比较有参照值的行为。候选的覆盖维度不同，相似度只供探索。取最多三项，同分优先展示覆盖较多者，仍相同则按档案顺序展示。</p>${top.map(c=>matchCard(c,!relationTab,relationTab&&duo)).join('')}<div class="actions"><a class="secondary" href="#modes">重新测试</a><a class="textbtn" href="#guide">查看计分说明</a></div>`)}
function render(reset=true){
 const route=(location.hash||'#home').slice(1);
 let body;
 if(route==='archive')body=archive();
 else if(route==='guide')body=guide();
 else if(route.startsWith('intro-')&&modes[route.slice(6)])body=intro(route.slice(6));
 else if(route==='quiz'&&session)body=session.phase==='result'?result():session.phase==='handoff'?handoff():quiz();
 else body=home();
 main.innerHTML=body;
 document.querySelectorAll('nav a').forEach(a=>{const active=a.hash==='#'+(route==='modes'?'home':route);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(reset){if(route==='modes')document.querySelector('#modes')?.scrollIntoView();else window.scrollTo(0,0)}
}
main.addEventListener('change',e=>{const input=e.target;if(!input.matches('[data-index]'))return;session.answers[session.who][+input.dataset.index]=+input.value;save();const n=session.answers[session.who].filter(x=>x!=null).length;document.querySelector('#count').textContent='已答 '+n+' / 51';document.querySelector('.progress i').style.width=n/51*100+'%';document.querySelector('#error').textContent=''});
main.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const {mode,type,season:s,tab,act}=b.dataset;
 if(mode)return go('intro-'+mode);
 if(type||s){if(type)archiveType=type;if(s)season=s;return render(false)}
 if(tab!==undefined){resultTab=+tab;return render(false)}
 if(act==='start')return go(session?'quiz':'modes');
 if(act?.startsWith('begin-'))return newSession(act.slice(6));
 if(act==='second'){session.who=1;session.step=0;session.phase='quiz'}
 else if(act==='prev'){session.step--}
 else if(act==='next'){
   const missing=session.answers[session.who].findIndex((x,i)=>i>=breaks[session.step]&&i<breaks[session.step+1]&&x==null);
   if(missing>=0){document.querySelector('#error').textContent='请选择第 '+(missing+1)+' 题的答案。';document.querySelector('[name="q'+missing+'"]').focus();return}
   if(session.step<10)session.step++;
   else if(session.mode==='duo'&&session.who===0)session.phase='handoff';
   else {session.phase='result';resultTab=0}
 }else return;
 save();render();
});
window.addEventListener('hashchange',()=>render());render();
