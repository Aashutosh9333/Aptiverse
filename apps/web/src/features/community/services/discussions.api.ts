// Thread service facade over the typed B12 community client.
import { communityApi } from "./community.api";
export const discussionsApi = {
  get: communityApi.thread,
  create: communityApi.createThread,
  update: communityApi.updateThread,
  publish: communityApi.publishThread,
  archive: communityApi.archiveThread,
  remove: communityApi.deleteThread,
  history: communityApi.threadHistory,
};
export const getDiscussion = communityApi.thread;
