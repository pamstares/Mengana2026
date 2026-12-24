/* Lógica del saludo: tres franjas que se deslizan y se combinan. */
{
  const N = PERSONAJES.length, PARTES = ['cabeza', 'cuerpo', 'piernas'], ALTO = [260, 260, 200];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const franjas = [...document.querySelectorAll('.franja')];
  const mensaje = document.querySelector('.mensaje'), frase = document.querySelectorAll('.frase span');
  const mod = n => ((n % N) + N) % N;

  // El link puede llevar el nombre de quien lo recibe: ...#carla o ...#jose-luis
  const leerNombre = () => {
    let t = location.hash.slice(1);
    try { t = decodeURIComponent(t); } catch {}
    return t.replace(/[-_+]+/g, ' ').replace(/[^\p{L}\p{N} .]/gu, '').trim().slice(0, 28).replace(/(^|\s)\p{L}/gu, l => l.toUpperCase());
  };

  const pos = [0, 0, 0], meta = [0, 0, 0], vel = [0, 0, 0];   // dónde está y a dónde va cada franja
  const hallados = new Set();
  let jugadas = 0, arrastre = null, ultimo = '', reloj = 0, fijo = '';

  franjas.forEach((f, b) => {
    f.innerHTML = PERSONAJES.map(p => `<div class="celda" style="background:${p.fondo};color:${p.tinta}"><p>${p.frases[b]}</p><svg viewBox="0 0 480 ${ALTO[b]}" aria-hidden="true">${p[PARTES[b]]}</svg></div>`).join('');
  });
  const celdas = franjas.map(f => [...f.children]);

  function pintar() {
    celdas.forEach((fila, b) => fila.forEach((c, i) => {
      const d = mod(i - pos[b] + N / 2) - N / 2;
      const seVe = Math.abs(d) < 1;
      c.style.visibility = seVe ? '' : 'hidden';
      if (seVe) c.style.transform = `translate3d(${(d * 100).toFixed(2)}%,0,0)`;
    }));
  }

  function ciclo() {
    let mueve = false;
    for (let b = 0; b < 3; b++) {
      if (arrastre?.b === b) { mueve = true; continue; }
      const falta = meta[b] - pos[b];
      if (Math.abs(falta) < .0008 && Math.abs(vel[b]) < .0008) { pos[b] = meta[b]; vel[b] = 0; continue; }
      if (quieto) { pos[b] = meta[b]; continue; }
      vel[b] = vel[b] * .76 + falta * .058; pos[b] += vel[b]; mueve = true;
    }
    pintar();
    if (!mueve) revisar();
    requestAnimationFrame(ciclo);
  }

  const mensajeBase = () => {
    if (hallados.size === N) return 'Ya están todos. Solo faltabas tú. Feliz Navidad.';
    if (jugadas < 3) return 'Feliz Navidad de Mengana. Desliza las franjas y arma a cualquiera.';
    const n = leerNombre();
    return `Esta Navidad brindamos por cualquiera. O sea, por ti${n ? ', ' + n : ''}.`;
  };
  const decir = t => { if (t !== fijo) mensaje.textContent = fijo = t; };

  function revisar() {
    const m = meta.map(mod), clave = m.join();
    if (clave === ultimo) return;
    ultimo = clave;
    franjas.forEach((f, b) => { f.setAttribute('aria-valuenow', m[b] + 1); f.setAttribute('aria-valuetext', PERSONAJES[m[b]].frases[b]); });
    m.forEach((i, b) => frase[b].textContent = PERSONAJES[i].frases[b] + ' ');
    const completo = m[0] === m[1] && m[1] === m[2];
    document.body.classList.toggle('completo', completo && jugadas > 0);
    clearTimeout(reloj);
    if (completo && jugadas > 0) {
      const nuevo = !hallados.has(m[0]);
      hallados.add(m[0]);
      const p = PERSONAJES[m[0]];
      if (hallados.size < N) {
        decir(`${p.nombre}, de una sola pieza. ${hallados.size === 1 ? 'Va 1' : 'Van ' + hallados.size} de ${N}.`);
        reloj = setTimeout(() => decir(mensajeBase()), 4200);
      } else decir(mensajeBase());
      Musica.brillo(); if (nuevo) celebrar();
    } else decir(mensajeBase());
  }

  function mover(b, pasos) { meta[b] = Math.round(meta[b]) + pasos; jugadas++; if (quiere) musica(true); document.body.classList.remove('completo'); }

  function mezclar() {
    let m;
    do m = [0, 1, 2].map(() => Math.random() * N | 0); while (new Set(m).size < 3 || m.some((x, b) => x === mod(meta[b])));
    m.forEach((x, b) => setTimeout(() => mover(b, mod(x - meta[b]) + (b % 2 ? -N : 0)), quieto ? 0 : b * 130));
  }

  // Arrastrar, tocar, teclado
  franjas.forEach((f, b) => {
    f.addEventListener('pointerdown', e => {
      if (e.button) return;
      arrastre = { b, x: e.clientX, desde: pos[b], antes: meta[b], t: e.timeStamp, movio: false };
      f.setPointerCapture(e.pointerId);
    });
    f.addEventListener('pointermove', e => {
      if (arrastre?.b !== b) return;
      const dx = e.clientX - arrastre.x;
      if (Math.abs(dx) > 6) arrastre.movio = true;
      if (arrastre.movio) { pos[b] = arrastre.desde - dx / Math.min(innerWidth, 720); document.body.classList.remove('completo'); }
    });
    const soltar = e => {
      if (arrastre?.b !== b) return;
      const a = arrastre, dx = e.clientX - a.x; arrastre = null;
      if (e.type === 'pointercancel') { ultimo = ''; return; }
      if (!a.movio) return mover(b, e.clientX < innerWidth * .3 ? -1 : 1);
      let destino = Math.round(pos[b]);
      if (destino === Math.round(a.antes) && Math.abs(dx) > 28 && e.timeStamp - a.t < 500) destino -= Math.sign(dx);
      if (destino !== a.antes) mover(b, destino - Math.round(a.antes)); else ultimo = '';
    };
    f.addEventListener('pointerup', soltar);
    f.addEventListener('pointercancel', soltar);
    f.addEventListener('keydown', e => {
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key], salto = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (paso) { mover(b, paso); e.preventDefault(); }
      if (salto) { franjas[(b + salto + 3) % 3].focus(); e.preventDefault(); }
    });
  });
  document.getElementById('mezclar').addEventListener('click', mezclar);

  // Los ojos siguen a quien mira
  const pupilas = [...document.querySelectorAll('.pupila')];
  addEventListener('pointermove', e => {
    const w = innerWidth < 900 ? .5 : .68, x = Math.max(-1, Math.min(1, (e.clientX / innerWidth - w) * 2.4)), y = Math.max(-1, Math.min(1, (e.clientY / innerHeight - .2) * 2));
    pupilas.forEach(p => p.setAttribute('transform', `translate(${x * p.dataset.r} ${y * p.dataset.r})`));
  });

  // Papel picado hecho con las franjas del logo
  function celebrar() {
    if (quieto) return;
    const cx = innerWidth * (innerWidth < 900 ? .5 : .68), cy = innerHeight * .4;
    for (let i = 0; i < 46; i++) {
      const s = document.createElement('i'); s.className = 'papel';
      s.style.cssText = `width:${8 + Math.random() * 8}px;height:${18 + Math.random() * 26}px;background:${Object.values(C)[i % 8]}`;
      document.body.append(s);
      const a = Math.random() * 6.28, r = 160 + Math.random() * innerWidth * .4, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .6;
      s.animate([{ transform: `translate(${cx}px,${cy}px) scale(.2)` }, { transform: `translate(${x}px,${y}px) rotate(${a * 90}deg)`, offset: .4, easing: 'ease-in' }, { transform: `translate(${x}px,${innerHeight + 60}px) rotate(${a * 260}deg)` }], { duration: 1700 + Math.random() * 900, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => s.remove();
    }
  }

  // Música: arranca con la primera jugada (el navegador no la permite antes) y se apaga con el botón
  const boton = document.getElementById('sonido');
  let quiere = true;
  const quienes = () => pos.map(p => mod(Math.round(p)));
  function musica(si) {
    if (si) Musica.iniciar(quienes); else Musica.parar();
    boton.setAttribute('aria-pressed', Musica.suena);
    boton.textContent = Musica.suena ? 'Con música' : 'Sin música';
  }
  boton.addEventListener('click', () => { quiere = !Musica.suena; musica(quiere); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (Musica.suena) Musica.parar(); } else if (quiere && jugadas) musica(true); });
  addEventListener('hashchange', () => decir(mensajeBase()));

  // Empieza como logo y se desarma en personas
  window.saludo = { pos, meta, pintar, detener: false };
  pintar(); revisar(); requestAnimationFrame(ciclo);
  setTimeout(() => { if (!jugadas && !arrastre && !window.saludo.detener) { meta[0] = 1; setTimeout(() => meta[1] ||= -3, quieto ? 0 : 140); setTimeout(() => meta[2] ||= 2, quieto ? 0 : 280); } }, 1500);
}
