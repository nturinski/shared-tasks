# Test: POST /api/activities
# Requires authentication — get a token from http-login first

param(
    [Parameter(Mandatory=$false)]
    [string]$Token
)

$baseUrl = "http://localhost:7071/api"

if (-not $Token) {
    Write-Host "Getting auth token first..." -ForegroundColor Yellow
    $loginBody = '{"password": "changeme"}'
    $loginResponse = Invoke-WebRequest -Uri "$baseUrl/auth/login" -Method POST -Body $loginBody -ContentType "application/json" -UseBasicParsing
    $Token = ($loginResponse.Content | ConvertFrom-Json).token
}

Write-Host "=== POST /api/activities ===" -ForegroundColor Cyan
$headers = @{ "Cookie" = "session=$Token" }
$body = Get-Content -Path "$PSScriptRoot\sample-data.json" -Raw
$response = Invoke-WebRequest -Uri "$baseUrl/activities" -Method POST -Headers $headers -Body $body -ContentType "application/json" -UseBasicParsing
Write-Host "Status: $($response.StatusCode)"
Write-Host "Body: $($response.Content)"
