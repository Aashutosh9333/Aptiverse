// Feed service facade over the typed B12 community client.
import { communityApi } from "../../services/community.api";
export const discussionsApi = {
  feed: communityApi.feed,
  search: communityApi.search,
  create: communityApi.createThread,
  overview: communityApi.overview,
};
