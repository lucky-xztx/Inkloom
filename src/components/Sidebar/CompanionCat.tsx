import { CircleDot, Clock3, Fish, Heart, Settings2, Sparkles } from 'lucide-react';
import { useState, type MouseEventHandler, type PointerEvent } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useWorkCountdown } from './useWorkCountdown';
import '../../styles/companionCat.css';

type Action = 'petted' | 'fed' | 'playing';
export type Mood = 'typing' | 'saved' | Action;
type Props = {
  visible: boolean;
  reaction: Mood | null;
  caption: string;
  interact: (action: Action) => void;
  openSettings: MouseEventHandler<HTMLButtonElement>;
  expanded: boolean;
  popoverId: string;
};

export function CompanionCat({ visible, reaction, caption, interact, openSettings, expanded, popoverId }: Props) {
  const clock = useWorkCountdown(visible);
  const coat = useSettingsStore((s) => s.settings.petCoat);
  const motion = useSettingsStore((s) => s.settings.petMotion);
  const [action, setAction] = useState(0);
  function play(mood: Action) {
    setAction((n) => n + 1);
    interact(mood);
  }
  const resting = clock && clock.status !== 'working';
  const response = reaction ? caption : clock?.status === 'done' ? '辛苦啦，一起回家吧。'
    : resting ? '今天不用搬砖啦。' : caption;
  const Effect = reaction === 'fed' ? Fish : reaction === 'playing' ? CircleDot : reaction === 'saved' ? Sparkles : Heart;

  function follow(event: PointerEvent<HTMLButtonElement>) {
    if (!motion || event.pointerType === 'touch') return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    el.style.setProperty('--look-x', `${x * 4}%`);
    el.style.setProperty('--look-y', `${y * 3}%`);
    el.style.setProperty('--tilt', `${x * 18}deg`);
  }

  return <div className="pet-body" data-countdown={!!clock} data-resting={!!resting} data-animate={motion && visible}>
    <button type="button" className="pet-clock" aria-haspopup="dialog" aria-expanded={expanded} aria-controls={expanded ? popoverId : undefined}
      aria-label="下班倒计时与桌宠设置" onClick={openSettings} title="下班倒计时与桌宠设置">
      {clock ? <>
        <span>{clock.label}<Settings2 size={12} /></span>
        {clock.time && <strong role="timer">{clock.time}</strong>}
      </> : <><Clock3 size={13} />下班倒计时</>}
    </button>
    <button type="button" className="pet-button" aria-label="抚摸墨灵小猫" title="抚摸墨灵小猫"
      onPointerMove={follow} onPointerLeave={({ currentTarget }) => {
        for (const name of ['--look-x', '--look-y', '--tilt']) currentTarget.style.removeProperty(name);
      }}
      onClick={() => play('petted')}>
      <span className="kitten" aria-hidden="true" data-coat={coat}>
        <span className="cat-tail" />
        <span className="cat-feet" />
        <span className="cat-chest">
          <span className="cat-load" />
          <span className="cat-body" />
          <span className="cat-paw" />
          <span className="cat-head">
            <span className="cat-eyes" />
            <svg viewBox="0 0 128 128" className="cat-smile"><path d="M32 46q4-7 8 0m18 0q4-7 8 0" /></svg>
          </span>
        </span>
      </span>
      {reaction && reaction !== 'typing' && <Effect key={action} aria-hidden="true" className="cat-effect" size={17} />}
    </button>
    <p aria-live="polite">{response}</p>
    <div className="pet-actions">
      <button type="button" className="icon-button" aria-label="喂墨灵吃鱼" title="喂鱼" onClick={() => play('fed')}><Fish size={16} /></button>
      <button type="button" className="icon-button" aria-label="陪墨灵玩球" title="玩球" onClick={() => play('playing')}><CircleDot size={16} /></button>
    </div>
  </div>;
}
