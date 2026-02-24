using Financeiro.Application.Services;
using Financeiro.Domain.Interfaces;
using Financeiro.Infrastructure.Data;
using Financeiro.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Porta 5050 para evitar conflito com AirPlay (5000) no macOS
builder.WebHost.UseUrls("http://localhost:5050");

builder.Services.AddControllers();

builder.Services.AddDbContext<FinanceiroDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection") ?? "Host=localhost;Port=5432;Database=openmonetis_db;Username=openmonetis;Password=openmonetis_dev_password"));

builder.Services.AddScoped<IChartOfAccountRepository, ChartOfAccountRepository>();
builder.Services.AddScoped<ChartOfAccountService>();
builder.Services.AddScoped<ChartOfAccountSeederService>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Financeiro API", Version = "v1" });
});

builder.Services.AddScoped<ITenantRepository, PostgresTenantRepository>();
builder.Services.AddScoped<IErpIntegrationRepository, PostgresErpIntegrationRepository>();
builder.Services.AddScoped<TenantService>();
builder.Services.AddScoped<ErpIntegrationService>();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Financeiro API v1");
    c.RoutePrefix = "swagger";
});

app.UseCors();
app.MapControllers();

app.Run();
