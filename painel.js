// Interações do terminal: abas, fita, relógio, cartões, boleta e gráfico de velas.
const $ = seletor => document.querySelector(seletor);

// ---------- abas: o endereço da página diz qual está aberta

const tira = $('.abas');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const alvo = () => document.getElementById(location.hash.slice(1));
const abaDo = elemento => elemento?.closest('.aba') ?? $('#inicio');

function mostraAba() {
  const aberta = abaDo(alvo());
  document.querySelectorAll('.aba').forEach(aba => aba.classList.toggle('aberta', aba === aberta));
  for (const link of tira.children) {
    if (link.hash !== `#${aberta.id}`) { link.removeAttribute('aria-current'); continue; }
    link.setAttribute('aria-current', 'page');
    tira.scrollLeft = link.offsetLeft - (tira.clientWidth - link.offsetWidth) / 2;
    document.title = aberta.id === 'inicio' ? 'Diogo Domingos' : `${link.textContent} | Diogo Domingos`;
  }
  if (['velas', 'crises'].includes(alvo()?.id)) $(`[name="vista"][value="${alvo().id}"]`).checked = true;
}

/** Quem rolou a página volta ao começo da aba. Quem ainda vê o topo não sai do lugar. */
function acertaRolagem() {
  const elemento = alvo();
  const altura = tira.offsetHeight;
  const comeco = elemento && !elemento.matches('.aba') && innerWidth < 1000 ? elemento : $('main');
  const y = scrollY + comeco.getBoundingClientRect().top - altura;
  if (comeco === elemento || scrollY > y) scrollTo(0, y);
}

function vaiPara(link) {
  if (link.hash !== location.hash) history.pushState(null, '', link.hash);
  mostraAba();
  acertaRolagem();
}

document.documentElement.classList.add('pronto');
mostraAba();
addEventListener('popstate', mostraAba);
addEventListener('hashchange', mostraAba);

