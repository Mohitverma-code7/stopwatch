import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

function formatStopwatch(ms) {
  const totalCs = Math.floor(ms / 10);

  const minutes = Math.floor(totalCs / (60 * 100));
  const seconds = Math.floor((totalCs % (60 * 100)) / 100);
  const cs = totalCs % 100;

  return `${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}:${String(cs).padStart(2, "0")}`;
}

function formatMMSS(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));

  const minutes = Math.floor(s / 60);
  const seconds = s % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}`;
}

function parseTimerInput(value) {
  const v = String(value ?? "").trim();

  if (!v) return 0;

  const m = v.match(/^(\d{1,2}):(\d{2})$/);

  if (!m) return null;

  const minutes = Number(m[1]);
  const seconds = Number(m[2]);

  if (seconds < 0 || seconds > 59) return null;
  if (minutes < 0 || minutes > 99) return null;

  return minutes * 60 + seconds;
}

function useRafNow(active) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;

    let rafId = 0;

    const tick = () => {
      setNow(Date.now());
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [active]);

  return now;
}

/* ---------------- STOPWATCH ---------------- */

function StopwatchPanel() {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState([]);

  const startAtRef = useRef(null);
  const baseElapsedRef = useRef(0);

  const now = useRafNow(running);

  useEffect(() => {
    if (!running) return;

    const startAt = startAtRef.current;

    if (startAt == null) return;

    const next = baseElapsedRef.current + (now - startAt);

    setElapsedMs(next);
  }, [now, running]);

  const onStart = () => {
    if (running) return;

    baseElapsedRef.current = elapsedMs;
    startAtRef.current = Date.now();

    setRunning(true);
  };

  const onPause = () => {
    if (!running) return;

    setRunning(false);

    startAtRef.current = null;
    baseElapsedRef.current = elapsedMs;
  };

  const onReset = () => {
    setRunning(false);

    startAtRef.current = null;
    baseElapsedRef.current = 0;

    setElapsedMs(0);
    setLaps([]);
  };

  const addLap = () => {
    if (elapsedMs <= 0) return;

    setLaps((prev) => [formatStopwatch(elapsedMs), ...prev]);
  };

  return (
    <section className="card">
      <div className="cardHeader">
        <h2>Stopwatch</h2>

        <span className="badge">
          {running ? "Running" : elapsedMs === 0 ? "Ready" : "Paused"}
        </span>
      </div>

      <div className="display">{formatStopwatch(elapsedMs)}</div>

      <div className="controls">
        {!running ? (
          <button className="btn primary" onClick={onStart}>
            Start
          </button>
        ) : (
          <button className="btn primary" onClick={onPause}>
            Pause
          </button>
        )}

        <button className="btn" onClick={onReset}>
          Reset
        </button>

        <button className="btn" onClick={addLap}>
          Lap
        </button>
      </div>

      {laps.length > 0 && (
        <div className="laps">
          {laps.map((lap, index) => (
            <div className="lapItem" key={index}>
              <span>Lap {laps.length - index}</span>
              <strong>{lap}</strong>
            </div>
          ))}
        </div>
      )}

      <p className="hint">
        High precision stopwatch using requestAnimationFrame.
      </p>
    </section>
  );
}

/* ---------------- TIMER ---------------- */

function TimerPanel() {
  const [input, setInput] = useState("05:00");

  const [secondsTotal, setSecondsTotal] = useState(
    () => parseTimerInput("05:00") ?? 0
  );

  const [remainingMs, setRemainingMs] = useState(
    () => (parseTimerInput("05:00") ?? 0) * 1000
  );

  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);

  const startAtRef = useRef(null);
  const baseRemainingRef = useRef(0);

  const now = useRafNow(running);

  useEffect(() => {
    if (!running) return;

    const startAt = startAtRef.current;

    if (startAt == null) return;

    const elapsed = now - startAt;

    const nextRemaining = baseRemainingRef.current - elapsed;

    if (nextRemaining <= 0) {
      setRemainingMs(0);

      setRunning(false);

      setCompleted(true);

      startAtRef.current = null;

      return;
    }

    setRemainingMs(nextRemaining);
  }, [now, running]);

  const remainingSeconds = Math.ceil(remainingMs / 1000);

  const applyInput = () => {
    const parsed = parseTimerInput(input);

    if (parsed == null) {
      setError("Enter valid time like 05:30");
      return false;
    }

    setError("");

    setSecondsTotal(parsed);

    setRemainingMs(parsed * 1000);

    baseRemainingRef.current = parsed * 1000;

    return true;
  };

  const onStart = () => {
    if (running) return;

    const ok = applyInput();

    if (!ok) return;

    if (remainingMs <= 0) return;

    baseRemainingRef.current = remainingMs;

    startAtRef.current = Date.now();

    setRunning(true);
    setCompleted(false);
  };

  const onPause = () => {
    if (!running) return;

    setRunning(false);

    startAtRef.current = null;

    baseRemainingRef.current = remainingMs;
  };

  const onReset = () => {
    setRunning(false);

    startAtRef.current = null;

    const parsed = parseTimerInput(input) ?? 0;

    setRemainingMs(parsed * 1000);

    baseRemainingRef.current = parsed * 1000;

    setCompleted(false);
  };

  const onClear = () => {
    setRunning(false);

    setInput("00:00");

    setRemainingMs(0);

    setSecondsTotal(0);

    baseRemainingRef.current = 0;

    setCompleted(false);
  };

  const progress =
    secondsTotal > 0
      ? ((secondsTotal * 1000 - remainingMs) /
          (secondsTotal * 1000)) *
        100
      : 0;

  return (
    <section className="card">
      <div className="cardHeader">
        <h2>Timer</h2>

        <span className="badge">
          {completed
            ? "Done"
            : running
            ? "Running"
            : remainingMs === 0
            ? "Ready"
            : "Paused"}
        </span>
      </div>

      <div className="timerRow">
        <div className="field">
          <span className="label">Time (mm:ss)</span>

          <input
            className="input"
            value={input}
            placeholder="05:00"
            onChange={(e) => {
              setInput(e.target.value);
              setError("");
            }}
          />
        </div>

        <button
          className="btn"
          onClick={onClear}
          disabled={running}
        >
          Clear
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="progress">
        <div
          className="progressFill"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>

      <div className="display timerDisplay">
        {formatMMSS(remainingSeconds)}
      </div>

      <div className="controls">
        {!running ? (
          <button className="btn primary" onClick={onStart}>
            Start
          </button>
        ) : (
          <button className="btn primary" onClick={onPause}>
            Pause
          </button>
        )}

        <button className="btn" onClick={onReset}>
          Reset
        </button>
      </div>

      {completed && (
        <div className="completeBox">
          ⏰ Timer Completed
        </div>
      )}

      <p className="hint">
        Smooth animated timer with progress tracking.
      </p>
    </section>
  );
}

/* ---------------- APP ---------------- */

export default function App() {
  const [activeTab, setActiveTab] = useState("both");

  const Tabs = useMemo(() => {
    const tabClass = (v) =>
      activeTab === v ? "tab active" : "tab";

    return (
      <nav className="tabs">
        <button
          className={tabClass("both")}
          onClick={() => setActiveTab("both")}
        >
          Both
        </button>

        <button
          className={tabClass("stopwatch")}
          onClick={() => setActiveTab("stopwatch")}
        >
          Stopwatch
        </button>

        <button
          className={tabClass("timer")}
          onClick={() => setActiveTab("timer")}
        >
          Timer
        </button>
      </nav>
    );
  }, [activeTab]);

  return (
    <div className="appShell">
      <header className="hero">
        <div>
          <h1 className="title">
            Stopwatch & Timer
          </h1>

          <p className="subtitle">
            Beautiful modern UI with smooth controls
            and premium interactions.
          </p>
        </div>

        {Tabs}
      </header>

      <main className="grid">
        {(activeTab === "both" ||
          activeTab === "stopwatch") && (
          <StopwatchPanel />
        )}

        {(activeTab === "both" ||
          activeTab === "timer") && (
          <TimerPanel />
        )}
      </main>

      <footer className="footer">
        Built with React + Vite ⚡
      </footer>
    </div>
  );
}