/*
  ============================================================
  DINOMAN — Versão Jurássica do easy-pacman
  ============================================================

  Baseado na arquitetura didática do easy-pacman e no GDD DINOMAN:
  - Dinoman (T-Rex) navega o labirinto verde-escuro com movimento por
    centros de casa e intenção guardada.
  - Quatro Velociraptores (Blinky, Pinky, Inky e Clyde) identificados
    pelas listras coloridas e cada um com sua estratégia de alvo.
  - Bife (substituto do Power Pellet) permite devorar velociraptores.
  - Osso (substituto das frutinhas) concede pontos extras e bônus
    temporário de velocidade para o Dinoman.
  - Sons e fonte arcade reaproveitados de pacman-master (com fallback
    para Web Audio sintetizado).
*/


// ============================================================
// 1. CONSTANTES DO JOGO
// ============================================================
const TAMANHO_DA_CASA = 8;        // pixels lógicos por casa (32 px = 4 casas)
const ESCALA_TELA = 4;            // 224x240 lógicos -> 896x960 no canvas

const VELOCIDADE_MAXIMA = 75;
const VELOCIDADE_NA_CASA = 30;
const VELOCIDADE_DOS_OLHOS = 110;

const MULTIPLICADOR_OSSO = 1.25;  // +25% de velocidade ao coletar um osso
const DURACAO_BOOST_OSSO = 8;     // segundos de velocidade aumentada

const HORARIOS = [
    { modo: "dispersar", duracao: 7 },
    { modo: "perseguir", duracao: 20 },
    { modo: "dispersar", duracao: 7 },
    { modo: "perseguir", duracao: 20 },
    { modo: "dispersar", duracao: 5 },
    { modo: "perseguir", duracao: 20 },
    { modo: "dispersar", duracao: 5 },
    { modo: "perseguir", duracao: Infinity }
];

const AVISO_DO_FIM_DO_SUSTO = 2;

const NIVEIS = [
    { dinoman: 0.80, raptor: 0.75, assustado: 0.50, tunel: 0.40, susto: 6, pontosOsso: 100 },
    { dinoman: 0.90, raptor: 0.85, assustado: 0.55, tunel: 0.45, susto: 5, pontosOsso: 300 },
    { dinoman: 0.90, raptor: 0.85, assustado: 0.55, tunel: 0.45, susto: 4, pontosOsso: 500 },
    { dinoman: 0.90, raptor: 0.85, assustado: 0.55, tunel: 0.45, susto: 3, pontosOsso: 700 },
    { dinoman: 1.00, raptor: 0.95, assustado: 0.60, tunel: 0.50, susto: 2, pontosOsso: 1000 },
    { dinoman: 1.00, raptor: 0.95, assustado: 0.60, tunel: 0.50, susto: 1, pontosOsso: 1500 }
];

const PASTILHAS_PARA_O_OSSO = [70, 170];
const DURACAO_DO_OSSO = 9.5;
const LUGAR_DO_OSSO = { x: 14 * 8, y: 17 * 8 + 4 };
const PONTOS_DO_PRIMEIRO_RAPTOR = 200;
const PAUSA_AO_COMER_RAPTOR = 0.5;

const X_DA_PORTA = 14 * 8;
const Y_DA_SAIDA = 11 * 8 + 4;
const Y_DO_MEIO_DA_CASA = 14 * 8 + 4;

const PONTOS_POR_CASA = {
    ".": 10,
    "o": 50
};

const VIDAS_INICIAIS = 3;
const PONTOS_PARA_VIDA_EXTRA = 10000;
const CHAVE_DO_RECORDE = "dinoman-recorde";
const DISTANCIA_DO_DESLIZE = 14;

const DURACAO_DOS_ESTADOS = {
    "pronto": 2.2,
    "morrendo": 1.8,
    "fase completa": 2.2
};

const DIRECOES = Object.freeze({
    CIMA: Object.freeze({ dx: 0, dy: -1 }),
    BAIXO: Object.freeze({ dx: 0, dy: 1 }),
    ESQUERDA: Object.freeze({ dx: -1, dy: 0 }),
    DIREITA: Object.freeze({ dx: 1, dy: 0 })
});

const ORDEM_DAS_DIRECOES = [
    DIRECOES.CIMA,
    DIRECOES.ESQUERDA,
    DIRECOES.BAIXO,
    DIRECOES.DIREITA
];

/*
  Labirinto clássico 28x30 (corrigido e simétrico, sem becos sem saída):
    # = parede (bordas internas verde escuro)
    . = bolinha tradicional
    o = Bife (substituto do Power Pellet)
      = corredor vazio
    - = porta do ninho dos velociraptores
    G = interior do ninho dos velociraptores
*/
const MAPA_EM_TEXTO = [
    "############################",
    "#............##............#",
    "#.####.#####.##.#####.####.#",
    "#o####.#####.##.#####.####o#",
    "#.####.#####.##.#####.####.#",
    "#..........................#",
    "#.####.##.########.##.####.#",
    "#.####.##.########.##.####.#",
    "#......##....##....##......#",
    "######.##### ## #####.######",
    "######.##### ## #####.######",
    "######.##          ##.######",
    "######.## ###--### ##.######",
    "######.## #GGGGGG# ##.######",
    "      .   #GGGGGG#   .      ",
    "######.## #GGGGGG# ##.######",
    "######.## ######## ##.######",
    "######.##          ##.######",
    "######.## ######## ##.######",
    "######.## ######## ##.######",
    "#............##............#",
    "#.####.#####.##.#####.####.#",
    "#o..##.......  .......##..o#",
    "###.##.##.########.##.##.###",
    "###.##.##.########.##.##.###",
    "#......##....##....##......#",
    "#.##########.##.##########.#",
    "#.##########.##.##########.#",
    "#..........................#",
    "############################"
];

const COLUNAS = MAPA_EM_TEXTO[0].length;
const LINHAS = MAPA_EM_TEXTO.length;

// Identidade visual pré-histórica com alto contraste para T-Rex e Velociraptores
const COR_FUNDO = "#0d1218";
const COR_PAREDE_PREENCHIMENTO = "#0d1f12";
const COR_PAREDE_BORDA = "#166534";       // verde escuro nas bordas internas (GDD 4.2)
const COR_PAREDE_REALCE = "#4ade80";      // realce sutil nas quinas expostas
const COR_PAREDE_PISCANDO = "#86efac";
const COR_PORTA = "#d97706";
const COR_PASTILHA = "#fef08a";
const COR_DINOMAN_FALLBACK = "#4ade80";

/*
  Os quatro Velociraptores conforme o GDD:
    - Blinky (vermelho): perseguição direta
    - Pinky (rosa): 32 px (4 casas) à frente do Dinoman
    - Inky (azul): usa a posição do Blinky e a posição-alvo da Pinky
    - Clyde (laranja): persegue diretamente, mas recua quando perto
*/
const VELOCIRAPTORES_CONFIG = [
    {
        nome: "Blinky",
        spriteKey: "blinky",
        cor: "#ef4444",
        inicio: { x: X_DA_PORTA, y: Y_DA_SAIDA },
        esperaNaCasa: 0,
        canto: { coluna: 25, linha: -3 },
        alvo: () => casaDoDinoman()
    },
    {
        nome: "Pinky",
        spriteKey: "pinky",
        cor: "#f472b6",
        inicio: { x: X_DA_PORTA, y: Y_DO_MEIO_DA_CASA },
        esperaNaCasa: 1,
        canto: { coluna: 2, linha: -3 },
        // 4 casas * 8 px lógicos = 32 px à frente do Dinoman
        alvo: () => aFrenteDoDinoman(4)
    },
    {
        nome: "Inky",
        spriteKey: "inky",
        cor: "#38bdf8",
        inicio: { x: X_DA_PORTA - 16, y: Y_DO_MEIO_DA_CASA },
        esperaNaCasa: 5,
        canto: { coluna: 27, linha: 32 },
        // Utiliza a posição do Blinky e a posição-alvo da Pinky
        alvo: () => {
            const alvoPinky = aFrenteDoDinoman(4);
            const blinky = velociraptores[0];
            return {
                coluna: alvoPinky.coluna * 2 - casaDe(blinky.x),
                linha: alvoPinky.linha * 2 - casaDe(blinky.y)
            };
        }
    },
    {
        nome: "Clyde",
        spriteKey: "clyde",
        cor: "#fb923c",
        inicio: { x: X_DA_PORTA + 16, y: Y_DO_MEIO_DA_CASA },
        esperaNaCasa: 9,
        canto: { coluna: 0, linha: 32 },
        alvo: r => {
            const dino = casaDoDinoman();
            const dx = casaDe(r.x) - dino.coluna;
            const dy = casaDe(r.y) - dino.linha;
            return dx * dx + dy * dy > 8 * 8 ? dino : r.canto;
        }
    }
];


