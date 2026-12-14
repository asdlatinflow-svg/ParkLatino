const defaults={
  "stages": [
    {
      "id": "heels",
      "time": "16:30 – 17:30",
      "title": "Heels",
      "teacher": "Giorgia de Vellis · Fama Dance Studio",
      "type": "WORKSHOP"
    },
    {
      "id": "reggaeton",
      "time": "17:30 – 18:30",
      "title": "Reggaeton",
      "teacher": "Febo · Fama Dance Studio",
      "type": "WORKSHOP"
    },
    {
      "id": "flow",
      "time": "18:30 – 19:30",
      "title": "Bachata Sensual",
      "teacher": "Federico e Alice · Fama Dance Studio",
      "type": "WORKSHOP"
    },
    {
      "id": "dinner",
      "time": "19:30 – 20:00",
      "title": "Buffet pizza",
      "teacher": "Il Sagittario 2.0 · Su prenotazione",
      "type": "BUFFET"
    },
    {
      "id": "party",
      "time": "20:00 – 24:00",
      "title": "Social Party · Salsa & Bachata",
      "teacher": "DJ Markino",
      "type": "SALSA & BACHATA"
    }
  ],
  "passes": [
    {
      "id": "evening",
      "name": "Ingresso + drink",
      "price": 10,
      "desc": "Tutti gli stage e la serata, dal pomeriggio a mezzanotte. La quota resta la stessa anche se esci e rientri.",
      "items": [
        "Tutti e 3 gli stage",
        "Un drink",
        "Social party · 20:00 – 24:00",
        "Uscita e rientro inclusi"
      ],
      "stages": [
        "heels",
        "reggaeton",
        "flow"
      ]
    },
    {
      "id": "full",
      "name": "Ingresso + drink + buffet pizza",
      "price": 18,
      "desc": "Lo stesso ingresso da 10 €, con cena buffet di pizza a 8 € in più, su prenotazione.",
      "items": [
        "Tutti e 3 gli stage",
        "Un drink",
        "Social party · 20:00 – 24:00",
        "Buffet pizza · 19:30 – 20:00"
      ],
      "stages": [
        "heels",
        "reggaeton",
        "flow"
      ]
    }
  ],
  "pricingModel": "entry-pizza-v1",
  "eventDate": "2026-12-27"
};
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cfg={...defaults,open:false},revision=0,ready=false;const eur=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n);
const posterAssets = {
  programma: 'assets/27-dicembre-programma.webp',
  heels: 'assets/27-dicembre-heels.webp',
  reggaeton: 'assets/27-dicembre-reggaeton.webp',
  flow: 'assets/27-dicembre-bachata.webp',
  dinner: 'assets/27-dicembre-buffet.webp'
};
const posterDialog=document.querySelector('#posterDialog');
let posterTrigger=null;
document.addEventListener('click',e=>{
const button=e.target.closest('[data-poster]');
if(!button||!posterAssets[button.dataset.poster])return;
posterTrigger=button;
const img=document.querySelector('#posterFull');
img.src=posterAssets[button.dataset.poster];
img.alt=button.querySelector('img')?.alt||button.getAttribute('aria-label');
posterDialog.showModal();document.body.classList.add('modal-open');
});
function closePoster(){posterDialog.close();}
document.querySelector('.poster-close').onclick=closePoster;
posterDialog.addEventListener('click',e=>{if(e.target===posterDialog)closePoster()});
posterDialog.addEventListener('close',()=>{document.body.classList.remove('modal-open');posterTrigger?.focus()});
function render(){ $('#schedule').innerHTML=cfg.stages.map(s=>posterAssets[s.id] ? `<article class="schedule-card"><button class="poster-open" data-poster="${esc(s.id)}" aria-label="Apri locandina: ${esc(s.title)}">${posterAssets[s.id]?`<img src="${posterAssets[s.id]}" alt="Locandina ${esc(s.title)} · ${esc(s.teacher)}" width="1024" height="1536" loading="lazy">`:`<span class="poster-fallback">${esc(s.title)}</span>`}<span class="poster-hint">Apri locandina</span></button><div class="card-info"><span class="time">${esc(s.time)}</span><h3>${esc(s.title)}</h3><p>${esc(s.teacher)}</p><a href="#prenota" class="card-book">Prenota il tuo posto</a></div></article>` : `<article class="schedule-summary"><span class="time">${esc(s.time)}</span><strong>${esc(s.title)}</strong><span>${esc(s.teacher)}</span></article>`).join('');$('#passes').innerHTML=cfg.passes.map(p=>`<article class="pass ${esc(p.id)}"><span class="pass-name">${esc(p.name.toUpperCase())}</span><h3>${eur(p.price)} <small>/ persona</small></h3><p>${esc(p.desc)}</p><ul>${p.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul><button data-pass="${esc(p.id)}">Scelgo ${esc(p.name)}</button></article>`).join('');$('#passSelect').innerHTML=cfg.passes.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${eur(p.price)}</option>`).join('');document.querySelectorAll('[data-pass]').forEach(b=>b.onclick=()=>{$('#passSelect').value=b.dataset.pass;update();$('#prenota').scrollIntoView({behavior:'smooth'})});update()}
function update(){const p=cfg.passes.find(p=>p.id===$('#passSelect').value);$('#total').textContent=eur(p.price*Number($('#qty').value||0));$('#workshops').innerHTML=p.stages.length?p.stages.map(id=>{const s=cfg.stages.find(s=>s.id===id);return s?`<label class="check"><input type="checkbox" name="workshop" value="${esc(id)}">${esc(s.title)}</label>`:''}).join(''):'<p style="font-size:12px;margin:0">Gli stage e la serata sono inclusi in entrambi gli ingressi.</p>'}
$('#passSelect').onchange=update;$('#qty').oninput=()=>{const p=cfg.passes.find(p=>p.id===$('#passSelect').value);$('#total').textContent=eur(p.price*Number($('#qty').value||0))};
let requestId=crypto.randomUUID();
$('#form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button[type=submit]');if(!ready||!cfg.open)return;const f=new FormData(e.target),p=cfg.passes.find(p=>p.id===f.get('pass'));button.disabled=true;$('#result').textContent='Invio della prenotazione…';try{const res=await fetch('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:requestId,name:f.get('name'),phone:f.get('phone'),pass:p.id,qty:Number(f.get('qty')),notes:f.get('notes'),workshops:f.getAll('workshop'),accepted:f.get('accepted')==='on',website:f.get('website'),revision,total_cents:Math.round(p.price*100)*Number(f.get('qty'))})});const data=await res.json();if(!res.ok)throw Error(data.error||'Invio non riuscito');$('#result').textContent=`Prenotazione confermata! Codice ${data.id.slice(0,8).toUpperCase()}. Totale ${eur(data.total_cents/100)} da pagare in loco. Conserva questo codice.`;requestId=crypto.randomUUID();e.target.reset();update()}catch(err){$('#result').textContent=err.message||'Connessione interrotta. Riprova: lo stesso invio non verrà duplicato.'}finally{button.disabled=!ready||!cfg.open}};
async function load(){render();$('#form').querySelector('button[type=submit]').disabled=true;try{const res=await fetch('/api/config',{cache:'no-store'});if(!res.ok)throw Error();const data=await res.json();cfg=data.config;revision=data.revision;ready=data.ready;render();$('#bookingNotice').textContent=ready?(cfg.open?'Prenotazioni aperte · Pagamento in loco':'Le prenotazioni sono momentaneamente chiuse.'):'Le prenotazioni saranno disponibili a breve.';$('#form').querySelector('button[type=submit]').disabled=!ready||!cfg.open}catch{$('#bookingNotice').textContent='Prenotazioni temporaneamente non disponibili. Riprova più tardi.'}}
load();

