// Progress tracking: every finished game is saved in this browser, and also sent to a Google Sheet
// if one has been set up (see SHEET-SETUP.md). The 📊 Progress tab shows the totals.
//
// A saved game looks like:
//   { id, when, list, game, words, correct, missed: [...], score, seconds, details, sent }
// "correct" means the words he got with no mistakes (or, in Word Guess and Word Blitz, the words he found).

const progress = (function () {
  const KEY = 'spellingGames.progress', URL_KEY = 'spellingGames.sheetUrl';
  // A game's name is the text on its tab button ("🎭 Curtain Game"), so new games need no name list here
  const tabName = g => (typeof GAMES !== 'undefined' && GAMES[g] && $(GAMES[g].tab).textContent.trim()) || g;
  const plainName = g => tabName(g).replace(/^[^A-Za-z0-9]+/, ''); // without the emoji
  const started = {}; // game -> when its current round began

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const save = all => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} };
  const sheetUrl = () => { try { return localStorage.getItem(URL_KEY) || ''; } catch (e) { return ''; } };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const listName = () => (WORD_LISTS.find(l => l.words === WORDS) || {}).name || '';

  // Each game calls begin() when a round starts and record() when it finishes
  function begin(game) { started[game] = Date.now(); }

  function record(game, r) {
    const now = Date.now();
    const missed = [...new Set((r.missed || []).map(w => String(w).toLowerCase()))];
    const s = {
      id: now.toString(36) + Math.random().toString(36).slice(2, 7),
      when: new Date(now).toISOString(),
      list: listName(),
      game,
      words: r.words,
      correct: r.correct !== undefined ? r.correct : r.words - missed.length,
      missed,
      score: r.score !== undefined ? r.score : '',
      seconds: started[game] ? Math.round((now - started[game]) / 1000) : '',
      details: r.details || '',
      sent: false,
    };
    delete started[game];
    const all = load();
    all.push(s);
    save(all);
    sendWaiting();
  }

  // Send every game the sheet hasn't got yet. The sheet skips any it already has (matched by id),
  // so sending one twice is harmless.
  let sending = false;
  async function sendWaiting() {
    const url = sheetUrl();
    if (!url || sending) return;
    sending = true;
    try {
      for (const s of load().filter(s => !s.sent)) {
        const { sent, ...row } = s;
        row.gameName = plainName(s.game);
        // no-cors: Google doesn't allow reading the reply, but the row still arrives
        await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(row) });
        const all = load(), saved = all.find(x => x.id === s.id);
        if (saved) { saved.sent = true; save(all); }
      }
    } catch (e) { /* offline: try again next time */ }
    sending = false;
    if ($('progressGame').style.display !== 'none') render();
  }

  // ----- The Progress tab -----
  const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '';
  const day = iso => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const time = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const mins = secs => secs === '' ? '' : secs < 60 ? secs + 's' : Math.round(secs / 60) + ' min';

  function table(head, rows) {
    return '<table class="pg-table"><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr>' +
      rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
  }

  // Add up games by list or by game
  function group(all, key) {
    const m = new Map();
    for (const s of all) {
      const k = s[key];
      const g = m.get(k) || { k, games: 0, words: 0, correct: 0, seconds: 0, last: s.when };
      g.games++; g.words += s.words; g.correct += s.correct; g.seconds += +s.seconds || 0;
      if (s.when > g.last) g.last = s.when;
      m.set(k, g);
    }
    return [...m.values()].sort((a, b) => b.last.localeCompare(a.last));
  }

  function render() {
    const all = load();
    const url = sheetUrl(), waiting = all.filter(s => !s.sent).length;
    $('pgSheetStatus').innerHTML = !url
      ? 'Not connected yet. Games are only saved in this browser.'
      : waiting ? '✅ Connected. ' + waiting + ' game' + (waiting === 1 ? '' : 's') + ' waiting to send (they go when the internet is on).'
      : '✅ Connected. Every game has been sent to the sheet.';
    $('pgUrl').value = url;

    if (!all.length) {
      $('pgBody').innerHTML = '<p style="font-size:1.3rem">No games finished yet. Play a game all the way to the end and it will show up here!</p>';
      return;
    }
    const words = all.reduce((n, s) => n + s.words, 0), correct = all.reduce((n, s) => n + s.correct, 0);
    const secs = all.reduce((n, s) => n + (+s.seconds || 0), 0);
    let html = '<div class="pg-totals">' +
      '<div><b>' + all.length + '</b>games</div>' +
      '<div><b>' + words + '</b>words practiced</div>' +
      '<div><b>' + pct(correct, words) + '</b>right with no mistakes</div>' +
      '<div><b>' + Math.round(secs / 60) + '</b>minutes played</div></div>';

    // words he missed most (in the last 30 games, so old trouble words fade away once he's learned them)
    const counts = new Map();
    for (const s of all.slice(-30)) for (const w of s.missed) counts.set(w, (counts.get(w) || 0) + 1);
    const tricky = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 20);
    html += '<h3>Words to practice</h3>' + (tricky.length
      ? '<p class="pg-words">' + tricky.map(([w, n]) => esc(w) + (n > 1 ? ' <small>×' + n + '</small>' : '')).join(', ') + '</p>'
      : '<p>⭐ No missed words in his recent games! ⭐</p>');

    const groupRows = rows => rows.map(g => [esc(g.k), g.games, g.correct + ' / ' + g.words, pct(g.correct, g.words), g.seconds ? mins(g.seconds) : '', day(g.last)]);
    html += '<h3>By list</h3>' + table(['List', 'Games', 'Right', '', 'Time', 'Last played'], groupRows(group(all, 'list')));
    html += '<h3>By game</h3>' + table(['Game', 'Games', 'Right', '', 'Time', 'Last played'],
      groupRows(group(all, 'game').map(g => ({ ...g, k: tabName(g.k) }))));

    html += '<h3>Recent games</h3>' + table(['When', 'List', 'Game', 'Right', 'Score', 'Time', 'Missed'],
      all.slice(-25).reverse().map(s => [day(s.when) + ' ' + time(s.when), esc(s.list), tabName(s.game),
        s.correct + ' / ' + s.words, s.score, mins(s.seconds), esc(s.missed.join(', ')) + (s.details ? ' <small>' + esc(s.details) + '</small>' : '')]));
    $('pgBody').innerHTML = html;
  }

  function download() {
    const cell = v => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    const lines = [['Date', 'List', 'Game', 'Words', 'Correct', 'Words to practice', 'Score', 'Seconds', 'Details']]
      .concat(load().map(s => [new Date(s.when).toLocaleString(), s.list, plainName(s.game),
        s.words, s.correct, s.missed.join(' '), s.score, s.seconds, s.details]));
    const blob = new Blob([lines.map(l => l.map(v => cell(String(v))).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'spelling-progress.csv';
    a.click();
  }

  $('pgSave').onclick = () => {
    const url = $('pgUrl').value.trim();
    if (url && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) {
      alert('That doesn\'t look like a Google Apps Script web app link. It should start with https://script.google.com/ and end with /exec');
      return;
    }
    try { url ? localStorage.setItem(URL_KEY, url) : localStorage.removeItem(URL_KEY); } catch (e) {}
    if (url) { // a new sheet should get every game so far
      const all = load(); all.forEach(s => s.sent = false); save(all);
    }
    render();
    sendWaiting();
  };
  $('pgDownload').onclick = download;
  $('pgClear').onclick = () => {
    if (!confirm('Erase all saved progress in this browser? (Games already in the Google Sheet stay there.)')) return;
    save([]);
    render();
  };

  window.addEventListener('online', sendWaiting);
  setTimeout(sendWaiting, 2000); // anything left over from last time

  return { begin, record, render };
})();
