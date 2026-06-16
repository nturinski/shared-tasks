# Shared Tasks API — Test Collection

> Base URL: `http://localhost:7071/api`
> 🔒 = requires authentication (replace `<token>` with a JWT from the login endpoint before running)

## Endpoints

### GET /api/health `http-health`
### POST /api/auth/login `http-login`
### POST /api/auth/logout `http-logout`
### GET /api/activities 🔒 `http-activities-list`
### POST /api/activities 🔒 `http-activities-create`
### PUT /api/activities/{id} 🔒 `http-activities-update`
### PATCH /api/activities/{id}/toggle 🔒 `http-activities-toggle`
### DELETE /api/activities/{id} 🔒 `http-activities-delete`
### GET /api/calendar.ics 🔒 `http-calendar-ics`
