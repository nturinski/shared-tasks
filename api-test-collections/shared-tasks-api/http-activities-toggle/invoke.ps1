# Test: PATCH /api/activities/{id}/toggle
# Requires authentication — get a token from http-login first

param(
    [Parameter(Mandatory=$false)]
    [string]$Token,
    [Parameter(Mandatory=$false)]
    [string]$ActivityId = "test-id"
)

$baseUrl = "http://localhost:7071/api"

if (-not $Token) {
    Write-Host "Getting auth token first..." -ForegroundColor Yellow
    $loginBody = '{"password": "changeme"}'
    $loginResponse = Invoke-WebRequest -Uri "$baseUrl/auth/login" -Method POST -Body $loginBody -ContentType "application/json" -UseBasicParsing
    $Token = ($loginResponse.Content | ConvertFrom-Json).token
}

Write-Host "=== PATCH /api/activities/$ActivityId/toggle ===" -ForegroundColor Cyan
$headers = @{ "Cookie" = "session=$Token" }
$body = Get-Content -Path "$PSScriptRoot\sample-data.json" -Raw
$response = Invoke-WebRequest -Uri "$baseUrl/activities/$ActivityId/toggle" -Method PATCH -Headers $headers -Body $body -ContentType "application/json" -UseBasicParsing
Write-Host "Status: $($response.StatusCode)"
Write-Host "Body: $($response.Content)"
