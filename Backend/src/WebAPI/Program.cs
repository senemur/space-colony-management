using Application;
using Core.CrossCuttingConcerns.Exception.WebApi.Extensions;
using Core.CrossCuttingConcerns.Logging.Configurations;
using Core.CrossCuttingConcerns.Logging.Serilog.File;
using Persistence;
using Persistence.Contexts;
using ICustomLogger = Core.CrossCuttingConcerns.Logging.Abstraction.ILogger;

var builder = WebApplication.CreateBuilder(args);

// HTTP Context & Structured Logging (Serilog Console + Rolling File Sink)
builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton<ICustomLogger>(sp => new SerilogFileLogger(new FileLogConfiguration("/logs/scm-log-")));

// Controller ve API Desteği
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Swagger Servisi (Varsayılan ayarlarla temiz kurulum)
builder.Services.AddSwaggerGen();

// Katman Servis Kayıtları
builder.Services.AddApplicationServices();
builder.Services.AddPersistenceServices(builder.Configuration);

// CORS Yapılandırması (Frontend ile haberleşebilmek için)
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
    });
});

var app = builder.Build();

// Otomatik Veritabanı Başlatma (InMemory veya eksik tablo kontrolü)
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<BaseDbContext>();
    if (dbContext.Database.ProviderName == "Microsoft.EntityFrameworkCore.InMemory")
    {
        DbInitializer.Initialize(dbContext);
    }
}

// Swagger UI Aktifleştirme
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Global Exception Handling Middleware (RFC 7807 ProblemDetails & Serilog logging)
app.UseCors();
app.ConfigureCustomExceptionMiddleware();

app.UseHttpsRedirection();
app.UseAuthorization();

app.MapControllers();

app.Run();
