import React, { useEffect, useRef, useState } from 'react';
import api, { CV_URL } from '../api';
import { useAuth } from '../AuthContext';

const FPS = 4;

// Only THESE classes trigger voice — real walking obstacles
const OBSTACLE_CLASSES = new Set([
  'person', 'bicycle', 'motorcycle', 'car', 'bus', 'truck',
  'chair', 'bench', 'dining table', 'couch', 'bed', 'toilet',
  'backpack', 'handbag', 'suitcase', 'bottle', 'laptop',
  'tv', 'potted plant', 'stop sign',
]);

const RISK_RANK = { informational: 0, low: 1, medium: 2, high: 3 };

const MSG = {
  en: {
    left: 'on your left', right: 'on your right', ahead: 'ahead',
    far: 'far away', medium: 'at medium distance',
    near: 'nearby', very_close: 'very close',
    person: 'Person', bicycle: 'Bicycle', motorcycle: 'Motorcycle',
    car: 'Car', bus: 'Bus', truck: 'Truck',
    chair: 'Chair', bench: 'Bench', 'dining table': 'Table',
    couch: 'Couch', bed: 'Bed', toilet: 'Toilet',
    backpack: 'Backpack', handbag: 'Handbag', suitcase: 'Suitcase',
    bottle: 'Bottle', laptop: 'Laptop', tv: 'TV',
    'potted plant': 'Potted plant', 'stop sign': 'Stop sign',
  },
  hi: {
    left: 'बाएं', right: 'दाएं', ahead: 'सामने',
    far: 'दूर', medium: 'थोड़ी दूरी पर',
    near: 'पास', very_close: 'बहुत पास',
    person: 'व्यक्ति', bicycle: 'साइकिल', motorcycle: 'मोटरसाइकिल',
    car: 'कार', bus: 'बस', truck: 'ट्रक',
    chair: 'कुर्सी', bench: 'बेंच', 'dining table': 'मेज़',
    couch: 'सोफा', bed: 'बिस्तर', toilet: 'शौचालय',
    backpack: 'बैकपैक', handbag: 'पर्स', suitcase: 'सूटकेस',
    bottle: 'बोतल', laptop: 'लैपटॉप', tv: 'टीवी',
    'potted plant': 'पौधा', 'stop sign': 'स्टॉप साइन',
  },
};

function buildMessage(obj, l) {
  const t = MSG[l] || MSG.en;
  const cls = t[obj.class] || obj.class;
  const dir = t[obj.direction] || obj.direction;
  const dist = t[obj.distanceCategory] || obj.distanceCategory;
  if (l === 'hi') return `${dir} ${cls}, ${dist}।`;
  return `${cls} ${dir}, ${dist}.`;
}

