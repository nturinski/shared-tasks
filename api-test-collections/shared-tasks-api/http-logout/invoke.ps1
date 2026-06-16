# Test: POST /api/auth/logout
# No session verification required

$baseUrl = "http://localhost:7071/api"

Write-Host "=== POST /api/auth/logout ===" -ForegroundColor Cyan
$response = Invoke-WebRequest -Uri "$baseUrl/auth/logout" -Method POST -UseBasicParsing
Write-Host "Status: $($response.StatusCode)"
Write-Host "Body: $($response.Content)"
