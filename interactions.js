const q = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clock = q(".clock");
let hour12 = false;
function berlin() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12,
    timeZoneName: "short",
  }).formatToParts(now);
  const zone = parts.pop().value;
  clock.querySelector("time").dateTime = now.toISOString();
  clock.querySelector("time").textContent = parts
    .map((p) => p.value)
    .join("")
    .trim();
  clock.querySelector("span").textContent = zone;
}
berlin();
setInterval(berlin, 1000);
clock.onclick = () => {
  hour12 = !hour12;
  berlin();
};

const tabs = all("[data-tool]");
tabs.forEach(
  (tab, i) =>
    (tab.onclick = () => {
      const active = tab.getAttribute("aria-pressed") !== "true";
      tabs.forEach((b) =>
        b.setAttribute("aria-pressed", String(active && b === tab)),
      );
      all("#skills>div").forEach((group, n) =>
        group.classList.toggle("chosen", active && n === i),
      );
    }),
);

const counters = all("[data-count]");
const frames=new WeakMap()
const counter=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  cancelAnimationFrame(frames.get(target))
  if(reduced.matches){target.textContent=target.dataset.count;continue}
  target.textContent='0'
  if(!isIntersecting)continue
  const start=performance.now()
  function tick(now){
   const f=Math.min(1,Math.max(0,(now-start)/1050))
   target.textContent=Math.round(+target.dataset.count*(1-(1-f)**3))
   if(f<1)frames.set(target,requestAnimationFrame(tick))
  }
  frames.set(target,requestAnimationFrame(tick))
 }
})
counters.forEach(n=>counter.observe(n))
reduced.addEventListener('change',()=>counters.forEach(n=>{
 cancelAnimationFrame(frames.get(n));n.textContent=n.dataset.count
}))
const cues = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) {
        target.classList.add("hinting");
        cues.unobserve(target);
      }
  },
  { threshold: 0.25 },
);
all(".toolkit .tabs,.lab").forEach((el) => cues.observe(el));
const face = q("#face"),
  pause = q("#pause"),
  scene = q(".scene");
let portrait,
  playing = !reduced.matches,
  partyPending = false,
  lastPointer = null;
function applyMood(name) {
  portrait?.mood(name);
  face.dataset.mood = name;
}
function track() {
  if (!portrait) return;
  if (!lastPointer) {
    portrait.point(null);
    portrait.release();
    return;
  }
  const r = face.getBoundingClientRect();
  const x = (lastPointer.x - r.left) / r.width,
    y = (lastPointer.y - r.top) / r.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) {
    portrait.point(null);
    portrait.release();
    return;
  }
  portrait.point(2 * x - 1, 1 - 2 * y);
}
function follow(e) {
  if (e.pointerType === "touch" || gesture) return;
  lastPointer = { x: e.clientX, y: e.clientY };
  track();
}
function leave() {
  lastPointer = null;
  track();
}
face.addEventListener("pointerenter", follow);
face.addEventListener("pointermove", follow);
face.addEventListener("pointerleave", leave);
window.addEventListener("blur", leave);
window.addEventListener("scroll", track, { passive: true });
window.addEventListener("resize", track);
const rotate = q("#rotate");
function playback(on) {
  rotate.title =
    on && !reduced.matches
      ? "Rotate 360° · Drag to turn"
      : "Turn 90° · Drag to turn";
  rotate.setAttribute("aria-label", rotate.title);
  playing = on;

  scene.classList.toggle("paused", !on);
  pause.setAttribute("aria-label", on ? "Pause animation" : "Play animation");
  portrait?.play(on);
}
playback(playing);
reduced.addEventListener("change", () => playback(!reduced.matches));
pause.onclick = () => playback(!playing);

let gesture,
  dragged = false;
rotate.onclick = () => portrait?.rotate();
face.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  gesture = { id: e.pointerId, start: e.clientX, last: e.clientX };
  dragged = false;
  face.setPointerCapture(e.pointerId);
};
face.onpointermove = (e) => {
  if (gesture?.id !== e.pointerId) return;
  if (Math.abs(e.clientX - gesture.start) > 5) dragged = true;
  if (dragged) {
    portrait?.turn(
      ((e.clientX - gesture.last) * Math.PI * 2) / face.clientWidth,
    );
    gesture.last = e.clientX;
  }
};
face.onpointerup = (e) => {
  gesture = null;
  portrait?.release();
  follow(e);
};
face.onpointercancel = () => {
  gesture = null;
  leave();
};
face.onkeydown = (e) => {
  if (["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) {
    e.preventDefault();
    portrait?.turn(
      e.key === "Home"
        ? null
        : ((e.key === "ArrowLeft" ? -1 : 1) * Math.PI) / 8,
    );
  }
};
face.addEventListener("party", () => {
  if (portrait) portrait.celebrate();
  else partyPending = true;
});
if (location.search === "?party=1") face.dispatchEvent(new Event("party"));
async function loadPortrait() {
  try {
    const { mount } = await import("/signal/viewer.js");
    portrait = await mount(face);
    rotate.disabled = false;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    q("#poster").remove();
    playback(playing);
    applyMood("Innocent");
    track();
    if (partyPending) portrait.celebrate();
  } catch (err) {
    console.warn("Portrait unavailable", err);
    scene.classList.add("still");
    rotate.hidden = true;
    pause.hidden = true;
    face.removeAttribute("tabindex");
    face.title = "Static portrait of Sid";
    face.setAttribute("aria-label", "Portrait of Sid with holographic panels");
    playback(false);
  }
}
const visible = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    visible.disconnect();
    loadPortrait();
  },
  { rootMargin: "160px" },
);
visible.observe(face);

all("[data-flow]").forEach(
  (tab, i) =>
    (tab.onclick = () => {
      all("[data-flow]").forEach((b) =>
        b.setAttribute("aria-pressed", String(tab === b)),
      );
      all(".flow").forEach((flow, j) => (flow.hidden = i !== j));
    }),
);
