//pizza.js -> desenha as pizzas em SVG a partir dos ingredientes do menu;
//
//COMO SE USA -> só é preciso uma função: PizzaSVG(nome, ingredientes, centroX, centroY, foto);
//  const pizza = PizzaSVG("Margherita", "Molho de tomate, mozzarella, orégãos", 260, 260);
//  pizza.base         -> a tábua, a massa, o molho e o queijo (texto SVG);
//  pizza.ingredientes -> as peças por cima, que caem na animação (texto SVG);
//o resto deste ficheiro são as peças do desenho -> para mudar o site não é preciso mexer aqui;
//para pôr um ingrediente novo, junta-o à lista Ingredientes (parte 3) com a palavra que aparece no menu;
//os gradientes e filtros (#pMassa, #pGrao...) estao no inicio do index.html;
//
//como esta dividido:
//  1. FERRAMENTAS     -> numeros aleatorios, formas tortas e manchas;
//  2. BASE DA PIZZA   -> tabua, massa, molho, queijo, cortes, calzone e foto;
//  2b. OUTROS PRATOS  -> burrata inteira e ovos cozidos, que não são pizza;
//  3. INGREDIENTES    -> um desenho para cada ingrediente;
//  4. ESPALHAR        -> mete os ingredientes na pizza sem ficarem uns em cima dos outros;

//======================================================================;
//1. FERRAMENTAS e 2. BASE DA PIZZA;
//======================================================================;

//aleatorio com semente -> a mesma pizza sai sempre igual, mas cada pizza é diferente;
function Aleatorio(semente) {
  let h = 2166136261;
  for (let i = 0; i < semente.length; i++) {
    h = Math.imul(h ^ semente.charCodeAt(i), 16777619); //o nome da pizza passa a numero;
  }
  return function () {
    h += 0x6D2B79F5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; //da entre 0 e 1;
  };
}

//numero ao calhas entre a e b;
function Entre(r, a, b) {
  return a + r() * (b - a);
}

