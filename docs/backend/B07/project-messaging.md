# B07 Project Messaging

`POST /api/v1/projects/:id/conversation` — one PROJECT conversation per
project. Owner or enrolled learner may open; B02 has no team/collaborator
model, so enrollees are NOT auto-added as a group — membership is explicit
via invitations (consent/block/preference checked), and joining an
existing conversation requires an invitation or ownership. Future team/
mentor roles (B12/B14) plug into the same participant model. Entry point:
P16 "Message project team" for signed-in enrolled users.
