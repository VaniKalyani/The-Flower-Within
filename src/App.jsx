import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  QUESTIONS_PER_RUN, pickQuestions, rankFlowers, computeResult, pickTieBreaker, TIE_MARGIN, FLOWERS,
} from "./quiz.js";

// Base path GitHub Pages serves this project from (e.g. "/The-Flower-Within/").
const BASE = import.meta.env.BASE_URL;

/* ============================================================
   THE FLOWER WITHIN — a pressed-flower scrapbook personality game
   Question content + scoring live in ./quiz.js
   ============================================================ */

/* ---------------------------------------------------------
   MUSIC — one looping instrumental, muted state remembered.
   Browsers block autoplay, so playback starts from the first tap
   ("Let's find out"), never on page load.
--------------------------------------------------------- */

/* ---------------------------------------------------------
   ARTWORK from public/icons/  — rename here if your files differ.
   Any missing file silently falls back to the built-in drawing.
--------------------------------------------------------- */
/* eslint-disable no-undef */
const ICON_FILES = typeof __ICON_FILES__ !== "undefined" ? __ICON_FILES__ : [];
const MUSIC_FILES = typeof __MUSIC_FILES__ !== "undefined" ? __MUSIC_FILES__ : [];
const MUSIC_FILE = MUSIC_FILES.find((n) => /\.(mp3|m4a|ogg|wav|aac)$/i.test(n)) || "boba-date.mp3";
const MUSIC_SRC = `${BASE}music/${encodeURIComponent(MUSIC_FILE)}`; // any audio file you drop in public/music/
const IMG_RE = /\.(png|jpe?g|webp|svg|gif)$/i;

// pick the first file in public/icons whose name matches `want` and not `not`
function findIcon(want, not) {
  const f = ICON_FILES.find((n) => IMG_RE.test(n) && want.test(n.toLowerCase()) && !(not && not.test(n.toLowerCase())));
  return f ? `${BASE}icons/${encodeURIComponent(f)}` : `${BASE}icons/__missing__.png`;
}
const MUTED_RE = /mute|muted|off|silent|slash/;
const ART = {
  home: findIcon(/home/),
  retry: findIcon(/retry|restart|reset|replay|again|refresh/),
  music: findIcon(/music|sound|audio|note|speaker/, MUTED_RE),
  musicMuted: findIcon(new RegExp("(music|sound|audio|note|speaker).*(" + MUTED_RE.source + ")|(" + MUTED_RE.source + ").*(music|sound|audio|note|speaker)|^(" + MUTED_RE.source + ")")),
  share: findIcon(/share/),
  save: findIcon(/save|download/),
  questionBanner: findIcon(/question|qbg|q[-_ ]?bg|prompt|brown|kraft/, /option|lavender/),
  optionBanner: findIcon(/option|lavender|answer|choice|purple/, /click|hover|active|select/),
  optionBannerActive: findIcon(/(click|hover|active|select).*option|option.*(click|hover|active|select)/),
  continueBtn: findIcon(/continue|next/),
  aboutFlowers: findIcon(/aboutthisgame|about.*flower/),
};

// true once the image has loaded; false if it is missing
function useImageOk(src) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let live = true;
    const im = new Image();
    im.onload = () => live && setOk(true);
    im.onerror = () => live && setOk(false);
    im.src = src;
    return () => { live = false; };
  }, [src]);
  return ok;
}

// image sticker with a fallback child if the file isn't there
function Art({ src, alt = "", className, fallback }) {
  const ok = useImageOk(src);
  return ok ? <img className={className} src={src} alt={alt} draggable={false} /> : fallback || null;
}
const MUSIC_VOLUME = 0.25;
const MUSIC_KEY = "flower-music-muted";

function readMuted() {
  try { return localStorage.getItem(MUSIC_KEY) === "1"; } catch { return false; }
}

function useMusic() {
  const audioRef = useRef(null);
  const [muted, setMuted] = useState(readMuted);
  const [available, setAvailable] = useState(true);
  const wasPlaying = useRef(false);

  useEffect(() => {
    const a = new Audio(MUSIC_SRC);
    a.loop = true;
    a.volume = MUSIC_VOLUME;
    a.preload = "auto";
    a.addEventListener("error", () => setAvailable(false)); // file missing -> hide the button
    audioRef.current = a;
    const onVis = () => {
      if (document.hidden) { wasPlaying.current = !a.paused; a.pause(); }
      else if (wasPlaying.current && !readMuted()) a.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); a.pause(); };
  }, []);

  // call from a click handler (a user gesture) to be allowed to start audio
  const start = useCallback(() => {
    const a = audioRef.current;
    if (a && !readMuted()) a.play().catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    const a = audioRef.current;
    setMuted((m) => {
      const next = !m;
      try { localStorage.setItem(MUSIC_KEY, next ? "1" : "0"); } catch {}
      if (a) { if (next) a.pause(); else a.play().catch(() => {}); }
      return next;
    });
  }, []);

  return { muted, available, start, toggle };
}

