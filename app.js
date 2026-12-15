const STORAGE_KEY = 'rizq-money-v1';
const PKR = new Intl.NumberFormat('en-PK', {maximumFractionDigits: 0});
const CATEGORIES = [
  {id:'home', name:'Family & household', icon:'⌂', locked:true},
  {id:'daily', name:'Transport & daily', icon:'↗', locked:false},
  {id:'mother', name:'Debt repayment', icon:'♡', locked:true},
  {id:'ai', name:'AI tools & learning', icon:'✦', locked:true},
  {id:'emergency', name:'Emergency savings', icon:'◈', locked:true},
  {id:'goals', name:'Car / trip savings', icon:'◎', locked:true},
  {id:'investment', name:'Long-term investing', icon:'↗', locked:true},
  {id:'personal', name:'Personal spending', icon:'◌', locked:false},
  {id:'sadaqah', name:'Optional sadaqah', icon:'♡', locked:true},
  {id:'buffer', name:'Buffer', icon:'⋯', locked:false},
  {id:'other', name:'Other', icon:'·', locked:false}
];
const todayISO = () => new Date().toLocaleDateString('en-CA');
const monthKey = (date = todayISO()) => String(date).slice(0,7);
const monthLabel = (date = new Date()) => date.toLocaleDateString('en', {month:'long', year:'numeric'});
const money = value => `PKR ${PKR.format(Math.round(Number(value)||0))}`;
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

const DEFAULT_STATE = {
  version:1,
  profile:{gross:0, net:0, netConfirmed:false, cashOnHand:0, employer:'', frequency:'Monthly', paydayDay:'', periodStart:'', periodEnd:'', nextPayDate:'', fiqh:'Not set — ask when relevant'},
  budget:[
    {id:'home',amount:0},{id:'daily',amount:0},{id:'mother',amount:0},{id:'ai',amount:0},
    {id:'emergency',amount:0},{id:'goals',amount:0},{id:'investment',amount:0},{id:'personal',amount:0},
    {id:'sadaqah',amount:0},{id:'buffer',amount:0}
  ],
  transactions:[],
  subscriptions:[],
  research:[],
  goals:[],
  assets:[],
  debts:[],
  opportunities:[],
  feedback:[],
  reminders:{enabled:false,daysBefore:3},
  privacy:{includeBudgetDefault:false,includeGoalsDefault:false}
};