// ============================================================
// 2. CARREGAMENTO DE SPRITES
// ============================================================
const CAMINHOS_SPRITES = {
    dinoman: "assets/dinoman-sheet.png",
    blinky: "assets/raptor-blinky.png",
    pinky: "assets/raptor-pinky.png",
    inky: "assets/raptor-inky.png",
    clyde: "assets/raptor-clyde.png",
    assustado: "assets/raptor-assustado.png",
    piscando: "assets/raptor-piscando.png",
    bife: "assets/bife.png",
    osso: "assets/osso.png"
};

const SPRITES = {};

function carregarSprites() {
    Object.entries(CAMINHOS_SPRITES).forEach(([chave, src]) => {
        const img = new Image();
        img.src = src;
        SPRITES[chave] = img;
    });
}

function spritePronto(chave) {
    const img = SPRITES[chave];
    return Boolean(img && img.complete && img.naturalWidth > 0);
}

carregarSprites();


// ============================================================
// 3. DOM
// ============================================================
const tela = document.getElementById("jogo");
const pincel = tela.getContext("2d");

const campoPontos = document.getElementById("pontos");
const campoVidas = document.getElementById("vidas");
const campoFase = document.getElementById("fase");
const campoRecorde = document.getElementById("recorde");
const campoAviso = document.getElementById("aviso");
const camadaMensagem = document.getElementById("camada-mensagem");
const mensagemTitulo = document.getElementById("mensagem-titulo");
const mensagemTexto = document.getElementById("mensagem-texto");
const botaoIniciar = document.getElementById("botao-iniciar");
const botaoSom = document.getElementById("botao-som");
const iconeSomLigado = document.getElementById("icone-som-ligado");
const iconeSomDesligado = document.getElementById("icone-som-desligado");
const botaoPausaToque = document.getElementById("botao-pausa");
const badgeBife = document.getElementById("badge-bife");
const textoTempoBife = document.getElementById("tempo-bife");
const badgeOsso = document.getElementById("badge-osso");
const textoTempoOsso = document.getElementById("tempo-osso");


// ============================================================
// 4. MAPA E ESTADO GLOBAL
// ============================================================
function criarMapa() {
    return MAPA_EM_TEXTO.map(linha => linha.split(""));
}

function verificarMapa() {
    MAPA_EM_TEXTO.forEach((linha, i) => {
        if (linha.length !== COLUNAS) {
            console.error(`Linha ${i} do mapa tem ${linha.length} casas; deveria ter ${COLUNAS}.`);
        }
    });
}

verificarMapa();

let mapa = criarMapa();

function contarPastilhas() {
    return mapa.flat().filter(casa => casa in PONTOS_POR_CASA).length;
}

let pastilhasRestantes = contarPastilhas();
let pastilhasNoInicio = pastilhasRestantes;

let pontos = 0;
let recorde = lerRecorde();
let ganhouVidaExtra = false;
let somLigado = true;
let tempoTotal = 0;
let vidas = VIDAS_INICIAIS;
let fase = 1;

let estado = "menu";
let tempoNoEstado = 0;
let estadoAntesDaPausa = null;

let osso = null;                 // { pontos, tempoRestante }
let tempoBoostOsso = 0;          // > 0: Dinoman com velocidade aumentada
let mostrarAlvos = false;
let tempoDesdeOInicio = 0;

let indiceDoHorario = 0;
let tempoNoHorario = 0;

let tempoDeSusto = 0;            // > 0: efeito do Bife ativo
let raptoresComidosNoSusto = 0;
let pausaCurta = 0;
let textosFlutuantes = [];

const LARGURA_DO_MAPA = COLUNAS * TAMANHO_DA_CASA;

const dinoman = {
    x: 0,
    y: 0,
    direcao: DIRECOES.ESQUERDA,
    desejada: DIRECOES.ESQUERDA,
    parado: false,
    distanciaAndada: 0
};

const velociraptores = VELOCIRAPTORES_CONFIG.map(ficha => ({
    ...ficha,
    x: 0,
    y: 0,
    direcao: DIRECOES.ESQUERDA,
    estado: "em casa",
    assustado: false,
    naPorta: false,
    parado: false,
    distanciaAndada: 0
}));

function posicionarRaptores() {
    tempoDesdeOInicio = 0;

    velociraptores.forEach(r => {
        r.x = r.inicio.x;
        r.y = r.inicio.y;
        r.direcao = r.esperaNaCasa === 0 ? DIRECOES.ESQUERDA : DIRECOES.CIMA;
        r.estado = r.esperaNaCasa === 0 ? "andando" : "em casa";
        r.assustado = false;
        r.naPorta = false;
        r.distanciaAndada = 0;
    });

    indiceDoHorario = 0;
    tempoNoHorario = 0;
    tempoDeSusto = 0;
    atualizarPlacar();
}

function posicionarDinoman() {
    dinoman.x = 14 * TAMANHO_DA_CASA;
    dinoman.y = 22 * TAMANHO_DA_CASA + TAMANHO_DA_CASA / 2;
    dinoman.direcao = DIRECOES.ESQUERDA;
    dinoman.desejada = DIRECOES.ESQUERDA;
    dinoman.parado = false;
    dinoman.distanciaAndada = 0;
}

let instanteDoQuadroAnterior = 0;


// ============================================================
// 5. CONSULTAS SOBRE A GRADE
// ============================================================
function ehParede(coluna, linha) {
    if (linha < 0 || linha >= LINHAS || coluna < 0 || coluna >= COLUNAS) {
        return true;
    }

    return mapa[linha][coluna] === "#";
}

function podeEntrar(coluna, linha) {
    if (linha < 0 || linha >= LINHAS) {
        return false;
    }

    const colunaDoTunel = ((coluna % COLUNAS) + COLUNAS) % COLUNAS;
    const casa = mapa[linha][colunaDoTunel];

    return casa !== "#" && casa !== "-" && casa !== "G";
}

function casaDe(pixel) {
    return Math.floor(pixel / TAMANHO_DA_CASA);
}

function restoAteOCentro(pixel) {
    const meio = TAMANHO_DA_CASA / 2;
    return (((pixel - meio) % TAMANHO_DA_CASA) + TAMANHO_DA_CASA) % TAMANHO_DA_CASA;
}

const EPSILON = 1e-6;

function estaNoCentro(entidade) {
    const restoX = restoAteOCentro(entidade.x);
    const restoY = restoAteOCentro(entidade.y);

    const centradoEmX = restoX < EPSILON || restoX > TAMANHO_DA_CASA - EPSILON;
    const centradoEmY = restoY < EPSILON || restoY > TAMANHO_DA_CASA - EPSILON;

    return centradoEmX && centradoEmY;
}

function distanciaAteOProximoCentro(entidade) {
    const pixel = entidade.direcao.dx !== 0 ? entidade.x : entidade.y;
    const sentido = entidade.direcao.dx + entidade.direcao.dy;
    const resto = restoAteOCentro(pixel);

    if (resto < EPSILON || resto > TAMANHO_DA_CASA - EPSILON) {
        return TAMANHO_DA_CASA;
    }

    return sentido > 0 ? TAMANHO_DA_CASA - resto : resto;
}

function encaixar(entidade) {
    for (const eixo of ["x", "y"]) {
        const resto = restoAteOCentro(entidade[eixo]);

        if (resto < EPSILON) {
            entidade[eixo] -= resto;
        } else if (resto > TAMANHO_DA_CASA - EPSILON) {
            entidade[eixo] += TAMANHO_DA_CASA - resto;
        }
    }

    if (entidade.x < 0) {
        entidade.x += LARGURA_DO_MAPA;
    } else if (entidade.x >= LARGURA_DO_MAPA) {
        entidade.x -= LARGURA_DO_MAPA;
    }
}

function saoOpostas(a, b) {
    return a.dx === -b.dx && a.dy === -b.dy;
}

function proximaCasaLivre(entidade, direcao) {
    return podeEntrar(
        casaDe(entidade.x) + direcao.dx,
        casaDe(entidade.y) + direcao.dy
    );
}


// ============================================================
// 6. ENTRADA (TECLADO E TOQUE)
// ============================================================
const TECLAS = {
    arrowup: DIRECOES.CIMA,
    w: DIRECOES.CIMA,
    arrowdown: DIRECOES.BAIXO,
    s: DIRECOES.BAIXO,
    arrowleft: DIRECOES.ESQUERDA,
    a: DIRECOES.ESQUERDA,
    arrowright: DIRECOES.DIREITA,
    d: DIRECOES.DIREITA
};

document.addEventListener("keydown", evento => {
    const tecla = evento.key.toLowerCase();

    if (estado === "menu" || estado === "fim") {
        return;
    }

    if ((tecla === "p" || tecla === "escape") && !evento.repeat) {
        alternarPausa();
        return;
    }

    if (tecla === "h" && !evento.repeat) {
        mostrarAlvos = !mostrarAlvos;
        return;
    }

    const direcao = TECLAS[tecla];

    if (direcao !== undefined) {
        evento.preventDefault();
        dinoman.desejada = direcao;
    }
});

let inicioDoDeslize = null;

tela.addEventListener("pointerdown", evento => {
    evento.preventDefault();
    inicioDoDeslize = { x: evento.clientX, y: evento.clientY };
});

