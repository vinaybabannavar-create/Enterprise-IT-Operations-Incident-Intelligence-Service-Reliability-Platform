import { useMutation, useQueryClient } from '@tanstack/react-query';
import { demoApi } from '../../api/demo.api';
import { usePollingQuery } from '../../hooks/usePollingQuery';

export function DemoSwitchCard() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = usePollingQuery(['demo', 'status'], demoApi.getStatus);

  const toggleMutation = useMutation({
    mutationFn: (shouldBreak) => (shouldBreak ? demoApi.breakTarget() : demoApi.restoreTarget()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demo', 'status'] });
    }
  });

  const monitorMutation = useMutation({
    mutationFn: demoApi.runMonitor,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
    }
  });

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white">Live Demo Target Simulator</h2>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-indigo-300">
              /api/demo/target
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Simulate an outage (503) or recovery (200) and trigger instant monitor sweeps.
          </p>
        </div>

        {!isLoading && !error && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              data?.broken
                ? 'bg-rose-500/20 text-rose-300 ring-1 ring-inset ring-rose-500/40'
                : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-inset ring-emerald-500/40'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                data?.broken ? 'animate-pulse bg-rose-400' : 'bg-emerald-400'
              }`}
            />
            {data?.broken ? 'BROKEN (503)' : 'HEALTHY (200)'}
          </span>
        )}
      </div>

      {error && (
        <p className="mt-2 text-xs text-rose-400">Error loading demo state: {error.message}</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={toggleMutation.isPending || data?.broken}
          onClick={() => toggleMutation.mutate(true)}
          className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-40"
        >
          Break Target (503)
        </button>
        <button
          type="button"
          disabled={toggleMutation.isPending || !data?.broken}
          onClick={() => toggleMutation.mutate(false)}
          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40"
        >
          Restore Target (200)
        </button>
        <button
          type="button"
          disabled={monitorMutation.isPending}
          onClick={() => monitorMutation.mutate()}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
        >
          {monitorMutation.isPending ? 'Sweeping...' : 'Run Monitor Sweep Now'}
        </button>
      </div>

      {monitorMutation.data && (
        <p className="mt-2.5 text-xs text-slate-400">
          Manual sweep complete: checked {monitorMutation.data.checked ?? 0} enabled service(s).
        </p>
      )}
    </div>
  );
}
