import { communityApi } from "./community.api";
export const repliesApi = {
  create: communityApi.createPost,
  update: communityApi.updatePost,
  remove: communityApi.deletePost,
};
