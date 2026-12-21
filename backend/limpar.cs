using System.Diagnostics;
using System.Text;

// Garante acentos corretos quando o Electron (Node) lê a saída do processo.
Console.OutputEncoding = Encoding.UTF8;

string acao = args.Length > 0 ? args[0].Trim().ToLowerInvariant() : "";

try
{
    switch (acao)
    {
        case "temp":
            return LimparTemporarios();

        case "miniaturas":
            return LimparMiniaturas();

        case "dns":
            return LimparDns();

        case "lixeira":
            return EsvaziarLixeira();

        default:
            Console.Error.WriteLine($"Ação inválida: {acao}");
            return 2;
    }
}
catch (Exception e)
{
    Console.Error.WriteLine($"Erro inesperado: {e.Message}");
    return 1;
}

// Apaga os arquivos do %temp% do usuário com o mesmo comando do CMD.
// Arquivos em uso e pastas protegidas são ignorados (por causa do 2>&1).
static int LimparTemporarios()
{
    var (codigo, _, erro) = Rodar("cmd.exe", """/c del /q /f /s "%temp%\*" >nul 2>&1""");

    if (codigo != 0)
    {
        Console.Error.WriteLine($"Falha ao limpar temporários: {erro.Trim()}");
        return codigo;
    }

    Console.Write("Temporários limpos");
    return 0;
}

// Remove o cache de miniaturas e ícones do Explorer.
// Os que estiverem em uso ficam para trás e são recriados pelo Windows.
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
        "-NoProfile -NonInteractive -Command \"$ErrorActionPreference = 'Stop'; Clear-DnsClientCache\"");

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
        "-NoProfile -NonInteractive -Command \"$ErrorActionPreference = 'SilentlyContinue'; " +
        "Clear-RecycleBin -Force -Confirm:$false; " +
        "$restantes = @((New-Object -ComObject Shell.Application).NameSpace(0xA).Items()).Count; " +
        "if ($restantes -gt 0) { Write-Output ('A lixeira ainda tem ' + $restantes + ' item(ns). ' + " +
        "'Alguns arquivos podem estar em uso ou na nuvem.'); exit 1 }\"");

    if (codigo != 0)
    {
        Console.Error.WriteLine(PrimeiroTexto(erro, saida, "Falha ao esvaziar a lixeira"));
        return codigo;
    }

    Console.Write("Lixeira esvaziada");
    return 0;
}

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
static (int Codigo, string Saida, string Erro) Rodar(string exe, string argumentos)
{
    var info = new ProcessStartInfo(exe, argumentos)
    {
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        UseShellExecute = false,
        CreateNoWindow = true
    };

    using var processo = Process.Start(info)!;

    // Lê o stderr em paralelo para o processo não travar se o buffer encher.
    var leituraErro = processo.StandardError.ReadToEndAsync();
    string saida = processo.StandardOutput.ReadToEnd();
    processo.WaitForExit();
    string erro = leituraErro.GetAwaiter().GetResult();

    return (processo.ExitCode, saida, erro);
}
