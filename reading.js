// Read the two completed allocations only. A snapshot cannot tell us which coin moved first.
function readLifeBudget(cards, plan, revised, event) {
  const moments = {
    overtime: '接下来三周，每周有两个晚上要留给工作。',
    'old-friend': '老朋友只待到周日，偏偏你有两个晚上走不开。',
    commute: '回家的路每天多了二十分钟，晚上的时间就短了一截。',
    repair: '两个周末的下午得在家等维修师傅，剩下的空档更难排了。',
    deadline: '项目要提前一周交，自己的计划也得跟着改。',
    recovery: '连着几天没睡够，日历上明明有空，精力却跟不上了。',
  };
  const scenes = {
    margin: {
      title:'日历里有一格，空着也好。',
      note:'有些空白，到了临时有事的那天才用得上。哪怕只是赶不上这班车，也还有时间慢慢等下一班。',
      less:'空档比原来少了。好在临时多一件事时，你还有一点挪动的余地。',
    },
    freedom: {
      title:'这个晚上，还是你说了算。',
      note:'回到家，换好衣服，再想今晚要做什么。能把决定留到那一刻，本身就很难得。',
      less:'能自己安排的时间短了些。哪怕只够在楼下多走一圈，往哪里走、什么时候回家，也由你来定。',
    },
    progress: {
      title:'那件想做完的事，还在。',
      note:'忙完别人等着你交的东西，还有一件事是你自己想做的。翻到上次停下的那一页，就可以接着往下写了。',
      less:'这次也许只够写两行、改一小段。下次再打开时，你还是比上一次多走了一点。',
    },
    company: {
      title:'那顿饭，还在你的日历里。',
      note:'有些近况，隔着手机总是三两句就说完了。坐到对面，才有机会听见那句「其实啊……」后面的话。',
      less:'见面的时间短了些，但还有机会坐到对面，听一听那句「最近还好」后面的故事。',
    },
    explore: {
      title:'你给陌生的风景留了个位置。',
      note:'经过熟悉的路口时，你可以往平时不走的方向拐个弯。回家时，也许就多了一家想再去的小店。',
      less:'去远处的计划可以缩短。即使只够走进一条没走过的小巷，这个月也能有一点新鲜事。',
    },
    rest: {
      title:'累的时候，你还可以停一停。',
      note:'想象一下，下午困了就把手机扣在桌上，安心睡一会儿。那段时间，你已经提前给自己留好了。',
      less:'休息的时间也被挤掉了一些。好在累的时候，你还给自己留了一段可以什么都不赶的时间。',
    },
  };
  const labels = {added:'新留', more:'多留', same:'保留', less:'放慢', paused:'暂缓', empty:'—'};
  const rows = cards.map(({id,name}, i) => {
    const from = plan[i], to = revised[i], delta = to - from;
    const kind = delta > 0 ? (from ? 'more' : 'added')
      : delta < 0 ? (to ? 'less' : 'paused') : (to ? 'same' : 'empty');
    return {id, name, from, to, delta, kind, label:labels[kind]};
  });
  const biggest = (items, value) => {
    const max = Math.max(...items.map(value));
    return items.filter(row => value(row) === max);
  };
  // Highlight an increase, then a protected allocation, then a reduced but still present one.
  // Equal changes stay together; never break a tie by card order.
  const gains = rows.filter(row => row.delta > 0);
  const steady = rows.filter(row => row.kind === 'same');
  const focus = gains.length ? biggest(gains, r => r.delta)
    : biggest(steady.length ? steady : rows, r => r.to);
  const cuts = rows.filter(row => row.delta < 0 && !focus.includes(row));
  const cost = biggest(cuts, r => -r.delta);
  const names = list => list.map(row => row.name).join('、');
  const describeCost = () => {
    if (!cost.length) return '';
    if (cost.length > 1) return `你给${names(cost)}各减了 ${-cost[0].delta} 枚，`;
    const {name,from,to} = cost[0];
    return to ? `你把「${name}」从 ${from} 枚减到 ${to} 枚，` : `你把「${name}」暂时搁到一旁，`;
  };
  let title, note, observation;
  if (focus.length > 1) {
    const first = focus[0];
    const ties = focus.map(row => row.id).join('+');
    const sharedScenes = {
      'margin+freedom': '周末的下午可以先不约人，也不急着填满。等到了那天，再看天气、看心情，决定要不要出门。',
      'margin+progress': '你还想把那件事往前做，也给意外留了余地。哪天进度慢了点，第二天就不用从一早开始追赶。',
      'margin+company': '如果那天一聊就忘了时间，你还有一点空当，可以听对方把故事慢慢讲完。',
      'margin+explore': '不把每一站都安排好，路上才有时间为一家没见过的小店停下来。',
      'margin+rest': '多出来的空当可以接住临时的事。要是一切顺利，那段时间就留给一个不用设闹钟的午觉。',
      'freedom+progress': '一件自己想做的事，一段自己说了算的时间。兴致来了可以多做一会儿，累了也可以明天再继续。',
      'freedom+company': '可以和喜欢的人吃一顿慢慢的晚饭，也可以一个人绕远路回家。这两种晚上，你都给自己留了。',
      'freedom+explore': '有个下午，你可以就这么出门，走到下一个路口再决定往哪儿拐。',
      'freedom+rest': '有个晚上，你可以在沙发上多躺一会儿。就算后来什么也没做，这段时间也正好用在了你想用的地方。',
      'progress+company': '等手里的东西有了新进展，饭桌上也有个想告诉的人。你给做事和分享这件事都留了时间。',
      'progress+explore': '既能接着做上次没做完的事，也能去别处看看。也许下一次的灵感，就藏在那趟出门里。',
      'progress+rest': '想把一件事做好，和今晚想早点睡，可以同时算数。你给明天接着做的自己，也留了一点力气。',
      'company+explore': '找一家都没去过的小馆子，边吃边聊。也许你想留住的两件事，刚好可以在同一个晚上发生。',
      'company+rest': '能坐下来和人吃饭，也能回家好好睡一觉。你给相处留了时间，也给散场后的自己留了时间。',
      'explore+rest': '去没去过的地方走走，累了就找个树荫坐下。看新风景的那一天，也可以过得不赶。',
    };
    if (gains.length) {
      title = '越是忙，越想给这几件事腾点空。';
      observation = `你重新排了排，给${names(focus)}各多留了 ${first.delta} 枚。`;
      note = '原来那张计划表，是你还不知道这个月会有多忙时写的。到了这一刻，你给自己换了个更合身的安排。';
    } else if (steady.length) {
      title = '这几件事，还可以照旧。';
      observation = `${describeCost()}${names(focus)}还是各留了 ${first.to} 枚。`;
      note = '一张排得很满的日历里，能找到几件还可以照常做的事，有时候就足够让人觉得，这还是自己熟悉的日子。';
    } else {
      title = '有些计划，缩小了也还在。';
      observation = `你给${names(focus)}都减了预算，最后每项还留着 ${first.to} 枚。`;
      note = '原先想用一整晚做的事，也许只剩半小时。只要日历里还有它的位置，下次就能从这里接着来。';
    }
    if (sharedScenes[ties]) note = sharedScenes[ties];
  } else {
    const [item] = focus;
    const {id,name,from,to,kind} = item;
    const scene = scenes[id];
    title = scene.title;
    note = kind === 'less' ? scene.less : scene.note;
    if (kind === 'added') observation = `${describeCost()}给原本没排进日历的「${name}」留了 ${to} 枚。`;
    if (kind === 'more') observation = `${describeCost()}反倒把「${name}」从 ${from} 枚加到了 ${to} 枚。`;
    if (kind === 'same') observation = `${describeCost()}却把「${name}」的 ${to} 枚全留了下来。`;
    if (kind === 'less') observation = `你给「${name}」的筹码从 ${from} 枚减到了 ${to} 枚。`;

    if (kind === 'added') {
      title = {
        margin:'这次，你给日历留了空白。', freedom:'你给自己腾出了一个晚上。',
        progress:'你把想做的事写进了日历。', company:'这一次，你给见面腾了空。',
        explore:'你给陌生的风景留了个位置。', rest:'这一次，休息也算计划。',
      }[id];
    }
    if (id === 'freedom' && cost.some(row => row.id === 'progress' && row.to > 0)) {
      note = '那件想做完的事还在。只是今晚，你可以做到一半就合上电脑，明天再接着来。';
    } else if (id === 'freedom' && event.id === 'commute') {
      note = '回家的路上已经有一段时间由别人安排了。进门之后，哪怕只剩半个晚上，也可以由你自己决定怎么过。';
    } else if (id === 'margin' && event.id === 'repair') {
      note = '如果师傅比约好的时间晚到一会儿，你也不用一边看表，一边给下一个约好的人发消息说抱歉。';
    } else if (id === 'company' && event.id === 'old-friend') {
      note = '一句「下次再约」说起来很容易，下一次两个人刚好都在这座城，却不知道是什么时候。这回，你给见面留了时间。';
    } else if (id === 'rest' && event.id === 'recovery') {
      note = '有时最想听见的，可能只是那句「今天就到这儿吧」。在这张日程表上，你给自己留了说这句话的余地。';
    } else if (id === 'progress' && event.id !== 'deadline' && event.id !== 'overtime' && kind !== 'less') {
      note = '下次再打开那份做了一半的东西，不用从头开始。上回只写了半页，这次就从那半页往下接。';
    }
  }
  return {title, text:moments[event.id] + observation, note, rows};
}
