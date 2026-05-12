import { useState, useRef, useEffect, useCallback } from "react";

const COLORS = {
  rose: "#E8607A",
  roseLight: "#FFF0F3",
  roseMid: "#C94060",
  gold: "#D4A017",
  goldLight: "#FFF8E1",
  cream: "#FDF6EC",
  dark: "#1A0A10",
  darkMid: "#3D1A26",
  muted: "#8B6070",
  surface: "#FFF9FB",
  border: "#F0D0D8",
};

const LANGUAGES = [
  { code: "en", name: "English", voice: "en-US" },
  { code: "es", name: "Spanish", voice: "es-ES" },
  { code: "fr", name: "French", voice: "fr-FR" },
  { code: "ko", name: "Korean", voice: "ko-KR" },
  { code: "zh", name: "Chinese", voice: "zh-CN" },
  { code: "de", name: "German", voice: "de-DE" },
  { code: "tw", name: "Twi (Ghana)", voice: "en-GH" },
];

const LESSONS = [
  {
    level: "Beginner",
    title: "Vowel Sounds",
    text: "The cat sat on the mat. A big red hen. My pet dog can run.",
    phonics: ["a", "e", "i", "o", "u"],
  },
  {
    level: "Beginner",
    title: "Short Words",
    text: "I am Sam. Sam I am. Do you like green eggs and ham?",
    phonics: ["am", "do", "you", "like"],
  },
  {
    level: "Elementary",
    title: "Sight Words",
    text: "She looked at the beautiful flowers growing in the garden every morning.",
    phonics: ["looked", "beautiful", "flowers", "growing", "morning"],
  },
  {
    level: "Intermediate",
    title: "Complex Sentences",
    text: "The mysterious traveler arrived at midnight, carrying secrets that would change everything.",
    phonics: ["mysterious", "traveler", "arrived", "midnight", "secrets"],
  },
  {
    level: "Advanced",
    title: "Fluency Practice",
    text: "Comprehension and fluency develop simultaneously through consistent practice and exposure to varied texts.",
    phonics: [
      "comprehension",
      "fluency",
      "simultaneously",
      "consistent",
      "exposure",
    ],
  },
  {
    level: "Mastery",
    title: "Advanced Reading",
    text: "The philosophical implications of artificial intelligence challenge our fundamental understanding of consciousness and cognition.",
    phonics: [
      "philosophical",
      "implications",
      "fundamental",
      "consciousness",
      "cognition",
    ],
  },
];

const EXERCISES = [
  {
    type: "pronunciation",
    prompt: "Say this word clearly:",
    word: "beautiful",
    hint: "byoo-tih-ful",
  },
  {
    type: "sentence",
    prompt: "Read this sentence aloud:",
    word: "The quick brown fox jumps over the lazy dog.",
    hint: "",
  },
  {
    type: "rhyme",
    prompt: "Find words that rhyme with:",
    word: "cat",
    hint: "mat, hat, bat, rat, sat",
  },
  {
    type: "syllable",
    prompt: "Clap the syllables in:",
    word: "elephant",
    hint: "el-e-phant (3 syllables)",
  },
];

// ── Daily lesson rotation: rotates through all LESSONS based on calendar day ──
function getDailyLessonIndex() {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now - new Date(now.getFullYear(), 0, 0)) / 86400000
  );
  return dayOfYear % LESSONS.length;
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// ── Persistent save hook: autosaves every 30s, exposes manual save ──
function useSaveState(storageKey, initialState) {
  const fullKey = `rosemary_${storageKey}`;

  const load = () => {
    try {
      const raw = localStorage.getItem(fullKey);
      if (!raw) return initialState;
      return JSON.parse(raw);
    } catch {
      return initialState;
    }
  };

  const [state, setState] = useState(() => load());
  const [saveStatus, setSaveStatus] = useState(""); // "", "saved", "saving"

  const save = (s) => {
    try {
      localStorage.setItem(fullKey, JSON.stringify(s ?? state));
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus(""), 1800);
    } catch {
      setSaveStatus("");
    }
  };

  // Autosave every 30 seconds when state changes
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(fullKey, JSON.stringify(state));
      } catch {}
    }, 30000);
    return () => clearTimeout(timer);
  }, [state, fullKey]);

  const manualSave = () => {
    setSaveStatus("saving");
    setTimeout(() => save(state), 300);
  };

  return [state, setState, manualSave, saveStatus];
}

function SaveBar({ onSave, status }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 10,
        marginBottom: 4,
      }}
    >
      {status === "saved" && (
        <span style={{ fontSize: 12, color: "#4CAF50", fontWeight: 600 }}>
          ✅ Progress saved!
        </span>
      )}
      {status === "saving" && (
        <span style={{ fontSize: 12, color: COLORS.muted }}>Saving…</span>
      )}
      <button
        onClick={onSave}
        style={{
          padding: "7px 14px",
          background: COLORS.darkMid,
          color: "white",
          border: "none",
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        💾 Save Progress
      </button>
    </div>
  );
}

function ensureVoices() {
  return new Promise((resolve) => {
    const v = window.speechSynthesis?.getVoices() || [];
    if (v.length) {
      resolve(v);
      return;
    }
    window.speechSynthesis.onvoiceschanged = () =>
      resolve(window.speechSynthesis.getVoices());
    setTimeout(() => resolve(window.speechSynthesis?.getVoices() || []), 1200);
  });
}

async function speak(text, lang = "en-US", rate = 0.9, pitch = 1.1) {
  if (!window.speechSynthesis) return null;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = lang;
  utt.rate = Math.max(0.5, Math.min(2, rate));
  utt.pitch = Math.max(0.5, Math.min(2, pitch));
  const voices = await ensureVoices();
  const langBase = lang.split("-")[0];
  const female =
    voices.find(
      (v) =>
        v.lang.startsWith(langBase) &&
        /female|woman|girl|zira|samantha|victoria|karen|moira|fiona|veena|tessa|nicky|ava|google us english|google uk english female/i.test(
          v.name,
        ),
    ) ||
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => v.lang.startsWith(langBase));
  if (female) utt.voice = female;
  window.speechSynthesis.speak(utt);
  return utt;
}

function RoseMaryAvatar({ speaking, size = 64 }) {
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: `radial-gradient(circle at 35% 35%, #F9C6D0, ${COLORS.rose})`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: speaking
            ? `0 0 0 4px ${COLORS.roseLight}, 0 0 0 8px ${COLORS.rose}44`
            : "none",
          transition: "box-shadow 0.3s ease",
          fontSize: size * 0.45,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <span style={{ userSelect: "none" }}>🌹</span>
      </div>
      {speaking && (
        <div
          style={{
            position: "absolute",
            bottom: -4,
            right: -4,
            background: COLORS.rose,
            borderRadius: "50%",
            width: 20,
            height: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              background: "white",
              borderRadius: "50%",
              animation: "pulse 0.6s infinite",
            }}
          />
        </div>
      )}
    </div>
  );
}

