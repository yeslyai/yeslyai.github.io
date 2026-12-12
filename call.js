// Yesly demo call: Kevin, Yesly's own AI, phones you and sells you Yesly. Speak (your browser turns speech
// into text) or tap a reply. Kevin's voice is pre-recorded in the locked voice (audio/<line>.mp3, listed in
// audio/index.json); until every line is recorded the captions run without sound. Nothing is dialled or saved.
(() => {
  const L = window.YESLY_LINES || {};
  const root = document.querySelector("[data-call]");
  if (!root) return;
  const el = name => root.querySelector("[data-" + name + "]");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wave = el("wave"), caps = el("captions"), replies = el("replies"), state = el("state"), timer = el("timer");
  const bars = Array.from({length: 36}, () => wave.appendChild(document.createElement("i")));
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const audio = new Audio();
  audio.preload = "auto";
  let run = 0, seconds = 0, clock = null, stage = "greet", pardons = 0, used = new Set();
  let rec = null, micOff = !SR, autoMic = true, talking = false, voiceOn = false;
  let ctx = null, analyser = null, freq = null;

  // Voice only when every line has a recording made from its current words.
  fetch("audio/index.json", {cache: "no-cache"}).then(r => r.ok ? r.json() : {}).then(index => {
    voiceOn = Object.keys(L).every(k => index[k] === L[k]);
  }).catch(() => {});

  // What each of Kevin's lines leads to: the next stage, or the end of the call.
  const NEXT = {greet: "greet", intro: "intro", pitch: "pitch", pain: "close", price: "close", push: "objection",
                pushPrice: "close2", pushTime: "callback"};
  const END = {yes: "won", byeNo: "lost", noPermission: "lost", callbackBye: "callback", stop: "dnc"};
  // Each stage: tap-to-reply chips, and which line answers each kind of reply ("_" = anything else).
  const FLOW = {
    greet: {chips: ["Yes, speaking", "Who's this?"], on: {stop: "stop", _: "intro"}},
    intro: {chips: ["Sure, go ahead", "Are you a robot?", "No thanks"],
            on: {yes: "pitch", no: "noPermission", stop: "stop", ai: "ai", source: "source", recorded: "recorded",
                 busy: "pushTime", price: "price", _: "pardon"}},
    pitch: {chips: ["I do them myself", "Nobody, really", "Is this recorded?"],
            on: {stop: "stop", ai: "ai", source: "source", recorded: "recorded", busy: "pushTime", no: "push",
                 price: "price", _: "pain"}},
    close: {chips: ["Yes, I'm in", "How much is it?", "Not interested"],
            on: {yes: "yes", price: "price", no: "push", busy: "pushTime", stop: "stop", ai: "ai", source: "source",
                 recorded: "recorded", _: "pardon"}},
    objection: {chips: ["The price", "Bad timing", "We're fine as we are"],
                on: {price: "pushPrice", yes: "pushPrice", busy: "pushTime", stop: "stop", _: "byeNo"}},
    close2: {chips: ["Okay, tell me more", "No, thanks"], on: {yes: "yes", price: "price", stop: "stop", _: "byeNo"}},
    callback: {chips: ["Next Tuesday morning", "After the holidays"], on: {stop: "stop", _: "callbackBye"}}
  };
  const KINDS = [
    ["stop", /don'?t (ever )?(call|phone|ring)|do not call|remove me|take me off|stop calling|leave me alone/i],
    ["ai", /robot|real person|human|are you (an? )?(ai|bot|machine)|is this (an? )?(ai|bot|robot)/i],
    ["source", /where.{0,25}(get|got|find|found).{0,20}(number|details)|how.{0,15}(get|got).{0,15}number|who gave you/i],
    ["recorded", /record/i],
    ["price", /price|cost|how much|expensive|cheap|afford|budget|fee/i],
    ["busy", /busy|later|driving|meeting|not now|another time|call (me )?back|timing/i],
    ["no", /^\s*(no|nope|nah)\b|not interested|no thanks|not really|we'?re (fine|good|ok)|happy (with|as)|don'?t need/i],
    ["yes", /\b(yes|yeah|yep|ja|yah|sure|ok|okay|go ahead|go for it|please|definitely|absolutely|sounds good|why not|of course|alright|i'?m in|tell me more|let'?s do it|interested)\b/i]
  ];
  const kindOf = text => (KINDS.find(([, re]) => re.test(text)) || ["other"])[0];

  // The wave follows Kevin's real voice when the browser lets us read it, otherwise a gentle stand-in.
  function frame(t) {
    if (analyser && talking) analyser.getByteFrequencyData(freq);
    bars.forEach((b, i) => {
      let level = .08;
      if (talking && !calm) {
        level = analyser && voiceOn ? .08 + .92 * (freq[2 + Math.floor(i * 1.4)] / 255) ** 1.6
                                    : .18 + .82 * Math.abs(Math.sin(t / 140 + i * .7) * Math.sin(t / 330 + i * .23));
      }
      b.style.transform = "scaleY(" + level.toFixed(3) + ")";
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function setupAudio() {
    if (ctx || !voiceOn || !location.protocol.startsWith("http")) return;  // file:// would mute the voice
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      freq = new Uint8Array(analyser.frequencyBinCount);
      ctx.createMediaElementSource(audio).connect(analyser);
      analyser.connect(ctx.destination);
    } catch { analyser = null; }
  }

  const wait = ms => new Promise(done => setTimeout(done, calm ? 0 : ms));
  function line(who, text = "") {
    const p = document.createElement("p");
    p.className = who;
    p.textContent = text;
    caps.append(p);
    caps.scrollTop = caps.scrollHeight;
    return p;
  }
  function button(label, fn, cls) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = fn;
    if (cls) b.className = cls;
    replies.append(b);
    return b;
  }

  // Start one recorded line. play() runs inside the tap that answered the call, so phones allow the sound.
  // Resolves with its length in ms (0 when unknown), or -1 when there is no sound to play.
  function play(key) {
    if (!voiceOn) return Promise.resolve(-1);
    audio.src = "audio/" + key + ".mp3";
    return audio.play().then(() => isFinite(audio.duration) ? audio.duration * 1000 : 0, () => -1);
  }
  const finished = () => new Promise(done => (audio.paused || audio.ended) ? done() : audio.addEventListener("ended", done, {once: true}));

  async function say(key, mine) {
    stopListening();
    replies.innerHTML = "";
    root.dataset.turn = "kevin";
    state.textContent = "Kevin is talking";
    const words = (L[key] || "").split(" ");
    const p = line("kevin");
    talking = true;
    const length = await play(key);
    if (mine !== run) return;
    const pace = length > 0 ? length * .92 / words.length : 0;
    for (const word of words) {
      if (mine !== run) return;
      p.textContent += (p.textContent ? " " : "") + word;
      caps.scrollTop = caps.scrollHeight;
      await wait(pace || 190 + (/[.,?!]$/.test(word) ? 200 : 0));
    }
    if (length >= 0) await finished();
    talking = false;
    if (mine !== run) return;
    if (END[key]) return finish(END[key]);
    if (NEXT[key]) stage = NEXT[key];
    await wait(250);
    yourTurn(mine);
  }

  function yourTurn(mine) {
    root.dataset.turn = "you";
    replies.innerHTML = "";
    FLOW[stage].chips.filter(label => !used.has(label)).forEach(label => button(label, () => heard(label, mine, true)));
    if (!micOff) button("Speak", () => listen(mine, true), "mic");
    if (autoMic) listen(mine, false);
    else state.textContent = micOff ? "Your turn: tap a reply" : "Your turn: tap Speak or a reply";
  }

  function heard(text, mine, tapped) {
    if (mine !== run || !text.trim()) return;
    if (tapped) {
      used.add(text);
      line("you", text);
    }
    let next = FLOW[stage].on[kindOf(text)] || FLOW[stage].on._;
    if (next === "pardon") {
      pardons++;
      if (pardons > 1) next = "sample";  // an off-script question: say it's a short sample, never sound broken
    } else pardons = 0;
    say(next, mine);
  }

  function listen(mine, byTap) {
    if (micOff || mine !== run) return;
    stopListening();
    const r = new SR();
    rec = r;
    r.lang = "en-ZA";
    r.interimResults = true;
    r.maxAlternatives = 1;
    let bubble = null, text = "";
    r.onresult = e => {
      text = Array.from(e.results, x => x[0].transcript).join(" ").trim();
      if (!bubble) bubble = line("you live");
      bubble.textContent = text;
      caps.scrollTop = caps.scrollHeight;
    };
    r.onerror = e => {
      if (!/not-allowed|audio-capture/.test(e.error)) return;
      autoMic = false;  // never ask again by itself
      if (byTap) {      // a tap was refused too: the mic is off for this visit
        micOff = true;
        replies.querySelector(".mic")?.remove();
        line("hint", "The mic is off, so tap a reply below.");
      }
    };
    r.onend = () => {
      if (rec !== r) return;
      rec = null;
      root.dataset.listening = "";
      if (mine !== run) return;
      if (text) {
        bubble.className = "you";
        heard(text, mine, false);
      } else if (root.dataset.turn === "you") {
        state.textContent = micOff ? "Your turn: tap a reply" : "Your turn: tap Speak or a reply";
      }
    };
    root.dataset.listening = "on";
    state.textContent = "Listening, go ahead";
    try { r.start(); } catch { rec = null; root.dataset.listening = ""; autoMic = false; state.textContent = "Your turn: tap a reply"; }
  }

  function stopListening() {
    if (rec) {
      const r = rec;
      rec = null;
      r.onresult = r.onend = r.onerror = null;
      try { r.abort(); } catch {}
    }
    caps.querySelector(".live")?.remove();
    root.dataset.listening = "";
  }

  const RESULT = {
    won: "That's the yes. On a real call, the offer and payment link go out by email.",
    lost: "Call ended politely, with no hard feelings.",
    callback: "On a real call, Yesly books the callback for the time they chose.",
    dnc: "On a real call, that number comes off the list for good."
  };
  function finish(kind) {
    clearInterval(clock);
    stopListening();
    root.dataset.phase = kind === "won" ? "won" : "lost";
    root.dataset.turn = "";
    state.textContent = "Call ended";
    line("result " + (kind === "won" ? "won" : "lost"), RESULT[kind]);
    replies.innerHTML = "";
    button("Call again", answer, "again");
  }

  function answer() {
    const mine = ++run;
    seconds = 0;
    stage = "greet";
    pardons = 0;
    used = new Set();
    clearInterval(clock);
    stopListening();
    caps.innerHTML = "";
    timer.textContent = "00:00";
    root.dataset.phase = "live";
    setupAudio();
    if (ctx && ctx.state === "suspended") ctx.resume();
    clock = setInterval(() => {
      seconds++;
      timer.textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    }, 1000);
    say("greet", mine);
  }

  root.dataset.phase = "ringing";
  state.textContent = "Incoming call";
  line("hint", SR ? "Answer, then talk to Kevin like a real call, or tap the replies." : "Answer, then tap your replies.");
  button("Answer", answer, "answer");
})();
