// Interações do terminal: gráfico de velas, fita, relógio, cartões e boleta.
const $ = seletor => document.querySelector(seletor);
const NOMES = ['CDI', 'Bolsa', 'Dólar', 'Ouro', 'Petróleo'];
const ARTIGO = ['', 'A bolsa', 'O dólar', 'O ouro', 'O petróleo'];

// ---------- B: velas

const velas = await fetch('velas.json').then(resposta => resposta.json());
const cursor = $('#cursor');
const grafico = $('#grafico');
let classe = 1;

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
  const pontos = velas.map(v => v.r[classe] && [0, ...caminho(v.r[classe])]);
  const valores = pontos.filter(Boolean).flat();
  const teto = Math.max(...valores) * 1.08;
  const piso = Math.min(...valores) * 1.08;
  const direita = L - 46;
  const base = A - 34;
  const passo = direita / velas.length;
  const x = i => (i + 0.5) * passo;
  const y = v => 8 + ((teto - v) / (teto - piso)) * (base - 8);
  const intervalo = [10, 20, 25, 50].find(p => (teto - piso) / p <= 7) ?? 50;
  const texto = (px, py, t, cor, ancora) =>
    `<text x="${px.toFixed(1)}" y="${py.toFixed(1)}" fill="var(${cor})" text-anchor="${ancora}" font-size="13">${t}</text>`;

  let s = '';
  for (let v = Math.ceil(piso / intervalo) * intervalo; v <= teto; v += intervalo) {
    s += `<path d="M0 ${y(v).toFixed(1)}H${direita}" stroke="${v ? 'var(--linha)' : '#48606c'}"/>`;
    s += texto(direita + 7, y(v) + 4.5, `${v < 0 ? '−' : ''}${Math.abs(v)}%`, '--apagado', 'start');
  }
  const i = +cursor.value;
  s += `<rect x="${(x(i) - passo / 2).toFixed(1)}" y="0" width="${passo.toFixed(1)}" height="${base + 6}" fill="#24404d"/>`;

  let ultimoRotulo = -99;
  velas.forEach((v, k) => {
    const cx = x(k).toFixed(1);
    if (v.c) s += `<path d="M${cx} ${base + 3}l3.4 6h-6.8z" fill="var(--amarelo)"/>`;
    const novoAno = !k || v.a !== velas[k - 1].a;
    if (novoAno && x(k) - ultimoRotulo > 52 && x(k) < direita - 14) {
      s += texto(Math.max(16, x(k)), A - 6, v.a, '--apagado', 'middle');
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
  const i = Math.floor(((evento.clientX - caixa.left) / (caixa.width - 46)) * velas.length);
  if (i < 0 || i >= velas.length || i === +cursor.value) return;
  cursor.value = i;
  le();
  desenha();
};
$('.velas').addEventListener('pointermove', segue);
$('.velas').addEventListener('pointerdown', segue);
new ResizeObserver(desenha).observe(grafico);
atualiza();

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

// ---------- G: cartões de exemplo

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
  $('#vira').textContent = virado ? 'Esconder resposta' : 'Ver resposta';
}
$('#vira').addEventListener('click', () => mostraCartao($('#resposta').hidden));
$('#proximo').addEventListener('click', () => {
  atual = (atual + 1) % cartoes.length;
  mostraCartao(false);
});

// ---------- J: o motivo escolhido vira o assunto do e-mail

document.querySelectorAll('[name="motivo"]').forEach(radio =>
  radio.addEventListener('change', () => {
    const assunto = `${radio.value}, pelo seu site`;
    $('#assunto').textContent = assunto;
    $('#escreve').href = `mailto:diogoherculano06@gmail.com?subject=${encodeURIComponent(assunto)}`;
  }));
