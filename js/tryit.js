/* Try it yourself: drag/hover a detailing tool over the "before" to reveal the "after" */
(function(){
  var panels = [].slice.call(document.querySelectorAll('.ti-panel'));
  if(!panels.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var form = document.getElementById('quoteForm');
  var DONE_AT = 0.7, RESET_MS = 4000;

  function label(p){ var c = p.querySelector('figcaption'); return c ? c.textContent.replace(/\s+/g,' ').trim() : 'detail'; }
  function book(svc){
    if(!form || !svc) return;
    var cb = form.querySelector('input[name="svc"][value="' + svc + '"]');
    if(cb && !cb.checked){ cb.checked = true; cb.dispatchEvent(new Event('change', {bubbles:true})); }
  }

  if(reduce){ panels.forEach(staticSlider); return; }
  panels.forEach(setup);

  // ---- reduced motion: plain before/after slider, no animation ----
  function staticSlider(p){
    p.classList.add('ti-static');
    var st = p.querySelector('.ti-stage');
    var b = new Image(); b.className = 'ti-before'; b.alt = ''; b.width = 960; b.height = 720;
    b.loading = 'lazy'; b.decoding = 'async'; b.src = p.dataset.before;
    st.appendChild(b);
    st.insertAdjacentHTML('beforeend', '<span class="ti-lbl b">Before</span><span class="ti-lbl a">After</span>' +
      '<input class="ti-range" type="range" min="0" max="100" value="50" aria-label="Before and after slider: ' + label(p) + '"><span class="ti-line"></span>');
    var r = st.querySelector('.ti-range');
    r.addEventListener('input', function(){ st.style.setProperty('--x', r.value + '%'); });
  }

  // ---- interactive scratch-to-clean ----
  function setup(p){
    var st = p.querySelector('.ti-stage');
    var cv = document.createElement('canvas'); cv.className = 'ti-canvas'; cv.setAttribute('aria-hidden', 'true');
    var meter = document.createElement('div'); meter.className = 'ti-meter'; meter.innerHTML = '<i></i>';
    var bar = meter.firstChild;
    var hint = document.createElement('span'); hint.className = 'ti-hint';
    var tool = new Image(); tool.className = 'ti-tool'; tool.alt = ''; tool.setAttribute('aria-hidden', 'true');
    tool.decoding = 'async'; tool.src = 'assets/tryit/tool-' + p.dataset.tool + '.webp';
    var done = document.createElement('div'); done.className = 'ti-done';
    done.innerHTML = '<i class="ti-spark"></i><i class="ti-spark"></i><i class="ti-spark"></i><i class="ti-spark"></i><i class="ti-spark"></i>' +
      '<strong>Fully <em>cleaned!</em></strong><a class="btn btn-aqua" href="#quote">Book this</a>';
    var bookBtn = done.querySelector('a');
    st.appendChild(cv); st.appendChild(meter); st.appendChild(hint); st.appendChild(tool); st.appendChild(done);

    var ctx = cv.getContext('2d');
    var img = new Image(); img.decoding = 'async';
    var W = 0, H = 0, brush = 40, ready = false;
    var GX = 32, GY = 24, grid = new Uint8Array(GX * GY), count = 0;
    var state = 'idle', timer = null, last = null, rot = 0;

    function setHint(){ hint.textContent = fine.matches ? 'Hover to clean' : 'Swipe sideways to clean \u2194'; }
    setHint();

    function sizeCanvas(){
      var r = st.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if(w === W && h === H) return false;
      W = cv.width = w; H = cv.height = h;
      brush = W * (fine.matches ? 0.075 : 0.095);
      return true;
    }
    function paint(){
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(img, 0, 0, W, H);
      grid.fill(0); count = 0; bar.style.transform = 'scaleX(0)';
    }
    function dab(x, y){
      var g = ctx.createRadialGradient(x, y, brush * 0.35, x, y, brush);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, brush, 0, 6.2832); ctx.fill();
      var cw = W / GX, ch = H / GY, rr = brush * 0.72, rr2 = rr * rr;
      var i0 = Math.max(0, Math.floor((x - rr) / cw)), i1 = Math.min(GX - 1, Math.floor((x + rr) / cw));
      var j0 = Math.max(0, Math.floor((y - rr) / ch)), j1 = Math.min(GY - 1, Math.floor((y + rr) / ch));
      for(var j = j0; j <= j1; j++) for(var i = i0; i <= i1; i++){
        var dx = (i + 0.5) * cw - x, dy = (j + 0.5) * ch - y, k = j * GX + i;
        if(!grid[k] && dx * dx + dy * dy <= rr2){ grid[k] = 1; count++; }
      }
    }
    function scrub(a, b){
      ctx.globalCompositeOperation = 'destination-out';
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy), step = brush * 0.3;
      var n = Math.max(1, Math.ceil(d / step));
      for(var s = 1; s <= n; s++) dab(a.x + dx * s / n, a.y + dy * s / n);
      var prog = count / (GX * GY);
      bar.style.transform = 'scaleX(' + Math.min(1, prog / DONE_AT).toFixed(3) + ')';
      if(prog >= DONE_AT) finish();
    }
    function pt(e){
      var r = st.getBoundingClientRect();
      return { cx: e.clientX - r.left, cy: e.clientY - r.top, x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    }
    function moveTool(q, vx){
      rot += ((Math.max(-16, Math.min(16, vx * 0.8))) - rot) * 0.25;
      var tw = tool.offsetWidth || 70, th = tool.offsetHeight || 70;
      tool.style.transform = 'translate3d(' + (q.cx - tw / 2).toFixed(1) + 'px,' + (q.cy - th / 2).toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)';
    }
    function schedule(ms){ clearTimeout(timer); timer = setTimeout(reset, ms); }
    function finish(){
      if(state === 'done') return;
      state = 'done'; last = null;
      cv.classList.add('fade'); tool.classList.remove('on');
      p.classList.add('done');
      schedule(RESET_MS);
    }
    function reset(){
      clearTimeout(timer);
      if(state === 'idle' && !count) return;
      state = 'idle'; last = null;
      cv.classList.add('fade');
      p.classList.remove('done', 'started', 'active');
      setTimeout(function(){ paint(); cv.classList.remove('fade'); }, 620);
    }
    function start(){ if(state === 'idle'){ state = 'cleaning'; p.classList.add('started'); } p.classList.add('active'); clearTimeout(timer); }

    // pointer handling: mouse cleans on hover; touch/pen clean while pressed.
    // The canvas is touch-action: pan-y, so vertical swipes still scroll the page
    // and the browser only hands us horizontal-ish drags.
    var pressed = false;
    st.addEventListener('pointerenter', function(e){ if(e.pointerType === 'mouse' && ready && state !== 'done'){ tool.classList.add('on'); last = null; } });
    st.addEventListener('pointerdown', function(e){
      if(!ready || state === 'done') return;
      if(e.pointerType !== 'mouse'){ pressed = true; var q = pt(e); last = q; moveTool(q, 0); tool.classList.add('on'); start(); scrub(q, q); }
    });
    st.addEventListener('pointermove', function(e){
      if(!ready || state === 'done') return;
      var q = pt(e);
      if(e.pointerType === 'mouse'){
        tool.classList.add('on');
        moveTool(q, last ? q.cx - last.cx : 0);
        start(); scrub(last || q, q); last = q;
      } else if(pressed){
        moveTool(q, last ? q.cx - last.cx : 0);
        scrub(last || q, q); last = q;
      }
    });
    function end(e){
      if(e.pointerType !== 'mouse'){ pressed = false; tool.classList.remove('on'); }
      last = null;
      p.classList.remove('active');
      if(state === 'cleaning') schedule(RESET_MS);
    }
    st.addEventListener('pointerup', end);
    st.addEventListener('pointercancel', end); // browser took over for scrolling
    st.addEventListener('pointerleave', function(e){ if(e.pointerType === 'mouse') tool.classList.remove('on'); end(e); });

    // keep "Book this" up while someone is reaching for it
    bookBtn.addEventListener('pointerenter', function(){ clearTimeout(timer); });
    bookBtn.addEventListener('focus', function(){ clearTimeout(timer); });
    bookBtn.addEventListener('pointerleave', function(){ if(state === 'done') schedule(2500); });
    bookBtn.addEventListener('blur', function(){ if(state === 'done') schedule(2500); });
    bookBtn.addEventListener('click', function(){ book(p.dataset.svc); });

    function load(){
      img.onload = function(){ sizeCanvas(); paint(); ready = true; p.classList.add('ti-ready'); };
      img.src = p.dataset.before;
    }
    if('IntersectionObserver' in window){
      var io = new IntersectionObserver(function(es){ if(es[0].isIntersecting){ io.disconnect(); load(); } }, {rootMargin: '400px 0px'});
      io.observe(p);
    } else load();
    if('ResizeObserver' in window){
      new ResizeObserver(function(){ if(ready && sizeCanvas()){ state = 'idle'; p.classList.remove('done', 'started'); cv.classList.remove('fade'); paint(); } }).observe(st);
    }
    if(fine.addEventListener) fine.addEventListener('change', function(){ setHint(); sizeCanvas(); });
  }
})();
