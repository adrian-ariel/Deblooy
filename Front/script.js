(() => {
  "use strict";

  // ===== Comandos exibidos no guia (os mesmos executados pelo backend C#) =====
  const CMD = {
    restoreEnable: String.raw`Enable-ComputerRestore -Drive "C:\"`,
    restorePoint: String.raw`Checkpoint-Computer -Description "Antes da Otimizacao" -RestorePointType "MODIFY_SETTINGS"`,
    temp: String.raw`Remove-Item -Path "$env:TEMP\*" -Recurse -Force -ErrorAction SilentlyContinue`,
    tempWindows: String.raw`Remove-Item -Path "C:\Windows\Temp\*" -Recurse -Force -ErrorAction SilentlyContinue`,
    prefetch: String.raw`Remove-Item -Path "C:\Windows\Prefetch\*" -Recurse -Force -ErrorAction SilentlyContinue`,
    updateCache: String.raw`Stop-Service -Name wuauserv, bits -Force
Remove-Item -Path "C:\Windows\SoftwareDistribution\Download\*" -Recurse -Force -ErrorAction SilentlyContinue
Start-Service -Name wuauserv, bits`,
    d3dCache: String.raw`Remove-Item -Path "$env:LOCALAPPDATA\D3DSCache\*" -Recurse -Force -ErrorAction SilentlyContinue`,
    wer: String.raw`Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportArchive\*" -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportQueue\*" -Recurse -Force -ErrorAction SilentlyContinue`,
    lixeira: String.raw`Clear-RecycleBin -Force -ErrorAction SilentlyContinue`,
    miniaturas: String.raw`C# direto (sem terminal): apaga thumbcache_*.db e iconcache_*.db em %LOCALAPPDATA%\Microsoft\Windows\Explorer`,
    winsxs: String.raw`dism /online /cleanup-image /startcomponentcleanup`,
    cleanmgrSet: String.raw`cleanmgr /sageset:1`,
    cleanmgrRun: String.raw`cleanmgr /sagerun:1`,
    hibernateOff: String.raw`powercfg -h off`,
    trim: String.raw`Optimize-Volume -DriveLetter C -ReTrim -Verbose`,
    defrag: String.raw`Optimize-Volume -DriveLetter D -Defrag -Verbose`,
    powerList: String.raw`powercfg /list`,
    powerUltimate: String.raw`powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61`,
    powerHigh: String.raw`powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c`,
    powerBalanced: String.raw`powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e`,
    powerSaver: String.raw`powercfg /setactive a1841308-3541-4fab-bc81-f71556f20b4a`,
    gameMode: String.raw`Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AllowAutoGameMode" -Value 1 -Type DWord -Force
Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AutoGameModeEnabled" -Value 1 -Type DWord -Force`,
    dns: String.raw`Clear-DnsClientCache
(plano B: ipconfig /flushdns)`,
    visual: String.raw`Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects" -Name "VisualFXSetting" -Value 2 -Type DWord -Force`,
    backgroundOff: String.raw`New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Force | Out-Null
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Name "GlobalUserDisabled" -Value 1 -Type DWord -Force`,
    throttlingOff: String.raw`New-Item -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Force | Out-Null
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Name "PowerThrottlingOff" -Value 1 -Type DWord -Force`,
    dvrOff: String.raw`New-Item -Path "HKCU:\System\GameConfigStore" -Force | Out-Null
Set-ItemProperty -Path "HKCU:\System\GameConfigStore" -Name "GameDVR_Enabled" -Value 0 -Type DWord -Force
New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Force | Out-Null
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Name "AppCaptureEnabled" -Value 0 -Type DWord -Force`,
    hagsOn: String.raw`Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers" -Name "HwSchMode" -Value 2 -Type DWord -Force`,
    networkTweaks: String.raw`$mm = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
Set-ItemProperty -Path $mm -Name "NetworkThrottlingIndex" -Value 0xffffffff -Type DWord -Force
Set-ItemProperty -Path $mm -Name "SystemResponsiveness" -Value 0 -Type DWord -Force
$games = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games"
Set-ItemProperty -Path $games -Name "GPU Priority" -Value 8 -Type DWord -Force
Set-ItemProperty -Path $games -Name "Priority" -Value 6 -Type DWord -Force
Set-ItemProperty -Path $games -Name "Scheduling Category" -Value "High" -Type String -Force`,
    mouseOff: String.raw`Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseSpeed" -Value "0" -Type String -Force
Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold1" -Value "0" -Type String -Force
Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold2" -Value "0" -Type String -Force`,
    sysmainOff: String.raw`Stop-Service -Name "SysMain" -Force -ErrorAction SilentlyContinue
Set-Service -Name "SysMain" -StartupType Disabled`,
    restorePower: String.raw`powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
powercfg -h on`,
    restoreVisual: String.raw`Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects" -Name "VisualFXSetting" -Value 0 -Type DWord -Force`,
    restoreBackground: String.raw`Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Name "GlobalUserDisabled" -Value 0 -Type DWord -Force`,
    restoreThrottling: String.raw`Remove-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Name "PowerThrottlingOff" -ErrorAction SilentlyContinue`,
    restoreDvr: String.raw`Set-ItemProperty -Path "HKCU:\System\GameConfigStore" -Name "GameDVR_Enabled" -Value 1 -Type DWord -Force
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Name "AppCaptureEnabled" -Value 1 -Type DWord -Force`,
    restoreHags: String.raw`Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers" -Name "HwSchMode" -Value 1 -Type DWord -Force`,
    restoreMultimedia: String.raw`$mm = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
Set-ItemProperty -Path $mm -Name "NetworkThrottlingIndex" -Value 10 -Type DWord -Force
Set-ItemProperty -Path $mm -Name "SystemResponsiveness" -Value 20 -Type DWord -Force
$games = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games"
Set-ItemProperty -Path $games -Name "GPU Priority" -Value 8 -Type DWord -Force
Set-ItemProperty -Path $games -Name "Priority" -Value 2 -Type DWord -Force
Set-ItemProperty -Path $games -Name "Scheduling Category" -Value "Medium" -Type String -Force`,
    restoreMouse: String.raw`Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseSpeed" -Value "1" -Type String -Force
Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold1" -Value "6" -Type String -Force
Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold2" -Value "10" -Type String -Force`,
    restoreSysmain: String.raw`Set-Service -Name "SysMain" -StartupType Automatic
Start-Service -Name "SysMain"`,
    networkReset: String.raw`netsh winsock reset
netsh int ip reset
ipconfig /release
ipconfig /renew
ipconfig /flushdns`,
    repair: String.raw`DISM /Online /Cleanup-Image /RestoreHealth
sfc /scannow`,
    topRam: String.raw`Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 10 Name, Id, @{Name="RAM_MB";Expression={[math]::Round($_.WorkingSet64/1MB,1)}}, Path | ConvertTo-Json`,
    startup: String.raw`Get-CimInstance Win32_StartupCommand | Select-Object Name, Command, Location, User | ConvertTo-Json`,
    ping: String.raw`ping 8.8.8.8 -n 20`,
    disk: String.raw`Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{Name="Usado_GB";Expression={[math]::Round($_.Used/1GB,2)}}, @{Name="Livre_GB";Expression={[math]::Round($_.Free/1GB,2)}}`
  };

  // ===== Guia completo de comandos e explicações =====
  const GRUPOS = [
    {
      id: "botoes",
      titulo: "O que cada botão do painel executa",
      descricao: "Cada botão do painel chama o backend C# com uma ação. Veja abaixo a ação, os comandos reais e os cuidados.",
      itens: [
        {
          id: "btn-optimize-all",
          titulo: "Otimizar tudo",
          acao: "optimize-all",
          botao: "Executar Otimizar tudo",
          admin: true,
          reiniciar: true,
          descricao: "Executa a sequência recomendada de limpeza e otimização. Pede permissão de administrador uma única vez (UAC).",
          comandos: [
            CMD.temp, CMD.tempWindows, CMD.prefetch, CMD.updateCache, CMD.d3dCache, CMD.wer, CMD.miniaturas,
            CMD.dns, CMD.trim, CMD.gameMode, CMD.visual, CMD.backgroundOff, CMD.throttlingOff,
            CMD.powerHigh, CMD.dvrOff, CMD.hagsOn, CMD.networkTweaks, CMD.mouseOff
          ],
          aviso: "Não inclui ações irreversíveis ou de risco: Lixeira, desativar hibernação, desativar SysMain, desfragmentar HD, resetar rede, DISM/SFC, WinSxS, Limpeza de Disco e Restaurar padrão. Reinicie o PC depois."
        },
        {
          id: "btn-restore-point",
          titulo: "Criar ponto de restauração",
          acao: "restore-point",
          botao: "Executar ponto de restauração",
          admin: true,
          descricao: "Ativa a Proteção do Sistema no C: e cria um ponto de restauração chamado \"Antes da Otimizacao\".",
          comandos: [CMD.restoreEnable, CMD.restorePoint],
          aviso: "Pede administrador (UAC). O Windows limita a criação de pontos de restauração a um por dia (24h) por padrão."
        },
        {
          id: "btn-clean-temp",
          titulo: "Limpar temporários",
          acao: "clean-temp",
          botao: "Executar limpeza",
          admin: true,
          descricao: "Remove temporários do usuário e do Windows, Prefetch, cache do Windows Update, shaders do DirectX, relatórios de erro e miniaturas.",
          comandos: [CMD.temp, CMD.tempWindows, CMD.prefetch, CMD.updateCache, CMD.d3dCache, CMD.wer, CMD.miniaturas],
          aviso: "Pede administrador (UAC). A Lixeira não é esvaziada por este botão; use a ação Lixeira na seção 2 (irreversível)."
        },
        {
          id: "btn-startup",
          titulo: "Inicialização",
          acao: "startup",
          botao: "Listar inicialização",
          descricao: "Lista os programas que iniciam com o Windows para você identificar o que atrasa o boot. Não desativa nada automaticamente.",
          comandos: [CMD.startup],
          aviso: "Para desativar, use o Gerenciador de Tarefas (Ctrl+Shift+Esc) > aba Inicialização."
        },
        {
          id: "btn-gamer-mode",
          titulo: "Modo Gamer",
          acao: "gamer-mode",
          botao: "Aplicar Modo Gamer",
          admin: true,
          reiniciar: true,
          descricao: "Aplica os ajustes de jogos: Modo de Jogo, desliga Game DVR, ativa HAGS, prioridade de jogos/rede, remove aceleração do mouse, limpa DNS e ativa Alto Desempenho.",
          comandos: [CMD.gameMode, CMD.dvrOff, CMD.hagsOn, CMD.networkTweaks, CMD.mouseOff, CMD.dns, CMD.powerHigh],
          aviso: "Pede administrador (UAC). Reinicie o PC após aplicar. Em GPUs muito antigas o HAGS pode causar instabilidade; use Restaurar padrão para voltar."
        },
        {
          id: "btn-ram-check",
          titulo: "Liberar memória RAM",
          acao: "ram-check",
          botao: "Listar processos",
          descricao: "Mostra os 10 processos que mais consomem RAM agora. Não encerra nada automaticamente.",
          comandos: [CMD.topRam],
          aviso: "Feche os programas desnecessários pelo Gerenciador de Tarefas."
        },
        {
          id: "btn-privacy",
          titulo: "Privacidade",
          acao: "privacy",
          botao: "Aplicar privacidade",
          descricao: "Impede apps da Microsoft Store de rodarem em segundo plano.",
          comandos: [CMD.backgroundOff],
          aviso: "Pode impedir notificações/atualizações em segundo plano de alguns apps da Store. Reversível em Restaurar padrão."
        },
        {
          id: "btn-power",
          titulo: "Plano de energia",
          acao: "power",
          botao: "Ativar Alto Desempenho",
          descricao: "Ativa o plano de energia Alto Desempenho.",
          comandos: [CMD.powerHigh],
          aviso: "Aumenta o consumo de energia; em notebooks pode reduzir a autonomia da bateria."
        }
      ]
    },
    {
      id: "seguranca",
      titulo: "1. Segurança e Backup",
      descricao: "Recomendado antes de otimizar. As ações pedem permissão de administrador (UAC).",
      itens: [
        {
          id: "restore-enable",
          titulo: "Ativar Proteção do Sistema",
          acao: "restore-enable",
          admin: true,
          descricao: "Habilita a criação de pontos de restauração no disco C:.",
          comandos: [CMD.restoreEnable]
        },
        {
          id: "restore-point",
          titulo: "Criar Ponto de Restauração",
          acao: "restore-point",
          admin: true,
          descricao: "Salva um ponto de retorno caso você queira desfazer todas as alterações feitas no sistema.",
          comandos: [CMD.restorePoint],
          aviso: "O Windows cria no máximo um ponto de restauração a cada 24h por padrão."
        }
      ]
    },
    {
      id: "limpeza",
      titulo: "2. Limpeza de Armazenamento",
      descricao: "Funções separadas para liberar espaço em disco com segurança.",
      itens: [
        {
          id: "temp",
          titulo: "Limpar arquivos temporários do usuário (%TEMP%)",
          acao: "temp",
          descricao: "Apaga sobras de instaladores e programas do seu perfil. Arquivos em uso são ignorados com segurança.",
          comandos: [CMD.temp]
        },
        {
          id: "temp-windows",
          titulo: "Limpar arquivos temporários do Windows (C:\\Windows\\Temp)",
          acao: "temp-windows",
          admin: true,
          descricao: "Remove arquivos temporários criados pelo próprio sistema operacional.",
          comandos: [CMD.tempWindows]
        },
        {
          id: "prefetch",
          titulo: "Limpar cache do Prefetch",
          acao: "prefetch",
          admin: true,
          descricao: "Remove dados antigos de pré-carregamento de programas. O Windows recria automaticamente apenas os dos apps mais usados.",
          comandos: [CMD.prefetch]
        },
        {
          id: "update-cache",
          titulo: "Limpar cache do Windows Update (SoftwareDistribution)",
          acao: "update-cache",
          admin: true,
          demorado: true,
          descricao: "Para os serviços de atualização, apaga instaladores já baixados/concluídos (libera bastante espaço) e religa os serviços.",
          comandos: [CMD.updateCache],
          aviso: "Os serviços wuauserv e bits são parados temporariamente e religados no final."
        },
        {
          id: "d3d-cache",
          titulo: "Limpar cache de Shaders do DirectX (D3DSCache)",
          acao: "d3d-cache",
          descricao: "Remove shaders antigos de jogos que podem causar travadinhas (stuttering) após atualizações de driver de vídeo.",
          comandos: [CMD.d3dCache]
        },
        {
          id: "wer",
          titulo: "Limpar logs temporários de relatórios de erro do Windows",
          acao: "wer",
          admin: true,
          descricao: "Apaga relatórios antigos de travamento acumulados pelo Windows Error Reporting.",
          comandos: [CMD.wer]
        },
        {
          id: "lixeira",
          titulo: "Esvaziar a Lixeira de todas as unidades",
          acao: "lixeira",
          perigoso: true,
          descricao: "Esvazia a lixeira diretamente sem pedir confirmação.",
          comandos: [CMD.lixeira],
          aviso: "Irreversível: os arquivos não poderão ser recuperados."
        },
        {
          id: "miniaturas",
          titulo: "Limpar cache de miniaturas e ícones (extra do app)",
          acao: "miniaturas",
          descricao: "Remove os arquivos thumbcache_*.db e iconcache_*.db do Explorer. Os que estiverem em uso são ignorados e recriados pelo Windows.",
          comandos: [CMD.miniaturas]
        },
        {
          id: "winsxs",
          titulo: "Limpar componentes antigos de atualizações do Windows (WinSxS)",
          acao: "winsxs",
          admin: true,
          demorado: true,
          descricao: "Remove versões antigas substituídas de atualizações do Windows (pode demorar alguns minutos, mas é totalmente seguro).",
          comandos: [CMD.winsxs],
          aviso: "Pode demorar vários minutos. Não feche o app durante o processo."
        },
        {
          id: "cleanmgr-set",
          titulo: "Abrir configuração avançada da Limpeza de Disco nativa",
          acao: "cleanmgr-set",
          admin: true,
          demorado: true,
          descricao: "O primeiro comando abre uma janela para marcar tudo que deseja limpar (Miniaturas, Logs, Windows.old, etc) e o segundo executa a limpeza.",
          comandos: [CMD.cleanmgrSet],
          aviso: "Uma janela do Windows será aberta. Marque as opções desejadas e clique em OK; depois use \"Executar limpeza agendada\"."
        },
        {
          id: "cleanmgr-run",
          titulo: "Executar limpeza agendada da Limpeza de Disco",
          acao: "cleanmgr-run",
          admin: true,
          demorado: true,
          descricao: "Executa a limpeza com as opções marcadas anteriormente em cleanmgr /sageset:1.",
          comandos: [CMD.cleanmgrRun]
        },
        {
          id: "hibernate-off",
          titulo: "Desativar Hibernação",
          acao: "hibernate-off",
          admin: true,
          perigoso: true,
          descricao: "Apaga o arquivo hiberfil.sys do disco C:. Em PCs com 16 GB de RAM, libera cerca de 6 a 12 GB imediatamente. (Desativa Hibernação e Inicialização Rápida.)",
          comandos: [CMD.hibernateOff],
          aviso: "Desativa a Hibernação e a Inicialização Rápida. Use \"Restaurar padrão\" para reativar."
        },
        {
          id: "trim",
          titulo: "Otimizar SSD (TRIM)",
          acao: "trim",
          admin: true,
          descricao: "Mantém a velocidade de escrita do SSD informando quais blocos estão vazios.",
          comandos: [CMD.trim]
        },
        {
          id: "defrag",
          titulo: "Desfragmentar HD mecânico (NÃO usar em SSD)",
          acao: "defrag",
          admin: true,
          perigoso: true,
          demorado: true,
          descricao: "Reorganiza arquivos fragmentados em um HD comum (troque D pela letra do seu HD).",
          comandos: [CMD.defrag],
          aviso: "NÃO use em SSD. O comando está fixo para a unidade D:; confirme se D: é realmente um HD mecânico."
        }
      ]
    },
    {
      id: "energia",
      titulo: "3. Planos de Energia",
      descricao: "Gerencie o perfil de energia do Windows.",
      itens: [
        {
          id: "power-list",
          titulo: "Listar planos de energia disponíveis",
          acao: "power-list",
          descricao: "Exibe o nome e o GUID de cada plano de energia instalado no PC e qual está ativo.",
          comandos: [CMD.powerList]
        },
        {
          id: "power-ultimate",
          titulo: "Desbloquear plano \"Desempenho Máximo\" (Ultimate Performance)",
          acao: "power-ultimate",
          admin: true,
          descricao: "Cria o plano oculto de desempenho máximo do Windows. Depois rode \"Listar planos de energia\", copie o GUID gerado e ative com powercfg /setactive <GUID>.",
          comandos: [CMD.powerUltimate],
          aviso: "O plano criado não é ativado automaticamente; copie o GUID mostrado na saída."
        },
        {
          id: "power-high",
          titulo: "Ativar plano \"Alto Desempenho\" (High Performance)",
          acao: "power-high",
          descricao: "Mantém clocks mais altos de CPU e evita economia agressiva em jogos.",
          comandos: [CMD.powerHigh]
        },
        {
          id: "power-balanced",
          titulo: "Ativar plano \"Equilibrado\" (Padrão do Windows)",
          acao: "power-balanced",
          descricao: "Alterna a energia de acordo com o uso real do PC.",
          comandos: [CMD.powerBalanced]
        },
        {
          id: "power-saver",
          titulo: "Ativar plano \"Economia de Energia\" (Baixo consumo)",
          acao: "power-saver",
          descricao: "Reduz o desempenho máximo da CPU para economizar energia e bateria.",
          comandos: [CMD.powerSaver]
        }
      ]
    },
    {
      id: "nivel-baixo",
      titulo: "4. Otimização — Nível Baixo (Leve e Seguro)",
      descricao: "Ajustes leves e seguros para o dia a dia e jogos.",
      itens: [
        {
          id: "game-mode",
          titulo: "Ativar Modo de Jogo do Windows",
          acao: "game-mode",
          descricao: "Prioriza o jogo aberto e reduz interrupções do Windows Update e tarefas em segundo plano durante a partida.",
          comandos: [CMD.gameMode]
        },
        {
          id: "dns",
          titulo: "Limpar cache de DNS",
          acao: "dns",
          descricao: "Apaga endereços DNS antigos salvos em cache, ajudando a corrigir falhas de rota e ping instável.",
          comandos: [CMD.dns]
        },
        {
          id: "trim-baixo",
          titulo: "Executar TRIM no SSD do sistema",
          acao: "trim",
          admin: true,
          descricao: "Manutenção leve para manter o tempo de carregamento de jogos e do Windows estável.",
          comandos: [CMD.trim]
        }
      ]
    },
    {
      id: "nivel-medio",
      titulo: "5. Otimização — Nível Médio (Uso Diário + Games)",
      descricao: "Equilíbrio entre uso diário e desempenho em jogos.",
      itens: [
        {
          id: "visual-effects",
          titulo: "Ajustar efeitos visuais para \"Melhor desempenho\"",
          acao: "visual-effects",
          descricao: "Desativa animações e transparências pesadas do Windows, deixando o sistema mais responsivo.",
          comandos: [CMD.visual]
        },
        {
          id: "background-apps-off",
          titulo: "Desativar aplicativos da Microsoft Store em segundo plano",
          acao: "background-apps-off",
          descricao: "Impede que apps UWP (como Clima, Notícias e Fotos) fiquem consumindo RAM e CPU enquanto você joga.",
          comandos: [CMD.backgroundOff]
        },
        {
          id: "power-throttling-off",
          titulo: "Desativar Power Throttling da CPU",
          acao: "power-throttling-off",
          admin: true,
          descricao: "Impede que o Windows reduza drasticamente o desempenho de processos contínuos e apps em segundo plano.",
          comandos: [CMD.throttlingOff]
        },
        {
          id: "power-high-medio",
          titulo: "Ativar plano de energia \"Alto Desempenho\"",
          acao: "power-high",
          descricao: "Reduz quedas de clock e atrasos de resposta da CPU durante o uso intenso.",
          comandos: [CMD.powerHigh]
        }
      ]
    },
    {
      id: "nivel-alto",
      titulo: "6. Otimização — Nível Alto (Alto Desempenho e Foco Total em Games)",
      descricao: "Reinicie o computador após aplicar as alterações deste nível.",
      itens: [
        {
          id: "game-dvr-off",
          titulo: "Desativar Xbox Game Bar e gravação DVR em segundo plano",
          acao: "game-dvr-off",
          descricao: "Desliga a captura oculta de vídeo do Windows que consome GPU, RAM e causa quedas de 1% low em jogos.",
          comandos: [CMD.dvrOff],
          aviso: "Reinicie o computador após aplicar."
        },
        {
          id: "hags-on",
          titulo: "Ativar Agendamento de GPU Acelerado por Hardware (HAGS)",
          acao: "hags-on",
          admin: true,
          reiniciar: true,
          descricao: "Permite que a própria placa de vídeo gerencie parte do agendamento de memória (necessário para tecnologias como Frame Generation). Se houver instabilidade em GPUs muito antigas, volte para 1.",
          comandos: [CMD.hagsOn],
          aviso: "Requer reinicialização. Em GPUs muito antigas pode causar instabilidade; use \"Restaurar padrão\" para voltar."
        },
        {
          id: "network-games-tweaks",
          titulo: "Desativar limitação de rede (NetworkThrottlingIndex) e reduzir reserva de CPU (SystemResponsiveness)",
          acao: "network-games-tweaks",
          admin: true,
          descricao: "Remove o gargalo artificial de pacotes de rede durante reprodução multimídia e reduz a porcentagem de CPU reservada para tarefas de fundo do Windows.",
          comandos: [CMD.networkTweaks],
          aviso: "Reinicie o computador após aplicar."
        },
        {
          id: "mouse-accel-off",
          titulo: "Desativar aceleração do mouse (movimento 1:1 para FPS)",
          acao: "mouse-accel-off",
          descricao: "Equivale a desmarcar \"Aprimorar precisão do ponteiro\", deixando a mira linear e previsível.",
          comandos: [CMD.mouseOff]
        },
        {
          id: "sysmain-off",
          titulo: "Desativar serviço SysMain (Superfetch) — recomendado apenas para SSD",
          acao: "sysmain-off",
          admin: true,
          perigoso: true,
          descricao: "Desliga o pré-carregamento constante de aplicativos na RAM. (Em HD mecânico, mantenha ativado.)",
          comandos: [CMD.sysmainOff],
          aviso: "Recomendado apenas para SSD. Em HD mecânico, mantenha ativado."
        }
      ]
    },
    {
      id: "restaurar",
      titulo: "7. Restaurar Padrão do Windows (Reversão Completa)",
      descricao: "Reverte os ajustes para os valores de fábrica. Você pode restaurar tudo ou item por item.",
      itens: [
        {
          id: "restore-defaults",
          titulo: "Restaurar tudo para o padrão do Windows",
          acao: "restore-defaults",
          admin: true,
          reiniciar: true,
          perigoso: true,
          descricao: "Executa todas as restaurações abaixo de uma vez: energia, efeitos visuais, apps em segundo plano, Power Throttling, Game Bar/DVR, HAGS, agendamento multimídia, mouse e SysMain.",
          comandos: [
            CMD.restorePower, CMD.restoreVisual, CMD.restoreBackground, CMD.restoreThrottling,
            CMD.restoreDvr, CMD.restoreHags, CMD.restoreMultimedia, CMD.restoreMouse, CMD.restoreSysmain
          ],
          aviso: "Reinicie o computador após executar."
        },
        {
          id: "restore-power",
          titulo: "Restaurar plano de energia Equilibrado e reativar Hibernação",
          acao: "restore-power",
          admin: true,
          descricao: "Volta o gerenciamento de energia e o hiberfil.sys ao comportamento padrão.",
          comandos: [CMD.restorePower]
        },
        {
          id: "restore-visual",
          titulo: "Restaurar efeitos visuais padrão",
          acao: "restore-visual",
          descricao: "Devolve o controle de animações e transparências para o automático do Windows.",
          comandos: [CMD.restoreVisual]
        },
        {
          id: "restore-background",
          titulo: "Reativar aplicativos em segundo plano",
          acao: "restore-background",
          descricao: "Permite novamente que apps da Microsoft Store rodem em segundo plano.",
          comandos: [CMD.restoreBackground]
        },
        {
          id: "restore-throttling",
          titulo: "Restaurar Power Throttling padrão",
          acao: "restore-throttling",
          admin: true,
          descricao: "Remove a chave que bloqueava o limite de energia em processos de fundo.",
          comandos: [CMD.restoreThrottling]
        },
        {
          id: "restore-dvr",
          titulo: "Reativar Xbox Game Bar e gravação DVR",
          acao: "restore-dvr",
          descricao: "Volta a permitir clipes e gravação em segundo plano pelo Windows.",
          comandos: [CMD.restoreDvr]
        },
        {
          id: "restore-hags",
          titulo: "Desativar HAGS / voltar ao valor padrão (1)",
          acao: "restore-hags",
          admin: true,
          descricao: "Desativa o Agendamento de GPU Acelerado por Hardware.",
          comandos: [CMD.restoreHags]
        },
        {
          id: "restore-multimedia",
          titulo: "Restaurar agendamento multimídia e prioridade de jogos padrão",
          acao: "restore-multimedia",
          admin: true,
          descricao: "Volta NetworkThrottlingIndex, SystemResponsiveness e Tasks\\Games para os valores de fábrica.",
          comandos: [CMD.restoreMultimedia]
        },
        {
          id: "restore-mouse",
          titulo: "Restaurar aceleração do mouse padrão",
          acao: "restore-mouse",
          descricao: "Volta o comportamento original do ponteiro no Windows.",
          comandos: [CMD.restoreMouse]
        },
        {
          id: "restore-sysmain",
          titulo: "Reativar serviço SysMain (Superfetch)",
          acao: "restore-sysmain",
          admin: true,
          descricao: "Devolve o serviço para inicialização automática e o inicia.",
          comandos: [CMD.restoreSysmain]
        }
      ]
    },
    {
      id: "extras",
      titulo: "8. Comandos Extras para Games, Rede e Diagnóstico",
      descricao: "Ferramentas de reparo e diagnóstico. Alguns comandos podem demorar ou exigir reinicialização.",
      itens: [
        {
          id: "network-reset",
          titulo: "Resetar pilha de rede completa (Winsock + TCP/IP + IP)",
          acao: "network-reset",
          admin: true,
          reiniciar: true,
          perigoso: true,
          descricao: "Corrige perda de pacotes, ping instável e erros de conexão em jogos online. Reinicie o PC após rodar.",
          comandos: [CMD.networkReset],
          aviso: "A rede será desconectada e reconectada durante o processo (ipconfig /release e /renew). Reinicie o PC depois."
        },
        {
          id: "repair-system",
          titulo: "Reparar arquivos corrompidos do sistema (DISM + SFC)",
          acao: "repair-system",
          admin: true,
          demorado: true,
          perigoso: true,
          descricao: "Verifica e substitui arquivos/DLLs danificadas do Windows que podem causar crash em jogos ou erros de anti-cheat.",
          comandos: [CMD.repair],
          aviso: "Pode demorar de 10 a 30 minutos. Não feche o app durante o processo."
        },
        {
          id: "top-ram",
          titulo: "Listar os 10 processos que mais consomem RAM agora",
          acao: "top-ram",
          descricao: "Ajuda a identificar programas pesados abertos antes de iniciar uma partida.",
          comandos: [CMD.topRam]
        },
        {
          id: "startup-list",
          titulo: "Listar todos os programas que iniciam junto com o Windows",
          acao: "startup-list",
          descricao: "Mostra o que está atrasando a inicialização sem precisar abrir o Gerenciador de Tarefas.",
          comandos: [CMD.startup]
        },
        {
          id: "ping-test",
          titulo: "Testar ping e perda de pacotes (20 disparos)",
          acao: "ping-test",
          descricao: "Faz um teste rápido de estabilidade e latência antes de entrar em partidas competitivas.",
          comandos: [CMD.ping]
        },
        {
          id: "disk-usage",
          titulo: "Ver uso atual de disco e espaço livre",
          acao: "disk-usage",
          descricao: "Mostra rapidamente o espaço usado e disponível em cada partição.",
          comandos: [CMD.disk]
        }
      ]
    }
  ];

  // ===== Exemplos práticos exibidos nos cartões e no guia =====
  const EXEMPLOS = {
    "btn-optimize-all": "PC novo ou sem manutenção há meses: aplica o pacote recomendado de limpeza e otimização de uma vez.",
    "btn-restore-point": "Antes de testar otimizações de nível alto, crie um ponto para poder voltar pelo Windows.",
    "btn-clean-temp": "Quer limpar vários caches de uma vez. Se quiser limpar só a Lixeira ou só os temporários, use a aba Limpeza de disco.",
    "btn-startup": "O PC demora para ligar: descubra quais programas abrem junto com o Windows.",
    "btn-gamer-mode": "Você joga e quer um pacote pronto de ajustes de jogos; reinicie depois para aplicar HAGS e agendamento.",
    "btn-ram-check": "Antes de abrir um jogo pesado, veja quais programas estão consumindo mais RAM.",
    "btn-privacy": "Enquanto joga, impede que apps da Microsoft Store fiquem rodando em segundo plano.",
    "btn-power": "PC na tomada: mantém clocks mais altos de CPU para jogos e tarefas pesadas.",
    "temp": "Depois de instalar ou atualizar programas, sobram arquivos em %TEMP%. Limpar só isso é seguro e não mexe na Lixeira nem em documentos.",
    "temp-windows": "O Windows acumula logs e sobras de instalação em C:\\Windows\\Temp. Pede administrador e não apaga arquivos pessoais.",
    "prefetch": "Boot ou abertura de programas lenta por acúmulo antigo de pré-carregamento: o Windows recria só o que é usado.",
    "update-cache": "Disco C: cheio após muitas atualizações: apaga só os instaladores já baixados em SoftwareDistribution\\Download e religa o Windows Update.",
    "d3d-cache": "Depois de atualizar o driver de vídeo, alguns jogos ficam com stutter; limpar o cache de shaders faz o jogo recriá-los.",
    "wer": "Relatórios antigos de travamentos acumulam centenas de MB em ProgramData; limpar só o WER não afeta programas.",
    "lixeira": "Você quer liberar espaço rápido e não precisa recuperar nada da Lixeira. Como é irreversível, o app pede confirmação.",
    "miniaturas": "Miniaturas desatualizadas ou corrompidas no Explorer; o Windows recria o cache conforme você navega nas pastas.",
    "winsxs": "Após várias atualizações grandes do Windows, reduz o tamanho da pasta WinSxS sem remover a capacidade de desfazer atualizações recentes.",
    "cleanmgr-set": "Você quer escolher manualmente itens como Windows.old, logs e miniaturas. Primeiro marque as opções aqui; depois execute a limpeza agendada.",
    "cleanmgr-run": "Depois de marcar as opções em \"Configurar Limpeza de Disco\", rode este botão para aplicar a limpeza escolhida.",
    "hibernate-off": "Notebook com SSD e 16 GB de RAM em que você não usa hibernação e quer liberar ~6–12 GB do hiberfil.sys. Reative em Restaurar padrão se usar.",
    "trim": "Manutenção periódica do SSD para manter a velocidade de escrita; não apaga arquivos nem formata nada.",
    "defrag": "HD mecânico antigo com muitos arquivos fragmentados. Em SSD não use; confira se a letra D: é realmente o seu HD.",
    "restore-enable": "Antes de mexer em otimizações, ative a Proteção do Sistema para permitir um ponto de restauração no C:.",
    "restore-point": "Crie um ponto antes de aplicar otimizações de nível alto para poder voltar depois pelo Windows.",
    "power-list": "Você quer saber qual plano de energia está ativo ou copiar o GUID de um plano criado.",
    "power-ultimate": "Você quer o plano oculto de Desempenho Máximo; depois copie o GUID da saída e ative com powercfg /setactive <GUID>.",
    "power-high": "PC ligado à tomada: evita quedas de clock da CPU durante jogos e tarefas pesadas.",
    "power-balanced": "Voltar ao equilíbrio entre desempenho e consumo após testar outro plano.",
    "power-saver": "Notebook longe da tomada e tarefas leves: reduz o desempenho máximo para economizar bateria.",
    "game-mode": "Ao abrir um jogo, o Windows prioriza o jogo e reduz interrupções do Windows Update e tarefas em segundo plano.",
    "dns": "Sites ou jogos online com falha de rota ou ping instável: limpa só o cache de DNS, sem alterar servidores DNS.",
    "trim-baixo": "Manutenção leve para manter o carregamento de jogos e do Windows estável.",
    "visual-effects": "Em PCs mais fracos, menus e janelas ficam mais responsivos; você perde animações e transparências.",
    "background-apps-off": "Enquanto joga, Clima, Notícias e Fotos não ficam consumindo RAM e CPU em segundo plano.",
    "power-throttling-off": "Evita que o Windows reduza o desempenho de processos contínuos em segundo plano; útil para jogos e compilações.",
    "power-high-medio": "Reduz atrasos de resposta da CPU durante uso intenso; aumenta um pouco o consumo de energia.",
    "game-dvr-off": "Você não grava clipes com Xbox Game Bar e quer liberar GPU e RAM usadas pela gravação em segundo plano.",
    "hags-on": "GPU compatível com Frame Generation pede HAGS ativado; reinicie após aplicar. Em GPU antiga, teste e reverta se houver instabilidade.",
    "network-games-tweaks": "Em jogos online, remove a limitação artificial de rede e reduz a CPU reservada a tarefas de fundo. Reinicie depois.",
    "mouse-accel-off": "Em FPS, a mira fica linear e previsível (movimento 1:1). Se preferir o comportamento padrão, use Restaurar mouse.",
    "sysmain-off": "Em SSD, evita o pré-carregamento constante na RAM. Em HD mecânico, mantenha ativado.",
    "restore-defaults": "Você testou os ajustes e quer voltar tudo ao padrão do Windows de uma vez. Reinicie depois.",
    "restore-power": "Voltar ao plano Equilibrado e reativar a hibernação/Inicialização Rápida.",
    "restore-visual": "Devolver animações e transparências ao controle automático do Windows.",
    "restore-background": "Permitir que apps da Microsoft Store voltem a rodar em segundo plano.",
    "restore-throttling": "Remover o bloqueio do Power Throttling e voltar ao comportamento padrão.",
    "restore-dvr": "Voltar a gravar clipes com Xbox Game Bar.",
    "restore-hags": "Se um jogo ou driver ficou instável após ativar HAGS, volte ao valor padrão 1.",
    "restore-multimedia": "Voltar NetworkThrottlingIndex, SystemResponsiveness e prioridade de jogos aos valores de fábrica.",
    "restore-mouse": "Voltar a aceleração do ponteiro padrão do Windows.",
    "restore-sysmain": "Reativar o SysMain em HD mecânico ou após testes em SSD.",
    "network-reset": "Perda de pacotes, ping instável ou erros de conexão em jogos online. A rede cai por alguns segundos; reinicie depois.",
    "repair-system": "Jogos com crash ou anti-cheat reclamando de DLLs: verifica e repara arquivos do Windows. Pode demorar.",
    "top-ram": "Antes de abrir um jogo, veja quais programas estão consumindo mais RAM e feche os desnecessários.",
    "startup-list": "O PC demora para iniciar: veja a lista e desative apps desnecessários no Gerenciador de Tarefas.",
    "ping-test": "Antes de entrar em partida competitiva, teste latência e perda de pacotes para 8.8.8.8.",
    "disk-usage": "Veja rapidamente quanto espaço livre resta em C: e D: antes de decidir o que limpar."
  };

  for (const grupo of GRUPOS) {
    for (const item of grupo.itens) {
      if (EXEMPLOS[item.id]) item.exemplo = EXEMPLOS[item.id];
    }
  }

  // ===== Índices auxiliares =====
  const TITULOS_ACAO = new Map();
  const ADMIN_ACOES = new Set();
  const REINICIAR_ACOES = new Set();

  for (const grupo of GRUPOS) {
    for (const item of grupo.itens) {
      if (item.acao) {
        if (!TITULOS_ACAO.has(item.acao)) TITULOS_ACAO.set(item.acao, item.titulo);
        if (item.admin) ADMIN_ACOES.add(item.acao);
        if (item.reiniciar) REINICIAR_ACOES.add(item.acao);
      }
    }
  }

  const DIAGNOSTICOS = new Set([
    "startup", "startup-list", "ram-check", "top-ram", "power-list", "ping-test", "disk-usage", "power-ultimate"
  ]);

  const SEMPRE_MODAL = new Set(["optimize-all", "restore-defaults", "restore-point", "repair-system", "winsxs", "network-reset"]);

  // ===== Confirmações para ações de risco =====
  const CONFIRMACOES = {
    "optimize-all": {
      titulo: "Otimizar tudo",
      mensagem: "Serão aplicadas as otimizações recomendadas em sequência. Será solicitado administrador (UAC) uma vez.",
      avisos: [
        "Limpeza: temporários, miniaturas, Prefetch, cache do Windows Update, shaders e relatórios de erro.",
        "DNS, TRIM no SSD C:, Modo de Jogo, efeitos visuais e apps em segundo plano.",
        "Power Throttling, plano Alto Desempenho, Game DVR, HAGS, prioridade de jogos/rede e aceleração do mouse.",
        "Não inclui: Lixeira, hibernação, SysMain, desfragmentação, reset de rede, DISM/SFC, WinSxS, Limpeza de Disco e Restaurar padrão.",
        "Reinicie o computador depois."
      ],
      confirmar: "Otimizar agora"
    },
    "gamer-mode": {
      titulo: "Modo Gamer",
      mensagem: "Aplica os ajustes de desempenho para jogos.",
      avisos: [
        "Pede administrador (UAC).",
        "Inclui Modo de Jogo, Game DVR desativado, HAGS, prioridade de jogos/rede, mouse 1:1, limpeza de DNS e Alto Desempenho.",
        "Reinicie o PC após aplicar. Em GPUs antigas o HAGS pode causar instabilidade."
      ],
      confirmar: "Aplicar Modo Gamer"
    },
    "restore-point": {
      titulo: "Criar ponto de restauração",
      mensagem: "Ativa a Proteção do Sistema no C: e cria um ponto de restauração.",
      avisos: [
        "Pede administrador (UAC).",
        "O Windows cria no máximo um ponto de restauração a cada 24h por padrão."
      ],
      confirmar: "Criar ponto"
    },
    "lixeira": {
      titulo: "Esvaziar a Lixeira",
      mensagem: "Esvaziar a Lixeira de todas as unidades?",
      avisos: ["Ação irreversível: os arquivos não poderão ser recuperados."],
      confirmar: "Esvaziar Lixeira",
      perigoso: true
    },
    "hibernate-off": {
      titulo: "Desativar Hibernação",
      mensagem: "Desativar a hibernação do Windows?",
      avisos: [
        "Apaga o hiberfil.sys e libera espaço equivalente à RAM.",
        "Desativa Hibernação e Inicialização Rápida.",
        "Pode ser revertido em Restaurar padrão > Restaurar energia e hibernação."
      ],
      confirmar: "Desativar",
      perigoso: true
    },
    "defrag": {
      titulo: "Desfragmentar HD (D:)",
      mensagem: "Executar a desfragmentação no volume D:?",
      avisos: [
        "NÃO use em SSD — apenas em HD mecânico.",
        "O comando está fixo para a letra D:. Confirme se D: é realmente o seu HD.",
        "Pode demorar bastante."
      ],
      confirmar: "Desfragmentar",
      perigoso: true
    },
    "sysmain-off": {
      titulo: "Desativar SysMain (Superfetch)",
      mensagem: "Desativar o serviço SysMain?",
      avisos: ["Recomendado apenas para SSD. Em HD mecânico, mantenha ativado."],
      confirmar: "Desativar SysMain",
      perigoso: true
    },
    "network-reset": {
      titulo: "Resetar pilha de rede",
      mensagem: "Resetar Winsock, TCP/IP e IP agora?",
      avisos: [
        "A rede será desconectada e reconectada (ipconfig /release e /renew).",
        "Pode ser necessário reconectar ao Wi-Fi.",
        "Reinicie o computador após executar."
      ],
      confirmar: "Resetar rede",
      perigoso: true
    },
    "repair-system": {
      titulo: "Reparar arquivos do sistema",
      mensagem: "Executar DISM /RestoreHealth e SFC /scannow?",
      avisos: [
        "Pode demorar de 10 a 30 minutos.",
        "Pede administrador (UAC). Não feche o app durante o processo."
      ],
      confirmar: "Reparar sistema",
      perigoso: true
    },
    "winsxs": {
      titulo: "Limpar WinSxS",
      mensagem: "Remover componentes antigos de atualizações do Windows?",
      avisos: ["Pode demorar vários minutos.", "Pede administrador (UAC)."],
      confirmar: "Limpar WinSxS"
    },
    "cleanmgr-set": {
      titulo: "Configurar Limpeza de Disco",
      mensagem: "Abrir a configuração avançada da Limpeza de Disco?",
      avisos: [
        "Uma janela do Windows será aberta. Marque as opções desejadas e clique em OK.",
        "Depois use \"Executar limpeza agendada\"."
      ],
      confirmar: "Abrir janela"
    },
    "cleanmgr-run": {
      titulo: "Executar Limpeza de Disco",
      mensagem: "Executar a limpeza agendada da Limpeza de Disco?",
      avisos: ["Usa as opções marcadas em cleanmgr /sageset:1.", "Pede administrador (UAC)."],
      confirmar: "Executar limpeza"
    },
    "restore-defaults": {
      titulo: "Restaurar padrão do Windows",
      mensagem: "Reverter todos os ajustes para o padrão do Windows?",
      avisos: [
        "Restaura energia, efeitos visuais, apps em segundo plano, Power Throttling, Game Bar/DVR, HAGS, agendamento multimídia, mouse e SysMain.",
        "Reativa a hibernação.",
        "Reinicie o computador após executar."
      ],
      confirmar: "Restaurar padrão",
      perigoso: true
    }
  };

  // ===== Progresso das otimizações (saúde do PC) =====
  const STORAGE_KEY = "deblooy.aplicadas.v1";
  const RECOMENDADAS = [
    "clean-temp", "dns", "trim", "game-mode", "visual-effects", "background-apps-off",
    "power-throttling-off", "power-high", "game-dvr-off", "hags-on", "network-games-tweaks", "mouse-accel-off"
  ];

  const APLICADAS_MAP = {
    "clean-temp": ["clean-temp"],
    "gamer-mode": ["game-mode", "game-dvr-off", "hags-on", "network-games-tweaks", "mouse-accel-off", "dns", "power-high"],
    "privacy": ["background-apps-off"],
    "power": ["power-high"],
    "optimize-all": [...RECOMENDADAS]
  };
  for (const acao of RECOMENDADAS) {
    if (!APLICADAS_MAP[acao]) APLICADAS_MAP[acao] = [acao];
  }

  const RESTAURAR_MAP = {
    "restore-defaults": "*",
    "restore-power": ["power-high"],
    "restore-visual": ["visual-effects"],
    "restore-background": ["background-apps-off"],
    "restore-throttling": ["power-throttling-off"],
    "restore-dvr": ["game-dvr-off"],
    "restore-hags": ["hags-on"],
    "restore-multimedia": ["network-games-tweaks"],
    "restore-mouse": ["mouse-accel-off"]
  };

  let aplicadas = carregarAplicadas();

  function carregarAplicadas() {
    try {
      const salvo = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return new Set(Array.isArray(salvo) ? salvo : []);
    } catch {
      return new Set();
    }
  }

  function salvarAplicadas() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...aplicadas]));
    } catch {
      // armazenamento indisponível: ignora
    }
  }

  function marcarAplicadas(acao) {
    if (RESTAURAR_MAP[acao] === "*") {
      aplicadas.clear();
    } else if (RESTAURAR_MAP[acao]) {
      for (const item of RESTAURAR_MAP[acao]) aplicadas.delete(item);
    } else if (APLICADAS_MAP[acao]) {
      for (const item of APLICADAS_MAP[acao]) aplicadas.add(item);
    } else {
      return;
    }
    salvarAplicadas();
  }

  // ===== Elementos da interface =====
  const guide = document.getElementById("guide");
  const guideNav = document.getElementById("guide-nav");
  const guideContent = document.getElementById("guide-content");
  const tabGuide = document.getElementById("tab-guide");
  const guideClose = document.getElementById("guide-close");
  const tabs = document.querySelectorAll(".tab[data-view]");
  const views = document.querySelectorAll(".view");
  const cleanGrid = document.getElementById("clean-grid");
  const optimizeFilters = document.getElementById("optimize-filters");
  const optimizeContent = document.getElementById("optimize-content");
  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalFooter = document.getElementById("modal-footer");
  const modalClose = document.getElementById("modal-close");
  const toast = document.getElementById("toast");
  const expertToggle = document.getElementById("expert-toggle");
  const expertToggleText = document.getElementById("expert-toggle-text");

  const gaugeBar = document.getElementById("gauge-bar");
  const gaugeCirc = 2 * Math.PI * gaugeBar.r.baseVal.value;
  gaugeBar.style.strokeDasharray = `${gaugeCirc}`;
  gaugeBar.style.strokeDashoffset = `${gaugeCirc}`;

  let ultimoStats = { cpu: null, ram: null, disco: null, temperatura: null };
  let executando = false;
  let confirmResolver = null;
  let toastTimer = null;

  // ===== Modo expert =====
  const EXPERT_KEY = "deblooy.expert.v1";
  let modoExpert = false;

  function carregarModoExpert() {
    try {
      modoExpert = localStorage.getItem(EXPERT_KEY) === "1";
    } catch {
      modoExpert = false;
    }
  }

  function aplicarModoExpert() {
    document.body.classList.toggle("expert-mode", modoExpert);
    if (expertToggle) {
      expertToggle.setAttribute("aria-pressed", String(modoExpert));
      expertToggle.title = modoExpert
        ? "Modo expert ativado: comandos e saídas técnicas visíveis"
        : "Ative para ver os comandos de terminal executados por cada ação";
    }
    if (expertToggleText) {
      expertToggleText.textContent = modoExpert ? "Modo expert: ON" : "Modo expert";
    }
  }

  function alternarModoExpert() {
    modoExpert = !modoExpert;
    try {
      localStorage.setItem(EXPERT_KEY, modoExpert ? "1" : "0");
    } catch {
      // armazenamento indisponível: mantém em memória
    }
    aplicarModoExpert();
    mostrarToast(
      modoExpert
        ? "Modo expert ativado: os comandos de terminal agora ficam visíveis."
        : "Modo expert desativado: os comandos de terminal foram ocultados.",
      "ok"
    );
  }

  function comandosDaAcao(acao) {
    const vistos = new Set();
    const lista = [];
    for (const grupo of GRUPOS) {
      for (const item of grupo.itens) {
        if (item.acao !== acao) continue;
        const comandos = Array.isArray(item.comandos) ? item.comandos : [item.comandos];
        for (const cmd of comandos) {
          if (cmd && !vistos.has(cmd)) {
            vistos.add(cmd);
            lista.push(cmd);
          }
        }
      }
    }
    return lista;
  }

  // ===== Guia =====
  function renderizarGuia() {
    const dicaExpert = document.createElement("div");
    dicaExpert.className = "expert-hint";
    dicaExpert.textContent = "Os comandos de terminal estão ocultos. Ative o Modo expert no topo da janela para ver os comandos executados por cada ação.";
    guideContent.appendChild(dicaExpert);

    for (const grupo of GRUPOS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "nav-chip";
      chip.textContent = grupo.titulo.replace(/^\d+\.\s*/, "");
      chip.addEventListener("click", () => {
        const secao = document.getElementById(`guide-group-${grupo.id}`);
        if (secao) secao.scrollIntoView({ block: "start", behavior: "smooth" });
      });
      guideNav.appendChild(chip);

      const secao = document.createElement("section");
      secao.className = "guide-group";
      secao.id = `guide-group-${grupo.id}`;

      const titulo = document.createElement("h3");
      titulo.textContent = grupo.titulo;
      secao.appendChild(titulo);

      if (grupo.descricao) {
        const desc = document.createElement("p");
        desc.className = "group-desc";
        desc.textContent = grupo.descricao;
        secao.appendChild(desc);
      }

      for (const item of grupo.itens) {
        secao.appendChild(criarItemGuia(item));
      }

      guideContent.appendChild(secao);
    }
  }

  function criarItemGuia(item) {
    const article = document.createElement("article");
    article.className = "guide-item";
    article.id = `guide-item-${item.id}`;

    const head = document.createElement("div");
    head.className = "guide-item-head";

    const titulo = document.createElement("h4");
    titulo.textContent = item.titulo;
    head.appendChild(titulo);

    const badges = document.createElement("div");
    badges.className = "badges";

    if (item.admin) badges.appendChild(criarBadge("Administrador (UAC)", "admin"));
    if (item.reiniciar) badges.appendChild(criarBadge("Reiniciar após", "restart"));
    if (item.demorado) badges.appendChild(criarBadge("Pode demorar", ""));
    if (item.perigoso) badges.appendChild(criarBadge("Atenção", "danger"));

    head.appendChild(badges);
    article.appendChild(head);

    const desc = document.createElement("p");
    desc.textContent = item.descricao;
    article.appendChild(desc);

    if (item.exemplo) {
      const exemplo = document.createElement("div");
      exemplo.className = "guide-example";
      const rotulo = document.createElement("strong");
      rotulo.textContent = "Exemplo: ";
      exemplo.appendChild(rotulo);
      exemplo.appendChild(document.createTextNode(item.exemplo));
      article.appendChild(exemplo);
    }

    const comandos = Array.isArray(item.comandos) ? item.comandos : [item.comandos];
    if (comandos.length) {
      const pre = document.createElement("pre");
      pre.className = "command-only";
      const code = document.createElement("code");
      code.textContent = comandos.filter(Boolean).join("\n\n");
      pre.appendChild(code);
      article.appendChild(pre);
    }

    if (item.aviso) {
      const aviso = document.createElement("div");
      aviso.className = "guide-warning";
      aviso.textContent = `Atenção: ${item.aviso}`;
      article.appendChild(aviso);
    }

    if (item.acao) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline";
      btn.dataset.action = item.acao;
      btn.textContent = item.botao || "Executar";
      article.appendChild(btn);
    }

    return article;
  }

  function criarBadge(texto, classe) {
    const span = document.createElement("span");
    span.className = `badge ${classe}`.trim();
    span.textContent = texto;
    return span;
  }

  function abrirGuia(ancora) {
    guide.classList.remove("hidden");
    if (tabGuide) tabGuide.classList.add("is-open");
    if (ancora) {
      const alvo = document.getElementById(`guide-item-${ancora}`);
      if (alvo) {
        window.setTimeout(() => {
          alvo.scrollIntoView({ block: "start", behavior: "instant" });
          alvo.classList.add("flash");
          window.setTimeout(() => alvo.classList.remove("flash"), 1600);
        }, 30);
      }
    } else {
      guideContent.scrollTop = 0;
    }
  }

  function fecharGuia() {
    guide.classList.add("hidden");
    if (tabGuide) tabGuide.classList.remove("is-open");
  }

  // ===== Abas e cartões de ações individuais =====
  function ativarView(nome) {
    for (const tab of tabs) {
      tab.classList.toggle("is-active", tab.dataset.view === nome);
    }
    for (const view of views) {
      view.classList.toggle("is-active", view.id === `view-${nome}`);
    }
  }

  function grupoPorId(id) {
    return GRUPOS.find((grupo) => grupo.id === id);
  }

  function criarCartaoAcao(item, rotuloPadrao) {
    const article = document.createElement("article");
    article.className = "action-card";
    article.dataset.cardAction = item.acao || "";
    article.dataset.cardItem = item.id;

    const head = document.createElement("div");
    head.className = "guide-item-head";

    const titulo = document.createElement("h3");
    titulo.textContent = item.titulo;
    head.appendChild(titulo);

    const badges = document.createElement("div");
    badges.className = "badges";
    if (item.admin) badges.appendChild(criarBadge("UAC", "admin"));
    if (item.reiniciar) badges.appendChild(criarBadge("Reiniciar após", "restart"));
    if (item.demorado) badges.appendChild(criarBadge("Pode demorar", ""));
    if (item.perigoso) badges.appendChild(criarBadge("Atenção", "danger"));
    head.appendChild(badges);
    article.appendChild(head);

    if (item.exemplo) {
      const exemplo = document.createElement("div");
      exemplo.className = "action-example";
      const rotulo = document.createElement("strong");
      rotulo.textContent = "Exemplo: ";
      exemplo.appendChild(rotulo);
      exemplo.appendChild(document.createTextNode(item.exemplo));
      article.appendChild(exemplo);
    }

    const desc = document.createElement("p");
    desc.textContent = item.descricao;
    article.appendChild(desc);

    const comandos = Array.isArray(item.comandos) ? item.comandos : [item.comandos];
    if (comandos.length) {
      const details = document.createElement("details");
      details.className = "command-only";
      const summary = document.createElement("summary");
      summary.textContent = "Ver comando executado no terminal";
      details.appendChild(summary);
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = comandos.filter(Boolean).join("\n\n");
      pre.appendChild(code);
      details.appendChild(pre);
      article.appendChild(details);
    }

    if (item.aviso) {
      const aviso = document.createElement("div");
      aviso.className = "guide-warning";
      aviso.textContent = `Atenção: ${item.aviso}`;
      article.appendChild(aviso);
    }

    const footer = document.createElement("div");
    footer.className = "action-footer";

    if (item.acao) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline";
      btn.dataset.action = item.acao;
      btn.textContent = item.botao || rotuloPadrao || "Executar";
      footer.appendChild(btn);

      if (APLICADAS_MAP[item.acao]) {
        const tag = document.createElement("span");
        tag.className = "applied-tag hidden";
        tag.dataset.appliedFor = item.acao;
        tag.textContent = "Aplicado";
        footer.appendChild(tag);
      }
    }

    article.appendChild(footer);
    return article;
  }

  function renderizarLimpeza() {
    if (!cleanGrid) return;
    const grupo = grupoPorId("limpeza");
    if (!grupo) return;
    for (const item of grupo.itens) {
      cleanGrid.appendChild(criarCartaoAcao(item, item.acao === "lixeira" ? "Esvaziar Lixeira" : "Limpar agora"));
    }
    atualizarCartoesAplicados();
  }

  const OPTIMIZE_GROUPS = [
    { id: "nivel-baixo", filtro: "baixo" },
    { id: "nivel-medio", filtro: "medio" },
    { id: "nivel-alto", filtro: "alto" },
    { id: "energia", filtro: "energia" },
    { id: "restaurar", filtro: "restaurar" },
    { id: "extras", filtro: "extras" }
  ];

  const OPTIMIZE_FILTROS = [
    { id: "todos", rotulo: "Todos" },
    { id: "baixo", rotulo: "Nível baixo" },
    { id: "medio", rotulo: "Nível médio" },
    { id: "alto", rotulo: "Nível alto" },
    { id: "energia", rotulo: "Energia" },
    { id: "restaurar", rotulo: "Restaurar padrão" },
    { id: "extras", rotulo: "Diagnóstico e reparo" }
  ];

  function rotuloOtimizacao(item, grupoId) {
    if (grupoId === "restaurar") return "Restaurar";
    if (grupoId === "extras") {
      return ["top-ram", "startup-list", "ping-test", "disk-usage"].includes(item.acao) ? "Verificar" : "Executar";
    }
    if (grupoId === "energia") {
      return item.acao === "power-list" ? "Listar" : "Ativar";
    }
    return "Aplicar";
  }

  function renderizarOtimizacoes(filtro = "todos") {
    if (!optimizeContent || !optimizeFilters) return;

    optimizeFilters.innerHTML = "";
    for (const f of OPTIMIZE_FILTROS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `filter-chip${f.id === filtro ? " is-active" : ""}`.trim();
      chip.textContent = f.rotulo;
      chip.addEventListener("click", () => renderizarOtimizacoes(f.id));
      optimizeFilters.appendChild(chip);
    }

    optimizeContent.innerHTML = "";
    for (const cfg of OPTIMIZE_GROUPS) {
      if (filtro !== "todos" && filtro !== cfg.filtro) continue;
      const grupo = grupoPorId(cfg.id);
      if (!grupo) continue;

      const secao = document.createElement("section");
      secao.className = "optimize-group";
      secao.id = `opt-group-${grupo.id}`;

      const titulo = document.createElement("h3");
      titulo.textContent = grupo.titulo;
      secao.appendChild(titulo);

      if (grupo.descricao) {
        const desc = document.createElement("p");
        desc.className = "group-desc";
        desc.textContent = grupo.descricao;
        secao.appendChild(desc);
      }

      const grid = document.createElement("div");
      grid.className = "action-grid";
      for (const item of grupo.itens) {
        grid.appendChild(criarCartaoAcao(item, rotuloOtimizacao(item, cfg.id)));
      }
      secao.appendChild(grid);
      optimizeContent.appendChild(secao);
    }

    atualizarCartoesAplicados();
  }

  function atualizarCartoesAplicados() {
    document.querySelectorAll("[data-applied-for]").forEach((tag) => {
      const acao = tag.dataset.appliedFor;
      const itens = APLICADAS_MAP[acao] || [];
      const aplicado = itens.some((a) => aplicadas.has(a));
      tag.classList.toggle("hidden", !aplicado);
      const card = tag.closest(".action-card");
      if (card) card.classList.toggle("is-applied", aplicado);
    });
  }

  // ===== Modal =====
  function fecharModal(resultado = false) {
    modal.classList.add("hidden");
    modalClose.style.display = "";
    if (confirmResolver) {
      const resolver = confirmResolver;
      confirmResolver = null;
      resolver(resultado);
    }
  }

  function criarBotao(texto, classe, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = classe;
    btn.textContent = texto;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function abrirConfirmacao(acao) {
    const conf = CONFIRMACOES[acao];
    if (!conf) return Promise.resolve(true);

    return new Promise((resolve) => {
      confirmResolver = resolve;
      modalTitle.textContent = conf.titulo;
      modalBody.innerHTML = "";

      const p = document.createElement("p");
      p.className = "modal-text";
      p.textContent = conf.mensagem;
      modalBody.appendChild(p);

      if (conf.avisos && conf.avisos.length) {
        const ul = document.createElement("ul");
        ul.className = "modal-warnings";
        for (const aviso of conf.avisos) {
          const li = document.createElement("li");
          li.textContent = aviso;
          ul.appendChild(li);
        }
        modalBody.appendChild(ul);
      }

      modalFooter.innerHTML = "";
      const cancelar = criarBotao("Cancelar", "btn btn-outline", () => fecharModal(false));
      const confirmar = criarBotao(conf.confirmar || "Confirmar", "btn btn-primary", () => fecharModal(true));
      modalFooter.append(cancelar, confirmar);

      modalClose.style.display = "";
      modal.classList.remove("hidden");
      confirmar.focus();
    });
  }

  function mostrarCarregando(titulo, acao) {
    confirmResolver = null;
    modalTitle.textContent = titulo;
    modalBody.innerHTML = "";
    modalFooter.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "loading";

    const spinner = document.createElement("span");
    spinner.className = "spinner";
    wrap.appendChild(spinner);

    const texto = document.createElement("p");
    texto.textContent = "Executando...";
    wrap.appendChild(texto);

    const dica = document.createElement("p");
    dica.className = "loading-hint";
    dica.textContent = ADMIN_ACOES.has(acao)
      ? "Se aparecer a janela do Windows pedindo permissão de administrador (UAC), clique em Sim. Não feche o app."
      : "Aguarde a conclusão do comando.";
    wrap.appendChild(dica);

    modalBody.appendChild(wrap);
    modalClose.style.display = "none";
    modal.classList.remove("hidden");
  }

  const APP_ACOES = new Set(["startup", "startup-list", "ram-check", "top-ram"]);

  const ICONE_PLACEHOLDER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/><circle cx="6.5" cy="6.5" r="0.6" fill="currentColor"/><path d="M8 14h8"/><path d="M8 17h5"/></svg>`;

  const iconesFront = new Map();

  async function buscarIcone(caminho) {
    if (!caminho) return null;
    if (iconesFront.has(caminho)) return iconesFront.get(caminho);
    const promessa = (async () => {
      try {
        if (!window.api || typeof window.api.icone !== "function") return null;
        return await window.api.icone(caminho);
      } catch {
        return null;
      }
    })();
    iconesFront.set(caminho, promessa);
    return promessa;
  }

  function extrairExecutavel(comando) {
    if (!comando) return null;
    const texto = String(comando).trim();
    let m = texto.match(/^"([^"]+)"/);
    if (m) return m[1];
    m = texto.match(/^(.+?\.(?:exe|cmd|bat|com|msc|cpl|lnk))(?=\s|$)/i);
    if (m) return m[1].replace(/^"|"$/g, "");
    return null;
  }

  function parsearListaApps(texto) {
    try {
      const dados = JSON.parse(texto);
      if (Array.isArray(dados)) return dados;
      if (dados && typeof dados === "object") return [dados];
    } catch {
      // não é JSON: mantém a saída de texto normal
    }
    return null;
  }

  function criarLinhaApp(item, tipo) {
    const row = document.createElement("div");
    row.className = "app-row";

    const iconWrap = document.createElement("span");
    iconWrap.className = "app-icon";
    iconWrap.innerHTML = ICONE_PLACEHOLDER;
    row.appendChild(iconWrap);

    const info = document.createElement("div");
    info.className = "app-info";

    const nome = document.createElement("div");
    nome.className = "app-name";
    nome.textContent = item.name || "Sem nome";
    info.appendChild(nome);

    const meta = document.createElement("div");
    meta.className = "app-meta";
    if (tipo === "startup") {
      meta.textContent = item.user ? `Inicia com o Windows • ${item.user}` : "Inicia com o Windows";
    } else {
      meta.textContent = item.id != null ? `Processo #${item.id}` : "Processo";
    }
    info.appendChild(meta);

    if (modoExpert) {
      const extra = document.createElement("div");
      extra.className = "app-extra";
      if (tipo === "startup") {
        const partes = [];
        if (item.command) partes.push(`Comando: ${item.command}`);
        if (item.location) partes.push(`Local: ${item.location}`);
        extra.textContent = partes.join("\n") || "Sem detalhes técnicos.";
      } else {
        extra.textContent = `Caminho: ${item.path || "indisponível"}`;
      }
      info.appendChild(extra);
    }

    row.appendChild(info);

    if (tipo === "ram") {
      const valor = document.createElement("span");
      valor.className = "app-value";
      const mb = Number(item.ramMb);
      valor.textContent = Number.isFinite(mb) ? `${mb} MB` : "-- MB";
      row.appendChild(valor);
    }

    const caminho = tipo === "startup" ? extrairExecutavel(item.command) : item.path;
    if (caminho) {
      buscarIcone(caminho).then((dataUrl) => {
        if (!dataUrl) return;
        const img = document.createElement("img");
        img.alt = "";
        img.src = dataUrl;
        iconWrap.innerHTML = "";
        iconWrap.appendChild(img);
      });
    }

    return row;
  }

  function criarListaApps(itens, tipo) {
    const wrap = document.createElement("div");

    const resumo = document.createElement("p");
    resumo.className = "modal-text";
    if (tipo === "startup") {
      resumo.textContent = itens.length === 1
        ? "1 programa inicia junto com o Windows:"
        : `${itens.length} programas iniciam junto com o Windows:`;
    } else {
      resumo.textContent = "Processos que mais consomem memória RAM agora:";
    }
    wrap.appendChild(resumo);

    if (!itens.length) {
      const vazio = document.createElement("div");
      vazio.className = "app-empty";
      vazio.textContent = "Nenhum item encontrado.";
      wrap.appendChild(vazio);
      return wrap;
    }

    const lista = document.createElement("div");
    lista.className = "app-list";
    for (const item of itens) {
      lista.appendChild(criarLinhaApp(item, tipo));
    }
    wrap.appendChild(lista);
    return wrap;
  }

  function adicionarBlocoExpert(container, titulo, conteudo) {
    const bloco = document.createElement("div");
    bloco.className = "expert-block";

    const rotulo = document.createElement("div");
    rotulo.className = "expert-block-title";
    rotulo.textContent = titulo;
    bloco.appendChild(rotulo);

    const pre = document.createElement("pre");
    pre.className = "output";
    pre.textContent = conteudo;
    bloco.appendChild(pre);

    container.appendChild(bloco);
  }

  function mostrarResultado(titulo, ok, texto, acao) {
    confirmResolver = null;
    modalTitle.textContent = titulo;
    modalBody.innerHTML = "";
    modalFooter.innerHTML = "";

    const status = document.createElement("span");
    status.className = `result-status ${ok ? "" : "fail"}`.trim();
    status.textContent = ok ? "Concluído" : "Falha ao executar";
    modalBody.appendChild(status);

    const lista = ok && APP_ACOES.has(acao) ? parsearListaApps(texto) : null;

    if (lista) {
      const tipo = acao === "startup" || acao === "startup-list" ? "startup" : "ram";
      modalBody.appendChild(criarListaApps(lista, tipo));
    } else {
      const pre = document.createElement("pre");
      pre.className = "output";
      pre.textContent = texto || (ok ? "Concluído." : "Erro desconhecido.");
      modalBody.appendChild(pre);
    }

    if (modoExpert && ok) {
      const comandos = comandosDaAcao(acao);
      if (comandos.length) {
        adicionarBlocoExpert(modalBody, "Comandos executados no terminal", comandos.join("\n\n"));
      }
      if (lista) {
        adicionarBlocoExpert(modalBody, "Saída bruta do terminal", texto);
      }
    }

    const fechar = criarBotao("Fechar", "btn btn-primary", () => fecharModal(false));
    modalFooter.appendChild(fechar);

    modalClose.style.display = "";
    modal.classList.remove("hidden");
    fechar.focus();
  }

  function mostrarToast(mensagem, tipo = "ok") {
    window.clearTimeout(toastTimer);
    toast.textContent = mensagem;
    toast.className = `toast ${tipo === "fail" ? "fail" : ""}`.trim();
    toast.classList.remove("hidden");
    toastTimer = window.setTimeout(() => toast.classList.add("hidden"), 4500);
  }

  // ===== Saúde e estatísticas =====
  function atualizarSaude() {
    const pendentes = RECOMENDADAS.filter((acao) => !aplicadas.has(acao)).length;
    let score = 100 - pendentes * 2;

    if (ultimoStats.ram != null) {
      if (ultimoStats.ram >= 85) score -= 8;
      else if (ultimoStats.ram >= 75) score -= 4;
    }

    if (ultimoStats.disco != null) {
      if (ultimoStats.disco >= 85) score -= 6;
      else if (ultimoStats.disco >= 75) score -= 3;
    }

    score = Math.max(25, Math.min(100, Math.round(score)));

    const scoreEl = document.getElementById("health-score");
    const textoEl = document.getElementById("health-text");
    const statusEl = document.getElementById("pc-status-text");

    scoreEl.textContent = String(score);
    gaugeBar.style.strokeDashoffset = `${gaugeCirc * (1 - score / 100)}`;

    textoEl.textContent = pendentes > 0
      ? `Encontramos ${pendentes} ${pendentes === 1 ? "melhoria possível" : "melhorias possíveis"}. Aplique para liberar espaço e acelerar o PC.`
      : "Tudo certo! Nenhuma melhoria pendente nas otimizações recomendadas.";

    statusEl.textContent = score >= 85 ? "PC estável" : score >= 65 ? "Atenção" : "Precisa de otimização";
  }

  function atualizarStat(nome, valor, sufixo) {
    const valorEl = document.getElementById(`stat-${nome}`);
    const barEl = document.getElementById(`bar-${nome}`);
    if (!valorEl || !barEl) return;

    if (valor == null || Number.isNaN(valor)) {
      valorEl.textContent = "N/D";
      barEl.style.width = "0%";
      return;
    }

    const limitado = Math.max(0, Math.min(100, valor));
    valorEl.textContent = `${Math.round(limitado)}${sufixo}`;
    barEl.style.width = `${limitado}%`;
  }

  let statsEmAndamento = false;

  async function atualizarStats() {
    if (statsEmAndamento) return;
    statsEmAndamento = true;
    try {
      const stats = await window.api.stats();
      ultimoStats = stats;
      atualizarStat("cpu", stats.cpu, "%");
      atualizarStat("ram", stats.ram, "%");
      atualizarStat("disk", stats.disco, "%");
      atualizarStat("temp", stats.temperatura, "°C");
      atualizarSaude();
    } catch {
      // sem estatísticas: mantém os valores atuais
    } finally {
      statsEmAndamento = false;
    }
  }

  // ===== Execução das ações =====
  function bloquearBotoes(bloquear) {
    document.querySelectorAll("[data-action]").forEach((btn) => {
      btn.disabled = bloquear;
    });
  }

  function tituloDaAcao(acao) {
    return TITULOS_ACAO.get(acao) || acao;
  }

  async function executarAcao(acao) {
    if (executando) return;

    if (CONFIRMACOES[acao]) {
      const confirmado = await abrirConfirmacao(acao);
      if (!confirmado) return;
    }

    executando = true;
    bloquearBotoes(true);
    mostrarCarregando(tituloDaAcao(acao), acao);

    try {
      const resposta = await window.api.executar(acao);

      if (resposta && resposta.ok) {
        marcarAplicadas(acao);
        atualizarSaude();
        atualizarCartoesAplicados();

        const texto = resposta.texto || "";
        const mostrarModal = SEMPRE_MODAL.has(acao) || DIAGNOSTICOS.has(acao) || texto.length > 160;

        if (mostrarModal) {
          mostrarResultado(tituloDaAcao(acao), true, texto || "Concluído.", acao);
        } else {
          fecharModal(false);
          mostrarToast(texto || "Concluído.");
        }
      } else {
        const erro = (resposta && resposta.erro) || "Erro desconhecido";
        mostrarResultado(tituloDaAcao(acao), false, erro, acao);
      }
    } catch (erro) {
      const mensagem = erro && erro.message ? erro.message : String(erro);
      mostrarResultado(tituloDaAcao(acao), false, mensagem, acao);
    } finally {
      executando = false;
      bloquearBotoes(false);
      // Ações como limpeza/otimização podem mudar o uso de disco/RAM: atualiza já.
      atualizarStats();
    }
  }

  // ===== Eventos =====
  document.addEventListener("click", (evento) => {
    const infoBtn = evento.target.closest("[data-guide]");
    if (infoBtn) {
      evento.stopPropagation();
      abrirGuia(infoBtn.dataset.guide);
      return;
    }

    const actionBtn = evento.target.closest("[data-action]");
    if (actionBtn && !actionBtn.disabled) {
      executarAcao(actionBtn.dataset.action);
    }
  });

  tabGuide.addEventListener("click", () => abrirGuia());
  guideClose.addEventListener("click", fecharGuia);
  if (expertToggle) expertToggle.addEventListener("click", alternarModoExpert);
  for (const tab of tabs) {
    tab.addEventListener("click", () => ativarView(tab.dataset.view));
  }
  modalClose.addEventListener("click", () => fecharModal(false));

  modal.addEventListener("click", (evento) => {
    if (evento.target === modal && !executando) fecharModal(false);
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key !== "Escape") return;
    if (!modal.classList.contains("hidden") && !executando) {
      fecharModal(false);
    } else if (!guide.classList.contains("hidden")) {
      fecharGuia();
    }
  });

  // ===== Inicialização =====
  carregarModoExpert();
  aplicarModoExpert();
  renderizarGuia();
  renderizarLimpeza();
  renderizarOtimizacoes("todos");
  atualizarSaude();
  atualizarStats();
  // Atualiza o uso de CPU, RAM e disco a cada 1 segundo, continuamente.
  window.setInterval(atualizarStats, 1000);
  window.addEventListener("focus", atualizarStats);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) atualizarStats();
  });
})();
