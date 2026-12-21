(() => {
  "use strict";

  // Referências do DOM
  const app = document.getElementById("app");
  const brandName = document.getElementById("brand-name");
  const cleanBtn = document.getElementById("clean-btn");
  const btnPercent = document.getElementById("btn-percent");
  const statusText = document.getElementById("status-text");
  const progressBar = document.getElementById("progress-bar");
  const rippleLayer = document.getElementById("ripple-layer");
  const canvas = document.getElementById("fx-canvas");
  const quickButtons = Array.from(document.querySelectorAll(".chip-btn[data-acao]"));
  const ctx = canvas.getContext("2d");

  const CIRCUMFERENCE = 2 * Math.PI * 110;
  const RESET_DELAY_MS = 3000;

  // Ações que o backend.exe sabe executar (mesmos nomes usados no C# e no main.js)
  const ACOES = {
    temp: { status: "Limpando temporários..." },
    miniaturas: { status: "Limpando miniaturas..." },
    dns: { status: "Limpando cache DNS..." },
    lixeira: { status: "Esvaziando lixeira..." },
  };

  // O botão principal roda esta sequência. A lixeira fica de fora de propósito,
  // porque esvaziar é irreversível e deve ser uma escolha explícita.
  const ROTINA_COMPLETA = ["temp", "miniaturas", "dns"];

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motionQuery.matches;

  let currentState = "idle"; // "idle" | "cleaning" | "done"
  let resetTimer = null;

  let width = 0;
  let height = 0;
  let ambientParticles = [];
  let dirtParticles = [];
  let confettiParticles = [];
  let lastFrameTime = 0;

  function animarEntradaTitulo() {
    const texto = brandName.textContent.trim();
    brandName.textContent = "";

    [...texto].forEach((letra, indice) => {
      const span = document.createElement("span");
      span.className = "brand-letter";
      span.textContent = letra;
      span.style.animationDelay = `${0.16 + indice * 0.055}s`;
      brandName.appendChild(span);
    });
  }

  function definirStatus(mensagem) {
    if (reducedMotion) {
      statusText.textContent = mensagem;
      return;
    }

    statusText.classList.add("is-updating");
    window.clearTimeout(definirStatus.timer);
    definirStatus.timer = window.setTimeout(() => {
      statusText.textContent = mensagem;
      statusText.classList.remove("is-updating");
    }, 150);
  }

  function atualizarProgresso(valor) {
    const clamped = Math.max(0, Math.min(100, valor));
    progressBar.style.strokeDashoffset = (CIRCUMFERENCE * (1 - clamped / 100)).toFixed(2);
    btnPercent.textContent = `${Math.round(clamped)}%`;
  }

  function criarRipple(evento) {
    if (reducedMotion) return;

    const rect = cleanBtn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = evento.clientX ? evento.clientX - rect.left : rect.width / 2;
    const y = evento.clientY ? evento.clientY - rect.top : rect.height / 2;

    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x - size / 2}px`;
    ripple.style.top = `${y - size / 2}px`;

    rippleLayer.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  }

  function obterCentroBotao() {
    const rect = cleanBtn.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      raio: rect.width / 2,
    };
  }

  function redimensionarCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    inicializarParticulasAmbiente();
  }

  function inicializarParticulasAmbiente() {
    const quantidade = Math.min(54, Math.max(20, Math.floor((width * height) / 28000)));
    ambientParticles = Array.from({ length: quantidade }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 16,
      alpha: 0.14 + Math.random() * 0.36,
    }));
  }

  function criarParticulaSujeira() {
    const centro = obterCentroBotao();
    const angulo = Math.random() * Math.PI * 2;
    const distancia = centro.raio + 110 + Math.random() * Math.min(width, height) * 0.38;

    return {
      x: centro.x + Math.cos(angulo) * distancia,
      y: centro.y + Math.sin(angulo) * distancia,
      r: 2 + Math.random() * 3.5,
      velocidade: 190 + Math.random() * 210,
      cor: Math.random() > 0.45 ? "#A3A3A3" : "#D4D4D4",
      alpha: 0.35 + Math.random() * 0.5,
      giro: (Math.random() - 0.5) * 2.2,
    };
  }

  function dispararConfete() {
    if (reducedMotion) return;

    const centro = obterCentroBotao();
    const cores = ["#FFFFFF", "#D4D4D4", "#A3A3A3"];

    for (let i = 0; i < 68; i++) {
      const angulo = Math.random() * Math.PI * 2;
      const forca = 240 + Math.random() * 440;
      confettiParticles.push({
        x: centro.x,
        y: centro.y,
        vx: Math.cos(angulo) * forca,
        vy: Math.sin(angulo) * forca - 110,
        largura: 4 + Math.random() * 5,
        altura: 3 + Math.random() * 8,
        rotacao: Math.random() * Math.PI * 2,
        vRotacao: (Math.random() - 0.5) * 10,
        cor: cores[i % cores.length],
        vida: 0,
        duracao: 1.15 + Math.random() * 0.85,
      });
    }
  }

  function atualizarCanvas(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
    lastFrameTime = timestamp;

    ctx.clearRect(0, 0, width, height);

    if (reducedMotion) {
      window.requestAnimationFrame(atualizarCanvas);
      return;
    }

    // Partículas de fundo
    for (const p of ambientParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sujeira sendo sugada
    const centro = obterCentroBotao();
    if (currentState === "cleaning" && dirtParticles.length < 34) {
      dirtParticles.push(criarParticulaSujeira());
      if (Math.random() > 0.45) dirtParticles.push(criarParticulaSujeira());
    }

    for (let i = dirtParticles.length - 1; i >= 0; i--) {
      const d = dirtParticles[i];
      const dx = centro.x - d.x;
      const dy = centro.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      const puxada = d.velocidade + (260 / Math.max(dist, 40)) * 45;
      const nx = dx / dist;
      const ny = dy / dist;

      d.x += (nx * puxada - ny * d.giro * 48) * dt;
      d.y += (ny * puxada + nx * d.giro * 48) * dt;

      const escala = Math.min(1, dist / (centro.raio + 80));
      ctx.globalAlpha = d.alpha * escala;
      ctx.fillStyle = d.cor;
      ctx.beginPath();
      ctx.arc(d.x, d.y, Math.max(0.8, d.r * escala), 0, Math.PI * 2);
      ctx.fill();

      if (dist < centro.raio * 0.62) dirtParticles.splice(i, 1);
    }

    // Confete
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const c = confettiParticles[i];
      c.vida += dt;

      if (c.vida >= c.duracao) {
        confettiParticles.splice(i, 1);
        continue;
      }

      c.vx *= 0.975;
      c.vy += 420 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rotacao += c.vRotacao * dt;

      ctx.save();
      ctx.globalAlpha = 1 - c.vida / c.duracao;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rotacao);
      ctx.fillStyle = c.cor;
      ctx.fillRect(-c.largura / 2, -c.altura / 2, c.largura, c.altura);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    window.requestAnimationFrame(atualizarCanvas);
  }

  // Chama o C# (backend.exe) para cada ação, em sequência, pela ponte do preload.js.
  // O backend devolve o texto final; na rotina completa mostramos "Concluído".
  async function executarLimpeza(acoes) {
    const total = acoes.length;
    let ultimoResultado = "";

    for (let i = 0; i < total; i++) {
      const acao = acoes[i];
      if (!ACOES[acao]) throw new Error(`Ação desconhecida: ${acao}`);

      definirStatus(ACOES[acao].status);
      atualizarProgresso(Math.max(8, (i / total) * 100));

      const resposta = await window.api.executar(acao);
      if (!resposta || !resposta.ok) {
        throw new Error((resposta && resposta.erro) || "Falha ao executar a ação");
      }

      ultimoResultado = resposta.texto;
      atualizarProgresso(((i + 1) / total) * 100);
    }

    return ultimoResultado;
  }

  function definirBotoesRapidos(desabilitados) {
    for (const botao of quickButtons) {
      botao.disabled = desabilitados;
    }
  }

  function resetarInterface() {
    currentState = "idle";
    app.dataset.state = "idle";
    cleanBtn.disabled = false;
    cleanBtn.setAttribute("aria-busy", "false");
    definirBotoesRapidos(false);
    dirtParticles = [];
    atualizarProgresso(0);
    definirStatus("Pronto para limpar");
  }

  async function iniciarLimpeza(acoes, evento) {
    if (currentState !== "idle") return;

    window.clearTimeout(resetTimer);

    const origem = evento && evento.currentTarget ? evento.currentTarget : cleanBtn;
    if (origem === cleanBtn) criarRipple(evento);

    origem.classList.add("is-pressed");
    window.setTimeout(() => origem.classList.remove("is-pressed"), 110);

    currentState = "cleaning";
    app.dataset.state = "cleaning";
    cleanBtn.disabled = true;
    cleanBtn.setAttribute("aria-busy", "true");
    definirBotoesRapidos(true);
    atualizarProgresso(0);

    let resultado = "";
    try {
      resultado = await executarLimpeza(acoes);
    } catch (e) {
      console.error(e);
      resetarInterface();
      const mensagem = (e && e.message ? e.message : "").replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/, "").trim();
      definirStatus(mensagem || "Erro ao limpar");
      return;
    }

    currentState = "done";
    app.dataset.state = "done";
    cleanBtn.setAttribute("aria-busy", "false");
    dirtParticles = [];
    atualizarProgresso(100);
    definirStatus(acoes.length > 1 ? "Concluído" : resultado || "Concluído");
    dispararConfete();

    resetTimer = window.setTimeout(resetarInterface, RESET_DELAY_MS);
  }

  animarEntradaTitulo();
  atualizarProgresso(0);
  redimensionarCanvas();

  // Botão principal: rotina completa (temporários + miniaturas + DNS)
  cleanBtn.addEventListener("click", (evento) => iniciarLimpeza(ROTINA_COMPLETA, evento));

  // Botões menores: cada um executa uma ação individual
  for (const botao of quickButtons) {
    botao.addEventListener("click", (evento) => {
      const acao = botao.dataset.acao;
      if (acao) iniciarLimpeza([acao], evento);
    });
  }

  window.addEventListener("resize", redimensionarCanvas);
  motionQuery.addEventListener("change", (e) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      dirtParticles = [];
      confettiParticles = [];
      ctx.clearRect(0, 0, width, height);
    }
  });

  window.requestAnimationFrame(atualizarCanvas);
})();
