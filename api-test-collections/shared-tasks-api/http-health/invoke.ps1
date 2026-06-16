# Test: GET /api/health
# No authentication required

$baseUrl = "http://localhost:7071/api"

Write-Host "=== GET /api/health ===" -ForegroundColor Cyan
$response = Invoke-WebRequest -Uri "$baseUrl/health" -Method GET -UseBasicParsing
Write-Host "Status: $($response.StatusCode)"
Write-Host "Body: $($response.Content)"