let transicao;
document.addEventListener('click', evento => {
  // A animação cobre a página. Um clique no meio dela a encerra e vale para o que está embaixo.
  if (transicao && evento.target === document.documentElement) {
    transicao.skipTransition();
    transicao.finished.then(() =>
      document.elementFromPoint(evento.clientX, evento.clientY)?.closest('a, button, label')?.click());
    return;
  }
  const link = evento.target.closest('a[href^="#"]');
  if (!link || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  const sai = $('.aba.aberta').id;
  const entra = abaDo($(link.hash)).id;
  const troca = () => {
    vaiPara(link);
    if (link.closest('main')) $('.aba.aberta').focus({ preventScroll: true });
  };
  if (!document.startViewTransition || calmo.matches) return troca();

  // A peça do mapa cresce até virar a aba do projeto, e encolhe de volta na saída.
  const peca = $(`.peca a[href="#${sai === 'inicio' ? entra : sai}"]`)?.closest('.peca');
  const nomeia = nome => { if (peca) peca.style.viewTransitionName = nome; };
  if (sai === 'inicio') nomeia('aba');
  const esta = transicao = document.startViewTransition(() => {
    troca();
    nomeia(entra === 'inicio' ? 'aba' : '');
  });
  esta.ready.catch(() => {});
  esta.finished.finally(() => {
    nomeia('');
    if (transicao === esta) transicao = null;
  });
});

// ---------- fita e relógio

const trilho = $('.trilho');
const copia = trilho.firstElementChild.cloneNode(true);
copia.setAttribute('aria-hidden', 'true');
trilho.append(copia);
trilho.classList.add('anda');

const relogio = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
const mostraHora = () => { $('#hora').textContent = `São Paulo ${relogio.format(new Date())}`; };
mostraHora();
setInterval(mostraHora, 10_000);

// ---------- cartões de exemplo

const cartoes = [
  [$('#pergunta').textContent, $('#resposta').textContent],
  ['Duas empresas têm a mesma operação, mas só uma tem dívida. Qual vale mais em Enterprise Value?',
    'Em tese, as duas valem o mesmo, fora o benefício fiscal. O Enterprise Value olha a operação, e a dívida só muda a parte que sobra para o acionista.'],
  ['Uma empresa com P/L de 15 compra outra com P/L de 10, pagando em ações. O lucro por ação dela sobe ou cai?',
    'Sobe. Cada real em ações compra mais lucro na empresa adquirida do que a compradora tem hoje.'],
];
let atual = 0;
function mostraCartao(virado) {
  [$('#pergunta').textContent, $('#resposta').textContent] = cartoes[atual];
  $('#resposta').hidden = !virado;
  $('#conta').textContent = `cartão ${atual + 1} de ${cartoes.length}`;
  $('#vira').textContent = virado ? 'Esconder resposta' : 'Ver resposta';
}
$('#vira').addEventListener('click', () => mostraCartao($('#resposta').hidden));
$('#proximo').addEventListener('click', () => {
  atual = (atual + 1) % cartoes.length;
  mostraCartao(false);
});

// ---------- o motivo escolhido vira o assunto do e-mail

document.querySelectorAll('[name="motivo"]').forEach(radio =>
  radio.addEventListener('change', () => {
    const assunto = `${radio.value}, pelo seu site`;
    $('#assunto').textContent = assunto;
    $('#escreve').href = `mailto:diogoherculano06@gmail.com?subject=${encodeURIComponent(assunto)}`;
  }));

// ---------- velas

const NOMES = ['CDI', 'Bolsa', 'Dólar', 'Ouro', 'Petróleo'];
const ARTIGO = ['', 'A bolsa', 'O dólar', 'O ouro', 'O petróleo'];

const velas = await fetch('velas.json').then(resposta => resposta.json());
const cursor = $('#cursor');
const grafico = $('#grafico');
let classe = 1;
/** Letras e margens do gráfico acompanham o tamanho do texto da página. */
const unidade = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
const margem = () => 50 * unidade();

/** Retorno acumulado, em %, no fim de cada um dos três meses. */
function caminho(meses) {
  let fator = 1;
  return meses.map(m => ((fator *= 1 + m / 100) - 1) * 100);
}
const total = meses => caminho(meses)[2];
const porcento = x => `${x < 0 ? '−' : '+'}${Math.abs(x).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

function desenha() {
  const L = grafico.clientWidth;
  const A = grafico.clientHeight;
  if (!L || !A) return;
  const u = unidade();
  const pontos = velas.map(v => v.r[classe] && [0, ...caminho(v.r[classe])]);
  const valores = pontos.filter(Boolean).flat();
  const teto = Math.max(...valores) * 1.08;
  const piso = Math.min(...valores) * 1.08;
  const direita = L - margem();
  const base = A - 36 * u;
  const passo = direita / velas.length;
  const x = i => (i + 0.5) * passo;
  const y = v => 8 + ((teto - v) / (teto - piso)) * (base - 8);
  const intervalo = [10, 20, 25, 50].find(p => (teto - piso) / p <= 7) ?? 50;
  const texto = (px, py, t, cor, ancora) =>
    `<text x="${px.toFixed(1)}" y="${py.toFixed(1)}" fill="var(${cor})" text-anchor="${ancora}" font-size="${14 * u}">${t}</text>`;

  let s = '';
  for (let v = Math.ceil(piso / intervalo) * intervalo; v <= teto; v += intervalo) {
    s += `<path d="M0 ${y(v).toFixed(1)}H${direita}" stroke="${v ? 'var(--linha)' : '#48606c'}"/>`;
    s += texto(direita + 8 * u, y(v) + 5 * u, `${v < 0 ? '−' : ''}${Math.abs(v)}%`, '--apagado', 'start');
  }
  const i = +cursor.value;
  s += `<rect x="${(x(i) - passo / 2).toFixed(1)}" y="0" width="${passo.toFixed(1)}" height="${base + 6 * u}" fill="#24404d"/>`;

  let ultimoRotulo = -99;
  velas.forEach((v, k) => {
    const cx = x(k).toFixed(1);
    if (v.c) s += `<path d="M${cx} ${base + 3 * u}l${3.8 * u} ${7 * u}h${-7.6 * u}z" fill="var(--amarelo)"/>`;
    const novoAno = !k || v.a !== velas[k - 1].a;
    if (novoAno && x(k) - ultimoRotulo > 56 * u && x(k) < direita - 14 * u) {
      s += texto(Math.max(18 * u, x(k)), A - 6 * u, v.a, '--apagado', 'middle');
      ultimoRotulo = x(k);
    }
    const p = pontos[k];
    if (!p) return;
    const cor = p[3] >= 0 ? 'var(--verde)' : 'var(--vermelho)';
    const corpo = Math.max(2.5, passo * 0.62);
    const topo = Math.min(y(0), y(p[3]));
    s += `<path d="M${cx} ${y(Math.max(...p)).toFixed(1)}V${y(Math.min(...p)).toFixed(1)}" stroke="${cor}" stroke-width="1.3"/>`;
    s += `<rect x="${(x(k) - corpo / 2).toFixed(1)}" y="${topo.toFixed(1)}" width="${corpo.toFixed(1)}" height="${Math.max(1.5, Math.abs(y(p[3]) - y(0))).toFixed(1)}" fill="${cor}"/>`;
    if (!v.x) s += `<path d="M${(x(k) - passo / 2 + 0.5).toFixed(1)} ${y(total(v.r[0])).toFixed(1)}h${(passo - 1).toFixed(1)}" stroke="var(--azul)" stroke-width="2"/>`;
  });
  grafico.innerHTML = s;
}

function le() {
  const v = velas[cursor.value];
  const cdi = total(v.r[0]);
  const partes = [`<b>${v.n}</b>`, `<span>${v.p}</span>`];
  if (v.r[classe]) {
    const r = total(v.r[classe]);
    partes.push(`<strong class="${r < 0 ? 'cai' : 'sobe'}">${NOMES[classe]} ${porcento(r)}</strong>`);
    if (!v.x) partes.push(`<strong class="cdi">CDI ${porcento(cdi)}</strong>`);
  } else {
    partes.push('<span>sem preço livre na época</span>');
  }
  $('#leitura').innerHTML = partes.join('');
  cursor.setAttribute('aria-valuetext', $('#leitura').innerText);
}

function atualiza() {
  const comparaveis = velas.filter(v => !v.x && v.r[classe]);
  const vitorias = comparaveis.filter(v => total(v.r[classe]) > total(v.r[0])).length;
  $('#achado').textContent = `${ARTIGO[classe]} bateu o CDI em ${vitorias} de ${comparaveis.length}`;
  le();
  desenha();
}

cursor.value = velas.findIndex(v => v.n.startsWith('Crise imobiliária'));
cursor.addEventListener('input', () => { le(); desenha(); });
document.querySelectorAll('[name="classe"]').forEach(radio =>
  radio.addEventListener('change', () => { classe = +radio.value; atualiza(); }));
const segue = evento => {
  const caixa = grafico.getBoundingClientRect();
  const i = Math.floor(((evento.clientX - caixa.left) / (caixa.width - margem())) * velas.length);
  if (i < 0 || i >= velas.length || i === +cursor.value) return;
  cursor.value = i;
  le();
  desenha();
};
$('.velas').addEventListener('pointermove', segue);
$('.velas').addEventListener('pointerdown', segue);
new ResizeObserver(desenha).observe(grafico);
atualiza();

// ---------- DCF da YDUQS: a conta do Excel refeita no navegador

const dcf = await fetch('dcf/dcf.json').then(resposta => resposta.json());
const pt = (x, casas = 0) => `${x < 0 ? '−' : ''}${Math.abs(x).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}`;
const botoes = Object.fromEntries(['wacc', 'g', 'margem', 'preco'].map(nome => [nome, $(`#c-${nome}`)]));
const cenario = () => dcf.cenarios[$('[name="cenario"]:checked').value];

function avalia(c, [taxa, g, margemExtra, reajuste]) {
  const fator = i => (1 + reajuste) ** (i + 1);
  // Com mensalidade maior, o custo fica parado: de cada real a mais, só a "sobra" vira resultado.
  const margens = c.anos.map((a, i) => (a.margem + margemExtra) / fator(i) + a.sobra * (1 - 1 / fator(i)));
  const caixaLivre = (a, margem, f) => {
    const operacao = a.receita * margem + a.operacao;
    const lucro = operacao * f + a.depreciacao + (f - 1) * a.investimento * dcf.depreciacao;
    return (operacao + a.investimento + a.giro) * f - a.aliquota * Math.max(lucro, 0) - a.saldo * (f - f / (1 + reajuste));
  };
  const anos = c.anos.map((a, i) => {
    const noAno = caixaLivre(a, margens[i], fator(i));
    return { noAno, hoje: noAno / dcf.ajuste[i] / (1 + taxa) ** (i + 0.5) };
  });
  const fim = c.anos[9];
  const receita = fim.receita * (1 + g);
  const investimento = -c.terminal.investimento * receita;
  const seguinte = {
    receita,
    operacao: receita * fim.operacao / fim.receita,
    investimento,
    giro: -g / (1 + g) * receita * c.terminal.saldo,
    depreciacao: investimento * dcf.depreciacao,
    aliquota: fim.aliquota,
    saldo: 0,
  };
  const margemFinal = (margens[7] + margens[8] + margens[9]) / 3;
  const depois = caixaLivre(seguinte, margemFinal, fator(9)) / (taxa - g) / dcf.ajusteTerminal / (1 + taxa) ** 9.5;
  const ate2036 = anos.reduce((soma, a) => soma + a.hoje, 0);
  const firma = ate2036 + depois;
  return { anos, ate2036, depois, firma, acoes: firma - dcf.ponte, porAcao: (firma - dcf.ponte) / dcf.acoes };
}

function mostraConta() {
  const v = avalia(cenario(), Object.values(botoes).map(b => +b.value / 100));
  $('#s-wacc').textContent = `${pt(+botoes.wacc.value, 1)}%`;
  $('#s-g').textContent = `${pt(+botoes.g.value, 1)}%`;
  $('#s-margem').textContent = `${+botoes.margem.value > 0 ? '+' : ''}${pt(+botoes.margem.value, 1)} p.p.`;
  $('#s-preco').textContent = `${+botoes.preco.value > 0 ? '+' : ''}${pt(+botoes.preco.value, 1)} p.p.`;
  $('#valor-acao').textContent = `R$ ${pt(Math.max(0, v.porAcao), 2)}`;
  $('#contra-preco').textContent = v.acoes > 0
    ? `Preço em ${dcf.dataPreco}: R$ ${pt(dcf.preco, 2)}`
    : `A dívida passa do valor da firma (a conta dá R$ ${pt(v.porAcao, 2)})`;
  const total = Math.max(v.firma, dcf.ponte);
  // As cores ficam em escala; os nomes correm por cima e nunca quebram, mesmo quando o pedaço é fino.
  const barra = partes => {
    const fatia = valor => `--w: ${(valor / total * 100).toFixed(2)}%`;
    return `<i>${partes.map(([classe, valor]) => `<u class="${classe}" style="${fatia(Math.max(0, valor))}"></u>`).join('')}</i>`
      + partes.map(([, valor, nome]) => `<span style="${fatia(Math.max(0, valor))}"><b>${pt(valor)}</b>${nome}</span>`).join('');
  };
  $('#lado-firma').innerHTML = barra(v.ate2036 > 0 && v.depois > 0
    ? [['', v.ate2036, 'Caixa de 2027 a 2036'], ['depois', v.depois, 'Caixa depois de 2036']]
    : [['', v.firma, 'Valor da firma']]);
  $('#lado-dono').innerHTML = barra(v.acoes > 0
    ? [['divida', dcf.ponte, 'Dívida e obrigações'], ['dono', v.acoes, 'Sobra para as ações']]
    : v.firma > 0
      ? [['divida', v.firma, 'Dívida coberta'], ['falta', -v.acoes, 'Falta']]
      : [['falta', dcf.ponte, 'Dívida e obrigações, sem cobertura']]);
  desenhaFluxos(v);
}

function desenhaFluxos(v) {
  const tela = $('#fluxos');
  const L = tela.clientWidth;
  const A = tela.clientHeight;
  if (!L || !A) return;
  const u = unidade();
  const letra = (L < 420 ? 10 : L < 620 ? 12 : 14) * u;
  const barras = [...v.anos.map((a, i) => ({ ...a, nome: L < 620 ? `${dcf.anos[i]}`.slice(2) : dcf.anos[i] })), { hoje: v.depois, noAno: null, nome: 'depois' }];
  const valores = barras.flatMap(b => [b.hoje, b.noAno ?? 0]);
  const teto = Math.max(1, ...valores);
  const piso = Math.min(0, ...valores);
  const topo = letra * 1.7;
  const base = A - letra * (piso < 0 ? 3.1 : 1.9);
  const y = x => topo + (teto - x) / (teto - piso) * (base - topo);
  const passo = L / barras.length;
  const largura = passo * 0.66;
  let s = `<path d="M0 ${y(0).toFixed(1)}H${L}" stroke="#48606c"/>`;
  barras.forEach((b, i) => {
    const x = i * passo + (passo - largura) / 2;
    const caixa = (valor, extra) => `<rect x="${x.toFixed(1)}" y="${Math.min(y(0), y(valor)).toFixed(1)}" width="${largura.toFixed(1)}" height="${Math.max(1, Math.abs(y(valor) - y(0))).toFixed(1)}" rx="2" ${extra}/>`;
    if (b.noAno !== null) s += caixa(b.noAno, 'fill="none" stroke="#6f838d" stroke-width="1.3"');
    s += caixa(b.hoje, `fill="var(${b.noAno === null ? '--amarelo' : b.hoje < 0 ? '--vermelho' : '--azul'})"`);
    const alto = b.noAno === null ? b.hoje : b.noAno;
    s += `<text x="${(x + largura / 2).toFixed(1)}" y="${(alto < 0 ? y(alto) + letra : y(alto) - letra * 0.45).toFixed(1)}" fill="var(--tinta)" font-size="${letra}" font-weight="600" text-anchor="middle">${pt(alto)}</text>`;
    s += `<text x="${(x + largura / 2).toFixed(1)}" y="${(A - letra * 0.4).toFixed(1)}" fill="var(--apagado)" font-size="${letra}" text-anchor="middle">${b.nome}</text>`;
  });
  tela.innerHTML = s;
}

function voltaAoCenario() {
  botoes.wacc.value = dcf.wacc * 100;
  botoes.g.value = cenario().g * 100;
  botoes.margem.value = 0;
  botoes.preco.value = 0;
  mostraConta();
}

document.querySelectorAll('[name="cenario"]').forEach(radio => radio.addEventListener('change', voltaAoCenario));
$('#controles').addEventListener('input', mostraConta);
$('#controles').addEventListener('reset', evento => { evento.preventDefault(); voltaAoCenario(); });
new ResizeObserver(mostraConta).observe($('#fluxos'));
voltaAoCenario();
