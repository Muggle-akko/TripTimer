// Independent visual proposal. No imports from storage, notification, or app startup.
const ICONS = {
  train: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M12 3v8M8 21l1-3m7 3-1-3"/><path d="M8 15h.01M16 15h.01"/>',
  water: '<path d="M12 3c-1.7 3.5-5 5.6-5 9a5 5 0 0 0 10 0c0-3.4-3.3-5.5-5-9Z"/><path d="M4.5 8C3.4 10 2 11.4 2 13.3a3.3 3.3 0 0 0 3.2 3.3M10 13a2 2 0 0 0 2 2"/>',
  stand: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m6 15 6-6 6 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  settings: '<path d="M3 6h6m4 0h8M3 12h12m4 0h2M3 18h2m4 0h12M9 3v6m6 0v6M5 15v6"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
};

function icon(name, size = 17) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

const events = [
  { id: 'water', label: '喝水', time: '17:20', minute: 1040, color: '#80b0d0', tone: '柔蓝', enabled: true },
  { id: 'stand', label: '站立', time: '17:30', minute: 1050, color: '#d29b88', tone: '柔橙', enabled: true },
  { id: 'eye', label: '护眼', time: '17:40', minute: 1060, color: '#b3a0d3', tone: '淡紫', enabled: true },
];
const START = 540;
const END = 1080;
let now = 1031.85;
let selectedEvent = null;

function ledText(text, className = '') {
  return `<span class="fine-led ${className}">${text}</span>`;
}

function route(compact = false) {
  return `<div class="led-route" data-compact="${compact}" aria-label="工作线路时间轴">
    <div class="progress-lamps" aria-hidden="true">${Array.from({length: compact ? 57 : 65}, (_, index) => `<i data-lamp="${index}" data-total="${compact ? 57 : 65}"></i>`).join('')}</div>
    <span class="train-position" aria-hidden="true">${icon('train')}</span>
    ${events.map(event => `<button type="button" class="event-pin" data-event="${event.id}" aria-label="${event.label}提醒 ${event.time}" aria-pressed="false" title="${event.label} · ${event.time}" style="--event-color:${event.color};--event-left:${(event.minute - START) / (END - START) * 100}%"><i aria-hidden="true"></i></button>`).join('')}
  </div>`;
}

document.querySelector('#dashboard').innerHTML = `
  <div class="station-dashboard">
    <header class="station-header"><span class="station-brand">${icon('train')}Time Journey</span><span class="station-date">9月10日周四</span><button class="station-icon-button" type="button" id="collapse-preview" aria-label="预览收起态">${icon('chevron',18)}</button></header>
    <div class="station-body">
      <section class="station-journey" aria-label="当前班次">
        <div class="station-service-heading"><div class="station-service-identity"><div class="station-line"><span class="station-line-mark"></span>工作线路<span class="station-service-code">G910-1</span></div><h1>工作日号</h1></div><span class="station-state" data-state="active"><i></i><span id="journey-state">行进中</span></span></div>
        <section class="led-panel" aria-label="细点阵倒计时与灯点进度">
          <div class="led-panel-label"><span id="countdown-label">距离到站</span><span class="led-panel-clock"><em>现在</em><time id="now-clock">17:11</time></span></div>
          <div class="fine-countdown" role="timer" aria-label="距离到站"><div class="timer-reading"><span class="timer-unit">${ledText('00', 'main-hours')}<small>时</small></span>${ledText(':','timer-colon')}<span class="timer-unit">${ledText('48','main-minutes')}<small>分</small></span>${ledText(':','timer-colon')}<span class="timer-unit">${ledText('09','main-seconds')}<small>秒</small></span></div></div>
          <div class="led-route-times"><span><time>09:00</time>发车</span><span>到站<time>18:00</time></span></div>
          ${route()}
          <div class="led-route-caption"><span class="pin-detail" id="pin-detail">正朝终点前进</span><span>专注进度 <b id="focus-progress">89%</b></span></div>
        </section>
      </section>
      <section class="station-next-stop" aria-label="下一站"><span class="station-next-icon" id="next-icon">${icon('water',20)}</span><div class="station-next-copy"><small id="next-heading">下一站</small><strong id="next-label">喝水</strong></div><div class="station-next-time"><time id="next-time">17:20</time><small id="next-remaining">9 分钟后</small></div></section>
      <section class="station-reminders"><div class="station-section-heading"><h2>沿途提醒</h2><span class="station-text-button" style="display:flex;align-items:center;gap:6px">设置 ${icon('arrow',13)}</span></div><div class="station-reminder-switches">${events.map(event => `<button type="button" class="station-reminder-toggle" data-toggle="${event.id}" data-enabled="true" aria-label="${event.label}提醒开关" aria-pressed="true">${icon(event.id,15)}<span>${event.label}</span><i aria-hidden="true">${icon('check',10)}</i></button>`).join('')}</div></section>
      <section class="station-services"><div class="station-section-heading"><h2>今日班次 <span>4</span></h2><span class="station-running-count" style="margin-left:auto">1 班运行中</span><span style="color:#aaaab4;margin-left:8px">${icon('plus',15)}</span></div><div class="station-service-list">
        <div class="station-service-row" data-selected="true" data-state="active"><span class="station-board-code">G910-1</span><span class="station-board-info"><strong>工作日号</strong><small>09:00 → 18:00</small></span><span class="station-board-state"><span><i class="station-selected-dot"></i><span id="row-state">行进中</span></span><small id="row-progress">89%</small></span><span class="station-board-progress"><i id="row-progress-fill" style="width:89%"></i></span></div>
        <div class="station-service-row" data-state="upcoming"><span class="station-board-code">D910-2</span><span class="station-board-info"><strong>Vibe Coding号</strong><small>19:30 → 21:30</small></span><span class="station-board-state"><span>待发车</span></span></div>
      </div></section>
    </div>
    <footer class="station-footer"><div class="widget-actions"><span class="mock-action">${icon('list',14)}班次</span><span class="mock-action">${icon('settings',14)}配置</span><span class="mock-action">${icon('bell',14)}开启通知</span></div></footer>
  </div>`;

