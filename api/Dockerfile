# Imagem da API para hospedagens que sobem contêiner (ex.: Render). O contexto de build é a pasta api.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Directory.Build.props ./
COPY db ./db
COPY Vendas.Api ./Vendas.Api
RUN dotnet publish Vendas.Api/Vendas.Api.csproj -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Vendas.Api.dll"]