function freshState(){ return structuredClone(DEFAULT_STATE); }
function loadState(){
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return freshState();
    const parsed = JSON.parse(saved);
    if (!parsed || parsed.version !== 1) return freshState();
    return {...freshState(),...parsed,profile:{...freshState().profile,...parsed.profile},reminders:{...freshState().reminders,...parsed.reminders},privacy:{...freshState().privacy,...parsed.privacy},feedback:Array.isArray(parsed.feedback)?parsed.feedback:[]};
  } catch { return freshState(); }
}
let state = loadState();
let toastTimer;
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function categoryName(id){ return CATEGORIES.find(c=>c.id===id)?.name || 'Other'; }
function toast(message){ const el=document.getElementById('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2600); }
function byDateDesc(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); }
function monthTransactions(){ return state.transactions.filter(t=>monthKey(t.date)===monthKey()); }
function monthExpenses(){ return monthTransactions().filter(t=>t.type==='expense'); }
function spentByCategory(){ return monthExpenses().reduce((o,t)=>{o[t.category]=(o[t.category]||0)+Number(t.amount||0);return o;},{}); }
function remainingPlannedCosts(){ const spent=spentByCategory();return state.budget.reduce((n,b)=>n+Math.max(0,Number(b.amount||0)-Number(spent[b.id]||0)),0); }
function goalFunding(goal){const cash=Math.max(0,Number(state.profile.cashOnHand||0));const otherGoals=state.goals.filter(g=>g.id!==goal.id).reduce((n,g)=>n+Number(g.saved||0),0);const total=Math.max(0,cash-remainingPlannedCosts()-otherGoals);const target=Number(goal.target||0);return {total,gap:target?Math.max(0,target-total):0};}
function currentIncome(){ return monthTransactions().filter(t=>t.type==='income').reduce((n,t)=>n+Number(t.amount||0),0); }
function planTotal(){ return state.budget.reduce((n,b)=>n+Number(b.amount||0),0); }
function availableToSpend(){
  const expenses=monthExpenses();
  const spendBy=spentByCategory();
  const commitments=state.budget.reduce((sum,b)=>{
    const category=CATEGORIES.find(c=>c.id===b.id);
    if(!category?.locked) return sum;
    return sum+Math.max(0,Number(b.amount||0)-(spendBy[b.id]||0));
  },0);
  const income=currentIncome();
  if(!income)return 0;
  return Math.max(0,income-expenses.reduce((n,t)=>n+Number(t.amount||0),0)-commitments);
}
function prettyDate(iso){ if(!iso)return 'Date not set'; const d=new Date(`${iso}T12:00:00`); return Number.isNaN(+d)?iso:d.toLocaleDateString('en',{day:'numeric',month:'short',year:'numeric'}); }
function monthBudget(id){ return Number(state.budget.find(b=>b.id===id)?.amount||0); }
function resolveBudget(id){ let b=state.budget.find(x=>x.id===id); if(!b){b={id,amount:0};state.budget.push(b);} return b; }

function render(){ renderHome();renderActivity();renderGoals();renderPlan();renderResearch();renderFeedback();updateDateLabels();save(); }
function updateDateLabels(){
  document.getElementById('month-chip').textContent=monthLabel();
  document.getElementById('today-label').textContent=new Date().toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'}).toUpperCase();
}
function renderHome(){
  const expenses=monthExpenses(); const spent=expenses.reduce((n,t)=>n+Number(t.amount||0),0); const planned=planTotal();
  const safe=availableToSpend();
  document.getElementById('safe-to-spend').textContent=money(safe);
  const hasPayday=currentIncome()>0;
  document.getElementById('net-status').textContent=hasPayday?'INCOME RECORDED':'PAYDAY NOT RECORDED';
  document.getElementById('safe-caption').textContent=hasPayday?'After planned commitments':'Record this month’s income to calculate';
  document.getElementById('spent-total').textContent=money(spent);
  document.getElementById('budget-remaining').textContent=`${money(Math.max(0,planned-spent))} left`;
  document.getElementById('budget-subtitle').textContent=`${money(state.profile.net)} planned take-home · ${hasPayday?'actual income recorded':'estimate — confirm from payslip'}`;
  const pct=planned?Math.min(100,spent/planned*100):0; document.getElementById('budget-progress').style.width=`${pct}%`;
  document.getElementById('safe-track-fill').style.width=`${planned?Math.min(100,safe/planned*100):0}%`;
  const date=state.profile.nextPayDate; document.getElementById('next-payday').textContent=date?prettyDate(date):'Add your payroll date';
  const spends=spentByCategory();
  const preview=['home','daily','mother','emergency'].map(id=>{
    const cat=CATEGORIES.find(c=>c.id===id), budget=monthBudget(id), actual=spends[id]||0;
    const width=budget?Math.min(100,actual/budget*100):0;
    return `<div class="budget-row"><span class="budget-name">${cat.icon} &nbsp;${esc(cat.name)}</span><span class="budget-amount">${money(actual)} / ${money(budget)}</span><div class="mini-track"><span style="width:${width}%"></span></div></div>`;
  }).join('');
  document.getElementById('budget-preview').innerHTML=preview;
  const upcoming=state.subscriptions.filter(s=>s.active!==false).sort((a,b)=>String(a.nextDate||'9999').localeCompare(String(b.nextDate||'9999'))).slice(0,3);
  document.getElementById('upcoming-list').innerHTML=upcoming.length?upcoming.map(s=>`<div class="upcoming-item"><div class="item-main"><span class="item-dot">↻</span><div><strong>${esc(s.name)}</strong><small>${esc(s.frequency)} · ${prettyDate(s.nextDate)}</small></div></div><span class="item-amount">${money(s.amount)}</span></div>`).join(''):`<div class="empty-state">No subscriptions yet. Add your recurring tools and renewal dates to catch charges before they land.</div>`;
}
function renderActivity(){
  const list=[...state.transactions].sort(byDateDesc);
  document.getElementById('transaction-count').textContent=`${list.length} transaction${list.length===1?'':'s'}`;
  document.getElementById('transaction-list').innerHTML=list.length?list.map(t=>`<div class="transaction-item"><div class="item-main"><span class="item-dot">${t.type==='income'?'↗':(CATEGORIES.find(c=>c.id===t.category)?.icon||'·')}</span><div><strong>${esc(t.description|| (t.type==='income'?'Salary':'Expense'))}</strong><small>${prettyDate(t.date)} · ${t.type==='income'?'Income':esc(categoryName(t.category))}</small></div></div><span class="item-amount ${t.type==='income'?'positive':'negative'}">${t.type==='income'?'+':'−'}${money(t.amount)}</span><button class="delete-button" data-delete-transaction="${esc(t.id)}" aria-label="Delete transaction">×</button></div>`).join(''):`<div class="empty-state">Your entries will appear here. Add expenses as you go or import a statement CSV.</div>`;
  const recurring=state.subscriptions.filter(s=>s.active!==false).reduce((n,s)=>n+Number(s.amount||0)*(s.frequency==='Yearly'?1/12:s.frequency==='Quarterly'?1/3:1),0);
  document.getElementById('subscription-total').textContent=`About ${money(recurring)} / month`;
  const subs=[...state.subscriptions].sort((a,b)=>String(a.nextDate||'9999').localeCompare(String(b.nextDate||'9999')));
  document.getElementById('subscription-list').innerHTML=subs.length?subs.map(s=>`<div class="subscription-item"><div class="item-main"><span class="item-dot">↻</span><div><strong>${esc(s.name)}</strong><small>${esc(s.frequency)} · next charge ${prettyDate(s.nextDate)}${s.paymentMethod?` · ${esc(s.paymentMethod)}`:''}</small></div></div><span class="item-amount">${money(s.amount)}</span><button class="delete-button" data-delete-subscription="${esc(s.id)}" aria-label="Delete subscription">×</button></div>`).join(''):`<div class="empty-state">No recurring charges yet. Track subscriptions with their amount, billing cycle, and next renewal date.</div>`;
}
function renderGoals(){
  const goals=state.goals;
  document.getElementById('goal-list').innerHTML=goals.length?goals.map(g=>{
    const target=Number(g.target||0), saved=Number(g.saved||0), funding=goalFunding(g),progress=target?Math.min(100,funding.total/target*100):0;
    return `<article class="goal-card"><span class="goal-icon">${esc(g.icon||'◎')}</span><h3>${esc(g.name)}</h3><p>${esc(g.note||'Personal goal')}</p><div class="goal-amounts"><span><strong>${money(saved)}</strong> earmarked</span><span>${target?`${money(funding.total)} available of ${money(target)}`:'target unset'}</span></div>${target?`<div class="progress-track"><span style="width:${progress}%"></span></div><p class="goal-gap">${funding.gap?`Short by ${money(funding.gap)} after planned costs`:`Covered by current available cash after planned costs`}</p>`:''}<div class="goal-date"><span>${g.due?`Target ${prettyDate(g.due)}`:'No target date'}</span><div><button class="text-button" data-add-goal="${esc(g.id)}">＋ Add</button><button class="text-button" data-edit-goal="${esc(g.id)}">Edit</button><button class="text-button danger-text" data-delete-goal="${esc(g.id)}">Delete</button></div></div></article>`;
  }).join(''):`<div class="empty-state">No goals yet.</div>`;
  const cashDisplay=document.getElementById('cash-on-hand');if(cashDisplay)cashDisplay.textContent=money(state.profile.cashOnHand||0);
  const assets=state.assets.reduce((n,a)=>n+Number(a.value||0),0), debts=state.debts.reduce((n,d)=>n+Number(d.balance||0),0), cash=Number(state.profile.cashOnHand||0);
  document.getElementById('balance-sheet').innerHTML=`<div class="balance-heading">Assets</div><div class="balance-row"><div class="item-main"><span class="item-dot">▣</span><div><strong>Cash across accounts</strong><small>Includes cash already earmarked for goals</small></div></div><span class="item-amount">${money(cash)}</span></div>${state.assets.map(a=>`<div class="balance-row"><div class="item-main"><span class="item-dot">◇</span><div><strong>${esc(a.name)}</strong><small>${a.estimated?'Estimate':'Confirmed'} · updated ${prettyDate(a.updated)}</small></div></div><span class="item-amount">${money(a.value)}</span></div>`).join('')}<div class="balance-heading">Debts</div>${state.debts.length?state.debts.map(d=>`<div class="balance-row"><div class="item-main"><span class="item-dot">♡</span><div><strong>${esc(d.name)}</strong><small>${esc(d.interest||'Terms not set')} · ${money(d.payment)} planned payment</small></div></div><span class="item-amount negative">−${money(d.balance)}</span></div>`).join(''):'<div class="empty-inline">No debts recorded.</div>'}<div class="balance-total"><span>Estimated net worth from listed items</span><strong>${money(assets+cash-debts)}</strong></div><p class="source-disclaimer" style="padding:0 17px 15px;margin:0">Car value is an estimate. Add other cash or assets only when you want them counted.</p>`;
  document.getElementById('opportunity-list').innerHTML=state.opportunities.length?state.opportunities.map(o=>`<div class="opportunity-item"><div class="item-main"><span class="item-dot">↗</span><div><strong>${esc(o.title)}</strong><small>${esc(o.nextStep||'Add a next step')} · ${esc(o.time||'Payoff timing unset')}</small></div></div><span class="risk-chip">${esc(o.risk||'Review')}</span></div>`).join(''):`<div class="empty-state">Add career, skill, or ethical business ideas. Compare upside, cost, time, and downside before committing.</div>`;
}
function renderPlan(){
  document.getElementById('payroll-company-label').textContent=state.profile.employer||'Current employer';
  const next=state.profile.nextPayDate?prettyDate(state.profile.nextPayDate):'Not set';
  document.getElementById('payroll-details').innerHTML=`<div><small>GROSS SALARY</small><strong>${money(state.profile.gross)}</strong></div><div><small>PLANNED TAKE-HOME</small><strong>${money(state.profile.net)}*</strong></div><div><small>PAY FREQUENCY</small><strong>${esc(state.profile.frequency)}</strong></div><div><small>PAY PERIOD · NEXT PAY</small><strong>${state.profile.periodStart&&state.profile.periodEnd?`${esc(state.profile.periodStart)}–${esc(state.profile.periodEnd)} · `:''}${next}</strong></div>`;
  document.getElementById('plan-budget-list').innerHTML=state.budget.map(b=>{const c=CATEGORIES.find(x=>x.id===b.id);return `<div class="plan-row"><div><strong>${c?.icon||'·'} &nbsp;${esc(c?.name||b.id)}</strong><small>${c?.locked?'Planned commitment':'Flexible spending'}</small></div><strong>${money(b.amount)}</strong></div>`;}).join('')+`<div class="plan-row"><div><strong>Monthly budget total</strong><small>Compare with confirmed take-home pay</small></div><strong>${money(planTotal())}</strong></div>`;
  document.getElementById('fiqh-value').textContent=state.profile.fiqh||'Not set — ask when relevant';
}
function renderResearch(){
  const list=[...(state.research||[])].sort((a,b)=>String(b.checked||'').localeCompare(String(a.checked||'')));
  document.getElementById('research-list').innerHTML=list.length?list.map(n=>`<article class="research-note"><div class="research-note-head"><strong>${esc(n.title)}</strong><span>${prettyDate(n.checked)}</span></div><p>${esc(n.answer).slice(0,520)}${n.answer.length>520?'…':''}</p><div class="research-note-foot">${n.source?`<a href="${esc(n.source)}" target="_blank" rel="noreferrer">Open saved source ↗</a>`:'<span>No source link saved</span>'}<button class="delete-button" data-delete-research="${esc(n.id)}" aria-label="Delete note">×</button></div></article>`).join(''):`<div class="empty-state">Paste a useful answer from an outside tool and save its source and date here. The app won’t import it automatically.</div>`;
}
function renderFeedback(){const el=document.getElementById('feedback-list');if(!el)return;el.innerHTML=state.feedback?.length?[...state.feedback].sort((a,b)=>String(b.created||'').localeCompare(String(a.created||''))).map(f=>`<article class="feedback-item"><div class="feedback-item-head"><strong>${esc(f.title)}</strong><span class="feedback-status">${esc(f.status||'Saved')}</span></div><p>${esc(f.request)}</p><small>${prettyDate(f.created)} · ${esc(f.kind||'Improvement')}</small><div class="feedback-actions"><button class="text-button" data-copy-feedback="${esc(f.id)}">Copy / continue</button><button class="text-button" data-status-feedback="${esc(f.id)}">Update status</button><button class="text-button danger-text" data-delete-feedback="${esc(f.id)}">Delete</button></div></article>`).join(''):`<div class="empty-state">No requests yet. Save an idea here, then copy it into a coding assistant when you want to work on it.</div>`;}

function showView(name){
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.dataset.view===name));
  document.querySelectorAll('.nav-item').forEach(v=>v.classList.toggle('active',v.dataset.nav===name));
  window.scrollTo({top:0,behavior:'smooth'});
}
function openModal(title, body, eyebrow='UPDATE YOUR PLAN'){
  document.getElementById('modal-title').textContent=title;document.getElementById('modal-eyebrow').textContent=eyebrow;document.getElementById('modal-content').innerHTML=body;document.getElementById('modal-backdrop').classList.remove('hidden');
  const first=document.querySelector('#modal-content input,#modal-content textarea,#modal-content select'); if(first)setTimeout(()=>first.focus(),30);
}
function closeModal(){document.getElementById('modal-backdrop').classList.add('hidden');document.getElementById('modal-content').innerHTML='';}
function moneyField(id,label,value='',hint=''){return `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" min="0" step="1" value="${esc(value)}" inputmode="numeric" required>${hint?`<small class="hint">${hint}</small>`:''}</div>`;}
function selectField(id,label,options,value){return `<div class="field"><label for="${id}">${label}</label><select id="${id}">${options.map(x=>`<option value="${esc(x)}" ${x===value?'selected':''}>${esc(x)}</option>`).join('')}</select></div>`;}
function formShell(fields,submit='Save'){return `<form id="modal-form">${fields}<div class="form-actions"><button type="button" class="small-button" id="form-cancel">Cancel</button><button type="submit" class="small-button small-button-accent">${submit}</button></div></form>`;}
function bindForm(handler){document.getElementById('form-cancel')?.addEventListener('click',closeModal);document.getElementById('modal-form')?.addEventListener('submit',e=>{e.preventDefault();handler(e.currentTarget);});}
function openCashModal(){const fields=`${moneyField('cash-total','Total cash across accounts',Number(state.profile.cashOnHand||0),'Include savings accounts and money earmarked for goals. Set this as your starting balance; new income and expenses will adjust it.') }<small class="hint">If the balance already includes an income or expense, don’t enter that old item again; update your balance after importing older records.</small>`;openModal('Update cash balance',formShell(fields,'Save balance'),'CASH SNAPSHOT');bindForm(()=>{state.profile.cashOnHand=Number(document.getElementById('cash-total').value||0);render();closeModal();toast('Cash balance updated.');});}
function openSalaryModal(){
  const fields=`<div class="field-grid">${moneyField('salary-net','Amount deposited (take-home)','', 'Enter what reached your bank account.')}${moneyField('salary-gross','Gross salary',state.profile.gross,'Your pre-tax salary, if different.')}</div><div class="field-grid"><div class="field"><label for="salary-tax">Tax withheld (optional)</label><input id="salary-tax" type="number" min="0" step="1" inputmode="numeric"></div><div class="field"><label for="salary-date">Date received</label><input id="salary-date" type="date" value="${todayISO()}" required></div></div><div class="field"><label for="salary-note">Pay period / note</label><input id="salary-note" placeholder="e.g. December salary"></div>`;
  openModal('Salary received',formShell(fields,'Record salary'),'PAYDAY');
  bindForm(()=>{const net=Number(document.getElementById('salary-net').value),gross=Number(document.getElementById('salary-gross').value||state.profile.gross),date=document.getElementById('salary-date').value;if(!net||!date)return;state.transactions.push({id:uid(),type:'income',amount:net,date,description:document.getElementById('salary-note').value.trim()||'Salary received',gross,tax:Number(document.getElementById('salary-tax').value||0),cashApplied:true});state.profile.cashOnHand=Number(state.profile.cashOnHand||0)+net;state.profile.gross=gross;state.profile.net=net;state.profile.netConfirmed=true;state.profile.nextPayDate=computeNextPayDate(date,state.profile);render();closeModal();toast('Salary and cash balance updated.');});
}
function openOtherIncomeModal(){const fields=`${moneyField('other-income-amount','Amount received','')}<div class="field-grid"><div class="field"><label for="other-income-source">Source</label><input id="other-income-source" placeholder="Gig, gift, refund, bonus…" required></div><div class="field"><label for="other-income-date">Date received</label><input id="other-income-date" type="date" value="${todayISO()}" required></div></div><div class="field"><label for="other-income-note">Note (optional)</label><input id="other-income-note" placeholder="Anything you want to remember"></div>`;openModal('Record other income',formShell(fields,'Save income'),'EXTRA FUNDS');bindForm(()=>{const amount=Number(document.getElementById('other-income-amount').value),source=document.getElementById('other-income-source').value.trim(),date=document.getElementById('other-income-date').value;if(!amount||!source||!date)return;state.transactions.push({id:uid(),type:'income',amount,date,description:source+(document.getElementById('other-income-note').value.trim()?` · ${document.getElementById('other-income-note').value.trim()}`:''),incomeSource:source,cashApplied:true});state.profile.cashOnHand=Number(state.profile.cashOnHand||0)+amount;render();closeModal();openExtraFundsAdvice(amount,source);});}
function openExtraFundsAdvice(amount,source){const unpaid=remainingPlannedCosts(),reserved=state.goals.reduce((n,g)=>n+Number(g.saved||0),0),pool=Math.max(0,Number(state.profile.cashOnHand||0)-unpaid-reserved);let left=Math.min(Number(amount||0),pool);const items=[];const emergency=state.goals.find(g=>/emergency|buffer|rainy/i.test(g.name)&&Number(g.target||0)>Number(g.saved||0));if(emergency&&left){const put=Math.min(left,Number(emergency.target)-Number(emergency.saved||0));items.push(`${money(put)} → ${emergency.name} (build your safety cushion)`);left-=put;}const debt=state.debts.find(d=>Number(d.balance||0)>0);if(debt&&left){const put=Math.min(left,Number(debt.balance));items.push(`${money(put)} → reduce ${debt.name} (after protecting the agreed monthly payment)`);left-=put;}const nextGoal=[...state.goals].filter(g=>Number(g.target||0)>Number(g.saved||0)).sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999')))[0];if(nextGoal&&left){const put=Math.min(left,Number(nextGoal.target)-Number(nextGoal.saved||0));items.push(`${money(put)} → ${nextGoal.name}${nextGoal.due?` (target ${prettyDate(nextGoal.due)})`:''}`);left-=put;}if(left){items.push(`${money(left)} → long-term investing or an income-building skill; compare liquidity, risk, fees, and Shariah status before choosing.`);left=0;}const content=`<p class="muted">${money(amount)} from <strong>${esc(source)}</strong> was added to your cash balance and monthly income.</p><p class="muted">Estimated flexible pool after unpaid planned costs (${money(unpaid)}) and money earmarked for goals (${money(reserved)}): <strong>${money(pool)}</strong>.</p>${items.length?`<div class="allocation-list">${items.map((x,i)=>`<div><b>${i+1}</b><span>${x}</span></div>`).join('')}</div>`:`<p class="muted">No surplus is free to allocate yet. Protect planned costs and review your budgets before committing this money.</p>`}<p class="source-disclaimer">Suggestion only. Rizq does not move or invest money automatically. Check that the account balance and plan are current.</p><div class="form-actions"><button type="button" class="small-button small-button-accent" id="allocation-done">Done</button></div>`;openModal('A sensible next focus',content,'EXTRA FUNDS REVIEW');document.getElementById('allocation-done').onclick=closeModal;}
function computeNextPayDate(received,profile){
  const d=new Date(`${received}T12:00:00`); if(Number.isNaN(+d))return '';
  if(profile.frequency==='Weekly'){d.setDate(d.getDate()+7);return d.toLocaleDateString('en-CA');}
  if(profile.frequency==='Biweekly'){d.setDate(d.getDate()+14);return d.toLocaleDateString('en-CA');}
  const day=Number(profile.paydayDay)||d.getDate();let y=d.getFullYear(),m=d.getMonth()+1;if(m>11){m=0;y++;}const last=new Date(y,m+1,0).getDate();return new Date(y,m,Math.min(day,last),12).toLocaleDateString('en-CA');
}
function openExpenseModal(initial={}){
  const opts=CATEGORIES.filter(c=>c.id!=='other').map(c=>c.id);
  const catOptions=opts.map(id=>`<option value="${id}" ${id===(initial.category||'daily')?'selected':''}>${esc(categoryName(id))}</option>`).join('')+'<option value="other">Other</option>';
  const fields=`${moneyField('expense-amount','Amount',initial.amount||'') }<div class="field"><label for="expense-description">What was it?</label><input id="expense-description" value="${esc(initial.description||'')}" placeholder="e.g. Fuel, lunch, grocery" required></div><div class="field-grid"><div class="field"><label for="expense-category">Category</label><select id="expense-category">${catOptions}</select></div><div class="field"><label for="expense-date">Date</label><input id="expense-date" type="date" value="${esc(initial.date||todayISO())}" required></div></div>`;
  openModal('Add an expense',formShell(fields,'Save expense'),'QUICK ENTRY');
  bindForm(()=>{const amount=Number(document.getElementById('expense-amount').value),description=document.getElementById('expense-description').value.trim(),category=document.getElementById('expense-category').value,date=document.getElementById('expense-date').value;if(!amount||!description)return;state.transactions.push({id:uid(),type:'expense',amount,description,category,date,cashApplied:true});state.profile.cashOnHand=Number(state.profile.cashOnHand||0)-amount;render();closeModal();toast(`${money(amount)} logged; cash balance updated.`);});
}
function openSubscriptionModal(){
  const fields=`<div class="field"><label for="sub-name">Service</label><input id="sub-name" placeholder="e.g. Claude Pro" required></div><div class="field-grid">${moneyField('sub-amount','Charge amount','')} ${selectField('sub-frequency','Billing cycle',['Monthly','Quarterly','Yearly'],'Monthly')}</div><div class="field-grid"><div class="field"><label for="sub-next">Next renewal date</label><input id="sub-next" type="date" required></div><div class="field"><label for="sub-payment">Payment method (optional)</label><input id="sub-payment" placeholder="e.g. JS debit card"></div></div><div class="field"><label for="sub-purpose">Do you still use it? (optional note)</label><input id="sub-purpose" placeholder="Work, learning, entertainment…"></div>`;
  openModal('Track a subscription',formShell(fields,'Save subscription'),'RECURRING COST');
  bindForm(()=>{const s={id:uid(),name:document.getElementById('sub-name').value.trim(),amount:Number(document.getElementById('sub-amount').value),frequency:document.getElementById('sub-frequency').value,nextDate:document.getElementById('sub-next').value,paymentMethod:document.getElementById('sub-payment').value.trim(),purpose:document.getElementById('sub-purpose').value.trim(),active:true};if(!s.name||!s.amount||!s.nextDate)return;state.subscriptions.push(s);render();closeModal();toast('Subscription saved.');checkReminders();});
}
function openGoalModal(id=''){
  const existing=state.goals.find(g=>g.id===id),goal=existing||{name:'',target:'',saved:0,due:'',note:''};
  const fields=`<div class="field"><label for="goal-name">Goal name</label><input id="goal-name" value="${esc(goal.name)}" placeholder="e.g. Laptop, emergency fund" required></div><div class="field-grid">${moneyField('goal-target','Target amount',goal.target||'', 'Use 0 if you have not decided yet.')}${moneyField('goal-saved','Already saved',goal.saved||0,'This should be part of the cash balance shown on Goals.')}</div><div class="field-grid"><div class="field"><label for="goal-date">Target date (optional)</label><input id="goal-date" type="date" value="${esc(goal.due||'')}"></div><div class="field"><label for="goal-note">Note (optional)</label><input id="goal-note" value="${esc(goal.note||'')}" placeholder="What is it for?"></div></div>`;
  openModal(existing?'Edit goal':'Create a goal',formShell(fields,existing?'Save changes':'Save goal'),'GOALS');
  bindForm(()=>{const target=Number(document.getElementById('goal-target').value||0);const values={name:document.getElementById('goal-name').value.trim(),saved:Number(document.getElementById('goal-saved').value||0),target,targetUnknown:!target,due:document.getElementById('goal-date').value,note:document.getElementById('goal-note').value.trim()};if(existing)Object.assign(existing,values);else state.goals.push({id:uid(),icon:'◎',...values});render();closeModal();toast(existing?'Goal updated.':'Goal saved.');});
}
function openGoalContribution(id){
  const goal=state.goals.find(g=>g.id===id);if(!goal)return;
  const fields=`<p class="muted">Add money already moved into <strong>${esc(goal.name)}</strong>. This is a transfer, not new income.</p>${moneyField('goal-add','Contribution amount','')}<div class="field"><label for="goal-contribution-date">Date</label><input id="goal-contribution-date" type="date" value="${todayISO()}" required></div>`;
  openModal(`Add to ${goal.name}`,formShell(fields,'Record transfer'),'GOAL CONTRIBUTION');
  bindForm(()=>{const amount=Number(document.getElementById('goal-add').value);if(!amount)return;goal.saved=Number(goal.saved||0)+amount;state.transactions.push({id:uid(),type:'expense',amount,description:`Transfer to ${goal.name}`,category:goal.id==='laptop'?'goals':goal.id==='emergency'?'emergency':'goals',date:document.getElementById('goal-contribution-date').value,transfer:true});render();closeModal();toast('Contribution recorded.');});
}
function openOpportunityModal(){
  const fields=`<div class="field"><label for="op-title">Opportunity</label><input id="op-title" placeholder="e.g. Build a portfolio for a higher-paying role" required></div><div class="field-grid"><div class="field"><label for="op-cost">Capital / cost (PKR)</label><input id="op-cost" type="number" min="0" inputmode="numeric" value="0"></div>${selectField('op-risk','Risk level',['Low','Medium','High'],'Medium')}</div><div class="field-grid"><div class="field"><label for="op-time">Time to payoff</label><input id="op-time" placeholder="e.g. 3–6 months"></div><div class="field"><label for="op-upside">Potential upside</label><input id="op-upside" placeholder="Income, skills, ownership…"></div></div><div class="field"><label for="op-next">Next action</label><input id="op-next" placeholder="One practical step this week"></div>`;
  openModal('Add a wealth-building idea',formShell(fields,'Save idea'),'OPPORTUNITY REVIEW');
  bindForm(()=>{state.opportunities.push({id:uid(),title:document.getElementById('op-title').value.trim(),cost:Number(document.getElementById('op-cost').value||0),risk:document.getElementById('op-risk').value,time:document.getElementById('op-time').value.trim(),upside:document.getElementById('op-upside').value.trim(),nextStep:document.getElementById('op-next').value.trim()});render();closeModal();toast('Idea added to your review list.');});
}
function openResearchModal(){
  const fields=`<div class="field"><label for="research-title">Question / title</label><input id="research-title" placeholder="e.g. Compare Islamic money-market funds" required></div><div class="field"><label for="research-answer">Paste the useful answer</label><textarea id="research-answer" rows="6" placeholder="Paste the key points you want to keep" required></textarea></div><div class="field-grid"><div class="field"><label for="research-source">Source link (optional)</label><input id="research-source" type="url" placeholder="https://…"></div><div class="field"><label for="research-date">Checked on</label><input id="research-date" type="date" value="${todayISO()}" required></div></div>`;
  openModal('Save an outside answer',formShell(fields,'Save note'),'RESEARCH LOG');
  bindForm(()=>{state.research=state.research||[];state.research.push({id:uid(),title:document.getElementById('research-title').value.trim(),answer:document.getElementById('research-answer').value.trim(),source:document.getElementById('research-source').value.trim(),checked:document.getElementById('research-date').value});render();closeModal();toast('Research note saved on this device.');});
}
function deleteGoalPrompt(id){const g=state.goals.find(x=>x.id===id);if(!g)return;openModal('Delete this goal?',`<p class="muted">Delete <strong>${esc(g.name)}</strong> from your goals? Its transaction history will remain in Activity.</p><div class="form-actions"><button class="small-button" id="goal-keep">Keep goal</button><button class="small-button danger-text" id="goal-delete-confirm">Delete goal</button></div>`,'GOALS');document.getElementById('goal-keep').onclick=closeModal;document.getElementById('goal-delete-confirm').onclick=()=>{state.goals=state.goals.filter(x=>x.id!==id);render();closeModal();toast('Goal deleted.');};}
function openFeedbackModal(){const fields=`<div class="field"><label for="feedback-title">Short title</label><input id="feedback-title" placeholder="e.g. Show laptop goal shortfall" required></div>${selectField('feedback-kind','Request type',['Improvement','Bug','New feature','Other'],'Improvement')}<div class="field"><label for="feedback-request">What should change?</label><textarea id="feedback-request" rows="5" placeholder="Describe what you want the app to do" required></textarea></div><small class="hint">Saved locally only. Don’t include financial details unless you intend to share them with an outside assistant later.</small>`;openModal('Suggest an app change',formShell(fields,'Save request'),'LOCAL FEEDBACK');bindForm(()=>{state.feedback=state.feedback||[];state.feedback.push({id:uid(),title:document.getElementById('feedback-title').value.trim(),kind:document.getElementById('feedback-kind').value,request:document.getElementById('feedback-request').value.trim(),status:'Saved',created:todayISO()});render();closeModal();toast('Request saved on this device.');});}
function openFeedbackHandoff(id){const f=state.feedback.find(x=>x.id===id);if(!f)return;const text=`Please help implement this change in my Rizq finance app repository. Review the existing app, make the change, and explain how to deploy it.\n\nRequest: ${f.title}\nType: ${f.kind}\nDetails: ${f.request}\n\nKeep user financial data private, local-first, and out of the public source.`;openModal('Review before opening ChatGPT',`<div class="field"><label for="feedback-handoff-text">Request to share</label><textarea id="feedback-handoff-text" rows="9">${esc(text)}</textarea><small class="hint">Only this request text is included. Your salary, transactions, goals, and balances are not attached.</small></div><div class="tool-row"><button class="tool-choice" id="feedback-copy">Copy text</button><button class="tool-choice recommended" id="feedback-chatgpt">Open ChatGPT ↗</button></div><div class="form-actions"><button class="small-button" id="feedback-close">Cancel</button></div>`,'OPTIONAL HANDOFF');document.getElementById('feedback-close').onclick=closeModal;document.getElementById('feedback-copy').onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById('feedback-handoff-text').value);toast('Copied.');}catch{document.getElementById('feedback-handoff-text').select();toast('Select and copy the text.');}};document.getElementById('feedback-chatgpt').onclick=()=>{const content=document.getElementById('feedback-handoff-text').value.trim();f.status='Shared';render();closeModal();window.open('https://chatgpt.com/?q='+encodeURIComponent(content),'_blank','noopener');};}
function openPayrollModal(){
  const p=state.profile;
  const fields=`<div class="field"><label for="pay-company">Employer name</label><input id="pay-company" value="${esc(p.employer)}" placeholder="Company name"></div><div class="field-grid">${moneyField('pay-gross','Gross monthly salary',p.gross)}${moneyField('pay-net','Expected take-home',p.net,'Use your latest payslip when known.')}</div>${selectField('pay-frequency','Pay frequency',['Monthly','Biweekly','Weekly','Other'],p.frequency)}<div class="field-grid"><div class="field"><label for="pay-day">Usual payday (day of month)</label><input id="pay-day" type="number" min="1" max="31" value="${esc(p.paydayDay)}" placeholder="Optional"></div><div class="field"><label for="pay-next">Next expected payday</label><input id="pay-next" type="date" value="${esc(p.nextPayDate)}"></div></div><div class="field-grid"><div class="field"><label for="pay-start">Pay period begins (day)</label><input id="pay-start" type="number" min="1" max="31" value="${esc(p.periodStart)}" placeholder="e.g. 1"></div><div class="field"><label for="pay-end">Pay period ends (day)</label><input id="pay-end" type="number" min="1" max="31" value="${esc(p.periodEnd)}" placeholder="e.g. 30"></div></div><small class="hint">For example, a company may pay on the 5th for a period running from the 26th to the 25th.</small>`;
  openModal('Payroll calendar',formShell(fields,'Save payroll'),'EDITABLE EMPLOYER PROFILE');
  bindForm(()=>{state.profile.employer=document.getElementById('pay-company').value.trim()||'Employer';state.profile.gross=Number(document.getElementById('pay-gross').value||0);const n=Number(document.getElementById('pay-net').value||0);if(n)state.profile.net=n;state.profile.frequency=document.getElementById('pay-frequency').value;state.profile.paydayDay=document.getElementById('pay-day').value;state.profile.nextPayDate=document.getElementById('pay-next').value;state.profile.periodStart=document.getElementById('pay-start').value;state.profile.periodEnd=document.getElementById('pay-end').value;render();closeModal();toast('Payroll profile updated.');});
}
function editBudget(){
  const fields=`<p class="muted">These amounts are planning estimates. Keep the total aligned with your actual take-home. Your current planned total is <strong>${money(planTotal())}</strong>.</p>${state.budget.map(b=>`<div class="field"><label for="budget-${esc(b.id)}">${esc(categoryName(b.id))}</label><input id="budget-${esc(b.id)}" type="number" min="0" step="500" value="${Number(b.amount||0)}" inputmode="numeric"></div>`).join('')}`;
  openModal('Edit monthly amounts',formShell(fields,'Save budget'),'PLANNED TAKE-HOME: '+money(state.profile.net));
  bindForm(()=>{state.budget.forEach(b=>{const v=document.getElementById(`budget-${b.id}`);if(v)b.amount=Number(v.value||0);});render();closeModal();toast(`Budget saved at ${money(planTotal())}.`);});
}
function editFiqh(){
  const choices=['Not set — ask when relevant','Ja\'fari / my marja','Hanafi','Shafi\'i','Maliki','Hanbali','Other / ask me'];
  const fields=`${selectField('fiqh-choice','Preference',choices,state.profile.fiqh||choices[0])}<div class="field"><label for="fiqh-note">Scholar / marja (optional)</label><input id="fiqh-note" value="${esc(state.profile.fiqhNote||'')}" placeholder="Name or leave blank"></div><small class="hint">This app does not issue fatwas. It will label uncertain matters and direct you to a trusted authority.</small>`;
  openModal('Islamic finance preference',formShell(fields,'Save preference'),'RULINGS & PRODUCT REVIEW');
  bindForm(()=>{state.profile.fiqh=document.getElementById('fiqh-choice').value;state.profile.fiqhNote=document.getElementById('fiqh-note').value.trim();render();closeModal();toast('Preference saved.');});
}
function openSettings(){
  const perm=('Notification' in window)?Notification.permission:'unsupported';
  const fields=`<div class="preference-list"><div><span>Notifications permission</span><strong>${esc(perm)}</strong></div><p>Without a server, reminders are checked when you open the app. Background notifications while it is closed are not guaranteed.</p></div><div class="button-row"><button type="button" class="small-button small-button-accent" id="notify-enable">Enable notifications</button><button type="button" class="small-button" id="payroll-open">Edit payroll</button></div><p class="source-disclaimer">Your data stays in this browser. Export an encrypted backup from Plan before changing phones or clearing browser data.</p>`;
  openModal('Settings',fields,'LOCAL-FIRST · NO AI API');
  document.getElementById('notify-enable').addEventListener('click',async()=>{if(!('Notification'in window)){toast('This browser does not support notifications.');return;}const p=await Notification.requestPermission();state.reminders.enabled=p==='granted';save();toast(p==='granted'?'Notifications enabled.':'Notification permission not granted.');closeModal();});
  document.getElementById('payroll-open').addEventListener('click',()=>openPayrollModal());
}

