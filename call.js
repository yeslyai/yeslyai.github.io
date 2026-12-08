// Scripted demo call shared by all three design options. Nothing is dialled or sent.
(() => {
  const SCRIPT = {
    start:  {say:["Hi, is that Thandi?"], replies:[["Ja, speaking","day"],["Who's this?","who"],["Is this a robot?","robot"]]},
    who:    {say:["It's Kevin from Clear View. Is this Thandi?"], replies:[["Ja, it's me","day"],["Are you a real person?","robot"]]},
    day:    {say:["Awesome. How's your day going?"], replies:[["Not bad, busy","reason"],["Good, thanks","reason"]]},
    reason: {say:["Cool, I'll be quick. This is Kevin from Clear View, I'm calling about your shop windows.",
                  "Quick heads-up, I'm Clear View's AI assistant. Is it OK if I tell you a bit more?"],
             replies:[["Ja, go for it","pitch"],["No thanks","no"],["So you're not a person?","notPerson"]]},
    robot:  {say:["Ja, I'm Clear View's AI assistant. Is it OK if I tell you why I'm calling?"], replies:[["Okay, go","pitch"],["No thanks","no"]]},
    notPerson:{say:["Nope, I'm an AI. No pretending. You still cool to carry on?"], replies:[["Ja, fine","pitch"],["No","no"]]},
    pitch:  {say:["Sweet. We do shop windows on a set day, so you don't have to chase anyone.", "Who does yours at the moment?"],
             replies:[["We do it ourselves","offer"],["A guy, when he pitches up","offer"]]},
    offer:  {say:["Ja, that's a mission. Can I email you our offer so you can have a look?"], replies:[["Okay, send it","yes"],["Sounds pricey","price"],["Not interested","no"]]},
    price:  {say:["Fair enough. Start with just one clean and see. Shall I send it through?"], replies:[["Alright, send it","yes"],["No, leave it","no"]]},
    yes:    {say:["Awesome. I'll email the offer and payment link after this call. Enjoy your day!"], end:["won","Yes! Offer and payment link go by email."]},
    no:     {say:["No stress, I won't call again. Cheers!"], end:["lost","Call ended. Added to do-not-call."]}
  };
  const root = document.querySelector("[data-call]");
  const el = name => root.querySelector("[data-" + name + "]");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wave = el("wave"), caps = el("captions"), replies = el("replies"), state = el("state"), timer = el("timer");
  const bars = Array.from({length:36}, () => wave.appendChild(document.createElement("i")));
  let run = 0, seconds = 0, clock, talking = false;

  function frame(t){
    bars.forEach((b, i) => {
      const level = talking && !calm ? .18 + .82 * Math.abs(Math.sin(t/140 + i*.7) * Math.sin(t/330 + i*.23)) : .08;
      b.style.transform = "scaleY(" + level.toFixed(3) + ")";
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const wait = ms => new Promise(done => setTimeout(done, calm ? 0 : ms));
  function line(who){ const p = document.createElement("p"); p.className = who; caps.append(p); return p; }
  function button(label, fn, cls){
    const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = fn;
    if (cls) b.className = cls; replies.append(b);
  }

  async function step(key, mine){
    const s = SCRIPT[key];
    replies.innerHTML = "";
    for (const text of s.say){
      state.textContent = "Kevin is talking"; talking = true;
      const p = line("kevin");
      for (const word of text.split(" ")){
        if (mine !== run) return;
        p.textContent += (p.textContent ? " " : "") + word;
        caps.scrollTop = caps.scrollHeight;
        await wait(190 + (/[.,?!]$/.test(word) ? 200 : 0));
      }
      talking = false; await wait(350);
      if (mine !== run) return;
    }
    if (s.end){
      clearInterval(clock);
      root.dataset.phase = s.end[0]; state.textContent = "Call ended";
      line("result " + s.end[0]).textContent = s.end[1];
      button("Call again", answer, "again");
      caps.scrollTop = caps.scrollHeight;
      return;
    }
    state.textContent = "Your turn";
    s.replies.forEach(([label, next]) => button(label, () => { line("you").textContent = label; step(next, mine); }));
  }

  function answer(){
    run++; seconds = 0; clearInterval(clock);
    caps.innerHTML = ""; timer.textContent = "00:00"; root.dataset.phase = "live";
    clock = setInterval(() => { seconds++; timer.textContent = String(Math.floor(seconds/60)).padStart(2,"0") + ":" + String(seconds%60).padStart(2,"0"); }, 1000);
    step("start", run);
  }

  root.dataset.phase = "ringing";
  state.textContent = "Incoming call";
  line("hint").textContent = "You're Thandi. Answer the phone.";
  button("Answer", answer, "answer");
})();
