param(
  [Parameter(Mandatory=$true)]
  [string]$Slug
)

if (-not $env:CLOUDFLARE_ACCOUNT_ID) { $env:CLOUDFLARE_ACCOUNT_ID = "fc5ccd8217934a6e138252d1b6514768" }
if (-not $env:CLOUDFLARE_API_TOKEN) {
  Write-Host "Usando sessao Wrangler OAuth local ou defina CLOUDFLARE_API_TOKEN no ambiente."
}

$distPath = Join-Path $PSScriptRoot "dist\$Slug"
if (-not (Test-Path $distPath)) {
  Write-Error "Pasta não encontrada: $distPath. Rode primeiro: node generator.mjs sites\$Slug.json"
  exit 1
}

Write-Host "Publicando $Slug no Cloudflare Pages..."
npx --yes wrangler pages deploy $distPath --project-name=$Slug --branch=main
