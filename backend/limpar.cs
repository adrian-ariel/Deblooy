using System.Diagnostics;
using System.Security.Principal;
using System.Text;

// Garante acentos corretos quando o Electron (Node) lê a saída do processo.
Console.OutputEncoding = Encoding.UTF8;

// Modo interno: usado quando o backend se relança como administrador (UAC).
// A saída é gravada em arquivos temporários porque o processo elevado não
// compartilha stdout/stderr com o processo original.
if (args.Length >= 5 && args[0] == "--elevated-run")
{
    return ExecutarElevado(args[1], args[2], args[3], args[4]);
}

string acao = args.Length > 0 ? args[0].Trim().ToLowerInvariant() : "";

if (!Acoes.Conhecidas.Contains(acao))
{
    Console.Error.WriteLine($"Ação inválida: {acao}");
    return 2;
}

if (Acoes.Admin.Contains(acao) && !EhAdministrador())
{
    return ExecutarComElevacao(acao);
}

try
{
    return ExecutarAcao(acao);
}
catch (Exception e)
{
    Console.Error.WriteLine($"Erro inesperado: {e.Message}");
    return 1;
}

// ===== Execução das ações =====

static int ExecutarAcao(string acao)
{
    return acao switch
    {
        // --- Segurança e backup ---
        "restore-enable" => ExecutarCmds(
            "Proteção do Sistema ativada no disco C:.",
            Ps("Ativar Proteção do Sistema", "Enable-ComputerRestore -Drive \"C:\\\"")),

        "restore-point" => ExecutarCmds(
            "Ponto de restauração criado.",
            Ps("Habilitar Proteção do Sistema", "Enable-ComputerRestore -Drive \"C:\\\""),
            Ps("Criar ponto de restauração", "Checkpoint-Computer -Description \"Antes da Otimizacao\" -RestorePointType \"MODIFY_SETTINGS\"")),

        // --- Limpeza de armazenamento ---
        "temp" => ExecutarCmds(
            "Temporários do usuário limpos.",
            PsLimpeza("Limpar %TEMP%", """Remove-Item -Path "$env:TEMP\*" -Recurse -Force -ErrorAction SilentlyContinue""")),

        "temp-windows" => ExecutarCmds(
            "Temporários do Windows limpos.",
            PsLimpeza("Limpar C:\\Windows\\Temp", """Remove-Item -Path "C:\Windows\Temp\*" -Recurse -Force -ErrorAction SilentlyContinue""")),

        "prefetch" => ExecutarCmds(
            "Cache do Prefetch limpo.",
            PsLimpeza("Limpar Prefetch", """Remove-Item -Path "C:\Windows\Prefetch\*" -Recurse -Force -ErrorAction SilentlyContinue""")),

        "update-cache" => ExecutarCmds(
            "Cache do Windows Update limpo e serviços religados.",
            PsLimpeza("Limpar SoftwareDistribution", """
                $ErrorActionPreference = 'Stop'
                try {
                    Stop-Service -Name wuauserv, bits -Force
                    Remove-Item -Path "C:\Windows\SoftwareDistribution\Download\*" -Recurse -Force -ErrorAction SilentlyContinue
                } finally {
                    Start-Service -Name wuauserv, bits -ErrorAction SilentlyContinue
                }
                """)),

        "d3d-cache" => ExecutarCmds(
            "Cache de shaders do DirectX limpo.",
            PsLimpeza("Limpar D3DSCache", """Remove-Item -Path "$env:LOCALAPPDATA\D3DSCache\*" -Recurse -Force -ErrorAction SilentlyContinue""")),

        "wer" => ExecutarCmds(
            "Relatórios de erro do Windows limpos.",
            PsLimpeza("Limpar WER", """
                Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportArchive\*" -Recurse -Force -ErrorAction SilentlyContinue
                Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportQueue\*" -Recurse -Force -ErrorAction SilentlyContinue
                """)),

        "lixeira" => EsvaziarLixeira(),

        "miniaturas" => LimparMiniaturas(),

        "winsxs" => ExecutarComSaida(
            "dism.exe", "/online", "/cleanup-image", "/startcomponentcleanup"),

        "cleanmgr-set" => ExecutarComSaida("cleanmgr.exe", "/sageset:1"),

        "cleanmgr-run" => ExecutarComSaida("cleanmgr.exe", "/sagerun:1"),

        "hibernate-off" => ExecutarCmds(
            "Hibernação desativada.",
            Exe("Desativar hibernação", "powercfg.exe", "-h", "off")),

        "trim" => ExecutarCmds(
            "TRIM executado no SSD (C:).",
            Ps("Otimizar SSD (TRIM)", """Optimize-Volume -DriveLetter C -ReTrim -Verbose""")),

        "defrag" => ExecutarCmds(
            "Desfragmentação executada no volume D:.",
            Ps("Desfragmentar HD (D:)", """Optimize-Volume -DriveLetter D -Defrag -Verbose""")),

        // --- Planos de energia ---
        "power-list" => RodarDiagnostico("powercfg.exe", "/list"),

        "power-ultimate" => ExecutarComSaida(
            "powercfg.exe", "-duplicatescheme", "e9a42b02-d5df-448d-aa00-03f14749eb61"),

        "power-high" => ExecutarCmds(
            "Plano de energia: Alto Desempenho ativado.",
            Exe("Ativar Alto Desempenho", "powercfg.exe", "/setactive", "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c")),

        "power-balanced" => ExecutarCmds(
            "Plano de energia: Equilibrado ativado.",
            Exe("Ativar Equilibrado", "powercfg.exe", "/setactive", "381b4222-f694-41f0-9685-ff5bb260df2e")),

        "power-saver" => ExecutarCmds(
            "Plano de energia: Economia de Energia ativado.",
            Exe("Ativar Economia de Energia", "powercfg.exe", "/setactive", "a1841308-3541-4fab-bc81-f71556f20b4a")),

        // --- Otimização nível baixo ---
        "game-mode" => ExecutarCmds(
            "Modo de Jogo do Windows ativado.",
            Ps("Ativar Modo de Jogo", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\Software\Microsoft\GameBar" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AllowAutoGameMode" -Value 1 -Type DWord -Force
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AutoGameModeEnabled" -Value 1 -Type DWord -Force
                """)),

        "dns" => LimparDns(),

        // --- Otimização nível médio ---
        "visual-effects" => ExecutarCmds(
            "Efeitos visuais ajustados para Melhor desempenho.",
            Ps("Ajustar efeitos visuais", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects" -Name "VisualFXSetting" -Value 2 -Type DWord -Force
                """)),

        "background-apps-off" => ExecutarCmds(
            "Apps da Microsoft Store em segundo plano desativados.",
            Ps("Desativar apps em segundo plano", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Name "GlobalUserDisabled" -Value 1 -Type DWord -Force
                """)),

        "power-throttling-off" => ExecutarCmds(
            "Power Throttling desativado.",
            Ps("Desativar Power Throttling", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Force | Out-Null
                Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Name "PowerThrottlingOff" -Value 1 -Type DWord -Force
                """)),

        // --- Otimização nível alto ---
        "game-dvr-off" => ExecutarCmds(
            "Xbox Game Bar e gravação DVR desativados.",
            Ps("Desativar Game Bar e DVR", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\System\GameConfigStore" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\System\GameConfigStore" -Name "GameDVR_Enabled" -Value 0 -Type DWord -Force
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Name "AppCaptureEnabled" -Value 0 -Type DWord -Force
                """)),

        "hags-on" => ExecutarCmds(
            "HAGS (Agendamento de GPU Acelerado por Hardware) ativado. Reinicie o PC.",
            Ps("Ativar HAGS", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers" -Name "HwSchMode" -Value 2 -Type DWord -Force
                """)),

        "network-games-tweaks" => ExecutarCmds(
            "Ajustes de rede e prioridade de jogos aplicados.",
            Ps("Ajustar agendamento multimídia", """
                $ErrorActionPreference = 'Stop'
                $mm = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
                Set-ItemProperty -Path $mm -Name "NetworkThrottlingIndex" -Value 0xffffffff -Type DWord -Force
                Set-ItemProperty -Path $mm -Name "SystemResponsiveness" -Value 0 -Type DWord -Force
                $games = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games"
                Set-ItemProperty -Path $games -Name "GPU Priority" -Value 8 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Priority" -Value 6 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Scheduling Category" -Value "High" -Type String -Force
                """)),

        "mouse-accel-off" => ExecutarCmds(
            "Aceleração do mouse desativada (movimento 1:1).",
            Ps("Desativar aceleração do mouse", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseSpeed" -Value "0" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold1" -Value "0" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold2" -Value "0" -Type String -Force
                """)),

        "sysmain-off" => ExecutarCmds(
            "Serviço SysMain (Superfetch) desativado.",
            Ps("Desativar SysMain", """
                $ErrorActionPreference = 'Stop'
                Stop-Service -Name "SysMain" -Force -ErrorAction SilentlyContinue
                Set-Service -Name "SysMain" -StartupType Disabled
                """)),

        // --- Restaurar padrão do Windows ---
        "restore-power" => ExecutarCmds(
            "Plano de energia e hibernação restaurados.",
            Ps("Restaurar energia", """
                $ErrorActionPreference = 'Stop'
                & powercfg.exe /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
                if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
                & powercfg.exe -h on
                exit $LASTEXITCODE
                """)),

        "restore-visual" => ExecutarCmds(
            "Efeitos visuais restaurados para o padrão.",
            Ps("Restaurar efeitos visuais", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects" -Name "VisualFXSetting" -Value 0 -Type DWord -Force
                """)),

        "restore-background" => ExecutarCmds(
            "Apps em segundo plano reativados.",
            Ps("Reativar apps em segundo plano", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Name "GlobalUserDisabled" -Value 0 -Type DWord -Force
                """)),

        "restore-throttling" => ExecutarCmds(
            "Power Throttling restaurado ao padrão.",
            PsLimpeza("Restaurar Power Throttling", """
                Remove-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Name "PowerThrottlingOff" -ErrorAction SilentlyContinue
                """)),

        "restore-dvr" => ExecutarCmds(
            "Xbox Game Bar e gravação DVR reativados.",
            Ps("Reativar Game Bar e DVR", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\System\GameConfigStore" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\System\GameConfigStore" -Name "GameDVR_Enabled" -Value 1 -Type DWord -Force
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Name "AppCaptureEnabled" -Value 1 -Type DWord -Force
                """)),

        "restore-hags" => ExecutarCmds(
            "HAGS desativado (valor padrão 1).",
            Ps("Desativar HAGS", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers" -Name "HwSchMode" -Value 1 -Type DWord -Force
                """)),

        "restore-multimedia" => ExecutarCmds(
            "Agendamento multimídia e prioridade de jogos restaurados.",
            Ps("Restaurar agendamento multimídia", """
                $ErrorActionPreference = 'Stop'
                $mm = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
                Set-ItemProperty -Path $mm -Name "NetworkThrottlingIndex" -Value 10 -Type DWord -Force
                Set-ItemProperty -Path $mm -Name "SystemResponsiveness" -Value 20 -Type DWord -Force
                $games = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games"
                Set-ItemProperty -Path $games -Name "GPU Priority" -Value 8 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Priority" -Value 2 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Scheduling Category" -Value "Medium" -Type String -Force
                """)),

        "restore-mouse" => ExecutarCmds(
            "Aceleração do mouse restaurada ao padrão.",
            Ps("Restaurar aceleração do mouse", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseSpeed" -Value "1" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold1" -Value "6" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold2" -Value "10" -Type String -Force
                """)),

        "restore-sysmain" => ExecutarCmds(
            "Serviço SysMain reativado.",
            Ps("Reativar SysMain", """
                $ErrorActionPreference = 'Stop'
                Set-Service -Name "SysMain" -StartupType Automatic
                Start-Service -Name "SysMain"
                """)),

        "restore-defaults" => ExecutarCmds(
            "Configurações padrão do Windows restauradas. Reinicie o PC.",
            Ps("Restaurar energia", """
                $ErrorActionPreference = 'Stop'
                & powercfg.exe /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
                if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
                & powercfg.exe -h on
                exit $LASTEXITCODE
                """),
            Ps("Restaurar efeitos visuais", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects" -Name "VisualFXSetting" -Value 0 -Type DWord -Force
                """),
            Ps("Reativar apps em segundo plano", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Name "GlobalUserDisabled" -Value 0 -Type DWord -Force
                """),
            PsLimpeza("Restaurar Power Throttling", """
                Remove-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Name "PowerThrottlingOff" -ErrorAction SilentlyContinue
                """),
            Ps("Reativar Game Bar e DVR", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\System\GameConfigStore" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\System\GameConfigStore" -Name "GameDVR_Enabled" -Value 1 -Type DWord -Force
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Name "AppCaptureEnabled" -Value 1 -Type DWord -Force
                """),
            Ps("Desativar HAGS", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers" -Name "HwSchMode" -Value 1 -Type DWord -Force
                """),
            Ps("Restaurar agendamento multimídia", """
                $ErrorActionPreference = 'Stop'
                $mm = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
                Set-ItemProperty -Path $mm -Name "NetworkThrottlingIndex" -Value 10 -Type DWord -Force
                Set-ItemProperty -Path $mm -Name "SystemResponsiveness" -Value 20 -Type DWord -Force
                $games = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games"
                Set-ItemProperty -Path $games -Name "GPU Priority" -Value 8 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Priority" -Value 2 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Scheduling Category" -Value "Medium" -Type String -Force
                """),
            Ps("Restaurar aceleração do mouse", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseSpeed" -Value "1" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold1" -Value "6" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold2" -Value "10" -Type String -Force
                """),
            Ps("Reativar SysMain", """
                $ErrorActionPreference = 'Stop'
                Set-Service -Name "SysMain" -StartupType Automatic
                Start-Service -Name "SysMain"
                """)),

        // --- Extras para games, rede e diagnóstico ---
        "network-reset" => ExecutarCmds(
            "Pilha de rede resetada. Reinicie o computador.",
            Ps("Resetar pilha de rede", """
                & netsh.exe winsock reset
                & netsh.exe int ip reset
                & ipconfig.exe /release
                & ipconfig.exe /renew
                & ipconfig.exe /flushdns
                exit $LASTEXITCODE
                """)),

        "repair-system" => ExecutarComSaida("powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", """
            $ErrorActionPreference = 'Continue'
            & DISM.exe /Online /Cleanup-Image /RestoreHealth
            if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
            & sfc.exe /scannow
            exit $LASTEXITCODE
            """),

        "top-ram" => RodarDiagnostico("powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", """
            [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
            $itens = @(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 10 @{Name='name';Expression={$_.Name}}, @{Name='id';Expression={$_.Id}}, @{Name='ramMb';Expression={[math]::Round($_.WorkingSet64/1MB,1)}}, @{Name='path';Expression={ try { $_.Path } catch { $null } }})
            ConvertTo-Json -InputObject $itens -Compress
            """),

        "startup-list" => RodarDiagnostico("powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", """
            [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
            $itens = @(Get-CimInstance Win32_StartupCommand | Select-Object @{Name='name';Expression={$_.Name}}, @{Name='command';Expression={$_.Command}}, @{Name='location';Expression={$_.Location}}, @{Name='user';Expression={$_.User}})
            ConvertTo-Json -InputObject $itens -Compress
            """),

        "ping-test" => RodarDiagnostico("ping.exe", "8.8.8.8", "-n", "20"),

        "disk-usage" => RodarDiagnostico("powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", """
            [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
            Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{Name="Usado_GB";Expression={[math]::Round($_.Used/1GB,2)}}, @{Name="Livre_GB";Expression={[math]::Round($_.Free/1GB,2)}} | Format-Table -AutoSize | Out-String -Width 200
            """),

        // --- Ações compostas usadas pelos botões do painel ---
        "clean-temp" => ExecutarCmds(
            "Limpeza concluída: temporários, miniaturas, Prefetch, cache do Windows Update, shaders e relatórios de erro.",
            PsLimpeza("Limpar %TEMP%", """Remove-Item -Path "$env:TEMP\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar C:\\Windows\\Temp", """Remove-Item -Path "C:\Windows\Temp\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar Prefetch", """Remove-Item -Path "C:\Windows\Prefetch\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar SoftwareDistribution", """
                $ErrorActionPreference = 'Stop'
                try {
                    Stop-Service -Name wuauserv, bits -Force
                    Remove-Item -Path "C:\Windows\SoftwareDistribution\Download\*" -Recurse -Force -ErrorAction SilentlyContinue
                } finally {
                    Start-Service -Name wuauserv, bits -ErrorAction SilentlyContinue
                }
                """),
            PsLimpeza("Limpar D3DSCache", """Remove-Item -Path "$env:LOCALAPPDATA\D3DSCache\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar WER", """
                Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportArchive\*" -Recurse -Force -ErrorAction SilentlyContinue
                Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportQueue\*" -Recurse -Force -ErrorAction SilentlyContinue
                """),
            PsLimpeza("Limpar miniaturas", """
                Remove-Item -Path "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\thumbcache_*.db" -Force -ErrorAction SilentlyContinue
                Remove-Item -Path "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\iconcache_*.db" -Force -ErrorAction SilentlyContinue
                """)),

        "gamer-mode" => ExecutarCmds(
            "Modo Gamer aplicado. Reinicie o computador para que HAGS e o agendamento tenham efeito.",
            Ps("Ativar Modo de Jogo", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\Software\Microsoft\GameBar" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AllowAutoGameMode" -Value 1 -Type DWord -Force
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AutoGameModeEnabled" -Value 1 -Type DWord -Force
                """),
            Ps("Desativar Game Bar e DVR", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\System\GameConfigStore" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\System\GameConfigStore" -Name "GameDVR_Enabled" -Value 0 -Type DWord -Force
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Name "AppCaptureEnabled" -Value 0 -Type DWord -Force
                """),
            Ps("Ativar HAGS", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers" -Name "HwSchMode" -Value 2 -Type DWord -Force
                """),
            Ps("Ajustar agendamento multimídia", """
                $ErrorActionPreference = 'Stop'
                $mm = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
                Set-ItemProperty -Path $mm -Name "NetworkThrottlingIndex" -Value 0xffffffff -Type DWord -Force
                Set-ItemProperty -Path $mm -Name "SystemResponsiveness" -Value 0 -Type DWord -Force
                $games = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games"
                Set-ItemProperty -Path $games -Name "GPU Priority" -Value 8 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Priority" -Value 6 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Scheduling Category" -Value "High" -Type String -Force
                """),
            Ps("Desativar aceleração do mouse", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseSpeed" -Value "0" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold1" -Value "0" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold2" -Value "0" -Type String -Force
                """),
            Ps("Limpar cache DNS", """& ipconfig.exe /flushdns; exit $LASTEXITCODE"""),
            Exe("Ativar Alto Desempenho", "powercfg.exe", "/setactive", "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c")),

        "privacy" => ExecutarAcao("background-apps-off"),
        "power" => ExecutarAcao("power-high"),
        "ram-check" => ExecutarAcao("top-ram"),
        "startup" => ExecutarAcao("startup-list"),

        "optimize-all" => ExecutarCmds(
            "Otimização completa concluída. Reinicie o computador para aplicar todos os ajustes.",
            PsLimpeza("Limpar %TEMP%", """Remove-Item -Path "$env:TEMP\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar C:\\Windows\\Temp", """Remove-Item -Path "C:\Windows\Temp\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar Prefetch", """Remove-Item -Path "C:\Windows\Prefetch\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar SoftwareDistribution", """
                $ErrorActionPreference = 'Stop'
                try {
                    Stop-Service -Name wuauserv, bits -Force
                    Remove-Item -Path "C:\Windows\SoftwareDistribution\Download\*" -Recurse -Force -ErrorAction SilentlyContinue
                } finally {
                    Start-Service -Name wuauserv, bits -ErrorAction SilentlyContinue
                }
                """),
            PsLimpeza("Limpar D3DSCache", """Remove-Item -Path "$env:LOCALAPPDATA\D3DSCache\*" -Recurse -Force -ErrorAction SilentlyContinue"""),
            PsLimpeza("Limpar WER", """
                Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportArchive\*" -Recurse -Force -ErrorAction SilentlyContinue
                Remove-Item -Path "C:\ProgramData\Microsoft\Windows\WER\ReportQueue\*" -Recurse -Force -ErrorAction SilentlyContinue
                """),
            PsLimpeza("Limpar miniaturas", """
                Remove-Item -Path "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\thumbcache_*.db" -Force -ErrorAction SilentlyContinue
                Remove-Item -Path "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\iconcache_*.db" -Force -ErrorAction SilentlyContinue
                """),
            Ps("Limpar cache DNS", """& ipconfig.exe /flushdns; exit $LASTEXITCODE"""),
            Ps("Otimizar SSD (TRIM)", """Optimize-Volume -DriveLetter C -ReTrim -Verbose"""),
            Ps("Ativar Modo de Jogo", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\Software\Microsoft\GameBar" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AllowAutoGameMode" -Value 1 -Type DWord -Force
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\GameBar" -Name "AutoGameModeEnabled" -Value 1 -Type DWord -Force
                """),
            Ps("Ajustar efeitos visuais", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects" -Name "VisualFXSetting" -Value 2 -Type DWord -Force
                """),
            Ps("Desativar apps em segundo plano", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications" -Name "GlobalUserDisabled" -Value 1 -Type DWord -Force
                """),
            Ps("Desativar Power Throttling", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Force | Out-Null
                Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Power\PowerThrottling" -Name "PowerThrottlingOff" -Value 1 -Type DWord -Force
                """),
            Exe("Ativar Alto Desempenho", "powercfg.exe", "/setactive", "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c"),
            Ps("Desativar Game Bar e DVR", """
                $ErrorActionPreference = 'Stop'
                New-Item -Path "HKCU:\System\GameConfigStore" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\System\GameConfigStore" -Name "GameDVR_Enabled" -Value 0 -Type DWord -Force
                New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Force | Out-Null
                Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR" -Name "AppCaptureEnabled" -Value 0 -Type DWord -Force
                """),
            Ps("Ativar HAGS", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers" -Name "HwSchMode" -Value 2 -Type DWord -Force
                """),
            Ps("Ajustar agendamento multimídia", """
                $ErrorActionPreference = 'Stop'
                $mm = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
                Set-ItemProperty -Path $mm -Name "NetworkThrottlingIndex" -Value 0xffffffff -Type DWord -Force
                Set-ItemProperty -Path $mm -Name "SystemResponsiveness" -Value 0 -Type DWord -Force
                $games = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games"
                Set-ItemProperty -Path $games -Name "GPU Priority" -Value 8 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Priority" -Value 6 -Type DWord -Force
                Set-ItemProperty -Path $games -Name "Scheduling Category" -Value "High" -Type String -Force
                """),
            Ps("Desativar aceleração do mouse", """
                $ErrorActionPreference = 'Stop'
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseSpeed" -Value "0" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold1" -Value "0" -Type String -Force
                Set-ItemProperty -Path "HKCU:\Control Panel\Mouse" -Name "MouseThreshold2" -Value "0" -Type String -Force
                """)),

        _ => 2
    };
}

// ===== Ações que não usam lista genérica de comandos =====

static int LimparMiniaturas()
{
    string pasta = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "Microsoft", "Windows", "Explorer");

    int removidos = 0;

    if (Directory.Exists(pasta))
    {
        foreach (string padrao in new[] { "thumbcache_*.db", "iconcache_*.db" })
        {
            foreach (string arquivo in Directory.EnumerateFiles(pasta, padrao))
            {
                try
                {
                    File.Delete(arquivo);
                    removidos++;
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException)
                {
                    // arquivo em uso pelo Explorer: pula
                }
            }
        }
    }

    Console.Write(removidos > 0
        ? $"Miniaturas limpas ({removidos} arquivo(s) removido(s))"
        : "Miniaturas: nada para remover");
    return 0;
}

static int LimparDns()
{
    // Clear-DnsClientCache funciona sem administrador; o ipconfig /flushdns
    // pode exigir elevação em alguns PCs, por isso ele é só o plano B.
    var (codigo, _, _) = Rodar(
        "powershell.exe",
        "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command",
        "$ErrorActionPreference = 'Stop'; Clear-DnsClientCache");

    if (codigo == 0)
    {
        Console.Write("Cache DNS limpo");
        return 0;
    }

    var (codigoFallback, saidaFallback, erroFallback) = Rodar("ipconfig.exe", "/flushdns");

    if (codigoFallback == 0)
    {
        Console.Write("Cache DNS limpo");
        return 0;
    }

    Console.Error.WriteLine($"Falha ao limpar o DNS: {PrimeiroTexto(erroFallback, saidaFallback)}");
    return 1;
}

static int EsvaziarLixeira()
{
    // O Clear-RecycleBin pode emitir erros por causa de unidades sem lixeira e,
    // mesmo com -ErrorAction SilentlyContinue, o PowerShell sai com código 1.
    // Por isso ignoramos os erros e conferimos no final se a lixeira ficou vazia.
    var (codigo, saida, erro) = Rodar(
        "powershell.exe",
        "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command",
        "$ErrorActionPreference = 'SilentlyContinue'; " +
        "Clear-RecycleBin -Force -Confirm:$false; " +
        "$restantes = @((New-Object -ComObject Shell.Application).NameSpace(0xA).Items()).Count; " +
        "if ($restantes -gt 0) { Write-Output ('A lixeira ainda tem ' + $restantes + ' item(ns). ' + " +
        "'Alguns arquivos podem estar em uso ou na nuvem.'); exit 1 }");

    if (codigo != 0)
    {
        Console.Error.WriteLine(PrimeiroTexto(erro, saida, "Falha ao esvaziar a lixeira"));
        return codigo;
    }

    Console.Write("Lixeira esvaziada");
    return 0;
}

// ===== Execução de comandos =====

static int ExecutarCmds(string mensagemSucesso, params Cmd[] cmds)
{
    var falhas = new List<string>();
    var saidas = new List<string>();

    foreach (var cmd in cmds)
    {
        var (codigo, saida, erro) = Rodar(cmd.Exe, cmd.Args);
        string texto = saida.Trim();
        string textoErro = erro.Trim();

        if (texto.Length > 0) saidas.Add(texto);

        if (codigo != 0)
        {
            falhas.Add($"{cmd.Nome}: {PrimeiroTexto(textoErro, texto, $"código de saída {codigo}")}");
        }
    }

    if (falhas.Count > 0)
    {
        foreach (string falha in falhas) Console.Error.WriteLine(falha);
        return 1;
    }

    Console.Write(mensagemSucesso);
    return 0;
}

// Para comandos cuja saída importa (ex.: GUID do plano de energia, DISM, cleanmgr).
static int ExecutarComSaida(string exe, params string[] argumentos)
{
    var (codigo, saida, erro) = Rodar(exe, argumentos);

    if (codigo != 0)
    {
        Console.Error.WriteLine(PrimeiroTexto(erro, saida, $"Falha ao executar {exe} (código {codigo})"));
        return codigo;
    }

    Console.Write(string.IsNullOrWhiteSpace(saida) ? "Concluído." : saida.Trim());
    return 0;
}

static int RodarDiagnostico(string exe, params string[] argumentos)
{
    var (codigo, saida, erro) = Rodar(exe, argumentos);

    if (codigo != 0)
    {
        Console.Error.WriteLine(PrimeiroTexto(erro, saida, $"Falha ao executar {exe} (código {codigo})"));
        return codigo;
    }

    Console.Write(string.IsNullOrWhiteSpace(saida) ? "Sem saída." : saida.Trim());
    return 0;
}

static Cmd Ps(string nome, string script)
{
    string completo =
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n" +
        "$OutputEncoding = [System.Text.Encoding]::UTF8\n" +
        script;

    return new Cmd(nome, "powershell.exe", new[]
    {
        "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", completo
    });
}

// Para scripts de limpeza que usam -ErrorAction SilentlyContinue: arquivos em uso
// ou pastas vazias fazem o PowerShell terminar com código 1 mesmo sem falha real.
// O "exit 0" no final garante sucesso quando o script chega até o fim; erros com
// $ErrorActionPreference = 'Stop' ainda interrompem antes e retornam código diferente de 0.
static Cmd PsLimpeza(string nome, string script) => Ps(nome, script + "\nexit 0");

static Cmd Exe(string nome, string exe, params string[] args) => new(nome, exe, args);

// Primeira linha não vazia entre as saídas, para usar como mensagem de erro.
static string PrimeiroTexto(params string[] textos)
{
    foreach (string texto in textos)
    {
        foreach (string linha in texto.Split('\n'))
        {
            string limpa = linha.Trim();
            if (limpa.Length > 0) return limpa;
        }
    }

    return "sem detalhes";
}

// Executa um programa sem abrir janela e devolve código de saída, stdout e stderr.
static (int Codigo, string Saida, string Erro) Rodar(string exe, params string[] argumentos)
{
    var info = new ProcessStartInfo(exe)
    {
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        UseShellExecute = false,
        CreateNoWindow = true,
        StandardOutputEncoding = Encoding.UTF8,
        StandardErrorEncoding = Encoding.UTF8
    };

    foreach (string argumento in argumentos)
    {
        info.ArgumentList.Add(argumento);
    }

    using var processo = Process.Start(info)!;

    // Lê o stderr em paralelo para o processo não travar se o buffer encher.
    var leituraErro = processo.StandardError.ReadToEndAsync();
    string saida = processo.StandardOutput.ReadToEnd();
    processo.WaitForExit();
    string erro = leituraErro.GetAwaiter().GetResult();

    return (processo.ExitCode, saida, erro);
}

// ===== Elevação (UAC) para ações que precisam de administrador =====

static bool EhAdministrador()
{
    using var identidade = WindowsIdentity.GetCurrent();
    return new WindowsPrincipal(identidade).IsInRole(WindowsBuiltInRole.Administrator);
}

static int ExecutarComElevacao(string acao)
{
    string baseArquivo = Path.Combine(Path.GetTempPath(), $"deblooy_{Guid.NewGuid():N}");
    string outFile = baseArquivo + ".out";
    string errFile = baseArquivo + ".err";
    string codeFile = baseArquivo + ".code";

    string exe = Environment.ProcessPath ?? Path.Combine(AppContext.BaseDirectory, "backend.exe");

    string script =
        "$ErrorActionPreference = 'Stop'; " +
        "try { " +
        $"$p = Start-Process -FilePath {PsQuote(exe)} " +
        $"-ArgumentList {PsArg("--elevated-run")},{PsArg(acao)},{PsArg(outFile)},{PsArg(errFile)},{PsArg(codeFile)} " +
        "-Verb RunAs -Wait -PassThru; exit $p.ExitCode " +
        "} catch { Write-Error $_; exit 1 }";

    var (codigo, saida, erro) = Rodar(
        "powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script);

    bool elevadoExecutou = File.Exists(codeFile);
    string conteudoSaida = File.Exists(outFile) ? File.ReadAllText(outFile, Encoding.UTF8) : "";
    string conteudoErro = File.Exists(errFile) ? File.ReadAllText(errFile, Encoding.UTF8) : "";
    int codigoFinal = codigo;

    if (elevadoExecutou && int.TryParse(File.ReadAllText(codeFile).Trim(), out int codigoLido))
    {
        codigoFinal = codigoLido;
    }

    try { File.Delete(outFile); } catch { }
    try { File.Delete(errFile); } catch { }
    try { File.Delete(codeFile); } catch { }

    if (!elevadoExecutou)
    {
        Console.Error.WriteLine("Permissão de administrador negada ou cancelada (UAC). " +
            PrimeiroTexto(erro, saida, "A ação precisa ser executada como administrador."));
        return 1;
    }

    if (conteudoSaida.Length > 0) Console.Write(conteudoSaida);
    if (conteudoErro.Length > 0) Console.Error.Write(conteudoErro);
    return codigoFinal;
}

// Modo interno executado pelo processo elevado: grava a saída em arquivos.
static int ExecutarElevado(string acao, string outFile, string errFile, string codeFile)
{
    int codigo;
    string saida = "";
    string erro = "";

    try
    {
        if (!Acoes.Conhecidas.Contains(acao))
        {
            erro = $"Ação inválida: {acao}";
            codigo = 2;
        }
        else
        {
            var saidaOriginal = Console.Out;
            var erroOriginal = Console.Error;

            using var capturaSaida = new StringWriter();
            using var capturaErro = new StringWriter();

            Console.SetOut(capturaSaida);
            Console.SetError(capturaErro);

            try
            {
                codigo = ExecutarAcao(acao);
            }
            finally
            {
                Console.SetOut(saidaOriginal);
                Console.SetError(erroOriginal);
            }

            saida = capturaSaida.ToString();
            erro = capturaErro.ToString();
        }
    }
    catch (Exception e)
    {
        erro = $"Erro inesperado: {e.Message}";
        codigo = 1;
    }

    try { File.WriteAllText(outFile, saida, new UTF8Encoding(false)); } catch { }
    try { File.WriteAllText(errFile, erro, new UTF8Encoding(false)); } catch { }
    try { File.WriteAllText(codeFile, codigo.ToString(), new UTF8Encoding(false)); } catch { }

    return codigo;
}

static string PsQuote(string valor) => "'" + valor.Replace("'", "''") + "'";

static string PsArg(string valor) => "'\"" + valor.Replace("'", "''") + "\"'";

// ===== Tipos auxiliares =====

sealed record Cmd(string Nome, string Exe, string[] Args);

static class Acoes
{
    public static readonly HashSet<string> Conhecidas = new(StringComparer.OrdinalIgnoreCase)
    {
        "restore-enable", "restore-point",
        "temp", "temp-windows", "prefetch", "update-cache", "d3d-cache", "wer", "lixeira", "miniaturas",
        "winsxs", "cleanmgr-set", "cleanmgr-run", "hibernate-off", "trim", "defrag",
        "power-list", "power-ultimate", "power-high", "power-balanced", "power-saver",
        "game-mode", "dns", "visual-effects", "background-apps-off", "power-throttling-off",
        "game-dvr-off", "hags-on", "network-games-tweaks", "mouse-accel-off", "sysmain-off",
        "restore-power", "restore-visual", "restore-background", "restore-throttling",
        "restore-dvr", "restore-hags", "restore-multimedia", "restore-mouse", "restore-sysmain",
        "restore-defaults",
        "network-reset", "repair-system", "top-ram", "startup-list", "ping-test", "disk-usage",
        "clean-temp", "gamer-mode", "privacy", "power", "ram-check", "startup", "optimize-all"
    };

    public static readonly HashSet<string> Admin = new(StringComparer.OrdinalIgnoreCase)
    {
        "restore-enable", "restore-point",
        "temp-windows", "prefetch", "update-cache", "wer",
        "winsxs", "cleanmgr-set", "cleanmgr-run", "hibernate-off", "trim", "defrag",
        "power-ultimate", "power-throttling-off",
        "hags-on", "network-games-tweaks", "sysmain-off",
        "restore-power", "restore-throttling", "restore-hags", "restore-multimedia",
        "restore-sysmain", "restore-defaults",
        "network-reset", "repair-system",
        "clean-temp", "gamer-mode", "optimize-all"
    };
}
