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
let cfg={...defaults,open:false},revision=0,ready=false;const eur=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2}).format(n);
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
function scheduleItem(s) {
  const image = posterAssets[s.id];
  if (s.id === 'party') {
    const [title, ...styles] = s.title.split(' · ');
    return `<article class="schedule-summary party-summary">
      <button type="button" class="party-poster" data-poster="programma" aria-label="Ingrandisci la locandina riepilogativa"><img src="${posterAssets.programma}" alt="Locandina con il programma completo del Park Latino Bootcamp" width="1024" height="1536" loading="lazy"></button>
      <div class="party-details"><span class="party-time">${esc(s.time)}</span><h3>${esc(title)}</h3><p>${esc(styles.join(' · '))}</p><p class="party-dj">${esc(s.teacher === 'DJ Markino' ? 'DJ Marchino' : s.teacher)}</p></div>
    </article>`;
  }
  if (!image) {
    return `<article class="schedule-summary"><span class="time">${esc(s.time)}</span><div><h3>${esc(s.title)}</h3><p>${esc(s.teacher)}</p></div></article>`;
  }
  return `<article class="schedule-card"><button type="button" class="poster-open" data-poster="${esc(s.id)}" aria-label="Apri locandina: ${esc(s.title)}"><img src="${image}" alt="Locandina ${esc(s.title)} · ${esc(s.teacher)}" width="1024" height="1536" loading="lazy"></button><div class="card-info"><span class="time">${esc(s.time)}</span><h3>${esc(s.title)}</h3><p>${esc(s.teacher)}</p></div></article>`;
}
function passLabel(p) {
  if (p.name === 'Ingresso + drink') return 'Stage, serata e drink';
  if (p.name === 'Ingresso + drink + buffet pizza') return 'Stage, serata, drink e buffet pizza';
  return p.name;
}
function selectedPass() {
  return cfg.passes.find(p => p.id === $('#form').elements.pass.value);
}
function updateTotal() {
  $('#total').textContent = eur(selectedPass().price * Number($('#qty').value || 0));
}
function update() {
  const selected = new Set(new FormData($('#form')).getAll('workshop'));
  const allowed = selectedPass().stages;
  $('#workshops').innerHTML = cfg.stages.filter(s => allowed.includes(s.id)).map(s =>
    `<label class="check"><input type="checkbox" name="workshop" value="${esc(s.id)}" ${selected.has(s.id) ? 'checked' : ''}>${esc(s.title)}</label>`
  ).join('');
  $('#workshops').closest('fieldset').hidden = !allowed.length;
  updateTotal();
}
function render() {
  const oldPass = $('#form').elements.pass?.value;
  const choice = cfg.passes.find(p => p.id === oldPass) || cfg.passes[0];
  $('#schedule').innerHTML = cfg.stages.map(scheduleItem).join('');
  $('#heroPrices').innerHTML = cfg.passes.map(p =>
    `<div><strong>${eur(p.price)}</strong><span>${esc(passLabel(p))}</span></div>`
  ).join('');
  $('#passes').innerHTML = cfg.passes.map(p =>
    `<label class="formula"><input type="radio" name="pass" value="${esc(p.id)}" ${p.id === choice.id ? 'checked' : ''} required><strong>${eur(p.price)}</strong><span>${esc(passLabel(p))}</span></label>`
  ).join('');
  update();
}
$('#passes').addEventListener('change', update);
$('#qty').addEventListener('input', updateTotal);
let requestId=crypto.randomUUID();
$('#form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button[type=submit]');if(!ready||!cfg.open)return;const f=new FormData(e.target),p=cfg.passes.find(p=>p.id===f.get('pass'));button.disabled=true;$('#result').textContent='Invio della prenotazione…';try{const res=await fetch('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:requestId,name:f.get('name'),phone:f.get('phone'),pass:p.id,qty:Number(f.get('qty')),notes:f.get('notes'),workshops:f.getAll('workshop'),accepted:f.get('accepted')==='on',website:f.get('website'),revision,total_cents:Math.round(p.price*100)*Number(f.get('qty'))})});const data=await res.json();if(!res.ok)throw Error(data.error||'Invio non riuscito');$('#result').textContent=`Prenotazione confermata! Codice ${data.id.slice(0,8).toUpperCase()}. Totale ${eur(data.total_cents/100)} da pagare in loco. Conserva questo codice.`;requestId=crypto.randomUUID();e.target.reset();update()}catch(err){$('#result').textContent=err.message||'Connessione interrotta. Riprova: lo stesso invio non verrà duplicato.'}finally{button.disabled=!ready||!cfg.open}};
async function load(){render();$('#form').querySelector('button[type=submit]').disabled=true;try{const res=await fetch('/api/config',{cache:'no-store'});if(!res.ok)throw Error();const data=await res.json();cfg=data.config;revision=data.revision;ready=data.ready;render();$('#bookingNotice').textContent=ready?(cfg.open?'Prenotazioni aperte · Pagamento in loco':'Le prenotazioni sono momentaneamente chiuse.'):'Le prenotazioni saranno disponibili a breve.';$('#form').querySelector('button[type=submit]').disabled=!ready||!cfg.open}catch{$('#bookingNotice').textContent='Prenotazioni temporaneamente non disponibili. Riprova più tardi.'}}
load();


const shareUrl = 'https://parklatino.pages.dev/';
const shareDialog = $('#shareDialog');
$('#copyLink').addEventListener('click', async () => {
  let copied = false;
  try {
    await navigator.clipboard.writeText(shareUrl);
    copied = true;
  } catch {
    // When clipboard access is blocked, the dialog exposes a selectable link.
  }
  $('#shareTitle').textContent = copied ? 'Link copiato!' : 'Copia il link';
  $('#shareMessage').textContent = copied
    ? 'Invialo ai tuoi amici per invitarli al Park Latino.'
    : 'Seleziona e copia il link, poi invialo ai tuoi amici.';
  $('#manualLink').hidden = copied;
  $('#manualLink').value = shareUrl;
  $('#sendLink').hidden = typeof navigator.share !== 'function';
  shareDialog.showModal();
  if (!copied) {
    $('#manualLink').focus();
    $('#manualLink').select();
  }
});
$('#sendLink').addEventListener('click', async () => {
  try {
    await navigator.share({title: 'Park Latino Bootcamp', url: shareUrl});
    shareDialog.close();
  } catch (error) {
    if (error.name !== 'AbortError') {
      $('#shareMessage').textContent = 'Copia il link e invialo dalla tua app preferita.';
      $('#manualLink').hidden = false;
      $('#manualLink').focus();
      $('#manualLink').select();
    }
  }
});
$('#closeShare').addEventListener('click', () => shareDialog.close());