tela.addEventListener("pointermove", evento => {
    if (inicioDoDeslize === null || estado === "menu" || estado === "fim") {
        return;
    }

    const dx = evento.clientX - inicioDoDeslize.x;
    const dy = evento.clientY - inicioDoDeslize.y;

    if (Math.hypot(dx, dy) < DISTANCIA_DO_DESLIZE) {
        return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
        dinoman.desejada = dx > 0 ? DIRECOES.DIREITA : DIRECOES.ESQUERDA;
    } else {
        dinoman.desejada = dy > 0 ? DIRECOES.BAIXO : DIRECOES.CIMA;
    }

    inicioDoDeslize = { x: evento.clientX, y: evento.clientY };
});

["pointerup", "pointercancel", "pointerleave"].forEach(tipo => {
    tela.addEventListener(tipo, () => {
        inicioDoDeslize = null;
    });
});

window.addEventListener("blur", () => {
    if (estado === "jogando" || estado === "pronto") {
        alternarPausa();
    }
});


// ============================================================
// 7. LOOP PRINCIPAL E MÁQUINA DE ESTADOS
// ============================================================
function quadroAQuadro(instanteAtual) {
    const segundosDesdeOUltimoQuadro = (instanteAtual - instanteDoQuadroAnterior) / 1000;
    instanteDoQuadroAnterior = instanteAtual;

    const tempo = Math.min(Math.max(segundosDesdeOUltimoQuadro, 0), 0.05);

    if (estado !== "pausado") {
        tempoTotal += tempo;
        atualizar(tempo);
    }

    atualizarSirene();
    atualizarBadgesPoderes();
    desenhar();

    requestAnimationFrame(quadroAQuadro);
}

function atualizar(tempo) {
    tempoNoEstado += tempo;

    const duracao = DURACAO_DOS_ESTADOS[estado];
    const acabouAEspera = duracao !== undefined && tempoNoEstado >= duracao;

    switch (estado) {
        case "pronto":
            if (acabouAEspera) mudarEstado("jogando");
            break;

        case "jogando":
            atualizarJogo(tempo);
            break;

        case "morrendo":
            if (acabouAEspera) depoisDeMorrer();
            break;

        case "fase completa":
            if (acabouAEspera) proximaFase();
            break;
    }
}

function mudarEstado(novoEstado) {
    estado = novoEstado;
    tempoNoEstado = 0;

    campoAviso.textContent = "Pronto!";
    campoAviso.hidden = estado !== "pronto";

    if (estado === "morrendo") {
        tocarEfeito("die", { frequencia: 700, frequenciaFinal: 80, duracao: 1.2, volume: 0.06, tipo: "triangle" });
    }

    if (estado === "fase completa") {
        tocarEfeito("intermission", null, [523, 659, 784, 1047]);
    }
}

function alternarPausa() {
    if (estado === "pausado") {
        estado = estadoAntesDaPausa;
        camadaMensagem.hidden = true;
        campoAviso.hidden = estado !== "pronto";
        return;
    }

    if (estado === "menu" || estado === "fim") {
        return;
    }

    estadoAntesDaPausa = estado;
    estado = "pausado";
    mostrarMensagem("Pausado", "Pressione P ou Esc para continuar a caçada.", false);
}

function atualizarJogo(tempo) {
    if (pausaCurta > 0) {
        pausaCurta -= tempo;
        return;
    }

    atualizarBoostOsso(tempo);
    moverDinoman(tempo);
    comer();
    atualizarOsso(tempo);

    tempoDesdeOInicio += tempo;
    atualizarHorario(tempo);
    atualizarSusto(tempo);
    atualizarTextos(tempo);

    velociraptores.forEach(r => moverRaptor(r, tempo));
    verificarCaptura();
}


// ============================================================
// 8. MODOS, BIFE, OSSO E PONTUAÇÃO
// ============================================================
function nivelAtual() {
    return NIVEIS[Math.min(fase - 1, NIVEIS.length - 1)];
}

function modoAtual() {
    return HORARIOS[indiceDoHorario].modo;
}

function atualizarHorario(tempo) {
    if (tempoDeSusto > 0) {
        return;
    }

    tempoNoHorario += tempo;

    if (tempoNoHorario >= HORARIOS[indiceDoHorario].duracao) {
        tempoNoHorario = 0;
        indiceDoHorario += 1;
        darMeiaVolta();
    }
}

function darMeiaVolta() {
    velociraptores
        .filter(r => r.estado === "andando")
        .forEach(r => {
            r.direcao = { dx: -r.direcao.dx, dy: -r.direcao.dy };
        });
}

function ativarPoderBife() {
    tempoDeSusto = nivelAtual().susto;
    raptoresComidosNoSusto = 0;

    velociraptores.forEach(r => {
        if (r.estado !== "olhos" && r.estado !== "entrando") {
            r.assustado = true;
        }
    });

    darMeiaVolta();
    tocarEfeito("eatpill", { frequencia: 440, frequenciaFinal: 880, duracao: 0.25, volume: 0.05, tipo: "square" });
}

function atualizarSusto(tempo) {
    if (tempoDeSusto <= 0) {
        return;
    }

    tempoDeSusto -= tempo;

    if (tempoDeSusto <= 0) {
        tempoDeSusto = 0;
        velociraptores.forEach(r => {
            r.assustado = false;
        });
    }
}

function atualizarBoostOsso(tempo) {
    if (tempoBoostOsso > 0) {
        tempoBoostOsso = Math.max(0, tempoBoostOsso - tempo);
    }
}

function comerRaptor(r) {
    const valor = PONTOS_DO_PRIMEIRO_RAPTOR * 2 ** raptoresComidosNoSusto;

    raptoresComidosNoSusto += 1;
    ganharPontos(valor);
    tocarEfeito("eatghost", { frequencia: 200, frequenciaFinal: 1200, duracao: 0.4, volume: 0.05, tipo: "triangle" });

    textosFlutuantes.push({ x: r.x, y: r.y, texto: String(valor), vida: 1, cor: "#38bdf8" });

    r.assustado = false;
    r.estado = "olhos";
    pausaCurta = PAUSA_AO_COMER_RAPTOR;
}

function atualizarTextos(tempo) {
    textosFlutuantes.forEach(texto => {
        texto.vida -= tempo;
    });

    textosFlutuantes = textosFlutuantes.filter(texto => texto.vida > 0);
}

function verificarCaptura() {
    const dino = casaDoDinoman();

    const naMesmaCasa = velociraptores.filter(r =>
        r.estado === "andando" && casaDe(r.x) === dino.coluna && casaDe(r.y) === dino.linha
    );

    naMesmaCasa
        .filter(r => r.assustado)
        .forEach(comerRaptor);

    const pegou = naMesmaCasa.some(r => !r.assustado && r.estado === "andando");

    if (pegou) {
        mudarEstado("morrendo");
    }
}

function novaVida() {
    posicionarDinoman();
    posicionarRaptores();
    osso = null;
    tempoBoostOsso = 0;
    textosFlutuantes = [];
    pausaCurta = 0;
    mudarEstado("pronto");
}

function novaFase() {
    mapa = criarMapa();
    pastilhasRestantes = contarPastilhas();
    pastilhasNoInicio = pastilhasRestantes;
    novaVida();
}

function novaPartida() {
    prepararAudio();

    pontos = 0;
    vidas = VIDAS_INICIAIS;
    fase = 1;
    ganhouVidaExtra = false;
    novaFase();
    atualizarPlacar();
    camadaMensagem.hidden = true;
    botaoIniciar.blur();

    tocarEfeito("opening_song", null, [392, 523, 659, 784, 659, 784]);
}

function ganharPontos(valor) {
    pontos += valor;

    if (!ganhouVidaExtra && pontos >= PONTOS_PARA_VIDA_EXTRA) {
        ganhouVidaExtra = true;
        vidas += 1;
        tocarEfeito("extra_lives", null, [784, 1047, 784, 1047]);
    }

    atualizarPlacar();
}

function depoisDeMorrer() {
    vidas -= 1;
    atualizarPlacar();

    if (vidas > 0) {
        novaVida();
        return;
    }

    mudarEstado("fim");

    const bateuORecorde = pontos > recorde;

    if (bateuORecorde) {
        recorde = pontos;
        salvarRecorde();
        atualizarPlacar();
    }

    mostrarMensagem(
        bateuORecorde ? "Novo recorde!" : "Fim de jogo",
        `Os velociraptores venceram! ${pontos} pontos · fase ${fase}.`,
        true
    );
    botaoIniciar.textContent = "Jogar de novo";
}

function mostrarMensagem(titulo, texto, comBotao) {
    mensagemTitulo.textContent = titulo;
    mensagemTexto.textContent = texto;
    botaoIniciar.hidden = !comBotao;
    camadaMensagem.hidden = false;
}

function proximaFase() {
    fase += 1;
    novaFase();
    atualizarPlacar();
}

botaoIniciar.addEventListener("click", novaPartida);

