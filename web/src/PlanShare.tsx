import { useState } from 'react';
import { saveProfile } from './api';
import { planMessage, savePlan, smsHref, suggestDeadline, type ActivePlan } from './plan';
import type { GraphNode, Lang, Profile, SavedTrip } from './types';

const S = {
  ru: {
    title: 'Сообщить близкому', lead: 'Пока есть сеть, отправьте человеку маршрут и время, к которому вы выйдете на связь. Если не выйдете, он позвонит 112.',
    name: 'Кому', phone: 'Телефон', deadline: 'Выйду на связь до', suggested: 'Время прибытия обратно плюс 2 часа запаса.',
    preview: 'Сообщение', send: 'Отправить SMS', copy: 'Копировать', copied: 'Скопировано', needPhone: 'Укажите телефон, чтобы отправить SMS.',
    honest: 'SMS отправляете вы. Без сети приложение ничего отправить не может, поэтому делайте это до выезда.', active: 'План отправлен. Отсчёт на главной.',
  },
  kk: {
    title: 'Жақын адамға хабарлау', lead: 'Желі барда маршрут пен хабарласатын уақытыңызды жіберіңіз. Хабарласпасаңыз, ол 112-ге қоңырау шалады.',
    name: 'Кімге', phone: 'Телефон', deadline: 'Хабарласатын уақыт', suggested: 'Қайтып жету уақыты және 2 сағат қор.',
    preview: 'Хабарлама', send: 'SMS жіберу', copy: 'Көшіру', copied: 'Көшірілді', needPhone: 'SMS жіберу үшін телефонды көрсетіңіз.',
    honest: 'SMS-ті сіз жібересіз. Желісіз қолданба ештеңе жібере алмайды, сондықтан мұны жолға шықпас бұрын жасаңыз.', active: 'Жоспар жіберілді. Кері санақ басты бетте.',
  },
  en: {
    title: 'Tell someone', lead: 'While you have signal, send someone your route and the time you will be back in touch. If you are not, they call 112.',
    name: 'To', phone: 'Phone', deadline: 'In touch by', suggested: 'Return arrival time plus a 2-hour buffer.',
    preview: 'Message', send: 'Send SMS', copy: 'Copy', copied: 'Copied', needPhone: 'Enter a phone number to send an SMS.',
    honest: 'You send the SMS. Without signal the app cannot send anything, so do it before you leave.', active: 'Plan sent. The countdown is on the home screen.',
  },
};

export default function PlanShare({ lang, trip, profile, setProfile, nodes, onActivated }: {
  lang: Lang; trip: SavedTrip; profile: Profile; setProfile: (p: Profile) => void; nodes: GraphNode[]; onActivated: (p: ActivePlan) => void;
}) {
  const t = S[lang];
  const [deadline, setDeadline] = useState(() => suggestDeadline(trip));
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState(false);
  const msg = planMessage(trip, profile, deadline, nodes, lang);
  const upd = (p: Partial<Profile>) => { const n = { ...profile, ...p }; setProfile(n); saveProfile(n); };
  const activate = () => {
    const p: ActivePlan = { tripId: trip.id, title: trip.title[lang], deadline, phone: profile.contactPhone, name: profile.contactName, sentAt: new Date().toISOString() };
    savePlan(p); onActivated(p); setDone(true);
  };
  const hasPhone = profile.contactPhone.replace(/[^\d]/g, '').length >= 6;

  return (
    <section className="block plan">
      <h3>{t.title}</h3>
      <p className="lead-sm">{t.lead}</p>
      <div className="grid2">
        <label className="field">{t.name}<input value={profile.contactName} onChange={(e) => upd({ contactName: e.target.value })} autoComplete="off" /></label>
        <label className="field">{t.phone}<input type="tel" inputMode="tel" value={profile.contactPhone} onChange={(e) => upd({ contactPhone: e.target.value })} placeholder="+7 7xx xxx xx xx" autoComplete="off" /></label>
      </div>
      <label className="field">{t.deadline}<input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label>
      <p className="hint">{t.suggested}</p>
      <label className="field">{t.preview}<textarea readOnly rows={5} value={msg} /></label>
      <div className="sos-actions">
        {hasPhone
          ? <a className="primary btn-link" href={smsHref(profile.contactPhone, msg)} onClick={activate}>{t.send}</a>
          : <button type="button" className="primary" disabled>{t.send}</button>}
        <button type="button" className="secondary" onClick={async () => { try { await navigator.clipboard.writeText(msg); setCopied(true); activate(); } catch { setCopied(false); } }}>{copied ? t.copied : t.copy}</button>
      </div>
      {!hasPhone && <p className="hint warn">{t.needPhone}</p>}
      {done && <p className="ok-msg">{t.active}</p>}
      <p className="hint">{t.honest}</p>
    </section>
  );
}
