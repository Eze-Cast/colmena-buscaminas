const TAMANOS = {
  chico: { radio: 4, abejas: 9 },
  mediano: { radio: 5, abejas: 16 },
  grande: { radio: 6, abejas: 26 },
};

const LADO = 40;
const SEPARACION = 47;
const ESPERA_MARCA = 420;

const elemento = (id) => document.getElementById(id);
const svg = elemento("panal");
const grupos = new Map();

let panal;
let tamano = "chico";
let modoMarca = false;
let inicio = 0;
let reloj = 0;
let foco = null;

const hexagono = Array.from({ length: 6 }, (_, i) => {
  const angulo = (Math.PI / 180) * (60 * i - 90);
  return `${(LADO * Math.cos(angulo)).toFixed(2)},${(LADO * Math.sin(angulo)).toFixed(2)}`;
}).join(" ");

const ABEJA = `
  <g class="abeja">
    <ellipse class="ala" cx="-8" cy="-14" rx="8" ry="12" transform="rotate(-24 -8 -14)" />
    <ellipse class="ala" cx="8" cy="-14" rx="8" ry="12" transform="rotate(24 8 -14)" />
    <ellipse cx="0" cy="5" rx="19" ry="14" fill="#4a2500" />
    <path d="M-6 -8v26M5 -8v26" stroke="#ffc233" stroke-width="5.5" />
    <circle cx="-13" cy="2" r="2.4" fill="#fff" />
  </g>`;

const BANDERA = `
  <g class="bandera">
    <path d="M-8 18V-18L14 -8L-8 2" />
  </g>`;

function posicion({ q, r }) {
  return {
    x: SEPARACION * Math.sqrt(3) * (q + r / 2),
    y: SEPARACION * 1.5 * r,
  };
}

function formatoTiempo(segundos) {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
}

function segundosJugados() {
  return inicio ? Math.floor((performance.now() - inicio) / 1000) : 0;
}

function leerRecord() {
  return Number(localStorage.getItem(`colmena-record-${tamano}`)) || null;
}

function mostrarRecord() {
  const record = leerRecord();
  elemento("record").textContent = record ? formatoTiempo(record) : "Sin marca";
}

function actualizarMarcadores() {
  elemento("abejas").textContent = panal.totalAbejas - panal.marcadas;
  elemento("tiempo").textContent = formatoTiempo(segundosJugados());
}

function detenerReloj() {
  clearInterval(reloj);
  reloj = 0;
}

function describir(celda) {
  const lugar = `Fila ${celda.r + panal.radio + 1}, celda ${celda.q + panal.radio + 1}`;
  if (celda.marcada) return `${lugar}, marcada`;
  if (!celda.abierta) return `${lugar}, cerrada`;
  if (celda.abeja) return `${lugar}, abeja`;
  return `${lugar}, ${celda.numero === 0 ? "vacía" : `${celda.numero} alrededor`}`;
}

function pintar(celda) {
  const grupo = grupos.get(celda);
  const contenido = grupo.querySelector(".contenido");

  grupo.classList.toggle("abierta", celda.abierta);
  grupo.classList.toggle("marcada", celda.marcada);
  grupo.classList.toggle("con-abeja", celda.abierta && celda.abeja);
  grupo.setAttribute("aria-label", describir(celda));

  if (celda.marcada) {
    contenido.innerHTML = BANDERA;
  } else if (celda.abierta && celda.abeja) {
    contenido.innerHTML = ABEJA;
  } else if (celda.abierta && celda.numero) {
    contenido.innerHTML = `<text class="n${celda.numero}">${celda.numero}</text>`;
  } else {
    contenido.innerHTML = "";
  }
}

function enfocar(celda) {
  if (foco) grupos.get(foco)?.setAttribute("tabindex", "-1");
  foco = celda;
  grupos.get(celda).setAttribute("tabindex", "0");
}

function construir() {
  const { radio, abejas } = TAMANOS[tamano];
  const ancho = SEPARACION * Math.sqrt(3) * (radio * 2 + 1) + 8;
  const alto = SEPARACION * (radio * 3 + 2) + 16;

  detenerReloj();
  inicio = 0;
  foco = null;
  panal = new Panal(radio, abejas);
  grupos.clear();
  svg.setAttribute("viewBox", `${-ancho / 2} ${-alto / 2} ${ancho} ${alto}`);
  svg.replaceChildren();

  for (const celda of [...panal.celdas.values()].sort((a, b) => a.r - b.r)) {
    const grupo = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const { x, y } = posicion(celda);

    grupo.setAttribute("class", "celda");
    grupo.setAttribute("role", "button");
    grupo.setAttribute("tabindex", "-1");
    grupo.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    grupo.innerHTML = `
      <polygon class="cara" points="${hexagono}" />
      <polygon class="tapa" points="${hexagono}" />
      <g class="contenido"></g>`;
    grupo.celda = celda;
    grupos.set(celda, grupo);
    svg.append(grupo);
    pintar(celda);
  }

  enfocar(panal.celda(0, 0));
  elemento("aviso").textContent = "";
  mostrarRecord();
  actualizarMarcadores();
}

