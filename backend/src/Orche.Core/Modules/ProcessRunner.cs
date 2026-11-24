using System.Diagnostics;
using System.Threading.Channels;

namespace Orche.Core.Modules;

/// <summary>Runs an external process and streams its stdout lines as an async sequence.</summary>
public static class ProcessRunner
{
    public static async IAsyncEnumerable<string> StreamLinesAsync(
        string fileName, IReadOnlyList<string> args,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken ct = default)
    {
        var psi = new ProcessStartInfo
        {
            FileName = fileName,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
        };
        foreach (var a in args) psi.ArgumentList.Add(a);

        using var process = new Process { StartInfo = psi, EnableRaisingEvents = true };
        var channel = Channel.CreateUnbounded<string>();

        process.OutputDataReceived += (_, e) =>
        {
            if (e.Data is not null) channel.Writer.TryWrite(e.Data);
        };
        process.Exited += (_, _) => channel.Writer.TryComplete();

        if (!process.Start())
            throw new InvalidOperationException($"failed to start {fileName}");
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();

        using var reg = ct.Register(() => { try { if (!process.HasExited) process.Kill(true); } catch { } });

        await foreach (var line in channel.Reader.ReadAllAsync(ct))
            yield return line;

        await process.WaitForExitAsync(CancellationToken.None);
    }

    /// <summary>True when a binary can be found on PATH.</summary>
    public static bool OnPath(string binary)
    {
        var paths = (Environment.GetEnvironmentVariable("PATH") ?? "").Split(Path.PathSeparator);
        var names = OperatingSystem.IsWindows() ? new[] { binary + ".exe", binary } : new[] { binary };
        return paths.Any(dir => names.Any(n => File.Exists(Path.Combine(dir, n))));
    }
}
