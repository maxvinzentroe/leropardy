/* Jeopardy – Live Sync über Firebase Realtime
   - Host erstellt Raum, sieht Lösungen, bewertet
   - Bis zu 4 Spieler (P1–P4) treten bei
   - Lobby mit Live-Spielerliste
   - Buzz-System bei falscher Antwort
   - Punkte & Runden synchron
*/

// ==== Firebase initialisieren ====
const firebaseConfig = {
  apiKey: "AIzaSyDbOsJUsLSpW9UA1q44-4JEL3bSHzOlKVo",
  authDomain: "lerokes-e4388.firebaseapp.com",
  databaseURL: "https://lerokes-e4388-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "lerokes-e4388",
  storageBucket: "lerokes-e4388.appspot.com",
  messagingSenderId: "757479712267",
  appId: "1:757479712267:web:2c3c2d253b24f23fc1890e",
  measurementId: "G-MHDJJYEK4S"
};
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
firebase.auth().signInAnonymously().catch(console.error);

// ==== Firebase Refs ====
const db = firebase.database();
const roomRefs = (code) => {
  const base = db.ref("rooms").child(code);
  return {
    base,
    lobby: base.child("lobby").child("players"),
    state: base.child("state"),
    events: base.child("events")
  };
};

// ==== Hilfen & Defaults ====
const ROLE_TO_INDEX = { Host: 0, P1: 1, P2: 2, P3: 3, P4: 4 };
const uid = () => Math.random().toString(36).slice(2, 10);
const makeEmptyUsed = () =>
  [...Array(2)].map(() => [...Array(5)].map(() => Array(5).fill(false)));

const defaultState = (hostName = "Host") => ({
  started: false,
  players: [
    { name: hostName, score: 0, isHost: true },
    { name: "P1", score: 0 },
    { name: "P2", score: 0 },
    { name: "P3", score: 0 },
    { name: "P4", score: 0 }
  ],
  round: 0,
  used: makeEmptyUsed(),
  modal: null,
  answering: 1,
  timer: 60,
  phase: "idle",
  buzzered: null,
  buzzStartTs: null // Zeitstempel Buzz-Phase
});

