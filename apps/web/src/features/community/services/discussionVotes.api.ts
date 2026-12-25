import { communityApi } from "./community.api";
export const votesApi = {
  voteThread: communityApi.voteThread,
  unvoteThread: communityApi.unvoteThread,
  votePost: communityApi.votePost,
  unvotePost: communityApi.unvotePost,
};