export default function LiveVision() {
  const { user } = useAuth();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const streamRef = useRef(null);
  const loopRef = useRef(null);
  const timerRef = useRef(null);
  const inFlightRef = useRef(false);
  const sessionRef = useRef(null);
  const pendingRef = useRef([]);
  const lastFlushRef = useRef(0);

  // Voice dedupe state
  const trackStateRef = useRef({});        // trackId -> { lastSeen, lastSpokenRisk, lastSpokenAt }
  const classCooldownRef = useRef({});     // "class:direction" -> lastSpokenAt
  const lastSpeechAtRef = useRef(0);       // global cooldown
  const voiceQueueRef = useRef([]);
  const speakingRef = useRef(false);

  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('idle');
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [lang, setLang] = useState('both');
  const [voiceOn, setVoiceOn] = useState(user?.voiceEnabled ?? true);
  const [duration, setDuration] = useState(0);

  // ---- Speech queue (one at a time, chains EN+HI) ----
  const processQueue = () => {
    if (speakingRef.current) return;
    if (voiceQueueRef.current.length === 0) return;
    const item = voiceQueueRef.current.shift();
    speakingRef.current = true;
    const u = new SpeechSynthesisUtterance(item.text);
    u.lang = item.lang === 'hi' ? 'hi-IN' : 'en-US';
    u.rate = user?.voiceSpeed || 1;
    u.onend = () => { speakingRef.current = false; processQueue(); };
    u.onerror = () => { speakingRef.current = false; processQueue(); };
    window.speechSynthesis.speak(u);
  };

  const enqueue = (text, langCode) => {
    voiceQueueRef.current.push({ text, lang: langCode });
    processQueue();
  };

  // ---- Decide whether to speak about this object ----
  const considerObject = (obj) => {
    if (!voiceOn || !window.speechSynthesis) return;
    if (!OBSTACLE_CLASSES.has(obj.class)) return;         // irrelevant class
    if (obj.confidence < 0.5) return;                     // not sure enough
    if (RISK_RANK[obj.riskLevel] < 2) return;             // skip low/info

    const now = Date.now();
    const trackKey = obj.trackId != null ? `t${obj.trackId}` : `${obj.class}:${obj.direction}`;
    const st = trackStateRef.current[trackKey];

    // Update lastSeen always
    if (st) {
      st.lastSeen = now;
    } else {
      trackStateRef.current[trackKey] = {
        lastSeen: now,
        lastSpokenRisk: -1,
        lastSpokenAt: 0,
      };
    }
    const cur = trackStateRef.current[trackKey];
    const currRank = RISK_RANK[obj.riskLevel];

    // Speak ONLY if: never spoken about this track, OR risk escalated
    const shouldSpeak = cur.lastSpokenRisk === -1 || currRank > cur.lastSpokenRisk;
    if (!shouldSpeak) return;

    // Global cooldown — max one message every 3.5s
    if (now - lastSpeechAtRef.current < 3500) return;

    // Class+direction cooldown — same thing not repeated within 15s
    const classKey = `${obj.class}:${obj.direction}`;
    if (now - (classCooldownRef.current[classKey] || 0) < 15000) return;

    // Mark spoken
    cur.lastSpokenRisk = currRank;
    cur.lastSpokenAt = now;
    classCooldownRef.current[classKey] = now;
    lastSpeechAtRef.current = now;

    // Enqueue voice
    const langs = lang === 'both' ? ['en', 'hi'] : [lang];
    for (const l of langs) enqueue(buildMessage(obj, l), l);
  };

  // ---- Clean stale tracks ----
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      for (const [k, v] of Object.entries(trackStateRef.current)) {
        if (now - v.lastSeen > 10000) delete trackStateRef.current[k];
      }
      for (const [k, v] of Object.entries(classCooldownRef.current)) {
        if (now - v > 60000) delete classCooldownRef.current[k];
      }
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const capture = async () => {
    const video = videoRef.current, canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;
    const w = 640;
    const h = Math.round((video.videoHeight / video.videoWidth) * w) || 480;
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(video, 0, 0, w, h);
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.7));
    if (!blob) return;
    const form = new FormData();
    form.append('file', blob, 'frame.jpg');
    const t0 = performance.now();
    try {
      const r = await fetch(`${CV_URL}/detect`, { method: 'POST', body: form });
      if (!r.ok) throw new Error('CV error');
      const data = await r.json();
      drawOverlay(data.objects || [], w, h);
      handle(data.objects || [], Math.round(performance.now() - t0));
      setError('');
    } catch {
      setError('CV service unreachable. Is it running on port 8000?');
    }
  };

  const drawOverlay = (objects, w, h) => {
    const ov = overlayRef.current;
    if (!ov) return;
    ov.width = w; ov.height = h;
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const colors = { high: '#ef4444', medium: '#f59e0b', low: '#3b82f6', informational: '#10b981' };
    for (const o of objects) {
      const c = colors[o.riskLevel] || '#fff';
      ctx.strokeStyle = c; ctx.lineWidth = 2;
      ctx.strokeRect(o.bbox.x, o.bbox.y, o.bbox.w, o.bbox.h);
      const tid = o.trackId != null ? `#${o.trackId} ` : '';
      const label = `${tid}${o.class} · ${o.direction} · ${o.distanceCategory}`;
      ctx.font = 'bold 13px sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = c;
      ctx.fillRect(o.bbox.x, o.bbox.y - 22, tw + 10, 20);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, o.bbox.x + 5, o.bbox.y - 6);
    }
  };

  const handle = (objects, latency) => {
    // Voice decisions
    for (const o of objects) considerObject(o);

    // Store relevant events (medium/high, obstacle classes, confident)
    const relevant = objects.filter(o =>
      OBSTACLE_CLASSES.has(o.class) &&
      o.confidence >= 0.5 &&
      RISK_RANK[o.riskLevel] >= 2);

    for (const o of relevant) {
      const key = `${o.trackId ?? o.class}:${o.direction}`;
      const now = Date.now();
      if (!classCooldownRef.current['s:' + key] || now - classCooldownRef.current['s:' + key] > 3000) {
        classCooldownRef.current['s:' + key] = now;
        pendingRef.current.push({
          objectClass: o.class, confidence: o.confidence,
          direction: o.direction, distanceCategory: o.distanceCategory,
          riskLevel: o.riskLevel,
        });
      }
    }

    if (objects.length) {
      const counts = {};
      for (const o of objects) counts[o.class] = (counts[o.class] || 0) + 1;
      const summary = Object.entries(counts)
        .map(([k, v]) => (v > 1 ? `${k}×${v}` : k))
        .slice(0, 4)
        .join(', ');
      setEvents(prev => [{
        t: new Date().toLocaleTimeString(),
        count: objects.length,
        summary,
        latency,
      }, ...prev].slice(0, 30));
    }
  };

  const flush = async () => {
    if (!sessionRef.current || pendingRef.current.length === 0) return;
    if (Date.now() - lastFlushRef.current < 3000) return;
    const events = pendingRef.current.splice(0, 50);
    lastFlushRef.current = Date.now();
    try { await api.post('/detections', { sessionId: sessionRef.current, events }); } catch {}
  };

  const loop = () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    capture().finally(() => { inFlightRef.current = false; });
    flush();
  };

  const start = async () => {
    setError(''); setStatus('starting...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }, audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      const r = await api.post('/sessions/start');
      sessionRef.current = r.data.session._id;
      setStatus('running');
      setRunning(true);
      loopRef.current = setInterval(loop, Math.round(1000 / FPS));
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
      enqueue(lang === 'hi' ? 'सत्र शुरू हुआ।' : 'Session started.', lang === 'hi' ? 'hi' : 'en');
    } catch (e) {
      setError(e.message || 'Camera access denied');
      setStatus('idle');
    }
  };

  const stop = async () => {
    clearInterval(loopRef.current);
    clearInterval(timerRef.current);
    window.speechSynthesis?.cancel();
    voiceQueueRef.current = [];
    speakingRef.current = false;
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (sessionRef.current) {
      try { await api.post(`/sessions/${sessionRef.current}/end`); } catch {}
      sessionRef.current = null;
    }
    setRunning(false);
    setStatus('stopped');
    setDuration(0);
    pendingRef.current = [];
    trackStateRef.current = {};
    classCooldownRef.current = {};
    lastSpeechAtRef.current = 0;
  };

  useEffect(() => () => { stop(); }, []);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-3">
        <button onClick={running ? stop : start}
          className={`px-5 py-3 rounded-lg font-semibold text-white ${
            running ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
          }`}>
          {running ? 'Stop Session' : 'Start Session'}
        </button>
        <span className="text-sm text-slate-600">Status: {status}</span>
        <span className="text-sm text-slate-600">Duration: {duration}s</span>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={voiceOn} onChange={e => setVoiceOn(e.target.checked)} />
          Voice
        </label>
        <select value={lang} onChange={e => setLang(e.target.value)}
          className="border rounded px-2 py-1 text-sm" aria-label="Language">
          <option value="both">Both (EN + हिं)</option>
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
        <span className="text-xs text-slate-400">
          Voice only for obstacles ≥ medium risk · each object spoken once
        </span>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-black rounded-xl overflow-hidden relative min-h-[300px]">
          <video ref={videoRef} playsInline muted className="w-full h-auto" />
          <canvas ref={overlayRef} className="absolute inset-0 w-full h-full pointer-events-none" />
          <canvas ref={canvasRef} className="hidden" />
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <h3 className="font-semibold mb-2">Live Events</h3>
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">Waiting for detections...</p>
          ) : (
            <ul className="text-sm space-y-1 max-h-96 overflow-auto">
              {events.map((e, i) => (
                <li key={i} className="border-b border-slate-100 py-1.5">
                  <div className="flex justify-between text-slate-500 text-xs">
                    <span>{e.t} · {e.count} obj</span>
                    <span>{e.latency}ms</span>
                  </div>
                  <div className="text-slate-800">{e.summary}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}