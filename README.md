# Deblooy

[![Repositório](https://img.shields.io/badge/GitHub-adrian--ariel%2FDeblooy-181717?style=flat-square&logo=github)](https://github.com/adrian-ariel/Deblooy)
![Electron](https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white)
![.NET](https://img.shields.io/badge/.NET-10-512BD4?style=flat-square&logo=dotnet&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square&logo=windows&logoColor=white)
![Status](https://img.shields.io/badge/status-em%20desenvolvimento-yellow?style=flat-square)

Otimizador de Windows em formato de app desktop: interface em **HTML, CSS e JavaScript** com **Electron**, e comandos do Windows executados por um backend em **C#**. Tudo roda localmente — sem servidor, sem porta e sem precisar instalar Node.js ou .NET no PC de quem usa.

> **Aviso:** o app apaga arquivos temporários, cache de miniaturas e cache DNS. O botão **Lixeira** esvazia a Lixeira de forma irreversível. Use por sua conta e risco.

## Funcionalidades

- **Limpar** (botão principal): rotina completa que executa temporários + miniaturas + cache DNS em sequência, com progresso e status de cada etapa.
- **Temporários**: apaga os arquivos do `%temp%` do usuário (arquivos em uso são ignorados).
- **Miniaturas**: remove o cache de miniaturas e ícones do Explorer (`thumbcache_*.db`, `iconcache_*.db`).
- **DNS**: limpa o cache DNS com `Clear-DnsClientCache` (plano B: `ipconfig /flushdns`).
- **Lixeira**: esvazia a Lixeira. Fica fora da rotina completa de propósito, porque é irreversível.
- **Instalador único**: o `.exe` gerado leva o Electron e o backend C# (self-contained), sem exigir nada instalado no outro PC.
- **Sem administrador**: todas as ações mexem apenas nos dados do usuário.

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
│   ├── backend.csproj  projeto C# (console)
│   └── limpar.cs       comandos: temp, miniaturas, dns, lixeira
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
.\bin-backend\backend.exe dns
.\bin-backend\backend.exe miniaturas
.\bin-backend\backend.exe temp
.\bin-backend\backend.exe lixeira
```

Cada execução imprime a mensagem de resultado (ex.: `Cache DNS limpo`). Ação desconhecida sai com código 2 e mensagem no stderr.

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

Exemplo: uma ação `prefetch`.

1. **C#** (`backend/limpar.cs`): crie a função e adicione o `case` no `switch`:

   ```csharp
   case "prefetch":
       return LimparPrefetch();
   ```

2. **main.js**: inclua o nome na lista permitida:

   ```js
   const ACOES_PERMITIDAS = new Set(['temp', 'miniaturas', 'dns', 'lixeira', 'prefetch']);
   ```

3. **Front/script.js**: registre o status em `ACOES` e, se quiser, coloque no `ROTINA_COMPLETA`:

   ```js
   prefetch: { status: "Limpando prefetch..." },
   ```

4. **Front/index.html** (se for um botão individual):

   ```html
   <button type="button" class="chip-btn" data-acao="prefetch">Prefetch</button>
   ```

5. Recompile: `npm.cmd run backend` e `npm.cmd run dist`.

## Segurança

- A tela nunca manda o texto do comando para o `main.js`, só o nome da ação (`"temp"`, `"dns"`, ...).
- O `main.js` valida o nome contra `ACOES_PERMITIDAS`, e o C# valida de novo no `switch`.
- O `preload.js` expõe apenas `executar(acao)`; a tela não tem acesso ao Node (`nodeIntegration` fica desligado, que é o padrão).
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