//circulo torto -> a massa, o molho e o queijo parecem feitos a mao;
function Bolha(cx, cy, raio, ondulacao, r) {
  const n = 28; //pontos a volta do circulo;
  const f1 = Entre(r, 0, 6), f2 = Entre(r, 0, 6), f3 = Entre(r, 0, 6);
  const pontos = [];
  for (let i = 0; i < n; i++) {
    const angulo = i / n * Math.PI * 2;
    //junto tres ondas diferentes -> a borda fica torta mas sem bicos;
    const onda = Math.sin(3 * angulo + f1) * .5 + Math.sin(5 * angulo + f2) * .3 + Math.sin(9 * angulo + f3) * .2;
    const k = 1 + ondulacao * onda + Entre(r, -ondulacao, ondulacao) * .25;
    pontos.push([cx + Math.cos(angulo) * raio * k, cy + Math.sin(angulo) * raio * k]);
  }
  //curva entre os pontos (catmull-rom) -> sem isto ficava aos bicos;
  let d = "M" + pontos[0][0].toFixed(1) + " " + pontos[0][1].toFixed(1);
  for (let i = 0; i < n; i++) {
    const p0 = pontos[(i - 1 + n) % n], p1 = pontos[i], p2 = pontos[(i + 1) % n], p3 = pontos[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

//manchas entre dois raios -> uso para o queimado da massa, do queijo e para o molho que aparece;
function Manchas(r, cx, cy, quantidade, raioMin, raioMax, desenho) {
  let svg = "";
  for (let i = 0; i < quantidade; i++) {
    const angulo = Entre(r, 0, Math.PI * 2);
    const distancia = Math.sqrt(Entre(r, raioMin * raioMin / (raioMax * raioMax), 1)) * raioMax; //com a raiz espalham por igual, sem ela ficavam todas no meio;
    svg += desenho(cx + Math.cos(angulo) * distancia, cy + Math.sin(angulo) * distancia, angulo);
  }
  return svg;
}

//tabua e sombra -> fica por baixo de tudo;
function Tabua(cx, cy) {
  return `
    <ellipse cx="${cx}" cy="${cy + 16}" rx="250" ry="244" fill="#2B2724" opacity=".3" filter="url(#pSombraChao)"/>
    <circle cx="${cx}" cy="${cy}" r="256" fill="url(#pMadeira)" filter="url(#pVeios)"/>
    <circle cx="${cx}" cy="${cy}" r="255" fill="none" stroke="#6E4420" stroke-width="2.5"/>
    <circle cx="${cx}" cy="${cy}" r="249" fill="none" stroke="#E0B484" stroke-width="1.5" opacity=".35"/>
    <ellipse cx="${cx}" cy="${cy + 8}" rx="236" ry="234" fill="#3A1F0C" opacity=".4" filter="url(#pDesfoque)"/>`;
}

//massa -> borda com bolhas e queimados como quando sai do forno;
function DesenharMassa(cx, cy, r) {
  const bolhas = Manchas(r, cx, cy, 10, 212, 226, function (x, y, a) {
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Entre(r, 6, 13).toFixed(1)}" ry="${Entre(r, 3, 6).toFixed(1)}" transform="rotate(${(a * 57.3 + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#FBE3B4" opacity=".55"/>`;
  });
  const queimado = Manchas(r, cx, cy, 22, 200, 228, function (x, y, a) {
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Entre(r, 2.5, 8).toFixed(1)}" ry="${Entre(r, 2, 4.5).toFixed(1)}" transform="rotate(${(a * 57.3 + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#3B200E" opacity="${Entre(r, .3, .75).toFixed(2)}"/>`;
  });
  return `
    <path d="${Bolha(cx, cy, 230, .012, r)}" fill="url(#pMassa)" filter="url(#pGrao)"/>
    <g filter="url(#pDesfoqueLeve)">${bolhas}${queimado}</g>`;
}

//molho -> a cor depende do molho, e tem sombra onde a borda toca;
function DesenharMolho(cx, cy, molho, r) {
  let cor = "url(#pMolhoTomate)";
  if (molho === "carbonara") cor = "url(#pMolhoCarbonara)";
  if (molho === "bolonhesa") cor = "url(#pMolhoBolonhesa)";
  return `
    <path d="${Bolha(cx, cy, 200, .025, r)}" fill="${cor}" filter="url(#pOrganico)"/>
    <circle cx="${cx}" cy="${cy}" r="203" fill="none" stroke="#5E3415" stroke-width="7" opacity=".35" filter="url(#pDesfoque)"/>
    <circle cx="${cx}" cy="${cy}" r="217" fill="none" stroke="#FFE8BE" stroke-width="9" opacity=".3" filter="url(#pDesfoque)"/>`;
}

//queijo -> derretido, com o molho a aparecer, tostado e brilho;
function DesenharQueijo(cx, cy, molho, r) {
  let corEspreita = "#A9341E";
  if (molho === "carbonara") corEspreita = "#E7D6B0";
  if (molho === "bolonhesa") corEspreita = "#7A3018";

  const pingos = Manchas(r, cx, cy, 6, 150, 168, function (x, y) {
    return `<path d="${Bolha(x, y, Entre(r, 12, 20), .2, r)}" fill="#EFCF8C"/>`;
  });
  const molhoEspreita = Manchas(r, cx, cy, 7, 40, 160, function (x, y) {
    return `<path d="${Bolha(x, y, Entre(r, 4, 9), .3, r)}" fill="${corEspreita}" opacity=".55"/>`;
  });
  const tostado = Manchas(r, cx, cy, 16, 20, 175, function (x, y) {
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Entre(r, 6, 16).toFixed(1)}" ry="${Entre(r, 4, 10).toFixed(1)}" fill="#C4802F" opacity="${Entre(r, .15, .38).toFixed(2)}"/>`;
  });
  const brilhos = Manchas(r, cx, cy, 14, 10, 165, function (x, y) {
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Entre(r, 4, 11).toFixed(1)}" ry="${Entre(r, 2, 4).toFixed(1)}" fill="#FFFFFF" opacity="${Entre(r, .2, .45).toFixed(2)}"/>`;
  });
  return `
    <g filter="url(#pOrganico)">
      <path d="${Bolha(cx, cy, 180, .06, r)}" fill="url(#pQueijo)"/>
      ${pingos}
    </g>
    <g filter="url(#pDesfoqueLeve)">${molhoEspreita}</g>
    <g filter="url(#pDesfoque)">${tostado}</g>
    <g filter="url(#pDesfoqueLeve)">${brilhos}</g>`;
}

//cortes das fatias -> uma linha escura e uma clara ao lado para parecer o corte da faca;
function DesenharCortes(cx, cy, r) {
  let svg = "";
  for (const angulo of [0, 60, 120]) {
    const rodar = angulo + Entre(r, -4, 4); //cada corte fica um bocado torto, como feito a mao;
    svg += `<g transform="rotate(${rodar} ${cx} ${cy})">
      <path d="M${cx} ${cy - 226} L${cx} ${cy + 226}" stroke="#5A3A1E" stroke-width="1.4" opacity=".28"/>
      <path d="M${cx + 1.5} ${cy - 226} L${cx + 1.5} ${cy + 226}" stroke="#FFF6E2" stroke-width="1.4" opacity=".25"/>
    </g>`;
  }
  return svg;
}

//junta tudo de baixo para cima;
function DesenharBase(cx, cy, molho, semente) {
  const r = Aleatorio("base" + semente);
  return Tabua(cx, cy) +
    DesenharMassa(cx, cy, r) +
    DesenharMolho(cx, cy, molho, r) +
    DesenharQueijo(cx, cy, molho, r) +
    DesenharCortes(cx, cy, r) +
    `<ellipse cx="${cx - 60}" cy="${cy - 80}" rx="120" ry="80" fill="url(#pBrilho)" opacity=".35"/>`;
}

//calzone fechada -> meia lua dobrada com a borda apertada;
function DesenharCalzone(cx, cy, semente) {
  const r = Aleatorio("calzone" + semente);
  const forma = `M${cx - 214} ${cy + 40} C ${cx - 214} ${cy - 150}, ${cx + 214} ${cy - 150}, ${cx + 214} ${cy + 40} C ${cx + 120} ${cy + 96}, ${cx - 120} ${cy + 96}, ${cx - 214} ${cy + 40} Z`;

  //a borda é feita com bolinhas de massa;
  let borda = "";
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const x = cx - 214 + t * 428;
    const y = cy + 40 + Math.sin(t * Math.PI) * 56 - 4;
    const cor = i % 2 === 0 ? "#C58A47" : "#D9A15C";
    borda += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="12" ry="9" fill="${cor}" transform="rotate(${(t * 60 - 30).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }

  let tostado = "";
  for (let i = 0; i < 18; i++) {
    tostado += `<ellipse cx="${Entre(r, cx - 170, cx + 170).toFixed(1)}" cy="${Entre(r, cy - 90, cy + 30).toFixed(1)}" rx="${Entre(r, 3, 10).toFixed(1)}" ry="${Entre(r, 2, 5).toFixed(1)}" fill="#6B3A15" opacity="${Entre(r, .2, .55).toFixed(2)}"/>`;
  }

  return `
    ${Tabua(cx, cy)}
    <path d="${forma}" transform="translate(0 8)" fill="#3A1F0C" opacity=".45" filter="url(#pDesfoque)"/>
    <path d="${forma}" fill="url(#pCalzone)" filter="url(#pGrao)"/>
    <g>${borda}</g>
    <g filter="url(#pDesfoqueLeve)">${tostado}</g>
    <g stroke="#6B3A15" stroke-width="3" stroke-linecap="round" opacity=".55">
      <path d="M${cx - 40} ${cy - 60} l18 -14"/><path d="M${cx + 10} ${cy - 66} l18 -14"/><path d="M${cx + 60} ${cy - 56} l18 -14"/>
    </g>
    <path d="M${cx + 64} ${cy - 50} q6 10 -4 16" fill="#A8341E" opacity=".8"/>
    <ellipse cx="${cx - 50}" cy="${cy - 70}" rx="110" ry="40" fill="url(#pBrilho)" opacity=".4"/>`;
}

//se o prato tiver foto no menu.json mostra a foto em circulo em vez do desenho;
function DesenharFoto(cx, cy, foto) {
  return `
    ${Tabua(cx, cy)}
    <clipPath id="corte${cx}${cy}"><circle cx="${cx}" cy="${cy}" r="230"/></clipPath>
    <image href="${foto}" x="${cx - 230}" y="${cy - 230}" width="460" height="460" preserveAspectRatio="xMidYMid slice" clip-path="url(#corte${cx}${cy})"/>`;
}

//a carbonara e a bolonhesa nao levam molho de tomate -> muda a cor;
function MolhoDe(texto) {
  if (/molho carbonara/i.test(texto)) return "carbonara";
  if (/molho bolonhesa/i.test(texto)) return "bolonhesa";
  return "tomate";
}

//devolve a base e os ingredientes separados -> a animacao so mexe nos ingredientes;
function PizzaSVG(nome, texto, cx, cy, foto) {
  if (foto) return { base: DesenharFoto(cx, cy, foto), ingredientes: "" };
  if (/^burrata \(/i.test(nome)) return DesenharPratoBurrata(cx, cy, nome); //"Burrata (unidade)" dos extras vem sozinha -> a pizza Burrata não tem o parêntese, por isso continua pizza;
  if (/^ovo cozido/i.test(nome)) return DesenharPratoOvos(cx, cy, nome); //o ovo dos extras também vem sozinho;
  if (/calzone fechada/i.test(nome)) return { base: DesenharCalzone(cx, cy, nome), ingredientes: "" };
  const outro = OutroPrato(nome, cx, cy); //massas, entradas, pratos e saladas -> cada um tem o seu desenho (parte 2c);
  if (outro) return outro;
  return {
    base: DesenharBase(cx, cy, MolhoDe(texto), nome),
    ingredientes: DesenharIngredientes(nome, texto, cx, cy)
  };
}

//======================================================================;
//2b. OUTROS PRATOS -> a burrata e os ovos dos extras vêm sozinhos, por isso aparecem em cima da tábua sem pizza;
//======================================================================;

//pimenta e flor de sal por cima -> pontinhos pretos e brancos tortos, como quando se tempera à mão;
function Tempero(r, quantos, raio) {
  let s = "";
  for (let i = 0; i < quantos; i++) {
    const a = Entre(r, 0, Math.PI * 2);
    const d = Math.sqrt(r()) * raio; //com a raiz espalham por igual;
    const x = (Math.cos(a) * d).toFixed(1);
    const y = (Math.sin(a) * d).toFixed(1);
    if (r() < .6) s += `<circle cx="${x}" cy="${y}" r="${Entre(r, .7, 1.6).toFixed(1)}" fill="#2A211B" opacity=".75"/>`;
    else s += `<rect x="${x}" y="${y}" width="${Entre(r, 1.5, 3).toFixed(1)}" height="${Entre(r, 1.2, 2.4).toFixed(1)}" fill="#FFF" opacity=".9" transform="rotate(${Entre(r, 0, 90).toFixed(0)} ${x} ${y})"/>`;
  }
  return s;
}

//burrata vista de cima -> bola branca e macia com o nó ao meio, aberta de lado com o recheio (stracciatella) a sair;
function DesenharBolaBurrata(r) {
  const rasgo = .75; //ângulo do lado aberto, em radianos -> fica em baixo à direita;
  const rx = Math.cos(rasgo), ry = Math.sin(rasgo);
  const graus = (rasgo * 57.3).toFixed(0);

  //fiozinhos de recheio -> a stracciatella é queijo desfiado em natas, por isso tem fios por cima;
  let fios = "";
  for (let i = 0; i < 22; i++) {
    const d = Entre(r, 70, 150);
    const x = rx * d + Entre(r, -26, 26);
    const y = ry * d + Entre(r, -26, 26);
    const cor = r() < .5 ? "#FFFFFF" : "#E3D4B6";
    fios += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${Entre(r, -7, 7).toFixed(1)} ${Entre(r, -5, 5).toFixed(1)} ${Entre(r, -12, 12).toFixed(1)} ${Entre(r, -3, 9).toFixed(1)}" stroke="${cor}" stroke-width="${Entre(r, 1.2, 2.4).toFixed(1)}" stroke-linecap="round" fill="none" opacity=".85"/>`;
  }

  //recheio a escorrer pela tábua -> forma redonda e lisa porque é cremoso, com sombra por baixo e brilho por cima;
  const poca = rx * 128, pocaY = ry * 128;
  const recheio = `
    <path d="${Bolha(poca + 4, pocaY + 6, 56, .14, r)}" fill="#2B160A" opacity=".35" filter="url(#pDesfoque)"/>
    <path d="${Bolha(poca, pocaY, 54, .14, r)}" fill="url(#pRecheio)"/>
    <path d="M${(rx * 60 - ry * 34).toFixed(1)} ${(ry * 60 + rx * 34).toFixed(1)} Q${(rx * 100).toFixed(1)} ${(ry * 100).toFixed(1)} ${(poca - ry * 46).toFixed(1)} ${(pocaY + rx * 46).toFixed(1)} L${(poca + ry * 46).toFixed(1)} ${(pocaY - rx * 46).toFixed(1)} Q${(rx * 100).toFixed(1)} ${(ry * 100).toFixed(1)} ${(rx * 60 + ry * 34).toFixed(1)} ${(ry * 60 - rx * 34).toFixed(1)} Z" fill="#F6EEDD"/>
    ${fios}
    <ellipse cx="${(poca - 14).toFixed(1)}" cy="${(pocaY - 16).toFixed(1)}" rx="16" ry="7" fill="#FFF" opacity=".7" transform="rotate(-25 ${(poca - 14).toFixed(1)} ${(pocaY - 16).toFixed(1)})" filter="url(#pDesfoqueLeve)"/>`;

  //pregas do nó -> a burrata fecha-se como um saquinho, por isso as pregas saem do meio, suaves e desfocadas;
  let pregas = "";
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + Entre(r, -.25, .25);
    const l = Entre(r, 24, 40);
    const curva = Entre(r, 4, 9);
    const x2 = Math.cos(a) * l, y2 = Math.sin(a) * l;
    const meioX = (x2 / 2 - Math.sin(a) * curva).toFixed(1), meioY = (y2 / 2 + Math.cos(a) * curva).toFixed(1);
    pregas += `<path d="M${(Math.cos(a) * 10).toFixed(1)} ${(Math.sin(a) * 10).toFixed(1)} Q${meioX} ${meioY} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#BFAE8A" stroke-width="5" stroke-linecap="round" fill="none" opacity=".22"/>`;
    pregas += `<path d="M${(Math.cos(a + .25) * 10).toFixed(1)} ${(Math.sin(a + .25) * 10).toFixed(1)} Q${meioX} ${meioY} ${(Math.cos(a + .2) * l * .85).toFixed(1)} ${(Math.sin(a + .2) * l * .85).toFixed(1)}" stroke="#FFF" stroke-width="3" stroke-linecap="round" fill="none" opacity=".45"/>`;
  }

  //azeite -> fio fino a escorrer por cima; amarelo transparente com brilho para parecer líquido;
  const azeite = `
    <path d="M-62 -40 C -30 -66, 22 -64, 44 -30 C 56 -10, 52 14, 40 30" stroke="#C9A632" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".5"/>
    <path d="M-58 -42 C -30 -63, 18 -61, 40 -32" stroke="#FFF3B5" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".7"/>`;

  return `
    <ellipse cx="10" cy="16" rx="110" ry="104" fill="#2B160A" opacity=".5" filter="url(#pDesfoque)"/>
    ${recheio}
    <path d="${Bolha(0, 0, 104, .02, r)}" fill="url(#pBolaBurrata)"/>
    <circle cx="0" cy="0" r="104" fill="none" stroke="#B29E78" stroke-width="22" opacity=".18" filter="url(#pDesfoque)" transform="translate(8 9)"/>
    <ellipse cx="${(rx * 80).toFixed(1)}" cy="${(ry * 80).toFixed(1)}" rx="38" ry="24" transform="rotate(${graus} ${(rx * 80).toFixed(1)} ${(ry * 80).toFixed(1)})" fill="#F6EEDD"/>
    <path d="M${(rx * 80 - ry * 40).toFixed(1)} ${(ry * 80 + rx * 40).toFixed(1)} q${(rx * -14).toFixed(1)} ${(ry * -14).toFixed(1)} ${(ry * 20 - rx * 10).toFixed(1)} ${(-rx * 20 - ry * 10).toFixed(1)} t${(ry * 22).toFixed(1)} ${(-rx * 22).toFixed(1)} t${(ry * 22 + rx * 6).toFixed(1)} ${(-rx * 22 + ry * 6).toFixed(1)}" stroke="#C3AE86" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".8"/>
    <g filter="url(#pDesfoqueLeve)">${pregas}</g>
    <ellipse cx="0" cy="0" rx="14" ry="11" fill="#EAE0CB"/>
    <ellipse cx="-3" cy="-4" rx="7" ry="4" fill="#FFF" opacity=".8"/>
    <ellipse cx="-42" cy="-46" rx="34" ry="17" fill="#FFF" opacity=".75" transform="rotate(-38 -42 -46)" filter="url(#pDesfoqueLeve)"/>
    ${azeite}
    ${Tempero(r, 34, 100)}`;
}

//tábua com a burrata, umas folhas de manjericão e tomate cherry ao lado -> como se serve na pizzaria;
function DesenharPratoBurrata(cx, cy, nome) {
  const r = Aleatorio(nome);
  const ingredientes = [
    Peca(cx - 10, cy + 4, 0, 0, DesenharBolaBurrata(r)),
    Peca(cx + 150, cy - 105, -20, 3, DesenharManjericao(r)),
    Peca(cx + 172, cy - 70, 35, 4, DesenharManjericao(r)),
    Peca(cx - 160, cy + 120, 10, 5, DesenharManjericao(r)),
    Peca(cx - 175, cy - 60, 0, 6, DesenharTomate()),
    Peca(cx - 150, cy - 95, 40, 7, DesenharTomate()),
    Peca(cx + 120, cy + 165, 15, 8, DesenharTomate())
  ];
  return { base: Tabua(cx, cy), ingredientes: ingredientes.join("") };
}

//forma de ovo -> uma ponta mais larga que a outra; o k é o quanto uma ponta é mais estreita;
function FormaOvo(a, b, k) {
  let d = "";
  for (let i = 0; i <= 40; i++) {
    const t = i / 40 * Math.PI * 2;
    const x = a * Math.cos(t);
    const y = b * Math.sin(t) * (1 + k * Math.cos(t)); //o cos faz a parte de cima e de baixo encolher só de um lado;
    d += (i ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d + "Z";
}

//ovo cozido inteiro, já descascado -> clara branca e brilhante;
function DesenharOvoInteiro() {
  return `<path d="${FormaOvo(84, 62, -.12)}" transform="translate(6 10)" fill="#2B160A" opacity=".4" filter="url(#pDesfoque)"/>
    <path d="${FormaOvo(84, 62, -.12)}" fill="url(#pClara)"/>
    <ellipse cx="-25" cy="-22" rx="28" ry="12" fill="#FFF" opacity=".8" transform="rotate(-12 -25 -22)" filter="url(#pDesfoqueLeve)"/>`;
}

//metade de um ovo cozido -> clara cortada e a gema mais clara e esfarelada, como fica quando coze 10 minutos;
function DesenharMeioOvo(r) {
  let migalhas = "";
  for (let i = 0; i < 8; i++) {
    migalhas += `<circle cx="${Entre(r, -25, 25).toFixed(1)}" cy="${Entre(r, -22, 22).toFixed(1)}" r="${Entre(r, 1, 2.4).toFixed(1)}" fill="#E8B347" opacity=".7"/>`;
  }
  return `<path d="${FormaOvo(84, 62, -.12)}" transform="translate(5 8)" fill="#2B160A" opacity=".4" filter="url(#pDesfoque)"/>
    <path d="${FormaOvo(84, 62, -.12)}" fill="#E9E1D2"/>
    <path d="${FormaOvo(79, 57, -.12)}" fill="url(#pCorte)"/>
    <g transform="translate(-9 0)">
      <path d="${Bolha(0, 0, 35, .07, r)}" fill="url(#pGemaCozida)"/>
      ${migalhas}
      <ellipse cx="-10" cy="-11" rx="10" ry="5" fill="#FFF" opacity=".3"/>
    </g>
    ${Tempero(r, 14, 30)}`;
}

//cebolinho picado -> pedacinhos verdes por cima dos ovos, dá cor sem esconder a gema;
function DesenharCebolinho(r) {
  return `<rect x="-4" y="-1.6" width="${Entre(r, 6, 9).toFixed(1)}" height="3.2" rx="1.6" fill="url(#pFolha)"/>`;
}

//tábua com um ovo inteiro e outro aberto ao meio -> vê-se logo que é ovo cozido;
function DesenharPratoOvos(cx, cy, nome) {
  const r = Aleatorio(nome);
  const ingredientes = [
    Peca(cx - 85, cy + 75, -28, 0, DesenharOvoInteiro()),
    Peca(cx + 70, cy - 85, 18, 1, DesenharMeioOvo(r)),
    Peca(cx + 90, cy + 75, -12, 2, DesenharMeioOvo(r))
  ];
  for (let i = 0; i < 12; i++) {
    ingredientes.push(Peca(cx + Entre(r, -10, 170), cy + Entre(r, -160, 160), Entre(r, 0, 180).toFixed(0), 3 + i % 4, DesenharCebolinho(r)));
  }
  return { base: Tabua(cx, cy), ingredientes: ingredientes.join("") };
}

//======================================================================;
//2c. MASSAS, ENTRADAS, PRATOS E SALADAS -> cada um no seu prato, com a comida grande para se perceber logo o que é;
//======================================================================;

//prato branco visto de cima -> sem tábua por baixo, assim o prato pode ser maior e a comida também;
function Prato(cx, cy) {
  const R = 250;
  return `
    <ellipse cx="${cx + 8}" cy="${cy + 16}" rx="${R}" ry="${R - 4}" fill="#000" opacity=".45" filter="url(#pSombraChao)"/>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#pPrato)"/>
    <circle cx="${cx}" cy="${cy}" r="${R * .72}" fill="url(#pPratoFundo)"/>
    <circle cx="${cx}" cy="${cy}" r="${R * .72}" fill="none" stroke="#BFB4A2" stroke-width="3" opacity=".55"/>
    <circle cx="${cx}" cy="${cy}" r="${R * .72 + 4}" fill="none" stroke="#FFF" stroke-width="3" opacity=".8"/>
    <path d="M${cx - R * .86} ${cy - R * .3} A ${R * .91} ${R * .91} 0 0 1 ${cx - R * .3} ${cy - R * .86}" stroke="#FFF" stroke-width="10" fill="none" stroke-linecap="round" opacity=".8"/>`;
}

//mistura duas cores -> t=0 dá a primeira, t=1 dá a segunda; serve para a massa ficar mais clara no topo do monte;
function Misturar(a, b, t) {
  const c = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(c(a, i) + (c(b, i) - c(a, i)) * t).toString(16).padStart(2, "0")).join("");
}

//ninho de massa enrolada -> poucos fios, grossos e lisos, cada um com contorno, como numa ilustração;
//cada fio é um bocado de espiral que vai fechando para o meio -> parece a massa enrolada com o garfo;
function Fios(r, raio, quantos, largura, cores) {
  const [escura, clara, contorno, brilho] = cores;
  const fios = [];
  for (let i = 0; i < quantos; i++) {
    const rr = raio * Math.sqrt(Entre(r, .04, 1)); //com a raiz há mais fios por fora, onde o círculo é maior;
    fios.push({ rr, ox: Entre(r, -8, 8), oy: Entre(r, -8, 8), inicio: Entre(r, 0, Math.PI * 2), volta: Entre(r, 2.4, 4.6) });
  }
  fios.sort((a, b) => b.rr - a.rr); //de fora para dentro -> os do meio ficam por cima, é o topo do monte;

  let s = `<circle r="${raio + 4}" fill="${contorno}" opacity=".3" filter="url(#pDesfoque)"/>`;
  for (const f of fios) {
    let d = "";
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, a = f.inicio + f.volta * t;
      const rAqui = Math.max(6, f.rr - 26 * t); //vai fechando para o meio;
      d += (k ? " L" : "M") + (f.ox + Math.cos(a) * rAqui).toFixed(1) + " " + (f.oy + Math.sin(a) * rAqui).toFixed(1);
    }
    const cor = Misturar(escura, clara, 1 - f.rr / raio);
    s += `<path d="${d}" stroke="${contorno}" stroke-width="${largura + 2.5}"/>`;
    s += `<path d="${d}" stroke="${cor}" stroke-width="${largura}"/>`;
    s += `<path d="${d}" stroke="${brilho}" stroke-width="${(largura * .28).toFixed(1)}" opacity=".75" transform="translate(-1 -1.2)"/>`;
  }
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${s}</g>`;
}

//espalha peças à volta do centro do prato -> cada peça cai na animação e pode ser maior (escala);
function Espalhar(r, cx, cy, quantos, raio, ordem, desenho, escala = 1) {
  let s = "";
  for (let i = 0; i < quantos; i++) {
    const a = Entre(r, 0, Math.PI * 2), d = Math.sqrt(r()) * raio;
    s += Peca(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Entre(r, -60, 60).toFixed(0), ordem + i % 6, `<g transform="scale(${escala})">${desenho(r)}</g>`);
  }
  return s;
}

//molho por cima -> mancha torta com dois brilhos, para parecer molhado;
function Molho(r, raio, cor, opacidade) {
  return `<path d="${Bolha(0, 0, raio, .16, r)}" fill="${cor}" opacity="${opacidade}" filter="url(#pOrganico)"/>
    <ellipse cx="${-raio * .32}" cy="${-raio * .38}" rx="${raio * .26}" ry="${raio * .08}" fill="#FFF" opacity=".35" transform="rotate(-25 ${-raio * .32} ${-raio * .38})"/>
    <ellipse cx="${raio * .3}" cy="${raio * .2}" rx="${raio * .12}" ry="${raio * .05}" fill="#FFF" opacity=".25"/>`;
}

//pimenta preta moída -> só pontinhos escuros (o MammaMia leva pimenta preta no menu);
function Pimenta(r, quantos, raio) {
  let s = "";
  for (let i = 0; i < quantos; i++) {
    const a = Entre(r, 0, Math.PI * 2), d = Math.sqrt(r()) * raio;
    s += `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="${Entre(r, .9, 1.8).toFixed(1)}" fill="#241A14" opacity=".8"/>`;
  }
  return s;
}

//alho picado -> pedacinhos cor de creme; é o alho da manteiga de alho;
function AlhoPicado(r, quantos, raio) {
  let s = "";
  for (let i = 0; i < quantos; i++) {
    const a = Entre(r, 0, Math.PI * 2), d = Math.sqrt(r()) * raio;
    const x = (Math.cos(a) * d).toFixed(1), y = (Math.sin(a) * d).toFixed(1);
    s += `<rect x="${x}" y="${y}" width="${Entre(r, 2.5, 4).toFixed(1)}" height="${Entre(r, 2, 3).toFixed(1)}" rx="1" fill="#F4E6C0" stroke="#D9C08A" stroke-width=".5" transform="rotate(${Entre(r, 0, 90).toFixed(0)} ${x} ${y})"/>`;
  }
  return s;
}

const MASSA = ["#E4AE56", "#F7D68E", "#A9732C", "#FFF3CF"];        //spaghetti -> fora, dentro, contorno e brilho;
const MASSA_LARGA = ["#E8BC68", "#F9DFA0", "#B07C34", "#FFF6DA"];  //tagliatelle -> mais clarinha;
const MASSA_NEGRA = ["#211D21", "#3E393F", "#000000", "#8C8592"];  //pasta nero -> tinta de choco;

//cubinhos de bacon -> parte rosada, a gordura branca de lado e a borda tostada;
function DesenharToucinho(r) {
  return `<g transform="rotate(${Entre(r, 0, 90).toFixed(0)})">
    <rect x="-7" y="-5" width="16" height="12" rx="3" fill="#000" opacity=".25"/>
    <rect x="-8" y="-6" width="16" height="12" rx="3" fill="#C55E46" stroke="#7E2E1C" stroke-width="1"/>
    <rect x="-8" y="2" width="16" height="4" rx="2" fill="#F4DDCC"/>
    <rect x="-6" y="-4" width="6" height="2" rx="1" fill="#FFF" opacity=".35"/></g>`;
}

//massas de fio (spaghetti, tagliatelle e pasta nero);
function DesenharPratoMassa(cx, cy, nome) {
  const r = Aleatorio(nome);
  const n = nome.toLowerCase();
  let ninho, cima;

  if (/tagliatelle/.test(n)) { //carbonara -> tiras largas com o molho de ovo e queijo a brilhar, bacon, cogumelos e pimenta;
    const natas = Manchas(r, 0, 0, 8, 0, 110, (x, y) => `<path d="${Bolha(x, y, Entre(r, 12, 24), .35, r)}" fill="#FBF1D6" opacity=".7"/>`);
    ninho = Fios(r, 150, 30, 17, MASSA_LARGA) + `<g filter="url(#pDesfoqueLeve)" opacity=".6">${natas}</g>`;
    cima = Espalhar(r, cx, cy, 16, 125, 2, DesenharToucinho, 1.5) + Espalhar(r, cx, cy, 6, 115, 3, DesenharCogumelo, 1.5) +
      Peca(cx, cy, 0, 8, '');
  } else if (/nero/.test(n)) { //massa preta gratinada no forno, com camarão e fiambre;
    const gratinado = Manchas(r, 0, 0, 7, 0, 110, (x, y) => `<path d="${Bolha(x, y, Entre(r, 16, 26), .35, r)}" fill="url(#pGratinado)" opacity=".75"/>`);
    ninho = Fios(r, 150, 80, 7, MASSA_NEGRA) + Molho(r, 110, "#B8452A", .35) + `<g filter="url(#pOrganico)">${gratinado}</g>`;
    cima = Espalhar(r, cx, cy, 6, 120, 2, DesenharCamarao, 1.9) + Espalhar(r, cx, cy, 4, 115, 3, DesenharFiambre, 1.5);
  } else if (/mammamia/.test(n)) { //natas com camarão, espinafres, pimentos e cogumelos;
    ninho = Fios(r, 150, 85, 6.5, MASSA) + Molho(r, 120, "#F6E7C4", .5);
    cima = Espalhar(r, cx, cy, 6, 120, 2, DesenharEspinafre, 1.6) + Espalhar(r, cx, cy, 7, 115, 3, DesenharCamarao, 1.9) +
      Espalhar(r, cx, cy, 6, 120, 4, DesenharPimento, 1.5) + Espalhar(r, cx, cy, 4, 110, 5, DesenharCogumelo, 1.6) + Peca(cx, cy, 0, 9, Pimenta(r, 70, 140));
  } else { //spaghetti bolonhesa -> monte de carne no meio, parmesão ralado e manjericão;
    const carne = Manchas(r, 0, 0, 80, 0, 80, (x, y) => `<path d="${Bolha(x, y, Entre(r, 5, 10), .35, r)}" fill="${r() < .5 ? "#5A2814" : "#7A3A1E"}"/>`);
    const brilhos = Manchas(r, 0, 0, 16, 0, 78, (x, y) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="2" fill="#FFF" opacity=".4"/>`);
    const queijo = Manchas(r, 0, 0, 55, 0, 92, (x, y) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Entre(r, 3, 6).toFixed(1)}" height="2.2" rx="1" fill="#FCF2CE"/>`);
    ninho = Fios(r, 150, 85, 6.5, MASSA) +
      `<path d="${Bolha(5, 9, 92, .2, r)}" fill="#3A1408" opacity=".45" filter="url(#pDesfoque)"/>
       <path d="${Bolha(0, 0, 90, .2, r)}" fill="url(#pMolhoBolonhesa)" filter="url(#pOrganico)"/>${carne}${brilhos}${queijo}`;
    cima = ""; //spaghetti bolonhesa -> só a massa e o molho, como no menu;
  }

  return { base: Prato(cx, cy), ingredientes: Peca(cx, cy, 0, 0, ninho) + cima };
}

//farfalle -> laço com as asas mais claras, o meio apertado e as pontas recortadas;
function DesenharFarfalle(r) {
  const forma = "M0 0 C -5 -9, -12 -15, -19 -13 L-17 -8 L-21 -4 L-18 0 L-21 4 L-17 8 L-19 13 C -12 15, -5 9, 0 0 C 5 9, 12 15, 19 13 L17 8 L21 4 L18 0 L21 -4 L17 -8 L19 -13 C 12 -15, 5 -9, 0 0 Z";
  let estrias = ""; //riscas finas que saem do meio -> é o que a massa tem quando é apertada;
  for (const a of [-50, -25, 0, 25, 50]) {
    estrias += `<path d="M-3 0 L${(-17 * Math.cos(a / 57.3)).toFixed(1)} ${(14 * Math.sin(a / 57.3)).toFixed(1)} M3 0 L${(17 * Math.cos(a / 57.3)).toFixed(1)} ${(14 * Math.sin(a / 57.3)).toFixed(1)}" stroke="#C99447" stroke-width=".8" opacity=".6"/>`;
  }
  return `<path d="${forma}" transform="translate(2 3)" fill="#5E3E12" opacity=".35"/>
    <path d="${forma}" fill="url(#pFarfalle)" stroke="#A9772E" stroke-width="1"/>
    ${estrias}
    <ellipse rx="4" ry="7" fill="#C98E3E"/><ellipse cx="-1" cy="-2" rx="1.5" ry="3" fill="#FFE9B5" opacity=".9"/>
    <path d="M-15 -10 q-3 2 -2 6" stroke="#FFF4D2" stroke-width="2" fill="none" stroke-linecap="round" opacity="${Entre(r, .5, .9).toFixed(2)}"/>`;
}

//fusilli -> duas tiras torcidas uma à volta da outra (duas ondas desencontradas) -> é assim que o parafuso se vê de lado;
function DesenharFusilli() {
  const onda = (fase) => {
    let d = "";
    for (let k = 0; k <= 30; k++) {
      const x = -22 + k * 44 / 30;
      const y = 4.5 * Math.sin((x + 22) / 44 * Math.PI * 5 + fase); //2 voltas e meia ao longo da peça;
      d += (k ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }
    return d;
  };
  const tras = onda(Math.PI), frente = onda(0);
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${frente}" stroke="#000" stroke-width="10" opacity=".2" transform="translate(2 3)"/>
    <path d="${tras}" stroke="#8E5E1E" stroke-width="10"/><path d="${tras}" stroke="#D29A48" stroke-width="7.5"/>
    <path d="${frente}" stroke="#9E6A24" stroke-width="10"/><path d="${frente}" stroke="#F5D48A" stroke-width="7.5"/>
    <path d="${frente}" stroke="#FFF4D2" stroke-width="2" transform="translate(-.5 -1.5)" opacity=".85"/></g>`;
}

//massas curtas -> um monte de peças em cima do molho, as do meio por cima das outras;
function Monte(r, cx, cy, quantos, raio, ordem, desenho, escala) {
  const pecas = [];
  for (let i = 0; i < quantos; i++) {
    const a = Entre(r, 0, Math.PI * 2), d = Math.sqrt(r()) * raio;
    pecas.push({ d, x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, rodar: Entre(r, 0, 360).toFixed(0) });
  }
  pecas.sort((a, b) => b.d - a.d); //de fora para dentro -> as do meio ficam em cima e parece um monte;
  return pecas.map((p, i) => Peca(p.x, p.y, p.rodar, ordem + i % 6, `<g transform="scale(${(escala * (1.08 - p.d / raio * .12)).toFixed(2)})">${desenho(r)}</g>`)).join("");
}

function DesenharPratoMassaCurta(cx, cy, nome) {
  const r = Aleatorio(nome);
  if (/farfalle/i.test(nome)) { //4 queijos -> molho de queijo cremoso, gorgonzola, tomate cherry, cogumelos e bacon;
    const molho = Molho(r, 150, "#F1D88E", .95);
    const massa = Monte(r, cx, cy, 34, 130, 1, DesenharFarfalle, 2.1);
    const queijo = Manchas(r, 0, 0, 10, 0, 115, (x, y) => `<path d="${Bolha(x, y, Entre(r, 10, 18), .4, r)}" fill="#FBEFC6" opacity=".75"/>`); //molho por cima de algumas peças;
    const cima = Peca(cx, cy, 0, 7, `<g filter="url(#pDesfoqueLeve)">${queijo}</g>`) +
      Espalhar(r, cx, cy, 6, 115, 3, DesenharCherry, 1.5) + Espalhar(r, cx, cy, 5, 115, 4, DesenharCogumelo, 1.5) +
      Espalhar(r, cx, cy, 10, 120, 5, DesenharToucinho, 1.4);
    return { base: Prato(cx, cy), ingredientes: Peca(cx, cy, 0, 0, molho) + massa + cima };
  }
  //fusilli itália -> carne picada, salame e cebola caramelizada crocante (sem molho, não está no menu);
  const molho = `<circle r="135" fill="#E9B866" opacity=".25" filter="url(#pDesfoque)"/>`; //só o brilho do azeite por baixo da massa;
  const massa = Monte(r, cx, cy, 60, 132, 1, DesenharFusilli, 1.6);
  const cima = Espalhar(r, cx, cy, 34, 125, 3, DesenharCarnePicada, 1.4) + Espalhar(r, cx, cy, 5, 105, 4, DesenharSalame, 1.1) +
    Espalhar(r, cx, cy, 10, 120, 5, DesenharCebolaFrita, 1.8);
  return { base: Prato(cx, cy), ingredientes: Peca(cx, cy, 0, 0, molho) + massa + cima };
}

//fatia de lasanha vista de cima e de lado -> vê-se as camadas de massa, molho e bechamel, e o queijo gratinado;
function DesenharLasanha(cx, cy, nome) {
  const r = Aleatorio(nome);
  const vegetariana = /vegetariana/i.test(nome);
  const molho = vegetariana ? "#C0482A" : "#8E3018"; //a de carne tem o molho mais escuro;
  const camadas = ["#E8BE6E", molho, "#F7EEDA", "#E8BE6E", vegetariana ? "#3E6A2C" : molho, "#F7EEDA", "#E8BE6E"];
  const alto = 10; //altura de cada camada;

  let frente = "", lado = "";
  camadas.forEach((cor, i) => {
    const y0 = i * alto, y1 = y0 + alto;
    //a borda de cada camada é ondulada -> parece massa a sério e não riscas de uma bandeira;
    frente += `<path d="M-95 ${y0} q20 ${Entre(r, -2, 2).toFixed(1)} 40 0 t40 0 t40 0 t40 0 L65 ${y1} L-95 ${y1} Z" fill="${cor}"/>`;
    lado += `<path d="M65 ${y0} L95 ${y0 - 60} L95 ${y1 - 60} L65 ${y1} Z" fill="${cor}"/>`;
  });
  const fundo = camadas.length * alto;
  const topo = `M-65 -60 L95 -60 L65 0 L-95 0 Z`; //paralelogramo -> é o de cima da fatia;
  const tostado = Manchas(r, 0, -30, 18, 0, 55, (x, y) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Entre(r, 4, 11).toFixed(1)}" ry="${Entre(r, 2, 5).toFixed(1)}" fill="#9A5A1A" opacity="${Entre(r, .35, .7).toFixed(2)}"/>`);

  const fatia = `
    <path d="M-95 ${fundo + 6} L65 ${fundo + 6} L100 ${fundo - 50} L100 ${fundo - 40} L70 ${fundo + 18} L-95 ${fundo + 18} Z" fill="#000" opacity=".35" filter="url(#pDesfoque)"/>
    ${frente}
    <g>${lado}</g>
    <path d="M65 0 L95 -60 L95 ${fundo - 60} L65 ${fundo} Z" fill="#000" opacity=".22"/>
    <path d="M-95 0 L65 0 L65 ${fundo} L-95 ${fundo} Z" fill="none" stroke="#7A4A1A" stroke-width="1.2" opacity=".5"/>
    <path d="${topo}" fill="url(#pGratinado)"/>
    <path d="${topo}" fill="none" stroke="#A8641F" stroke-width="3" opacity=".7"/>
    <g filter="url(#pDesfoqueLeve)">${tostado}</g>
    <path d="M-95 0 q20 8 40 0 t40 3 t40 -3 t40 2" stroke="${molho}" stroke-width="5" fill="none" opacity=".8"/>
    <ellipse cx="-10" cy="-40" rx="40" ry="6" fill="#FFF" opacity=".3" transform="rotate(-8 -10 -40)"/>`;

  const ingredientes = [
    Peca(cx - 10, cy + 70, 0, 0, `<path d="${Bolha(0, 0, 60, .3, r)}" transform="scale(2.3 .85)" fill="${molho}" opacity=".9" filter="url(#pOrganico)"/><ellipse cx="-50" cy="-10" rx="30" ry="5" fill="#FFF" opacity=".25"/>`), //o molho escorre por baixo da fatia;
    Peca(cx + 5, cy - 15, -6, 1, `<g transform="scale(1.6)">${fatia}</g>`)
  ];
  if (vegetariana) { //espinafres, cebola roxa, tomate cherry, pimentos e cogumelos -> os do menu;
    ingredientes.push(
      Peca(cx - 60, cy - 70, 20, 3, `<g transform="scale(1.3)">${DesenharEspinafre(r)}</g>`),
      Peca(cx - 10, cy - 88, 0, 4, `<g transform="scale(1.2)">${DesenharCherry()}</g>`),
      Peca(cx + 40, cy - 74, -10, 5, `<g transform="scale(1.2)">${DesenharCogumelo()}</g>`),
      Peca(cx + 85, cy - 92, 30, 6, `<g transform="scale(1.2)">${DesenharPimento(r)}</g>`),
      Peca(cx + 20, cy - 52, 0, 7, `<g transform="scale(1.1)">${DesenharCebolaRoxa(r)}</g>`));
  }
  return { base: Prato(cx, cy), ingredientes: ingredientes.join("") };
}

//pão de alho -> pão redondo com manteiga de alho, mozzarella derretida e bacon;
function DesenharPaoAlho(r) {
  const queijo = Manchas(r, 0, 0, 6, 0, 42, (x, y) => `<path d="${Bolha(x, y, Entre(r, 14, 22), .25, r)}" fill="#FDF3D2"/>`);
  const tostado = Manchas(r, 0, 0, 10, 0, 50, (x, y) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Entre(r, 3, 7).toFixed(1)}" ry="${Entre(r, 2, 4).toFixed(1)}" fill="#C4802F" opacity=".45"/>`);
  let bacon = "";
  for (let i = 0; i < 4; i++) bacon += `<g transform="translate(${Entre(r, -32, 32).toFixed(1)} ${Entre(r, -32, 32).toFixed(1)}) rotate(${Entre(r, 0, 180).toFixed(0)}) scale(.9)">${DesenharBacon(r)}</g>`;
  return `<ellipse cx="6" cy="10" rx="80" ry="76" fill="#000" opacity=".45" filter="url(#pDesfoque)"/>
    <path d="${Bolha(0, 0, 78, .03, r)}" fill="url(#pMassa)" filter="url(#pGrao)"/>
    <path d="${Bolha(0, 0, 62, .05, r)}" fill="#F0C574"/>
    <g filter="url(#pOrganico)">${queijo}</g><g filter="url(#pDesfoque)">${tostado}</g>
    ${bacon}${AlhoPicado(r, 22, 58)}
    <ellipse cx="-26" cy="-32" rx="28" ry="9" fill="#FFF" opacity=".3" transform="rotate(-30 -26 -32)"/>`;
}

function DesenharPratoPaoAlho(cx, cy, nome) { //em cima da tábua, como a burrata -> é pão, não vai no prato;
  const r = Aleatorio(nome);
  return {
    base: Tabua(cx, cy),
    ingredientes: Peca(cx - 70, cy - 62, 0, 0, `<g transform="scale(1.55)">${DesenharPaoAlho(r)}</g>`) + Peca(cx + 72, cy + 66, 30, 1, `<g transform="scale(1.55)">${DesenharPaoAlho(r)}</g>`)
  };
}

//asinhas -> há duas partes da asa: a coxinha (redonda de um lado, com o ossinho do outro) e a do meio (achatada, com dois ossos);
function DesenharAsa(r, tipo) {
  const coxinha = "M-30 -6 C -20 -7, -12 -10, -4 -16 C 10 -24, 38 -20, 38 0 C 38 20, 10 24, -4 16 C -12 10, -20 7, -30 6 Z";
  const meio = "M-30 -9 C -18 -19, 18 -19, 30 -9 C 37 -3, 37 3, 30 9 C 18 19, -18 19, -30 9 C -37 3, -37 -3, -30 -9 Z";
  const forma = tipo === "meio" ? meio : coxinha;
  const ossos = tipo === "meio"
    ? `<ellipse cx="-34" cy="-3" rx="4" ry="3.5" fill="#EBDBBC" stroke="#B9A27A"/><ellipse cx="34" cy="3" rx="4" ry="3.5" fill="#EBDBBC" stroke="#B9A27A"/>`
    : `<ellipse cx="-33" cy="0" rx="6" ry="7" fill="#EBDBBC" stroke="#B9A27A"/><ellipse cx="-34" cy="-2" rx="2.5" ry="2" fill="#FFF" opacity=".7"/>`;
  let tostado = "";
  for (let i = 0; i < 6; i++) { //o barbecue caramelizado queima um bocadinho -> manchas escuras;
    tostado += `<ellipse cx="${Entre(r, -20, 30).toFixed(1)}" cy="${Entre(r, -12, 12).toFixed(1)}" rx="${Entre(r, 3, 7).toFixed(1)}" ry="${Entre(r, 2, 4).toFixed(1)}" fill="#2A0C04" opacity=".45"/>`;
  }
  return `${ossos}
    <path d="${forma}" transform="translate(4 7)" fill="#000" opacity=".35" filter="url(#pDesfoqueLeve)"/>
    <path d="${forma}" fill="url(#pAsa)" stroke="#3E1206" stroke-width="1.3"/>
    <g filter="url(#pDesfoqueLeve)">${tostado}</g>
    <path d="M-14 -11 C -2 -18, 18 -18, 28 -8" stroke="#FFD2AE" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>
    <path d="M-6 -12 C 2 -15, 10 -15, 16 -13" stroke="#FFF" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="${Entre(r, -4, 12).toFixed(1)}" cy="9" rx="6" ry="1.8" fill="#FFF" opacity=".25"/>`;
}

function DesenharPratoAsinhas(cx, cy, nome) { //as 6 asas num monte e a taça de molho barbecue ao lado, como chegam à mesa;
  const r = Aleatorio(nome);
  const lugares = [[-65, -75, 30, "coxinha"], [40, -90, -20, "meio"], [-110, 10, 80, "meio"], [-25, -5, -35, "coxinha"], [70, -10, 15, "coxinha"], [-45, 85, -10, "meio"]];
  const asas = lugares.map(([x, y, a, tipo], i) => Peca(cx + x, cy + y, a, i, `<g transform="scale(1.65)">${DesenharAsa(r, tipo)}</g>`)).join("");
  const pingos = Manchas(r, -20, 0, 8, 60, 130, (x, y) => `<path d="${Bolha(x, y, Entre(r, 5, 10), .3, r)}" fill="#7A2A10" opacity=".7"/>`); //pingos de molho no prato;
  const taca = `<circle cx="6" cy="10" r="48" fill="#000" opacity=".35" filter="url(#pDesfoque)"/>
    <circle r="48" fill="#F5F0E8" stroke="#CFC6B8" stroke-width="2"/>
    <circle r="36" fill="url(#pAsa)"/>
    <ellipse cx="-11" cy="-13" rx="13" ry="5" fill="#FFF" opacity=".4" transform="rotate(-25 -11 -13)"/>`;
  return { base: Prato(cx, cy) + `<g transform="translate(${cx} ${cy})">${pingos}</g>`, ingredientes: asas + Peca(cx + 100, cy + 100, 0, 6, taca) };
}

//bife da vazia grelhado -> marcas da grelha, gordura de lado e manteiga de alho a derreter;
function DesenharPratoBife(cx, cy, nome) {
  const r = Aleatorio(nome);
  let marcas = "";
  for (let x = -60; x <= 60; x += 24) { //riscas da grelha em diagonal;
    marcas += `<path d="M${x - 18} -32 L${x + 18} 32" stroke="#220E05" stroke-width="8" stroke-linecap="round" opacity=".8"/>`;
    marcas += `<path d="M${x - 14} -32 L${x + 22} 32" stroke="#A46A45" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>`;
  }
  const bife = `<ellipse cx="8" cy="12" rx="104" ry="72" fill="#000" opacity=".45" filter="url(#pDesfoque)"/>
    <path d="${Bolha(0, 0, 70, .08, r)}" transform="scale(1.45 1)" fill="url(#pBife)"/>
    <path d="M-94 -22 C -72 -64, 42 -74, 94 -30" stroke="#F3E0C6" stroke-width="9" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M-90 -26 C -70 -60, 40 -70, 90 -34" stroke="#C9A27A" stroke-width="2" fill="none" opacity=".6"/>
    ${marcas}
    <ellipse cx="-34" cy="-26" rx="36" ry="8" fill="#FFF" opacity=".15"/>`;
  const manteiga = `<path d="${Bolha(0, 4, 30, .25, r)}" fill="#F7E1A0" opacity=".6" filter="url(#pDesfoqueLeve)"/>
    <rect x="-15" y="-13" width="30" height="24" rx="6" fill="#FBEBB0" stroke="#E2C470" stroke-width="1.2"/>
    <rect x="-10" y="-9" width="13" height="5" rx="2" fill="#FFF" opacity=".7"/>${AlhoPicado(r, 10, 13)}`;
  return {
    base: Prato(cx, cy),
    ingredientes: Peca(cx - 5, cy + 5, -8, 0, `<g transform="scale(1.6)">${bife}</g>`) + Peca(cx + 14, cy - 8, 12, 2, `<g transform="scale(1.9)">${manteiga}</g>`) +
      ''
  };
}

//francesinha -> sanduíche vista de cima e de lado (pão, carne e pão), coberta de queijo derretido, num lago de molho;
function DesenharPratoFrancesinha(cx, cy, nome) {
  const r = Aleatorio(nome);
  const molho = `<path d="${Bolha(0, 0, 172, .06, r)}" fill="url(#pMolhoFrancesinha)" filter="url(#pOrganico)"/>
    ${Manchas(r, 0, 0, 12, 120, 165, (x, y) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Entre(r, 6, 14).toFixed(1)}" ry="${Entre(r, 2, 4).toFixed(1)}" fill="#FFF" opacity=".35"/>`)}`;

  //camadas da frente -> pão, carne (peru ou vitela) e pão;
  const camadas = [["#E9C68A", 16], ["#8A4A2A", 12], ["#E9C68A", 16]];
  let frente = "", lado = "", y = 0;
  for (const [cor, alto] of camadas) {
    frente += `<path d="M-80 ${y} L60 ${y} L60 ${y + alto} L-80 ${y + alto} Z" fill="${cor}"/>`;
    lado += `<path d="M60 ${y} L85 ${y - 50} L85 ${y + alto - 50} L60 ${y + alto} Z" fill="${cor}"/>`;
    y += alto;
  }
  const tostado = Manchas(r, 0, -25, 14, 0, 45, (x, yy) => `<ellipse cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" rx="${Entre(r, 4, 10).toFixed(1)}" ry="${Entre(r, 2, 5).toFixed(1)}" fill="#B9702A" opacity="${Entre(r, .35, .6).toFixed(2)}"/>`);
  //queijo a escorrer pela frente -> pingos que descem do topo;
  let pingos = "";
  for (let x = -72; x <= 50; x += 18) pingos += `<path d="M${x} 0 q4 ${Entre(r, 10, 22).toFixed(0)} 8 0 Z" fill="#F7DFA0"/>`;
  const sandes = `
    <path d="M-80 ${y + 4} L60 ${y + 4} L90 ${y - 40} L90 ${y - 30} L64 ${y + 14} L-80 ${y + 14} Z" fill="#000" opacity=".35" filter="url(#pDesfoque)"/>
    ${frente}<g>${lado}</g>
    <path d="M60 0 L85 -50 L85 ${y - 50} L60 ${y} Z" fill="#000" opacity=".2"/>
    <path d="M-55 -50 L85 -50 L60 0 L-80 0 Z" fill="url(#pQueijo)" stroke="#D9A85A" stroke-width="2"/>
    ${pingos}
    <g filter="url(#pDesfoqueLeve)">${tostado}</g>
    <path d="M-60 -20 q30 10 60 0 t50 4" stroke="#C4532B" stroke-width="6" fill="none" opacity=".55" stroke-linecap="round"/>
    <ellipse cx="-10" cy="-34" rx="34" ry="6" fill="#FFF" opacity=".35" transform="rotate(-8 -10 -34)"/>`;
  return {
    base: Prato(cx, cy),
    ingredientes: Peca(cx, cy, 0, 0, molho) + Peca(cx + 5, cy - 10, -6, 1, `<g transform="scale(1.6)">${sandes}</g>`)
  };
}

//folha de alface -> forma ondulada, clara no meio e mais escura nas pontas, com o nervo branco;
function DesenharAlface(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="${Bolha(2, 4, 28, .3, r)}" transform="scale(1.35 .9)" fill="#1F4A12" opacity=".3"/>
    <path d="${Bolha(0, 0, 28, .3, r)}" transform="scale(1.35 .9)" fill="url(#pAlface)" stroke="#3E7A24" stroke-width="1.2"/>
    <path d="M-32 0 Q0 -4 34 2" stroke="#E6F4C6" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-12 -1 l-7 -11 M6 0 l-5 -12 M-6 0 l-6 11 M12 1 l-4 11" stroke="#D2EBA6" stroke-width="1.4" fill="none" opacity=".85"/></g>`;
}

//metade de tomate cherry -> vê-se o corte com as sementes;
function DesenharCherry() {
  return `<circle cx="2" cy="3" r="13" fill="#000" opacity=".25"/>
    <circle r="13" fill="url(#pTomate)"/><circle r="9.5" fill="#F27A5C"/>
    <path d="M0 -8 L0 8" stroke="#E0573A" stroke-width="2"/>
    <ellipse cx="-4" cy="-2" rx="2.4" ry="3.5" fill="#F8E0A8"/><ellipse cx="4" cy="2" rx="2.4" ry="3.5" fill="#F8E0A8"/>
    <ellipse cx="-5" cy="-8" rx="4" ry="1.8" fill="#FFF" opacity=".5"/>`;
}

//fio de molho por cima da salada -> balsâmico escuro ou iogurte branco (este leva sombra para se ver no prato);
function FioMolho(cor, sombra) {
  const fio = (c, w) => `<path d="M-120 -40 C -80 -80, -40 0, 0 -30 S 80 10, 125 -20 M-110 50 C -60 20, -20 80, 30 50 S 100 60, 115 85" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  return (sombra ? `<g transform="translate(2 3)" opacity=".45">${fio(sombra, 6)}</g>` : "") + fio(cor, 5);
}

function DesenharPratoSalada(cx, cy, nome) {
  const r = Aleatorio(nome);
  const n = nome.toLowerCase();
  let folhas = Espalhar(r, cx, cy, 20, 135, 0, DesenharAlface, 1.6);
  let cima;
  if (/frango/.test(n)) { //frango, rúcula, cherry e balsâmico;
    folhas += Espalhar(r, cx, cy, 8, 130, 1, DesenharRucula, 1.5);
    cima = Espalhar(r, cx, cy, 7, 120, 2, DesenharCherry, 1.5) + Espalhar(r, cx, cy, 10, 110, 3, DesenharFrango, 1.9) + Peca(cx, cy, 0, 7, FioMolho("#3B1D14"));
  } else if (/ver[aã]o/.test(n)) { //camarão, azeitonas, cherry e molho de iogurte;
    folhas += Espalhar(r, cx, cy, 8, 130, 1, DesenharRucula, 1.5);
    cima = Espalhar(r, cx, cy, 7, 120, 2, DesenharCherry, 1.5) + Espalhar(r, cx, cy, 7, 110, 3, DesenharCamarao, 1.9) +
      Espalhar(r, cx, cy, 7, 120, 4, DesenharAzeitona, 1.6) + Peca(cx, cy, 0, 7, FioMolho("#FBF8F0", "#8C7F6A"));
  } else { //alface e tomate -> folhas e rodelas de tomate;
    cima = Espalhar(r, cx, cy, 8, 115, 2, DesenharTomate, 1.8);
  }
  return { base: Prato(cx, cy), ingredientes: folhas + cima };
}

//escolhe o desenho pelo nome do prato -> devolve null se for pizza;
function OutroPrato(nome, cx, cy) {
  const n = nome.toLowerCase();
  if (/^p[aã]o de alho/.test(n)) return DesenharPratoPaoAlho(cx, cy, nome);
  if (/^asinhas/.test(n)) return DesenharPratoAsinhas(cx, cy, nome);
  if (/^lasanha/.test(n)) return DesenharLasanha(cx, cy, nome);
  if (/^(spaghetti|tagliatelle|pasta nero)/.test(n)) return DesenharPratoMassa(cx, cy, nome);
  if (/^(farfalle|fusilli)/.test(n)) return DesenharPratoMassaCurta(cx, cy, nome);
  if (/^bife/.test(n)) return DesenharPratoBife(cx, cy, nome);
  if (/^francesinha/.test(n)) return DesenharPratoFrancesinha(cx, cy, nome);
  if (/^salada/.test(n)) return DesenharPratoSalada(cx, cy, nome);
  return null;
}

//======================================================================;
//3. INGREDIENTES e 4. ESPALHAR -> cada ingrediente é desenhado no 0,0 e depois é mudado para o sitio dele;
//======================================================================;

function DesenharPepperoni(r) {
  const R = Entre(r, 18, 24); //as rodelas nao ficam todas do mesmo tamanho;
  let gordura = "";
  for (let i = 0; i < 5; i++) {
    gordura += `<circle cx="${Entre(r, -R * .6, R * .6).toFixed(1)}" cy="${Entre(r, -R * .6, R * .6).toFixed(1)}" r="${Entre(r, 1.2, 2.6).toFixed(1)}" fill="#EBB48D" opacity=".55"/>`;
  }
  return `<circle r="${R * 1.18}" fill="#E0672A" opacity=".16"/>
    <circle r="${R}" fill="url(#pPep)"/>
    <circle r="${R * .82}" fill="none" stroke="#5A160B" stroke-width="${R * .16}" opacity=".3"/>
    ${gordura}
    <ellipse cx="${-R * .3}" cy="${-R * .35}" rx="${R * .38}" ry="${R * .18}" fill="#FFF" opacity=".2"/>`;
}

function DesenharSalame(r) {
  const R = Entre(r, 18, 22);
  let gordura = "";
  for (let i = 0; i < 9; i++) {
    gordura += `<circle cx="${Entre(r, -R * .65, R * .65).toFixed(1)}" cy="${Entre(r, -R * .65, R * .65).toFixed(1)}" r="${Entre(r, 1.2, 2.8).toFixed(1)}" fill="#F3D3C4" opacity=".75"/>`;
  }
  return `<circle r="${R}" fill="url(#pSalame)"/>${gordura}
    <ellipse cx="${-R * .3}" cy="${-R * .35}" rx="${R * .35}" ry="${R * .16}" fill="#FFF" opacity=".18"/>`;
}

function DesenharFiambre() {
  return `<path d="M-26 -6 C -18 -20, -2 -10, 4 -16 C 14 -24, 28 -8, 24 4 C 20 16, 4 8, -4 16 C -16 22, -30 8, -26 -6 Z" fill="url(#pFiambre)" stroke="#F7DDD6" stroke-width="2.5"/>
    <path d="M-14 -4 q10 6 22 -2" stroke="#C97268" stroke-width="1.4" fill="none" opacity=".6"/>
    <path d="M-10 8 q8 -4 16 2" stroke="#F5C9C1" stroke-width="2" fill="none" opacity=".7"/>`;
}

function DesenharBacon(r) {
  return `<path d="M-24 -6 q8 -6 16 0 t16 0 t16 0 v12 q-8 -6 -16 0 t-16 0 t-16 0 z" fill="url(#pBacon)" stroke="#6E2414" stroke-width="1" transform="scale(${Entre(r, .8, 1.05).toFixed(2)})"/>`;
}

function DesenharCogumelo() {
  return `<path d="M-16 2 C -16 -14, 16 -14, 16 2 C 10 4, 6 2, 5 6 L 5 13 C 5 15, -5 15, -5 13 L -5 6 C -6 2, -10 4, -16 2 Z" fill="url(#pCogumelo)" stroke="#8C6B45" stroke-width="1.6"/>
    <path d="M-11 0 q11 -12 22 0" fill="none" stroke="#B89A72" stroke-width="1" opacity=".8"/>
    <path d="M-7 1 q7 -7 14 0" fill="none" stroke="#B89A72" stroke-width="1" opacity=".6"/>`;
}

function DesenharAzeitona() {
  return `<circle r="9.5" fill="url(#pAzeitona)"/><circle r="4" fill="#E4C48A"/>
    <path d="M-6 -5 a8 8 0 0 1 8 -3" stroke="#FFF" stroke-width="1.6" fill="none" opacity=".35" stroke-linecap="round"/>`;
}

function DesenharCebolaRoxa(r) {
  return `<path d="M-15 6 a16 16 0 0 1 30 0" fill="none" stroke="#7A2E5E" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M-15 6 a16 16 0 0 1 30 0" fill="none" stroke="#F0DCE8" stroke-width="1" stroke-linecap="round" transform="translate(0 2.4) scale(.92)"/>
    <path d="M-9 6 a10 10 0 0 1 18 0" fill="none" stroke="#9C4C80" stroke-width="2.4" stroke-linecap="round" opacity="${Entre(r, .5, 1).toFixed(2)}"/>`;
}

function DesenharCebolaFrita() {
  return `<path d="M-9 2 q4 -8 9 -2 t9 -1" fill="none" stroke="#9A5A20" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M-8 1 q4 -7 8 -2" fill="none" stroke="#D49B52" stroke-width="1.2" stroke-linecap="round"/>`;
}

function DesenharOvo(r) {
  return `<path d="${Bolha(0, 0, 40, .14, r)}" fill="#FDFBF5" filter="url(#pDesfoqueLeve)"/>
    <path d="${Bolha(0, 0, 34, .1, r)}" fill="#FFFFFF" opacity=".8"/>
    <circle cx="3" cy="1" r="15" fill="url(#pGema)"/>
    <ellipse cx="-2" cy="-5" rx="5" ry="3" fill="#FFF" opacity=".45"/>`;
}

function DesenharAnanas() {
  return `<path d="M-12 -10 L12 -10 L9 10 L-9 10 Z" fill="url(#pAnanas)" stroke="#D1A02C" stroke-width="1" stroke-linejoin="round"/>
    <path d="M-6 -8 L-4 8 M0 -8 L0 8 M6 -8 L4 8" stroke="#E8BF4A" stroke-width="1" opacity=".8"/>`;
}

function DesenharCamarao() {
  return `<path d="M-14 6 C -18 -12, 6 -20, 15 -6 C 19 1, 12 8, 7 3 C 3 -3, -5 -2, -4 9 C -8 12, -12 10, -14 6 Z" fill="url(#pCamarao)" stroke="#C9592C" stroke-width="1.1"/>
    <path d="M-9 -7 q3 5 1 9 M-2 -11 q2 5 0 9 M5 -11 q-1 5 -2 9" stroke="#D96A3C" stroke-width="1.1" fill="none" opacity=".8"/>
    <path d="M-4 9 l-5 6 l7 -1 z" fill="#E86E3E"/>`;
}

function DesenharAtum(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="${Bolha(0, 0, Entre(r, 8, 12), .3, r)}" fill="#C2A588"/>
    <path d="M-6 -2 q6 -4 12 0 M-5 3 q5 -3 10 0" stroke="#A88A6C" stroke-width="1" fill="none"/></g>`;
}

function DesenharSalmao() {
  return `<path d="M-24 0 C -16 -16, -4 -6, 0 -10 C 8 -18, 24 -8, 24 2 C 18 14, 6 6, 0 10 C -10 16, -26 10, -24 0 Z" fill="url(#pSalmao)"/>
    <path d="M-16 -4 l8 9 M-4 -6 l8 10 M8 -6 l7 9" stroke="#FCD8C8" stroke-width="1.8" opacity=".9"/>`;
}

function DesenharDelicias() {
  return `<rect x="-16" y="-5.5" width="32" height="11" rx="3" fill="#FBF6EE" stroke="#E2D5C0"/>
    <rect x="-16" y="-5.5" width="32" height="4.5" rx="2.5" fill="#E2573E"/>
    <path d="M-14 3 h28" stroke="#EDE3D3" stroke-width="1"/>`;
}

function DesenharMexilhao() {
  return `<ellipse rx="9.5" ry="6.5" fill="#E8984A" stroke="#B9692A" stroke-width="1.1"/>
    <path d="M-6 0 q6 -4 12 0" stroke="#C2763A" stroke-width="1.2" fill="none"/>`;
}

function DesenharBacalhau(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="${Bolha(0, 0, Entre(r, 10, 14), .25, r)}" fill="#F8F3E8" stroke="#DCCFB7" stroke-width="1"/>
    <path d="M-7 -3 q7 -3 14 0 M-6 3 q6 -3 12 0" stroke="#E2D6C1" stroke-width="1.2" fill="none"/></g>`;
}

function DesenharFrango(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="M-13 -4 C -6 -9, 8 -8, 14 -3 C 12 5, 0 8, -12 4 Z" fill="#E6BE86" stroke="#B88A50" stroke-width="1"/>
    <path d="M-9 -2 l18 1 M-8 2 l14 0" stroke="#C99C62" stroke-width="1" opacity=".8"/></g>`;
}

function DesenharCarnePicada(r) {
  const cor = r() > .5 ? "#6E3A22" : "#86472A"; //dois castanhos -> senao pareciam bolinhas todas iguais;
  return `<path d="${Bolha(0, 0, Entre(r, 4, 7), .35, r)}" fill="${cor}"/>`;
}

function DesenharMilho() {
  return `<rect x="-4" y="-4.5" width="8" height="9" rx="3" fill="#F6CC45" stroke="#D3A21B" stroke-width=".8"/>
    <ellipse cx="-1.4" cy="-1.6" rx="1.6" ry="1.2" fill="#FFF" opacity=".5"/>`;
}

function DesenharBrocolo() {
  return `<path d="M-3 4 L-4 14 Q0 16 4 14 L3 4 Z" fill="#8DB463"/>
    <circle cx="-7" cy="-1" r="7" fill="#4C7A2E"/><circle cx="7" cy="-1" r="7" fill="#467228"/>
    <circle cx="0" cy="-7" r="8" fill="#55863A"/><circle cx="-2" cy="-9" r="2" fill="#7FAA55" opacity=".7"/>`;
}

function DesenharEspinafre(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="M-17 0 C -9 -13, 9 -15, 18 -2 C 11 10, -6 12, -17 0 Z" fill="url(#pFolhaEscura)"/>
    <path d="M-15 0 Q0 -3 16 -2" stroke="#4E7A3A" stroke-width="1" fill="none"/></g>`;
}

function DesenharRucula(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="M-22 0 L-16 -5 L-14 -1 L-8 -8 L-6 -2 L0 -9 L2 -2 L8 -8 L9 -1 L16 -5 L22 0 L16 4 L9 2 L8 7 L2 3 L0 8 L-6 3 L-8 7 L-14 2 L-16 5 Z" fill="url(#pFolha)"/>
    <path d="M-20 0 L20 0" stroke="#8CB46A" stroke-width="1"/></g>`;
}

function DesenharManjericao(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="M-24 2 C -16 -16, 14 -18, 25 -1 C 14 12, -12 14, -24 2 Z" fill="url(#pFolha)"/>
    <path d="M-22 1 Q0 -3 23 -1" stroke="#9CC175" stroke-width="1.3" fill="none"/>
    <path d="M-8 -1 l-4 -6 M2 -2 l-3 -7 M12 -2 l-2 -6 M-6 0 l-3 5 M4 0 l-2 6" stroke="#9CC175" stroke-width=".8" fill="none" opacity=".8"/>
    <path d="M-12 -6 C -2 -12, 10 -12, 18 -6" stroke="#FFF" stroke-width="2" fill="none" opacity=".18"/></g>`;
}

function DesenharTomate() {
  return `<circle r="13.5" fill="url(#pTomate)"/><circle r="9.5" fill="#F07A5C"/>
    <path d="M0 -9 L0 9 M-8 5 L8 -5 M-8 -5 L8 5" stroke="#E25D40" stroke-width="2.2"/>
    <circle cx="-4" cy="-3" r="1.7" fill="#F8E0A8"/><circle cx="4" cy="3" r="1.7" fill="#F8E0A8"/><circle cx="3" cy="-5" r="1.5" fill="#F8E0A8"/>
    <ellipse cx="-5" cy="-7" rx="4" ry="2" fill="#FFF" opacity=".35"/>`;
}

function DesenharPimento(r) {
  const cor = r() > .5 ? "url(#pPimVerde)" : "url(#pPimVermelho)"; //uns verdes e outros vermelhos;
  return `<path d="M-15 1 C -9 -8, 9 -8, 15 1 L 12 4 C 7 -2, -7 -2, -12 4 Z" fill="${cor}"/>
    <path d="M-10 -1 C -5 -5, 5 -5, 10 -1" stroke="#FFF" stroke-width="1.3" fill="none" opacity=".35"/>`;
}

function DesenharBurrata(r) {
  return `<ellipse cx="3" cy="6" rx="44" ry="40" fill="#3A1F0C" opacity=".3" filter="url(#pDesfoque)"/>
    <path d="${Bolha(0, 0, 42, .06, r)}" fill="url(#pBurrata)"/>
    <path d="M-16 -2 C -8 -12, 10 -12, 18 0 C 10 12, -8 14, -16 -2 Z" fill="#FBF6EA" stroke="#E8DCC4" stroke-width="1.5"/>
    <path d="M-10 0 q6 -5 12 0 q-6 6 -12 0" fill="#F2E8D3"/>
    <ellipse cx="-14" cy="-20" rx="10" ry="6" fill="#FFF" opacity=".85"/>`;
}

function DesenharQueijoBranco(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="${Bolha(0, 0, Entre(r, 9, 13), .3, r)}" fill="#FBF5E6" stroke="#E6D7B5" stroke-width="1.2"/>
    <ellipse cx="-3" cy="-3" rx="4" ry="2" fill="#FFF" opacity=".6"/></g>`;
}

function DesenharGorgonzola(r) {
  return `<g transform="rotate(${Entre(r, 0, 360).toFixed(0)})">
    <path d="${Bolha(0, 0, Entre(r, 9, 12), .3, r)}" fill="#F3EEDC" stroke="#DCD3B8"/>
    <path d="M-5 -2 q3 2 6 -1 M0 4 q2 -2 5 0" stroke="#6F8CA0" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>`;
}

function DesenharParmesao(r) {
  return `<path d="M-12 -2 C -6 -7, 6 -7, 12 -1 C 6 2, -6 3, -12 -2 Z" fill="#F6E4AE" stroke="#DCC27F" stroke-width=".8" transform="rotate(${Entre(r, 0, 360).toFixed(0)})"/>`;
}

function DesenharPerola() {
  return `<circle r="7" fill="url(#pBurrata)" stroke="#E2D6BE"/>
    <circle cx="1" cy="1" r="2.4" fill="#7E4A6E"/>
    <circle cx="-2" cy="-2.5" r="1.8" fill="#FFF" opacity=".8"/>`;
}

function DesenharAlho() {
  return `<ellipse rx="4.5" ry="3" fill="#F6EBD0" stroke="#E2CFA2" stroke-width=".8"/>`;
}

function DesenharBalsamico() {
  return `<path d="M-120 -40 C -60 -70, -20 20, 40 -10 S 110 30, 130 10" stroke="#3B1D14" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M-100 60 C -40 30, 0 90, 60 60 S 120 70, 110 90" stroke="#3B1D14" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`;
}

//lista dos ingredientes -> a palavra que procuro no menu, quantas pecas leva e a funcao que o desenha;
//centro -> vai para o meio (ovo, burrata), semSombra -> nao leva sombra (balsamico);
const Ingredientes = [
  { palavras: /pepperoni|chouri[cç]/, pecas: 8, desenho: DesenharPepperoni },
  { palavras: /salame/, pecas: 6, desenho: DesenharSalame },
  { palavras: /fiambre|presunto|parma/, pecas: 6, desenho: DesenharFiambre },
  { palavras: /bacon/, pecas: 6, desenho: DesenharBacon },
  { palavras: /cogumelo/, pecas: 8, desenho: DesenharCogumelo },
  { palavras: /azeitona/, pecas: 8, desenho: DesenharAzeitona },
  { palavras: /cebola roxa/, pecas: 7, desenho: DesenharCebolaRoxa },
  { palavras: /cebola (frita|caramel)/, pecas: 12, desenho: DesenharCebolaFrita },
  { palavras: /ovo/, pecas: 1, centro: true, desenho: DesenharOvo },
  { palavras: /anan[aá]s/, pecas: 7, desenho: DesenharAnanas },
  { palavras: /camar[aã]o/, pecas: 7, desenho: DesenharCamarao },
  { palavras: /atum/, pecas: 8, desenho: DesenharAtum },
  { palavras: /salm[aã]o/, pecas: 6, desenho: DesenharSalmao },
  { palavras: /del[ií]cias do mar/, pecas: 7, desenho: DesenharDelicias },
  { palavras: /mexilh[aã]o/, pecas: 8, desenho: DesenharMexilhao },
  { palavras: /bacalhau/, pecas: 8, desenho: DesenharBacalhau },
  { palavras: /frango/, pecas: 9, desenho: DesenharFrango },
  { palavras: /carne picada|bolonhesa/, pecas: 16, desenho: DesenharCarnePicada },
  { palavras: /milho/, pecas: 16, desenho: DesenharMilho },
  { palavras: /br[oó]colo/, pecas: 7, desenho: DesenharBrocolo },
  { palavras: /espinafre/, pecas: 8, desenho: DesenharEspinafre },
  { palavras: /r[uú]cula/, pecas: 9, desenho: DesenharRucula },
  { palavras: /manjeric[aã]o/, pecas: 6, desenho: DesenharManjericao },
  { palavras: /tomate (fresco|cherry)|(?<!molho de )tomate(,|$)/, pecas: 7, desenho: DesenharTomate }, //o (?<!molho de ) é para o "molho de tomate" nao contar como tomate;
  { palavras: /pimento/, pecas: 8, desenho: DesenharPimento },
  { palavras: /burrata/, pecas: 1, centro: true, desenho: DesenharBurrata },
  { palavras: /brie|queijo da serra|philadelphia|cabra|vegan/, pecas: 7, desenho: DesenharQueijoBranco },
  { palavras: /gorgonzola/, pecas: 6, desenho: DesenharGorgonzola },
  { palavras: /parmes[aã]o/, pecas: 8, desenho: DesenharParmesao },
  { palavras: /p[eé]rolas/, pecas: 9, desenho: DesenharPerola },
  { palavras: /alho/, pecas: 8, desenho: DesenharAlho },
  { palavras: /balsâmico|balsamic/, pecas: 1, centro: true, semSombra: true, desenho: DesenharBalsamico }
];

//oregaos -> pozinho verde por cima, sem sombra porque é muito fino;
function DesenharOregaos(cx, cy, r) {
  let svg = "";
  for (let i = 0; i < 70; i++) {
    const angulo = r() * Math.PI * 2;
    const distancia = Math.sqrt(r()) * 175;
    const x = (cx + Math.cos(angulo) * distancia).toFixed(1);
    const y = (cy + Math.sin(angulo) * distancia).toFixed(1);
    const cor = r() > .4 ? "#4F6A2A" : "#6B5A2A";
    svg += `<rect x="${x}" y="${y}" width="${Entre(r, 1.5, 3.2).toFixed(1)}" height="${Entre(r, 1, 2).toFixed(1)}" fill="${cor}" transform="rotate(${Entre(r, 0, 180).toFixed(0)} ${x} ${y})" opacity=".85"/>`;
  }
  return svg;
}

//dois grupos -> o de fora mete a peca no x,y e o de dentro (.ing) é o que cai na animacao;
function Peca(x, y, rodar, ordem, desenho) {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rodar})"><g class="ing" style="--o:${ordem}">${desenho}</g></g>`;
}

