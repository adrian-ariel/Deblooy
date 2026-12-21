# Deblooy

[![Repositório](https://img.shields.io/badge/GitHub-adrian--ariel%2FDeblooy-181717?style=flat-square&logo=github)](https://github.com/adrian-ariel/Deblooy)
![Electron](https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white)
![.NET](https://img.shields.io/badge/.NET-10-512BD4?style=flat-square&logo=dotnet&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square&logo=windows&logoColor=white)
![Status](https://img.shields.io/badge/status-em%20desenvolvimento-yellow?style=flat-square)

Otimizador de Windows em formato de app desktop: interface em **HTML, CSS e JavaScript** com **Electron**, e comandos do Windows executados por um backend em **C#**. Tudo roda localmente — sem servidor, sem porta e sem precisar instalar Node.js ou .NET no PC de quem usa.

> **Aviso:** o app apaga arquivos temporários, caches e relatórios de erro; algumas ações alteram configurações do Windows e pedem permissão de administrador (UAC). A **Lixeira**, a desativação da hibernação, o reset de rede e outras ações destrutivas pedem confirmação. Use por sua conta e risco.

## Funcionalidades

- **Painel principal** no layout de dashboard: saúde do PC, botão **Otimizar tudo**, **Criar ponto de restauração**, cartões de otimização e estatísticas ao vivo de CPU, RAM e disco.
- **Estatísticas ao vivo**: CPU, RAM e disco são atualizados a cada 1 segundo, inclusive com a janela em segundo plano ou atrás de outra janela (e imediatamente após executar uma ação).
- **Limpar temporários**: `%TEMP%`, `C:\Windows\Temp`, Prefetch, cache do Windows Update, shaders do DirectX (`D3DSCache`), relatórios de erro (WER) e miniaturas do Explorer.
- **Inicialização**: lista os programas que iniciam com o Windows para diagnosticar o boot.
- **Modo Gamer**: Modo de Jogo, Game DVR desativado, HAGS, prioridade de jogos/rede, mouse 1:1, limpeza de DNS e plano Alto Desempenho.
- **Liberar memória RAM**: lista os 10 processos que mais consomem RAM no momento.
- **Privacidade**: impede apps da Microsoft Store de rodarem em segundo plano.
- **Plano de energia**: ativa o perfil Alto Desempenho.
- **Aba Limpeza de disco**: cartões separados para limpar só o que você quiser (`%TEMP%`, Windows Temp, Prefetch, cache do Windows Update, D3DSCache, WER, Lixeira, miniaturas, WinSxS, Limpeza de Disco, hibernação, TRIM e desfragmentação), cada um com exemplo prático, comando executado e aviso.
- **Aba Otimizações**: todas as otimizações individuais organizadas por nível (baixo, médio, alto), energia, restauração padrão e diagnóstico/reparo, com filtros, exemplo de quando usar, comando de terminal e marcação **Aplicado** para o que já foi executado.
- **Modo expert**: botão no topo que mostra ou oculta os comandos de terminal. Desligado (padrão), os cartões e o guia exibem só descrições e exemplos; ativado, aparecem os comandos executados, detalhes técnicos e a saída bruta do terminal.
- **Inicialização e RAM com ícones**: as listas de programas que iniciam com o Windows e de processos que mais consomem RAM mostram nome e ícone de cada app (ícone genérico quando não é possível encontrar o ícone). Comando e caminho só aparecem no Modo expert.
- **Guia "Comandos e explicações"**: mostra exatamente o comando de terminal executado por cada botão e por cada função (com o Modo expert ativado), o que faz, um exemplo prático, avisos, se pede administrador/reinício e permite executar cada ação individualmente.
- **Todos os comandos do guia**: segurança/backup, limpeza de armazenamento, planos de energia, otimizações em níveis baixo/médio/alto, restauração completa do padrão do Windows e extras de rede/diagnóstico (reset de rede, DISM + SFC, top RAM, inicialização, ping e uso de disco).
- **Administrador (UAC)**: ações que precisam de privilégio elevado se relançam automaticamente como administrador via `Start-Process -Verb RunAs`; o resultado é devolvido ao app por arquivos temporários.
- **Instalador único**: o `.exe` gerado leva o Electron e o backend C# (self-contained), sem exigir nada instalado no outro PC.
- **Recomendado vs. risco**: o botão **Otimizar tudo** não inclui ações irreversíveis ou arriscadas (Lixeira, hibernação, SysMain, desfragmentação, reset de rede, DISM/SFC, WinSxS, Limpeza de Disco e Restaurar padrão); elas ficam no guia com confirmação e avisos.

## Como funciona

```
botão na tela (Front/script.js)
        │  window.api.executar("dns")
        ▼
preload.js  (contextBridge → ipcRenderer.invoke)
        ▼
main.js  (ipcMain.handle → execFile)
        ▼
backend.exe dns   (C# executa o comando e escreve a resposta no stdout)
        ▼
texto volta para o script.js e aparece na tela
```

O `backend.exe` é um executável **self-contained** (o .NET vai dentro dele). Em desenvolvimento o Electron usa `bin-backend/backend.exe`; instalado, usa `resources/backend/backend.exe`, copiado pelo instalador via `extraResources`.

## Tecnologias

- [Electron](https://www.electronjs.org/) 45 — janela e ponte IPC
- [.NET](https://dotnet.microsoft.com/) 10 (C#) — backend de comandos do Windows
- HTML, CSS e JavaScript puro — interface (sem frameworks)
- [electron-builder](https://www.electron.build/) — instalador NSIS para Windows

## Estrutura do projeto

```
Debooy/
├── Front/
│   ├── index.html      telas e botões
│   ├── style.css       visual
│   └── script.js       lógica da interface e chamadas ao backend
├── backend/
│   ├── backend.csproj  projeto C# (console, net10.0-windows)
│   └── limpar.cs       ações de limpeza, otimização, diagnóstico e elevação UAC
├── build/
│   ├── icon.ico        ícone do app (exe, instalador e janela)
│   └── icon.png        versão 256x256 do mesmo ícone
├── main.js             processo principal do Electron (janela + IPC)
├── preload.js          ponte segura entre a tela e o main.js
├── package.json        scripts e configuração do electron-builder
├── .gitignore
└── README.md
```

Pastas geradas (fora do Git): `node_modules/`, `bin-backend/`, `backend/bin/`, `backend/obj/` e `dist/`.

## Onde ficam os executáveis

| O que é | Caminho | Para que serve |
|---|---|---|
| **Instalador** | `dist\Deblooy Setup 1.0.0.exe` | É este que você leva para outro PC e executa para instalar |
| App pronto para abrir (sem instalar) | `dist\win-unpacked\Deblooy.exe` | Roda direto da pasta `win-unpacked` |
| Backend (C#) em desenvolvimento | `bin-backend\backend.exe` | Usado pelo `npm run start`; é a cópia que o instalador empacota |
| Backend dentro do app | `dist\win-unpacked\resources\backend\backend.exe` | É o `backend.exe` que o app usa |
| App depois de instalado | `%LOCALAPPDATA%\Programs\Deblooy\Deblooy.exe` | Instalação por usuário, criada pelo instalador |

Só o **instalador** precisa ser copiado para outro PC. Os outros arquivos são gerados por ele ou servem só para desenvolvimento.

## Rodando o projeto

### Requisitos (só para desenvolver)

- Windows 10/11
- [Node.js](https://nodejs.org/) com npm
- [.NET SDK 10](https://dotnet.microsoft.com/download) (`winget install Microsoft.DotNet.SDK.10`)

### Passo a passo

```powershell
git clone https://github.com/adrian-ariel/Deblooy.git
cd Debooy
npm.cmd install
npm.cmd run backend
npm.cmd start
```

- `npm.cmd run backend` compila o C# e gera `bin-backend\backend.exe`. Rode de novo sempre que mudar o `backend\limpar.cs`.
- `npm.cmd start` abre o app usando o `bin-backend\backend.exe`.

> No PowerShell, se `npm` der erro de execução de scripts, use `npm.cmd` (como acima) ou libere uma vez:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.

### Testando o backend direto

```powershell
.\bin-backend\backend.exe power-list
.\bin-backend\backend.exe top-ram
.\bin-backend\backend.exe startup-list
.\bin-backend\backend.exe disk-usage
.\bin-backend\backend.exe dns
.\bin-backend\backend.exe miniaturas
.\bin-backend\backend.exe temp
```

Cada execução imprime a mensagem de resultado (ex.: `Cache DNS limpo`). Ação desconhecida sai com código 2 e mensagem no stderr. Ações que exigem administrador disparam o UAC automaticamente; no modo elevado interno (`--elevated-run`) a saída é gravada em arquivos temporários e devolvida ao processo original.

## Gerando o instalador

Feche o app aberto e rode, nesta ordem:

```powershell
npm.cmd run backend
npm.cmd run dist
```

O instalador sai em `dist\Deblooy Setup 1.0.0.exe`.

- **Sempre rode `npm.cmd run backend` antes de `npm.cmd run dist`**, inclusive quando mudar só HTML/CSS/JS, para o `bin-backend` estar atualizado no pacote.
- `signing is skipped` no build é normal: o instalador não tem assinatura digital. O Windows SmartScreen pode avisar que o app é desconhecido; clique em "Mais informações → Executar assim mesmo".
- Não deixe o projeto dentro do OneDrive durante o build (a sincronização trava arquivos). Use algo como `C:\dev\Debooy`.
- O instalador fica grande (~140–160 MB) porque carrega Electron + .NET self-contained. É o custo de não depender de nada instalado no outro PC.

## Adicionando uma nova ação

Exemplo: uma ação `exemplo`.

1. **C#** (`backend/limpar.cs`): adicione o nome em `Acoes.Conhecidas`, crie o `case` no `switch` de `ExecutarAcao` e, se precisar de administrador, inclua o nome em `Acoes.Admin`.

   ```csharp
   "exemplo" => ExecutarCmds(
       "Exemplo executado.",
       Ps("Exemplo", """Get-Date""")),
   ```

2. **main.js**: inclua o nome em `ACOES_PERMITIDAS` (e em `ACOES_DEMORADAS` se puder demorar).

3. **Front/script.js**: adicione o item em `GRUPOS` com `acao: "exemplo"`, comando exibido, descrição, avisos e badges (`admin`, `reiniciar`, `demorado`, `perigoso`). Se quiser confirmação, registre em `CONFIRMACOES`. O botão do guia e o botão do painel (`data-action="exemplo"`) passam a funcionar automaticamente.

4. Recompile: `npm.cmd run backend` e `npm.cmd run dist`.

## Segurança

- A tela nunca manda o texto do comando para o `main.js`, só o nome da ação (`"temp"`, `"dns"`, ...).
- O `main.js` valida o nome contra `ACOES_PERMITIDAS`, e o C# valida de novo no `switch`.
- O `preload.js` expõe apenas `executar(acao)`, `stats()` e `icone(caminho)`; a tela não tem acesso ao Node (`nodeIntegration` fica desligado, que é o padrão).
- O `icone(caminho)` só lê ícones de arquivos existentes com extensões permitidas (`.exe`, `.lnk`, `.ico`, `.cmd`, `.bat`, `.msc`, `.cpl`) usando `app.getFileIcon`, sem executar nada.
- Ações que exigem administrador são relançadas com UAC pelo próprio `backend.exe`; o app nunca recebe comandos livres da tela, apenas nomes de ações permitidas.
- Não adicione comandos que recebam texto livre da tela, e não carregue páginas externas dentro do app.

## Problemas comuns

| Sintoma | Causa / solução |
|---|---|
| `npm.ps1 ... execução de scripts foi desabilitada` | Use `npm.cmd` ou rode o `Set-ExecutionPolicy` acima |
| `O termo 'dotnet' não é reconhecido` | Instale o .NET SDK e feche/abra o VS Code e o terminal |
| `MSB1003: Especifique um arquivo de solução ou de projeto` | Você está dentro de `backend`; rode o publish a partir da raiz do projeto |
| Botão só anima e não limpa nada | O `script.js` em uso não é o que chama `window.api.executar`; confira o `limpar.cs` publicado e o `main.js` com `ipcMain.handle('executar')` |
| Mensagem de erro no lugar de "Concluído" | Rode `.\bin-backend\backend.exe <acao>` direto para ver a mensagem real; confira se o `backend.exe` existe |
| Instalador não gerado / pasta `.tmp` | Feche o app e o VS Code, tire do OneDrive, rode `npm.cmd run dist` de novo |
| Acentos estranhos na saída | O C# define `Console.OutputEncoding = Encoding.UTF8`; mantenha essa linha |

## Licença

Este repositório ainda não possui uma licença definida.
