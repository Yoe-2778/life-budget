(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cards = [
    {id:'margin', name:'余裕', copy:'临时多一件事，也不用把一周的安排全推倒。', color:'#e4e8d7'},
    {id:'freedom', name:'自由', copy:'留一个晚上，由自己决定怎么过。', color:'#e9e0c8'},
    {id:'progress', name:'成就', copy:'把搁了很久的作品，往做完再推进一步。', color:'#efdfd2'},
    {id:'company', name:'陪伴', copy:'和一个重要的人，好好吃一顿饭。', color:'#edddd5'},
    {id:'explore', name:'探索', copy:'去一个没去过的地方，看看平常看不到的东西。', color:'#e1e8d9'},
    {id:'rest', name:'休息', copy:'留一个下午，累了就睡，醒了再说。', color:'#e5e4ec'},
  ];
  const openingBudget = 10;
  const events = [
    ["overtime","临时加班",7,"接下来三周，每周有两个晚上要加班。之前排好的晚间计划得少一些。","你想让手头的项目继续往前，还是给自己留一个能喘口气的晚上？"],
    ["old-friend","老朋友约见",8,"下旬正赶上盘点，你有两个晚上走不开。很久没见的朋友恰好回来，只待到周日。","要腾出一个晚上见面的话，你愿意往后挪哪件事？"],
    ["commute","通勤改道",9,"常坐的地铁路段维修，这个月每天回家都要多花二十分钟。原本刚刚好的晚间时间变短了。","你想把计划排得松一点，还是守住做了一半的事？"],
    ["repair","家里要维修",8,"维修师傅只能在周末上门，这个月有两个下午得在家等。其他事要改到更少的时段里。","你会把剩下的空档排满，还是故意空出一段不用赶的时间？"],
    ["deadline","工作节点提前",7,"一个工作项目的交付节点提前了一周。你需要把几个原本可以自由安排的时段，先留给这项工作。","完成工作之外，你还想给自己的哪个计划留一点进度？"],
    ["recovery","这一阵没歇够",7,"连续几天睡得少。即使日程表还有空格，你估计这个月能用的精力比原来少。","你愿意把哪件事放慢一点，让自己不用硬撑着做完所有计划？"],
  ].map(([id, name, budget, story, prompt]) => ({id, name, budget, story, prompt}));
  const findEvent = id => events.find(event => event.id === id);
  function drawEvent(previousId) {
    const pool = events.filter(event => event.id !== previousId);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const storageKey = 'life-budget-club:v1';
  const sum = a => a.reduce((n, v) => n + v, 0);
  const empty = (previousEventId = null) => ({phase:0, plan:cards.map(() => 0), revised:null, eventId:null, previousEventId});
  const valid = a => Array.isArray(a) && a.length === cards.length && a.every(n => Number.isInteger(n) && n >= 0 && n <= openingBudget);
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (!data || !Number.isInteger(data.phase) || data.phase < 0 || data.phase > 4 || !valid(data.plan) || sum(data.plan) > openingBudget) return empty();
      // Older saves with a revised plan already played the original overtime event.
      if (data.eventId === undefined) data.eventId = data.revised ? 'overtime' : null;
      const event = findEvent(data.eventId);
      // If an event was removed, keep the original allocation and let the player redraw.
      if (data.eventId !== null && !event) return {...empty(), phase:1, plan:data.plan};
      data.previousEventId = findEvent(data.previousEventId)?.id ?? null;
      if (data.revised !== null && (!event || !valid(data.revised) || sum(data.revised) > openingBudget || sum(data.plan) !== openingBudget)) return empty();
      if (data.phase >= 2 && !data.revised) return empty();
      if (data.phase >= 3 && sum(data.revised) !== event.budget) return empty();
      // Both the old confirmation screen (3) and old receipt (4) have final allocations.
      if (data.phase === 4) data.phase = 3;
      delete data.kept;
      return data;
    } catch { return empty(); }
  }
  let state = load();
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Game still works without storage. */ } };
  const steps = [...document.querySelectorAll('.steps li')];
  const choices = $('choices');
  const next = $('next');
  const hints = $('play-hint');
  const budgetLabel = $('budget-label');
  const budgetValue = $('budget-value');
  const coinLine = $('coin-line');
  const stageCopy = $('stage-copy');
  const stageKicker = $('stage-kicker');
  const playTitle = $('play-title');
  const copy = {
    1: ['第一轮 / 理想预算', '下个月，你想怎么过？', '基本开销和责任已经安排好。这 10 枚筹码，是还能由你支配的时间和精力。'],
    2: ['第二轮 / 生活变故', '计划要改一改了。', '先看看抽到了什么，再决定要从哪里收回筹码。'],
  };
  choices.innerHTML = cards.map(({id,name,copy,color}, i) => `
    <li class="choice" style="--tile:${color}">
      <div class="choice-top"><span class="choice-icon"><svg aria-hidden="true"><use href="#${id}"/></svg></span><h2>${name}</h2></div>
      <p class="choice-description">${copy}</p>
      <div class="adjust">
        <button type="button" data-index="${i}" data-delta="-1" aria-label="减少一枚：${name}">−</button>
        <output class="coin-count" aria-label="${name}的筹码" aria-live="off"></output>
        <button type="button" data-index="${i}" data-delta="1" aria-label="增加一枚：${name}">+</button>
      </div>
      <p class="original-count" hidden></p>
    </li>`).join('');
  const rows = [...choices.children].map(row => ({
    down:row.querySelector('[data-delta="-1"]'),
    up:row.querySelector('[data-delta="1"]'), count:row.querySelector('output'), original:row.querySelector('.original-count'),
  }));
  const coins = Array.from({length:openingBudget}, () => coinLine.appendChild(document.createElement('i')));
  function setDisabled(element, disabled) { element.setAttribute('aria-disabled', String(disabled)); }
  function renderPlay() {
    const {phase, plan, revised, eventId} = state;
    const values = phase === 1 ? plan : revised;
    const event = findEvent(eventId);
    const total = sum(values), limit = phase === 1 ? openingBudget : event.budget, remaining = limit - total;
    if (playTitle.textContent !== copy[phase][1]) {
      [stageKicker.textContent, playTitle.textContent, stageCopy.textContent] = copy[phase];
      steps.forEach((step, i) => i === phase - 1 ? step.setAttribute('aria-current','step') : step.removeAttribute('aria-current'));
      $('back').textContent = phase === 1 ? '← 返回首页' : '← 上一步';
      $('event-card').hidden = phase !== 2;
      if (phase === 2) {
        $('event-title').textContent = event.name;
        $('event-budget').textContent = `${openingBudget} → ${event.budget} 枚`;
        $('event-story').textContent = event.story;
        $('event-prompt').textContent = event.prompt;
      }
    }
    budgetLabel.textContent = remaining < 0 ? '还需收回' : '还可分配';
    budgetValue.textContent = `${Math.abs(remaining)} 枚`;
    coins.forEach((coin, i) => {
      coin.hidden = i >= Math.max(total, limit);
      coin.className = i >= total ? '' : i >= limit ? 'over' : 'filled';
    });
    rows.forEach(({down,up,count,original}, i) => {
      if (count.value !== String(values[i])) {
        const previous = count.value;
        count.value = values[i];
        count.dataset.empty = values[i] === 0;
        if (previous && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          count.animate([{transform:'scale(.93)'}, {transform:'scale(1.09)'}, {transform:'scale(1)'}], {duration:190});
        }
      }
      original.hidden = phase !== 2;
      if (phase === 2) original.textContent = `原计划 ${plan[i]} 枚`;
      setDisabled(down, values[i] === 0);
      setDisabled(up, remaining <= 0);
    });
    const ready = remaining === 0;
    const hint = ready ? `已分配 ${limit} 枚，可以继续。` : remaining < 0 ? `还需收回 ${-remaining} 枚。` : `还有 ${remaining} 枚可以分配。`;
    if (hints.textContent !== hint) hints.textContent = hint;
    next.textContent = phase === 1 ? '锁定并抽事件卡' : '查看我的生活小票';
    setDisabled(next, !ready);
  }
  function resultMessage() {
    const event = findEvent(state.eventId);
    return {
      ...readLifeBudget(cards, state.plan, state.revised, event),
      eventLabel: `本局事件：${event.name}`,
      total: event.budget,
      difference: `−${openingBudget - event.budget}`,
      prompt: `同样少了 ${openingBudget - event.budget} 枚，你会从哪里拿？`,
    };
  }
  const badgeColors = {
    same: ['#275341','#e4eee4'], added: ['#1f5347','#cce9de'], more: ['#1f5347','#cce9de'],
    less: ['#91432d','#f9e5d9'], paused: ['#794b30','#f5e9d2'], empty: ['#737b70', 'transparent'],
  };
  function renderResult() {
    const {title,text,note,rows,eventLabel,total,difference,prompt} = resultMessage();
    $('receipt-event').textContent = eventLabel;
    $('receipt-opening').textContent = openingBudget;
    $('receipt-total').textContent = total;
    $('receipt-delta').textContent = difference;
    $('receipt-footer').textContent = prompt;
    $('receipt-title').replaceChildren(...title.split(/(?<=，)/).map(phrase => {
      const span = document.createElement('span');
      span.textContent = phrase;
      return span;
    }));
    $('receipt-copy').replaceChildren(...text.split(/(「[^」]+」|\d+ 枚)/).map((part,i) => {
      if (i % 2 === 0) return part;
      const emphasis = document.createElement('strong');
      emphasis.textContent = part;
      return emphasis;
    }));
    $('receipt-note').textContent = note;
    $('receipt-items').innerHTML = rows.map(({id, name, from, to, label, kind}) => {
      const [ink, paper] = badgeColors[kind];
      return `<tr data-kind="${kind}">
        <th scope="row"><span class="receipt-item"><svg aria-hidden="true"><use href="#${id}"/></svg>${name}</span></th>
        <td>${from}</td><td>${to}</td>
        <td><span style="--label-ink:${ink};--label-paper:${paper}">${label}</span></td>
      </tr>`;
    }).join('');
    $('download-status').textContent = '';
  }
  function show(focus = false) {
    const {phase} = state;
    $('landing').hidden = phase !== 0;
    $('play').hidden = phase < 1 || phase > 2;
    $('result').hidden = phase !== 3;
    if (phase === 3) renderResult();
    else if (phase) renderPlay();
    if (focus) {
      window.scrollTo(0,0);
      (phase === 0 ? $('start') : phase === 3 ? $('result-title') : playTitle).focus({preventScroll:true});
    }
  }
  function go(phase) { state.phase = phase; save(); show(true); }
  $('start').addEventListener('click', () => go(1));
  $('back').addEventListener('click', () => go(state.phase - 1));
  $('edit').addEventListener('click', () => go(2));
  $('restart').addEventListener('click', () => { state = empty(state.eventId ?? state.previousEventId); go(1); });
  choices.addEventListener('click', ({target}) => {
    const button = target.closest('button[data-index]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const i = Number(button.dataset.index);
    const values = state.phase === 1 ? state.plan : state.revised;
    values[i] += Number(button.dataset.delta);
    if (state.phase === 1) state.revised = null;
    save(); renderPlay();
  });
  next.addEventListener('click', () => {
    if (next.getAttribute('aria-disabled') === 'true') return;
    if (state.phase === 1) {
      state.eventId ??= drawEvent(state.previousEventId).id;
      state.revised ??= [...state.plan];
    }
    go(state.phase + 1);
  });
  // Share the page's vector artwork with the PNG, without a second set of icons.
  async function receiptIcon(id) {
    const symbol = $(id);
    const stroke = id === 'balance' ? '#f6d594' : '#27483f';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="${symbol.getAttribute('viewBox')}"
      fill="none" stroke="${stroke}" stroke-width="${id === 'balance' ? 1.8 : 2.15}"
      stroke-linecap="round" stroke-linejoin="round">${symbol.innerHTML}</svg>`;
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();
    return image;
  }
  async function drawReceipt() {
    const {title,text,note,rows,eventLabel,total,difference,prompt} = resultMessage();
    const [logo,...icons] = await Promise.all(['balance',...rows.map(row => row.id)].map(receiptIcon));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const serif = '"Songti SC",SimSun,serif';
    const sans = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
    const ink = '#213831', muted = '#53665a', green = '#214a3e';
    function line(text,x,y,size,color=ink,weight=400,font=sans) {
      ctx.font = `${weight} ${size}px ${font}`;
      ctx.fillStyle = color;
      ctx.fillText(text,x,y);
    }
    function rect(x,y,width,height,radius,color) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(x,y,width,height,radius); ctx.fill();
    }
    // Keep short quoted names, quantities and closing punctuation together.
    function wrap(text, font, width) {
      ctx.font = font;
      const tokens = text.match(/(?:「[^」]+」|\d+ 枚|.)[，。！？；、」…]*/gu);
      const lines = [];
      let row = '';
      for (const token of tokens) {
        if (row && ctx.measureText(row + token).width > width) {
          lines.push(row);
          row = '';
        }
        row += token;
      }
      return [...lines, row];
    }
    function rule(y,dashed=false) {
      ctx.setLineDash(dashed ? [8,7] : []); ctx.strokeStyle = dashed ? '#b3b5a5' : '#e1e2d6';
      ctx.beginPath(); ctx.moveTo(dashed ? 58 : 104,y); ctx.lineTo(dashed ? 842 : 796,y); ctx.stroke(); ctx.setLineDash([]);
    }
    const heading = wrap(title, `700 44px ${serif}`, 692);
    if (heading.length > 1 && title.includes('，')) heading.splice(0, heading.length, ...title.split(/(?<=，)/));
    const story = wrap(text, `24px ${sans}`, 692);
    const reflection = wrap(note, `600 27px ${serif}`, 606);
    const storyY = 203 + (heading.length - 1) * 58 + 55;
    const quoteY = storyY + (story.length - 1) * 39 + 32;
    const quoteHeight = reflection.length * 43 + 36;
    const tearY = quoteY + quoteHeight + 33;
    const headerY = tearY + 49;
    const totalY = headerY + 26 + rows.length * 55;
    const bottom = totalY + 146;
    canvas.width = 900;
    canvas.height = bottom + 52;
    ctx.fillStyle = '#eae8dc'; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#244b3e20';
    for (let x=22; x<900; x+=24) for (let y=24; y<canvas.height; y+=24) ctx.fillRect(x,y,2,2);
    rect(58,45,784,bottom-45,[18,18,0,0],'#fffdf5');
    ctx.beginPath(); ctx.moveTo(58,bottom);
    for (let x=58; x<842; x+=16) { ctx.lineTo(x+8,bottom+10); ctx.lineTo(x+16,bottom); }
    ctx.fill();
    rect(58,45,784,86,[18,18,0,0],green);
    ctx.drawImage(logo,104,68,40,40);
    line('人生预算局 / 生活小票',156,97,25,'#fffbee',700);
    ctx.textAlign = 'right'; line(eventLabel,796,97,22,'#ffe0a0',500); ctx.textAlign='left';
    heading.forEach((row,i) => line(row,104,203+i*58,44,green,700,serif));
    story.forEach((row,i) => line(row,104,storyY+i*39,24,muted));
    rect(104,quoteY,692,quoteHeight,12,'#f9eed6');
    line('“',123,quoteY+75,76,'#b56640',700,'Georgia,serif');
    reflection.forEach((row,i) => line(row,166,quoteY+50+i*43,27,'#6c3825',600,serif));
    rule(tearY,true);
    for (const x of [58,842]) {
      ctx.fillStyle = '#eae8dc'; ctx.beginPath(); ctx.arc(x,tearY,13,0,2*Math.PI); ctx.fill();
    }
    line('生活项目',117,headerY,21,muted,600);
    ctx.textAlign='center';
    line('原预算',425,headerY,21,muted,600); line('调整后',573,headerY,21,muted,600);
    line('变化',720,headerY,21,muted,600);
    rows.forEach(({name,from,to,label,kind},i) => {
      const y = headerY+52+i*55;
      const [color,background] = badgeColors[kind];
      rule(y-36);
      ctx.drawImage(icons[i],117,y-28,39,39);
      ctx.textAlign='left'; line(name,170,y,24,ink,600);
      ctx.textAlign='center'; line(String(from),425,y,24,muted); line(String(to),573,y,25,kind === 'empty' ? muted : ink,700);
      rect(679,y-26,82,36,7,background); line(label,720,y,21,color,600);
    });
    rect(104,totalY,692,60,9,'#e6eee3');
    ctx.textAlign='left'; line('筹码合计',117,totalY+39,24,green,700);
    ctx.textAlign='center'; line(String(openingBudget),425,totalY+39,25,green,700);
    line(String(total),573,totalY+39,25,green,700); line(difference,720,totalY+39,25,green,700);
    ctx.textAlign='left'; line(prompt,104,totalY+112,22,muted);
    for (let x=666; x<790; x+=27) {
      for (const [start,w] of [[0,3],[6,2],[11,6],[20,2]]) ctx.fillRect(x+start,totalY+88,w,34);
    }
    return canvas;
  }
  $('download').addEventListener('click', async () => {
    const status = $('download-status');
    const button = $('download');
    if (button.getAttribute('aria-disabled') === 'true') return;
    setDisabled(button,true);
    const fail = () => { setDisabled(button,false); status.textContent = '图片暂时没能生成，请重试。'; };
    try {
      const canvas = await drawReceipt();
      canvas.toBlob(blob => {
        if (!blob) { fail(); return; }
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url; link.download = '人生预算局-我的生活小票.png';
        document.body.append(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        setDisabled(button,false); status.textContent = '已生成 PNG 小票。';
      }, 'image/png');
    } catch { fail(); }
  });
  show();
})();
