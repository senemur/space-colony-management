using Application;
using Application.Services.Realtime;
using Core.CrossCuttingConcerns.Exception.WebApi.Extensions;
using Core.CrossCuttingConcerns.Logging.Configurations;
using Core.CrossCuttingConcerns.Logging.Serilog.File;
using Microsoft.EntityFrameworkCore;
using Persistence;
using Persistence.Contexts;
using WebAPI.Hubs;
using WebAPI.Services;
using ICustomLogger = Core.CrossCuttingConcerns.Logging.Abstraction.ILogger;

var builder = WebApplication.CreateBuilder(args);

// HTTP Context & Structured Logging (Serilog Console + Rolling File Sink)
builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton<ICustomLogger>(sp => new SerilogFileLogger(new FileLogConfiguration("/logs/scm-log-")));

// Controller, SignalR & API Desteği
builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddEndpointsApiExplorer();

// Swagger Servisi (Varsayılan ayarlarla temiz kurulum)
builder.Services.AddSwaggerGen();

// Katman Servis Kayıtları (SignalR Notifier WebAPI seviyesinde enjekte edilir)
builder.Services.AddSingleton<IColonyRealtimeNotifier, SignalRColonyRealtimeNotifier>();
builder.Services.AddApplicationServices();
builder.Services.AddPersistenceServices(builder.Configuration);

// CORS Yapılandırması (REST API + SignalR WebSocket istemcileri için)
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .SetIsOriginAllowed(_ => true)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

// Otomatik Veritabanı Başlatma (InMemory veya Docker PostgreSQL AutoMigrateAndSeed)
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<BaseDbContext>();
    if (dbContext.Database.ProviderName == "Microsoft.EntityFrameworkCore.InMemory")
    {
        DbInitializer.Initialize(dbContext);
    }
    else if (app.Configuration.GetValue<bool>("AutoMigrateAndSeed"))
    {
        dbContext.Database.Migrate();
        DbInitializer.Initialize(dbContext);
    }
}

// Swagger UI Aktifleştirme
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("EnableSwagger"))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Global Exception Handling Middleware (RFC 7807 ProblemDetails & Serilog logging)
app.UseCors();
app.ConfigureCustomExceptionMiddleware();

if (!app.Configuration.GetValue<bool>("DisableHttpsRedirection"))
{
    app.UseHttpsRedirection();
}

app.UseAuthorization();

// Container & Orchestrator Health Probe
app.MapGet("/health", () => Results.Ok(new
{
    status = "Healthy",
    service = "SpaceColonyManagement.WebAPI",
    timestamp = DateTime.UtcNow
}));

app.MapControllers();
app.MapHub<ColonyHub>("/hubs/colony");

app.Run();
