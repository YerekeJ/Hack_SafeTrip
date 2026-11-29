import { useEffect, useState } from 'react';
import { okMessage, savePlan, smsHref, type ActivePlan } from './plan';
import type { Lang } from './types';

const S = {
  ru: { by: 'Выйдите на связь до', left: 'осталось', over: 'Контрольное время прошло. Срочно выйдите на связь с', overNoName: 'Контрольное время прошло. Срочно выйдите на связь с близким.', ok: 'Я на связи', back: 'Вернулся', sos: 'SOS', checked: 'Отметка', h: 'ч', m: 'мин' },
  kk: { by: 'Хабарласу уақыты', left: 'қалды', over: 'Бақылау уақыты өтті. Тез арада хабарласыңыз:', overNoName: 'Бақылау уақыты өтті. Жақыныңызбен тез хабарласыңыз.', ok: 'Байланыстамын', back: 'Қайттым', sos: 'SOS', checked: 'Белгі', h: 'сағ', m: 'мин' },
  en: { by: 'Be in touch by', left: 'left', over: 'The deadline has passed. Contact', overNoName: 'The deadline has passed. Contact your person now.', ok: "I'm in touch", back: "I'm back", sos: 'SOS', checked: 'Last check-in', h: 'h', m: 'min' },
};

export default function PlanBanner({ lang, plan, setPlan, onSos }: { lang: Lang; plan: ActivePlan; setPlan: (p: ActivePlan | null) => void; onSos: () => void }) {
  const t = S[lang];
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const deadline = new Date(`${plan.deadline}:00+05:00`).getTime();
  const left = deadline - now;
  const over = left <= 0;
  const h = Math.floor(Math.abs(left) / 3600e3), m = Math.floor((Math.abs(left) % 3600e3) / 60e3);
  const time = `${plan.deadline.slice(8, 10)}.${plan.deadline.slice(5, 7)} ${plan.deadline.slice(11, 16)}`;
  const checkIn = () => { const p = { ...plan, lastCheckIn: new Date().toISOString() }; savePlan(p); setPlan(p); };

  return (
    <section className={`plan-banner ${over ? 'over' : ''}`} role={over ? 'alert' : 'status'}>
      <p className="pb-title">{plan.title}</p>
      {over
        ? <p className="pb-main">{plan.name ? `${t.over} ${plan.name}.` : t.overNoName}</p>
        : <p className="pb-main">{t.by} {time} · {t.left} {h ? `${h} ${t.h} ` : ''}{m} {t.m}</p>}
      {plan.lastCheckIn && <p className="pb-sub">{t.checked}: {new Date(new Date(plan.lastCheckIn).getTime() + 5 * 3600e3).toISOString().slice(11, 16)}</p>}
      <div className="pb-actions">
        {plan.phone
          ? <a className="pb-btn" href={smsHref(plan.phone, okMessage[lang](plan.title))} onClick={checkIn}>{t.ok}</a>
          : <button className="pb-btn" onClick={checkIn}>{t.ok}</button>}
        <button className="pb-btn ghost" onClick={() => { savePlan(null); setPlan(null); }}>{t.back}</button>
        {over && <button className="pb-btn sos" onClick={onSos}>{t.sos}</button>}
      </div>
    </section>
  );
}
