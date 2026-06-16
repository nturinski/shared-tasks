@description('Name of the existing PostgreSQL flexible server.')
param postgresServerName string

@description('Object ID (principal ID) of the Microsoft Entra administrator.')
param principalObjectId string

@description('Display name of the Microsoft Entra administrator principal.')
param principalName string

@description('Entra tenant ID.')
param tenantId string

resource postgres 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' existing = {
  name: postgresServerName
}

resource admin 'Microsoft.DBforPostgreSQL/flexibleServers/administrators@2024-08-01' = {
  parent: postgres
  name: principalObjectId
  properties: {
    principalType: 'ServicePrincipal'
    principalName: principalName
    tenantId: tenantId
  }
}
