# SWAVE Test Credentials

## Admin (Primary)
- Email: admin@swave.com
- Password: demoadmin

## Admin (info@swaveservices.com)
- Email: info@swaveservices.com
- Password: Swave2026!
- Name: Ketisha Leon

## Client Owner (Growth tier — for team-member testing)
- Email: don7.taxi@gmail.com
- Password: teamtest123
- Business: AC Depot
- Tier: growth (2 additional team seats)
- onboarding_complete=True, subscription_status=active

## Current Team Members under don7.taxi (growth, 2/2 seats used)
- marketing.test@example.com — role: marketing
- acct.test@example.com — role: accountant
  (Temp passwords were generated per invite and sent via email; to test member login
   invoke POST /api/team/invite as the owner to create a fresh member and use the
   `temp_password` returned once in the response.)

## Notes
- All email addresses are now case-insensitive for login (normalized to lowercase)
- `is_client_team_member: True` on user doc indicates a client-side team member
  (distinct from `is_team_member` which is used for admin staff accounts)
- Owner: NOT a team member. Can manage team, plan, profile, billing.
- Manager role: all operational actions except billing / plan / team / profile edit
- Marketing role: content + campaigns + analytics only
- Accountant role: billing + invoices + payments + read-only elsewhere
- Viewer role: read-only across the board