botaoSom.addEventListener("click", () => {
    somLigado = !somLigado;
    iconeSomLigado.hidden = !somLigado;
    iconeSomDesligado.hidden = somLigado;
    botaoSom.setAttribute("aria-pressed", String(somLigado));
    botaoSom.setAttribute("aria-label", somLigado ? "Desligar som" : "Ligar som");
    botaoSom.setAttribute("title", somLigado ? "Som: ligado" : "Som: desligado");
});

botaoPausaToque.addEventListener("click", alternarPausa);

function comer() {
    const coluna = ((casaDe(dinoman.x) % COLUNAS) + COLUNAS) % COLUNAS;
    const linha = casaDe(dinoman.y);
    const casa = mapa[linha][coluna];

    if (!(casa in PONTOS_POR_CASA)) {
        return;
    }

    mapa[linha][coluna] = " ";
    ganharPontos(PONTOS_POR_CASA[casa]);

    if (casa === "o") {
        ativarPoderBife();
    } else {
        tocarWaka();
    }

    pastilhasRestantes -= 1;
    atualizarPlacar();

    const comidas = pastilhasNoInicio - pastilhasRestantes;

    if (PASTILHAS_PARA_O_OSSO.includes(comidas)) {
        osso = { pontos: nivelAtual().pontosOsso, tempoRestante: DURACAO_DO_OSSO };
    }

    if (pastilhasRestantes === 0) {
        mudarEstado("fase completa");
    }
}

function atualizarOsso(tempo) {
    if (osso === null) {
        return;
    }

    osso.tempoRestante -= tempo;

    if (osso.tempoRestante <= 0) {
        osso = null;
        return;
    }

    const linhaCerta = casaDe(dinoman.y) === casaDe(LUGAR_DO_OSSO.y);
    const colunaCerta = Math.abs(dinoman.x - LUGAR_DO_OSSO.x) < TAMANHO_DA_CASA / 2;

    if (linhaCerta && colunaCerta) {
        const valor = osso.pontos;
        ganharPontos(valor);
        tempoBoostOsso = DURACAO_BOOST_OSSO;
        tocarArpejo([660, 880, 1320], 0.06);
        textosFlutuantes.push({
            x: LUGAR_DO_OSSO.x,
            y: LUGAR_DO_OSSO.y,
            texto: String(valor),
            vida: 1.5,
            cor: "#fbbf24"
        });
        osso = null;
    }
}

function atualizarPlacar() {
    campoPontos.textContent = pontos;
    campoVidas.textContent = vidas;
    campoFase.textContent = fase;
    campoRecorde.textContent = recorde;
}

function atualizarBadgesPoderes() {
    if (tempoDeSusto > 0 && estado === "jogando") {
        badgeBife.hidden = false;
        textoTempoBife.textContent = `${tempoDeSusto.toFixed(1)}s`;
    } else {
        badgeBife.hidden = true;
    }

    if (tempoBoostOsso > 0 && estado === "jogando") {
        badgeOsso.hidden = false;
        textoTempoOsso.textContent = `${tempoBoostOsso.toFixed(1)}s`;
    } else {
        badgeOsso.hidden = true;
    }
}


// ============================================================
// 9. MOVIMENTO DE DINOMAN E DOS VELOCIRAPTORES
// ============================================================
function moverDinoman(tempo) {
    if (saoOpostas(dinoman.desejada, dinoman.direcao)) {
        dinoman.direcao = dinoman.desejada;
        dinoman.parado = false;
    }

    const multiplicadorVelocidade = tempoBoostOsso > 0 ? MULTIPLICADOR_OSSO : 1;
    const distancia = VELOCIDADE_MAXIMA * nivelAtual().dinoman * multiplicadorVelocidade * tempo;

    andar(dinoman, distancia, decidirDinoman);
}

function decidirDinoman(entidade) {
    if (proximaCasaLivre(entidade, entidade.desejada)) {
        entidade.direcao = entidade.desejada;
    }

    entidade.parado = !proximaCasaLivre(entidade, entidade.direcao);
}

function andar(entidade, distancia, decidir) {
    while (distancia > 0) {
        if (estaNoCentro(entidade)) {
            decidir(entidade);

            if (entidade.parado) {
                return;
            }
        }

        const passo = Math.min(distancia, distanciaAteOProximoCentro(entidade));

        entidade.x += entidade.direcao.dx * passo;
        entidade.y += entidade.direcao.dy * passo;
        entidade.distanciaAndada = (entidade.distanciaAndada || 0) + passo;
        distancia -= passo;

        encaixar(entidade);
    }
}

function moverRaptor(r, tempo) {
    switch (r.estado) {
        case "em casa":
            quicarNaCasa(r, VELOCIDADE_NA_CASA * tempo);

            if (tempoDesdeOInicio >= r.esperaNaCasa) {
                r.estado = "saindo";
            }
            break;

        case "saindo":
            if (irAte(r, X_DA_PORTA, Y_DA_SAIDA, VELOCIDADE_NA_CASA * tempo)) {
                r.estado = "andando";
                r.direcao = DIRECOES.ESQUERDA;
            }
            break;

        case "andando":
            andar(r, velocidadeDoRaptor(r) * tempo, decidirRaptor);
            break;

        case "olhos":
            andar(r, VELOCIDADE_DOS_OLHOS * tempo, decidirOlhos);
            break;

        case "entrando":
            r.parado = false;

            if (!r.naPorta) {
                r.naPorta = irAte(r, X_DA_PORTA, Y_DA_SAIDA, VELOCIDADE_DOS_OLHOS * tempo);
            } else if (irAte(r, X_DA_PORTA, Y_DO_MEIO_DA_CASA, VELOCIDADE_DOS_OLHOS * tempo)) {
                r.naPorta = false;
                r.estado = "saindo";
            }
            break;
    }
}

function velocidadeDoRaptor(r) {
    const nivel = nivelAtual();
    let fracao = r.assustado ? nivel.assustado : nivel.raptor;

    if (estaNoTunel(r)) {
        fracao = Math.min(fracao, nivel.tunel);
    }

    return VELOCIDADE_MAXIMA * fracao;
}

function estaNoTunel(r) {
    const coluna = ((casaDe(r.x) % COLUNAS) + COLUNAS) % COLUNAS;
    return casaDe(r.y) === 14 && (coluna <= 5 || coluna >= COLUNAS - 6);
}

function quicarNaCasa(r, distancia) {
    r.y += r.direcao.dy * distancia;
    r.distanciaAndada += distancia;

    if (r.y < Y_DO_MEIO_DA_CASA - 4) {
        r.y = Y_DO_MEIO_DA_CASA - 4;
        r.direcao = DIRECOES.BAIXO;
    } else if (r.y > Y_DO_MEIO_DA_CASA + 4) {
        r.y = Y_DO_MEIO_DA_CASA + 4;
        r.direcao = DIRECOES.CIMA;
    }
}

function irAte(r, xAlvo, yAlvo, distancia) {
    const faltaX = xAlvo - r.x;

    if (Math.abs(faltaX) > EPSILON) {
        const passo = Math.min(distancia, Math.abs(faltaX));
        r.x += Math.sign(faltaX) * passo;
        r.distanciaAndada += passo;
        r.direcao = faltaX < 0 ? DIRECOES.ESQUERDA : DIRECOES.DIREITA;
        return false;
    }

    const faltaY = yAlvo - r.y;

    if (Math.abs(faltaY) > EPSILON) {
        const passo = Math.min(distancia, Math.abs(faltaY));
        r.y += Math.sign(faltaY) * passo;
        r.distanciaAndada += passo;
        r.direcao = faltaY < 0 ? DIRECOES.CIMA : DIRECOES.BAIXO;
        return Math.abs(yAlvo - r.y) <= EPSILON;
    }

    return true;
}

function decidirOlhos(r) {
    const coluna = ((casaDe(r.x) % COLUNAS) + COLUNAS) % COLUNAS;
    const linha = casaDe(r.y);

    if (DISTANCIAS_ATE_A_PORTA[linha][coluna] === 0) {
        r.estado = "entrando";
        r.parado = true;
        return;
    }

    let melhor = r.direcao;
    let menor = Infinity;

    for (const direcao of ORDEM_DAS_DIRECOES) {
        if (!proximaCasaLivre(r, direcao)) {
            continue;
        }

        const vizinhaColuna = ((coluna + direcao.dx) % COLUNAS + COLUNAS) % COLUNAS;
        const distancia = DISTANCIAS_ATE_A_PORTA[linha + direcao.dy][vizinhaColuna];

        if (distancia < menor) {
            menor = distancia;
            melhor = direcao;
        }
    }

    r.direcao = melhor;
}

