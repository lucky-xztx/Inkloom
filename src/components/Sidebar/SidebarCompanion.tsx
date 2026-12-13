import { CornerDownLeft, Pause, Play, RefreshCw, RotateCcw, Settings2, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { formatQuoteMarkdown, getDailyQuoteIndex, writingQuotes } from '../../data/quotes';
import { useEditorStore } from '../../stores/useEditorStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { PomodoroSettings } from '../Settings/PomodoroSettings';
import { DeskPetSettings } from '../Settings/DeskPetSettings';
import { CompanionCat, type Mood } from './CompanionCat';
import { useRetained, useSurfaceMotion } from '../ui/useSurfaceMotion';
import { pomodoroPhases, usePomodoro } from './usePomodoro';
import '../../styles/pomodoro.css';

const focusPresets = [15, 25, 45, 60] as const;
const replies = ['摸到一只墨灵。', '喵。继续写，我在。', '今天也值得好好落笔。', '小憩一下，墨水不会跑。', '下一句，慢慢来。'];

function DeskPet({ visible, pomodoro }: { visible: boolean; pomodoro: ReturnType<typeof usePomodoro> }) {
  const { phase, status, seconds, completions, count, toggle, reset, selectPhase, applyPreset } = pomodoro;
  const [reaction, setReaction] = useState<Mood | null>(null);
  const [reply, setReply] = useState(0);
  const [panel, setPanel] = useState<'timer' | 'pet' | null>(null);
  const optionsOpen = panel !== null;
  const [present, release] = useRetained(visible ? panel : null);
  const panelTitle = present === 'pet' ? '下班倒计时与桌宠设置' : '番茄钟快捷设置';
  const popoverId = useId();
  const gear = useRef<HTMLButtonElement>(null);
  const playPause = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  useSurfaceMotion(popover, gear, optionsOpen && visible, release);
  const close = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const running = status === 'running';
  const focusMinutes = useSettingsStore((state) => state.settings.pomodoroFocusMinutes);
  const phaseName = pomodoroPhases.find(({ id }) => id === phase)!.label;
  const nextReply = useRef(0);
  const previousCompletion = useRef(completions);
  const reactionRef = useRef<Mood | null>(null);
  const react = useCallback((mood: Mood, duration: number) => {
    reactionRef.current = mood;
    setReaction(mood);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { reactionRef.current = null; setReaction(null); }, duration);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (previousCompletion.current !== completions && visible) react('saved', 2800);
    previousCompletion.current = completions;
  }, [completions, react, visible]);
  useEffect(() => { if (!visible) setPanel(null); }, [visible]);
  useEffect(() => {
    if (!optionsOpen || !visible) return;
    close.current?.focus();
    const onOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !popover.current?.contains(target) && !gear.current?.contains(target)) setPanel(null);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setPanel(null);
      gear.current?.focus();
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('focusin', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('focusin', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [optionsOpen, visible]);
  useEffect(() => {
    if (!visible) return;
    let lastTyping = -Infinity;
    return useEditorStore.subscribe((state, previous) => {
      if (state.documentId !== previous.documentId) return;
      if ((state.feedback !== previous.feedback && /^已(?:另存|导出)/.test(state.feedback ?? '')) ||
        (previous.dirty && !state.dirty && previous.busy && state.content === state.savedContent)) {
        react('saved', 2800);
        return;
      }
      const now = performance.now();
      const edited = state.dirty && (!previous.dirty || state.content !== previous.content || state.richMetrics !== previous.richMetrics);
      if (!edited || now - lastTyping < 350 || (reactionRef.current !== null && reactionRef.current !== 'typing')) return;
      lastTyping = now;
      react('typing', 2200);
    });
  }, [react, visible]);
  const label = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const toggleLabel = `${running ? '暂停' : '开始'}${phaseName}计时`;
  const caption = reaction === 'fed' ? '好香！再来一条？' : reaction === 'playing' ? '接住啦！再扔一次。'
    : reaction === 'petted' ? replies[reply] : reaction === 'saved' ? '干得好，伸个懒腰。' : running
    ? phase === 'focus' ? '陪你专注这一小段。' : '一起伸个懒腰。'
    : reaction === 'typing' ? '墨灵在听键盘声。' : '坐在纸边，陪你写。';
  return <div className="desk-pet" data-mood={reaction ?? (running ? 'focusing' : 'idle')}>
    <div className="companion-heading">
      <strong>墨灵</strong>
      <div className="focus-timer">
        <button type="button" ref={playPause} className="timer-toggle" aria-label={toggleLabel} aria-describedby={`${popoverId}-time`} aria-pressed={running} title={toggleLabel} onClick={toggle}>
          {running ? <Pause size={11} aria-hidden="true" /> : <Play size={11} aria-hidden="true" />}<span id={`${popoverId}-time`}>{label}</span>
        </button>
        {status !== 'idle' && <button type="button" className="icon-button" aria-label={`重置${phaseName}计时`} title={`重置${phaseName}计时`}
          onClick={() => { reset(); playPause.current?.focus(); }}><RotateCcw size={12} /></button>}
        <button type="button" className="icon-button" aria-label="番茄钟快捷设置" title="番茄钟快捷设置" aria-haspopup="dialog" aria-expanded={panel === 'timer'} aria-controls={panel === 'timer' ? popoverId : undefined}
          onClick={(event) => { gear.current = event.currentTarget; setPanel(panel === 'timer' ? null : 'timer'); }}><Settings2 size={14} /></button>
      </div>
    </div>
    <div className="pomodoro-summary"><span className="pomodoro-phase" data-phase={phase}>{phaseName}{status === 'paused' ? ' · 已暂停' : ''}</span><span>今日专注 {count} 次</span></div>
    <CompanionCat visible={visible} reaction={reaction} caption={caption} popoverId={popoverId} expanded={panel === 'pet'}
      openSettings={(event) => { gear.current = event.currentTarget; setPanel(panel === 'pet' ? null : 'pet'); }}
      interact={(action) => {
        if (action === 'petted') setReply(nextReply.current++ % replies.length);
        react(action, 2600);
      }} />
    {present && <div inert={!optionsOpen || !visible} ref={popover} id={popoverId} role="dialog" aria-label={panelTitle} className="pomodoro-popover">
      <div className="companion-heading"><strong>{present === 'pet' ? '桌宠设置' : '番茄钟'}</strong>
        <button ref={close} type="button" className="icon-button" aria-label={`关闭${panelTitle}`} title="关闭" onClick={() => { setPanel(null); gear.current?.focus(); }}><X size={14} /></button>
      </div>
      {present === 'pet' ? <div className="pomodoro-more"><DeskPetSettings /></div> : <>
      <div role="group" aria-label="计时阶段" className="pomodoro-choices">
        {pomodoroPhases.map(({ id, label }) => <button type="button" key={id} aria-pressed={id === phase} disabled={status !== 'idle'} onClick={() => selectPhase(id)}>{label}</button>)}
      </div>
      <span>快捷专注时长（分钟）</span>
      <div role="group" aria-label="快捷专注时长（分钟）" className="pomodoro-choices">
        {focusPresets.map((value) => <button type="button" key={value} aria-pressed={phase === 'focus' && focusMinutes === value} disabled={status !== 'idle'} onClick={() => applyPreset(value)}>{value}</button>)}
      </div>
      {status !== 'idle' && <p>重置后可切换阶段或更改本轮时长。</p>}
      <details className="pomodoro-more"><summary>自定义时长与提醒</summary><PomodoroSettings /></details>
      </>}
    </div>}
  </div>;
}

function DailyQuote() {
  const [index, setIndex] = useState(getDailyQuoteIndex);
  const editingLocked = useEditorStore((state) => state.editingLocked);
  const quote = writingQuotes[index];
  return <section className="daily-quote" aria-label="每日一句">
    <div className="companion-heading"><strong>每日一句</strong><div className="quote-actions">
      <button type="button" className="icon-button" aria-label="换一句" title="换一句" onClick={() => setIndex((value) => (value + 1) % writingQuotes.length)}><RefreshCw size={13} /></button>
      <button type="button" className="icon-button" aria-label="插入引用" title="插入引用" disabled={editingLocked} onClick={() => {
        const editor = useEditorStore.getState();
        if (editor.insertMarkdown(formatQuoteMarkdown(quote))) editor.showFeedback('已插入引用。');
      }}><CornerDownLeft size={14} /></button>
    </div></div>
    <blockquote><p>{quote.text}</p><cite>{quote.author}</cite></blockquote>
  </section>;
}

export function SidebarCompanion({ visible = true }: { visible?: boolean }) {
  const showPet = useSettingsStore((state) => state.settings.showDeskPet);
  const showQuote = useSettingsStore((state) => state.settings.showDailyQuote);
  const pomodoro = usePomodoro(visible && showPet);
  if (!showPet && !showQuote) return null;
  return <div className="sidebar-companion" aria-label="写作陪伴">
    {showPet && <DeskPet visible={visible} pomodoro={pomodoro} />}
    {showQuote && <DailyQuote />}
  </div>;
}
