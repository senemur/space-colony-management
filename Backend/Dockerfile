# Stage 1: Build & Publish
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy project files first for optimal NuGet restore layer caching
COPY src/WebAPI/WebAPI.csproj src/WebAPI/
COPY src/Application/Application.csproj src/Application/
COPY src/Domain/Domain.csproj src/Domain/
COPY src/Infrastructure/Infrastructure.csproj src/Infrastructure/
COPY src/Persistence/Persistence.csproj src/Persistence/
COPY src/corePackages/src/Core.Application/Core.Application.csproj src/corePackages/src/Core.Application/
COPY src/corePackages/src/Core.CrossCuttingConcerns/Core.CrossCuttingConcerns.csproj src/corePackages/src/Core.CrossCuttingConcerns/
COPY src/corePackages/src/Core.ElasticSearch/Core.ElasticSearch.csproj src/corePackages/src/Core.ElasticSearch/
COPY src/corePackages/src/Core.Localization/Core.Localization.csproj src/corePackages/src/Core.Localization/
COPY src/corePackages/src/Core.Mailing/Core.Mailing.csproj src/corePackages/src/Core.Mailing/
COPY src/corePackages/src/Core.Persistence/Core.Persistence.csproj src/corePackages/src/Core.Persistence/
COPY src/corePackages/src/Core.Security/Core.Security.csproj src/corePackages/src/Core.Security/
COPY src/corePackages/src/Core.Translation/Core.Translation.csproj src/corePackages/src/Core.Translation/

RUN dotnet restore src/WebAPI/WebAPI.csproj

# Copy full source and publish Release artifact
COPY src/ src/
RUN dotnet publish src/WebAPI/WebAPI.csproj \
    -c Release \
    -o /app/publish \
    --no-restore \
    /p:UseAppHost=false

# Stage 2: Minimal ASP.NET Core Runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

# Install curl for container healthchecks
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Ensure writable log directory for non-root app user
RUN mkdir -p /app/logs && chown -R $APP_UID:$APP_UID /app/logs

COPY --from=build --chown=$APP_UID:$APP_UID /app/publish .

ENV ASPNETCORE_URLS=http://+:8080 \
    DOTNET_EnableDiagnostics=0

EXPOSE 8080
USER $APP_UID

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
    CMD curl --fail --silent http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "WebAPI.dll"]
