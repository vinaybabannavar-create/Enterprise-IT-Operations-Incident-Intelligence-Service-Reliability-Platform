import { useEffect, useState } from 'react';

function formatDuration(absMs) {
  const totalSeconds = Math.floor(absMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

/**
 * Live 1-second countdown hook returning remaining/overdue label and state.
 */
export function useCountdown(deadlineIso, isCompleted = false) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (isCompleted || !deadlineIso) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadlineIso, isCompleted]);

  if (!deadlineIso) {
    return { text: '—', overdue: false };
  }

  const diffMs = new Date(deadlineIso).getTime() - nowMs;
  if (diffMs >= 0) {
    return {
      text: `${formatDuration(diffMs)} left`,
      overdue: false
    };
  }

  return {
    text: `Overdue by ${formatDuration(Math.abs(diffMs))}`,
    overdue: true
  };
}
