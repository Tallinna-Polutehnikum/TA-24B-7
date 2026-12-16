$ErrorActionPreference = 'Stop'

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$projectRoot = Split-Path -Parent $repositoryRoot
$mysqlHome = Join-Path $projectRoot 'local-tools\mysql-8.4.10-winx64'
$mysqlData = Join-Path $projectRoot 'local-data\mysql'
$nodeHome = Join-Path $projectRoot 'local-tools\node-v26.15.0-win-x64'
$runtime = Get-Item (Join-Path $projectRoot 'Microsoft VS Code\*\tools\vcruntime140.dll') -ErrorAction Stop | Select-Object -First 1
$env:PATH = $runtime.DirectoryName + ';' + $nodeHome + ';' + $env:PATH

$mysqlListener = Get-NetTCPConnection -State Listen -LocalPort 3306 -ErrorAction SilentlyContinue |
    Where-Object LocalAddress -eq '127.0.0.1' |
    Select-Object -First 1
if (-not $mysqlListener) {
    $mysqlServer = Join-Path $mysqlHome 'bin\mysqld.exe'
    $mysqlLog = Join-Path $mysqlData 'mysql.err'
    $mysqlPid = Join-Path $mysqlData 'mysql.pid'
    $mysqlArgs = @(
        '--no-defaults',
        "--basedir=$mysqlHome",
        "--datadir=$mysqlData",
        '--port=3306',
        '--bind-address=127.0.0.1',
        '--mysqlx=0',
        "--log-error=$mysqlLog",
        "--pid-file=$mysqlPid"
    )
    Start-Process -FilePath $mysqlServer -ArgumentList $mysqlArgs -WorkingDirectory $mysqlHome -WindowStyle Hidden | Out-Null

    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $mysqlListener = Get-NetTCPConnection -State Listen -LocalPort 3306 -ErrorAction SilentlyContinue |
            Where-Object LocalAddress -eq '127.0.0.1' |
            Select-Object -First 1
        if ($mysqlListener) {
            break
        }
        Start-Sleep -Seconds 1
    }
    if (-not $mysqlListener) {
        throw "Local MySQL did not start. Check $mysqlLog."
    }
}

Push-Location (Join-Path $repositoryRoot 'backend')
try {
    & (Join-Path $nodeHome 'node.exe') server.js
    if ($LASTEXITCODE -ne 0) {
        throw "The cinema server exited with code $LASTEXITCODE."
    }
}
finally {
    Pop-Location
}
