param(
    [ValidateSet('database','backend','frontend','check')]
    [string]$Component = 'backend'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Push-Location $projectRoot
try {
    switch ($Component) {
        'database' { docker compose up -d postgres }
        'backend' {
            Set-Location (Join-Path $projectRoot 'backend')
            if (Get-Command mvn.cmd -ErrorAction SilentlyContinue) { mvn.cmd spring-boot:run }
            else { & .\mvnw.cmd spring-boot:run }
        }
        'frontend' {
            Set-Location (Join-Path $projectRoot 'frontend')
            if (-not (Test-Path 'node_modules')) { npm.cmd ci; if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' } }
            npm.cmd run dev
        }
        'check' {
            Set-Location (Join-Path $projectRoot 'frontend')
            npm.cmd test
            if ($LASTEXITCODE -ne 0) { throw 'Frontend tests failed' }
            npm.cmd run build
            if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
            Set-Location (Join-Path $projectRoot 'backend')
            if (Get-Command mvn.cmd -ErrorAction SilentlyContinue) { mvn.cmd verify }
            else { & .\mvnw.cmd verify }
        }
    }
    if ($LASTEXITCODE -ne 0) { throw "Command failed: $LASTEXITCODE" }
} finally { Pop-Location }
