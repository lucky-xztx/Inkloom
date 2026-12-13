import { useId } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { SegmentedControl, ToggleSwitch } from '../ui/Controls';

const coats = [
  { value: 'ginger', label: '橘白' },
  { value: 'silver', label: '银灰' },
  { value: 'cocoa', label: '可可' },
] as const;

export function DeskPetSettings() {
  const { showWorkCountdown, workEndTime, workDays, petCoat, petMotion } = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);
  const title = useId();
  return <section className="settings-group pet-settings" aria-labelledby={title}>
    <div className="settings-group-header"><h4 id={title}>桌宠与下班倒计时</h4><p>在侧栏点击墨灵摸摸头，也可以喂鱼、陪它玩球。</p></div>
    <div className="settings-card">
      <ToggleSwitch title="下班倒计时" checked={showWorkCountdown} onChange={(value) => void update({ showWorkCountdown: value })} />
      <label className="setting-row">
        <span className="control-caption"><span>下班时间</span><small>本地时间</small></span>
        <input aria-label="下班时间" type="time" required value={workEndTime}
          onChange={({ currentTarget }) => { if (currentTarget.value) void update({ workEndTime: currentTarget.value }); }} />
      </label>
      <div className="setting-row pet-days">
        <span className="control-caption"><span>工作日</span><small>至少选择一天</small></span>
        <div role="group" aria-label="工作日">
          {[...'一二三四五六日'].map((label, index) => {
            const day = index + 1;
            const selected = workDays.includes(day);
            return <button type="button" key={day} aria-label={`周${label}`} aria-pressed={selected} disabled={selected && workDays.length === 1}
              onClick={() => void update({ workDays: selected ? workDays.filter((d) => d !== day) : [...workDays, day] })}>{label}</button>;
          })}
        </div>
      </div>
      <SegmentedControl title="猫咪毛色" value={petCoat} items={coats} onChange={(value) => void update({ petCoat: value })} />
      <ToggleSwitch title="桌宠动画" checked={petMotion} onChange={(value) => void update({ petMotion: value })} />
    </div>
  </section>;
}
