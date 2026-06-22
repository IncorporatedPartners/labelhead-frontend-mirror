[CmdletBinding()]
param(
  [string]$SourceRef = 'HEAD',
  [string]$MirrorRepo = 'IncorporatedPartners/labelhead-frontend-mirror'
)

$ErrorActionPreference = 'Stop'
$sourceRoot = (git rev-parse --show-toplevel).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Run this from the canonical frontend repository.' }

$sourceCommit = (git -C $sourceRoot rev-parse $SourceRef).Trim()
$tempRoot = Join-Path ([IO.Path]::GetTempPath()) "labelhead-mirror-$([guid]::NewGuid().ToString('N'))"
$archive = Join-Path $tempRoot 'snapshot.zip'
$checkout = Join-Path $tempRoot 'repo'
$snapshotPaths = @(
  'src', 'public', 'scripts', 'index.html', 'package.json', 'package-lock.json',
  'tsconfig.json', 'vite.config.ts', 'vercel.json'
)

try {
  New-Item -ItemType Directory -Path $tempRoot | Out-Null
  gh repo clone $MirrorRepo $checkout
  if ($LASTEXITCODE -ne 0) { throw 'Could not clone the public mirror.' }

  foreach ($relativePath in $snapshotPaths) {
    $target = Join-Path $checkout $relativePath
    if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
  }

  git -C $sourceRoot archive --format=zip --output=$archive $SourceRef @snapshotPaths
  if ($LASTEXITCODE -ne 0) { throw 'Could not create the source snapshot.' }
  Expand-Archive -LiteralPath $archive -DestinationPath $checkout -Force

  $forbidden = Get-ChildItem -LiteralPath $checkout -Recurse -Force -File |
    Where-Object {
      $_.FullName -notmatch '[\\/]\.git[\\/]' -and
      $_.Name -match '(?i)^\.env($|\.)|secret|credential|private[_-]?key|service[_-]?account|\.(pem|p12|pfx|key)$'
    }
  if ($forbidden) {
    throw "Refusing to publish forbidden filename(s): $($forbidden.Name -join ', ')"
  }

  $secretPatterns = @(
    'AKIA[0-9A-Z]{16}',
    'AIza[0-9A-Za-z_-]{35}',
    'gh[pousr]_[A-Za-z0-9_]{20,}',
    'github_pat_[A-Za-z0-9_]{20,}',
    'sk-[A-Za-z0-9_-]{20,}',
    '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----',
    '(?i)(api[_-]?key|secret|token|password)\s*[:=]\s*[\x22\x27][^\x22\x27]{12,}[\x22\x27]'
  )
  $secretMatches = @()
  foreach ($pattern in $secretPatterns) {
    $matches = & rg -l --hidden -g '!.git/**' -e $pattern $checkout
    if ($LASTEXITCODE -eq 0) { $secretMatches += $matches }
    elseif ($LASTEXITCODE -ne 1) { throw 'Secret-content scan could not complete.' }
  }
  if ($secretMatches) {
    throw "Refusing to publish possible secret(s) in: $(($secretMatches | Sort-Object -Unique) -join ', ')"
  }

  Push-Location $checkout
  try {
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed.' }

    git add -A
    git diff --cached --quiet
    if ($LASTEXITCODE -eq 0) {
      Write-Host "Mirror already matches $sourceCommit."
      return
    }

    git commit -m "Sync frontend snapshot from $($sourceCommit.Substring(0, 12))"
    if ($LASTEXITCODE -ne 0) { throw 'Mirror commit failed.' }
    git push origin main
    if ($LASTEXITCODE -ne 0) { throw 'Mirror push failed.' }
  }
  finally {
    Pop-Location
  }
}
finally {
  if (Test-Path -LiteralPath $tempRoot) {
    $resolvedTemp = (Resolve-Path -LiteralPath $tempRoot).Path
    $systemTemp = (Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path
    if ($resolvedTemp.StartsWith($systemTemp, [StringComparison]::OrdinalIgnoreCase)) {
      Remove-Item -LiteralPath $resolvedTemp -Recurse -Force
    }
  }
}
