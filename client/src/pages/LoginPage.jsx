import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  IconActivity,
  IconAlert,
  IconBranch,
  IconClock,
  IconShield
} from '../components/Icons';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@opspilot.local', password: 'ChangeMe123!' },
  { label: 'Engineer', email: 'priya@opspilot.local', password: 'Engineer123!' },
  { label: 'Viewer', email: 'viewer@opspilot.local', password: 'Viewer123!' }
];

export function LoginPage() {
  const { user, login, signup } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await signup({ name, email, password });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acct) => {
    setMode('login');
    setEmail(acct.email);
    setPassword(acct.password);
    setError(null);
  };

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      {/* Left Brand / Capability Panel */}
      <div className="hidden flex-col justify-between bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-500/30">
            <IconShield className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight">OpsPilot</div>
            <div className="text-xs text-indigo-300">IT Incident & Service Reliability</div>
          </div>
        </div>

        <div className="max-w-lg space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            Detect failures early, isolate blast radius, and enforce every SLA.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Built for reliable engineering teams with automated 60-second probing, SSRF protection,
            optimistic concurrency, and an immutable audit timeline.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <IconActivity className="h-5 w-5 text-emerald-400" />
              <div className="mt-2 text-sm font-semibold">3-Fail / 2-Pass Monitor</div>
              <div className="mt-1 text-xs text-slate-400">
                Filters transient blips and opens one deduplicated incident.
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <IconBranch className="h-5 w-5 text-indigo-400" />
              <div className="mt-2 text-sm font-semibold">Blast Radius Graph</div>
              <div className="mt-1 text-xs text-slate-400">
                Maps every direct and indirect downstream impacted service.
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <IconClock className="h-5 w-5 text-amber-400" />
              <div className="mt-2 text-sm font-semibold">Live SLA Escalations</div>
              <div className="mt-1 text-xs text-slate-400">
                Real-time SEV1–SEV4 countdowns and team lead alerts.
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <IconAlert className="h-5 w-5 text-rose-400" />
              <div className="mt-2 text-sm font-semibold">Atomic Audit Log</div>
              <div className="mt-1 text-xs text-slate-400">
                Append-only IncidentEvents written in MongoDB transactions.
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400">
          Secured with httpOnly SameSite cookies, Zod validation, and RBAC.
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <IconShield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">OpsPilot</h1>
              <p className="text-xs text-slate-500">IT Incident & Service Reliability</p>
            </div>
          </div>

          <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-900 lg:mt-0">
            {mode === 'login' ? 'Sign in to OpsPilot' : 'Create Viewer Account'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {mode === 'login'
              ? 'Access live service telemetry and incident workflows.'
              : 'Public sign-up provisions read-only viewer access.'}
          </p>

          <div className="mt-5 flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 transition ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign Up (Viewer)
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@opspilot.local"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                minLength={mode === 'signup' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Viewer Account'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Seeded Quick-Fill (after `npm run seed`)
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.label}
                    type="button"
                    onClick={() => fillDemo(acct)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    {acct.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