function parseAmount(text){
  const matches=[...String(text).matchAll(/(?:pk?\s*rs?\s*)?([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k|lakh|lac|million)?/ig)];
  if(!matches.length)return 0;const m=matches[0],num=Number(m[1].replaceAll(',',''));const unit=(m[2]||'').toLowerCase();return Math.round(num*(unit==='k'?1000:unit==='lakh'||unit==='lac'?100000:unit==='million'?1000000:1));
}
function localCheck(text){
  const raw=String(text||'').trim();if(!raw){toast('Write a question first.');return;}
  const lower=raw.toLowerCase();
  if(/salary.*received|got paid|salary came|payday/.test(lower)){openSalaryModal();return;}
  if(/spent|paid for|bought/.test(lower)){const amount=parseAmount(raw);openExpenseModal({amount:amount||'',description:raw.replace(/^(i\s+)?(spent|paid for|bought)\s*/i,'').slice(0,60)});return;}
  const amount=parseAmount(raw);
  if(amount&&(/afford|spend|buy|purchase|cost/.test(lower))){
    const safe=availableToSpend();const remaining=safe-amount;const goal=state.goals.find(g=>g.id==='laptop');
    let warning='';if(remaining<0)warning='This exceeds your current flexible budget; consider waiting or changing a goal.';
  else if((state.debts[0]?.balance||0)>0)warning='Keep your agreed debt repayment protected in this plan.';
    const result=document.getElementById('ask-result');result.innerHTML=`<strong>${remaining>=0?'It fits the current plan':'It does not fit the current flexible budget yet.'}</strong><br>Estimated flexible amount: ${money(safe)}. After this purchase: ${money(Math.max(0,remaining))}${remaining<0?` short by ${money(Math.abs(remaining))}`:''}.<br><span class="result-warning">${warning||'This assumes your planned take-home and budget are accurate.'}</span><br><button class="text-button" id="local-log-purchase">Log this purchase →</button>`;result.classList.remove('hidden');document.getElementById('local-log-purchase').onclick=()=>openExpenseModal({amount,description:raw.slice(0,60)});return;
  }
  const result=document.getElementById('ask-result');result.innerHTML=`<strong>What I can check here:</strong> budget fit, salary allocations, logged spending, and goal impact.<br>This question needs external reasoning or current research. Review what will be shared, then choose an outside tool.`;result.classList.remove('hidden');
}
function suggestTool(text){
  const l=text.toLowerCase();if(/price|cost of|how much|latest|current|today|tax|fbr|investment|fund|rate|return|stock|market/.test(l))return {name:'Web search',url:'https://www.google.com/search?q=',why:'Current prices, tax rules, or market information'};
  if(/islam|halal|haram|riba|khums|zakat|marja|fiqh|hadith|quran/.test(l))return {name:'Search sources',url:'https://www.google.com/search?q=',why:'Source-based religious research'};
  return {name:'Claude',url:'https://claude.ai/new?q=',why:'Reasoning through a plan or scenario'};
}
function safeContext(){
  const received=currentIncome(), inc=received||Number(state.profile.net||0), spends=monthExpenses().reduce((n,t)=>n+t.amount,0);
  return `My personal finance context (PKR): Pakistan. Gross salary ${money(state.profile.gross)} monthly; take-home ${money(inc)} (${received?'actual salary recorded this month':'planning estimate; no salary recorded this month'}). Current month recorded expenses ${money(spends)}. Planned monthly budget total ${money(planTotal())}. I prefer short, direct answers. Apply my Islamic principles, but show useful conflicting options clearly labeled and sourced; mark disputed rulings and ask my scholar/marja. Use a strategic, ethical, long-term wealth-building mindset. Do not assume these estimates are exact.`;
}
function openHandoff(prefill=''){
  const question=(prefill||document.getElementById('ask-input').value||'').trim();if(!question){toast('Add a question to prepare a handoff.');return;}
  const recommended=suggestTool(question);
  const includeBudget=state.privacy.includeBudgetDefault?'checked':'';
  const includeGoals=state.privacy.includeGoalsDefault?'checked':'';
  const context=(state.privacy.includeBudgetDefault?safeContext():'');
  const prepared=`${question}${context?`\n\n${context}`:''}\n\nPlease answer briefly, show key trade-offs, cite dated primary sources for current financial or religious claims, and flag uncertainty.`;
  const fields=`<p class="muted">Suggested: <strong>${recommended.name}</strong> — ${recommended.why}. You choose where it opens.</p><div class="handoff-checks"><label><input id="handoff-budget" type="checkbox" ${includeBudget}> Include a short budget summary (no account details)</label><label><input id="handoff-goals" type="checkbox" ${includeGoals}> Include relevant goals and priorities</label></div><div class="field"><label for="handoff-text">Preview / edit what will be sent</label><textarea class="handoff-preview" id="handoff-text" rows="9">${esc(question)}\n\nPlease answer briefly, show key trade-offs, cite dated primary sources for current financial or religious claims, and flag uncertainty.</textarea><small class="hint">Nothing is shared until you tap an outside-tool button. Check the text before opening it.</small></div><div class="tool-row"><button type="button" class="tool-choice ${recommended.name==='Claude'?'recommended':''}" data-tool="Claude" data-url="https://claude.ai/new?q=">Claude<small>${recommended.name==='Claude'?'Suggested':'AI assistant'}</small></button><button type="button" class="tool-choice" data-tool="ChatGPT" data-url="https://chatgpt.com/?q=">ChatGPT<small>Alternative</small></button><button type="button" class="tool-choice" data-tool="Gemini" data-url="https://gemini.google.com/app?q=">Gemini<small>Alternative</small></button></div><button type="button" class="tool-choice" style="width:100%;margin-top:8px" data-tool="Web search" data-url="https://www.google.com/search?q=">Open web search<small>Find current sources and prices</small></button>`;
  openModal('Take this question outside',fields,'FREE AI / LIVE RESEARCH HANDOFF');
  const updatePreview=()=>{const base=question;let context='';if(document.getElementById('handoff-budget').checked)context+=safeContext();if(document.getElementById('handoff-goals').checked){const g=state.goals.map(x=>`${x.name}: ${money(x.saved)} saved${x.target?` of ${money(x.target)}`:''}`).join('; ');context+=`${context?'\n':''}My goals: ${g||'not set'}. My outstanding debt: ${state.debts.map(d=>`${d.name} ${money(d.balance)} (planned ${money(d.payment)} monthly)`).join('; ')||'none recorded'}.`;}
    document.getElementById('handoff-text').value=`${base}${context?`\n\n${context}`:''}\n\nPlease answer briefly, show key trade-offs, cite dated primary sources for current financial or religious claims, and flag uncertainty.`;};
  document.getElementById('handoff-budget').onchange=updatePreview;document.getElementById('handoff-goals').onchange=updatePreview;
  document.querySelectorAll('[data-tool]').forEach(btn=>btn.addEventListener('click',()=>{const content=document.getElementById('handoff-text').value.trim();if(!content)return;const dest=btn.dataset.url+encodeURIComponent(content);state.privacy.includeBudgetDefault=document.getElementById('handoff-budget').checked;state.privacy.includeGoalsDefault=document.getElementById('handoff-goals').checked;save();closeModal();const w=window.open(dest,'_blank');if(!w)toast(`Pop-up blocked. Copy your prompt, then open ${btn.dataset.tool}.`);else{w.opener=null;toast(`Opening ${btn.dataset.tool}. Check whether the tool filled the prompt.`);}}));
}

function editPlanContext(){
  const p=state.profile;const fields=`<p class="muted">Amounts below are estimates until you enter a payslip. This setup is editable.</p><div class="field-grid">${moneyField('profile-gross','Gross monthly salary',p.gross)}${moneyField('profile-net','Estimated take-home',p.net)}</div><div class="field"><label for="profile-company">Employer</label><input id="profile-company" value="${esc(p.employer)}"></div><div class="field-grid">${selectField('profile-frequency','Pay frequency',['Monthly','Biweekly','Weekly','Other'],p.frequency)}<div class="field"><label for="profile-next">Next expected payday</label><input id="profile-next" type="date" value="${esc(p.nextPayDate)}"></div></div><div class="field-grid"><div class="field"><label for="profile-period-start">Pay period begins (day)</label><input id="profile-period-start" type="number" min="1" max="31" value="${esc(p.periodStart)}"></div><div class="field"><label for="profile-period-end">Pay period ends (day)</label><input id="profile-period-end" type="number" min="1" max="31" value="${esc(p.periodEnd)}"></div></div><small class="hint">Set an actual take-home from the Salary received button to mark it confirmed. Change the employer and cycle if you move jobs.</small>`;
  openModal('Set up your money plan',formShell(fields,'Save profile'),'STARTING PROFILE');
  bindForm(()=>{p.gross=Number(document.getElementById('profile-gross').value||0);p.net=Number(document.getElementById('profile-net').value||0);p.employer=document.getElementById('profile-company').value.trim()||'Employer';p.frequency=document.getElementById('profile-frequency').value;p.nextPayDate=document.getElementById('profile-next').value;p.periodStart=document.getElementById('profile-period-start').value;p.periodEnd=document.getElementById('profile-period-end').value;render();closeModal();toast('Profile saved.');});
}

function exportEncryptedBackup(){
  if(!crypto?.subtle){toast('Encrypted backup needs a secure connection (HTTPS).');return;}
  const body=`<p class="muted">Create a password-protected copy of all your app data. Keep the password safe; it cannot be recovered for you.</p><form id="backup-form"><div class="field"><label for="backup-password">Backup password (12+ characters)</label><input id="backup-password" type="password" minlength="12" required autocomplete="new-password"></div><div class="form-actions"><button type="button" class="small-button" id="form-cancel">Cancel</button><button class="small-button small-button-accent">Create backup</button></div></form>`;
  openModal('Export a private backup',body,'ENCRYPTED FILE');
  document.getElementById('form-cancel').onclick=closeModal;document.getElementById('backup-form').onsubmit=async e=>{e.preventDefault();const pass=document.getElementById('backup-password').value;if(pass.length<12){toast('Use at least 12 characters.');return;}try{const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await deriveKey(pass,salt,['encrypt']);const data=new TextEncoder().encode(JSON.stringify({format:'rizq-backup-v1',state}));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,data);const file={format:'rizq-encrypted-backup-v1',salt:buf64(salt),iv:buf64(iv),ciphertext:buf64(new Uint8Array(cipher))};downloadFile(JSON.stringify(file),`rizq-backup-${todayISO()}.json`,'application/json');closeModal();toast('Encrypted backup downloaded. Store it somewhere safe.');}catch{toast('Could not create backup in this browser.');}};
}
function buf64(bytes){let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s);}
function from64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
async function deriveKey(password,salt,usages){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,usages);}
function downloadFile(text,name,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function importBackup(){document.getElementById('backup-file').click();}
async function restoreBackup(file){
  if(!crypto?.subtle){toast('Restore needs a secure connection (HTTPS).');return;}
  try{const encrypted=JSON.parse(await file.text());if(encrypted.format!=='rizq-encrypted-backup-v1')throw new Error('format');openModal('Unlock backup',`<p class="muted">Enter the password used when this backup was created.</p><form id="restore-form"><div class="field"><label for="restore-password">Backup password</label><input id="restore-password" type="password" required autocomplete="current-password"></div><div class="form-actions"><button type="button" class="small-button" id="form-cancel">Cancel</button><button class="small-button small-button-accent">Restore data</button></div></form>`,'ENCRYPTED BACKUP');document.getElementById('form-cancel').onclick=closeModal;document.getElementById('restore-form').onsubmit=async e=>{e.preventDefault();try{const pass=document.getElementById('restore-password').value,key=await deriveKey(pass,from64(encrypted.salt),['decrypt']);const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(encrypted.iv)},key,from64(encrypted.ciphertext));const decoded=JSON.parse(new TextDecoder().decode(plain));if(decoded.format!=='rizq-backup-v1'||decoded.state?.version!==1)throw new Error('backup');state=decoded.state;save();render();closeModal();toast('Backup restored.');}catch{toast('Password is wrong or the backup file is damaged.');}};}catch{toast('That file is not a supported encrypted Rizq backup.');}
}
function parseCSVLine(line){const out=[];let cur='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&quoted){cur+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===','&&!quoted){out.push(cur.trim());cur='';}else cur+=c;}out.push(cur.trim());return out;}
function importCSV(file){
  file.text().then(text=>{const lines=text.split(/\r?\n/).filter(Boolean);if(lines.length<2){toast('CSV needs a header and at least one row.');return;}const headers=parseCSVLine(lines[0]).map(x=>x.toLowerCase());const find=(terms)=>headers.findIndex(h=>terms.some(t=>h.includes(t)));const dateIdx=find(['date','posted','transaction date']);const descIdx=find(['description','merchant','payee','details','narration']);const amountIdx=find(['amount','debit','credit','withdrawal']);if(amountIdx<0){toast('Could not find an amount column. Add transactions manually.');return;}let added=0;
    for(const line of lines.slice(1)){const cells=parseCSVLine(line);let raw=cells[amountIdx]||'0';let amount=Number(raw.replace(/[PKR,$\s]/gi,'').replace(/,/g,''));let type='expense';if(amount<0){amount=Math.abs(amount);type='expense';}else if(/credit/.test(headers[amountIdx]))type='income';else if(descIdx>=0&&/salary|payroll/i.test(cells[descIdx]||''))type='income';if(!amount)continue;let date=dateIdx>=0?cells[dateIdx]:todayISO();const parsed=new Date(date);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(+parsed))date=parsed.toLocaleDateString('en-CA');const description=descIdx>=0?cells[descIdx]:'Imported transaction';if(state.transactions.some(t=>t.date===date&&Number(t.amount)===amount&&t.description===description))continue;state.transactions.push({id:uid(),type,amount,date,description,category:'other',imported:true});added++;}
    render();toast(`${added} transaction${added===1?'':'s'} imported. Review their categories.`);
  }).catch(()=>toast('Could not read that CSV file.'));
}
function checkReminders(){
  const today=todayISO(),now=new Date(`${today}T00:00:00`);const due=state.subscriptions.filter(s=>s.active!==false&&s.nextDate);const soon=due.filter(s=>{const d=new Date(`${s.nextDate}T00:00:00`);const days=Math.round((d-now)/86400000);return days>=0&&days<=Number(state.reminders.daysBefore||3);});
  if(soon.length){toast(`${soon.length} subscription renewal${soon.length===1?'':'s'} coming up.`);if(state.reminders.enabled&&'Notification'in window&&Notification.permission==='granted')new Notification('Rizq · upcoming renewal',{body:soon.map(s=>`${s.name} · ${money(s.amount)} on ${prettyDate(s.nextDate)}`).join('\n'),icon:'icon.svg'});}
}
function bindEvents(){
  document.addEventListener('click',e=>{
    const nav=e.target.closest('[data-nav]');if(nav){showView(nav.dataset.nav);return;}
    const action=e.target.closest('[data-action]');if(action){const a=action.dataset.action;if(a==='salary')openSalaryModal();if(a==='income')openOtherIncomeModal();if(a==='cash')openCashModal();if(a==='expense')openExpenseModal();if(a==='purchase'){showView('ask');document.getElementById('ask-input').value='Can I afford a purchase? Enter the amount and what it is for.';document.getElementById('ask-input').focus();}if(a==='ask'){showView('ask');document.getElementById('ask-input').focus();}if(a==='subscription')openSubscriptionModal();if(a==='goal')openGoalModal();if(a==='opportunity')openOpportunityModal();if(a==='research')openResearchModal();if(a==='feedback')openFeedbackModal();return;}
    const delTxn=e.target.closest('[data-delete-transaction]');if(delTxn){const t=state.transactions.find(x=>x.id===delTxn.dataset.deleteTransaction);if(t?.cashApplied)state.profile.cashOnHand=Number(state.profile.cashOnHand||0)+(t.type==='income'?-Number(t.amount||0):Number(t.amount||0));state.transactions=state.transactions.filter(x=>x.id!==delTxn.dataset.deleteTransaction);render();toast('Entry deleted; cash balance adjusted.');return;}
    const delSub=e.target.closest('[data-delete-subscription]');if(delSub){state.subscriptions=state.subscriptions.filter(s=>s.id!==delSub.dataset.deleteSubscription);render();toast('Subscription removed.');return;}
    const delResearch=e.target.closest('[data-delete-research]');if(delResearch){state.research=(state.research||[]).filter(n=>n.id!==delResearch.dataset.deleteResearch);render();toast('Research note deleted.');return;}
    const addGoal=e.target.closest('[data-add-goal]');if(addGoal){openGoalContribution(addGoal.dataset.addGoal);return;}
    const editGoal=e.target.closest('[data-edit-goal]');if(editGoal){openGoalModal(editGoal.dataset.editGoal);return;}
    const deleteGoal=e.target.closest('[data-delete-goal]');if(deleteGoal){deleteGoalPrompt(deleteGoal.dataset.deleteGoal);return;}
    const deleteFeedback=e.target.closest('[data-delete-feedback]');if(deleteFeedback){state.feedback=state.feedback.filter(f=>f.id!==deleteFeedback.dataset.deleteFeedback);render();toast('Request removed.');return;}
    const statusFeedback=e.target.closest('[data-status-feedback]');if(statusFeedback){const f=state.feedback.find(x=>x.id===statusFeedback.dataset.statusFeedback);if(f){const statuses=['Saved','Shared','In progress','Done'];f.status=statuses[(statuses.indexOf(f.status||'Saved')+1)%statuses.length];render();toast(`Status: ${f.status}.`);}return;}
    const copyFeedback=e.target.closest('[data-copy-feedback]');if(copyFeedback){openFeedbackHandoff(copyFeedback.dataset.copyFeedback);return;}
    const quickPrompt=e.target.closest('[data-prompt]');if(quickPrompt){showView('ask');document.getElementById('ask-input').value=quickPrompt.dataset.prompt;document.getElementById('ask-input').focus();return;}
  });
  document.getElementById('settings-open').onclick=openSettings;
  document.getElementById('payroll-edit').onclick=openPayrollModal;
  document.getElementById('budget-edit').onclick=editBudget;
  document.getElementById('fiqh-edit').onclick=editFiqh;
  document.getElementById('csv-import').onclick=()=>document.getElementById('csv-file').click();
  document.getElementById('csv-file').onchange=e=>{const file=e.target.files[0];if(file)importCSV(file);e.target.value='';};
  document.getElementById('local-answer').onclick=()=>localCheck(document.getElementById('ask-input').value);
  document.getElementById('handoff-open').onclick=()=>openHandoff();
  document.getElementById('modal-close').onclick=closeModal;
  document.getElementById('modal-backdrop').addEventListener('click',e=>{if(e.target.id==='modal-backdrop')closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();if(e.key==='Enter'&&e.target.id==='ask-input'&&(e.ctrlKey||e.metaKey))localCheck(e.target.value);});
  document.getElementById('backup-export').onclick=exportEncryptedBackup;
  document.getElementById('backup-import').onclick=importBackup;
  document.getElementById('backup-file').onchange=e=>{const f=e.target.files[0];if(f)restoreBackup(f);e.target.value='';};
  document.getElementById('reset-data').onclick=()=>{openModal('Reset this device?',`<p class="muted">This permanently deletes local entries, budgets, and settings from this browser. Export a backup first if you may need them.</p><div class="form-actions"><button class="small-button" id="reset-cancel">Keep my data</button><button class="small-button" id="reset-confirm" style="color:#f1a69c;border-color:#8a504b">Delete everything</button></div>`,'CAUTION');document.getElementById('reset-cancel').onclick=closeModal;document.getElementById('reset-confirm').onclick=()=>{localStorage.removeItem(STORAGE_KEY);state=freshState();render();closeModal();toast('Local data reset.');};};
  document.querySelectorAll('[data-subtab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-subtab]').forEach(x=>x.classList.toggle('active',x===b));const showSubs=b.dataset.subtab==='subscriptions';document.getElementById('transactions-panel').classList.toggle('hidden',showSubs);document.getElementById('subscriptions-panel').classList.toggle('hidden',!showSubs);}));
}

