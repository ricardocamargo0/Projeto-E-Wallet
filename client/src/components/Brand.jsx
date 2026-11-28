import { Wallet } from 'lucide-react';

export default function Brand({ compact = false }) {
  return (
    <div className="brand">
      <span className="brand-mark"><Wallet size={22} /></span>
      {!compact && <span>E-Wallet</span>}
    </div>
  );
}