function App() {
  const [session, setSession] = React.useState(null);
  const [room, setRoom] = React.useState(null);
  const [state, setState] = React.useState(null);
  const [lobby, setLobby] = React.useState([]);

  // ==== Firebase Listener ====
  React.useEffect(() => {
    if (!room) return;
    const { lobby: lobbyRef, state: stateRef, events: eventsRef } = roomRefs(room.code);

    lobbyRef.on("value", (snap) => {
      const list = [];
      snap.forEach((ch) => {
        const v = ch.val();
        if (v) list.push(v);
      });
      setLobby(list);
    });

    stateRef.on("value", (snap) => {
      if (snap.exists()) setState(snap.val());
      else setState(null);
    });

    // Host verarbeitet Buzz-Events
    if (session?.role === "Host") {
      eventsRef.limitToLast(1).on("child_added", async (s) => {
        const ev = s.val();
        if (!ev || ev.type !== "BUZZ") return;

        await stateRef.transaction((curr) => {
          if (!curr || curr.phase !== "buzz" || curr.buzzered !== null) return;
          if (ev.ts < (curr.buzzStartTs || 0)) return; // nur neue Events
          const original = curr.modal?.originalAnswering;
          if (ev.playerIdx === original) return;
          if (ev.playerIdx === 0) return; // Host blockieren
          return { ...curr, buzzered: ev.playerIdx, answering: ev.playerIdx };
        });
      });
    }

    return () => {
      lobbyRef.off();
      stateRef.off();
      eventsRef.off();
    };
  }, [room?.code, session?.role]);

  // ==== Login / Raumbeitritt ====
  const handleJoin = async ({ mode, code, name, role }) => {
    const clientId = uid();
    const refs = roomRefs(code);
    setRoom({ code });
    const me = { clientId, name: name || role || "Player", role };
    const meRef = refs.lobby.child(clientId);
    await meRef.set(me);
    meRef.onDisconnect().remove();
    setSession(me);
    if (mode === "create" && role === "Host") {
      await refs.state.set(defaultState(name || "Host"));
    }
  };

  // ==== Host-Funktionen ====
  const isHost = session?.role === "Host";
  const refs = room ? roomRefs(room.code) : null;
  const writeState = async (next) => {
    if (!isHost || !refs) return;
    await refs.state.set(next);
  };

  const startGame = async () => {
    if (!isHost || !state) return;
    const names = { Host: state.players[0].name, P1: "P1", P2: "P2", P3: "P3", P4: "P4" };
    lobby.forEach((p) => {
      if (p.role === "Host") names.Host = p.name || "Host";
      if (p.role === "P1") names.P1 = p.name || "P1";
      if (p.role === "P2") names.P2 = p.name || "P2";
      if (p.role === "P3") names.P3 = p.name || "P3";
      if (p.role === "P4") names.P4 = p.name || "P4";
    });
    await writeState({
      ...state,
      started: true,
      players: [
        { ...state.players[0], name: names.Host, isHost: true },
        { ...state.players[1], name: names.P1 },
        { ...state.players[2], name: names.P2 },
        { ...state.players[3], name: names.P3 },
        { ...state.players[4], name: names.P4 }
      ]
    });
  };

  const markUsed = (curr) => {
    const copy = curr.used.map((r) => r.map((c) => c.map((v) => v)));
    copy[curr.round][curr.modal.catIdx][curr.modal.qIdx] = true;
    return copy;
  };

  const openQuestion = async (catIdx, qIdx) => {
    if (!isHost || !state) return;
    if (state.used[state.round][catIdx][qIdx]) return;
    await writeState({
      ...state,
      modal: { catIdx, qIdx, originalAnswering: state.answering },
      answering: state.answering,
      timer: 60,
      phase: "answer",
      buzzered: null,
      buzzStartTs: null
    });
    startTimerLoop();
  };

  const handleJudge = async (correct) => {
    if (!isHost || !state || !state.modal) return;
    const pts = QUIZ_ROUNDS[state.round].points[state.modal.qIdx];
    const players = state.players.map((p) => ({ ...p }));
    if (correct) {
      players[state.answering].score += pts;
      await writeState({
        ...state,
        players,
        used: markUsed(state),
        modal: null,
        phase: "idle",
        buzzered: null
      });
    } else {
      // BUZZ FIX: alte Events löschen, Zeitstempel setzen
      await refs.events.set(null);
      const next = {
        ...state,
        phase: "buzz",
        buzzered: null,
        answering: null,
        buzzStartTs: Date.now(),
        modal: {
          ...state.modal,
          originalAnswering: state.modal.originalAnswering ?? state.answering
        }
      };
      await writeState(next);
      setTimeout(async () => {
        const snap = await refs.state.get();
        const curr = snap.val();
        if (curr && curr.phase === "buzz" && curr.buzzered === null) {
          await writeState({ ...curr, modal: null, phase: "idle", buzzered: null, answering: null });
        }
      }, 10000);
    }
  };

  const handleJudgeBuzzer = async (correct) => {
    if (!isHost || !state || !state.modal) return;
    const half = Math.floor(QUIZ_ROUNDS[state.round].points[state.modal.qIdx] / 2);
    const players = state.players.map(p => ({ ...p }));
    if (correct) players[state.answering].score += half;
    await writeState({
      ...state,
      players,
      used: markUsed(state),
      modal: null,
      phase: "idle",
      buzzered: null,
      answering: null
    });
  };

  const nextRound = async () => { if (isHost && state?.round === 0) await writeState({ ...state, round: 1 }); };
  const resetGame = async () => { if (isHost) await writeState(defaultState(state.players[0].name)); };

  function startTimerLoop() {
    if (!isHost || !refs) return;
    const sRef = refs.state;
    const tick = async () => {
      const snap = await sRef.get();
      const curr = snap.val();
      if (!curr || !curr.modal || curr.phase !== "answer" || curr.timer <= 0) return;
      await sRef.update({ timer: curr.timer - 1 });
      setTimeout(tick, 1000);
    };
    setTimeout(tick, 1000);
  }

  const sendBuzz = async (playerIdx) => {
    if (!refs) return;
    await refs.events.push({ type: "BUZZ", playerIdx, ts: Date.now() });
  };

  const meIdx = session ? ROLE_TO_INDEX[session.role] : null;
  const hostView = session?.role === "Host";
  const canOpen = hostView && state?.started;
  const canBuzz =
    !hostView &&
    state &&
    state.phase === "buzz" &&
    meIdx !== state.modal?.originalAnswering &&
    state.buzzered === null;

  // ==== RENDER ====
  return (
    <div className="wrap">
      <h1>Jeopardy Quiz – Live</h1>

      {/* LOGIN */}
      {!session && (
        <div className="card" style={{ maxWidth: 600, margin: "20px auto" }}>
          <h2>Beitreten</h2>
          <LoginJoin onSubmit={handleJoin} />
          <div className="muted" style={{ marginTop: 8 }}>
            Host erstellt den Raumcode und startet das Spiel.
          </div>
        </div>
      )}

      {/* LOBBY */}
      {session && state && !state.started && (
        <div className="card" style={{ maxWidth: 900, margin: "20px auto" }}>
          <h2>
            Lobby – Room <span className="badge">{room.code}</span>
          </h2>
          <div className="list" style={{ margin: "8px 0 12px" }}>
            {lobby.map((p) => (
              <span className="tag" key={p.clientId}>
                {p.name} <span className="muted">({p.role})</span>
              </span>
            ))}
          </div>
          {hostView ? (
            <button className="btn" onClick={startGame}>
              Spiel starten
            </button>
          ) : (
            <div className="muted">Warte bis der Host startet…</div>
          )}
        </div>
      )}

      {/* SPIEL */}
      {session && state && state.started && (
        <>
          {/* Topbar */}
          <div className="topbar">
            <span className="pill">
              Room <b>{room.code}</b>
            </span>
            <span className="pill">
              Du: <b>{session.name}</b> ({session.role})
            </span>
            {hostView && (
              <>
                <button className="btn" onClick={nextRound} disabled={state.round === 1}>
                  Zur 2. Runde
                </button>
                <button className="btn btn-danger" onClick={resetGame}>
                  Reset
                </button>
              </>
            )}
          </div>

          {/* Board */}
          <div className="board">
            {QUIZ_ROUNDS[state.round].questions.map((cat, i) => (
              <div className="cat" key={"cat" + i}>
                {cat.category}
              </div>
            ))}
            {QUIZ_ROUNDS[state.round].points.map((_, qIdx) =>
              QUIZ_ROUNDS[state.round].questions.map((cat, catIdx) => {
                const isUsed = state.used[state.round][catIdx][qIdx];
                return (
                  <div
                    key={`${catIdx}-${qIdx}`}
                    className={"cell" + (isUsed ? " used" : "")}
                    onClick={() => canOpen && openQuestion(catIdx, qIdx)}
                    title={canOpen ? "Frage öffnen" : "Nur Host kann öffnen"}
                  >
                    {isUsed ? "" : QUIZ_ROUNDS[state.round].points[qIdx]}
                  </div>
                );
              })
            )}
          </div>

          {/* Scores */}
          <div className="scoreboard">
            {state.players.map((p, i) => (
              <div className="score" key={i}>
                <div style={{ fontWeight: 700, fontSize: "1.06em" }}>
                  {p.name}
                  {p.isHost ? " (Host)" : ""}
                </div>
                <div style={{ fontSize: "1.9em", margin: "6px 0" }}>
                  {p.score}
                </div>
                <div className="small">Spieler #{i}</div>
              </div>
            ))}
          </div>

          {/* Modal */}
          {state.modal && (
            <div className="modal">
              <div className="box">
                <div className="timer">⏰ {state.timer}s</div>
                <div style={{ fontSize: "1.05em", marginBottom: 8 }}>
                  <b>{QUIZ_ROUNDS[state.round].questions[state.modal.catIdx].category}</b>
                  <div className="small">
                    Wert: {QUIZ_ROUNDS[state.round].points[state.modal.qIdx]}
                  </div>
                </div>

                {/* Frage */}
                <div style={{ marginBottom: 14, fontWeight: 700 }}>
                  {QUIZ_ROUNDS[state.round].questions[state.modal.catIdx].qs[state.modal.qIdx].q}
                </div>

                {/* Host Controls */}
                {hostView && (
                  <div>
                    <div className="small" style={{ marginBottom: 6 }}>
                      Antwort von:{" "}
                      <b>
                        {state.answering != null
                          ? state.players[state.answering]?.name
                          : "—"}
                      </b>
                    </div>
                    <div className="muted" style={{ marginBottom: 10 }}>
                      ✔ Richtige Antwort:{" "}
                      <b>
                        {QUIZ_ROUNDS[state.round].questions[state.modal.catIdx].qs[state.modal.qIdx].a}
                      </b>
                    </div>

                    {state.phase === "answer" && (
                      <>
                        <button className="btn" onClick={() => handleJudge(true)}>Richtig</button>
                        <button className="btn btn-warn" onClick={() => handleJudge(false)}>Falsch (Buzzer frei)</button>
                      </>
                    )}

                    {state.phase === "buzz" && (
                      <>
                        <div className="small" style={{ marginBottom: 8 }}>
                          {state.buzzered === null
                            ? "Warten auf Buzzer…"
                            : state.answering != null && state.players[state.answering]
                              ? `${state.players[state.answering].name} hat gebuzzert!`
                              : "Es wurde gebuzzert!"}
                        </div>
                        <button className="btn" disabled={state.buzzered === null} onClick={() => handleJudgeBuzzer(true)}>
                          Buzzer: Richtig (+½)
                        </button>
                        <button className="btn btn-warn" disabled={state.buzzered === null} onClick={() => handleJudgeBuzzer(false)}>
                          Buzzer: Falsch
                        </button>
                      </>
                    )}

                    <div style={{ marginTop: 14 }}>
                      <button className="btn btn-ghost" onClick={() => writeState({ ...state, modal: null, phase: "idle" })}>
                        Schließen
                      </button>
                    </div>
                  </div>
                )}

                {/* Spieler-Ansicht */}
                {!hostView && (
                  <div className="buzzer">
                    {state.phase === "answer" && (
                      <div className="small">Host bewertet die erste Antwort…</div>
                    )}
                    {state.phase === "buzz" && (
                      <>
                        <div className="small" style={{ marginBottom: 8 }}>
                          Falsch! Jetzt schnell buzzern!
                        </div>
                        <button className="btn btn-warn" disabled={!canBuzz} onClick={() => sendBuzz(meIdx)}>
                          {canBuzz ? "BUZZER" : state.buzzered === null ? "Warten…" : "Zu spät"}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ==== Login/Lobby Formular ====
function LoginJoin({ onSubmit }) {
  const [mode, setMode] = React.useState("create");
  const [code, setCode] = React.useState(() => Math.random().toString(36).slice(2, 6).toUpperCase());
  const [name, setName] = React.useState("Host");
  const [role, setRole] = React.useState("Host");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ mode, code: code.trim().toUpperCase(), name: name.trim(), role });
      }}
    >
      <div className="grid" style={{ gridTemplateColumns: "1fr" }}>
        <label>
          <div>Modus</div>
          <select
            className="select"
            value={mode}
            onChange={(e) => {
              const m = e.target.value;
              setMode(m);
              setRole(m === "create" ? "Host" : "P1");
              setName(m === "create" ? "Host" : "");
            }}
          >
            <option value="create">Raum erstellen (Host)</option>
            <option value="join">Raum beitreten (Spieler)</option>
          </select>
        </label>

        <label>
          <div>Room-Code</div>
          <input className="input" value={code} onChange={(e) => setCode(e.target.value)} />
        </label>

        <label>
          <div>{mode === "create" ? "Dein Name (Host)" : "Dein Name (Spieler)"}</div>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={mode === "create" ? "Host" : "Spielername"} />
        </label>

        {mode === "join" && (
          <label>
            <div>Rolle</div>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option>P1</option>
              <option>P2</option>
              <option>P3</option>
              <option>P4</option>
            </select>
          </label>
        )}

        <button className="btn" type="submit">
          {mode === "create" ? "Raum erstellen" : "Beitreten"}
        </button>
      </div>
    </form>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