function perder(culpables) {
  panal.terminado = true;
  detenerReloj();
  culpables.forEach((celda) => grupos.get(celda).classList.add("picada"));

  [...panal.celdas.values()]
    .filter((celda) => celda.abeja && !celda.abierta)
    .forEach((celda, i) => {
      setTimeout(() => {
        if (!grupos.has(celda)) return;
        celda.marcada = false;
        celda.abierta = true;
        pintar(celda);
      }, 60 * (i + 1));
    });

  elemento("aviso").textContent = "Despertaste a las abejas. Prueba con un panal nuevo.";
}

function ganar() {
  const segundos = Math.max(segundosJugados(), 1);
  const record = leerRecord();
  const mejora = !record || segundos < record;

  panal.terminado = true;
  detenerReloj();
  if (mejora) localStorage.setItem(`colmena-record-${tamano}`, segundos);
  mostrarRecord();

  for (const [celda, grupo] of grupos) {
    const distancia = Math.max(Math.abs(celda.q), Math.abs(celda.r), Math.abs(celda.q + celda.r));
    setTimeout(() => grupo.classList.add("ganada"), distancia * 110);
  }

  elemento("aviso").textContent = mejora
    ? `Panal lleno de miel. Nuevo récord: ${formatoTiempo(segundos)}.`
    : `Panal lleno de miel en ${formatoTiempo(segundos)}.`;
}

function abrir(celda) {
  const abiertas = panal.abrir(celda);
  if (!abiertas.length) return;

  if (!inicio) {
    inicio = performance.now();
    reloj = setInterval(actualizarMarcadores, 500);
  }

  abiertas.forEach((abierta, i) => {
    setTimeout(() => grupos.has(abierta) && pintar(abierta), Math.min(i * 9, 350));
  });

  const abejas = abiertas.filter((abierta) => abierta.abeja);
  if (abejas.length) perder(abejas);
  else if (panal.ganado) ganar();
}

function marcar(celda) {
  if (!panal.marcar(celda)) return;
  pintar(celda);
  actualizarMarcadores();
  navigator.vibrate?.(20);
}

function moverFoco(evento, celda) {
  const direcciones = {
    ArrowRight: [1, 0],
    ArrowLeft: [-1, 0],
    ArrowUp: celda.r % 2 ? [1, -1] : [0, -1],
    ArrowDown: celda.r % 2 ? [-1, 1] : [0, 1],
  };
  const direccion = direcciones[evento.key];
  if (!direccion) return false;

  const destino = panal.celda(celda.q + direccion[0], celda.r + direccion[1]);
  if (destino) {
    enfocar(destino);
    grupos.get(destino).focus();
  }
  return true;
}

let presion = 0;
let marcadaPorPresion = false;

const celdaDe = (evento) => evento.target.closest(".celda")?.celda;

svg.addEventListener("pointerdown", (evento) => {
  const celda = celdaDe(evento);
  marcadaPorPresion = false;
  if (!celda || evento.pointerType === "mouse") return;

  presion = setTimeout(() => {
    marcadaPorPresion = true;
    marcar(celda);
  }, ESPERA_MARCA);
});

["pointerup", "pointercancel", "pointerleave"].forEach((tipo) => {
  svg.addEventListener(tipo, () => clearTimeout(presion));
});

svg.addEventListener("click", (evento) => {
  const celda = celdaDe(evento);
  if (!celda || marcadaPorPresion) return;

  enfocar(celda);
  if (modoMarca && !celda.abierta) marcar(celda);
  else abrir(celda);
});

svg.addEventListener("contextmenu", (evento) => {
  evento.preventDefault();
  const celda = celdaDe(evento);
  if (celda && !marcadaPorPresion && evento.pointerType !== "touch") marcar(celda);
});

svg.addEventListener("keydown", (evento) => {
  const celda = celdaDe(evento);
  if (!celda) return;

  if (moverFoco(evento, celda)) {
    evento.preventDefault();
  } else if (evento.key === "Enter" || evento.key === " ") {
    evento.preventDefault();
    abrir(celda);
  } else if (evento.key.toLowerCase() === "m") {
    marcar(celda);
  }
});

elemento("nuevo").addEventListener("click", construir);

elemento("modo-marca").addEventListener("click", (evento) => {
  modoMarca = !modoMarca;
  evento.currentTarget.setAttribute("aria-pressed", modoMarca);
});

document.querySelectorAll('[name="tamano"]').forEach((opcion) => {
  opcion.addEventListener("change", () => {
    tamano = opcion.value;
    construir();
  });
});

construir();
