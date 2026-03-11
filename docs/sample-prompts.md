# Sample prompts and outputs

## Scenario request
**Input**
- featureDescription: "User can reset password via email"
- userStory: "As a user, I can reset forgotten password"
- acceptanceCriteria: "Email receives reset link and token validates"

**Expected generated output**
- `scenarios` with functional / edge / negative buckets
- `regressionChecklist` with severity and area

## API draft request
**Input**
- endpointUrl: `POST /api/password/reset`
- method: `POST`
- samplePayload: `{"email":"qa@example.com"}`

**Expected generated output**
- request assertion list
- response assertion list
- test title and id

## Failure analysis request
**Input**
- failureText: `Error: timeout waiting for selector #submit`

**Expected generated output**
- likelyRootCause
- defectCategory
- recommendedChecks
- confidence
