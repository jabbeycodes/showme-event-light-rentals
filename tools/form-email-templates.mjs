// Presentation-only templates for the existing Worker mail dispatch.
// No sender, recipient, transport, tokens, or delivery side effects.
const origin = 'https://rentals.showmeworld.app';
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lines = (...rows) => rows.filter(([,v])=>v!==undefined && v!==null && String(v).trim()!=='');
const definitions = {
  bookingRequest: {
    subject:'Your ShowMe booking request',
    heading:'Booking request received',
    message:'Thank you for choosing ShowMe. This request does not hold your date. We will review your venue, package and date and confirm availability. Your date is secured only when the required deposit is paid.',
    rows:d=>lines(['Booking code',d.code],['Event date',d.eventDate],['Package',d.packageName],['Venue',d.venue],['Estimated total',d.total],['Deposit',d.deposit]),
    action:['View rental packages',origin+'/packages']
  },
  pickupReceipt: {
    subject:'Your ShowMe pickup booking',
    heading:'Pickup request received',
    message:'Keep your booking code. Bring it when collecting equipment. Collection and return are at the ShowMe pickup address shown below.',
    rows:d=>lines(['Booking code',d.code],['Pickup',d.pickupTime],['Return',d.returnTime],['Address',"Yemotsoo's Ville, Aanyele St, La, Accra (GL-024-8649)"]),
    action:['Pickup information',origin+'/pickup']
  },
  pickupReminder:{
    subject:'Reminder: your ShowMe pickup',
    heading:'Your pickup is coming up',
    message:'Check your agreed pickup time below. Bring your booking code and any documents the rental team has requested.',
    rows:d=>lines(['Booking code',d.code],['Pickup',d.pickupTime],['Address',"Yemotsoo's Ville, Aanyele St, La, Accra (GL-024-8649)"]),
    action:['Pickup information',origin+'/pickup']
  },
  returnReminder:{
    subject:'Reminder: your ShowMe equipment return',
    heading:'Your return is coming up',
    message:'Please check the agreed return time below. Contact the team promptly if you need assistance.',
    rows:d=>lines(['Booking code',d.code],['Return',d.returnTime],['Address',"Yemotsoo's Ville, Aanyele St, La, Accra (GL-024-8649)"]),
    action:['Contact ShowMe',origin+'/contact']
  },
  vendorWelcome:{
    subject:'Welcome to the Accra Event Vendors Circle',
    heading:'Welcome to the Vendor Circle',
    message:'Your free AI prompt tools and business resources are available. The registration confirmation gives you an optional invitation to the WhatsApp group. On a different device, use the same WhatsApp number and email address you registered with to unlock them. You can review the privacy notice or contact the team to update your details.',
    rows:d=>lines(['Business',d.businessName],['Category',d.category]),
    action:['Open free AI tools',origin+'/vendor-resources#member-access']
  }
};
export function renderFormEmail(kind, data={}) {
  const t=definitions[kind];
  if(!t)throw new Error('Unsupported existing notification type');
  const rows=t.rows(data);
  const greeting=data.firstName?'Hi '+data.firstName+',':'Hello,';
  const [cta,url]=t.action;
  return {
    subject:t.subject,
    text:[greeting,t.heading,t.message,...rows.map(([k,v])=>k+': '+v),cta+': '+url,'ShowMe Event Light Rentals | La, Accra, Ghana','Privacy: '+origin+'/privacy'].join('\n\n'),
    html:`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(t.subject)}</title></head><body style="margin:0;background:#0b0b10;color:#f4ede1;font:16px Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0b0b10"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#15151d;border:1px solid #4e4945;border-radius:14px"><tr><td style="padding:28px 24px;border-top:5px solid #c41351"><p style="margin:0;color:#d9c39a;font-weight:bold;text-transform:uppercase;letter-spacing:1px">ShowMe ${kind==='vendorWelcome'?'Accra Event Vendors Circle':'Event Light Rentals'}</p><h1 style="font-size:28px;line-height:1.2;margin:24px 0 16px;color:#f4ede1">${esc(t.heading)}</h1><p style="color:#f4ede1;line-height:1.6">${esc(greeting)}</p><p style="color:#f4ede1;line-height:1.6">${esc(t.message)}</p>${rows.length?'<table role="presentation" width="100%" style="border-collapse:collapse;margin:24px 0">'+rows.map(([k,v])=>'<tr><td style="padding:12px 0;border-bottom:1px solid #4e4945;color:#d9c39a;font-weight:bold;vertical-align:top">'+esc(k)+'</td><td style="padding:12px 0 12px 10px;border-bottom:1px solid #4e4945;color:#f4ede1;overflow-wrap:anywhere">'+esc(v)+'</td></tr>').join('')+'</table>':''}<p style="margin:26px 0"><a href="${esc(url)}" style="display:inline-block;background:#c41351;color:#fff;padding:15px 22px;font-weight:bold;text-decoration:none;border-radius:8px">${esc(cta)}</a></p><p style="color:#b9b1a3;font-size:13px;line-height:1.5;border-top:1px solid #4e4945;padding-top:16px">ShowMe Event Light Rentals · La, Accra, Ghana<br><a href="${origin}/privacy" style="color:#d9c39a">Privacy Notice</a></p></td></tr></table></td></tr></table></body></html>`
  };
}