/* ---------------------------------------------------------
   ICONS (inline SVG so they're crisp and recolourable)
--------------------------------------------------------- */
const HomeIcon = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8" /><path d="M5 10v10h5v-6h4v6h5V10" /></svg>);
const RestartIcon = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2" /><path d="M4 4v5h5" /></svg>);
const NoteIcon = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></svg>);
const ShareIcon = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="2.6" /><circle cx="18" cy="5.5" r="2.6" /><circle cx="18" cy="18.5" r="2.6" /><path d="m8.3 10.8 7.4-4M8.3 13.2l7.4 4" /></svg>);

// A sticker button: uses the PNG if present, else the drawn icon on a pink blob.
function StickerBtn({ art, artAlt, onClick, label, tip, icon, muted, pressed }) {
  const ok = useImageOk(art);
  return (
    <button
      className={ok ? "sticker-btn" : `icon-btn ${muted ? "icon-btn-muted" : ""}`}
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={tip}
    >
      {ok ? <img src={art} alt="" draggable={false} /> : icon}
    </button>
  );
}

function MusicButton({ music }) {
  if (!music.available) return null;
  return (
    <StickerBtn
      art={music.muted ? ART.musicMuted : ART.music}
      onClick={music.toggle}
      label={music.muted ? "Play music" : "Mute music"}
      tip={music.muted ? "Play music" : "Mute music"}
      pressed={!music.muted}
      muted={music.muted}
      icon={<NoteIcon />}
    />
  );
}

function UtilityBar({ music, onHome, onRestart }) {
  return (
    <div className="util-bar">
      <div className="util-left">
        <StickerBtn art={ART.home} onClick={onHome} label="Home" tip="Home" icon={<HomeIcon />} />
        <StickerBtn art={ART.retry} onClick={onRestart} label="Start over" tip="Start over" icon={<RestartIcon />} />
      </div>
      <MusicButton music={music} />
    </div>
  );
}

/* ---------------------------------------------------------
   SHARE — phones get the system share sheet (WhatsApp, Instagram,
   Messages…); desktop gets our own pop-up with share links.
--------------------------------------------------------- */
function downloadImage(url, filename) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

const FLOWER_EMOJI = { Sunflower: "🌻", Rose: "🌹", Orchid: "🌸", Hydrangea: "💐", Chrysanthemum: "🌼" };
const GAME_URL = () => new URL(BASE, window.location.origin).href;

function shareMessage(flower) {
  const article = /^[aeiou]/i.test(flower.name) ? "an" : "a";
  const emoji = FLOWER_EMOJI[flower.name] || "🌷";
  return `Hey! I'm ${article} ${flower.name} ${emoji} Which flower are you? Find out with The Flower Within, a fun little quiz that reveals the flower hiding in your personality.`;
}

const isTouchDevice = () => window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

// opens the system share sheet; returns true if it was shown (or the user cancelled it)
async function nativeShare(flower, mobile) {
  if (!navigator.share) return false;
  const text = shareMessage(flower);
  const url = GAME_URL();
  try {
    const imgUrl = mobile ? flower.mobileSaveImage : flower.saveImage;
    const blob = await (await fetch(imgUrl)).blob();
    const file = new File([blob], `${flower.name}-The-Flower-Within.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "The Flower Within", text: `${text} ${url}` });
      return true;
    }
    await navigator.share({ title: "The Flower Within", text, url });
    return true;
  } catch (e) {
    return !!(e && e.name === "AbortError"); // user closed the sheet
  }
}

const SHARE_TARGETS = [
  { id: "whatsapp", label: "WhatsApp", href: (t, u) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}` },
  { id: "telegram", label: "Telegram", href: (t, u) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { id: "x", label: "X", href: (t, u) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
  { id: "facebook", label: "Facebook", href: (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}&quote=${encodeURIComponent(t)}` },
  { id: "email", label: "Email", href: (t, u) => `mailto:?subject=${encodeURIComponent("Which flower are you?")}&body=${encodeURIComponent(`${t}

${u}`)}` },
];

function ShareModal({ flower, mobile, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = shareMessage(flower);
  const url = GAME_URL();
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };
  return (
    <Modal onClose={onClose}>
      <h2 className="learn-more-title">Share your flower</h2>
      <p className="share-preview">{text} <span className="share-url">{url}</span></p>
      <div className="share-grid">
        {SHARE_TARGETS.map((t) => (
          <a key={t.id} className={`share-target share-${t.id}`} href={t.href(text, url)} target="_blank" rel="noopener noreferrer">{t.label}</a>
        ))}
        <button className="share-target" onClick={copy}>{copied ? "Copied!" : "Copy message"}</button>
        {navigator.share && <button className="share-target" onClick={() => nativeShare(flower, mobile)}>More…</button>}
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------
   SCREENS
--------------------------------------------------------- */
function EntryProgress({ total, current }) {
  return (
    <div className="progress-row" role="status" aria-label={`Question ${current + 1} of ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={`progress-dot ${i <= current ? "progress-dot-filled" : ""}`} />
      ))}
    </div>
  );
}

