import { MessageCircle } from 'lucide-react';
import { VERSION } from '../lib/version';

const DEV = { name: 'Narendra', wa: '62881038370223' };

/* menu Dukungan: siapa pembuatnya dan cara menghubungi */
export default function SupportPage() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="card space-y-4 p-5">
        <h2 className="text-lg font-bold">Dukungan</h2>
        <dl className="space-y-3">
          <div>
            <dt className="text-[13px] text-(--muted)">Nama dev</dt>
            <dd className="text-[17px] font-semibold">{DEV.name}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-(--muted)">No WA dev</dt>
            <dd className="text-[17px] font-semibold select-all">{DEV.wa}</dd>
          </div>
        </dl>
        <a className="btn btn-primary" href={`https://wa.me/${DEV.wa}`} target="_blank" rel="noreferrer">
          <MessageCircle size={18} /> Chat lewat WhatsApp
        </a>
      </div>
      <div className="card p-5 text-center">
        <p className="text-base font-extrabold tracking-wide">RELIC {VERSION} BY NAREN</p>
        <p className="mt-1 text-sm text-(--muted)">Nantikan update selanjutnya</p>
      </div>
    </div>
  );
}
