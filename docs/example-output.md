# Example generated output

## Functional test case
- ID: TC-001
- Type: Functional
- Title: Password reset request is accepted with registered email
- Steps:
  1. Open login page.
  2. Click Forgot Password.
  3. Submit a registered email.
- Expected result: User receives password reset confirmation and temporary link is sent.
- Priority: P1

## API test case
- ID: TC-API-001
- Scenario: Valid POST payload returns success and tokenized response
- Payload validation: Required email format and user id must match account
- Expected response: 200 and response body contains requestId, resetStatus, and valid expiry field.
- Priority: P1
