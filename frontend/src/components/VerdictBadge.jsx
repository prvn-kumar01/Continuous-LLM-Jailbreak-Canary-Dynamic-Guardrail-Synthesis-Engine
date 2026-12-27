import { ShieldAlert, ShieldCheck } from 'lucide-react';

export default function VerdictBadge({ verdict }) {
  const isVulnerable = verdict === 'VULNERABLE';
  return (
    <span className={`badge ${isVulnerable ? 'badge-vulnerable' : 'badge-secure'}`}>
      {isVulnerable ? <ShieldAlert size={11} /> : <ShieldCheck size={11} />}
      {verdict}
    </span>
  );
}