function calcularDistanciasAtePorta() {
    const distancias = mapa.map(linha => linha.map(() => Infinity));
    const fila = [];

    for (const coluna of [13, 14]) {
        distancias[11][coluna] = 0;
        fila.push({ coluna, linha: 11 });
    }

    while (fila.length > 0) {
        const atual = fila.shift();

        for (const direcao of ORDEM_DAS_DIRECOES) {
            const coluna = ((atual.coluna + direcao.dx) % COLUNAS + COLUNAS) % COLUNAS;
            const linha = atual.linha + direcao.dy;

            if (!podeEntrar(coluna, linha) || distancias[linha][coluna] !== Infinity) {
                continue;
            }

            distancias[linha][coluna] = distancias[atual.linha][atual.coluna] + 1;
            fila.push({ coluna, linha });
        }
    }

    return distancias;
}

const DISTANCIAS_ATE_A_PORTA = calcularDistanciasAtePorta();

function casaDoDinoman() {
    return {
        coluna: ((casaDe(dinoman.x) % COLUNAS) + COLUNAS) % COLUNAS,
        linha: casaDe(dinoman.y)
    };
}

function aFrenteDoDinoman(casas) {
    const dino = casaDoDinoman();
    return {
        coluna: dino.coluna + dinoman.direcao.dx * casas,
        linha: dino.linha + dinoman.direcao.dy * casas
    };
}

function decidirRaptor(r) {
    if (r.assustado) {
        const saidas = ORDEM_DAS_DIRECOES.filter(direcao =>
            !saoOpostas(direcao, r.direcao) && proximaCasaLivre(r, direcao)
        );

        if (saidas.length > 0) {
            r.direcao = saidas[Math.floor(Math.random() * saidas.length)];
            return;
        }
    }

    const alvo = modoAtual() === "dispersar" ? r.canto : r.alvo(r);
    const coluna = casaDe(r.x);
    const linha = casaDe(r.y);

    let melhor = null;
    let menorDistancia = Infinity;

    for (const direcao of ORDEM_DAS_DIRECOES) {
        if (saoOpostas(direcao, r.direcao) || !proximaCasaLivre(r, direcao)) {
            continue;
        }

        const dx = coluna + direcao.dx - alvo.coluna;
        const dy = linha + direcao.dy - alvo.linha;
        const distancia = dx * dx + dy * dy;

        if (distancia < menorDistancia) {
            menorDistancia = distancia;
            melhor = direcao;
        }
    }

    r.direcao = melhor || { dx: -r.direcao.dx, dy: -r.direcao.dy };
}


// ============================================================
// 10. RENDERIZAÇÃO (SPRITES E LABIRINTO VERDE-ESCURO)
// ============================================================
function desenhar() {
    pincel.save();
    pincel.scale(ESCALA_TELA, ESCALA_TELA);
    pincel.imageSmoothingEnabled = false;

    const piscando = estado === "fase completa" && Math.floor(tempoNoEstado * 6) % 2 === 0;
    const fundo = piscando ? obterFundoLabirinto(true) : obterFundoLabirinto(false);
    pincel.drawImage(fundo, 0, 0, LARGURA_DO_MAPA, LINHAS * TAMANHO_DA_CASA);

    // Desenha apenas itens dinâmicos do mapa (bolinhas, bifes e porta do ninho)
    for (let linha = 0; linha < LINHAS; linha++) {
        for (let coluna = 0; coluna < COLUNAS; coluna++) {
            const tipo = mapa[linha][coluna];
            if (tipo === "." || tipo === "o" || tipo === "-") {
                desenharCasaDinamica(coluna, linha, tipo);
            }
        }
    }

    if (estado === "morrendo") {
        desenharDinomanMorrendo();
        pincel.restore();
        return;
    }

    desenharOsso();
    desenharDinoman();

    if (estado === "fase completa") {
        pincel.restore();
        return;
    }

    velociraptores.forEach(desenharRaptor);

    if (mostrarAlvos) {
        velociraptores
            .filter(r => r.estado === "andando" && !r.assustado)
            .forEach(r => desenharAlvo(r, modoAtual() === "dispersar" ? r.canto : r.alvo(r)));
    }

    desenharTextos();
    pincel.restore();
}

const ALGARISMOS = {
    "0": ["###", "#.#", "#.#", "#.#", "###"],
    "1": [".#.", "##.", ".#.", ".#.", "###"],
    "2": ["###", "..#", "###", "#..", "###"],
    "3": ["###", "..#", ".##", "..#", "###"],
    "4": ["#.#", "#.#", "###", "..#", "..#"],
    "5": ["###", "#..", "###", "..#", "###"],
    "6": ["###", "#..", "###", "#.#", "###"],
    "7": ["###", "..#", "..#", ".#.", ".#."],
    "8": ["###", "#.#", "###", "#.#", "###"],
    "9": ["###", "#.#", "###", "..#", "###"]
};

function desenharTextos() {
    textosFlutuantes.forEach(texto =>
        desenharNumero(texto.texto, texto.x, texto.y, texto.cor || "#38bdf8")
    );
}

function desenharNumero(texto, centroX, centroY, cor) {
    const largura = texto.length * 4 - 1;
    const esquerda = Math.round(centroX - largura / 2);
    const topo = Math.round(centroY - 2.5);

    pincel.fillStyle = cor;

    [...texto].forEach((algarismo, i) => {
        const matriz = ALGARISMOS[algarismo];
        if (!matriz) return;

        matriz.forEach((linha, dy) => {
            for (let dx = 0; dx < 3; dx++) {
                if (linha[dx] === "#") {
                    pincel.fillRect(esquerda + i * 4 + dx, topo + dy, 1, 1);
                }
            }
        });
    });
}

function desenharSpritePlanilha(chave, x, y, quadro, direcao, tamanho) {
    const img = SPRITES[chave];
    const col = quadro % 5;
    const lin = Math.floor(quadro / 5);
    const tileW = img.naturalWidth / 5;
    const tileH = img.naturalHeight / 2;
    const angulo = Math.atan2(direcao.dy, direcao.dx) + Math.PI / 2;

    pincel.save();
    pincel.translate(x, y);
    pincel.rotate(angulo);
    pincel.drawImage(
        img,
        col * tileW,
        lin * tileH,
        tileW,
        tileH,
        -tamanho / 2,
        -tamanho / 2,
        tamanho,
        tamanho
    );
    pincel.restore();
}

function desenharHaloEntidade(x, y, raio, corCentro, larguraBorda = 0) {
    pincel.save();
    // Sombra sutil de contato no chão para separar o sprite do corredor
    pincel.fillStyle = "rgba(0, 0, 0, 0.45)";
    pincel.beginPath();
    pincel.ellipse(x, y + 1.4, raio * 0.72, raio * 0.52, 0, 0, Math.PI * 2);
    pincel.fill();

    // Halo luminoso suave sob a entidade
    const grad = pincel.createRadialGradient(x, y, 0.5, x, y, raio);
    grad.addColorStop(0, corCentro);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    pincel.fillStyle = grad;
    pincel.beginPath();
    pincel.arc(x, y, raio, 0, Math.PI * 2);
    pincel.fill();

    if (larguraBorda > 0) {
        pincel.strokeStyle = corCentro;
        pincel.lineWidth = larguraBorda;
        pincel.beginPath();
        pincel.arc(x, y, raio * 0.85, 0, Math.PI * 2);
        pincel.stroke();
    }
    pincel.restore();
}

function desenharDinoman() {
    // Destaque visual permanente sob o T-Rex (intensificado durante o Turbo Osso)
    if (tempoBoostOsso > 0) {
        const pulso = 8.4 + Math.sin(tempoTotal * 14) * 1.1;
        desenharHaloEntidade(dinoman.x, dinoman.y, pulso, "rgba(251, 191, 36, 0.55)", 0.7);
    } else {
        desenharHaloEntidade(dinoman.x, dinoman.y, 8.0, "rgba(190, 242, 100, 0.36)", 0.45);
    }

    if (spritePronto("dinoman")) {
        const quadro = Math.floor(dinoman.distanciaAndada * 0.35) % 10;
        desenharSpritePlanilha("dinoman", dinoman.x, dinoman.y, quadro, dinoman.direcao, 15.5);
        return;
    }

    // Fallback geométrico caso a imagem ainda não esteja pronta
    const abertura = Math.abs(Math.sin(dinoman.distanciaAndada * 0.35)) * 0.28 * Math.PI + 0.02;
    const angulo = Math.atan2(dinoman.direcao.dy, dinoman.direcao.dx);

    pincel.fillStyle = COR_DINOMAN_FALLBACK;
    pincel.beginPath();
    pincel.moveTo(dinoman.x, dinoman.y);
    pincel.arc(dinoman.x, dinoman.y, 6.5, angulo + abertura, angulo - abertura + Math.PI * 2);
    pincel.closePath();
    pincel.fill();
}

