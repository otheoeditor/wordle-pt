#!/usr/bin/env node
'use strict';

const readline = require('readline');
const { PALAVRAS_VALIDAS } = require('./palavras');

// Cores ANSI
const COR = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  verde:  '\x1b[42m\x1b[30m',  // fundo verde  = letra correta no lugar certo
  amarelo:'\x1b[43m\x1b[30m',  // fundo amarelo = letra existe mas lugar errado
  cinza:  '\x1b[100m\x1b[37m', // fundo cinza   = letra não existe
  branco: '\x1b[107m\x1b[30m', // fundo branco  = não tentado
  titulo: '\x1b[1m\x1b[36m',
  info:   '\x1b[33m',
  erro:   '\x1b[31m',
  sucesso:'\x1b[32m',
};

const MAX_TENTATIVAS = 6;
const TAMANHO = 5;

function limparTela() {
  process.stdout.write('\x1Bc');
}

function colorirLetra(letra, estado) {
  const cor = { certo: COR.verde, errado_lugar: COR.amarelo, ausente: COR.cinza }[estado] || COR.branco;
  return `${cor} ${letra.toUpperCase()} ${COR.reset}`;
}

function avaliarChute(chute, palavra) {
  const resultado = Array(TAMANHO).fill('ausente');
  const contagemPalavra = {};
  const contagemChute  = {};

  // Primeira passagem: marcar corretos
  for (let i = 0; i < TAMANHO; i++) {
    if (chute[i] === palavra[i]) {
      resultado[i] = 'certo';
      contagemPalavra[palavra[i]] = (contagemPalavra[palavra[i]] || 0) + 1;
      contagemChute[chute[i]]     = (contagemChute[chute[i]]     || 0) + 1;
    }
  }

  // Contagem de letras restantes na palavra
  const restantes = {};
  for (let i = 0; i < TAMANHO; i++) {
    if (resultado[i] !== 'certo') {
      restantes[palavra[i]] = (restantes[palavra[i]] || 0) + 1;
    }
  }

  // Segunda passagem: marcar errado_lugar
  for (let i = 0; i < TAMANHO; i++) {
    if (resultado[i] === 'certo') continue;
    const l = chute[i];
    if (restantes[l] && restantes[l] > 0) {
      resultado[i] = 'errado_lugar';
      restantes[l]--;
    }
  }

  return resultado;
}

function desenharTeclado(usadas) {
  const linhas = [
    'qwertyuiop',
    'asdfghjkl',
    'zxcvbnm',
  ];
  console.log('\n  Teclado:');
  for (const linha of linhas) {
    let saida = '  ';
    for (const letra of linha) {
      const estado = usadas[letra];
      if (estado === 'certo')         saida += colorirLetra(letra, 'certo');
      else if (estado === 'errado_lugar') saida += colorirLetra(letra, 'errado_lugar');
      else if (estado === 'ausente')   saida += colorirLetra(letra, 'ausente');
      else                             saida += ` ${letra.toUpperCase()} `;
    }
    console.log(saida);
  }
}

function desenharGrade(tentativas, maxTentativas) {
  console.log();
  for (let i = 0; i < maxTentativas; i++) {
    let linha = '  ';
    if (i < tentativas.length) {
      const { chute, resultado } = tentativas[i];
      for (let j = 0; j < TAMANHO; j++) {
        linha += colorirLetra(chute[j], resultado[j]);
      }
    } else {
      for (let j = 0; j < TAMANHO; j++) {
        linha += `${COR.branco}   ${COR.reset}`;
      }
    }
    console.log(linha);
  }
}

async function jogar() {
  const palavra = PALAVRAS_VALIDAS[Math.floor(Math.random() * PALAVRAS_VALIDAS.length)];
  const tentativas = [];
  const letrasUsadas = {};

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const perguntar = (prompt) => new Promise(res => rl.question(prompt, res));

  let ganhou = false;

  while (tentativas.length < MAX_TENTATIVAS && !ganhou) {
    limparTela();
    console.log(`\n${COR.titulo}  ╔══════════════════╗`);
    console.log(`  ║   WORDLE  PT  🇧🇷  ║`);
    console.log(`  ╚══════════════════╝${COR.reset}`);
    console.log(`\n  ${COR.info}Adivinhe a palavra de 5 letras!${COR.reset}`);
    console.log(`  Tentativa ${tentativas.length + 1} de ${MAX_TENTATIVAS}\n`);
    console.log(`  ${COR.verde} L ${COR.reset} Certo   ${COR.amarelo} L ${COR.reset} Lugar errado   ${COR.cinza} L ${COR.reset} Ausente`);

    desenharGrade(tentativas, MAX_TENTATIVAS);
    desenharTeclado(letrasUsadas);

    let chute = '';
    while (true) {
      const entrada = await perguntar(`\n  Digite sua palavra: `);
      chute = entrada.trim().toLowerCase();
      if (chute.length !== TAMANHO) {
        console.log(`  ${COR.erro}A palavra deve ter exatamente ${TAMANHO} letras.${COR.reset}`);
        continue;
      }
      if (!/^[a-z]+$/.test(chute)) {
        console.log(`  ${COR.erro}Use apenas letras (sem acentos).${COR.reset}`);
        continue;
      }
      break;
    }

    const resultado = avaliarChute(chute, palavra);
    tentativas.push({ chute, resultado });

    // Atualizar teclado
    for (let i = 0; i < TAMANHO; i++) {
      const l = chute[i];
      const est = resultado[i];
      const prioridade = { certo: 3, errado_lugar: 2, ausente: 1 };
      if (!letrasUsadas[l] || prioridade[est] > prioridade[letrasUsadas[l]]) {
        letrasUsadas[l] = est;
      }
    }

    if (resultado.every(r => r === 'certo')) {
      ganhou = true;
    }
  }

  // Tela final
  limparTela();
  console.log(`\n${COR.titulo}  ╔══════════════════╗`);
  console.log(`  ║   WORDLE  PT  🇧🇷  ║`);
  console.log(`  ╚══════════════════╝${COR.reset}\n`);
  desenharGrade(tentativas, MAX_TENTATIVAS);

  if (ganhou) {
    const msgs = ['Incrível!', 'Muito bem!', 'Arrasou!', 'Boa demais!', 'Quase perfeito!', 'Ufa, por pouco!'];
    console.log(`\n  ${COR.sucesso}${COR.bold}${msgs[tentativas.length - 1]} Você acertou em ${tentativas.length} tentativa(s)!${COR.reset}`);
  } else {
    console.log(`\n  ${COR.erro}Que pena! A palavra era: ${COR.bold}${palavra.toUpperCase()}${COR.reset}`);
  }

  const novamente = await perguntar('\n  Jogar novamente? (s/n): ');
  rl.close();

  if (novamente.trim().toLowerCase() === 's') {
    jogar();
  } else {
    console.log(`\n  Até logo! 👋\n`);
  }
}

jogar().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