//le os ingredientes e desenha os que encontrar;
function DesenharIngredientes(nome, texto, cx, cy) {
  const r = Aleatorio(nome);
  const textoMinusculas = texto.toLowerCase();
  const ocupados = []; //sitios ja ocupados -> para as pecas nao ficarem umas em cima das outras;
  let ordem = 0;
  let comSombra = "";
  let semSombra = "";

  //1. primeiro os do centro -> ficam no meio e por baixo do resto;
  for (const ing of Ingredientes) {
    if (!ing.centro || !ing.palavras.test(textoMinusculas)) continue;
    if (ing.semSombra) {
      semSombra += Peca(cx, cy, 0, ordem, ing.desenho(r));
    } else {
      comSombra += Peca(cx, cy, 0, ordem, ing.desenho(r));
      ocupados.push([cx, cy, 52]);
    }
    ordem++;
  }

  //2. o resto -> cada peca tenta 30 vezes encontrar um sitio livre;
  for (const ing of Ingredientes) {
    if (ing.centro || !ing.palavras.test(textoMinusculas)) continue;
    for (let p = 0; p < ing.pecas; p++) {
      let x = 0, y = 0;
      for (let tentativa = 0; tentativa < 30; tentativa++) {
        const angulo = r() * Math.PI * 2;
        const distancia = Math.sqrt(r()) * 160; //com a raiz espalham por igual, senao iam todas para o meio;
        x = cx + Math.cos(angulo) * distancia;
        y = cy + Math.sin(angulo) * distancia;
        let livre = true;
        for (const o of ocupados) {
          if (Math.hypot(o[0] - x, o[1] - y) < o[2]) livre = false;
        }
        if (livre) break;
      }
      ocupados.push([x, y, ing.pecas > 12 ? 7 : 24]); //as pecas pequenas como o milho podem ficar mais juntas;
      comSombra += Peca(x, y, (r() * 70 - 35).toFixed(0), ordem, ing.desenho(r));
      ordem++;
    }
  }

  //3. por fim os oregaos, se a pizza levar;
  let oregaos = "";
  if (/or[eé]g[aã]os|salsa/.test(textoMinusculas)) oregaos = DesenharOregaos(cx, cy, r);

  return `<g filter="url(#pSombra)">${comSombra}</g>${semSombra}<g>${oregaos}</g>`;
}
