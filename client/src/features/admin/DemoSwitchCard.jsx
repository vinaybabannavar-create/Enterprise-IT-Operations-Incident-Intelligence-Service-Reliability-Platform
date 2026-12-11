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
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Demo Target Switch (`/api/demo/target`)
          </h2>
          <p className="text-xs text-slate-500">
            Break or restore the built-in demo service to demonstrate automated failure detection
            and recovery.
          </p>
        </div>

        {!isLoading && !error && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              data?.broken
                ? 'bg-rose-100 text-rose-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {data?.broken ? 'BROKEN (503)' : 'HEALTHY (200)'}
          </span>
        )}
      </div>

      {error && (
        <p className="mt-2 text-xs text-rose-700">Error loading demo state: {error.message}</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={toggleMutation.isPending || data?.broken}
          onClick={() => toggleMutation.mutate(true)}
          className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40"
        >
          Break Demo Target (503)
        </button>
        <button
          type="button"
          disabled={toggleMutation.isPending || !data?.broken}
          onClick={() => toggleMutation.mutate(false)}
          className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
        >
          Restore Demo Target (200)
        </button>
        <button
          type="button"
          disabled={monitorMutation.isPending}
          onClick={() => monitorMutation.mutate()}
          className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          {monitorMutation.isPending ? 'Checking...' : 'Run Monitor Sweep Now'}
        </button>
      </div>

      {monitorMutation.data && (
        <p className="mt-2 text-xs text-slate-500">
          Last manual sweep: checked {monitorMutation.data.checked ?? 0} enabled service(s).
        </p>
      )}
    </div>
  );
}