document.querySelector('#compact').innerHTML = `<div class="compact-top">${icon('train',23)}<div class="compact-identity"><div class="compact-title">工作日号 <span>· G910-1</span></div><div class="compact-next"><i></i><span id="compact-next">下一站 喝水 · 17:20</span></div></div><div class="compact-countdown">${ledText('00:48', 'compact-digits')}<small class="compact-countdown-label">距到站 · 时:分</small></div></div>${route(true)}`;

document.querySelector('#legend').innerHTML = events.map(event => `<button type="button" class="legend-row" data-legend="${event.id}" aria-pressed="false"><i class="legend-dot" style="--legend-color:${event.color}"></i><strong>${event.label}</strong><span>${event.tone} · ${event.time}</span></button>`).join('');

// Same outline icon and typography style as the current dashboard, without pixel icons.
const actionStyle = document.createElement('style');
actionStyle.textContent = '.mock-action{display:flex;align-items:center;justify-content:center;gap:7px;min-height:32px;padding:0 5px;border-radius:6px;background:#2b2b30;color:#c1c1cb;font-size:11px}';
document.head.append(actionStyle);

// All numbers are genuine font-shaped text. CSS masks provide the LED lattice.
function render() {
  const remainingSeconds = Math.max(0, Math.round((END-now)*60));
  const hh = String(Math.floor(remainingSeconds/3600)).padStart(2,'0');
  const mm = String(Math.floor(remainingSeconds%3600/60)).padStart(2,'0');
  const ss = String(remainingSeconds%60).padStart(2,'0');
  document.querySelector('.main-hours').textContent=hh;
  document.querySelector('.main-minutes').textContent=mm;
  document.querySelector('.main-seconds').textContent=ss;
  document.querySelector('.compact-digits').textContent=`${hh}:${mm}`;
  document.querySelector('.fine-countdown').setAttribute('aria-label',`距离到站 ${hh} 小时 ${mm} 分 ${ss} 秒`);
  const completed = now >= END;
  const progress = Math.min(1, Math.max(0,(now-START)/(END-START)));
  const activeProgress = Math.round(Math.min(1,Math.max(0,(now-START-120)/420))*100);
  document.querySelector('#now-clock').textContent=`${Math.floor(now/60)}:${String(Math.floor(now%60)).padStart(2,'0')}`;
  document.querySelector('#countdown-label').textContent=completed?'今日旅程已完成':'距离到站';
  document.querySelector('#journey-state').textContent=completed?'已抵达':'行进中';
  document.querySelector('#row-state').textContent=completed?'已抵达':'行进中';
  document.querySelector('#focus-progress').textContent=`${activeProgress}%`;
  document.querySelector('#row-progress').textContent=`${activeProgress}%`;
  document.querySelector('#row-progress-fill').style.width=`${activeProgress}%`;
  document.querySelector('.station-running-count').textContent=completed?'0 班运行中':'1 班运行中';
  document.querySelectorAll('.led-route').forEach(element=>{
    element.style.setProperty('--train-position',`${progress*100}%`);
    element.querySelectorAll('[data-lamp]').forEach(lamp=>lamp.classList.toggle('lit',Number(lamp.dataset.lamp)/(Number(lamp.dataset.total)-1) <= progress));
    let lastX=-Infinity, lane=0;
    element.querySelectorAll('.event-pin').forEach(button=>{
      const event=events.find(item=>item.id===button.dataset.event);
      button.hidden=!event.enabled;
      if (!event.enabled) return;
      const x=(event.minute-START)/(END-START)*element.clientWidth;
      lane=x-lastX < 14 ? (lane+1)%2 : 0;
      lastX=x;
      button.dataset.lane=String(lane);
      button.style.setProperty('--event-top', `${20+lane*8}px`);
      button.dataset.past=String(now>event.minute);
      button.setAttribute('aria-pressed',String(event.id===selectedEvent));
    });
  });
  const selected=events.find(event=>event.id===selectedEvent && event.enabled);
  const detail=document.querySelector('#pin-detail');
  if (selected) {
    detail.innerHTML=`<i class="detail-dot" aria-hidden="true"></i>${selected.label} · ${selected.time}`;
    detail.style.setProperty('--detail-color',selected.color);
  } else detail.textContent=completed?'这一程，辛苦了':'正朝终点前进';
  document.querySelector('#node-explanation').textContent=selected?`${selected.label} · ${selected.time}。主面板和收起态同步显示，颜色配合文字提示。`:'点击彩色节点可查看名称和时间；位置接近的节点轻微错开，避免盖住彼此。';
  document.querySelectorAll('[data-legend]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.legend===selectedEvent)));
  const next=events.find(event=>event.enabled && event.minute >= now);
  document.querySelector('#next-icon').innerHTML=icon(next?next.id:'train',20);
  document.querySelector('#next-label').textContent=next?next.label:completed?'工作日号':'下班';
  document.querySelector('#next-heading').textContent=completed?'下次出发':'下一站';
  document.querySelector('#next-time').textContent=next?next.time:completed?'明日 09:00':'18:00';
  document.querySelector('#next-remaining').textContent=next? (next.minute===now?'现在':`${Math.ceil(next.minute-now)} 分钟后`):completed?'今天辛苦了':`${Math.ceil(END-now)} 分钟后`;
  document.querySelector('#compact-next').textContent=next?`下一站 ${next.label} · ${next.time}`:completed?'已抵达 · 今天辛苦了':'下一站 下班 · 18:00';
  document.querySelector('.compact-next i').style.background=next?next.color:'#92929b';
  document.documentElement.dataset.rendered='true';
}

function selectEvent(id) {
  const event=events.find(item=>item.id===id);
  if (!event.enabled) return;
  selectedEvent=selectedEvent===id?null:id;
  render();
}
document.querySelectorAll('.event-pin').forEach(button=>button.addEventListener('click',()=>selectEvent(button.dataset.event)));
document.querySelectorAll('[data-legend]').forEach(button=>button.addEventListener('click',()=>selectEvent(button.dataset.legend)));
document.querySelectorAll('[data-toggle]').forEach(button=>button.addEventListener('click',()=>{
  const event=events.find(item=>item.id===button.dataset.toggle);
  event.enabled=!event.enabled;
  if (!event.enabled && selectedEvent===event.id) selectedEvent=null;
  button.dataset.enabled=String(event.enabled);
  button.setAttribute('aria-pressed',String(event.enabled));
  button.querySelector('i').innerHTML=event.enabled?icon('check',10):'';
  render();
}));
document.querySelectorAll('[data-demo]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-demo]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  now=button.dataset.demo==='arrived'?1080:button.dataset.demo==='reminder'?1040:1031.85;
  selectedEvent=button.dataset.demo==='reminder'?'water':null;
  render();
}));
document.querySelector('#collapse-preview').addEventListener('click',()=>{
  document.querySelector('#compact').scrollIntoView({block:'center',behavior:'instant'});
  document.querySelector('.compact-sample .event-pin').focus({preventScroll:true});
});
new ResizeObserver(()=>render()).observe(document.querySelector('.proposal-columns'));
render();
