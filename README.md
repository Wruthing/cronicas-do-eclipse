# Crônicas do Eclipse

Site da brincadeira: https://wruthing.github.io/cronicas-do-eclipse/

- **Hall**: todos os personagens, com busca e filtros.
- **Roleta**: sorteia fichas novas e desenha o retrato de cada uma.
- **Duelo**: compara lutadores, guarda palpites e monta o pedido da batalha para colar no chat. Também sorteia chaves de torneio.
- **Simulação**: em Duelo ou no Torneio, o site decide a luta pelas fichas e narra a história em capítulos. O mesmo link sempre conta a mesma luta. Nada muda no Hall até a batalha ser registrada.
- **Modos**: Vocês decidem, Aleatoriedades, Energia desconhecida, Contra a Entidade, Fichas embaralhadas e Vale a zebra. Podem ser combinados. No fim, dá para voltar a uma encruzilhada e trocar a escolha.
- **Batalhas**: relatos completos, registro de batalhas novas e recordes.
- **Catálogo, Universo e Regras**: tudo o que vale na arena.
- **Compartilhar**: leva o que foi criado em um aparelho para o site ou para outra pessoa.

## Publicar personagens e batalhas novas

1. No site, abra **Compartilhar** e toque em **Copiar dados**.
2. Abra [`dados/novidades.json`](https://github.com/Wruthing/cronicas-do-eclipse/edit/main/dados/novidades.json), selecione tudo e cole por cima.
3. Toque em **Commit changes**. O site muda para todos em um ou dois minutos.

Para seu amigo também publicar, convide a conta dele em **Settings, Collaborators**.

## Onde fica cada coisa

| Arquivo | Conteúdo |
| --- | --- |
| `dados/personagens.js` | Fichas dos personagens |
| `dados/batalhas.js` | Lista das batalhas, participantes e vencedores |
| `dados/relatos.js` | Texto completo das batalhas |
| `dados/catalogo.js` | Poderes, raças, passivas e artefatos da roleta |
| `dados/arquivo.js` | Documentos de épocas anteriores |
| `dados/novidades.json` | O que foi publicado pela tela Compartilhar |
| `retratos/` | Imagens dos personagens |
| `retrato.js` | Desenha o retrato de quem não tem imagem, a partir da raça, do poder e do artefato |
| `simulador/` | `motor.js` decide a luta, `narrador.js` escreve, e os outros arquivos guardam as cenas: poderes, raças, artefatos, arenas, falas, escolhas, acontecimentos do modo Aleatoriedades (`caos.js`) e bênçãos (`bencaos.js`) |
| `index.html` | Textos de Universo e Regras |

Não precisa instalar nada. As fontes Grenze Gotisch, Alegreya e Alegreya Sans usam a licença SIL Open Font License 1.1.

## Trocar um retrato desenhado por uma imagem

Envie a imagem quadrada para `retratos/` e, em `dados/personagens.js`, acrescente `"retrato": "retratos/nome-do-arquivo.webp"` na linha do personagem. Os retratos que não vieram da wiki original foram gerados por IA (Z-Image-Turbo e Gemini).
