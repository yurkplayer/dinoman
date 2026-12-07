# 🦖 DINOMAN

![Gênero](https://img.shields.io/badge/G%C3%AAnero-Arcade%20%7C%20Labirinto-brightgreen)
![Modo](https://img.shields.io/badge/Modo-Single--player-blue)
![Inspiração](https://img.shields.io/badge/Inspira%C3%A7%C3%A3o-Pac--Man-yellow)
![Status](https://img.shields.io/badge/Status-Em%20Desenvolvimento-orange)

> Um jogo arcade de labirinto e perseguição inspirado no clássico **Pac-Man**, ambientado na era pré-histórica!

---

## 📑 Índice

- [Sobre o Jogo](#-sobre-o-jogo)
- [Personagens e IA](#-personagens-e-ia)
- [Itens e Coletáveis](#-itens-e-coletáveis)
- [Mecânicas e Regras](#-mecânicas-e-regras)
- [Identidade Visual](#-identidade-visual)
- [Como Executar](#-como-executar)
- [Contribuindo](#-contribuindo)
- [Licença](#-licença)

---

## 🎮 Sobre o Jogo

Em **DINOMAN**, você controla um T-Rex faminto preso em um labirinto pré-histórico. Seu objetivo é percorrer os corredores coletando todas as bolinhas espalhadas pelo cenário enquanto foge de quatro velociraptores implacáveis — cada um com uma inteligência artificial única.

Para sobreviver e virar o jogo, você poderá coletar **ossos** (para ganhar velocidade e pontos extras) e **bifes** (para ganhar temporariamente o poder de devorar os velociraptores!).

---

## 🦕 Personagens e IA

### 🦖 Dinoman (Jogador)
O protagonista T-Rex controlado pelo jogador. Deve navegar pelos corredores do labirinto, coletar todos os pontos e utilizar os itens especiais de forma estratégica para escapar ou contra-atacar os inimigos.

### 🦎 Velociraptores (Inimigos)
Substituindo os fantasmas clássicos, os quatro velociraptores são identificados pelas **cores de suas listras** e possuem comportamentos de perseguição distintos:

| Velociraptor | Cor das Listras | Tipo de IA | Comportamento |
| :--- | :---: | :--- | :--- |
| **Blinky** | 🔴 Vermelho | Perseguição Direta | Agressivo e constante; persegue diretamente a posição atual do Dinoman. |
| **Pinky** | 🩷 Rosa | Antecipação | Tenta interceptar o jogador mirando **32 pixels à frente** da posição atual do Dinoman. |
| **Inky** | 🔵 Azul | Estratégica | Utiliza as posições de **Blinky** e **Pinky** como referência para calcular rotas imprevisíveis e cercar o jogador. |
| **Clyde** | 🟠 Laranja | Instável | Persegue o Dinoman diretamente, mas desiste e se afasta ao atingir uma determinada distância. |

---

## 🥩 Itens e Coletáveis

| Item | Equivalente Clássico | Efeito no Jogo |
| :--- | :--- | :--- |
| **Bolinhas Tradicionais** | Pontinhos | Concedem pontuação básica. Coletar **todas** é obrigatório para vencer a partida. |
| **🦴 Osso** | Frutinhas | Aparece em pontos específicos. Concede **pontos extras** e **aumento de velocidade** ao Dinoman. |
| **🥩 Bife** | Power Pellet | Posicionado estrategicamente. Ativa temporariamente a habilidade de **comer os velociraptores** para ganhar pontos bônus. |

---

## ⚙️ Mecânicas e Regras

### Fluxo da Partida
1. O Dinoman surge no labirinto e os quatro velociraptores iniciam suas rotinas de perseguição.
2. O jogador navega pelos corredores coletando as bolinhas.
3. Ossos e bifes podem ser coletados para obter vantagens temporárias.
4. Ao comer um bife, os velociraptores tornam-se vulneráveis e podem ser capturados até o fim do efeito.

### Condições de Vitória e Derrota
- 🏆 **Vitória:** Coletar 100% das bolinhas tradicionais espalhadas pelo labirinto.
- 💀 **Derrota:** Ser alcançado e capturado por qualquer velociraptor enquanto não estiver sob o efeito do bife.

---

## 🎨 Identidade Visual

- **Temática:** Pré-histórica com estética arcade.
- **Labirinto:** Estrutura clássica de corredores e paredes com **bordas internas em verde escuro**, reforçando o clima jurássico e garantindo alto contraste visual entre paredes, corredores, personagens e coletáveis.

---

## 🚀 Como Executar

*(Atualize esta seção com as instruções específicas da linguagem ou engine utilizada no seu projeto)*

```bash
# Clone este repositório
git clone https://github.com/seu-usuario/dinoman.git

# Acesse a pasta do projeto
cd dinoman

# Instale as dependências (se aplicável)
# npm install / pip install -r requirements.txt

# Execute o jogo
# npm start / python main.py
```

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Se você tiver sugestões de melhorias, novos mapas ou correções de bugs:

1. Faça um *Fork* do projeto.
2. Crie uma *Branch* para sua feature (`git checkout -b feature/MinhaFeature`).
3. Faça o *Commit* das suas alterações (`git commit -m 'Adiciona MinhaFeature'`).
4. Faça o *Push* para a *Branch* (`git push origin feature/MinhaFeature`).
5. Abra um *Pull Request*.

---

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.