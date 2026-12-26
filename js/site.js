/* ==================================================================
   OWS | Osmário Web Solutions

   Este arquivo faz só três coisas:
   1. Vídeos: toca o site de cada trabalho quando ele aparece na tela.
   2. Barra do celular: mostra o botão de baixo quando não há outro à vista.
   3. Montador: escreve a mensagem do WhatsApp conforme a pessoa toca nas opções.

   Se este arquivo falhar, a página continua inteira: ficam as imagens
   paradas, a barra não aparece e o montador mostra a mensagem pronta.
   ================================================================== */
'use strict';


/* ---------- 1. Vídeos ---------- */

function videos() {
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const menosDados = matchMedia('(prefers-reduced-data: reduce)');
  let bloqueado = false;   // vira true se o navegador não deixar tocar sozinho

  // Quem pediu menos movimento ou economia de dados só vê vídeo se tocar no botão.
  function podeTocarSozinho() {
    const rede = navigator.connection;
    return !bloqueado && !menosMovimento.matches && !menosDados.matches && !(rede && rede.saveData);
  }

  // O vídeo nasce invisível e só aparece quando começa a andar.
  // O primeiro quadro é igual à imagem de baixo, então a troca não se nota.
  function criarVideo(arquivo) {
    const video = document.createElement('video');
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    video.tabIndex = -1;
    video.setAttribute('aria-hidden', 'true');
    video.addEventListener('playing', () => video.classList.add('visivel'));
    video.src = arquivo;
    return video;
  }


  // ----- Os vídeos das faixas -----

  // O que o botão diz em cada situação: o texto da tela e o começo do texto do leitor de tela.
  const textos = {
    parado: ['Ver o vídeo', ' '],
    tocando: ['Pausar', ' o vídeo '],
    pausado: ['Continuar', ' o vídeo '],
    terminou: ['Ver de novo', ' o vídeo '],
  };

  // Uma ficha para cada trabalho com vídeo.
  let cenas = Array.from(document.querySelectorAll('.cena[data-video]'), (caixa) => ({
    caixa,
    tela: caixa.querySelector('.tela'),
    botao: criarBotao(),
    video: null,
    estado: 'parado',
    visivel: 0,              // quanto da imagem aparece na tela, de 0 a 1
    paradoPelaPessoa: false,
  }));

  function criarBotao() {
    const botao = document.createElement('button');
    const texto = document.createElement('span');
    const leitor = document.createElement('span');
    botao.type = 'button';
    botao.className = 'controle';
    leitor.className = 'so-leitor';
    botao.append(texto, leitor);
    return botao;
  }

  function mudar(cena, estado) {
    const [texto, comeco] = textos[estado];
    cena.estado = estado;
    cena.botao.firstChild.textContent = texto;
    cena.botao.lastChild.textContent = comeco + cena.caixa.dataset.sobre;
  }

  // Põe o vídeo na página. É aqui que ele começa a baixar.
  function baixar(cena) {
    if (cena.video) return;
    const larga = cena.tela.querySelector('source');
    const usarLargo = larga && matchMedia(larga.media).matches;
    cena.video = criarVideo(usarLargo ? cena.caixa.dataset.videoLargo : cena.caixa.dataset.video);
    cena.video.addEventListener('ended', () => {
      cena.video.classList.remove('visivel');   // volta para a imagem
      mudar(cena, 'terminou');
      escolher();
    });
    cena.video.addEventListener('error', () => {
      cena.video.remove();                      // sem vídeo, fica só a imagem
      cena.botao.remove();
      cena.caixa.classList.remove('com-controle');
      cenas = cenas.filter((outra) => outra !== cena);
    });
    cena.tela.insertBefore(cena.video, cena.tela.querySelector('.cobre'));
  }

  function tocar(cena) {
    cenas.forEach((outra) => { if (outra.estado === 'tocando') pausar(outra); });   // só um por vez
    pararVitrine();
    baixar(cena);
    mudar(cena, 'tocando');
    cena.video.play().catch((erro) => {
      if (erro.name !== 'NotAllowedError') return;
      bloqueado = true;
      mudar(cena, 'parado');
    });
  }

  function pausar(cena) {
    cena.video.pause();
    mudar(cena, 'pausado');
  }

  // Decide quem toca: para quem saiu da tela e começa quem estiver mais visível.
  function escolher() {
    const atual = cenas.find((cena) => cena.estado === 'tocando');
    if (atual && atual.visivel < 0.25) pausar(atual);
    if (!podeTocarSozinho()) return;

    const [melhor] = cenas
      .filter((cena) => cena.visivel >= 0.6 && cena.estado !== 'terminou' && !cena.paradoPelaPessoa)
      .sort((a, b) => b.visivel - a.visivel);
    if (!melhor || melhor.estado === 'tocando') return;
    if (atual && atual.estado === 'tocando' && atual.visivel >= melhor.visivel) return;
    tocar(melhor);
  }

  cenas.forEach((cena) => {
    cena.botao.addEventListener('click', () => {
      cena.paradoPelaPessoa = cena.estado === 'tocando';
      if (cena.paradoPelaPessoa) pausar(cena);
      else tocar(cena);
    });
    mudar(cena, 'parado');
    cena.caixa.append(cena.botao);
    cena.caixa.classList.add('com-controle');
  });

  // Avisa quando uma faixa está chegando (a meia tela de distância), para o vídeo ir baixando.
  const chegando = new IntersectionObserver((itens) => {
    itens.forEach((item) => {
      if (!item.isIntersecting || !podeTocarSozinho()) return;
      const cena = cenas.find((uma) => uma.tela === item.target);
      if (cena) baixar(cena);
      chegando.unobserve(item.target);
    });
  }, { rootMargin: '50% 0px' });

  // Mede quanto de cada imagem aparece, de 5% em 5%.
  const medidor = new IntersectionObserver((itens) => {
    itens.forEach((item) => {
      const cena = cenas.find((uma) => uma.tela === item.target);
      if (cena) cena.visivel = item.intersectionRect.height / Math.min(item.boundingClientRect.height, innerHeight);
    });
    escolher();
  }, { threshold: Array.from({ length: 21 }, (_, passo) => passo / 20) });


  // ----- A primeira fachada da rua: toca uma vez, mais rápido (menos de 5 segundos) -----

  const vitrine = document.querySelector('.vitrine[data-video]');
  let videoDaVitrine = null;

  function tocarVitrine() {
    videoDaVitrine = criarVideo(vitrine.dataset.video);
    videoDaVitrine.addEventListener('canplaythrough', (evento) => {
      evento.target.playbackRate = 1.6;
      evento.target.play().catch(pararVitrine);
    }, { once: true });
    videoDaVitrine.addEventListener('ended', pararVitrine);
    videoDaVitrine.addEventListener('error', pararVitrine);
    vitrine.append(videoDaVitrine);
  }

  function pararVitrine() {
    if (videoDaVitrine) videoDaVitrine.remove();
    videoDaVitrine = null;
  }

  const olhoDaVitrine = new IntersectionObserver((itens) => {
    const aparece = itens.some((item) => item.intersectionRatio >= 0.6);
    if (!aparece || !podeTocarSozinho() || cenas.some((cena) => cena.estado === 'tocando')) return;
    olhoDaVitrine.disconnect();
    tocarVitrine();
  }, { threshold: 0.6 });


  // Nada disso começa antes de a página terminar de carregar.
  function comecar() {
    cenas.forEach((cena) => {
      chegando.observe(cena.tela);
      medidor.observe(cena.tela);
    });
    if (vitrine) olhoDaVitrine.observe(vitrine);
  }
  if (document.readyState === 'complete') comecar();
  else addEventListener('load', comecar);
}


