import { useEffect, useState } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';

export function workCountdown(now: Date, endTime: string, days: number[]) {
  if (!days.includes(now.getDay() || 7)) return { status: 'rest', label: '今天休息', time: null };
  const [hour, minute] = endTime.split(':').map(Number);
  const end = new Date(now);
  end.setHours(hour, minute, 0, 0);
  const seconds = Math.ceil((end.getTime() - now.getTime()) / 1000);
  if (seconds <= 0) return { status: 'done', label: '下班啦', time: '00:00:00' };
  const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0')).join(':');
  return { status: 'working', label: '下班还有', time };
}

export function useWorkCountdown(visible: boolean) {
  const enabled = useSettingsStore((s) => s.settings.showWorkCountdown);
  const end = useSettingsStore((s) => s.settings.workEndTime);
  const days = useSettingsStore((s) => s.settings.workDays);
  const [now, setNow] = useState(() => new Date());
  const countdown = enabled ? workCountdown(now, end, days) : null;
  const working = countdown?.status === 'working';
  useEffect(() => {
    if (!visible || !enabled) return;
    let timer: number;
    function sync() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const current = new Date();
      setNow(current);
      // Align with wall time. After hours, check at minute boundaries for midnight or clock changes.
      const period = working ? 1000 : 60000;
      timer = window.setTimeout(sync, period - current.getTime() % period);
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
    };
  }, [visible, enabled, working]);
  return countdown;
}
