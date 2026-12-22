/* Awraqi links: calendar reminders (.ics file, Google Calendar, Outlook) and mail or WhatsApp drafts (Gmail, Outlook,
   the phone's own mail app, wa.me). Everything is a link or a file made on the phone: Awraqi never signs in to an account
   and never sends anything. The person taps, checks the draft in their own app and sends it themselves. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AwLinks = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const q = encodeURIComponent;
  const ymd = (iso) => String(iso).slice(0, 10).replace(/-/g, '');
  const addDays = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const esc = (s) => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  // RFC 5545 line folding: at most 75 octets per line, continuation lines start with a space, never split a character
  function fold(line) { const te = new TextEncoder(); if (te.encode(line).length <= 75) return line; const out = []; let cur = '', n = 0;
    for (const ch of line) { const b = te.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n '); }
  const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  /** events: [{ uid, date: 'YYYY-MM-DD', title, note, alarmDays: [0, 1] }] -> text of an .ics file (all-day events, alarms at 9:00 the day before and on the day) */
  function ics(events, calName) {
    const now = stamp(new Date()), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Auress Labs//Awraqi//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + esc(calName || 'Awraqi')];
    for (const e of events) {
      L.push('BEGIN:VEVENT', 'UID:' + esc(e.uid) + '@awraqi.auresslabs.com', 'DTSTAMP:' + now, 'DTSTART;VALUE=DATE:' + ymd(e.date), 'DTEND;VALUE=DATE:' + ymd(addDays(e.date, 1)), 'SUMMARY:' + esc(e.title), 'DESCRIPTION:' + esc(e.note || ''), 'TRANSP:TRANSPARENT');
      for (const d of e.alarmDays || [1, 0]) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'TRIGGER:' + (d > 0 ? '-P' + (d - 1) + 'DT15H' : 'PT9H'), 'END:VALARM');
      L.push('END:VEVENT'); }
    L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
  }
  const google = (e) => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + q(e.title) + '&dates=' + ymd(e.date) + '/' + ymd(addDays(e.date, 1)) + '&details=' + q(e.note || '');
  const outlook = (e, work) => 'https://' + (work ? 'outlook.office.com' : 'outlook.live.com') + '/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&allday=true&subject=' + q(e.title) + '&startdt=' + e.date.slice(0, 10) + '&enddt=' + addDays(e.date, 1) + '&body=' + q(e.note || '');
  const gmail = (to, su, body) => 'https://mail.google.com/mail/?view=cm&fs=1&to=' + q(to || '') + '&su=' + q(su) + '&body=' + q(body);
  const outlookMail = (to, su, body, work) => 'https://' + (work ? 'outlook.office.com/mail/deeplink/compose' : 'outlook.live.com/mail/0/deeplink/compose') + '?to=' + q(to || '') + '&subject=' + q(su) + '&body=' + q(body);
  const mailto = (to, su, body) => 'mailto:' + (to || '').split(',').map((x) => q(x.trim())).join(',') + '?subject=' + q(su) + '&body=' + q(body);
  // wa.me with an optional number (digits only, country code first); no number lets the person pick the chat
  const whatsapp = (text, num) => 'https://wa.me/' + String(num || '').replace(/\D/g, '') + '?text=' + q(text);
  const validEmail = (s) => !s || String(s).split(',').every((x) => /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}$/i.test(x.trim()));
  return { ics, google, outlook, gmail, outlookMail, mailto, whatsapp, validEmail, addDays, fold };
});
