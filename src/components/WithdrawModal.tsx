import { useState } from 'react';
import { Wallet, Loader2, CheckCircle2, X } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

interface WithdrawModalProps {
  balance: number;
  onClose: () => void;
  onSuccess: (amount: number) => void;
}

export default function WithdrawModal({ balance, onClose, onSuccess }: WithdrawModalProps) {
  const [amount, setAmount] = useState('');
  const [wallet, setWallet] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    const value = parseFloat(amount);
    if (Number.isNaN(value) || value <= 0) {
      setError('Enter a valid amount.');
      return;
    }
    if (value > balance) {
      setError('Amount exceeds your balance.');
      return;
    }
    if (wallet.trim().length < 10) {
      setError('Enter a valid USDT wallet address.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await getSupabaseClient().from('withdrawals').insert({
      amount_usdt: value,
      wallet_address: wallet.trim(),
    });
    setBusy(false);
    if (err) {
      setError('Something went wrong. Please try again.');
      return;
    }
    setDone(true);
    onSuccess(value);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="card relative w-full max-w-md border-white/10 p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        {done ? (
          <div className="py-8 text-center">
            <CheckCircle2 size={56} className="mx-auto text-brand-400" />
            <h3 className="mt-4 font-display text-2xl font-bold text-white">Withdrawal requested</h3>
            <p className="mt-2 text-slate-400">
              Your USDT is on its way. Payouts are processed within 24 hours.
            </p>
            <button onClick={onClose} className="btn-primary mt-6 w-full">
              Done
            </button>
          </div>
        ) : (
          <>
            <h3 className="font-display text-2xl font-bold text-white">Withdraw USDT</h3>
            <p className="mt-1 text-sm text-slate-400">
              Available balance: <span className="font-semibold text-brand-300">{balance.toFixed(2)} USDT</span>
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">Amount (USDT)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="input-dark"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">Your USDT wallet address</label>
                <input
                  type="text"
                  value={wallet}
                  onChange={(e) => setWallet(e.target.value)}
                  placeholder="e.g. TRC-20 address"
                  className="input-dark"
                />
              </div>
              {error && <p className="text-sm text-error-400">{error}</p>}
              <button onClick={submit} disabled={busy} className="btn-primary w-full">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Wallet size={18} />}
                {busy ? 'Sending…' : 'Request withdrawal'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
