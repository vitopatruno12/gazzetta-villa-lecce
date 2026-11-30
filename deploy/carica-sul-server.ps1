param(
    [string]$ServerUser = "mic04",
    [string]$ServerHost = "87.27.78.247",
    [int]$ServerPort = 22,
    [string]$RemoteRepo = "~/projects/gazzetta-villa-lecce"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$Target = "$ServerUser@$ServerHost"

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " Caricamento completo gazzetta-villa-lecce sul server" -ForegroundColor Cyan
Write-Host " Server: $Target (porta $ServerPort)" -ForegroundColor Cyan
Write-Host " Cartella remota: $RemoteRepo" -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan

# 1. Configura chiave SSH se assente per evitare richieste multiple della password
$KeyPath = Join-Path $HOME ".ssh\id_ed25519"
if (-not (Test-Path "$KeyPath.pub")) {
    Write-Host "`n[Step 0] Genero chiave SSH locale per non chiedere la password piu' volte..." -ForegroundColor Yellow
    New-Item -ItemType Directory -Force -Path (Join-Path $HOME ".ssh") | Out-Null
    cmd /c "ssh-keygen -t ed25519 -f `"$KeyPath`" -N `"`"" | Out-Null
}

Write-Host "`n[Step 1/3] Connessione al server e autorizzazione chiave SSH..." -ForegroundColor Green
Write-Host "(Inserisci una sola volta la password SSH di $Target)" -ForegroundColor Yellow

$PubKey = (Get-Content "$KeyPath.pub" -Raw).Trim()
$RemotePrep = "mkdir -p ~/.ssh && chmod 700 ~/.ssh && (grep -qxF '$PubKey' ~/.ssh/authorized_keys 2>/dev/null || echo '$PubKey' >> ~/.ssh/authorized_keys) && chmod 600 ~/.ssh/authorized_keys"
ssh -p $ServerPort $Target $RemotePrep

# 2. Clone / Pull del codice da GitHub sul server
Write-Host "`n[Step 2/3] Scaricamento intero progetto sul server e invio video pesanti..." -ForegroundColor Green
$GitSync = "if [ ! -d $RemoteRepo/.git ]; then mkdir -p `$(dirname $RemoteRepo) && git clone https://github.com/vitopatruno12/gazzetta-villa-lecce.git $RemoteRepo; else cd $RemoteRepo && git pull origin main; fi && mkdir -p $RemoteRepo/frontend/public/progetto"
ssh -p $ServerPort $Target $GitSync

# Carica anche il video grande escluso da GitHub (>100MB)
$BigVideo = Join-Path $ProjectRoot "frontend\public\progetto\nuovo-volto-villa.mp4"
if (Test-Path $BigVideo) {
    Write-Host "Caricamento video progetto (nuovo-volto-villa.mp4, 125 MB) via SCP..." -ForegroundColor Yellow
    scp -P $ServerPort $BigVideo "${Target}:${RemoteRepo}/frontend/public/progetto/nuovo-volto-villa.mp4"
}

# 3. Esegue build completo, PM2 e deploy Nginx sul server
Write-Host "`n[Step 3/3] Installazione dipendenze, build frontend/admin e avvio PM2 sul server..." -ForegroundColor Green
ssh -t -p $ServerPort $Target "sed -i 's/\r$//' $RemoteRepo/deploy/aggiorna-server.sh && bash $RemoteRepo/deploy/aggiorna-server.sh"

Write-Host "`nTUTTO IL PROGETTO E' STATO CARICATO E AVVIATO SUL SERVER!" -ForegroundColor Green
Write-Host "Sito e API attivi su: http://${ServerHost}:4000" -ForegroundColor Cyan
