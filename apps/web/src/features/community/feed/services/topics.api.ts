// Topics = API tags; categories are the separate taxonomy.
import { communityApi } from "../../services/community.api";
export const topicsApi = {
  listTopics: communityApi.tags,
  listCategories: communityApi.categories,
  follow: communityApi.followTag,
  unfollow: communityApi.unfollowTag,
};
