(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  document.getElementById('yr').textContent = new Date().getFullYear();

  // mobile menu
  var btn = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  btn.addEventListener('click', function(){
    var open = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });
  menu.addEventListener('click', function(e){ if(e.target.tagName==='A'){ menu.classList.remove('open'); btn.setAttribute('aria-expanded','false'); }});

  // reveal on scroll
  var els = document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }); }, {rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){ io.observe(el); });
  } else { els.forEach(function(el){ el.classList.add('in'); }); }

  // hero: slow the road once the car parks
  var hero = document.querySelector('.hero');
  setTimeout(function(){ hero.classList.add('parked'); }, reduce ? 0 : 2700);

  // scroll-driven: progress car + drive-through scene
  var drive = document.getElementById('drive');
  var car = drive.querySelector('.drive-car');
  var clean = car.querySelector('.clean');
  var bay = drive.querySelector('.bay');
  var cap = drive.querySelector('.drive-caption');
  var caps = [
    'Rolls in after a winter of salt, mud and back roads\u2026',
    'Hand wash, wax, steam and extraction. Every inch.',
    'Rolls out obsessively clean. Tire shine and all.'
  ];
  var lastCap = -1, ticking = false;

  function update(){
    ticking = false;
    var sh = document.documentElement.scrollHeight - innerHeight;
    var p = sh > 0 ? Math.min(1, Math.max(0, scrollY / sh)) : 0;
    root.style.setProperty('--p', p.toFixed(4));
    document.body.classList.toggle('scrolled', scrollY > 40);
    if(reduce) return;

    var r = drive.getBoundingClientRect();
    var total = r.height - innerHeight;
    var t = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    var vw = drive.clientWidth, cw = car.offsetWidth;
    // car drives forward (right -> left): from fully off-right to fully off-left
    var x = (vw + 20) - t * (vw + cw + 40);
    car.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (Math.sin(t*60)*1.2).toFixed(2) + 'px,0)';
    // everything left of the bay's light curtain is clean
    var bayX = bay.getBoundingClientRect().left + bay.offsetWidth/2 - drive.getBoundingClientRect().left;
    var cleanW = Math.min(cw, Math.max(0, bayX - x));
    var rightInset = ((cw - cleanW) / cw * 100);
    clean.style.clipPath = 'inset(0 ' + rightInset.toFixed(2) + '% 0 0)';
    var c = rightInset > 99 ? 0 : (rightInset > 1 ? 1 : 2);
    if(c !== lastCap){ lastCap = c; cap.textContent = caps[c]; }
  }
  function onScroll(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }
  addEventListener('scroll', onScroll, {passive:true});
  addEventListener('resize', onScroll);
  update();

  // quote builder (no server: builds a text message the visitor sends themselves)
  var form = document.getElementById('quoteForm');
  var prev = document.getElementById('msgPreview');
  var sms = document.getElementById('smsBtn');
  var copyBtn = document.getElementById('copyBtn');
  function build(){
    var f = new FormData(form);
    var svcs = f.getAll('svc');
    var lines = ['Hi Nordic OCD! I\'d like a quote.'];
    if(f.get('name')) lines.push('Name: ' + f.get('name'));
    lines.push('Vehicle size: ' + f.get('size'));
    lines.push('Services: ' + (svcs.length ? svcs.join(', ') : 'not sure yet'));
    lines.push('Where: ' + f.get('where'));
    if(f.get('town')) lines.push('Town: ' + f.get('town'));
    if(f.get('notes')) lines.push('Notes: ' + f.get('notes'));
    var msg = lines.join('\n');
    prev.textContent = msg;
    var sep = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? '&' : '?';
    sms.href = 'sms:+12672728224' + sep + 'body=' + encodeURIComponent(msg);
    document.getElementById('mailBtn').href = 'mailto:jace@nordicgreensllc.com?subject=' + encodeURIComponent('Detailing quote') + '&body=' + encodeURIComponent(msg);
    return msg;
  }
  form.addEventListener('input', build);
  form.addEventListener('change', build);
  form.addEventListener('submit', function(e){ e.preventDefault(); });
  copyBtn.addEventListener('click', function(){
    var msg = build();
    (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject()).then(function(){
      copyBtn.textContent = 'Copied!'; setTimeout(function(){ copyBtn.textContent = 'Copy message'; }, 1800);
    }).catch(function(){ copyBtn.textContent = 'Select the text above to copy'; });
  });
  build();
})();
