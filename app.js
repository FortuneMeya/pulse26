const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const STORAGE_KEY = "pulse26:saved-matches";
const PAGE_SIZE = 12;
const flags = {
  "Mexico":"🇲🇽","South Africa":"🇿🇦","Korea Republic":"🇰🇷","Czechia":"🇨🇿",
  "Canada":"🇨🇦","Bosnia & Herzegovina":"🇧🇦","Qatar":"🇶🇦","Switzerland":"🇨🇭",
  "Brazil":"🇧🇷","Morocco":"🇲🇦","Haiti":"🇭🇹","Scotland":"🏴",
  "USA":"🇺🇸","Paraguay":"🇵🇾","Australia":"🇦🇺","Türkiye":"🇹🇷",
  "Germany":"🇩🇪","Curaçao":"🇨🇼","Côte d’Ivoire":"🇨🇮","Ecuador":"🇪🇨",
  "Netherlands":"🇳🇱","Japan":"🇯🇵","Sweden":"🇸🇪","Tunisia":"🇹🇳",
  "Belgium":"🇧🇪","Egypt":"🇪🇬","IR Iran":"🇮🇷","New Zealand":"🇳🇿",
  "Spain":"🇪🇸","Cabo Verde":"🇨🇻","Saudi Arabia":"🇸🇦","Uruguay":"🇺🇾",
  "France":"🇫🇷","Senegal":"🇸🇳","Iraq":"🇮🇶","Norway":"🇳🇴",
  "Argentina":"🇦🇷","Algeria":"🇩🇿","Austria":"🇦🇹","Jordan":"🇯🇴",
  "Portugal":"🇵🇹","Congo DR":"🇨🇩","Uzbekistan":"🇺🇿","Colombia":"🇨🇴",
  "England":"🏴","Croatia":"🇭🇷","Ghana":"🇬🇭","Panama":"🇵🇦"
};
const stageNames = {
  "Group stage":"Group stage","Round of 32":"Round of 32","Round of 16":"Round of 16",
  "Quarter-final":"Quarter-final","Semi-final":"Semi-final","Match for third place":"Bronze match","Final":"Final"
};
const stageWeights = {
  "Group stage":0,"Round of 32":3,"Round of 16":4,"Quarter-final":6,
  "Semi-final":8,"Match for third place":7,"Final":10
};
const moments = [
  {
    matchNumber:71,label:"LAST-GASP / GROUP J",title:"Two minutes. Two nations through.",
    copy:"Mahrez put Algeria ahead at 90+3. Kalajdzic answered at 90+5, sending both teams through.",
    source:"https://www.fifa.com/en/articles/algeria-austria-match-report-highlights",
    sourceLabel:"FIFA match report",variant:"lime"
  },
  {
    matchNumber:103,label:"TEN-GOAL BRONZE MATCH",title:"The third-place game went full tilt.",
    copy:"England edged France 6–4 in the bronze match, with Bukayo Saka scoring a hat-trick.",
    source:"https://www.fifa.com/en/tournaments/mens/worldcup/2026/articles/final-tournament-standings",
    sourceLabel:"FIFA tournament standings",variant:""
  },
  {
    matchNumber:104,label:"THE 106TH MINUTE",title:"One touch settled a World Cup.",
    copy:"Spain and Argentina were still level after 90. Ferran Torres scored in extra time to decide the final.",
    source:"https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/spain-argentina-final-report-highlights",
    sourceLabel:"FIFA final report",variant:""
  }
];
const state = {
  matches:[],groups:{},filter:"all",query:"",stage:"all",sort:"pulse",
  visibleLimit:PAGE_SIZE,group:"A",team:"Spain",saved:new Set(),toastTimer:null
};
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));
const flag = (team) => flags[team] || "⚽";
const totalGoals = (match) => match.homeScore + match.awayScore;
const matchId = (match) => "wc26-" + String(match.matchNumber).padStart(3,"0");
const getWinner = (match) => {
  if (match.penalties) return match.penalties.home > match.penalties.away ? match.home : match.away;
  if (match.homeScore > match.awayScore) return match.home;
  if (match.awayScore > match.homeScore) return match.away;
  return null;
};
const matchResultFor = (match, team) => {
  const winner = getWinner(match);
  if (!winner) return "D";
  return winner === team ? "W" : "L";
};
const stageShort = (match) => match.group ? "GROUP " + match.group : (stageNames[match.stage] || match.stage).toUpperCase();
const dateShort = (value) => new Date(value + "T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
const scoreText = (match) => match.homeScore + "–" + match.awayScore + (match.penalties ? "  (" + match.penalties.home + "–" + match.penalties.away + " pens)" : "");
const pulseFor = (match) => {
  const goals = Math.min(totalGoals(match),10) / 10 * 25;
  const margin = Math.abs(match.homeScore - match.awayScore);
  const closeness = Math.max(0,1 - Math.max(margin - 1,0) / 4) * 23;
  const halfWinner = match.halfHome > match.halfAway ? match.home : match.halfAway > match.halfHome ? match.away : null;
  const winner = getWinner(match);
  const turnaround = halfWinner && winner && halfWinner !== winner ? 15 : 0;
  const extra = match.extraTime ? 16 : 0;
  const shootout = match.penalties ? 19 : 0;
  const stakes = stageWeights[match.stage] || 0;
  return Math.round((goals + closeness + turnaround + extra + shootout + stakes) / 108 * 100);
};
const pulseLabel = (score) => score >= 70 ? "FULL TILT" : score >= 55 ? "LAST-KICK" : score >= 40 ? "EDGE-OF-SEAT" : "STEADY";
const isLate = (match) => match.extraTime || Boolean(match.penalties);
const findMoment = (match) => moments.find((item) => item.matchNumber === match.matchNumber);
const getMatch = (number) => state.matches.find((match) => match.matchNumber === Number(number));
const winnerLabel = (match) => {
  const winner = getWinner(match);
  return winner ? winner + " win" + (match.penalties ? " on penalties" : "") : "Draw";
};

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("is-visible"),2400);
}
function setSavedCount() {
  $("#saved-count").textContent = String(state.saved.size);
  const navSaved = $("#saved-toggle");
  navSaved.setAttribute("aria-pressed",String(state.filter === "saved"));
}
function readSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    state.saved = new Set(Array.isArray(value) ? value.filter((id) => typeof id === "string") : []);
  } catch (_) {
    state.saved = new Set();
  }
}
function saveMatch(match) {
  const id = matchId(match);
  if (state.saved.has(id)) {
    state.saved.delete(id);
    showToast("Removed from your collection");
  } else {
    state.saved.add(id);
    showToast("Saved to your collection");
  }
  try { localStorage.setItem(STORAGE_KEY,JSON.stringify(Array.from(state.saved))); } catch (_) {}
  setSavedCount();
  renderArchive();
}
function renderStats() {
  $("#stat-games").textContent = String(state.matches.length);
  $("#stat-goals").textContent = String(state.matches.reduce((sum,match) => sum + totalGoals(match),0));
  $("#stat-extra").textContent = String(state.matches.filter((match) => match.extraTime).length);
  $("#stat-shootouts").textContent = String(state.matches.filter((match) => match.penalties).length);
  $("#all-filter-count").textContent = String(state.matches.length);
  $("#late-filter-count").textContent = String(state.matches.filter(isLate).length);
}
function renderTicker() {
  const top = state.matches.slice().sort((a,b) => pulseFor(b) - pulseFor(a)).slice(0,9);
  const items = top.map((match) => {
    return '<span class="ticker-item"><span class="ticker-star">✳</span><b>' +
      escapeHTML(match.home) + " " + match.homeScore + "–" + match.awayScore + " " + escapeHTML(match.away) +
      '</b><i>' + escapeHTML(stageShort(match)) + '</i></span>';
  }).join("");
  $("#ticker-track").innerHTML = items + items;
}
function renderMoments() {
  $("#moment-grid").innerHTML = moments.map((story,index) => {
    const match = getMatch(story.matchNumber);
    if (!match) return "";
    const classes = story.variant ? " moment-card--" + story.variant : "";
    return '<article class="moment-card' + classes + '" data-match="' + match.matchNumber + '" tabindex="0" role="button" aria-label="Open ' + escapeHTML(match.home + " versus " + match.away) + '">' +
      '<div class="moment-label"><span>' + escapeHTML(story.label) + '</span><span class="moment-number">0' + (index + 1) + '</span></div>' +
      '<div class="moment-score"><span class="moment-team">' + escapeHTML(match.home) + '</span><strong>' + match.homeScore + '–' + match.awayScore + '</strong><span class="moment-team" style="text-align:right">' + escapeHTML(match.away) + '</span></div>' +
      '<h3>' + escapeHTML(story.title) + '</h3><div class="moment-meta">' + escapeHTML(story.copy) + '</div><span class="moment-arrow" aria-hidden="true">↗</span></article>';
  }).join("");
}
function renderPulseMap() {
  const width=860,height=360,left=49,right=18,top=17,bottom=36;
  const plotWidth=width-left-right,plotHeight=height-top-bottom;
  const x=(goals)=>left+(Math.min(goals,10)/10)*plotWidth;
  const y=(pulse)=>top+(1-pulse/100)*plotHeight;
  let svg='<svg viewBox="0 0 '+width+' '+height+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
  [0,25,50,75,100].forEach((value)=>{
    const yy=y(value);
    svg+='<line class="chart-grid" x1="'+left+'" y1="'+yy+'" x2="'+(width-right)+'" y2="'+yy+'"/><text class="chart-label" x="'+(left-10)+'" y="'+(yy+3)+'" text-anchor="end">'+value+'</text>';
  });
  [0,2,4,6,8,10].forEach((value)=>{
    const xx=x(value);
    svg+='<line class="chart-grid" x1="'+xx+'" y1="'+top+'" x2="'+xx+'" y2="'+(height-bottom)+'"/><text class="chart-label" x="'+xx+'" y="'+(height-12)+'" text-anchor="middle">'+value+'</text>';
  });
  svg+='<line class="chart-axis" x1="'+left+'" y1="'+(height-bottom)+'" x2="'+(width-right)+'" y2="'+(height-bottom)+'"/>';
  svg+='<text class="chart-label" x="'+(width-right)+'" y="'+(height-1)+'" text-anchor="end">TOTAL GOALS →</text>';
  state.matches.forEach((match)=>{
    const pulse=pulseFor(match),goals=totalGoals(match);
    const isKnockout=match.stage!=="Group stage";
    const color=isLate(match)?"#ff795d":isKnockout?"#6f98ff":"#c9f167";
    const jitter=((match.matchNumber%7)-3)*2;
    const radius=isLate(match)?6:match.stage==="Final"?6:4.4;
    const label="Match "+match.matchNumber+": "+match.home+" "+match.homeScore+"–"+match.awayScore+" "+match.away+", pulse "+pulse;
    svg+='<circle class="chart-point" data-match="'+match.matchNumber+'" cx="'+(x(goals)+jitter)+'" cy="'+y(pulse)+'" r="'+radius+'" fill="'+color+'" fill-opacity=".78" stroke="'+color+'" stroke-opacity=".45" tabindex="0" role="button" aria-label="'+escapeHTML(label)+'"><title>'+escapeHTML(label)+'</title></circle>';
  });
  svg+="</svg>";
  $("#pulse-chart").innerHTML=svg;
  $$(".chart-point").forEach((point)=>{
    point.addEventListener("click",()=>openMatch(point.dataset.match));
    point.addEventListener("keydown",(event)=>{
      if(event.key==="Enter"||event.key===" "){event.preventDefault();openMatch(point.dataset.match);}
    });
  });
  const highest=state.matches.slice().sort((a,b)=>pulseFor(b)-pulseFor(a))[0];
  if(highest) {
    $("#top-match").innerHTML='<span class="top-match-label">HIGHEST PULSE / CURRENT MODEL</span><button class="top-match-button" type="button" data-match="'+highest.matchNumber+'"><strong>'+escapeHTML(highest.home)+' '+highest.homeScore+'–'+highest.awayScore+' '+escapeHTML(highest.away)+'</strong><span>'+pulseFor(highest)+' / 100 ↗</span></button>';
    $("#top-match").querySelector("button").addEventListener("click",()=>openMatch(highest.matchNumber));
  }
}
function getFilteredMatches() {
  const query=state.query.trim().toLocaleLowerCase();
  let matches=state.matches.filter((match)=>{
    if(state.stage!=="all"&&match.stage!==state.stage)return false;
    if(state.filter==="late"&&!isLate(match))return false;
    if(state.filter==="goals"&&totalGoals(match)<6)return false;
    if(state.filter==="saved"&&!state.saved.has(matchId(match)))return false;
    if(query){
      const haystack=[match.home,match.away,match.venue,match.group?"Group "+match.group:"",match.stage,match.matchNumber].join(" ").toLocaleLowerCase();
      if(!haystack.includes(query))return false;
    }
    return true;
  });
  if(state.sort==="pulse")matches.sort((a,b)=>pulseFor(b)-pulseFor(a)||a.matchNumber-b.matchNumber);
  if(state.sort==="goals")matches.sort((a,b)=>totalGoals(b)-totalGoals(a)||pulseFor(b)-pulseFor(a));
  if(state.sort==="date")matches.sort((a,b)=>a.matchNumber-b.matchNumber);
  return matches;
}
function renderMatchCard(match) {
  const id=matchId(match),saved=state.saved.has(id);
  const resultExtras=[match.extraTime?"AET":"",match.penalties?"PEN":"",match.group?"GROUP "+match.group:""].filter(Boolean).join(" · ");
  return '<article class="match-card" data-match="'+match.matchNumber+'">' +
    '<div class="match-card-stage">'+escapeHTML(dateShort(match.date))+'<b>'+escapeHTML(stageShort(match))+'</b></div>' +
    '<div class="match-card-body"><div class="match-card-teams">' +
    '<span class="match-card-team"><span class="flag">'+flag(match.home)+'</span>'+escapeHTML(match.home)+'</span>' +
    '<span class="match-card-score">'+match.homeScore+'–'+match.awayScore+'</span>' +
    '<span class="match-card-team"><span class="flag">'+flag(match.away)+'</span>'+escapeHTML(match.away)+'</span>' +
    '</div><div class="match-card-meta"><span>'+escapeHTML(match.venue)+'</span><span>·</span><span class="meta-tag">'+pulseFor(match)+' PULSE</span>'+(resultExtras?'<span>·</span><span>'+escapeHTML(resultExtras)+'</span>':'')+'</div></div>' +
    '<button class="match-card-open" type="button" aria-label="Open '+escapeHTML(match.home+' versus '+match.away)+'">↗</button>' +
    '<button class="save-match '+(saved?"is-saved":"")+'" type="button" aria-label="'+(saved?"Remove from":"Save")+' collection" aria-pressed="'+saved+'">'+(saved?"✳":"＋")+'</button>' +
    '</article>';
}
function renderArchive() {
  const matches=getFilteredMatches();
  const visible=matches.slice(0,state.visibleLimit);
  $("#visible-count").textContent=String(matches.length);
  $("#match-list").innerHTML=visible.map(renderMatchCard).join("");
  $("#empty-state").hidden=matches.length>0;
  const more=$("#load-more");
  more.hidden=matches.length<=state.visibleLimit;
  more.textContent="Show more matches  ↓";
  $$(".filter-chip").forEach((button)=>button.classList.toggle("is-active",button.dataset.filter===state.filter));
  $("#saved-toggle").setAttribute("aria-pressed",String(state.filter==="saved"));
}
function setFilter(filter) {
  state.filter=filter;
  state.visibleLimit=PAGE_SIZE;
  renderArchive();
}
function renderGroupTable() {
  const group=state.group;
  const teams=state.groups[group]||[];
  const table=teams.map((team)=>{
    const row={team,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};
    state.matches.filter((match)=>match.group===group&&(match.home===team||match.away===team)).forEach((match)=>{
      const home=match.home===team;
      const gf=home?match.homeScore:match.awayScore,ga=home?match.awayScore:match.homeScore;
      row.p++;row.gf+=gf;row.ga+=ga;
      const result=matchResultFor(match,team);
      if(result==="W"){row.w++;row.pts+=3;}else if(result==="D"){row.d++;row.pts+=1;}else row.l++;
    });
    return row;
  }).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf);
  $("#group-label").textContent=group;
  $("#group-table").innerHTML='<div class="group-table-head"><span>TEAM</span><span>P</span><span>W</span><span>D</span><span>L</span><span>PTS</span></div>'+
    table.map((row,index)=>'<div class="group-row"><span class="group-team"><span>'+flag(row.team)+'</span>'+escapeHTML(row.team)+'</span><span>'+row.p+'</span><span>'+row.w+'</span><span>'+row.d+'</span><span>'+row.l+'</span><span class="group-points">'+row.pts+'</span></div>').join("");
}
function groupForTeam(team) {
  return Object.keys(state.groups).find((group)=>(state.groups[group]||[]).includes(team))||"A";
}
function renderTeamJourney() {
  const team=state.team;
  const matches=state.matches.filter((match)=>match.home===team||match.away===team).sort((a,b)=>a.matchNumber-b.matchNumber);
  let wins=0,draws=0,losses=0,scored=0,conceded=0;
  matches.forEach((match)=>{
    const home=match.home===team;
    scored+=home?match.homeScore:match.awayScore;
    conceded+=home?match.awayScore:match.homeScore;
    const outcome=matchResultFor(match,team);
    if(outcome==="W")wins++;else if(outcome==="D")draws++;else losses++;
  });
  $("#team-summary").innerHTML='<div class="team-crest">'+flag(team)+'</div><div><h3>'+escapeHTML(team)+'</h3><p>'+matches.length+' MATCHES · GROUP '+escapeHTML(groupForTeam(team))+'</p></div><div class="journey-stats"><b>'+wins+'–'+draws+'–'+losses+'</b><span>W–D–L · '+scored+':'+conceded+' GOALS</span></div>';
  $("#team-journey").innerHTML=matches.map((match)=>{
    const outcome=matchResultFor(match,team);
    const own=match.home===team?match.homeScore:match.awayScore;
    const opp=match.home===team?match.away:match.home;
    const other=match.home===team?match.awayScore:match.homeScore;
    const result=outcome==="W"?"WIN":outcome==="D"?"DRAW":"LOSS";
    const extra=match.penalties?" · "+match.penalties.home+"–"+match.penalties.away+" pens":match.extraTime?" · AET":"";
    return '<button class="journey-card" type="button" data-match="'+match.matchNumber+'"><span class="journey-top"><span>MATCH '+String(match.matchNumber).padStart(2,"0")+' / '+escapeHTML(stageShort(match))+'</span><span>'+result+'</span></span><span class="journey-score"><span>'+escapeHTML(team)+'</span><b>'+own+'–'+other+'</b><span>'+escapeHTML(opp)+'</span></span><span class="journey-tag">'+escapeHTML(dateShort(match.date)+extra)+'</span></button>';
  }).join("");
}
function populateTeamControls() {
  const groupSelect=$("#group-select");
  groupSelect.innerHTML=Object.keys(state.groups).sort().map((group)=>'<option value="'+group+'">GROUP '+group+'</option>').join("");
  groupSelect.value=state.group;
  const allTeams=Object.values(state.groups).flat().sort((a,b)=>a.localeCompare(b));
  $("#team-select").innerHTML=allTeams.map((team)=>'<option value="'+escapeHTML(team)+'">'+escapeHTML(team)+'</option>').join("");
  $("#team-select").value=state.team;
  renderGroupTable();
  renderTeamJourney();
}
function renderModal(match) {
  const story=findMoment(match);
  const pulse=pulseFor(match);
  const regularLine=match.extraTime?'<span>90 MIN · '+match.regulationHome+'–'+match.regulationAway+'</span>':'';
  const extraLine=match.extraTime?'<span>EXTRA TIME</span>':'';
  const penalties=match.penalties?'<span>PENS · '+match.penalties.home+'–'+match.penalties.away+'</span>':'';
  const note=story?'<p class="dialog-note">'+escapeHTML(story.copy)+' <a href="'+escapeHTML(story.source)+'" target="_blank" rel="noreferrer">'+escapeHTML(story.sourceLabel)+' ↗</a></p>':'';
  const eventTitle=match.extraTime?"After 90 minutes: "+match.regulationHome+"–"+match.regulationAway:match.penalties?"Level after extra time":"Half-time: "+match.halfHome+"–"+match.halfAway;
  $("#dialog-content").innerHTML='<div class="dialog-eyebrow">WORLD CUP 2026 · MATCH '+String(match.matchNumber).padStart(2,"0")+' / 104</div>'+
    '<h2 class="dialog-title" id="dialog-title">'+escapeHTML(stageNames[match.stage]||match.stage)+(match.group?" · Group "+match.group:"")+'</h2>'+
    '<div class="dialog-scoreboard"><div class="dialog-team"><span class="flag">'+flag(match.home)+'</span><span>'+escapeHTML(match.home)+'</span><b>'+match.homeScore+'</b></div><div class="dialog-team"><span class="flag">'+flag(match.away)+'</span><span>'+escapeHTML(match.away)+'</span><b>'+match.awayScore+'</b></div></div>'+
    '<div class="dialog-meta"><span>'+escapeHTML(dateShort(match.date))+'</span><span>'+escapeHTML(match.venue)+'</span><span>'+escapeHTML(winnerLabel(match))+'</span>'+extraLine+penalties+'</div>'+
    '<div class="dialog-pulse"><span class="dialog-pulse-label">'+escapeHTML(eventTitle)+'</span><strong>'+pulse+' / 100</strong></div>'+
    '<div class="dialog-meta"><span>PULSE READ · '+pulseLabel(pulse)+'</span><span>'+totalGoals(match)+' TOTAL GOALS</span><span>'+escapeHTML(match.stage)+'</span></div>'+
    note+
    '<div class="dialog-buttons"><button type="button" data-dialog-action="save">'+(state.saved.has(matchId(match))?"✳ Saved to your collection":"＋ Save this match")+'</button><button type="button" data-dialog-action="share">↗ Share this match</button></div>';
  $("#match-dialog").showModal();
  const url=new URL(window.location.href);
  url.searchParams.set("match",String(match.matchNumber));
  window.history.replaceState({}, "",url);
}
function openMatch(number) {
  const match=getMatch(number);
  if(match)renderModal(match);
}
function closeMatchDialog() {
  $("#match-dialog").close();
  const url=new URL(window.location.href);
  url.searchParams.delete("match");
  window.history.replaceState({}, "",url);
}
async function shareMatch(match) {
  const url=new URL(window.location.href);
  url.searchParams.set("match",String(match.matchNumber));
  try {
    await navigator.clipboard.writeText(url.toString());
    showToast("Match link copied");
  } catch (_) {
    showToast("Share link: " + url.toString());
  }
}
function initializeEvents() {
  $("#match-search").addEventListener("input",(event)=>{state.query=event.target.value;state.visibleLimit=PAGE_SIZE;renderArchive();});
  $("#stage-select").addEventListener("change",(event)=>{state.stage=event.target.value;state.visibleLimit=PAGE_SIZE;renderArchive();});
  $("#sort-select").addEventListener("change",(event)=>{state.sort=event.target.value;state.visibleLimit=PAGE_SIZE;renderArchive();});
  $$(".filter-chip").forEach((button)=>button.addEventListener("click",()=>setFilter(button.dataset.filter)));
  $("#saved-toggle").addEventListener("click",()=>setFilter(state.filter==="saved"?"all":"saved"));
  $("#load-more").addEventListener("click",()=>{state.visibleLimit+=PAGE_SIZE;renderArchive();});
  $("#match-list").addEventListener("click",(event)=>{
    const card=event.target.closest(".match-card");
    if(!card)return;
    const match=getMatch(card.dataset.match);
    if(event.target.closest(".save-match"))saveMatch(match);
    else openMatch(card.dataset.match);
  });
  $("#match-list").addEventListener("keydown",(event)=>{
    if(event.key==="Enter"&&event.target.classList.contains("match-card-open"))openMatch(event.target.closest(".match-card").dataset.match);
  });
  $("#moment-grid").addEventListener("click",(event)=>{
    const card=event.target.closest(".moment-card");
    if(card)openMatch(card.dataset.match);
  });
  $("#moment-grid").addEventListener("keydown",(event)=>{
    const card=event.target.closest(".moment-card");
    if(card&&(event.key==="Enter"||event.key===" ")){event.preventDefault();openMatch(card.dataset.match);}
  });
  $("#team-journey").addEventListener("click",(event)=>{
    const button=event.target.closest(".journey-card");
    if(button)openMatch(button.dataset.match);
  });
  $("#group-select").addEventListener("change",(event)=>{
    state.group=event.target.value;
    const teams=state.groups[state.group]||[];
    if(!teams.includes(state.team)){state.team=teams[0]||state.team;$("#team-select").value=state.team;}
    renderGroupTable();renderTeamJourney();
  });
  $("#team-select").addEventListener("change",(event)=>{
    state.team=event.target.value;
    state.group=groupForTeam(state.team);
    $("#group-select").value=state.group;
    renderGroupTable();renderTeamJourney();
  });
  $("#dialog-close").addEventListener("click",closeMatchDialog);
  $("#match-dialog").addEventListener("click",(event)=>{if(event.target===$("#match-dialog"))closeMatchDialog();});
  $("#dialog-content").addEventListener("click",async(event)=>{
    const action=event.target.closest("[data-dialog-action]");
    if(!action)return;
    const match=getMatch(new URL(window.location.href).searchParams.get("match"));
    if(!match)return;
    if(action.dataset.dialogAction==="save"){saveMatch(match);renderModal(match);}
    if(action.dataset.dialogAction==="share")await shareMatch(match);
  });
  $("#method-button").addEventListener("click",()=>$("#method-dialog").showModal());
  $("#method-close").addEventListener("click",()=>$("#method-dialog").close());
  $("#method-dialog").addEventListener("click",(event)=>{if(event.target===$("#method-dialog"))$("#method-dialog").close();});
  const menu=$("#menu-toggle");
  menu.addEventListener("click",()=>{
    const open=menu.getAttribute("aria-expanded")==="true";
    menu.setAttribute("aria-expanded",String(!open));
    menu.setAttribute("aria-label",open?"Open navigation":"Close navigation");
    $(".main-nav").classList.toggle("is-open",!open);
  });
  $$(".main-nav a").forEach((link)=>link.addEventListener("click",()=>{
    $(".main-nav").classList.remove("is-open");
    menu.setAttribute("aria-expanded","false");
    menu.setAttribute("aria-label","Open navigation");
  }));
}
async function start() {
  try {
    const responses=await Promise.all([fetch("./data/matches.json"),fetch("./data/groups.json")]);
    if(!responses.every((response)=>response.ok))throw new Error("Could not load tournament archive");
    const [matches,groups]=await Promise.all(responses.map((response)=>response.json()));
    state.matches=matches;
    state.groups=groups;
    readSaved();
    renderStats();
    renderTicker();
    renderMoments();
    renderPulseMap();
    populateTeamControls();
    renderArchive();
    setSavedCount();
    initializeEvents();
    const shareId=new URL(window.location.href).searchParams.get("match");
    if(shareId)openMatch(shareId);
  } catch (error) {
    console.error(error);
    $("#match-list").innerHTML='<div class="empty-state"><span>THE ARCHIVE DID NOT LOAD</span><p>Serve this folder over HTTP (for example: python3 -m http.server 4173) and refresh.</p></div>';
  }
}
start();
