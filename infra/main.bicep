targetScope = 'subscription'

@minLength(1)
@maxLength(64)
@description('Name of the azd environment — used to name the resource group and derive resource names.')
param environmentName string

@minLength(1)
@description('Primary location for compute and data resources (e.g. westus3).')
param location string

@description('Location for the Static Web App. Static Web Apps are not available in every region (e.g. not westus3), so this defaults to a supported region.')
@allowed([
  'westus2'
  'centralus'
  'eastus2'
  'westeurope'
  'eastasia'
])
param staticWebAppLocation string = 'westus2'

@secure()
@description('Shared application password (login gate). Defaults to a generated value when not supplied.')
param appPassword string = newGuid()

@secure()
@description('JWT session signing secret. Defaults to a generated value when not supplied.')
param sessionSecret string = newGuid()

@secure()
@description('Calendar (ICS) feed token. Defaults to a generated value when not supplied.')
param calendarFeedToken string = newGuid()

@description('Location for the Azure OpenAI account. Defaults to the primary location; override if gpt-4o-mini is not available there.')
param openAiLocation string = location

var tags = {
  'azd-env-name': environmentName
}

resource rg 'Microsoft.Resources/resourceGroups@2024-03-01' = {
  name: 'rg-${environmentName}'
  location: location
  tags: tags
}

module resources 'resources.bicep' = {
  name: 'resources'
  scope: rg
  params: {
    location: location
    staticWebAppLocation: staticWebAppLocation
    openAiLocation: openAiLocation
    tags: tags
    appPassword: appPassword
    sessionSecret: sessionSecret
    calendarFeedToken: calendarFeedToken
  }
}

output AZURE_LOCATION string = location
output AZURE_TENANT_ID string = tenant().tenantId
output AZURE_KEY_VAULT_ENDPOINT string = resources.outputs.keyVaultEndpoint
output SERVICE_API_URI string = resources.outputs.apiUri
output SERVICE_WEB_URI string = resources.outputs.webUri
output POSTGRES_HOST string = resources.outputs.postgresHost
output POSTGRES_DATABASE string = resources.outputs.postgresDatabase
output AZURE_OPENAI_ENDPOINT string = resources.outputs.openAiEndpoint