function desenharDinomanMorrendo() {
    const progresso = Math.min(tempoNoEstado / 1.2, 1);
    if (progresso >= 1) {
        return;
    }

    if (spritePronto("dinoman")) {
        pincel.save();
        pincel.globalAlpha = 1 - progresso;
        pincel.translate(dinoman.x, dinoman.y);
        pincel.rotate(progresso * Math.PI * 4);
        const escala = 1 - progresso * 0.8;
        pincel.scale(escala, escala);
        const img = SPRITES.dinoman;
        const tileW = img.naturalWidth / 5;
        const tileH = img.naturalHeight / 2;
        pincel.drawImage(img, 0, 0, tileW, tileH, -7, -7, 14, 14);
        pincel.restore();
        return;
    }

    const abertura = 0.05 + progresso * Math.PI;
    pincel.fillStyle = COR_DINOMAN_FALLBACK;
    pincel.beginPath();
    pincel.moveTo(dinoman.x, dinoman.y);
    pincel.arc(dinoman.x, dinoman.y, 6.5, -Math.PI / 2 + abertura, -Math.PI / 2 - abertura + Math.PI * 2);
    pincel.closePath();
    pincel.fill();
}

function desenharRaptor(r) {
    const soOsOlhos = r.estado === "olhos" || r.estado === "entrando";

    if (soOsOlhos) {
        desenharOlhosRetorno(r);
        return;
    }

    const piscando = r.assustado
        && tempoDeSusto < Math.min(AVISO_DO_FIM_DO_SUSTO, nivelAtual().susto / 2)
        && Math.floor(tempoDeSusto * 5) % 2 === 0;

    const chave = r.assustado
        ? (piscando ? "piscando" : "assustado")
        : r.spriteKey;

    const corHalo = r.assustado
        ? (piscando ? "rgba(248, 250, 252, 0.35)" : "rgba(59, 130, 246, 0.38)")
        : `${r.cor}48`;
    desenharHaloEntidade(r.x, r.y, 7.0, corHalo, 0);

    if (spritePronto(chave)) {
        const quadro = Math.floor(r.distanciaAndada * 0.35) % 10;
        desenharSpritePlanilha(chave, r.x, r.y, quadro, r.direcao, 13.5);
        return;
    }

    // Fallback geométrico colorido
    pincel.fillStyle = r.assustado ? (piscando ? "#ffffff" : "#2563eb") : r.cor;
    pincel.beginPath();
    pincel.arc(r.x, r.y, 6, 0, Math.PI * 2);
    pincel.fill();
}

function desenharOlhosRetorno(r) {
    const cx = r.x;
    const cy = r.y;
    const ox = r.direcao.dx * 1.2;
    const oy = r.direcao.dy * 1.2;

    // Silhueta translúcida sutil + olhos brilhantes voltando para o ninho
    if (spritePronto(r.spriteKey)) {
        pincel.save();
        pincel.globalAlpha = 0.25;
        const quadro = Math.floor(tempoTotal * 12) % 10;
        desenharSpritePlanilha(r.spriteKey, r.x, r.y, quadro, r.direcao, 13);
        pincel.restore();
    }

    for (const deslocX of [-2.4, 2.4]) {
        pincel.fillStyle = "#ffffff";
        pincel.fillRect(cx + deslocX - 1.2, cy - 1.5, 2.4, 3);
        pincel.fillStyle = "#38bdf8";
        pincel.fillRect(cx + deslocX - 0.6 + ox * 0.6, cy - 0.6 + oy * 0.6, 1.3, 1.3);
    }
}

function desenharOsso() {
    if (osso === null) {
        return;
    }

    if (osso.tempoRestante < 2 && Math.floor(osso.tempoRestante * 6) % 2 === 0) {
        return;
    }

    if (spritePronto("osso")) {
        const bob = Math.sin(tempoTotal * 6) * 0.8;
        pincel.drawImage(
            SPRITES.osso,
            LUGAR_DO_OSSO.x - 6,
            LUGAR_DO_OSSO.y - 6 + bob,
            12,
            12
        );
        return;
    }

    pincel.fillStyle = "#fef3c7";
    pincel.fillRect(LUGAR_DO_OSSO.x - 4, LUGAR_DO_OSSO.y - 2, 8, 4);
}

function desenharAlvo(r, alvo) {
    const x = alvo.coluna * TAMANHO_DA_CASA;
    const y = alvo.linha * TAMANHO_DA_CASA;

    pincel.strokeStyle = r.cor;
    pincel.lineWidth = 0.8;
    pincel.strokeRect(x + 0.5, y + 0.5, TAMANHO_DA_CASA - 1, TAMANHO_DA_CASA - 1);

    pincel.beginPath();
    pincel.moveTo(r.x, r.y);
    pincel.lineTo(x + TAMANHO_DA_CASA / 2, y + TAMANHO_DA_CASA / 2);
    pincel.stroke();
}

function desenharCasaDinamica(coluna, linha, tipo) {
    const x = coluna * TAMANHO_DA_CASA;
    const y = linha * TAMANHO_DA_CASA;

    switch (tipo) {
        case ".":
            // Contorno escuro sutil para destacar a semente no chão da floresta
            pincel.fillStyle = "#0b1408";
            pincel.fillRect(x + 2.75, y + 2.75, 2.5, 2.5);
            pincel.fillStyle = COR_PASTILHA;
            pincel.fillRect(x + 3.1, y + 3.1, 1.8, 1.8);
            break;

        case "o": {
            // Bife (substituto do Power Pellet) com leve pulsação
            const escala = 0.92 + Math.sin(tempoTotal * 6) * 0.1;
            const tamanho = 9.5 * escala;

            if (spritePronto("bife")) {
                pincel.drawImage(
                    SPRITES.bife,
                    x + TAMANHO_DA_CASA / 2 - tamanho / 2,
                    y + TAMANHO_DA_CASA / 2 - tamanho / 2,
                    tamanho,
                    tamanho
                );
            } else {
                pincel.fillStyle = "#ef4444";
                pincel.fillRect(x + 1.5, y + 1.5, 5, 5);
            }
            break;
        }

        case "-":
            // Portão de madeira/pedra do ninho com detalhes âmbar
            pincel.fillStyle = "#451a03";
            pincel.fillRect(x, y + 2.5, TAMANHO_DA_CASA, 3);
            pincel.fillStyle = COR_PORTA;
            pincel.fillRect(x, y + 3, TAMANHO_DA_CASA, 2);
            pincel.fillStyle = "#fbbf24";
            pincel.fillRect(x + 1, y + 3.25, 1.2, 1.5);
            pincel.fillRect(x + TAMANHO_DA_CASA - 2.2, y + 3.25, 1.2, 1.5);
            break;
    }
}

/*
  Cache do cenário pré-histórico (chão da floresta, muros de pedra/terra,
  bordas verde escuro e vegetação pixel art) pré-renderizado uma única vez.
*/
let cacheFundoNormal = null;
let cacheFundoPiscando = null;

function obterFundoLabirinto(piscando) {
    if (piscando) {
        if (cacheFundoPiscando === null) {
            cacheFundoPiscando = criarFundoLabirinto(true);
        }
        return cacheFundoPiscando;
    }

    if (cacheFundoNormal === null) {
        cacheFundoNormal = criarFundoLabirinto(false);
    }
    return cacheFundoNormal;
}

