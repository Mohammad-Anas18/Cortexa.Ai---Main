# Professional MongoDB Service Fixer
$ErrorActionPreference = "Stop"

function Test-Admin {
    $currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
    return $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

if (-not (Test-Admin)) {
    Write-Host "Administrator privileges required." -ForegroundColor Yellow
    Write-Host "Relaunching as Administrator..."
    
    $newProcess = new-object System.Diagnostics.ProcessStartInfo
    $newProcess.FileName = "powershell.exe"
    $newProcess.Arguments = "-ExecutionPolicy Bypass -File `"$PSCommandPath`""
    $newProcess.Verb = "runas"
    [System.Diagnostics.Process]::Start($newProcess)
    exit
}

Write-Host "Orbix Team Navigator - Database Configuration" -ForegroundColor Cyan
Write-Host "-------------------------------------------"

try {
    $service = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue
    
    if (-not $service) {
        Write-Host "MongoDB Service NOT FOUND." -ForegroundColor Red
        exit 1
    }

    Write-Host "Found MongoDB Service." -ForegroundColor Green

    if ($service.StartType -ne 'Automatic') {
        Write-Host "Configuring Service to start AUTOMATICALLY..."
        Set-Service -Name "MongoDB" -StartupType Automatic
        Write-Host "Service configured to Automatic startup." -ForegroundColor Green
    }
    else {
        Write-Host "Service is already set to Automatic." -ForegroundColor Green
    }

    $service.Refresh()
    if ($service.Status -ne 'Running') {
        Write-Host "Starting MongoDB Service..."
        Start-Service -Name "MongoDB"
        Write-Host "Service STARTED successfully." -ForegroundColor Green
    }
    else {
        Write-Host "Service is currently RUNNING." -ForegroundColor Green
    }

    Write-Host "Database configuration complete." -ForegroundColor Cyan
    Write-Host "Press any key to close..."
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

}
catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Press any key to close..."
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    exit 1
}
