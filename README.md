# Portfólio

Site com meus projetos de finanças, risco e econometria, montado como um home broker: **[diogo-domingos.vercel.app](https://diogo-domingos.vercel.app)**. É uma página estática, sem etapa de build.

![Entrada do site, com um mapa de projetos que abre cada um em sua aba](img/previa.jpg)

## O que tem

- Entrada enxuta, com um mapa de projetos. Cada projeto abre em uma aba com endereço próprio, como [`#momentum`](https://diogo-domingos.vercel.app/#momentum).
- Gráfico de velas com 62 trimestres da história, de 1929 a 2026, em bolsa, dólar, ouro e petróleo, comparados com o CDI da época.
- Mapa de calor com o retorno de cinco classes em oito crises.
- DCF da YDUQS em uma aba: o visitante troca o cenário e mexe em taxa de desconto, crescimento, margem e mensalidade, e o valor por ação é refeito na hora.
- Uma aba por projeto: [Chamada de Margem](https://github.com/diogoherculano06-collab/chamada-de-margem), DCF da YDUQS, momentum na B3, volatilidade e risco, [flashcards](https://github.com/diogoherculano06-collab/flashcards-ib), estrutura de capital e clone de multimercado.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Todo o texto, inclusive o mapa de calor e a fita |
| `estilo.css` | Visual do terminal, que ocupa a tela inteira do celular ao monitor grande |
| `painel.js` | Troca de abas, gráfico de velas, conta do DCF, fita, relógio, cartões e boleta |
| `velas.json` | Retornos mensais de cada trimestre, um evento por linha |
| `dcf/` | Modelo em Excel, relatório em PDF e os números que a aba do DCF usa |

## Dados

Os retornos são os do jogo Chamada de Margem: Banco Central (CDI, dólar e Ibovespa até agosto de 2019), Mais Retorno (Ibovespa depois disso e IMA-B), Banco Mundial (ouro), EIA (petróleo Brent) e Robert Shiller (S&P 500, usado como bolsa em 1929, 1973 e 1987). Ouro e petróleo são médias mensais convertidas para reais.

As fontes Archivo e JetBrains Mono têm licença SIL Open Font.

O DCF da YDUQS tem data-base de 31/12/2026 e usa ITR, DFP e planilha de fundamentos da empresa, Tesouro Nacional, Banco Central e Damodaran. É um estudo, não uma recomendação de investimento.

## Como rodar

```bash
python -m http.server 8000   # abra http://localhost:8000
```

## Autor

Diogo Domingos
