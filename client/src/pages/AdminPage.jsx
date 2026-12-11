import { usersApi } from '../api/users.api';
import { teamsApi } from '../api/teams.api';
import { useAuth } from '../hooks/useAuth';
import { usePollingQuery } from '../hooks/usePollingQuery';
import { LoadingState, ErrorState } from '../components/StateFeedback';
import { UsersTable } from '../features/admin/UsersTable';
import { TeamsManager } from '../features/admin/TeamsManager';
import { DemoSwitchCard } from '../features/admin/DemoSwitchCard';

export function AdminPage() {
  const { user } = useAuth();
  const usersQuery = usePollingQuery(['users'], usersApi.list);
  const teamsQuery = usePollingQuery(['teams'], teamsApi.list);

  if (usersQuery.isLoading || teamsQuery.isLoading) {
    return <LoadingState label="Loading admin console..." />;
  }

  if (usersQuery.error || teamsQuery.error) {
    return (
      <ErrorState
        error={usersQuery.error || teamsQuery.error}
        onRetry={() => {
          usersQuery.refetch();
          teamsQuery.refetch();
        }}
      />
    );
  }

  const users = usersQuery.data?.users || [];
  const teams = teamsQuery.data?.teams || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
        <p className="text-sm text-slate-500">
          Manage users, roles, escalation teams, and the live demo target.
        </p>
      </div>

      <DemoSwitchCard />
      <TeamsManager teams={teams} users={users} />
      <UsersTable users={users} teams={teams} currentUserId={user?.id} />
    </div>
  );
}
