# Test: POST /api/auth/login
# No authentication required — this IS the login endpoint

$baseUrl = "http://localhost:7071/api"

Write-Host "=== POST /api/auth/login ===" -ForegroundColor Cyan
$body = Get-Content -Path "$PSScriptRoot\sample-data.json" -Raw
$response = Invoke-WebRequest -Uri "$baseUrl/auth/login" -Method POST -Body $body -ContentType "application/json" -UseBasicParsing
Write-Host "Status: $($response.StatusCode)"
Write-Host "Body: $($response.Content)"

# Extract token for use in authenticated endpoints
$json = $response.Content | ConvertFrom-Json
if ($json.token) {
    Write-Host "`nToken for authenticated requests:" -ForegroundColor Green
    Write-Host $json.token
}
