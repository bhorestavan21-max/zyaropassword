import { AlertTriangle } from 'lucide-react';
import { isSupabaseEnvMissing } from '../lib/supabase';

export function SupabaseEnvBanner() {
  if (!isSupabaseEnvMissing) return null;

  return (
    <div
      role="alert"
      className="w-full bg-[#DC2626] text-white px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 text-center"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>Supabase env missing</span>
    </div>
  );
}
