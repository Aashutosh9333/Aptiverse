# Versioning

LessonVersion snapshots are immutable (DB trigger freezes document/
versionNumber/topic/author; only status/publishedAt transition). Create
snapshot from draft, list, compare (block add/remove, title change),
restore into draft (newer versions preserved), rollback = publish a specific
older version. Topic.publishedVersionId is the learner pointer; editing a
published lesson only touches the draft. changeKind minor/major recorded;
progress keeps completedVersionNumber so major changes never erase history.
