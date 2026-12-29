// The static page is a finished, illustrative review. Read its assignments
// once so the walkthrough and the reduced-motion view use the same data.
export function initAssignment({ scene, reduced, playbackButton }) {
  const sorter = document.querySelector("#sorter");
  const lines = [...sorter.querySelectorAll(".bubble")];
  const purchases = [...sorter.querySelectorAll(".purchase")];
  const remaining = sorter.querySelector(".remaining");
  const done = sorter.querySelector(".done");
  const undo = sorter.querySelector(".undo");
  const play = sorter.querySelector(".sort-play");
  const status = sorter.querySelector(".sort-status");
  const start = document.querySelector(".try");
  const sample = lines.map(line => ({
    line,
    rows: purchases.filter(row => row.querySelector(".line-result").textContent === line.dataset.line)
  }));

  let history = [];
  let target = null;
  const selected = new Set();
  let autoplay = false;
  let paused = false;
  let active = false;
  let flights = [];
  let timer;
  let due;
  let delay;

  function render(message = "") {
    const assigned = new Map();
    for (const batch of history) {
      for (const row of batch.rows) assigned.set(row, batch.line);
    }
    const pending = purchases.length - assigned.size;
    const complete = pending === 0;
    start.firstChild.nodeValue = autoplay || complete ? "Try it yourself " : "Reset example ";
    remaining.textContent = pending + (pending === 1 ? " purchase left" : " purchases left");
    lines.forEach(line => {
      const count = [...assigned.values()].filter(owner => owner === line).length;
      line.querySelector(".tally").textContent = count || "";
      line.setAttribute("aria-label", line.dataset.line + ", " + count + " assigned");
      line.setAttribute("aria-pressed", line === target);
      line.disabled = complete;
    });
    purchases.forEach(row => {
      row.querySelector(".line-result").textContent = assigned.get(row)?.dataset.line || "";
      row.setAttribute("aria-pressed", selected.has(row));
      row.disabled = !target || assigned.has(row);
    });
    done.disabled = !selected.size;
    done.classList.toggle("complete", complete);
    if (complete) done.textContent = "All purchases assigned";
    else if (!target) done.textContent = message || "Pick a budget line";
    else if (!selected.size) done.textContent = "Select purchases for " + target.dataset.line;
    else done.textContent = "Done · Assign " + selected.size + " to " + target.dataset.line;
    undo.disabled = !history.length;
    // Keep the looping demonstration out of the screen reader's live region.
    if (!autoplay) status.textContent = done.textContent + ". " + remaining.textContent;
  }

  function setMode(automatic) {
    autoplay = automatic;
    paused = false;
    clearTimeout(timer);
    timer = null;
    delay = null;
    sorter.classList.toggle("manual", !autoplay);
    playbackButton(play, autoplay, "sorting demo");
  }

  function reset(automatic, showResult = false) {
    history = showResult ? [...sample] : [];
    target = null;
    selected.clear();
    for (const animation of flights) animation.cancel();
    flights = [];
    setMode(automatic);
    render();
    if (autoplay) nextAfter(1450);
  }

  function selectLine(line) {
    target = target === line ? null : line;
    selected.clear();
    render();
  }

  function selectPurchase(row) {
    if (selected.has(row)) selected.delete(row);
    else selected.add(row);
    render();
  }

  function land() {
    const line = target;
    history.push({ line, rows: [...selected] });
    selected.clear();
    target = null;
    // The first purchase stays in the bubble until the rest of its batch lands.
    for (const flight of flights) flight.cancel();
    flights = [];
    render();
    if (autoplay) {
      nextAfter(history.length === sample.length ? 4300 : 1450);
    } else {
      const next = lines.find(item => !item.disabled && !item.querySelector(".tally").textContent);
      if (sorter.contains(document.activeElement) || document.activeElement === document.body) {
        (next || (line.disabled ? undo : line)).focus({ preventScroll: true });
      }
    }
  }

  function assign() {
    if (!target || !selected.size || flights.length) return;
    if (reduced.matches || !done.animate) {
      land();
      return;
    }
    done.animate([{ transform: "scale(1)" }, { transform: "scale(.96)" }, { transform: "scale(1)" }], { duration: 260 });
    const destination = target.getBoundingClientRect();
    flights = [...selected].map((row, index) => {
      const origin = row.getBoundingClientRect();
      const x = destination.left + destination.width / 2 - origin.left - origin.width / 2;
      const y = destination.top + destination.height / 2 - origin.top - origin.height / 2;
      return row.animate([
        { transform: "translate(0,0) scale(1)", opacity: 1, zIndex: 2 },
        { transform: `translate(${x * .25}px,${y * .32}px) scale(.78)`, opacity: 1, zIndex: 2, offset: .42 },
        { transform: `translate(${x}px,${y}px) scale(.08)`, opacity: .1, zIndex: 2 }
      ], { duration: 600, delay: index * 110, fill: "forwards", easing: "cubic-bezier(.45,0,.35,1)" });
    });
    // A reset (including a motion-preference change) cancels the whole batch.
    Promise.all(flights.map(animation => animation.finished)).then(land, () => {});
  }

  // One timer at a time. Save the remaining delay and pause any in-flight
  // rows when the illustration leaves the viewport or the tab is hidden.
  function syncPlayback() {
    const running = active && !paused;
    sorter.classList.toggle("paused", paused);
    playbackButton(play, autoplay && !paused, "sorting demo");
    for (const flight of flights) {
      if (flight.playState !== "finished") running ? flight.play() : flight.pause();
    }
    if (!running && timer) {
      clearTimeout(timer);
      timer = null;
      delay = Math.max(0, due - performance.now());
    } else if (running && autoplay && delay !== null && !timer) {
      due = performance.now() + delay;
      timer = setTimeout(step, delay);
    }
  }

  function nextAfter(ms) {
    delay = ms;
    syncPlayback();
  }

  function step() {
    timer = null;
    delay = null;
    const batch = sample[history.length];
    if (!batch) {
      reset(true);
    } else if (!target) {
      selectLine(batch.line);
      nextAfter(1050);
    } else if (selected.size < batch.rows.length) {
      selectPurchase(batch.rows[selected.size]);
      nextAfter(selected.size === batch.rows.length ? 1550 : 850);
    } else {
      assign();
    }
  }

  start.hidden = undo.hidden = false;
  start.addEventListener("click", () => {
    reset(false);
    lines[0].focus({ preventScroll: true });
    sorter.scrollIntoView({ block: "nearest" });
  });
  play.addEventListener("click", () => {
    if (!autoplay) reset(true);
    else {
      paused = !paused;
      syncPlayback();
    }
  });
  sorter.addEventListener("focusin", event => {
    if (autoplay && !flights.length && event.target !== play && event.target.matches(":focus-visible")) {
      paused = true;
      syncPlayback();
    }
  });
  sorter.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button === play || button.disabled || flights.length) return;
    setMode(false);
    if (lines.includes(button)) selectLine(button);
    if (purchases.includes(button)) selectPurchase(button);
    if (button === done) assign();
    if (button === undo) {
      const last = history.pop();
      target = null;
      selected.clear();
      render("Assignment undone");
      last.line.focus({ preventScroll: true });
    }
  });
  scene(sorter, running => {
    active = running;
    syncPlayback();
  });
  function applyPreference() {
    reset(!reduced.matches, reduced.matches);
  }
  reduced.addEventListener("change", applyPreference);
  applyPreference();
}
