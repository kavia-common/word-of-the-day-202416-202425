import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

/**
 * In this beginner-friendly app, we keep data local (no login required).
 * If a backend is introduced later, the same UI can fetch from:
 * - REACT_APP_API_BASE / REACT_APP_BACKEND_URL
 */

/**
 * @typedef {Object} WordEntry
 * @property {string} id Stable unique id
 * @property {string} date ISO date string (YYYY-MM-DD)
 * @property {string} word
 * @property {string} partOfSpeech
 * @property {string} pronunciation IPA-style text (display only)
 * @property {string} meaning
 * @property {string} example
 * @property {string[]} synonyms
 */

/** Local, deterministic dataset for a “Word of the Day” experience. */
const WORD_BANK = /** @type {WordEntry[]} */ ([
  {
    id: "1",
    date: "2026-01-20",
    word: "Serendipity",
    partOfSpeech: "noun",
    pronunciation: "/ˌserənˈdipədē/",
    meaning:
      "The occurrence of events by chance in a happy or beneficial way.",
    example:
      "By pure serendipity, she found the exact book she needed on the first shelf.",
    synonyms: ["fortunate chance", "happy accident", "luck"]
  },
  {
    id: "2",
    date: "2026-01-19",
    word: "Luminous",
    partOfSpeech: "adjective",
    pronunciation: "/ˈlo͞omənəs/",
    meaning: "Emitting or reflecting light; bright or shining.",
    example: "The moon painted a luminous path across the lake.",
    synonyms: ["radiant", "glowing", "bright"]
  },
  {
    id: "3",
    date: "2026-01-18",
    word: "Pragmatic",
    partOfSpeech: "adjective",
    pronunciation: "/praɡˈmadik/",
    meaning: "Dealing with things sensibly and realistically.",
    example:
      "They took a pragmatic approach, fixing the biggest problems first.",
    synonyms: ["practical", "realistic", "sensible"]
  },
  {
    id: "4",
    date: "2026-01-17",
    word: "Eloquent",
    partOfSpeech: "adjective",
    pronunciation: "/ˈeləkwənt/",
    meaning: "Fluent or persuasive in speaking or writing.",
    example:
      "Her eloquent explanation made a complex idea feel simple and clear.",
    synonyms: ["expressive", "articulate", "persuasive"]
  },
  {
    id: "5",
    date: "2026-01-16",
    word: "Resilient",
    partOfSpeech: "adjective",
    pronunciation: "/rəˈzilyənt/",
    meaning: "Able to recover quickly from difficult conditions.",
    example:
      "The resilient community rebuilt stronger after the storm.",
    synonyms: ["tough", "adaptable", "hardy"]
  },
  {
    id: "6",
    date: "2026-01-15",
    word: "Brevity",
    partOfSpeech: "noun",
    pronunciation: "/ˈbrevədē/",
    meaning: "Concise and exact use of words; shortness of duration.",
    example:
      "He valued brevity, keeping his updates short but informative.",
    synonyms: ["conciseness", "succinctness", "shortness"]
  }
]);

function formatLongDate(isoDate) {
  const d = new Date(`${isoDate}T00:00:00`);
  // Avoid locale surprises while still looking nice.
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function clampIndex(idx, length) {
  if (length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, idx));
}

/**
 * PUBLIC_INTERFACE
 * App entrypoint for the Word of the Day frontend.
 * Renders: header, today's word details, pronunciation with play button,
 * usage example, and browsing/search for previous words.
 */
