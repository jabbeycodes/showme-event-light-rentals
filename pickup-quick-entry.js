// Load deferred after the existing pickup page script; no submission, storage or API calls.
(() => {
 const f=document.getElementById('f');
 if(!f||!f.querySelector('input[name=ghanaCard]')||!f.querySelector('#gear'))return;
 const name=f.elements.name, signed=f.elements.typedName;
 if(name&&signed&&!document.getElementById('sm-copy-signature')){
  const b=document.createElement('button');
  b.id='sm-copy-signature';b.type='button';b.className='btn2 sm-quick';
  b.textContent='Use my name from step 1';
  b.addEventListener('click',()=>{
   // Deliberate customer action; never selects agreement checkboxes or submits.
   if(!name.value.trim()){signed.focus();return;}
   signed.value=name.value.trim();
   signed.dispatchEvent(new Event('input',{bubbles:true}));
   signed.dispatchEvent(new Event('change',{bubbles:true}));
   signed.focus();
  });
  signed.before(b);
 }
 const self=document.getElementById('venueSelf');
 const vc=f.elements.venueContact,vp=f.elements.venuePhone;
 if(self&&vc&&vp){
  const fields=[vc,vp].map(el=>el.closest('.field'));
  const status=document.createElement('p');
  status.className='hint sm-venue-confirm';status.setAttribute('role','status');
  self.closest('label').after(status);
  function sync(){
   // Existing app owns the actual value copy and validation. Collapse only if both values are set.
   const collapsed=self.checked&&Boolean(vc.value.trim()&&vp.value.trim());
   fields.forEach(el=>{if(el)el.hidden=collapsed});
   status.hidden=!collapsed;status.textContent=collapsed?'Using your name and phone from step 1. Uncheck to add a different contact.':'';
  }
  self.addEventListener('change',()=>queueMicrotask(sync));
  f.addEventListener('input',()=>queueMicrotask(sync));
  f.addEventListener('click',()=>queueMicrotask(sync));
  window.addEventListener('popstate',()=>queueMicrotask(sync));
  sync();
 }
 const gear=f.querySelector('#gear');
 if(gear&&!document.getElementById('sm-gear-jump')){
  const box=document.createElement('div');box.className='sm-gear-quick';
  const label=document.createElement('label');label.htmlFor='sm-gear-jump';label.textContent='Jump to equipment';
  const select=document.createElement('select');select.id='sm-gear-jump'; // no name, so never enters payload
  select.append(new Option('Choose an item to edit',''));
  [...gear.querySelectorAll('.gear')].forEach((row,i)=>{
   const text=row.firstElementChild?.textContent.trim();
   if(text)select.append(new Option(text,String(i)));
  });
  select.addEventListener('change',()=>{
   if(!select.value)return;
   const row=gear.querySelectorAll('.gear')[Number(select.value)];
   row?.querySelector('input')?.focus({preventScroll:true});
   row?.scrollIntoView({block:'center',behavior:'auto'});
   select.value='';
  });
  box.append(label,select);gear.before(box);
 }
})();