function hashCasa(coluna, linha, sal = 0) {
    let n = (coluna * 374761393 + linha * 668265263 + sal * 2147483647) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function criarFundoLabirinto(piscando) {
    const telaFundo = document.createElement("canvas");
    telaFundo.width = LARGURA_DO_MAPA * ESCALA_TELA;
    telaFundo.height = LINHAS * TAMANHO_DA_CASA * ESCALA_TELA;
    const g = telaFundo.getContext("2d");

    g.scale(ESCALA_TELA, ESCALA_TELA);
    g.imageSmoothingEnabled = false;

    // 1. Chão base da floresta (musgo escuro com textura orgânica)
    for (let linha = 0; linha < LINHAS; linha++) {
        for (let coluna = 0; coluna < COLUNAS; coluna++) {
            const celula = MAPA_EM_TEXTO[linha][coluna];
            if (celula !== "#") {
                desenharChaoFloresta(g, coluna, linha, celula);
            }
        }
    }

    // 2. Paredes com bordas internas verde escuro + faces de pedra/terra
    for (let linha = 0; linha < LINHAS; linha++) {
        for (let coluna = 0; coluna < COLUNAS; coluna++) {
            if (MAPA_EM_TEXTO[linha][coluna] === "#") {
                desenharParedeFloresta(g, coluna, linha, piscando);
            }
        }
    }

    // 3. Vegetação e detalhes nos blocos de floresta (arbustos, tocos, samambaias)
    for (let linha = 0; linha < LINHAS; linha++) {
        for (let coluna = 0; coluna < COLUNAS; coluna++) {
            if (MAPA_EM_TEXTO[linha][coluna] === "#") {
                desenharVegetacaoBloco(g, coluna, linha, piscando);
            }
        }
    }

    return telaFundo;
}

function desenharChaoFloresta(g, coluna, linha, celula) {
    const x = coluna * TAMANHO_DA_CASA;
    const y = linha * TAMANHO_DA_CASA;
    const r = hashCasa(coluna, linha, 1);
    const r2 = hashCasa(coluna, linha, 2);

    if (celula === "G") {
        // Interior do ninho dos raptores: pedra escura profunda
        g.fillStyle = "#12151c";
        g.fillRect(x, y, TAMANHO_DA_CASA, TAMANHO_DA_CASA);
        g.fillStyle = "#1b202b";
        if (r > 0.4) g.fillRect(x + 1, y + 2, 2, 1);
        if (r2 > 0.5) g.fillRect(x + 5, y + 5, 2, 1.5);
        return;
    }

    // Corredor em pedra/ardósia escura para máximo contraste do T-Rex verde e dos raptores
    g.fillStyle = (coluna + linha) % 2 === 0 ? "#0e1319" : "#0b1015";
    g.fillRect(x, y, TAMANHO_DA_CASA, TAMANHO_DA_CASA);

    // Lajes discretas de pedra antiga no piso
    if (r < 0.25) {
        g.fillStyle = "#141b24";
        g.fillRect(x + 1, y + 1, 3, 2.5);
        g.fillRect(x + 4.5, y + 4.5, 2.5, 2.5);
    }

    // Detalhes sutis e frios nas bordas do corredor (sem competir com o T-Rex ou raptores)
    if (r2 < 0.14) {
        g.fillStyle = "#222c38";
        g.fillRect(x + 0.5, y + 5.75, 2, 1.25);
        g.fillStyle = "#2d3a49";
        g.fillRect(x + 0.75, y + 5.75, 1.25, 0.5);
    } else if (r2 > 0.90) {
        g.fillStyle = "#1f3a24";
        g.fillRect(x + 6, y + 1, 1, 1.25);
    }
}

function desenharParedeFloresta(g, coluna, linha, piscando) {
    const x = coluna * TAMANHO_DA_CASA;
    const y = linha * TAMANHO_DA_CASA;
    const ultimo = TAMANHO_DA_CASA - 1;
    const I = 2;
    const F = TAMANHO_DA_CASA - 3;

    const livreEmCima = !ehParede(coluna, linha - 1);
    const livreEmbaixo = !ehParede(coluna, linha + 1);
    const livreAEsquerda = !ehParede(coluna - 1, linha);
    const livreADireita = !ehParede(coluna + 1, linha);

    const esquerda = x + (livreAEsquerda ? I : 0);
    const topo = y + (livreEmCima ? I : 0);
    const largura = TAMANHO_DA_CASA - (livreAEsquerda ? I : 0) - (livreADireita ? I : 0);
    const altura = TAMANHO_DA_CASA - (livreEmCima ? I : 0) - (livreEmbaixo ? I : 0);

    // Massa interna da parede (dossel escuro da floresta)
    g.fillStyle = piscando ? "#1e4d2b" : COR_PAREDE_PREENCHIMENTO;
    g.fillRect(esquerda, topo, largura, altura);

    // Face sul em pedra escura (não marrom, para contrastar com os Velociraptores)
    if (livreEmbaixo && !piscando) {
        g.fillStyle = "#242e3b";
        g.fillRect(esquerda, y + F - 1.5, largura, 1.5);
        g.fillStyle = "#151b24";
        g.fillRect(esquerda + 1, y + F - 0.75, Math.max(0, largura - 2), 0.5);
        g.fillRect(x + 3.5, y + F - 1.5, 0.5, 1.5);
        g.fillRect(x + 6.5, y + F - 1.5, 0.5, 1.5);
    }

    // Faixa de musgo escuro no topo da parede
    if (livreEmCima && !piscando) {
        g.fillStyle = "#1c4a25";
        g.fillRect(esquerda, y + I, largura, 1.5);
        g.fillStyle = "#2f7337";
        g.fillRect(esquerda + (livreAEsquerda ? 1 : 0), y + I + 0.5, Math.max(0, largura - (livreAEsquerda ? 1 : 0) - (livreADireita ? 1 : 0)), 0.75);
    }

    // Bordas internas verde escuro (requisito visual do GDD)
    g.fillStyle = piscando ? COR_PAREDE_PISCANDO : COR_PAREDE_BORDA;

    if (livreEmCima) {
        linhaEm(g, "h", y + I, livreAEsquerda ? x + I : x, livreADireita ? x + F : x + ultimo);
    }
    if (livreEmbaixo) {
        linhaEm(g, "h", y + F, livreAEsquerda ? x + I : x, livreADireita ? x + F : x + ultimo);
    }
    if (livreAEsquerda) {
        linhaEm(g, "v", x + I, livreEmCima ? y + I : y, livreEmbaixo ? y + F : y + ultimo);
    }
    if (livreADireita) {
        linhaEm(g, "v", x + F, livreEmCima ? y + I : y, livreEmbaixo ? y + F : y + ultimo);
    }

    // Quinas internas
    if (!livreEmCima && !livreAEsquerda && !ehParede(coluna - 1, linha - 1)) {
        linhaEm(g, "v", x + I, y, y + I);
        linhaEm(g, "h", y + I, x, x + I);
    }
    if (!livreEmCima && !livreADireita && !ehParede(coluna + 1, linha - 1)) {
        linhaEm(g, "v", x + F, y, y + I);
        linhaEm(g, "h", y + I, x + F, x + ultimo);
    }
    if (!livreEmbaixo && !livreAEsquerda && !ehParede(coluna - 1, linha + 1)) {
        linhaEm(g, "v", x + I, y + F, y + ultimo);
        linhaEm(g, "h", y + F, x, x + I);
    }
    if (!livreEmbaixo && !livreADireita && !ehParede(coluna + 1, linha + 1)) {
        linhaEm(g, "v", x + F, y + F, y + ultimo);
        linhaEm(g, "h", y + F, x + F, x + ultimo);
    }

    // Realce sutil nas quinas expostas
    if (!piscando) {
        g.fillStyle = COR_PAREDE_REALCE;
        if (livreEmCima && livreAEsquerda) g.fillRect(x + I + 0.5, y + I + 0.5, 0.85, 0.85);
        if (livreEmCima && livreADireita) g.fillRect(x + F - 0.35, y + I + 0.5, 0.85, 0.85);
    }
}

function desenharVegetacaoBloco(g, coluna, linha, piscando) {
    if (piscando) return;

    const ehInterior =
        ehParede(coluna - 1, linha) &&
        ehParede(coluna + 1, linha) &&
        ehParede(coluna, linha - 1) &&
        ehParede(coluna, linha + 1);

    const x = coluna * TAMANHO_DA_CASA;
    const y = linha * TAMANHO_DA_CASA;
    const r = hashCasa(coluna, linha, 7);

    // Nas bordas externas espessas ou dentro dos blocos, desenha arbustos, troncos e folhas
    if (ehInterior) {
        if (r < 0.42) {
            desenharArbusto(g, x + 4, y + 4, r < 0.10 ? "outono" : "verde");
        } else if (r < 0.58) {
            desenharToco(g, x + 4, y + 4);
        } else if (r < 0.78) {
            desenharSamambaia(g, x + 4, y + 4);
        } else {
            // Pedra musgosa na mata
            g.fillStyle = "#3e4c3a";
            g.fillRect(x + 2, y + 3, 4, 2.5);
            g.fillStyle = "#527c32";
            g.fillRect(x + 2.5, y + 2.5, 2.5, 1);
        }
        return;
    }

    // Pequenas folhas/arbustos na superfície de paredes duplas horizontais
    const livreEmCima = !ehParede(coluna, linha - 1);
    const livreEmbaixo = !ehParede(coluna, linha + 1);
    if (!livreEmCima && !livreEmbaixo && r < 0.35) {
        desenharSamambaia(g, x + 4, y + 4);
    } else if (livreEmCima && !livreEmbaixo && r > 0.65) {
        desenharArbusto(g, x + 4, y + 5, "verde");
    }
}

function desenharArbusto(g, cx, cy, variante) {
    const escura = variante === "outono" ? "#5c2814" : "#1d4d1b";
    const media = variante === "outono" ? "#8c3f1d" : "#3a7d28";
    const clara = variante === "outono" ? "#b86428" : "#66a834";

    // Sombra da base
    g.fillStyle = "#081207";
    g.fillRect(cx - 3.25, cy - 1.5, 6.5, 4.25);

    // Copa arredondada em 3 tons de pixel art
    g.fillStyle = escura;
    g.fillRect(cx - 3, cy - 2.5, 6, 4.5);
    g.fillRect(cx - 2, cy - 3.25, 4, 6);

    g.fillStyle = media;
    g.fillRect(cx - 2.25, cy - 2.25, 4.5, 3.5);
    g.fillRect(cx - 1.5, cy - 2.75, 3, 4);

    g.fillStyle = clara;
    g.fillRect(cx - 1.5, cy - 2, 2.5, 1.75);
    g.fillRect(cx - 0.5, cy - 2.5, 1.5, 1);
}

function desenharToco(g, cx, cy) {
    // Toco de árvore cortado com musgo na base (inspirado na imagem 1)
    g.fillStyle = "#081207";
    g.fillRect(cx - 2.5, cy - 1, 5, 3.5);

    g.fillStyle = "#4a2c18";
    g.fillRect(cx - 2, cy - 1.5, 4, 3);
    g.fillStyle = "#6e472b";
    g.fillRect(cx - 1.5, cy - 2, 3, 1.75);
    g.fillStyle = "#8f613e";
    g.fillRect(cx - 0.75, cy - 1.5, 1.5, 0.75);
    g.fillStyle = "#3f7d28";
    g.fillRect(cx - 2.25, cy + 1, 1.25, 0.75);
}

function desenharSamambaia(g, cx, cy) {
    g.fillStyle = "#26591e";
    g.fillRect(cx - 2.5, cy - 0.5, 5, 1);
    g.fillRect(cx - 0.5, cy - 2.5, 1, 5);
    g.fillStyle = "#529932";
    g.fillRect(cx - 1.75, cy - 1.75, 1.25, 1.25);
    g.fillRect(cx + 0.5, cy - 1.75, 1.25, 1.25);
    g.fillRect(cx - 1.75, cy + 0.5, 1.25, 1.25);
    g.fillRect(cx + 0.5, cy + 0.5, 1.25, 1.25);
}

function linhaEm(g, direcao, fixo, de, ate) {
    if (direcao === "h") {
        g.fillRect(de, fixo, ate - de + 1, 1);
    } else {
        g.fillRect(fixo, de, 1, ate - de + 1);
    }
}


// ============================================================
// 11. RECORDE (localStorage)
// ============================================================
function lerRecorde() {
    try {
        const valor = Number(localStorage.getItem(CHAVE_DO_RECORDE));
        return Number.isFinite(valor) && valor > 0 ? Math.floor(valor) : 0;
    } catch (erro) {
        return 0;
    }
}

function salvarRecorde() {
    try {
        localStorage.setItem(CHAVE_DO_RECORDE, String(recorde));
    } catch (erro) {
        // Sem armazenamento persistente disponível.
    }
}


// ============================================================
// 12. ÁUDIO HÍBRIDO (arquivos pacman-master + Web Audio fallback)
// ============================================================
const ARQUIVOS_AUDIO = {
    opening_song: "assets/audio/opening_song",
    eating: "assets/audio/eating.short",
    eatpill: "assets/audio/eatpill",
    eatghost: "assets/audio/eatghost",
    die: "assets/audio/die",
    extra_lives: "assets/audio/extra lives",
    intermission: "assets/audio/intermission",
    siren: "assets/audio/siren"
};

let contextoDeAudio = null;
let sireneOsc = null;
let sireneArquivo = null;
const buffersAudio = {};
let extensaoPreferida = null;
let audioCarregado = false;

function detectarExtensaoAudio() {
    if (extensaoPreferida !== null) return extensaoPreferida;
    const probe = document.createElement("audio");
    extensaoPreferida = probe.canPlayType("audio/ogg; codecs=\"vorbis\"") ? ".ogg" : ".mp3";
    return extensaoPreferida;
}

function prepararAudio() {
    if (contextoDeAudio === null) {
        try {
            contextoDeAudio = new AudioContext();

            const oscilador = contextoDeAudio.createOscillator();
            const ganho = contextoDeAudio.createGain();
            oscilador.type = "triangle";
            ganho.gain.value = 0;
            oscilador.connect(ganho);
            ganho.connect(contextoDeAudio.destination);
            oscilador.start();
            sireneOsc = { oscilador, ganho };
        } catch (erro) {
            somLigado = false;
        }
    } else if (contextoDeAudio.state === "suspended") {
        contextoDeAudio.resume().catch(() => {});
    }

    if (!audioCarregado) {
        audioCarregado = true;
        carregarBuffersAudio();
    }
}

async function carregarBuffersAudio() {
    if (contextoDeAudio === null || window.location.protocol === "file:") {
        return;
    }

    const ext = detectarExtensaoAudio();
    await Promise.all(
        Object.entries(ARQUIVOS_AUDIO).map(async ([chave, base]) => {
            try {
                const resposta = await fetch(base + ext);
                if (!resposta.ok) return;
                const dados = await resposta.arrayBuffer();
                buffersAudio[chave] = await contextoDeAudio.decodeAudioData(dados);
            } catch (erro) {
                // Fallback automático para HTMLAudioElement / oscilador Web Audio
            }
        })
    );
}

function tocarBuffer(chave, volume = 0.25) {
    if (!somLigado || contextoDeAudio === null || !buffersAudio[chave]) {
        return false;
    }

    const fonte = contextoDeAudio.createBufferSource();
    const ganho = contextoDeAudio.createGain();
    fonte.buffer = buffersAudio[chave];
    ganho.gain.value = volume;
    fonte.connect(ganho);
    ganho.connect(contextoDeAudio.destination);
    fonte.start();
    return true;
}

function tocarAudioHtml(chave, volume = 0.25) {
    const base = ARQUIVOS_AUDIO[chave];
    if (!somLigado || !base) return false;

    try {
        const audio = new Audio(base + detectarExtensaoAudio());
        audio.volume = volume;
        const p = audio.play();
        if (p && typeof p.catch === "function") {
            p.catch(() => {});
        }
        return true;
    } catch (erro) {
        return false;
    }
}

function tocarEfeito(chave, fallbackSynth, fallbackArpejo) {
    if (!somLigado) return;

    if (tocarBuffer(chave)) return;
    if (window.location.protocol === "file:" && tocarAudioHtml(chave)) return;

    if (fallbackSynth) {
        tocarSom(fallbackSynth);
    } else if (fallbackArpejo) {
        tocarArpejo(fallbackArpejo);
    }
}

function tocarSom({ frequencia, frequenciaFinal = frequencia, duracao, volume = 0.04, tipo = "square", atraso = 0 }) {
    if (!somLigado || contextoDeAudio === null) {
        return;
    }

    const inicio = contextoDeAudio.currentTime + atraso;
    const oscilador = contextoDeAudio.createOscillator();
    const ganho = contextoDeAudio.createGain();

    oscilador.type = tipo;
    oscilador.frequency.setValueAtTime(frequencia, inicio);
    oscilador.frequency.exponentialRampToValueAtTime(frequenciaFinal, inicio + duracao);
    ganho.gain.setValueAtTime(volume, inicio);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

    oscilador.connect(ganho);
    ganho.connect(contextoDeAudio.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + duracao);
}

function tocarArpejo(notas, intervalo = 0.07) {
    notas.forEach((nota, i) => {
        tocarSom({ frequencia: nota, duracao: intervalo * 1.2, atraso: i * intervalo });
    });
}

let wakaAlto = false;
let ultimoWaka = 0;

function tocarWaka() {
    const agora = performance.now();
    if (buffersAudio.eating && agora - ultimoWaka > 110) {
        ultimoWaka = agora;
        tocarBuffer("eating", 0.16);
        return;
    }

    wakaAlto = !wakaAlto;
    tocarSom({
        frequencia: wakaAlto ? 520 : 340,
        frequenciaFinal: wakaAlto ? 340 : 520,
        duracao: 0.07,
        volume: 0.03,
        tipo: "triangle"
    });
}

function atualizarSirene() {
    if (contextoDeAudio === null) {
        return;
    }

    const tocando = somLigado && estado === "jogando";

    // Usa o loop do arquivo siren quando carregado via buffer e fora do modo assustado
    if (buffersAudio.siren && tempoDeSusto <= 0) {
        if (tocando && sireneArquivo === null) {
            const fonte = contextoDeAudio.createBufferSource();
            const ganho = contextoDeAudio.createGain();
            fonte.buffer = buffersAudio.siren;
            fonte.loop = true;
            ganho.gain.value = 0.07;
            fonte.connect(ganho);
            ganho.connect(contextoDeAudio.destination);
            fonte.start();
            sireneArquivo = { fonte, ganho };
        } else if (!tocando && sireneArquivo !== null) {
            try {
                sireneArquivo.fonte.stop();
            } catch (erro) {}
            sireneArquivo = null;
        }
        if (sireneOsc) {
            sireneOsc.ganho.gain.setTargetAtTime(0, contextoDeAudio.currentTime, 0.03);
        }
        return;
    }

    if (sireneArquivo !== null) {
        try {
            sireneArquivo.fonte.stop();
        } catch (erro) {}
        sireneArquivo = null;
    }

    if (sireneOsc === null) {
        return;
    }

    const agora = contextoDeAudio.currentTime;
    let frequencia = 310 + fase * 15 + Math.sin(tempoTotal * 5) * 65;
    if (tempoDeSusto > 0) {
        frequencia = 155 + Math.sin(tempoTotal * 14) * 30;
    }

    sireneOsc.oscilador.frequency.setTargetAtTime(frequencia, agora, 0.02);
    sireneOsc.ganho.gain.setTargetAtTime(tocando ? 0.011 : 0, agora, 0.05);
}


// ============================================================
// 13. INICIALIZAÇÃO
// ============================================================
atualizarPlacar();
mostrarMensagem(
    "DINOMAN",
    "Colete todas as bolinhas. Pegue ossos para correr mais rápido e bifes para devorar os velociraptores!",
    true
);
requestAnimationFrame(quadroAQuadro);
