using System.IO;
using Core.CrossCuttingConcerns.Logging.Configurations;
using Serilog;

namespace Core.CrossCuttingConcerns.Logging.Serilog.File;

public class SerilogFileLogger : SerilogLoggerServiceBase
{
    public SerilogFileLogger(FileLogConfiguration configuration)
        : base(logger: null!)
    {
        var logDir = Path.Combine(Directory.GetCurrentDirectory(), "logs");
        if (!Directory.Exists(logDir))
        {
            Directory.CreateDirectory(logDir);
        }

        string logPath = string.IsNullOrWhiteSpace(configuration?.FolderPath)
            ? Path.Combine(logDir, "scm-log-.txt")
            : (Path.IsPathRooted(configuration.FolderPath)
                ? configuration.FolderPath
                : Path.Combine(Directory.GetCurrentDirectory(), configuration.FolderPath.TrimStart('/', '\\')));

        Logger = new LoggerConfiguration()
            .MinimumLevel.Information()
            .WriteTo.Console(
                outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}"
            )
            .WriteTo.File(
                path: logPath,
                rollingInterval: RollingInterval.Day,
                retainedFileCountLimit: 14,
                fileSizeLimitBytes: 10_000_000,
                outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level}] {Message}{NewLine}{Exception}"
            )
            .CreateLogger();
    }
}
