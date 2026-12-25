# B07 Review Messaging

`POST /api/v1/reviews/:id/conversation` — contributor + assigned reviewer
only (others get 404). One REVIEW conversation per review with live
context DTO (status re-derived, never a stored copy). Cancelled/expired
review requests freeze sending. Chat is informal clarification only: it
never accepts a submission, issues evidence, or alters the review record
— B03 owns those transitions, and the integration test asserts the review
row is unchanged after messaging.
