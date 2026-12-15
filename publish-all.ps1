param(
  [string]$OnlySlug = ""
)

Set-Location $PSScriptRoot

$indexNowKey = "4f8a2c9e1b7d3a6f5e0c8d2a9b4e7f1c"
$branchMap = @{
  "bomba-solar-roca" = "Y"
  "cerca-eletrica-rural" = "Y"
  "rocadeira-rural" = "y"
  "triturador-forrageiro" = "y"
}

$sites = Get-ChildItem -Path ".\sites\*.json"
if ($OnlySlug) {
  $sites = $sites | Where-Object { $_.BaseName -eq $OnlySlug }
}

$ok = @()
$failed = @()

foreach ($site in $sites) {
  try {
    $config = Get-Content $site.FullName -Raw | ConvertFrom-Json
    $slug = if ($config.slug) { $config.slug } else { $site.BaseName }
    $branch = if ($branchMap.ContainsKey($slug)) { $branchMap[$slug] } else { "production" }
    $hostDomain = "$slug.pages.dev"

    Write-Host "`n=== Gerando e publicando: $slug (branch: $branch) ===" -ForegroundColor Green
    node generator.mjs $site.FullName
    if ($LASTEXITCODE -ne 0) { throw "Falha no generator.mjs para $slug" }

    npx --yes wrangler pages deploy "dist\$slug" --project-name=$slug --branch=$branch
    if ($LASTEXITCODE -ne 0) { throw "Falha no wrangler deploy para $slug" }

    # Ping IndexNow após deploy bem-sucedido
    try {
      $payload = @{
        host = $hostDomain
        key = $indexNowKey
        keyLocation = "https://$hostDomain/$indexNowKey.txt"
        urlList = @("https://$hostDomain/")
      } | ConvertTo-Json
      $resp = Invoke-WebRequest -Uri "https://api.indexnow.org/indexnow" -Method POST -ContentType "application/json" -Body $payload -UseBasicParsing -TimeoutSec 10
      Write-Host "IndexNow [$slug]: HTTP $($resp.StatusCode)" -ForegroundColor DarkCyan
    } catch {
      Write-Host "IndexNow [$slug] aviso: $($_.Exception.Message)" -ForegroundColor Yellow
    }

    $ok += $slug
  } catch {
    Write-Host "ERRO em $($site.Name): $($_.Exception.Message)" -ForegroundColor Red
    $failed += "$($site.BaseName): $($_.Exception.Message)"
  }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Publicados com sucesso: $($ok.Count) / $($sites.Count)" -ForegroundColor Green
if ($failed.Count -gt 0) {
  Write-Host "Falhas ($($failed.Count)):" -ForegroundColor Red
  $failed | ForEach-Object { Write-Host " - $_" -ForegroundColor Red }
  exit 1
}
Write-Host "Todos os micro-sites foram gerados, publicados e notificados no IndexNow!" -ForegroundColor Cyan
