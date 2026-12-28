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

# I video grandi sono esclusi da GitHub: vanno copiati a mano sul server.
$PublicRoot = Join-Path $ProjectRoot "frontend\public"
$ProjectDir = Join-Path $PublicRoot "progetto"
$Villa6 = Join-Path $ProjectDir "villa6.mp4"
$NuovoVolto = Join-Path $ProjectDir "nuovo-volto-villa.mp4"
if ((Test-Path $Villa6) -and -not (Test-Path $NuovoVolto)) {
    Copy-Item $Villa6 $NuovoVolto -Force
}
if ((Test-Path $NuovoVolto) -and -not (Test-Path $Villa6)) {
    Copy-Item $NuovoVolto $Villa6 -Force
}

$LocalVideos = Get-ChildItem -Path $PublicRoot -Recurse -Include *.mp4,*.mov -File -ErrorAction SilentlyContinue
foreach ($video in $LocalVideos) {
    $relative = $video.FullName.Substring($PublicRoot.Length).TrimStart('\','/').Replace('\','/')
    $remoteDir = Split-Path "$RemoteRepo/frontend/public/$relative" -Parent
    $remoteDirUnix = ($remoteDir -replace '\\','/')
    Write-Host "Caricamento video $relative ($([Math]::Round($video.Length/1MB,1)) MB)..." -ForegroundColor Yellow
    ssh -p $ServerPort $Target "mkdir -p `"$remoteDirUnix`""
    scp -P $ServerPort $video.FullName "${Target}:${RemoteRepo}/frontend/public/$relative"
}

# 3. Esegue build completo, PM2 e deploy Nginx sul server
Write-Host "`n[Step 3/3] Installazione dipendenze, build frontend/admin e avvio PM2 sul server..." -ForegroundColor Green
ssh -t -p $ServerPort $Target "sed -i 's/\r$//' $RemoteRepo/deploy/aggiorna-server.sh && bash $RemoteRepo/deploy/aggiorna-server.sh"

Write-Host "`nTUTTO IL PROGETTO E' STATO CARICATO E AVVIATO SUL SERVER!" -ForegroundColor Green
Write-Host "Sito e API attivi su: http://${ServerHost}:4000" -ForegroundColor Cyan
