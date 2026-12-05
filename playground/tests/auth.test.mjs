import assert from 'node:assert/strict'
import test from 'node:test'
import { InteractionRequiredAuthError } from '@azure/msal-browser'
import { acquireResourceToken } from '../src/auth.ts'

const account = { homeAccountId: 'test-account' }
const dataverseOrigin = 'https://example.crm.dynamics.com'

test('requests separate scopes for each resource using the selected account', async () => {
  const requests = []
  const instance = {
    acquireTokenSilent: async (request) => {
      requests.push(request)
      return { accessToken: 'token' }
    },
    acquireTokenPopup: async () => assert.fail('Unexpected popup'),
  }

  await acquireResourceToken(instance, account, 'workiq', dataverseOrigin)
  await acquireResourceToken(instance, account, 'dataverse', dataverseOrigin)

  assert.deepEqual(requests, [
    { account, scopes: ['api://workiq.svc.cloud.microsoft/WorkIQAgent.Ask'] },
    { account, scopes: [`${dataverseOrigin}/user_impersonation`] },
  ])
})

test('uses interactive acquisition when required', async () => {
  const instance = {
    acquireTokenSilent: async () => {
      throw new InteractionRequiredAuthError('interaction_required')
    },
    acquireTokenPopup: async (request) => {
      assert.deepEqual(request, { account, scopes: [`${dataverseOrigin}/user_impersonation`] })
      return { accessToken: 'interactive-token' }
    },
  }

  assert.equal(await acquireResourceToken(instance, account, 'dataverse', dataverseOrigin), 'interactive-token')
})

test('propagates other authentication errors without opening a popup', async () => {
  const failure = new Error('Authentication failed')
  const instance = {
    acquireTokenSilent: async () => { throw failure },
    acquireTokenPopup: async () => assert.fail('Unexpected popup'),
  }

  await assert.rejects(acquireResourceToken(instance, account, 'workiq', dataverseOrigin), failure)
})