function NavButton({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        padding: "10px 6px",
        border: "none",
        background: "none",
        cursor: "pointer",
        color: active ? COLORS.rose : COLORS.muted,
        flex: 1,
        minWidth: 0,
        borderTop: active
          ? `2px solid ${COLORS.rose}`
          : "2px solid transparent",
        transition: "all 0.2s",
      }}
    >
      <span style={{ fontSize: 22 }}>{icon}</span>
      <span
        style={{
          fontSize: 10,
          fontWeight: active ? 600 : 400,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
    </button>
  );
}

function TTSTab({ rosemarySpeak }) {
  const [text, setText] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [speed, setSpeed] = useState(0.9);
  const [fontSize, setFontSize] = useState(20);

  const handleSpeak = async () => {
    if (!text.trim()) return;
    setSpeaking(true);
    const utt = await speak(text, "en-US", speed, 1.15);
    if (utt) utt.onend = () => setSpeaking(false);
    else setSpeaking(false);
  };

  const handleStop = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  const highlights = ["a", "e", "i", "o", "u"];
  const renderHighlighted = (t) => {
    if (!t) return null;
    return t.split("").map((ch, i) => (
      <span
        key={i}
        style={{
          color: highlights.includes(ch.toLowerCase())
            ? COLORS.rose
            : "inherit",
          fontWeight: highlights.includes(ch.toLowerCase()) ? 700 : 400,
        }}
      >
        {ch}
      </span>
    ));
  };

  return (
    <div
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div
        style={{
          background: COLORS.roseLight,
          borderRadius: 16,
          padding: 16,
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <p
          style={{
            margin: "0 0 4px",
            fontSize: 12,
            color: COLORS.muted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          Paste or Type Text
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste any text here and I'll read it to you! ✨"
          style={{
            width: "100%",
            minHeight: 120,
            border: "none",
            background: "transparent",
            fontSize,
            lineHeight: 1.8,
            resize: "vertical",
            outline: "none",
            color: COLORS.dark,
            fontFamily: "'Georgia', serif",
            boxSizing: "border-box",
          }}
        />
      </div>

      {text && (
        <div
          style={{
            background: COLORS.surface,
            borderRadius: 12,
            padding: 16,
            border: `1px solid ${COLORS.border}`,
            fontSize,
            lineHeight: 1.9,
            fontFamily: "'Georgia', serif",
          }}
        >
          <p
            style={{
              margin: "0 0 8px",
              fontSize: 11,
              color: COLORS.muted,
              fontWeight: 600,
            }}
          >
            PREVIEW (vowels highlighted in pink)
          </p>
          <div>{renderHighlighted(text)}</div>
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: 1, minWidth: 140 }}>
          <p
            style={{
              margin: "0 0 4px",
              fontSize: 11,
              color: COLORS.muted,
              fontWeight: 600,
            }}
          >
            READING SPEED
          </p>
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(+e.target.value)}
            style={{ width: "100%" }}
          />
          <p
            style={{
              margin: "4px 0 0",
              fontSize: 11,
              color: COLORS.rose,
              textAlign: "center",
            }}
          >
            {speed.toFixed(1)}x
          </p>
        </div>
        <div style={{ flex: 1, minWidth: 140 }}>
          <p
            style={{
              margin: "0 0 4px",
              fontSize: 11,
              color: COLORS.muted,
              fontWeight: 600,
            }}
          >
            FONT SIZE
          </p>
          <input
            type="range"
            min={14}
            max={36}
            step={2}
            value={fontSize}
            onChange={(e) => setFontSize(+e.target.value)}
            style={{ width: "100%" }}
          />
          <p
            style={{
              margin: "4px 0 0",
              fontSize: 11,
              color: COLORS.rose,
              textAlign: "center",
            }}
          >
            {fontSize}px
          </p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <button
          onClick={handleSpeak}
          disabled={!text.trim() || speaking}
          style={{
            flex: 1,
            padding: "14px",
            background: speaking ? COLORS.muted : COLORS.rose,
            color: "white",
            border: "none",
            borderRadius: 14,
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {speaking ? "🔊 Reading..." : "▶ Read Aloud"}
        </button>
        {speaking && (
          <button
            onClick={handleStop}
            style={{
              padding: "14px 20px",
              background: COLORS.darkMid,
              color: "white",
              border: "none",
              borderRadius: 14,
              fontSize: 16,
              cursor: "pointer",
            }}
          >
            ⏹
          </button>
        )}
      </div>

      <button
        onClick={() =>
          rosemarySpeak(
            "Hello! I'm RoseMary. Paste any text in the box and I'll read it to you in a clear voice. You can adjust my speed and the font size to make reading easier!",
          )
        }
        style={{
          padding: "10px",
          background: COLORS.goldLight,
          color: COLORS.darkMid,
          border: `1px solid ${COLORS.gold}`,
          borderRadius: 12,
          fontSize: 14,
          cursor: "pointer",
        }}
      >
        💬 Ask RoseMary for help
      </button>
    </div>
  );
}

// ── FIXED: Screen capture now uses getDisplayMedia for desktop/mobile ──
function ScreenReaderTab({ rosemarySpeak }) {
  const [captured, setCaptured] = useState("");
  const [status, setStatus] = useState("idle");

  const captureScreen = async () => {
    setStatus("requesting");
    try {
      // getDisplayMedia lets the user pick their screen, window, or tab on desktop.
      // On mobile browsers that support it, it will prompt for screen sharing too.
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" },
        audio: false,
      });
      setStatus("capturing");

      // Wait one frame so the video has real dimensions
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      await new Promise((resolve) => {
        video.onloadedmetadata = resolve;
        video.play();
      });

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d").drawImage(video, 0, 0);
      stream.getTracks().forEach((t) => t.stop());

      setStatus("reading");
      const base64 = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image",
                  source: {
                    type: "base64",
                    media_type: "image/jpeg",
                    data: base64,
                  },
                },
                {
                  type: "text",
                  text: "Please read all the text visible in this screenshot. Return ONLY the text content, clearly organized. If there are buttons or labels, include them. Be thorough but concise.",
                },
              ],
            },
          ],
        }),
      });
      const data = await res.json();
      const text =
        data.content?.map((c) => c.text || "").join(" ") ||
        "Could not read screen";
      setCaptured(text);
      setStatus("done");
    } catch (e) {
      setStatus("error");
      // Give a helpful message depending on what went wrong
      if (e.name === "NotAllowedError") {
        setCaptured(
          "Screen sharing was denied. Please tap 'Capture Screen' again and allow screen sharing when your browser asks.",
        );
      } else if (e.name === "NotSupportedError") {
        setCaptured(
          "Screen capture is not supported in this browser. Try Chrome on desktop, or paste the text manually in the Reader tab.",
        );
      } else {
        setCaptured(
          "Screen capture was cancelled. Tap 'Capture Screen' to try again, or paste text in the Reader tab.",
        );
      }
    }
  };

  return (
    <div
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div
        style={{
          background: COLORS.roseLight,
          borderRadius: 16,
          padding: 20,
          textAlign: "center",
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 12 }}>🖥️</div>
        <h3 style={{ margin: "0 0 8px", color: COLORS.darkMid }}>
          Screen Reader
        </h3>
        <p style={{ margin: "0 0 16px", color: COLORS.muted, fontSize: 14 }}>
          Share your screen and I'll read everything on it for you
        </p>
        <button
          onClick={captureScreen}
          disabled={
            status === "reading" ||
            status === "requesting" ||
            status === "capturing"
          }
          style={{
            padding: "14px 28px",
            background: COLORS.rose,
            color: "white",
            border: "none",
            borderRadius: 14,
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {status === "requesting"
            ? "⏳ Opening picker…"
            : status === "capturing"
              ? "📸 Capturing…"
              : status === "reading"
                ? "🧠 Reading text…"
                : "📷 Capture Screen"}
        </button>
      </div>

      {/* How-to tip */}
      <div
        style={{
          background: COLORS.goldLight,
          borderRadius: 12,
          padding: 14,
          border: `1px solid ${COLORS.gold}33`,
        }}
      >
        <p style={{ margin: 0, fontSize: 13, color: COLORS.darkMid }}>
          💡 <strong>How it works:</strong> Tap <em>Capture Screen</em>, choose
          which screen, window, or tab to share, and RoseMary will read all the
          text on it aloud. Works on desktop Chrome/Edge. On mobile, open the
          page you want to read in the browser, then tap Capture.
        </p>
      </div>

      {status === "error" && (
        <div
          style={{
            background: "#FFF0F0",
            borderRadius: 12,
            padding: 16,
            border: "1px solid #FFB3B3",
          }}
        >
          <p style={{ margin: "0 0 10px", color: "#C00", fontSize: 14 }}>
            ⚠️ {captured}
          </p>
          <button
            onClick={() => setStatus("idle")}
            style={{
              padding: "8px 16px",
              background: "white",
              border: "1px solid #FFB3B3",
              borderRadius: 8,
              fontSize: 13,
              cursor: "pointer",
              color: "#C00",
            }}
          >
            Try Again
          </button>
        </div>
      )}

      {captured && status === "done" && (
        <div
          style={{
            background: COLORS.surface,
            borderRadius: 12,
            padding: 16,
            border: `1px solid ${COLORS.border}`,
          }}
        >
          <p
            style={{
              margin: "0 0 8px",
              fontSize: 11,
              color: COLORS.muted,
              fontWeight: 600,
            }}
          >
            TEXT FOUND ON SCREEN
          </p>
          <p
            style={{
              margin: "0 0 16px",
              lineHeight: 1.8,
              fontSize: 16,
              color: COLORS.dark,
            }}
          >
            {captured}
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => speak(captured, "en-US", 0.9, 1.15)}
              style={{
                flex: 1,
                padding: "12px",
                background: COLORS.rose,
                color: "white",
                border: "none",
                borderRadius: 12,
                fontSize: 15,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ▶ Read Aloud
            </button>
            <button
              onClick={() => {
                setCaptured("");
                setStatus("idle");
              }}
              style={{
                padding: "12px 16px",
                background: COLORS.surface,
                border: `1px solid ${COLORS.border}`,
                borderRadius: 12,
                fontSize: 14,
                cursor: "pointer",
                color: COLORS.muted,
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LessonsTab({ rosemarySpeak }) {
  // Persist lesson progress, keyed per day so it resets daily automatically
  const todayKey = `lessons_${getTodayKey()}`;
  const dailyDefault = { selectedLevel: "Beginner", lessonIdx: getDailyLessonIndex(), quizScore: 0 };
  const [savedState, setSavedState, manualSave, saveStatus] = useSaveState(todayKey, dailyDefault);

  const [selectedLevel, setSelectedLevel] = useState(savedState.selectedLevel);
  const [lessonIdx, setLessonIdx] = useState(savedState.lessonIdx);
  const [quizScore, setQuizScore] = useState(savedState.quizScore);
  const [wordIdx, setWordIdx] = useState(0);
  const [quizInput, setQuizInput] = useState("");
  const [quizFeedback, setQuizFeedback] = useState("");

  // Keep savedState in sync for autosave
  useEffect(() => {
    setSavedState({ selectedLevel, lessonIdx, quizScore });
  }, [selectedLevel, lessonIdx, quizScore]);

  const levels = [...new Set(LESSONS.map((l) => l.level))];
  const levelLessons = LESSONS.filter((l) => l.level === selectedLevel);
  const lesson = levelLessons[lessonIdx % levelLessons.length];

  // Daily lesson banner
  const dailyLesson = LESSONS[getDailyLessonIndex()];

  const speakLesson = () => speak(lesson.text, "en-US", 0.7, 1.15);
  const speakWord = (w) => speak(w, "en-US", 0.6, 1.15);

  const checkQuiz = () => {
    const correct = lesson.phonics[wordIdx].toLowerCase();
    if (quizInput.trim().toLowerCase() === correct) {
      setQuizFeedback("✅ Correct! Great job!");
      setQuizScore((s) => s + 1);
      speak("Excellent! That's correct!", "en-US", 0.9, 1.15);
    } else {
      setQuizFeedback(`❌ Try again! The word is "${correct}"`);
      speak(
        `Not quite. The word is ${correct}. Try again!`,
        "en-US",
        0.9,
        1.15,
      );
    }
    setQuizInput("");
    setTimeout(() => {
      setQuizFeedback("");
      setWordIdx((i) => (i + 1) % lesson.phonics.length);
    }, 2000);
  };

  return (
    <div
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      {/* Daily Lesson Banner */}
      <div
        style={{
          background: `linear-gradient(135deg, ${COLORS.roseMid}, ${COLORS.rose})`,
          borderRadius: 14,
          padding: "12px 16px",
          color: "white",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <p style={{ margin: 0, fontSize: 11, fontWeight: 700, opacity: 0.85 }}>
            📅 TODAY'S LESSON
          </p>
          <p style={{ margin: "2px 0 0", fontSize: 15, fontWeight: 800 }}>
            {dailyLesson.title}
          </p>
          <p style={{ margin: "1px 0 0", fontSize: 12, opacity: 0.8 }}>
            {dailyLesson.level}
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedLevel(dailyLesson.level);
            setLessonIdx(LESSONS.indexOf(dailyLesson));
          }}
          style={{
            padding: "8px 14px",
            background: "rgba(255,255,255,0.25)",
            color: "white",
            border: "1.5px solid rgba(255,255,255,0.5)",
            borderRadius: 10,
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          Go to it →
        </button>
      </div>

      <SaveBar onSave={manualSave} status={saveStatus} />

      <div>
        <p
          style={{
            margin: "0 0 8px",
            fontSize: 11,
            color: COLORS.muted,
            fontWeight: 600,
          }}
        >
          SELECT YOUR LEVEL
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {levels.map((l) => (
            <button
              key={l}
              onClick={() => {
                setSelectedLevel(l);
                setLessonIdx(0);
              }}
              style={{
                padding: "8px 16px",
                borderRadius: 20,
                border: `2px solid ${selectedLevel === l ? COLORS.rose : COLORS.border}`,
                background: selectedLevel === l ? COLORS.rose : "white",
                color: selectedLevel === l ? "white" : COLORS.muted,
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          background: COLORS.roseLight,
          borderRadius: 16,
          padding: 20,
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <div>
            <span
              style={{
                fontSize: 11,
                color: COLORS.rose,
                fontWeight: 700,
                textTransform: "uppercase",
              }}
            >
              {lesson.level}
            </span>
            <h3 style={{ margin: "4px 0 0", color: COLORS.darkMid }}>
              {lesson.title}
            </h3>
          </div>
          <button
            onClick={speakLesson}
            style={{
              padding: "10px 16px",
              background: COLORS.rose,
              color: "white",
              border: "none",
              borderRadius: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ▶ Listen
          </button>
        </div>
        <p
          style={{
            margin: 0,
            fontSize: 20,
            lineHeight: 2,
            color: COLORS.dark,
            fontFamily: "'Georgia', serif",
          }}
        >
          {lesson.text}
        </p>
      </div>

      <div>
        <p
          style={{
            margin: "0 0 8px",
            fontSize: 11,
            color: COLORS.muted,
            fontWeight: 600,
          }}
        >
          KEY WORDS — TAP TO HEAR PRONUNCIATION
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {lesson.phonics.map((w, i) => (
            <button
              key={i}
              onClick={() => speakWord(w)}
              style={{
                padding: "10px 18px",
                background: COLORS.surface,
                border: `1.5px solid ${COLORS.border}`,
                borderRadius: 12,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.darkMid,
                cursor: "pointer",
                fontFamily: "'Georgia', serif",
              }}
            >
              🔊 {w}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          background: COLORS.goldLight,
          borderRadius: 16,
          padding: 16,
          border: `1px solid ${COLORS.gold}44`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <h4 style={{ margin: 0, color: COLORS.darkMid }}>📝 Spelling Quiz</h4>
          <span style={{ fontSize: 14, fontWeight: 700, color: COLORS.gold }}>
            Score: {quizScore}
          </span>
        </div>
        <p style={{ margin: "0 0 8px", fontSize: 14, color: COLORS.muted }}>
          Listen to the word, then type what you hear:
        </p>
        <button
          onClick={() => speakWord(lesson.phonics[wordIdx])}
          style={{
            padding: "8px 16px",
            background: COLORS.gold,
            color: "white",
            border: "none",
            borderRadius: 10,
            fontWeight: 700,
            cursor: "pointer",
            marginBottom: 12,
          }}
        >
          🔊 Play Word
        </button>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={quizInput}
            onChange={(e) => setQuizInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && checkQuiz()}
            placeholder="Type the word..."
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: 10,
              border: `1.5px solid ${COLORS.border}`,
              fontSize: 16,
              outline: "none",
            }}
          />
          <button
            onClick={checkQuiz}
            style={{
              padding: "10px 18px",
              background: COLORS.darkMid,
              color: "white",
              border: "none",
              borderRadius: 10,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Check
          </button>
        </div>
        {quizFeedback && (
          <p style={{ margin: "8px 0 0", fontSize: 15, fontWeight: 600 }}>
            {quizFeedback}
          </p>
        )}
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={() => setLessonIdx((i) => Math.max(0, i - 1))}
          style={{
            flex: 1,
            padding: 12,
            background: COLORS.surface,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 12,
            fontWeight: 600,
            cursor: "pointer",
            color: COLORS.muted,
          }}
        >
          ← Previous
        </button>
        <button
          onClick={() => setLessonIdx((i) => (i + 1) % levelLessons.length)}
          style={{
            flex: 1,
            padding: 12,
            background: COLORS.rose,
            color: "white",
            border: "none",
            borderRadius: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Next Lesson →
        </button>
      </div>
    </div>
  );
}

function ExercisesTab() {
  const todayKey = `exercises_${getTodayKey()}`;
  const [savedState, setSavedState, manualSave, saveStatus] = useSaveState(todayKey, { exIdx: 0, completed: [] });

  const [exIdx, setExIdx] = useState(savedState.exIdx);
  const [showHint, setShowHint] = useState(false);
  const [completed, setCompleted] = useState(savedState.completed ?? []);
  const ex = EXERCISES[exIdx];

  // Sync to savedState for autosave
  useEffect(() => {
    setSavedState({ exIdx, completed });
  }, [exIdx, completed]);

  const speakEx = () => speak(ex.word, "en-US", 0.7, 1.15);

  const complete = () => {
    setCompleted((c) => [...new Set([...c, exIdx])]);
    speak("Well done! Moving to the next exercise.", "en-US", 0.9, 1.15);
    setShowHint(false);
    setExIdx((i) => (i + 1) % EXERCISES.length);
  };

  const typeLabels = {
    pronunciation: "🗣️ Pronunciation",
    sentence: "📖 Reading",
    rhyme: "🎵 Rhyming",
    syllable: "👏 Syllables",
  };

  return (
    <div
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h3 style={{ margin: 0, color: COLORS.darkMid }}>Daily Exercises</h3>
        <span style={{ fontSize: 14, color: COLORS.rose, fontWeight: 700 }}>
          {completed.length}/{EXERCISES.length} done today
        </span>
      </div>

      <SaveBar onSave={manualSave} status={saveStatus} />

      <div style={{ display: "flex", gap: 6 }}>
        {EXERCISES.map((_, i) => (
          <div
            key={i}
            onClick={() => setExIdx(i)}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              cursor: "pointer",
              background: completed.includes(i)
                ? COLORS.rose
                : i === exIdx
                  ? COLORS.roseMid + "66"
                  : COLORS.border,
            }}
          />
        ))}
      </div>

      <div
        style={{
          background: COLORS.roseLight,
          borderRadius: 20,
          padding: 24,
          border: `1px solid ${COLORS.border}`,
          textAlign: "center",
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: COLORS.rose,
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          {typeLabels[ex.type]}
        </span>
        <p style={{ margin: "12px 0 8px", fontSize: 18, color: COLORS.muted }}>
          {ex.prompt}
        </p>
        <div
          style={{
            fontSize: 32,
            fontWeight: 800,
            color: COLORS.darkMid,
            fontFamily: "'Georgia', serif",
            margin: "16px 0",
          }}
        >
          {ex.word}
        </div>
        <button
          onClick={speakEx}
          style={{
            padding: "12px 24px",
            background: COLORS.rose,
            color: "white",
            border: "none",
            borderRadius: 14,
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          🔊 Hear it
        </button>
      </div>

      {ex.hint && (
        <div>
          <button
            onClick={() => setShowHint((h) => !h)}
            style={{
              width: "100%",
              padding: 12,
              background: "white",
              border: `1px dashed ${COLORS.border}`,
              borderRadius: 12,
              color: COLORS.muted,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            {showHint ? "Hide Hint" : "💡 Show Hint"}
          </button>
          {showHint && (
            <div
              style={{
                background: COLORS.goldLight,
                borderRadius: 12,
                padding: 14,
                marginTop: 8,
                border: `1px solid ${COLORS.gold}44`,
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: 16,
                  color: COLORS.darkMid,
                  fontFamily: "'Georgia', serif",
                }}
              >
                {ex.hint}
              </p>
            </div>
          )}
        </div>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        <button
          onClick={() => {
            setShowHint(false);
            setExIdx((i) => Math.max(0, i - 1));
          }}
          style={{
            padding: 14,
            background: COLORS.surface,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 12,
            fontWeight: 600,
            cursor: "pointer",
            color: COLORS.muted,
            flex: 0.6,
          }}
        >
          ←
        </button>
        <button
          onClick={complete}
          style={{
            flex: 1,
            padding: 14,
            background: COLORS.rose,
            color: "white",
            border: "none",
            borderRadius: 12,
            fontSize: 15,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          ✓ I practiced this!
        </button>
      </div>

      <div
        style={{
          background: COLORS.surface,
          borderRadius: 12,
          padding: 16,
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <p
          style={{
            margin: "0 0 8px",
            fontSize: 12,
            color: COLORS.muted,
            fontWeight: 600,
          }}
        >
          PRONUNCIATION TIPS FROM ROSEMARY
        </p>
        {[
          "Stand in front of a mirror and watch how your mouth moves",
          "Practice slowly first, then speed up gradually",
          "Record yourself and listen back — you'll improve faster!",
        ].map((tip, i) => (
          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8 }}>
            <span style={{ color: COLORS.rose, fontWeight: 700 }}>•</span>
            <p
              style={{
                margin: 0,
                fontSize: 14,
                color: COLORS.dark,
                lineHeight: 1.6,
              }}
            >
              {tip}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TeacherTab() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm RoseMary, your personal reading and English teacher! 🌹 I'm here to help you learn at your own pace. What would you like to learn today? You can ask me about pronunciation, grammar, vocabulary, or anything else about reading and English!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  useEffect(() => {
    if (chatRef.current)
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    if (
      messages.length > 0 &&
      messages[messages.length - 1].role === "assistant"
    ) {
      speak(messages[messages.length - 1].text, "en-US", 0.9, 1.15);
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", text: userMsg }]);
    setLoading(true);
    try {
      const history = [...messages, { role: "user", text: userMsg }];
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: `You are RoseMary, a warm, patient, and encouraging female AI reading and English teacher. Your students are people who are learning to read, from beginners to advanced. Always be encouraging, never condescending. Give clear, simple explanations. When explaining pronunciation, break words into syllables. Use examples. Keep responses concise (2-4 sentences usually). Always end with an encouraging word or a simple follow-up question to keep them engaged. You speak in a warm, friendly, teacher-like tone.`,
          messages: history.map((m) => ({ role: m.role, content: m.text })),
        }),
      });
      const data = await res.json();
      const reply =
        data.content?.map((c) => c.text || "").join(" ") ||
        "I'm here to help! Please try again.";
      setMessages((m) => [...m, { role: "assistant", text: reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: "I'm having a little trouble right now, but I'm still here for you! Please try again in a moment. 🌹",
        },
      ]);
    }
    setLoading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div
        style={{
          background: COLORS.roseLight,
          padding: "12px 20px",
          borderBottom: `1px solid ${COLORS.border}`,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: COLORS.rose,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
          }}
        >
          🌹
        </div>
        <div>
          <p style={{ margin: 0, fontWeight: 700, color: COLORS.darkMid }}>
            RoseMary — AI Teacher
          </p>
          <p style={{ margin: 0, fontSize: 12, color: COLORS.rose }}>
            ● Online & ready to teach
          </p>
        </div>
      </div>

      <div
        ref={chatRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          minHeight: 300,
          maxHeight: 400,
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 10,
              flexDirection: m.role === "user" ? "row-reverse" : "row",
              alignItems: "flex-end",
            }}
          >
            {m.role === "assistant" && (
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: COLORS.rose,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  flexShrink: 0,
                }}
              >
                🌹
              </div>
            )}
            <div
              style={{
                maxWidth: "78%",
                padding: "12px 16px",
                borderRadius:
                  m.role === "user"
                    ? "18px 18px 4px 18px"
                    : "18px 18px 18px 4px",
                background: m.role === "user" ? COLORS.rose : "white",
                color: m.role === "user" ? "white" : COLORS.dark,
                fontSize: 15,
                lineHeight: 1.7,
                border:
                  m.role === "assistant"
                    ? `1px solid ${COLORS.border}`
                    : "none",
              }}
            >
              {m.text}
              {m.role === "assistant" && (
                <button
                  onClick={() => speak(m.text, "en-US", 0.9, 1.15)}
                  style={{
                    display: "block",
                    marginTop: 8,
                    padding: "4px 10px",
                    background: COLORS.roseLight,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: 8,
                    fontSize: 11,
                    cursor: "pointer",
                    color: COLORS.rose,
                  }}
                >
                  🔊 Replay
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: COLORS.rose,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              🌹
            </div>
            <div
              style={{
                padding: "12px 20px",
                background: "white",
                borderRadius: "18px 18px 18px 4px",
                border: `1px solid ${COLORS.border}`,
              }}
            >
              <div style={{ display: "flex", gap: 6 }}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: COLORS.rose,
                      animation: `bounce 0.6s ${i * 0.15}s infinite`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: 16, borderTop: `1px solid ${COLORS.border}` }}>
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 10,
            flexWrap: "wrap",
          }}
        >
          {[
            "How do I read 'through'?",
            "Teach me vowel sounds",
            "What is a syllable?",
          ].map((s) => (
            <button
              key={s}
              onClick={() => setInput(s)}
              style={{
                padding: "6px 12px",
                background: COLORS.roseLight,
                border: `1px solid ${COLORS.border}`,
                borderRadius: 20,
                fontSize: 12,
                color: COLORS.roseMid,
                cursor: "pointer",
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Ask RoseMary anything..."
            style={{
              flex: 1,
              padding: "12px 16px",
              borderRadius: 14,
              border: `1.5px solid ${COLORS.border}`,
              fontSize: 15,
              outline: "none",
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            style={{
              padding: "12px 18px",
              background: COLORS.rose,
              color: "white",
              border: "none",
              borderRadius: 14,
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 18,
            }}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}

// ── FIXED: Voice tab — mic button now properly toggles start/stop ──
function VoiceTab() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const recogRef = useRef(null);

  const [phraseIdx, setPhraseIdx] = useState(0);
  const phrases = [
    "She sells seashells by the seashore",
    "How much wood would a woodchuck chuck",
    "The rain in Spain stays mainly in the plain",
    "Peter Piper picked a peck of pickled peppers",
  ];

  // ── Start recording ──
  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setErrorMsg(
        "Voice recording requires Chrome or Edge browser. Please switch browsers and try again.",
      );
      return;
    }
    setErrorMsg("");
    setTranscript("");
    setFeedback("");

    const recog = new SR();
    recog.lang = "en-US";
    recog.continuous = false;
    recog.interimResults = false;

    recog.onresult = async (e) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      setListening(false);
      recogRef.current = null;
      await getFeedback(text);
    };

    recog.onerror = (e) => {
      setListening(false);
      recogRef.current = null;
      if (e.error === "not-allowed") {
        setErrorMsg(
          "Microphone access denied. Please allow microphone access in your browser settings and try again.",
        );
      } else if (e.error === "no-speech") {
        setErrorMsg(
          "No speech detected. Make sure your microphone is working and try again.",
        );
      } else {
        setErrorMsg(`Recording error: ${e.error}. Please try again.`);
      }
    };

    recog.onend = () => {
      setListening(false);
      recogRef.current = null;
    };

    recog.start();
    recogRef.current = recog;
    setListening(true);
  };

  // ── Stop recording (called when user taps the button while listening) ──
  const stopListening = () => {
    if (recogRef.current) {
      recogRef.current.stop(); // triggers onend → onresult if speech was captured
      recogRef.current = null;
    }
    setListening(false);
  };

  // ── Toggle: one button for both start and stop ──
  const toggleListening = () => {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const getFeedback = async (text) => {
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 500,
          system:
            "You are RoseMary, a warm English pronunciation coach. The user just read aloud and you received a speech-to-text transcription. Give brief, encouraging feedback on: 1) any words that might be tricky to pronounce correctly (based on the text), 2) one specific pronunciation tip. Keep it under 3 sentences, positive, and end with encouragement. Don't mention that this is a transcription.",
          messages: [
            {
              role: "user",
              content: `The student just said: "${text}". Give brief pronunciation feedback.`,
            },
          ],
        }),
      });
      const data = await res.json();
      const reply =
        data.content?.map((c) => c.text || "").join(" ") ||
        "Great job! Keep practicing!";
      setFeedback(reply);
      speak(reply, "en-US", 0.9, 1.15);
    } catch {
      setFeedback("Great effort! Keep practicing your pronunciation.");
    }
    setLoading(false);
  };

  return (
    <div
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div
        style={{
          background: COLORS.roseLight,
          borderRadius: 20,
          padding: 24,
          textAlign: "center",
          border: `1px solid ${COLORS.border}`,
        }}
      >
        <p
          style={{
            margin: "0 0 8px",
            fontSize: 12,
            color: COLORS.muted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          Practice Reading This Aloud
        </p>
        <p
          style={{
            margin: "0 0 20px",
            fontSize: 22,
            fontWeight: 700,
            color: COLORS.darkMid,
            fontFamily: "'Georgia', serif",
            lineHeight: 1.6,
          }}
        >
          "{phrases[phraseIdx]}"
        </p>
        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={() => speak(phrases[phraseIdx], "en-US", 0.7, 1.15)}
            style={{
              padding: "10px 18px",
              background: "white",
              border: `1.5px solid ${COLORS.border}`,
              borderRadius: 12,
              fontWeight: 600,
              cursor: "pointer",
              color: COLORS.darkMid,
            }}
          >
            🔊 Hear Example
          </button>
          <button
            onClick={() => {
              setPhraseIdx((i) => (i + 1) % phrases.length);
              setTranscript("");
              setFeedback("");
            }}
            style={{
              padding: "10px 18px",
              background: "white",
              border: `1.5px solid ${COLORS.border}`,
              borderRadius: 12,
              fontWeight: 600,
              cursor: "pointer",
              color: COLORS.muted,
            }}
          >
            ↻ New Phrase
          </button>
        </div>
      </div>

      {/* Error message */}
      {errorMsg && (
        <div
          style={{
            background: "#FFF0F0",
            borderRadius: 12,
            padding: 14,
            border: "1px solid #FFB3B3",
          }}
        >
          <p
            style={{ margin: 0, fontSize: 14, color: "#C00", lineHeight: 1.5 }}
          >
            ⚠️ {errorMsg}
          </p>
        </div>
      )}

      {/* Single toggle button */}
      <div style={{ textAlign: "center" }}>
        <button
          onClick={toggleListening}
          style={{
            width: 90,
            height: 90,
            borderRadius: "50%",
            border: "none",
            background: listening ? "#FF4444" : COLORS.rose,
            color: "white",
            fontSize: 36,
            cursor: "pointer",
            transition: "all 0.3s",
            boxShadow: listening
              ? "0 0 0 8px #FF444433, 0 0 0 16px #FF444418"
              : `0 4px 20px ${COLORS.rose}55`,
          }}
        >
          {listening ? "⏹" : "🎤"}
        </button>
        <p
          style={{
            margin: "12px 0 0",
            fontSize: 14,
            fontWeight: 600,
            color: listening ? "#FF4444" : COLORS.muted,
          }}
        >
          {listening ? "🔴 Recording… tap to stop" : "Tap to start recording"}
        </p>
      </div>

      {transcript && (
        <div
          style={{
            background: "white",
            borderRadius: 14,
            padding: 16,
            border: `1px solid ${COLORS.border}`,
          }}
        >
          <p
            style={{
              margin: "0 0 4px",
              fontSize: 11,
              color: COLORS.muted,
              fontWeight: 600,
            }}
          >
            YOU SAID:
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 18,
              color: COLORS.dark,
              fontFamily: "'Georgia', serif",
              lineHeight: 1.7,
            }}
          >
            "{transcript}"
          </p>
        </div>
      )}

      {loading && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 16px",
            background: COLORS.roseLight,
            borderRadius: 12,
          }}
        >
          <div style={{ display: "flex", gap: 5 }}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: COLORS.rose,
                  animation: `bounce 0.6s ${i * 0.15}s infinite`,
                }}
              />
            ))}
          </div>
          <p style={{ margin: 0, color: COLORS.muted, fontSize: 14 }}>
            RoseMary is reviewing your pronunciation…
          </p>
        </div>
      )}

      {feedback && !loading && (
        <div
          style={{
            background: COLORS.goldLight,
            borderRadius: 14,
            padding: 16,
            border: `1px solid ${COLORS.gold}44`,
          }}
        >
          <p
            style={{
              margin: "0 0 4px",
              fontSize: 11,
              color: COLORS.gold,
              fontWeight: 700,
            }}
          >
            ROSEMARY'S FEEDBACK:
          </p>
          <p
            style={{
              margin: "0 0 12px",
              fontSize: 15,
              color: COLORS.darkMid,
              lineHeight: 1.7,
            }}
          >
            {feedback}
          </p>
          <button
            onClick={() => speak(feedback, "en-US", 0.9, 1.15)}
            style={{
              padding: "8px 16px",
              background: "white",
              border: `1px solid ${COLORS.gold}`,
              borderRadius: 10,
              fontSize: 13,
              cursor: "pointer",
              color: COLORS.darkMid,
            }}
          >
            🔊 Replay Feedback
          </button>
        </div>
      )}
    </div>
  );
}

// ── FIXED: Translator — voice button toggles start/stop, with error handling ──
function TranslatorTab() {
  const [inputText, setInputText] = useState("");
  const [fromLang, setFromLang] = useState(LANGUAGES[0]);
  const [toLang, setToLang] = useState(LANGUAGES[1]);
  const [translation, setTranslation] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recogRef = useRef(null);

  const translate = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setTranslation("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 500,
          system: `You are a professional translator. Translate text accurately. If translating to Twi (the Ghanaian dialect), do your best with common phrases and romanized Twi. Return ONLY the translation, nothing else.`,
          messages: [
            {
              role: "user",
              content: `Translate this from ${fromLang.name} to ${toLang.name}: "${inputText}"`,
            },
          ],
        }),
      });
      const data = await res.json();
      const result =
        data.content
          ?.map((c) => c.text || "")
          .join(" ")
          .trim() || "Translation unavailable";
      setTranslation(result);
    } catch {
      setTranslation(
        "Translation service temporarily unavailable. Please try again.",
      );
    }
    setLoading(false);
  };

  // ── Start voice input ──
  const startVoiceInput = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setVoiceError("Voice input requires Chrome or Edge browser.");
      return;
    }
    setVoiceError("");

    const r = new SR();
    r.lang = fromLang.voice;
    r.continuous = false;
    r.interimResults = false;

    r.onresult = (e) => {
      setInputText(e.results[0][0].transcript);
      setListening(false);
      recogRef.current = null;
    };

    r.onerror = (e) => {
      setListening(false);
      recogRef.current = null;
      if (e.error === "not-allowed") {
        setVoiceError(
          "Microphone access denied. Please allow microphone in your browser settings.",
        );
      } else if (e.error === "no-speech") {
        setVoiceError("No speech detected. Please try again.");
      } else {
        setVoiceError(`Voice error: ${e.error}. Please try again.`);
      }
    };

    r.onend = () => {
      setListening(false);
      recogRef.current = null;
    };

    r.start();
    recogRef.current = r;
    setListening(true);
  };

  // ── Stop voice input ──
  const stopVoiceInput = () => {
    if (recogRef.current) {
      recogRef.current.stop();
      recogRef.current = null;
    }
    setListening(false);
  };

  // ── Toggle ──
  const toggleVoice = () => {
    if (listening) {
      stopVoiceInput();
    } else {
      startVoiceInput();
    }
  };

  const swap = () => {
    setFromLang(toLang);
    setToLang(fromLang);
    setTranslation("");
  };

  return (
    <div
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ flex: 1 }}>
          <p
            style={{
              margin: "0 0 4px",
              fontSize: 11,
              color: COLORS.muted,
              fontWeight: 600,
            }}
          >
            FROM
          </p>
          <select
            value={fromLang.code}
            onChange={(e) =>
              setFromLang(LANGUAGES.find((l) => l.code === e.target.value))
            }
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 12,
              border: `1.5px solid ${COLORS.border}`,
              fontSize: 14,
              background: "white",
              color: COLORS.dark,
            }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={swap}
          style={{
            marginTop: 20,
            width: 44,
            height: 44,
            borderRadius: "50%",
            background: COLORS.roseLight,
            border: `1.5px solid ${COLORS.border}`,
            fontSize: 20,
            cursor: "pointer",
          }}
        >
          ⇄
        </button>
        <div style={{ flex: 1 }}>
          <p
            style={{
              margin: "0 0 4px",
              fontSize: 11,
              color: COLORS.muted,
              fontWeight: 600,
            }}
          >
            TO
          </p>
          <select
            value={toLang.code}
            onChange={(e) =>
              setToLang(LANGUAGES.find((l) => l.code === e.target.value))
            }
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 12,
              border: `1.5px solid ${COLORS.border}`,
              fontSize: 14,
              background: "white",
              color: COLORS.dark,
            }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        style={{
          background: COLORS.surface,
          borderRadius: 14,
          padding: 14,
          border: `1.5px solid ${COLORS.border}`,
        }}
      >
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type or speak text to translate..."
          style={{
            width: "100%",
            minHeight: 80,
            border: "none",
            background: "transparent",
            fontSize: 16,
            lineHeight: 1.7,
            outline: "none",
            resize: "vertical",
            color: COLORS.dark,
            boxSizing: "border-box",
          }}
        />

        {/* Voice error inline */}
        {voiceError && (
          <p style={{ margin: "4px 0 8px", fontSize: 13, color: "#C00" }}>
            ⚠️ {voiceError}
          </p>
        )}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          {/* Toggle mic button */}
          <button
            onClick={toggleVoice}
            style={{
              padding: "8px 14px",
              background: listening ? "#FF4444" : COLORS.roseLight,
              border: `1px solid ${listening ? "#FF4444" : COLORS.border}`,
              borderRadius: 10,
              cursor: "pointer",
              fontSize: 14,
              color: listening ? "white" : COLORS.rose,
              fontWeight: 600,
              transition: "all 0.2s",
              boxShadow: listening ? "0 0 0 4px #FF444422" : "none",
            }}
          >
            {listening ? "⏹ Stop" : "🎤 Speak"}
          </button>
          <button
            onClick={() => speak(inputText, fromLang.voice, 0.8, 1.15)}
            disabled={!inputText}
            style={{
              padding: "8px 14px",
              background: COLORS.roseLight,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 10,
              cursor: "pointer",
              fontSize: 14,
              color: COLORS.rose,
            }}
          >
            🔊
          </button>
        </div>

        {/* Live indicator when recording */}
        {listening && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 8,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#FF4444",
                animation: "pulse 0.8s infinite",
              }}
            />
            <span style={{ fontSize: 13, color: "#FF4444", fontWeight: 600 }}>
              Listening in {fromLang.name}… tap Stop when done
            </span>
          </div>
        )}
      </div>

      <button
        onClick={translate}
        disabled={!inputText.trim() || loading}
        style={{
          padding: 14,
          background: loading ? COLORS.muted : COLORS.rose,
          color: "white",
          border: "none",
          borderRadius: 14,
          fontSize: 16,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        {loading ? "🔄 Translating..." : "Translate →"}
      </button>

      {translation && (
        <div
          style={{
            background: COLORS.roseLight,
            borderRadius: 14,
            padding: 20,
            border: `1.5px solid ${COLORS.border}`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: COLORS.rose,
                textTransform: "uppercase",
              }}
            >
              {toLang.name} Translation
            </span>
            <button
              onClick={() => speak(translation, toLang.voice, 0.8, 1.15)}
              style={{
                padding: "6px 14px",
                background: COLORS.rose,
                color: "white",
                border: "none",
                borderRadius: 10,
                fontWeight: 700,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              🔊 Listen
            </button>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: 20,
              lineHeight: 1.8,
              color: COLORS.darkMid,
              fontFamily: "'Georgia', serif",
            }}
          >
            {translation}
          </p>
        </div>
      )}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {[
          "Hello, how are you?",
          "Thank you very much",
          "Please help me",
          "I don't understand",
        ].map((p) => (
          <button
            key={p}
            onClick={() => setInputText(p)}
            style={{
              padding: "7px 13px",
              background: "white",
              border: `1px solid ${COLORS.border}`,
              borderRadius: 20,
              fontSize: 12,
              color: COLORS.muted,
              cursor: "pointer",
            }}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function RoseMary() {
  const [tab, setTab] = useState("reader");
  const [globalSpeaking, setGlobalSpeaking] = useState(false);

  const rosemarySpeak = useCallback(async (text) => {
    setGlobalSpeaking(true);
    const utt = await speak(text, "en-US", 0.9, 1.15);
    if (utt) utt.onend = () => setGlobalSpeaking(false);
    else setGlobalSpeaking(false);
  }, []);

  useEffect(() => {
    ensureVoices();
    const t = setTimeout(
      () =>
        rosemarySpeak(
          "Hello! I'm RoseMary, your personal reading assistant. I'm here to help you learn to read and speak English with confidence. Let's get started!",
        ),
      800,
    );
    return () => clearTimeout(t);
  }, []);

  const tabs = [
    { id: "reader", icon: "📖", label: "Reader" },
    { id: "screen", icon: "🖥️", label: "Screen" },
    { id: "lessons", icon: "🎓", label: "Lessons" },
    { id: "exercises", icon: "💪", label: "Practice" },
    { id: "teacher", icon: "🌹", label: "RoseMary" },
    { id: "voice", icon: "🎤", label: "Voice" },
    { id: "translate", icon: "🌍", label: "Translate" },
  ];

  return (
    <div
      style={{
        maxWidth: 480,
        margin: "0 auto",
        background: COLORS.surface,
        minHeight: "100vh",
        fontFamily: "'Helvetica Neue', Arial, sans-serif",
        color: COLORS.dark,
      }}
    >
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.8)} }
        @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        * { box-sizing: border-box; }
        input:focus, textarea:focus, select:focus { border-color: ${COLORS.rose} !important; }
        button:hover { opacity: 0.9; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 4px; }
      `}</style>

      <div
        style={{
          background: `linear-gradient(135deg, ${COLORS.darkMid} 0%, ${COLORS.dark} 100%)`,
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          gap: 14,
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <RoseMaryAvatar speaking={globalSpeaking} size={50} />
        <div style={{ flex: 1 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 800,
              color: "white",
              letterSpacing: -0.5,
            }}
          >
            RoseMary
          </h1>
          <p style={{ margin: 0, fontSize: 12, color: COLORS.rose }}>
            Your AI Reading Companion
          </p>
        </div>
        <button
          onClick={() =>
            rosemarySpeak(
              "I'm RoseMary! I can read text for you, help you learn to read English, practice pronunciation, and translate between languages. Which feature would you like to explore?",
            )
          }
          style={{
            background: COLORS.rose + "22",
            border: `1px solid ${COLORS.rose}44`,
            borderRadius: 10,
            color: COLORS.rose,
            padding: "8px 12px",
            cursor: "pointer",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          💬 Help
        </button>
      </div>

      <div style={{ minHeight: "calc(100vh - 140px)", overflowY: "auto" }}>
        {tab === "reader" && <TTSTab rosemarySpeak={rosemarySpeak} />}
        {tab === "screen" && <ScreenReaderTab rosemarySpeak={rosemarySpeak} />}
        {tab === "lessons" && <LessonsTab rosemarySpeak={rosemarySpeak} />}
        {tab === "exercises" && <ExercisesTab />}
        {tab === "teacher" && <TeacherTab />}
        {tab === "voice" && <VoiceTab />}
        {tab === "translate" && <TranslatorTab />}
      </div>

      <div
        style={{
          position: "sticky",
          bottom: 0,
          background: "white",
          borderTop: `1px solid ${COLORS.border}`,
          display: "flex",
          boxShadow: "0 -4px 20px rgba(0,0,0,0.08)",
        }}
      >
        {tabs.map((t) => (
          <NavButton
            key={t.id}
            icon={t.icon}
            label={t.label}
            active={tab === t.id}
            onClick={() => setTab(t.id)}
          />
        ))}
      </div>
    </div>
  );
}