function App() {
  const [theme, setTheme] = useState("light");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const [ttsStatus, setTtsStatus] = useState(
    /** @type {"idle" | "playing" | "unsupported" | "error"} */ ("idle")
  );
  const lastSpokenKeyRef = useRef("");

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const sortedWords = useMemo(() => {
    // Newest first (date desc)
    return [...WORD_BANK].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, []);

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedWords;
    return sortedWords.filter((w) => {
      const blob = `${w.word} ${w.meaning} ${w.example} ${w.partOfSpeech} ${w.date} ${w.synonyms.join(
        " "
      )}`.toLowerCase();
      return blob.includes(q);
    });
  }, [query, sortedWords]);

  const selectedWord = useMemo(() => {
    const preferredId = selectedId ?? sortedWords[0]?.id ?? null;
    return sortedWords.find((w) => w.id === preferredId) ?? sortedWords[0] ?? null;
  }, [selectedId, sortedWords]);

  const selectedIndexInFiltered = useMemo(() => {
    if (!selectedWord) return -1;
    return filteredWords.findIndex((w) => w.id === selectedWord.id);
  }, [filteredWords, selectedWord]);

  // Ensure selected stays valid when filtering/searching
  useEffect(() => {
    if (!selectedWord) return;
    const existsInFiltered = filteredWords.some((w) => w.id === selectedWord.id);
    if (!existsInFiltered) {
      setSelectedId(filteredWords[0]?.id ?? null);
    }
  }, [filteredWords, selectedWord]);

  // Stop any ongoing speech when switching word
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setTtsStatus((s) => (s === "playing" ? "idle" : s));
    lastSpokenKeyRef.current = "";
  }, [selectedWord?.id]);

  // PUBLIC_INTERFACE
  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"));
  };

  function goPrev() {
    if (!filteredWords.length || !selectedWord) return;
    const idx = filteredWords.findIndex((w) => w.id === selectedWord.id);
    const nextIdx = clampIndex(idx + 1, filteredWords.length); // older (down the list)
    setSelectedId(filteredWords[nextIdx]?.id ?? selectedWord.id);
  }

  function goNext() {
    if (!filteredWords.length || !selectedWord) return;
    const idx = filteredWords.findIndex((w) => w.id === selectedWord.id);
    const nextIdx = clampIndex(idx - 1, filteredWords.length); // newer (up the list)
    setSelectedId(filteredWords[nextIdx]?.id ?? selectedWord.id);
  }

  function canGoPrev() {
    if (!filteredWords.length || !selectedWord) return false;
    const idx = filteredWords.findIndex((w) => w.id === selectedWord.id);
    return idx >= 0 && idx < filteredWords.length - 1;
  }

  function canGoNext() {
    if (!filteredWords.length || !selectedWord) return false;
    const idx = filteredWords.findIndex((w) => w.id === selectedWord.id);
    return idx > 0;
  }

  async function playPronunciation(entry) {
    if (!entry) return;

    // Prefer built-in Web Speech API to avoid dependencies.
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setTtsStatus("unsupported");
      return;
    }

    try {
      const key = `${entry.word}:${entry.pronunciation}:${entry.id}`;
      // Toggle behavior: if same word requested while playing, stop.
      if (ttsStatus === "playing" && lastSpokenKeyRef.current === key) {
        window.speechSynthesis.cancel();
        setTtsStatus("idle");
        lastSpokenKeyRef.current = "";
        return;
      }

      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(entry.word);
      utter.rate = 0.95;
      utter.pitch = 1.0;

      utter.onstart = () => {
        lastSpokenKeyRef.current = key;
        setTtsStatus("playing");
      };
      utter.onend = () => {
        setTtsStatus("idle");
        lastSpokenKeyRef.current = "";
      };
      utter.onerror = () => {
        setTtsStatus("error");
        lastSpokenKeyRef.current = "";
      };

      window.speechSynthesis.speak(utter);
    } catch (_e) {
      setTtsStatus("error");
      lastSpokenKeyRef.current = "";
    }
  }

  const isToday = useMemo(() => {
    if (!selectedWord) return false;
    return selectedWord.id === sortedWords[0]?.id;
  }, [selectedWord, sortedWords]);

  return (
    <div className="App">
      <header className="appHeader">
        <div className="headerLeft">
          <div className="brandMark" aria-hidden="true">
            WoD
          </div>
          <div className="brandText">
            <div className="brandTitle">Word of the Day</div>
            <div className="brandSubtitle">
              Learn one new word each day — meaning, pronunciation, and usage.
            </div>
          </div>
        </div>

        <div className="headerRight">
          <div className="envPill" title="App environment">
            {process.env.REACT_APP_NODE_ENV || "development"}
          </div>

          <button
            className="btn btnGhost"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            type="button"
          >
            {theme === "light" ? "Dark mode" : "Light mode"}
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="card mainCard" aria-label="Word details">
          {!selectedWord ? (
            <div className="emptyState">
              <div className="emptyTitle">No words available</div>
              <div className="emptyText">
                Add word entries to the local word bank to get started.
              </div>
            </div>
          ) : (
            <>
              <div className="metaRow">
                <div className="metaLeft">
                  <span className="datePill">{formatLongDate(selectedWord.date)}</span>
                  {isToday ? <span className="todayPill">Today</span> : null}
                </div>

                <div className="metaRight">
                  <button
                    className="btn btnSmall"
                    type="button"
                    onClick={goNext}
                    disabled={!canGoNext()}
                    aria-disabled={!canGoNext()}
                  >
                    Newer
                  </button>
                  <button
                    className="btn btnSmall"
                    type="button"
                    onClick={goPrev}
                    disabled={!canGoPrev()}
                    aria-disabled={!canGoPrev()}
                  >
                    Older
                  </button>
                </div>
              </div>

              <div className="wordRow">
                <div className="wordBlock">
                  <div className="word">{selectedWord.word}</div>
                  <div className="pos">{selectedWord.partOfSpeech}</div>
                </div>

                <div className="pronounceBlock">
                  <div className="pronounceText">
                    <span className="ipa" aria-label="Pronunciation">
                      {selectedWord.pronunciation}
                    </span>
                    <span className="ttsHint">
                      {ttsStatus === "unsupported"
                        ? "Audio not supported"
                        : ttsStatus === "error"
                          ? "Audio error"
                          : ttsStatus === "playing"
                            ? "Playing…"
                            : "Tap to listen"}
                    </span>
                  </div>
                  <button
                    className="btn btnPrimary"
                    type="button"
                    onClick={() => playPronunciation(selectedWord)}
                    aria-label={
                      ttsStatus === "playing"
                        ? "Stop pronunciation"
                        : "Play pronunciation"
                    }
                  >
                    {ttsStatus === "playing" ? "Stop" : "Play"}
                  </button>
                </div>
              </div>

              <div className="contentGrid">
                <div className="panel">
                  <div className="panelTitle">Meaning</div>
                  <p className="panelText">{selectedWord.meaning}</p>
                </div>

                <div className="panel">
                  <div className="panelTitle">Example</div>
                  <blockquote className="exampleQuote">
                    “{selectedWord.example}”
                  </blockquote>
                </div>

                <div className="panel">
                  <div className="panelTitle">Synonyms</div>
                  <div className="chipRow" role="list" aria-label="Synonyms">
                    {selectedWord.synonyms.map((s) => (
                      <span className="chip" role="listitem" key={s}>
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="footerNote">
                Tip: Use search to find words by meaning, example, or date.
              </div>
            </>
          )}
        </section>

        <aside className="card sideCard" aria-label="Browse previous words">
          <div className="sideHeader">
            <div className="sideTitle">Browse</div>
            <div className="sideSubtitle">
              {filteredWords.length} {filteredWords.length === 1 ? "entry" : "entries"}
            </div>
          </div>

          <div className="searchBox">
            <label className="srOnly" htmlFor="search">
              Search words
            </label>
            <input
              id="search"
              className="searchInput"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by word, meaning, example…"
              inputMode="search"
              autoComplete="off"
            />
            {query ? (
              <button
                className="btn btnGhost btnSmall"
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                Clear
              </button>
            ) : null}
          </div>

          <div className="list" role="list">
            {filteredWords.length === 0 ? (
              <div className="emptyList">
                <div className="emptyTitle">No matches</div>
                <div className="emptyText">Try a different search term.</div>
              </div>
            ) : (
              filteredWords.map((entry) => {
                const active = selectedWord?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    className={`listItem ${active ? "active" : ""}`}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    aria-current={active ? "true" : "false"}
                  >
                    <div className="listItemTop">
                      <span className="listWord">{entry.word}</span>
                      <span className="listDate">{entry.date}</span>
                    </div>
                    <div className="listMeaning">{entry.meaning}</div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </main>

      <footer className="appFooter">
        <div className="footerInner">
          <span className="footerLabel">No login required.</span>
          <span className="footerDot" aria-hidden="true">
            •
          </span>
          <span className="footerLabel">Data is local for this starter.</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