/* ---------- 2. Barra do celular ---------- */

function barraDoCelular() {
  const barra = document.querySelector('.barra');
  const secoes = new Set();   // a seção combinada que está no meio da tela
  const botoes = new Set();   // os outros botões de WhatsApp que estão à vista

  function atualizar() {
    barra.classList.toggle('barra-visivel', secoes.size > 0 && botoes.size === 0);
  }

  function observar(alvos, lista, opcoes) {
    const olho = new IntersectionObserver((itens) => {
      itens.forEach((item) => {
        if (item.isIntersecting) lista.add(item.target);
        else lista.delete(item.target);
      });
      atualizar();
    }, opcoes);
    alvos.forEach((alvo) => olho.observe(alvo));
  }

  observar(document.querySelectorAll('#prancheta, #porque, #como, #duvidas'), secoes, { rootMargin: '-50% 0px' });
  observar(document.querySelectorAll('main a[href*="wa.me"]'), botoes);
}


/* ---------- 3. Montador de mensagem ---------- */

function montador() {
  const painel = document.querySelector('.painel');
  const mensagem = document.querySelector('#mensagem');
  const botao = document.querySelector('#abrir-whatsapp');

  function escrever() {
    const tenho = painel.querySelector('input[name="tenho"]:checked');
    const quero = painel.querySelector('input[name="quero"]:checked');
    const comeco = 'Olá, Osmário! Vim pelo site da OWS';
    const texto = tenho
      ? `${comeco}. Tenho ${tenho.value} e quero ${quero.value}.`
      : `${comeco} e quero ${quero.value}.`;
    if (mensagem.textContent !== texto) mensagem.textContent = texto;
    botao.href = `https://wa.me/557981294983?text=${encodeURIComponent(texto)}`;
  }

  painel.querySelectorAll('[hidden]').forEach((parte) => { parte.hidden = false; });
  painel.addEventListener('change', escrever);
  escrever();
}


/* Liga as três partes. Se uma der erro, as outras continuam. */
[montador, barraDoCelular, videos].forEach((parte) => {
  try { parte(); } catch (erro) { console.error(erro); }
});
