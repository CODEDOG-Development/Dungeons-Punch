// O bloco { } isola as variáveis: nada daqui vaza para o escopo global.
{
  // ===================== 1. DADOS DO JOGO =====================
  // Para trocar nome, tempo de recarga, nível ou ícone, mude só aqui.
  const NIVEL_INICIAL = 5;
  const PASSO_NIVEL = 5;     // cada subida de nível soma 5: 5 → 10 → 15
  const NIVEL_MAXIMO = 15;
  const VIDA_MAXIMA = 100;

  const HABILIDADES = [
    { nome: 'Golpe Sísmico', recarga: 3,  nivel: 5, icone: 'M12 2l2.4 6.2L21 9l-5 4.3L17.6 20 12 16.6 6.4 20 8 13.3 3 9l6.6-.8z' },
    { nome: 'Investida',     recarga: 5,  nivel: 10, icone: 'M4 5l7 7-7 7V5zm8 0l7 7-7 7V5z' },
    { nome: 'Escudo Arcano', recarga: 8,  nivel: 15, icone: 'M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z' },
    { nome: 'Tempestade',    recarga: 12, nivel: 15, icone: 'M13 2L4 14h6l-1 8 9-12h-6l1-8z' }
  ];

  const ICONE_CADEADO = 'M7 10V7a5 5 0 0110 0v3h1a1 1 0 011 1v10a1 1 0 01-1 1H6a1 1 0 01-1-1V11a1 1 0 011-1h1zm2 0h6V7a3 3 0 00-6 0v3z';

  // Estado = tudo que muda durante a partida
  const estado = {
    nivel: NIVEL_INICIAL,
    vida: VIDA_MAXIMA,
    fimRecarga: [0, 0, 0, 0]   // momento (ms) em que cada habilidade volta a ficar pronta
  };

  // ===================== 2. ELEMENTOS DA PÁGINA =====================
  const palco       = document.getElementById('palco');
  const lista       = document.getElementById('habilidades');
  const vida        = document.getElementById('vida');
  const vidaLiquido = document.getElementById('vidaLiquido');
  const vidaTexto   = document.getElementById('vidaTexto');
  const nivel       = document.getElementById('nivel');
  const nivelNum    = document.getElementById('nivelNum');
  const aviso       = document.getElementById('aviso');
  const vinheta     = document.getElementById('vinheta');
  const derrota     = document.getElementById('derrota');
  const foco        = document.getElementById('foco');
  const painel      = document.getElementById('painel');
  const painelCorpo = document.getElementById('painelCorpo');
  const alternar    = document.getElementById('alternarPainel');

  // ===================== 3. DESENHAR NA TELA =====================
  function montarHabilidades() {
    lista.innerHTML = HABILIDADES.map((hab, i) => `
      <li>
        <button class="hab" type="button" data-indice="${i}" aria-label="${hab.nome} (tecla ${i + 1})">
          <svg class="hab__icone" viewBox="0 0 24 24" aria-hidden="true"><path d="${hab.icone}"/></svg>
          <span class="hab__recarga"></span>
          <span class="hab__tempo"></span>
          <span class="hab__cadeado">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONE_CADEADO}"/></svg>
            NV ${hab.nivel}
          </span>
          <span class="hab__tecla">${i + 1}</span>
        </button>
      </li>`).join('');
  }

  // Pega o botão de uma habilidade pelo índice (0 a 3)
  function botao(i) {
    return lista.querySelector(`[data-indice="${i}"]`);
  }

  function estaLiberada(i) {
    return estado.nivel >= HABILIDADES[i].nivel;
  }

  function atualizarBloqueios() {
    HABILIDADES.forEach((hab, i) => {
      botao(i).classList.toggle('is-bloqueada', !estaLiberada(i));
    });
  }

  function atualizarVida() {
    const porcentagem = (estado.vida / VIDA_MAXIMA) * 100;
    vidaLiquido.style.height = `${porcentagem}%`;
    vidaTexto.textContent = estado.vida;
    vida.setAttribute('aria-valuenow', estado.vida);
    vida.classList.toggle('is-critica', estado.vida > 0 && porcentagem <= 30);
  }

  function atualizarNivel() {
    nivelNum.textContent = estado.nivel;
  }

  // Reinicia uma animação CSS: tira a classe, força o navegador a recalcular, coloca de novo.
  // Quando a animação termina, a classe sai, para não "travar" por cima de outra animação.
  function reanimar(elemento, classe) {
    elemento.classList.remove(classe);
    void elemento.offsetWidth;
    elemento.classList.add(classe);
    elemento.addEventListener('animationend', () => elemento.classList.remove(classe), { once: true });
  }

  function mostrarAviso(texto, erro = false) {
    aviso.textContent = texto;
    aviso.classList.toggle('is-erro', erro);
    reanimar(aviso, 'is-visivel');
  }

  // ===================== 4. AÇÕES =====================
  function usarHabilidade(i) {
    if (estado.vida <= 0) return;
    const hab = HABILIDADES[i];
    const btn = botao(i);

    if (!estaLiberada(i)) {
      reanimar(btn, 'is-negada');
      mostrarAviso(`Libera no nível ${hab.nivel}`, true);
      return;
    }
    if (performance.now() < estado.fimRecarga[i]) {
      reanimar(btn, 'is-negada');
      return;
    }

    reanimar(btn, 'is-ativa');          // o brilho
    mostrarNomeFlutuante(btn, hab.nome);
    iniciarRecarga(i);
  }

  function mostrarNomeFlutuante(btn, texto) {
    const span = document.createElement('span');
    span.className = 'flutuante';
    span.textContent = texto;
    btn.parentElement.appendChild(span);
    span.addEventListener('animationend', () => span.remove(), { once: true });
  }

  function iniciarRecarga(i) {
    const duracao = HABILIDADES[i].recarga * 1000;
    estado.fimRecarga[i] = performance.now() + duracao;

    const btn = botao(i);
    const tempo = btn.querySelector('.hab__tempo');
    btn.classList.add('is-recarga');

    // Roda a cada quadro (~60 vezes por segundo) até a recarga acabar
    function quadro(agora) {
      const restante = estado.fimRecarga[i] - agora;
      if (restante <= 0) {
        btn.style.setProperty('--cd', 0);
        btn.classList.remove('is-recarga');
        tempo.textContent = '';
        return;
      }
      btn.style.setProperty('--cd', restante / duracao);   // 1 → 0
      tempo.textContent = Math.ceil(restante / 1000);
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  }

  function subirNivel() {
    if (estado.vida <= 0) return;
    if (estado.nivel >= NIVEL_MAXIMO) {
      mostrarAviso('Nível máximo!');
      return;
    }
    estado.nivel = Math.min(NIVEL_MAXIMO, estado.nivel + PASSO_NIVEL);
    atualizarNivel();
    atualizarBloqueios();
    reanimar(nivel, 'is-subiu');

    // Quais habilidades foram liberadas exatamente neste nível? (pode ser mais de uma)
    const novas = HABILIDADES
      .map((hab, i) => i)
      .filter(i => HABILIDADES[i].nivel === estado.nivel);

    novas.forEach(i => reanimar(botao(i), 'is-nova'));

    if (novas.length === 1) {
      mostrarAviso(`Nível ${estado.nivel} · Nova habilidade: ${HABILIDADES[novas[0]].nome}`);
    } else if (novas.length > 1) {
      const nomes = novas.map(i => HABILIDADES[i].nome).join(' e ');
      mostrarAviso(`Nível ${estado.nivel} · Novas habilidades: ${nomes}`);
    } else {
      mostrarAviso(`Nível ${estado.nivel}`);
    }
  }

  function receberDano(quantidade) {
    if (estado.vida <= 0) return;
    estado.vida = Math.max(0, estado.vida - quantidade);
    atualizarVida();
    reanimar(vida, 'is-tremendo');
    reanimar(vinheta, 'is-dano');
    if (estado.vida === 0) derrota.hidden = false;
  }

  function curar(quantidade) {
    if (estado.vida <= 0) return;
    estado.vida = Math.min(VIDA_MAXIMA, estado.vida + quantidade);
    atualizarVida();
  }

  // Mostra ou esconde o painel de teste
  function alternarPainel() {
    const vaiFechar = !painelCorpo.hidden;
    painelCorpo.hidden = vaiFechar;
    painel.classList.toggle('is-fechado', vaiFechar);
    alternar.textContent = vaiFechar ? 'Controles' : 'Ocultar';
    alternar.setAttribute('aria-expanded', String(!vaiFechar));
  }

  // Entra ou sai da tela cheia (o navegador pode recusar: por isso o catch)
  function alternarTelaCheia() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen()
        .catch(() => mostrarAviso('O navegador bloqueou a tela cheia', true));
    }
  }

  function reiniciar() {
    estado.nivel = NIVEL_INICIAL;
    estado.vida = VIDA_MAXIMA;
    estado.fimRecarga = [0, 0, 0, 0];
    derrota.hidden = true;
    montarHabilidades();
    atualizarBloqueios();
    atualizarVida();
    atualizarNivel();
  }

  // ===================== 5. TECLADO =====================
  // e.code identifica a tecla física: funciona na fileira de cima e no teclado numérico
  const TECLAS_HABILIDADE = {
    Digit1: 0, Numpad1: 0,
    Digit2: 1, Numpad2: 1,
    Digit3: 2, Numpad3: 2,
    Digit4: 3, Numpad4: 3
  };

  document.addEventListener('keydown', (e) => {
    if (e.repeat) return;                     // segurar a tecla não dispara várias vezes
    if (e.code in TECLAS_HABILIDADE) {
      usarHabilidade(TECLAS_HABILIDADE[e.code]);
    } else if (e.code === 'KeyL') {
      subirNivel();
    } else if (e.code === 'KeyD') {
      receberDano(15);
    } else if (e.code === 'KeyH') {
      curar(20);
    } else if (e.code === 'KeyR') {
      reiniciar();
    } else if (e.code === 'KeyP') {
      alternarPainel();
    } else if (e.code === 'KeyF') {
      alternarTelaCheia();
    }
  });

  // ===================== 6. MOUSE E TOQUE =====================
  // Um único "ouvinte" na lista atende os 4 botões (delegação de eventos)
  lista.addEventListener('click', (e) => {
    const btn = e.target.closest('.hab');
    if (btn) usarHabilidade(Number(btn.dataset.indice));
  });

  const ACOES = {
    nivel: subirNivel,
    dano: () => receberDano(15),
    curar: () => curar(20),
    reiniciar: reiniciar,
    telaCheia: alternarTelaCheia
  };
  document.querySelector('.botoes').addEventListener('click', (e) => {
    const acao = e.target.closest('button')?.dataset.acao;
    if (acao) ACOES[acao]();
  });

  // ===================== 7. FOCO DO TECLADO =====================
  // Dentro de outra página (iframe), o teclado só chega aqui depois de um clique.
  function atualizarDicaFoco() {
    foco.hidden = document.hasFocus();
  }
  alternar.addEventListener('click', alternarPainel);
  foco.addEventListener('click', () => palco.focus());
  palco.addEventListener('pointerdown', () => palco.focus());
  window.addEventListener('focus', atualizarDicaFoco);
  window.addEventListener('blur', atualizarDicaFoco);

  // ===================== 8. INÍCIO =====================
  reiniciar();
  atualizarDicaFoco();
}
