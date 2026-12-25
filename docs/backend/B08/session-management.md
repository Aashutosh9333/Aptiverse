# B08 Session Management
Sessions are Better Auth rows. List DTO: id, current flag, approximate
device/browser from UA (unknown stays null), masked IP, signed-in/last-
active/expires — never the token, never fabricated location. Revoke sends
the session id; the token is looked up server-side by id+owner and passed
to Better Auth. Current session cannot be revoked here (use sign-out).
Revoke-others and password change disconnect B07 sockets immediately.
Consequential revocation requires recent authentication.
