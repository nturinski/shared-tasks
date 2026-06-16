# Test: GET /api/activities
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

Write-Host "=== GET /api/activities ===" -ForegroundColor Cyan
$headers = @{ "Cookie" = "session=$Token" }
$response = Invoke-WebRequest -Uri "$baseUrl/activities" -Method GET -Headers $headers -UseBasicParsing
Write-Host "Status: $($response.StatusCode)"
Write-Host "Body: $($response.Content)"