function CoverScreen({ onBegin, onLearnMore }) {
  const [pressed, setPressed] = useState(false);
  const press = () => {
    if (pressed) return;
    setPressed(true);
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => { setPressed(false); onLearnMore(); }, reduce ? 0 : 420);
  };
  const begin = (cls) => (
    <button className={`hotspot ${cls} ${pressed ? "is-pressed" : ""}`} onClick={press} aria-label="Let's find out">
      <span className="btn-face" aria-hidden="true"><span className="press-fx" /></span>
    </button>
  );
  return (
    <>
      <div className="image-page desktop-only">
        <img className="full-bleed-img" src={`${BASE}Home%20page.png`} alt="The Flower Within — every flower has a personality, which one is yours?" />
        {begin("hotspot-begin")}
        <button className="hotspot hotspot-about" onClick={onLearnMore} aria-label="About game" />
      </div>
      <div className="image-page-mobile mobile-only">
        <img className="full-bleed-img" src={`${BASE}Homepage_Mobile.png`} alt="The Flower Within — every flower has a personality, which one is yours?" />
        {begin("hotspot-begin-m")}
        <button className="hotspot hotspot-about-m" onClick={onLearnMore} aria-label="About game" />
      </div>
    </>
  );
}

function Modal({ onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="learn-more-backdrop" onClick={onClose}>
      <div className={`learn-more-card ${wide ? "learn-more-wide" : ""}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="learn-more-close" onClick={onClose} aria-label="Close">×</button>
        {children}
      </div>
    </div>
  );
}

function InstructionsModal({ onClose, onContinue }) {
  const contOk = useImageOk(ART.continueBtn);
  const flowersOk = useImageOk(ART.aboutFlowers);
  const flowers = Array.isArray(FLOWERS) ? FLOWERS : Object.values(FLOWERS);
  return (
    <Modal onClose={onClose} wide>
      <h2 className="learn-more-title">About this game</h2>
      <p>A little journey of self-discovery, wrapped in a pressed-flower scrapbook.</p>
      <p>Answer {QUESTIONS_PER_RUN} short questions about your thoughts, preferences and everyday moments.</p>
      <p>At the end, discover the flower that reflects your personality. Remember, there's no right or wrong answer, just a little fun and reflection.</p>
      <ul className="howto-list">
        <li>Take your time with each question.</li>
        <li>Choose what feels most like you.</li>
        <li>Trust your instincts.</li>
        <li>Discover the flower within you!</li>
      </ul>
      {flowersOk ? (
        <img className="about-flowers" src={ART.aboutFlowers} alt="Sunflower, rose, chrysanthemum, orchid and hydrangea" draggable={false} />
      ) : (
        <div className="archetype-row" aria-label="The five flowers">
          {flowers.map((f) => (
            <figure key={f.name} className="archetype">
              <img src={f.image} alt="" draggable={false} />
              <figcaption>{f.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {onContinue && (
        <button className={contOk ? "continue-art" : "confirm-btn confirm-btn-primary continue-btn"} onClick={onContinue} autoFocus>
          {contOk ? <img src={ART.continueBtn} alt="Continue" draggable={false} /> : "Continue ›"}
        </button>
      )}
    </Modal>
  );
}

function ConfirmLeaveModal({ onStay, onLeave, label }) {
  return (
    <Modal onClose={onStay}>
      <h2 className="learn-more-title">Leave the quiz?</h2>
      <p>Your answers so far will be cleared if you {label}.</p>
      <div className="confirm-actions">
        <button className="confirm-btn" onClick={onStay} autoFocus>Keep going</button>
        <button className="confirm-btn confirm-btn-primary" onClick={onLeave}>Yes, {label}</button>
      </div>
    </Modal>
  );
}

function QuestionScreen({ question, index, total, selected, onSelect, onBack }) {
  const [justSelected, setJustSelected] = useState(null);
  const handleSelect = (optId) => { setJustSelected(optId); onSelect(question.id, optId); };
  const isFirst = index === 0;
  const qArt = useImageOk(ART.questionBanner);
  const oArt = useImageOk(ART.optionBanner);
  const oArtActive = useImageOk(ART.optionBannerActive);
  const optStyle = oArt ? { "--opt-bg": `url("${ART.optionBanner}")`, "--opt-bg-active": `url("${oArtActive ? ART.optionBannerActive : ART.optionBanner}")` } : undefined;
  return (
    <div className="page question-page">
      <button
        className={`btn-back ${isFirst ? "btn-back-hidden" : ""}`}
        onClick={onBack}
        aria-label="Go back to the previous question"
        tabIndex={isFirst ? -1 : 0}
        aria-hidden={isFirst}
      >
        <span className="back-chev">‹</span> Previous
      </button>
      <div className="q-progress">
        <span className="entry-label">QUESTION {String(index + 1).padStart(2, "0")} / {total}</span>
        <EntryProgress total={total} current={index} />
      </div>
      <div className={`question-header ${qArt ? "has-art" : ""}`} style={qArt ? { backgroundImage: `url(${ART.questionBanner})` } : undefined}>
        <h2 className="question-prompt">{question.prompt}</h2>
      </div>
      <div className="option-stack" role="group" aria-label={question.prompt}>
        {question.options.map((opt, i) => {
          const isSelected = selected === opt.id || justSelected === opt.id;
          return (
            <button key={opt.id} className={`option-strip opt-${i} ${oArt ? "has-art" : ""} ${oArt && oArtActive ? "has-active-art" : ""} ${isSelected ? "option-selected" : ""}`} style={optStyle} onClick={() => handleSelect(opt.id)} aria-pressed={isSelected}>
              <span className="option-letter">{opt.id.toUpperCase()}.</span>
              <span className="option-text">{opt.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ActionBtn({ art, label, onClick, icon, cls = "" }) {
  const ok = useImageOk(art);
  return (
    <button className={ok ? `action-art ${cls}` : "confirm-btn confirm-btn-primary action-fallback"} onClick={onClick}>
      {ok ? <img src={art} alt={label} draggable={false} /> : <>{icon}<span>{label}</span></>}
    </button>
  );
}

function ResultActions({ flower, mobile }) {
  const url = mobile ? flower.mobileSaveImage : flower.saveImage;
  const [showShare, setShowShare] = useState(false);
  const share = async () => {
    if (isTouchDevice() && (await nativeShare(flower, mobile))) return;
    setShowShare(true);
  };
  return (
    <div className="result-actions">
      {showShare && <ShareModal flower={flower} mobile={mobile} onClose={() => setShowShare(false)} />}
      <ActionBtn art={ART.save} label="Save Result" cls="action-save" icon={null} onClick={() => downloadImage(url, `${flower.name}-The-Flower-Within.png`)} />
      <ActionBtn art={ART.share} label="Share Result" cls="action-share" icon={<ShareIcon />} onClick={share} />
    </div>
  );
}

function ResultScreen({ flower }) {
  // The "Save" export artwork has no Home/Retry icons baked in — those are live buttons above the card.
  return (
    <>
      <div className="image-page desktop-only">
        <img className="full-bleed-img" src={flower.saveImage} alt={`You are a ${flower.name}!`} />
      </div>
      <div className="image-page-mobile mobile-only">
        <img className="full-bleed-img" src={flower.mobileSaveImage} alt={`You are a ${flower.name}!`} />
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   APP SHELL
--------------------------------------------------------- */
export default function App() {
  const [screen, setScreen] = useState("cover"); // cover | question | result
  const [questions, setQuestions] = useState(() => pickQuestions());
  const [answers, setAnswers] = useState({});
  const [qIndex, setQIndex] = useState(0);
  const [showHowTo, setShowHowTo] = useState(false);
  const [confirm, setConfirm] = useState(null); // null | "home" | "restart"
  const music = useMusic();

  const isMobile = () => window.matchMedia && window.matchMedia("(max-width: 640px)").matches;

  const result = useMemo(() => (screen === "result" ? computeResult(answers, questions) : null), [screen, answers, questions]);

  const reset = (next) => {
    setQuestions(pickQuestions());
    setAnswers({});
    setQIndex(0);
    setScreen(next);
  };

  const begin = () => { music.start(); reset("question"); };

  const handleSelect = (qid, optId) => {
    const nextAnswers = { ...answers, [qid]: optId };
    setAnswers(nextAnswers);
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      if (qIndex < questions.length - 1) { setQIndex((i) => i + 1); return; }
      // last question: if the top two flowers are nearly tied, ask ONE bonus question (once)
      if (questions.length === QUESTIONS_PER_RUN && rankFlowers(nextAnswers, questions).margin < TIE_MARGIN) {
        const extra = pickTieBreaker(nextAnswers, questions);
        if (extra) { setQuestions((qs) => [...qs, extra]); setQIndex((i) => i + 1); return; }
      }
      setScreen("result");
    }, reduce ? 0 : 180);
  };

  const handleBack = () => setQIndex((i) => Math.max(0, i - 1));

  const askLeave = (kind) => {
    if (screen === "question" && Object.keys(answers).length > 0) setConfirm(kind);
    else kind === "home" ? reset("cover") : reset("question");
  };
  const doLeave = () => { const k = confirm; setConfirm(null); k === "home" ? reset("cover") : reset("question"); };

  const currentQuestion = questions[qIndex];
  const onCover = screen === "cover";

  return (
    <div className="app-root">
      <style>{CSS}</style>
      <div className="scrapbook-surface">
        <div className="stage">
          {onCover ? (
            <div className="cover-music"><MusicButton music={music} /></div>
          ) : (
            <UtilityBar music={music} onHome={() => askLeave("home")} onRestart={() => askLeave("restart")} />
          )}
          {screen === "cover" && <CoverScreen onBegin={begin} onLearnMore={() => setShowHowTo(true)} />}
          {screen === "question" && (
            <QuestionScreen
              key={currentQuestion.id}
              question={currentQuestion}
              index={qIndex}
              total={questions.length}
              selected={answers[currentQuestion.id]}
              onSelect={handleSelect}
              onBack={handleBack}
            />
          )}
          {screen === "result" && result && (
            <>
              <ResultScreen flower={result} />
              <ResultActions flower={result} mobile={isMobile()} />
              </>
          )}
        </div>
      </div>
      {showHowTo && <InstructionsModal onClose={() => setShowHowTo(false)} onContinue={() => { setShowHowTo(false); begin(); }} />}
      {confirm && <ConfirmLeaveModal onStay={() => setConfirm(null)} onLeave={doLeave} label={confirm === "home" ? "go home" : "start over"} />}
      <footer className="site-footer">© Vanikalyani R 2026</footer>
    </div>
  );
}

/* ---------------------------------------------------------
   7. STYLES
--------------------------------------------------------- */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700&family=Special+Elite&family=Radley:wght@400;500;600&display=swap');

:root{
  --paper:#f3ece0;
  --paper-deep:#ece2cc;
  --ink:#2f2620;
  --ink-soft:#5a4b3a;
  --kraft:#c9a876;
  --lavender:#b6aad0;
  --rust:#b1604a;
  --slate:#8b96a3;
  --line:#cdbd9a;
}

.app-root{
  font-family:'Work Sans', sans-serif;
  color:var(--ink);
  min-height:100%;
}

.scrapbook-surface{
  min-height:100vh;
  width:100%;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:32px 16px;
  background:var(--paper-deep);
  box-sizing:border-box;
}

.site-footer{
  position:fixed;
  left:0;
  right:0;
  bottom:6px;
  text-align:center;
  font-size:11px;
  color:#9a9a9a;
  pointer-events:none;
  z-index:5;
}

/* ---- full-image pages (cover + result) ---- */
.image-page{
  position:relative;
  width:100%;
  max-width:1040px;
  aspect-ratio:1366/768;
  background:var(--paper);
  box-shadow:0 20px 50px rgba(47,38,32,0.16), 0 2px 8px rgba(47,38,32,0.1);
  overflow:hidden;
}
.full-bleed-img{
  display:block;
  width:100%;
  height:100%;
  object-fit:contain;
  user-select:none;
  pointer-events:none;
}
.hotspot{
  position:absolute;
  background:transparent;
  border:none;
  padding:0;
  margin:0;
  cursor:pointer;
}
.hotspot:focus-visible{ outline:3px solid var(--slate); outline-offset:2px; }
.hotspot-begin{ left:34%; top:59.5%; width:30%; height:13%; }
.hotspot-save{ left:91%; top:68%; width:9%; height:9%; }
.hotspot-home{ left:91%; top:78%; width:9%; height:8.5%; }
.hotspot-retry{ left:91%; top:87%; width:9%; height:9%; }

.cover-about{
  position:absolute;
  display:flex;
  align-items:center;
  justify-content:center;
  background:none;
  border:none;
  padding:0;
  margin:0;
  cursor:pointer;
  font-family:'Radley', serif;
  color:var(--ink-soft);
  text-decoration:underline;
  text-underline-offset:3px;
  transition:color 0.12s ease;
}
.cover-about:hover{ color:var(--ink); }
.cover-about:focus-visible{ outline:3px solid var(--slate); outline-offset:2px; }
.hotspot-about{ left:40%; top:84%; width:20%; height:7%; }

/* ---- responsive: desktop vs mobile assets ---- */
.desktop-only{ display:block; }
.mobile-only{ display:none; }
@media (max-width:640px){
  .desktop-only{ display:none; }
  .mobile-only{ display:block; }
}

.image-page-mobile{
  position:relative;
  width:100%;
  max-width:480px;
  aspect-ratio:853/1844;
  background:var(--paper);
  box-shadow:0 20px 50px rgba(47,38,32,0.16), 0 2px 8px rgba(47,38,32,0.1);
  overflow:hidden;
}
.hotspot-begin-m{ left:25%; top:53.5%; width:49%; height:9%; }
.hotspot-about-m{ left:28%; top:72%; width:44%; height:5.5%; }
.hotspot-save-m{ left:38%; top:84%; width:24%; height:8.5%; }
.hotspot-home-m{ left:8%; top:96%; width:24%; height:4%; }
.hotspot-retry-m{ left:68%; top:96%; width:24%; height:4%; }

/* ---- question page (card layout) ---- */
.page{
  position:relative;
  width:100%;
  max-width:760px;
  background:var(--paper);
  box-shadow:0 20px 50px rgba(47,38,32,0.16), 0 2px 8px rgba(47,38,32,0.1);
  padding:56px 48px 44px;
  box-sizing:border-box;
}
@media (max-width:640px){
  .page{ padding:36px 22px 32px; }
  .scrapbook-surface{ padding:16px 10px; }
}

.question-page{
  max-width:1040px;
  aspect-ratio:1366/768;
  background-image:url('${BASE}Questions%20background.png');
  background-size:cover;
  background-position:center;
  background-repeat:no-repeat;
  background-color:var(--paper);
  padding:13% 11% 9%;
  display:flex;
  flex-direction:column;
  justify-content:center;
}
@media (max-width:640px){
  .question-page{ aspect-ratio:auto; min-height:480px; padding:15% 8% 10%; }
}

.btn-back{
  display:inline-flex;
  align-items:center;
  gap:2px;
  border:none;
  border-radius:20px;
  background:none;
  color:var(--ink-soft);
  font-family:'Radley', monospace;
  font-weight:400;
  font-size:16px;
  cursor:pointer;
  padding:9px 18px 9px 14px;
  min-height:40px;
  transition:background 0.12s ease;
}
.btn-back:hover{ background:rgba(142, 117, 100, 0.16); }
.btn-back:focus-visible{ outline:3px solid var(--slate); outline-offset:2px; }

/* ---- learn more modal ---- */
.learn-more-backdrop{
  position:fixed;
  inset:0;
  background:rgba(47,38,32,0.45);
  display:flex;
  align-items:center;
  justify-content:center;
  padding:20px;
  z-index:20;
}
.learn-more-card{
  position:relative;
  max-width:480px;
  width:100%;
  max-height:80vh;
  overflow-y:auto;
  background:var(--paper);
  padding:40px 32px 32px;
  box-shadow:0 24px 60px rgba(47,38,32,0.35);
  clip-path:polygon(0.5% 2%,99% 0%,100% 98%,0.5% 100%);
}
.learn-more-close{
  position:absolute;
  top:14px;
  right:16px;
  background:none;
  border:none;
  font-size:26px;
  line-height:1;
  color:var(--ink-soft);
  cursor:pointer;
  padding:6px;
}
.learn-more-close:hover{ color:var(--ink); }
.learn-more-title{
  font-family:'Baloo 2', sans-serif;
  font-weight:700;
  font-size:22px;
  margin:0 0 16px;
  color:var(--ink);
}
.learn-more-card p{
  font-size:14.5px;
  line-height:1.7;
  color:var(--ink-soft);
  margin:0 0 14px;
}
.learn-more-card p:last-child{ margin-bottom:0; }

.question-top-row{
  display:flex;
  justify-content:space-between;
  align-items:center;
  margin-bottom:6px;
}
.entry-label{
  font-family:'Special Elite', monospace;
  font-size:14px;
  letter-spacing:0.12em;
  color:var(--ink-soft);
}
.progress-row{
  display:flex;
  gap:6px;
  margin:10px 0 22px;
  justify-content:flex-end;
  flex-wrap:wrap;
}
.progress-dot{
  width:11px; height:11px;
  border-radius:50%;
  background:#a8946a;
}
.progress-dot-filled{ background:#6b4f2a; }

.question-header{
  position:relative;
  background:var(--kraft);
  padding:30px 34px;
  margin:0 0 30px;
  clip-path:polygon(0.5% 3%,99% 0%,100% 96%,1% 100%);
  box-shadow:0 6px 16px rgba(47,38,32,0.14);
}
.question-prompt{
  font-family:'Radley', sans-serif;
  font-weight:400;
  font-size:24px;
  line-height:1.3;
  text-align:center;
  margin:0;
  color:#2c2013;
}
@media (max-width:640px){ .question-prompt{ font-size:18px; } }

.option-stack{
  display:flex;
  flex-direction:column;
  gap:14px;
}
.option-strip{
  position:relative;
  text-align:left;
  background:var(--lavender);
  border:none;
  padding:18px 30px 18px 22px;
  min-height:48px;
  display:flex;
  align-items:baseline;
  gap:10px;
  cursor:pointer;
  font-family:'Radley', sans-serif;
  font-size:22px;
  color:#241c2c;
  clip-path:polygon(0% 0%,96% 0%,100% 18%,97% 34%,100% 50%,96% 66%,100% 82%,97% 100%,0% 100%);
  box-shadow:0 2px 0 rgba(47,38,32,0.06);
  transition:background 0.08s ease, box-shadow 0.08s ease;
}
.option-strip:hover, .option-strip:focus-visible{
  background:var(--rust);
  color:#2b160f;
  box-shadow:0 6px 14px rgba(47,38,32,0.18);
}
.option-strip:focus-visible{ outline:3px solid var(--slate); outline-offset:2px; }
.option-selected{
  background:var(--rust);
  color:#2b160f;
  box-shadow:0 6px 14px rgba(47,38,32,0.2);
}
.option-letter{
  font-family:'Baloo 2', sans-serif;
  font-weight:700;
  flex-shrink:0;
}
.option-text{ line-height:1.4; }
@media (max-width:640px){ .option-strip{ font-size:17px; padding:14px 26px 14px 18px; } }

.btn-back-hidden{ visibility:hidden; }

/* ---- stage: utility bar + card (+ share) ---- */
.stage{ width:100%; max-width:1040px; display:flex; flex-direction:column; align-items:center; gap:14px; position:relative; }
.stage > .page, .stage > .image-page, .stage > .image-page-mobile{ align-self:center; }
.util-bar{ width:100%; display:flex; justify-content:space-between; align-items:center; }
.util-left{ display:flex; gap:6px; }
.icon-btn{
  position:relative; width:58px; height:58px; border:none; cursor:pointer;
  background:#d6bfb2; border-radius:56% 44% 52% 48% / 48% 54% 46% 52%;
  display:inline-flex; align-items:center; justify-content:center; padding:0;
  transition:transform .12s ease, background .12s ease;
}
.icon-btn:hover{ transform:rotate(-4deg) scale(1.05); }
.icon-btn:focus-visible{ outline:3px solid var(--slate); outline-offset:3px; }
.icon-btn svg{ width:34px; height:34px; stroke:#1d1612; fill:none; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }
.icon-btn-muted{ background:#aaa6a0; }
.icon-btn-muted::after{ content:""; position:absolute; left:8px; right:8px; top:50%; height:2.5px; background:#1d1612; transform:rotate(-38deg); border-radius:2px; }
.share-wrap{ display:flex; flex-direction:column; align-items:center; gap:4px; margin-top:4px; }
.share-label{ font-family:'Radley',serif; font-size:18px; color:#2c2013; }
.cover-music{ position:absolute; top:-6px; right:0; z-index:3; }
@media (max-width:640px){
  .icon-btn{ width:48px; height:48px; }
  .icon-btn svg{ width:28px; height:28px; }
}


/* ---- user artwork (public/icons) ---- */
.sticker-btn{ background:none; border:none; padding:0; cursor:pointer; position:relative; display:inline-flex; transition:transform .12s ease; }
.sticker-btn img{ display:block; height:68px; width:auto; pointer-events:none; user-select:none; }
.sticker-btn:hover{ transform:rotate(-4deg) scale(1.05); }
.sticker-btn:focus-visible{ outline:3px solid var(--slate); outline-offset:3px; }
.question-header.has-art, .option-strip.has-art{
  background-color:transparent; background-size:100% 100%; background-repeat:no-repeat; clip-path:none; box-shadow:none;
}
.option-strip.has-art{ background-image:var(--opt-bg); }
.option-strip.has-art:hover, .option-strip.has-art:focus-visible, .option-strip.has-art.option-selected{
  background-color:transparent; background-image:var(--opt-bg-active); filter:brightness(0.93) saturate(1.15); box-shadow:none;
}
.option-strip.has-active-art:hover, .option-strip.has-active-art:focus-visible, .option-strip.has-active-art.option-selected{ filter:none; }
.result-actions{ display:flex; gap:28px; justify-content:center; align-items:center; flex-wrap:wrap; margin-top:4px; }
.action-art{ background:none; border:none; padding:0; cursor:pointer; transition:transform .12s ease; }
.action-art img{ display:block; height:72px; width:auto; }
/* the two PNGs have different transparent padding (save 256x63, share 241x84);
   size each so the visible paper strip is 46px tall, and trim the padding with negative margins */
.action-save img{ height:58px; margin:-6.4px -8.2px -5.5px -10.1px; }
.action-share img{ height:78.9px; margin:-16.9px -3.8px -15.9px -4.7px; }
.action-art:hover{ transform:rotate(-2deg) scale(1.04); }
.action-art:focus-visible{ outline:3px solid var(--slate); outline-offset:3px; }
.action-fallback{ display:inline-flex; align-items:center; gap:8px; font-size:18px; padding:14px 26px; }
.action-fallback svg{ width:22px; height:22px; stroke:#fff; fill:none; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }

/* ---- instructions pop-up ---- */
.learn-more-wide{ max-width:585px; }
.learn-more-wide .learn-more-title{ font-family:'Radley',serif; font-weight:400; }
.learn-more-wide p{ font-family:'Radley',serif; font-size:15px; line-height:1.5; margin:0 0 10px; }
.howto-list{ margin:0 0 14px; padding-left:20px; font-family:'Radley',serif; font-size:15px; line-height:1.5; color:var(--ink-soft); }
.archetype-row{ display:flex; gap:8px; justify-content:space-between; margin:6px 0 16px; }
.archetype{ flex:1; margin:0; text-align:center; min-width:0; }
.archetype img{ width:100%; height:64px; object-fit:contain; }
.archetype figcaption{ font-family:'Radley',serif; font-size:11px; color:var(--ink-soft); margin-top:2px; }
.continue-art{ display:block; margin:0 auto; background:none; border:none; padding:0; cursor:pointer; transition:transform .12s ease; }
.continue-art img{ display:block; height:44px; width:auto; }
.continue-art:hover{ transform:rotate(-1deg) scale(1.03); }
.continue-art:focus-visible{ outline:3px solid var(--slate); outline-offset:3px; }
.about-flowers{ display:block; width:100%; max-width:475px; height:auto; margin:4px auto 18px; }
.continue-btn{ display:block; margin:0 auto; font-size:18px; padding:12px 28px; }


/* ---- "Let's find out" press micro-interaction ----
   .btn-face is a crop of the cover artwork sitting exactly over the painted button,
   so moving it moves the button itself; the hotspot's own fill hides the original underneath,
   and mix-blend-mode:darken makes the crop's plain paper vanish so only the button shows. */
.hotspot-begin{ background:#f4f1e8; }
.hotspot-begin-m{ background:#f5efe5; }
.btn-face{
  position:absolute; inset:0; display:block; background-repeat:no-repeat;
  transition:transform .15s ease; transform-origin:50% 55%; mix-blend-mode:darken;
}
.hotspot-begin .btn-face{ background-image:url("${BASE}Home%20page.png"); background-size:333.333% 769.23%; background-position:48.571% 68.391%; }
/* mobile artwork is letterboxed inside its box (863x1598 image in an 853/1844 frame) */
.hotspot-begin-m .btn-face{ background-image:url("${BASE}Homepage_Mobile.png"); background-size:204.08% 951.7%; background-position:49.02% 60.44%; }
.hotspot-begin:hover .btn-face, .hotspot-begin-m:hover .btn-face{
  transform:translateY(-3px) rotate(-1deg) scale(1.03);
}
.press-fx{ position:absolute; inset:22% 14%; border-radius:6px; pointer-events:none; opacity:0; }
.hotspot.is-pressed .btn-face{ animation:btnPress .42s cubic-bezier(.3,.7,.4,1); }
.hotspot.is-pressed .press-fx{ animation:btnRipple .42s ease-out; }
@keyframes btnPress{
  0%{ transform:translateY(-3px) rotate(-1deg) scale(1.03); }
  30%{ transform:translateY(3px) rotate(0deg) scale(.94); }
  65%{ transform:translateY(-2px) rotate(-.5deg) scale(1.02); }
  100%{ transform:none; }
}
@keyframes btnRipple{
  0%{ opacity:.55; background:rgba(177,96,74,.22); box-shadow:0 0 0 0 rgba(177,96,74,.4); }
  100%{ opacity:0; background:rgba(177,96,74,0); box-shadow:0 0 0 26px rgba(177,96,74,0); }
}
@media (prefers-reduced-motion:reduce){ .hotspot.is-pressed .btn-face, .hotspot.is-pressed .press-fx{ animation:none; } }

/* ---- question screen: pixel layout from the Figma frame (card 1040 x 585) ---- */
@media (min-width:641px){
  .question-page{ container-type:inline-size; padding:0; display:block; max-width:1040px; aspect-ratio:1040/585; overflow:hidden; }
  .question-page > *{ --u:calc(100cqw / 1040); position:absolute; margin:0; }
  .question-page .btn-back{ left:calc(var(--u)*113); top:calc(var(--u)*100); min-height:0; padding:0 calc(var(--u)*10); font-size:calc(var(--u)*18); }
  .question-page .q-progress{ right:calc(var(--u)*114); top:calc(var(--u)*92); display:flex; flex-direction:column; align-items:flex-end; gap:calc(var(--u)*12); }
  .question-page .entry-label{ font-size:calc(var(--u)*14); }
  .question-page .progress-row{ margin:0; gap:calc(var(--u)*7); flex-wrap:nowrap; }
  .question-page .progress-dot{ width:calc(var(--u)*13); height:calc(var(--u)*13); }
  .question-page .question-header{
    left:calc(var(--u)*81); top:calc(var(--u)*139); width:calc(var(--u)*855); height:calc(var(--u)*98);
    padding:0 calc(var(--u)*55); box-sizing:border-box; display:flex; align-items:center; justify-content:center;
  }
  .question-page .question-prompt{ font-size:calc(var(--u)*24); line-height:1.2; }
  .question-page .option-stack{ position:absolute; inset:0; pointer-events:none; display:block; }
  .question-page .option-strip{
    position:absolute; pointer-events:auto; left:calc(var(--u)*90); width:calc(var(--u)*786); height:calc(var(--u)*81);
    padding:0 0 0 calc(var(--u)*60); align-items:center; font-size:calc(var(--u)*22); box-sizing:border-box;
  }
  .question-page .opt-0{ top:calc(var(--u)*252); }
  .question-page .opt-1{ top:calc(var(--u)*329); }
  .question-page .opt-2{ top:calc(var(--u)*406); }
}
.back-chev{ font-size:1.25em; line-height:1; }

/* ---- leave-quiz confirm ---- */
.share-preview{ font-family:'Radley',serif; font-size:15px; line-height:1.5; background:#fbf7ef; border:1px dashed #d6bfb2; border-radius:6px; padding:10px 12px; }
.share-url{ color:var(--slate); word-break:break-all; }
.share-grid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(120px,1fr)); gap:10px; margin-top:16px; }
.share-target{ display:flex; align-items:center; justify-content:center; font-family:'Radley',serif; font-size:16px; padding:10px 12px; border:none; border-radius:6px; cursor:pointer; background:#d6bfb2; color:var(--ink); text-decoration:none; transition:transform .12s ease, filter .12s ease; }
.share-target:hover{ transform:translateY(-1px); filter:brightness(.95); }
.share-target:focus-visible{ outline:3px solid var(--slate); outline-offset:2px; }
.share-whatsapp{ background:#25d366; color:#08321a; }
.confirm-actions{ display:flex; gap:12px; margin-top:20px; justify-content:flex-end; }
.confirm-btn{ font-family:'Radley',serif; font-size:16px; padding:10px 18px; border:none; border-radius:6px; cursor:pointer; background:#d6bfb2; color:var(--ink); }
.confirm-btn-primary{ background:var(--rust); color:#fff; }
.confirm-btn:focus-visible{ outline:3px solid var(--slate); outline-offset:2px; }
`;
