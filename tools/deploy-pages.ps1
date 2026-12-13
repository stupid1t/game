$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $repoRoot
$remoteName = "origin"
$sourceBranch = "source"
$pagesBranch = "main"
$siteUrl = "https://stupid1t.github.io/game/"

$npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npm) { $npm = Get-Command npm -ErrorAction SilentlyContinue }
if (-not $npm) { throw "npm was not found. Start the deployment from the project terminal." }

$status = @(git status --porcelain)
if ($status.Count -gt 0) {
  throw "The source worktree is not clean. Commit the source changes and push the source branch before deploying."
}

$remoteUrl = (git remote get-url $remoteName).Trim()
if (-not $remoteUrl) { throw "Git remote '$remoteName' is not configured." }
$sshCommand = (git config --get core.sshCommand).Trim() -replace "\\", "/"
if (-not $sshCommand) { throw "core.sshCommand is not configured for this repository." }

$localSource = (git rev-parse HEAD).Trim()
$remoteSource = ((git ls-remote $remoteUrl "refs/heads/$sourceBranch") -split "`t")[0]
if (-not $remoteSource) { throw "Remote branch '$sourceBranch' does not exist. Push source first." }
if ($localSource -ne $remoteSource) {
  throw "Local source is not pushed to '$sourceBranch'. Run git push before deploying."
}

Write-Host "Running tests..."
& $npm.Source run test
if ($LASTEXITCODE -ne 0) { throw "Tests failed. Deployment stopped." }

Write-Host "Building the /game/ Pages bundle..."
& $npm.Source run build:pages
if ($LASTEXITCODE -ne 0) { throw "Pages build failed. Deployment stopped." }

$dist = Join-Path $repoRoot "dist"
if (-not (Test-Path (Join-Path $dist "index.html"))) { throw "dist/index.html was not generated." }

$remoteMainLine = git ls-remote $remoteUrl "refs/heads/$pagesBranch"
$remoteMain = if ($remoteMainLine) { ($remoteMainLine -split "`t")[0] } else { "" }
$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("mikuo-pages-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempDir | Out-Null
try {
  Get-ChildItem -LiteralPath $dist -Force | Copy-Item -Destination $tempDir -Recurse -Force
  git -C $tempDir init -b main | Out-Null
  git -C $tempDir add --all
  git -C $tempDir commit -m "deploy: publish Mikuo game house" | Out-Null

  $pushArgs = @("-C", $tempDir, "-c", "core.sshCommand=$sshCommand", "push")
  if ($remoteMain) {
    $pushArgs += "--force-with-lease=refs/heads/${pagesBranch}:$remoteMain"
  }
  $pushArgs += @($remoteUrl, "HEAD:refs/heads/$pagesBranch")
  & git @pushArgs
  if ($LASTEXITCODE -ne 0) { throw "Publishing the Pages branch failed." }
} finally {
  if (Test-Path -LiteralPath $tempDir) {
    Remove-Item -LiteralPath $tempDir -Recurse -Force
  }
}

Write-Host "Waiting for GitHub Pages to rebuild..."
$ready = $false
for ($attempt = 1; $attempt -le 12; $attempt++) {
  try {
    $cacheBustUrl = "$siteUrl`?deploy=$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
    $response = Invoke-WebRequest -UseBasicParsing $cacheBustUrl -TimeoutSec 15
    if ($response.StatusCode -eq 200 -and $response.Content -match "<title>Mikuo 游戏屋</title>") {
      $ready = $true
      break
    }
  } catch {}
  if ($attempt -lt 12) { Start-Sleep -Seconds 10 }
}
if (-not $ready) { Write-Warning "Pages was published, but live verification timed out. Check the URL manually after the CDN refreshes." }
Write-Host "Deployed: $siteUrl"