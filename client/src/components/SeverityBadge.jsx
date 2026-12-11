const SEVERITY_STYLES = {
  SEV1: 'bg-rose-600 text-white shadow-sm',
  SEV2: 'bg-orange-500 text-white shadow-sm',
  SEV3: 'bg-amber-100 text-amber-900 border border-amber-300',
  SEV4: 'bg-sky-100 text-sky-900 border border-sky-300'
};

export function SeverityBadge({ severity }) {
  const style = SEVERITY_STYLES[severity] || 'bg-slate-600 text-white';
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide ${style}`}
    >
      {severity}
    </span>
  );
}
