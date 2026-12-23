class Panal {
  static VECINOS = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
  ];

  constructor(radio, abejas) {
    this.radio = radio;
    this.totalAbejas = abejas;
    this.celdas = new Map();
    this.sembrado = false;
    this.terminado = false;

    for (let q = -radio; q <= radio; q += 1) {
      const desde = Math.max(-radio, -q - radio);
      const hasta = Math.min(radio, -q + radio);

      for (let r = desde; r <= hasta; r += 1) {
        this.celdas.set(Panal.clave(q, r), {
          q,
          r,
          abeja: false,
          abierta: false,
          marcada: false,
          numero: 0,
        });
      }
    }
  }

  static clave(q, r) {
    return `${q},${r}`;
  }

  celda(q, r) {
    return this.celdas.get(Panal.clave(q, r));
  }

  vecinas(celda) {
    return Panal.VECINOS.map(([dq, dr]) => this.celda(celda.q + dq, celda.r + dr)).filter(Boolean);
  }

  sembrar(inicial) {
    const protegidas = new Set([inicial, ...this.vecinas(inicial)]);
    const libres = [...this.celdas.values()].filter((celda) => !protegidas.has(celda));

    for (let i = libres.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [libres[i], libres[j]] = [libres[j], libres[i]];
    }

    libres.slice(0, this.totalAbejas).forEach((celda) => {
      celda.abeja = true;
    });

    for (const celda of this.celdas.values()) {
      celda.numero = this.vecinas(celda).filter((vecina) => vecina.abeja).length;
    }

    this.sembrado = true;
  }

  abrir(celda) {
    if (this.terminado || celda.marcada) return [];
    if (!this.sembrado) this.sembrar(celda);
    if (celda.abierta) return this.abrirAlrededor(celda);

    const abiertas = [];
    let capa = [celda];

    while (capa.length) {
      const siguiente = new Set();

      for (const actual of capa) {
        if (actual.abierta || actual.marcada) continue;
        actual.abierta = true;
        abiertas.push(actual);
        if (actual.abeja || actual.numero > 0) continue;
        this.vecinas(actual).forEach((vecina) => siguiente.add(vecina));
      }

      capa = [...siguiente];
    }

    return abiertas;
  }

  abrirAlrededor(celda) {
    const vecinas = this.vecinas(celda);
    const marcadas = vecinas.filter((vecina) => vecina.marcada).length;

    if (celda.numero === 0 || marcadas !== celda.numero) return [];
    return vecinas.filter((vecina) => !vecina.abierta && !vecina.marcada).flatMap((vecina) => this.abrir(vecina));
  }

  marcar(celda) {
    if (this.terminado || celda.abierta) return false;
    celda.marcada = !celda.marcada;
    return true;
  }

  get marcadas() {
    return [...this.celdas.values()].filter((celda) => celda.marcada).length;
  }

  get ganado() {
    return this.sembrado && [...this.celdas.values()].every((celda) => celda.abierta !== celda.abeja);
  }
}
