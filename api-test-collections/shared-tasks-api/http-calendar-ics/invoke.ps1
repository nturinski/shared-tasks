# Test: GET /api/calendar.ics
# Requires token query parameter

$baseUrl = "http://localhost:7071/api"
$calendarToken = "dev-calendar-token-change-me"

Write-Host "=== GET /api/calendar.ics?token=$calendarToken ===" -ForegroundColor Cyan
$response = Invoke-WebRequest -Uri "$baseUrl/calendar.ics?token=$calendarToken" -Method GET -UseBasicParsing
Write-Host "Status: $($response.StatusCode)"
Write-Host "Content-Type: $($response.Headers['Content-Type'])"
Write-Host "Body (first 500 chars):"
Write-Host $response.Content.Substring(0, [Math]::Min(500, $response.Content.Length))
