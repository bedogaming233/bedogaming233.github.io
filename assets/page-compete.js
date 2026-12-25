// Competition page of Football 2020. Every row comes from the game server or from a visitor's post; nothing is made up.
// Names and posts are written by people: they are set as text only, never as HTML.
(function () {
  "use strict";
  var API = "https://api.bedogaming.com/pes2020/api/public/", root = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var ar = function () { return root.lang !== "en"; }, say = function (a, e) { return ar() ? a : e; };
  var el = function (tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  var n = function (v) { v = Number(v); return isFinite(v) && v > 0 ? Math.floor(v) : 0; }, fmt = function (v) { return n(v).toLocaleString("en-US"); };
  var put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, read = function (k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  var name = function (v, tag) { var b = el(tag || "b", "", String(v || "").slice(0, 32) || "-"); b.dir = "auto"; return b; };
  var live = null, sum = null, wall = null, rank = { page: 1, total: 0, rows: null, q: "" }, open = false, skew = 0, reply = 0;

  function ask(path, body) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 9000), o = { signal: c.signal };
    if (body) { o.method = "POST"; o.headers = { "Content-Type": "application/json" }; o.body = JSON.stringify(body); }
    return fetch(API + path, o).then(function (r) { return r.json().catch(function () { return null; }); }).catch(function () { return null; }).finally(function () { clearTimeout(t); });
  }
  var good = function (d) { return d && d.ok ? d : null; };
  function ago(at) {
    var s = Math.max(0, Date.now() / 1000 + skew - n(at)), m = Math.floor(s / 60), h = Math.floor(m / 60);
    if (m < 1) return say("دلوقتي", "now");
    if (h < 1) return say("من " + m + " د", m + " min ago");
    return say("من " + h + " س", h + " h ago");
  }
  function modeName(mode, id) {
    if (n(id) === 1001) return say("التحدي المفتوح", "Open Challenge");
    if (n(id) === 1002) return say("تحدي أندية أوروبا", "European Clubs Challenge");
    if (mode === "MATCHDAY" || (n(id) >= 200 && n(id) < 1000)) return say("ماتش داي", "Matchday");
    if (mode === "FRIEND") return say("ماتش مع صاحبه", "Friend match");
    return say("ماتش أونلاين", "Online match");
  }
  function none(title, text, act) { var d = el("div", "c-none"); d.append(el("b", "", title), el("span", "", text)); if (act) d.append(act); return d; }
  function playBtn(text) { var a = el("a", "btn btn--ghost btn--sm", text); a.href = "./download.html?id=2"; a.setAttribute("data-play", ""); return a; }

  // ---------- right now ----------
  function now() {
    var w = $("waitBox"), p = $("playBox"); w.replaceChildren(); p.replaceChildren(); $("waitN").textContent = $("playN").textContent = $("nowLine").textContent = "";
    if (!live) { var off = say("مش قادرين نوصل للسيرفر دلوقتي", "The server is not answering"), again = say("بنجرّب تاني لوحدنا كل شوية.", "We keep trying."); w.append(none(off, again)); p.append(none(off, again)); return; }
    $("nowLine").textContent = say(fmt(live.online_now) + " أونلاين دلوقتي من " + fmt(live.players_total) + " لاعب", fmt(live.online_now) + " online now out of " + fmt(live.players_total) + " players");
    $("waitN").textContent = fmt(live.searching_now); $("playN").textContent = fmt(live.active_matches); p.parentNode.parentNode.classList.toggle("play", n(live.active_matches) > 0 && !n(live.searching_now));
    if (!n(live.searching_now)) w.append(none(say("محدش مستني دلوقتي.", "Nobody is waiting."), say("افتح اللعبة وابدأ إنت، واسمك يظهر هنا.", "Open the game, start a search, and your name shows here."), playBtn(say("ابدأ إنت", "Start one"))));
    (live.waiting || []).slice(0, 8).forEach(function (x) {
      var r = el("div", "c-row"), a = el("div"), e = el("div", "c-row__end");
      a.append(name(x.user_name), el("small", "", modeName(x.mode, x.event_id) + (n(x.rank) ? say("، المركز ", ", rank ") + fmt(x.rank) : "")));
      e.append(el("span", "num", fmt(x.rating)), el("span", "", say("بقاله ", "") + Math.floor(n(x.wait_sec) / 60) + ":" + ("0" + n(x.wait_sec) % 60).slice(-2))); r.append(a, e); w.append(r);
    });
    if (n(live.searching_now) > 8) w.append(el("p", "c-more", say("و" + fmt(live.searching_now - 8) + " كمان مستنيين", "and " + fmt(live.searching_now - 8) + " more")));
    if (!n(live.active_matches)) p.append(none(say("مفيش ماتشات شغالة دلوقتي.", "No matches right now."), say("أول ما ماتش يبدأ بيظهر هنا.", "A match shows here as soon as it starts.")));
    (live.matches || []).slice(0, 8).forEach(function (m) {
      var r = el("div", "c-row"), v = el("div", "c-vs"), h = el("div"), a = el("div");
      h.append(name(m.home && m.home.user_name), name(m.home && m.home.team_name, "small")); a.append(name(m.away && m.away.user_name), name(m.away && m.away.team_name, "small"));
      v.append(h, el("i", "", "VS"), a); r.append(v); r.title = modeName(m.mode, m.event_id) + ", " + ago(m.started_at); p.append(r);
    });
    if (n(live.active_matches) > 8) p.append(el("p", "c-more", say("و" + fmt(live.active_matches - 8) + " ماتش كمان", "and " + fmt(live.active_matches - 8) + " more")));
    var rs = live.recent || [], box = $("resBox"); $("results").hidden = !rs.length; box.replaceChildren();
    rs.slice(0, 10).forEach(function (m) {
      var li = el("li"), r = el("div", "c-row"), v = el("div", "c-vs"), h = el("div"), a = el("div"), s = el("span", "num"); s.dir = "ltr";
      // the score reads in the direction of the names beside it
      s.textContent = ar() ? n(m.away_score) + " - " + n(m.home_score) : n(m.home_score) + " - " + n(m.away_score);
      h.append(name(m.home_name), name(m.home_team, "small")); a.append(name(m.away_name), name(m.away_team, "small")); v.append(h, s, a); r.append(v); r.title = ago(m.settled_at); li.append(r); box.append(li);
    });
    links();
  }

  // ---------- prizes and their clock ----------
  function place(from, to) { return from === to ? say("المركز الأول", "1st place") : say("من ", "") + fmt(from) + say(" لـ ", " to ") + fmt(to); }
  function prizes() {
    var r = sum && sum.rewards, t = r && Array.isArray(r.tiers) ? r.tiers : []; $("prizes").hidden = $("clock").hidden = !t.length; if (!t.length) return;
    var tb = el("table", "f-tab"), th = el("thead"), hr = el("tr"), b = el("tbody"), from = 1;
    [["المركز", "Place"], ["كوينز", "Coins"], ["جي بي", "GP"]].forEach(function (h) { var c = el("th", "", say(h[0], h[1])); c.scope = "col"; hr.append(c); }); th.append(hr);
    t.forEach(function (x) { var tr = el("tr"); tr.append(el("td", "", place(from, n(x.to))), el("td", "num coin", fmt(x.coins)), el("td", "num", fmt(x.gp))); b.append(tr); from = n(x.to) + 1; });
    tb.append(th, b); $("prizeBox").replaceChildren(tb);
    $("clockP").textContent = say("الأول بياخد " + fmt(t[0].coins) + " كوينز و" + fmt(t[0].gp) + " جي بي", "1st gets " + fmt(t[0].coins) + " coins and " + fmt(t[0].gp) + " GP"); tick();
  }
  function tick() {
    var r = sum && sum.rewards; if (!r) return;
    var left = (n(r.next_at) - Math.floor(Date.now() / 1000 + skew)) % 86400; if (left < 0) left += 86400;
    $("clockT").textContent = [left / 3600, left / 60 % 60, left % 60].map(function (v) { return ("0" + Math.floor(v)).slice(-2); }).join(":");
  }

  // ---------- ranking ----------
  function ranking() {
    var box = $("rankBox"), list = rank.rows; box.replaceChildren(); $("pages").hidden = true;
    if (!list) { box.append(none(say("بنجيب الترتيب…", "Getting the ranking…"), "")); return; }
    if (!list.length) {
      if (rank.q) { var back = el("button", "btn btn--ghost btn--sm", say("ارجع للترتيب", "Back to the ranking")); back.type = "button"; back.onclick = function () { $("find").value = ""; go(1); }; box.append(none(say("مفيش لاعب بالاسم ده في الترتيب.", "No ranked player with that name."), say("الاسم بيظهر بعد أول ماتش أونلاين.", "A name shows after the first online match."), back)); }
      else box.append(none(say("المركز الأول لسه فاضي.", "First place is still open."), say("العب أول ماتش أونلاين بالتقييم، واسمك يظهر هنا.", "Play your first rated online match and your name shows here."), playBtn(say("خد مكانك", "Take your place"))));
      links(); return;
    }
    var tb = el("table", "f-tab"), th = el("thead"), hr = el("tr"), b = el("tbody"), me = read("bedo_wall_name").toLowerCase();
    [["#", "#"], ["اللاعب", "Player"], ["التقييم", "Rating"], ["فوز", "Won"], ["تعادل", "Drawn"], ["خسارة", "Lost"]].forEach(function (h) { var c = el("th", "", say(h[0], h[1])); c.scope = "col"; hr.append(c); }); th.append(hr);
    var all = open || rank.q || list.length <= 10;
    (all ? list : list.slice(0, 10)).forEach(function (r) {
      var tr = el("tr", (n(r.rank) < 4 ? "top" : "") + (me && String(r.user_name).toLowerCase() === me ? " hit" : "")), who = el("td", "who"); who.append(name(r.user_name)); if (r.team_name) who.append(name(r.team_name, "span"));
      tr.append(el("td", "num pos", fmt(r.rank)), who, el("td", "num rt", fmt(r.rating)), el("td", "num", fmt(r.win)), el("td", "num", fmt(r.draw)), el("td", "num", fmt(r.lose))); b.append(tr);
    });
    tb.append(th, b); box.append(tb);
    if (!all) { var m = el("button", "btn btn--ghost c-all", say("اعرض أول " + fmt(list.length), "Show the first " + fmt(list.length))); m.type = "button"; m.onclick = function () { open = true; ranking(); }; box.append(m); return; }
    var last = Math.min(100, Math.ceil(rank.total / 100)), pg = $("pages"); if (rank.q || last < 2) return;
    var step = function (to, text) { var x = el("button", "btn btn--ghost btn--sm", text); x.type = "button"; x.disabled = to < 1 || to > last; x.onclick = function () { go(to, true); }; return x; };
    pg.replaceChildren(step(rank.page - 1, say("اللي قبلها", "Previous")), el("span", "", say("من " + fmt((rank.page - 1) * 100 + 1) + " لـ " + fmt(Math.min(rank.total, rank.page * 100)) + "، والكل " + fmt(rank.total), fmt((rank.page - 1) * 100 + 1) + " to " + fmt(Math.min(rank.total, rank.page * 100)) + " of " + fmt(rank.total))), step(rank.page + 1, say("اللي بعدها", "Next"))); pg.hidden = false;
  }
  function go(page, jump) { ask("ranking?page=" + page).then(good).then(function (d) { if (d) { rank = { page: page, total: n(d.total), rows: d.rows || [], q: "" }; } else if (!rank.rows) rank.rows = []; ranking(); if (jump) $("ranking").scrollIntoView(); }); }
  $("findForm").addEventListener("submit", function (e) { e.preventDefault(); var q = $("find").value.trim(); if (q.length < 2) return go(1); ask("ranking?q=" + encodeURIComponent(q)).then(good).then(function (d) { if (d) { rank.rows = d.rows || []; rank.q = q; ranking(); } }); });
  $("find").addEventListener("input", function () { if (!this.value && rank.q) go(1); });

  // ---------- wall ----------
  var cid = read("bedo_wall_id"), mine = {}; try { mine = JSON.parse(read("bedo_wall_in") || "{}") || {}; } catch (e) {}
  if (!/^[0-9a-f]{32}$/.test(cid)) { cid = [].map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); put("bedo_wall_id", cid); }
  var WHY = {
    NAME: ["اكتب اسمك الأول.", "Write your name first."], TEXT: ["اكتب رسالتك.", "Write your message."], PHONE: ["ممنوع أرقام التليفونات. اكتب الـ ID بتاع اللعبة.", "No phone numbers. Use your in-game ID."],
    LINK: ["ممنوع اللينكات هنا.", "No links here."], WORDS: ["فيه كلمة مش مسموحة. عدّلها وجرّب تاني.", "One word is not allowed. Change it and try again."], FLOOD: ["بلاش تكرار حروف كتير.", "Too many repeated letters."],
    SLOW_DOWN: ["استنى شوية قبل الرسالة الجاية.", "Wait a little before the next message."], GONE: ["الرسالة دي خلص وقتها.", "That message has expired."]
  };
  var QUICK = [["يلا يا جدعان، مين جاي ماتش؟", "Who is in for a match?"], ["عايز ماتش داي أهلي وزمالك", "Looking for the Cairo Derby"], ["مين يقدر عليا؟", "Who can beat me?"]];
  function by(p) { var d = el("div", "c-by"), t = el("time", "", ago(p.at)); d.append(name(p.name), t); return d; }
  function txt(p) { var t = el("p", "c-txt", p.text); t.dir = "auto"; return t; }
  function posts() {
    var box = $("wallBox"), list = wall && wall.posts; box.replaceChildren();
    if (!list) { box.append(none(say("مش قادرين نجيب الرسايل دلوقتي.", "Messages are not loading."), say("بنجرّب تاني لوحدنا.", "We keep trying."))); return; }
    if (!list.length) { box.append(none(say("إنت أول واحد هنا.", "You are first here."), say("اكتب إنك عايز ماتش، واللي بعدك يرد عليك.", "Say you want a match, and the next one replies."))); return; }
    list.forEach(function (p) {
      var a = el("article", "c-post"), act = el("div", "c-act"), j = el("button", "", say("أنا جاي", "I am in") + (n(p.joins) ? " (" + fmt(p.joins) + ")" : "")), r = el("button", "", say("رد", "Reply")), f = el("button", "c-flag", say("بلّغ", "Report"));
      j.type = r.type = f.type = "button"; j.setAttribute("aria-pressed", !!mine[p.id]);
      j.onclick = function () { if (mine[p.id]) return; mine[p.id] = 1; put("bedo_wall_in", JSON.stringify(mine)); p.joins = n(p.joins) + 1; posts(); ask("wall/join", { id: p.id, cid: cid }); };
      r.onclick = function () { reply = p.id; $("replyTo").hidden = false; $("replyTo").firstElementChild.textContent = say("بترد على ", "Replying to ") + p.name; $("wallForm").scrollIntoView({ block: "center" }); ($("wName").value ? $("wText") : $("wName")).focus({ preventScroll: true }); };
      f.onclick = function () { f.disabled = true; f.textContent = say("وصل، شكرًا", "Got it, thanks"); ask("wall/report", { id: p.id, cid: cid }); };
      act.append(j, r, f); a.append(by(p), txt(p), act);
      if (p.replies && p.replies.length) { var u = el("ul", "c-reps"); p.replies.forEach(function (x) { var li = el("li"); li.append(by(x), txt(x)); u.append(li); }); a.append(u); }
      box.append(a);
    });
  }
  function noReply() { reply = 0; $("replyTo").hidden = true; }
  function quick() { var q = $("quick"); q.replaceChildren(); QUICK.forEach(function (x) { var b = el("button", "", say(x[0], x[1])); b.type = "button"; b.onclick = function () { $("wText").value = b.textContent; left(); $("wText").focus(); }; q.append(b); }); }
  function left() { $("wLeft").textContent = 160 - $("wText").value.length; }
  $("replyX").addEventListener("click", noReply); $("wText").addEventListener("input", left); $("wName").value = read("bedo_wall_name");
  $("wallForm").addEventListener("submit", function (e) {
    e.preventDefault(); var who = $("wName").value.trim(), t = $("wText").value.trim(), err = $("wErr"), b = $("wSend"), why = function (k) { var m = WHY[k] || ["متنشرتش. جرّب تاني بعد شوية.", "Not posted. Try again in a moment."]; err.textContent = say(m[0], m[1]); };
    if (who.length < 2) { why("NAME"); return $("wName").focus(); } if (t.length < 2) { why("TEXT"); return $("wText").focus(); }
    err.textContent = ""; b.disabled = true; put("bedo_wall_name", who);
    ask("wall", reply ? { name: who, text: t, cid: cid, reply_to: reply } : { name: who, text: t, cid: cid }).then(function (d) { b.disabled = false; if (!d || !d.ok) return why(d && d.error); $("wText").value = ""; left(); noReply(); err.textContent = say("اتنشرت.", "Posted."); loadWall(); });
  });

  // ---------- loading: only while the page is on screen ----------
  function loadLive() { return ask("live").then(good).then(function (d) { live = d || null; if (d && Math.abs(d.updated_at - Date.now() / 1000) > 120) skew = d.updated_at - Date.now() / 1000; now(); }); }
  function loadWall() { return ask("wall").then(good).then(function (d) { if (d || !wall) wall = d; posts(); }); }
  function loadSum() { return ask("summary").then(good).then(function (d) { if (d) { sum = d; prizes(); } }); }
  function links() {
    if (!/Android/i.test(navigator.userAgent)) return;
    var back = new URL("./download.html?id=2", location.href).href;
    document.querySelectorAll("a[data-play]").forEach(function (a) { a.href = "intent://open/#Intent;scheme=pesactionmobile;package=jp.bedogaming.pesan;S.browser_fallback_url=" + encodeURIComponent(back) + ";end"; });
  }
  var at = Date.now(), turn = 0;
  function beat() { if (document.hidden || Date.now() - at < 28000) return; at = Date.now(); loadLive(); if (!$("wallBox").contains(document.activeElement)) loadWall(); if (++turn % 10 === 0) loadSum(); }
  setInterval(beat, 5000); setInterval(tick, 1000); document.addEventListener("visibilitychange", beat);

  // ---------- theme and language ----------
  function icon() { $("themeIco").innerHTML = root.dataset.theme !== "light" ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>' : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>'; }
  function words() { root.dir = ar() ? "rtl" : "ltr"; $("langBtn").textContent = say("EN", "العربية"); $("find").placeholder = say("اسم اللاعب", "Player name"); document.querySelectorAll("[data-ar][data-en]").forEach(function (e) { e.textContent = e.getAttribute(ar() ? "data-ar" : "data-en"); }); quick(); }
  $("themeBtn").addEventListener("click", function () { root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light"; put("bedo_theme", root.dataset.theme); icon(); });
  $("langBtn").addEventListener("click", function () { root.lang = ar() ? "en" : "ar"; put("bedo_lang", root.lang); words(); now(); posts(); ranking(); prizes(); });

  icon(); words(); links(); ranking(); loadLive(); loadWall(); loadSum(); go(1);
})();
