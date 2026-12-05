"use strict";

(function () {
  const root = document.getElementById("neuro-network-lab");
  const canvas = root.querySelector("canvas");
  const context = canvas.getContext("2d");
  const motion = root.querySelector("[data-motion]");
  const status = root.querySelector("[data-fiber-status]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hubs = [
    [119, 184, "#67e5ff"],
    [257, 126, "#f8ce70"],
    [422, 242, "#b393ff"],
    [623, 122, "#a5f5a3"],
    [782, 185, "#6dc5ff"],
    [457, 77, "#ff86c8"]
  ];
  const networkEdges = [[0,1],[1,2],[2,3],[3,4],[1,5],[5,2]];
  const fibers = [];
  let state = 34;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function branch(x, y, angle, length, depth, group) {
    const points = [[x,y]];
    for (let i = 0; i < 4; i++) {
      angle += (random() - .5) * .64;
      x += Math.cos(angle) * length / 4;
      y += Math.sin(angle) * length / 4;
      points.push([x,y]);
    }
    fibers.push({points, group, depth, phase:random(), speed:.18 + random() * .28});
    if (depth < 3) {
      branch(x,y,angle - .54,length * .61,depth + 1,group);
      branch(x,y,angle + .48,length * .65,depth + 1,group);
    }
  }
  hubs.forEach(([x,y], group) => {
    for (let i = 0; i < 9; i++) {
      branch(x,y,2 * Math.PI * (i + random()) / 9,30 + random() * 65,0,group);
    }
  });
  for (const [from,to] of networkEdges) {
    const [x1,y1] = hubs[from];
    const [x2,y2] = hubs[to];
    for (let j = 0; j < 20; j++) {
      const points = [[x1,y1]];
      const bend = (random() - .5) * 128;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        points.push([x1 + (x2-x1)*t, y1 + (y2-y1)*t + Math.sin(Math.PI*t)*bend]);
      }
      fibers.push({points, group:to, depth:1, phase:random(), speed:.24 + random()*.27});
    }
  }

  const layers = document.createElement("canvas");
  layers.width = 900;
  layers.height = 360;
  const background = layers.getContext("2d");
  background.fillStyle = "#03050b";
  background.fillRect(0,0,900,360);
  for (const {points,group,depth} of fibers) {
    background.beginPath();
    points.forEach(([x,y], i) => i ? background.lineTo(x,y) : background.moveTo(x,y));
    background.strokeStyle = hubs[group][2];
    background.globalAlpha = .32 - depth * .043;
    background.lineWidth = 1.15 - depth * .17;
    background.stroke();
  }

  const routes = {
    answer: [[0,"Received a reading for sensor T17."],[1,"Validated the request."],[2,"Retrieved the recorded value of 32.4 °C."],[3,"Corrected the draft against the record."],[4,"Replied with 32.4 °C and cited T17."]],
    filter: [[0,"Received a signal with no source identity."],[1,"Rejected the signal before it reached memory."]],
    recovery: [[0,"Received a worker health alert."],[1,"Confirmed the missed heartbeat."],[5,"Isolated the worker and checked its checkpoint."],[2,"Restored the checkpoint and replayed its event."],[3,"Verified worker health."],[4,"Confirmed the worker was back in service."]]
  };
  let running = !reducedMotion.matches;
  let time = 0;
  let lastTime = null;
  let frame = null;
  let route = null;
  let routeStart = 0;
  let active = -1;
  let displayedStep = -1;
  function draw() {
    context.globalAlpha = 1;
    context.drawImage(layers,0,0);
    for (const {points,group,phase,speed} of fibers) {
      const offset = ((time * speed + phase) % 1) * (points.length - 1);
      const left = Math.floor(offset);
      const t = offset-left;
      const [x,y] = points[left];
      const [nx,ny] = points[left+1];
      context.globalAlpha = group === active ? .98 : .62;
      context.fillStyle = hubs[group][2];
      context.beginPath();
      context.arc(x+(nx-x)*t,y+(ny-y)*t,group === active ? 2.4 : 1.25,0,Math.PI*2);
      context.fill();
    }
    root.dataset.activeHub = active < 0 ? "" : String(active);
  }
  function animate(now) {
    frame = null;
    if (!running) return;
    if (lastTime !== null) time += Math.min((now-lastTime)/1000,.05);
    lastTime = now;
    if (route) {
      const step = Math.min(route.length-1,Math.floor((time-routeStart)/.75));
      if (step !== displayedStep) {
        displayedStep = step;
        [active,status.textContent] = route[step];
      }
    }
    draw();
    frame = requestAnimationFrame(animate);
  }
  function setMotion(value) {
    running = value;
    motion.textContent = running ? "Pause motion" : "Play motion";
    motion.setAttribute("aria-pressed",String(running));
    if (!running && frame !== null) cancelAnimationFrame(frame);
    if (!running) frame = null;
    lastTime = null;
    if (running && frame === null) frame = requestAnimationFrame(animate);
  }
  for (const button of root.querySelectorAll("[data-fiber-case]")) {
    button.addEventListener("click", () => {
      route = routes[button.dataset.fiberCase];
      routeStart = time;
      displayedStep = -1;
      if (!running) {
        displayedStep = route.length - 1;
        [active,status.textContent] = route[displayedStep];
        draw();
      }
    });
  }
  motion.addEventListener("click",() => setMotion(!running));
  reducedMotion.addEventListener("change",event => setMotion(!event.matches));
  draw();
  setMotion(running);
}());
