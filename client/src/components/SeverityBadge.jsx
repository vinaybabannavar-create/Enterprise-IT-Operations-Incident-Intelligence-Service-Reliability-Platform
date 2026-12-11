const SEVERITY_STYLES = {
  SEV1: 'bg-rose-600 text-white',
  SEV2: 'bg-orange-500 text-white',
  SEV3: 'bg-amber-400 text-slate-900',
  SEV4: 'bg-sky-600 text-white'
};

export function SeverityBadge({ severity }) {
  const style = SEVERITY_STYLES[severity] || 'bg-slate-600 text-white';
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-bold ${style}`}>
      {severity}
    </span>
  );
}