document.addEventListener('DOMContentLoaded',()=>{
  bindEvents();render();
  if(!state.profile.nextPayDate&&state.profile.paydayDay){state.profile.nextPayDate=computeNextPayDate(todayISO(),state.profile);render();}
  checkReminders();
  if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
  if(!localStorage.getItem(`${STORAGE_KEY}-onboarded`))setTimeout(()=>openModal('Set up your money plan',`<p class="muted">Start by entering your salary and payroll cycle. Then add your budget, goals, assets, and debts. Nothing is prefilled from another user.</p><button class="small-button small-button-accent" id="onboarding-edit">Set up salary and payroll →</button><p class="source-disclaimer">Your entries stay in this browser on this device. They are only shared if you choose an outside-tool handoff and include details.</p>`,'WELCOME'),100);document.getElementById('modal-content').addEventListener('click',e=>{if(e.target.id==='onboarding-edit'){localStorage.setItem(`${STORAGE_KEY}-onboarded`,'1');openPayrollModal();}});document.getElementById('modal-close').addEventListener('click',()=>localStorage.setItem(`${STORAGE_KEY}-onboarded`,'1'));document.getElementById('modal-backdrop').addEventListener('click',e=>{if(e.target.id==='modal-backdrop')localStorage.setItem(`${STORAGE_KEY}-onboarded`,'1');});
});

